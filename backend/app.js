import 'dotenv/config';
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { createClient } from '@supabase/supabase-js';
import { fileURLToPath } from 'node:url';

const app = express();
const distDirectory = fileURLToPath(new URL('../frontend/dist/', import.meta.url));
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173,http://localhost:5174')
  .split(',').map((origin) => origin.trim()).filter(Boolean);
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabasePublicKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
const paystackWebhookSecret = process.env.PAYSTACK_WEBHOOK_SECRET;
const paystackTestConfigured = Boolean(paystackSecret?.startsWith('sk_test_'));
const publicSupabase = supabaseUrl && supabasePublicKey ? createClient(supabaseUrl, supabasePublicKey) : null;
const adminSupabase = supabaseUrl && supabaseServiceKey ? createClient(supabaseUrl, supabaseServiceKey) : null;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet());
app.use((request, response, next) => {
  const origin = request.get('origin');
  const ownOrigin = `${request.protocol}://${request.get('host')}`;
  const allowed = !origin || origin === ownOrigin || allowedOrigins.includes(origin);
  return cors({ origin: allowed ? origin || false : false })(request, response, next);
});
app.use('/api', rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false }));

async function authenticatedUser(request) {
  const authorization = request.get('authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!token || !publicSupabase) return null;
  const { data, error } = await publicSupabase.auth.getUser(token);
  return error ? null : { user: data.user, client: createClient(supabaseUrl, supabasePublicKey, { global: { headers: { Authorization: `Bearer ${token}` } } }) };
}

async function paystackRequest(path, body) {
  const response = await fetch(`https://api.paystack.co${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${paystackSecret}`, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const result = await response.json();
  if (!response.ok || !result.status) throw new Error(result.message || 'Paystack request failed.');
  return result.data;
}

function validPaystackWebhook(request) {
  const rawBody = request.body;
  const signedHeader = request.get('paystack-signature');
  if (paystackWebhookSecret && signedHeader) {
    if (!Buffer.isBuffer(rawBody)) return false;
    let timestamp;
    const signatures = [];
    for (const part of signedHeader.split(',')) {
      const separator = part.indexOf('=');
      if (separator < 0) continue;
      const key = part.slice(0, separator).trim();
      const value = part.slice(separator + 1).trim();
      if (key === 't') {
        if (timestamp !== undefined || !/^\d+$/.test(value)) return false;
        timestamp = Number(value);
      } else if (key === 'v1') signatures.push(value);
    }
    const now = Math.floor(Date.now() / 1000);
    if (!timestamp || Math.abs(now - timestamp) > 300) return false;
    const expected = createHmac('sha512', paystackWebhookSecret)
      .update(Buffer.concat([Buffer.from(`${timestamp}.`), rawBody])).digest();
    return signatures.some((value) => {
      const separator = value.indexOf(':');
      const hex = separator >= 0 ? value.slice(separator + 1) : '';
      if (!/^[0-9a-f]{128}$/.test(hex)) return false;
      return timingSafeEqual(expected, Buffer.from(hex, 'hex'));
    });
  }

  const legacySignature = request.get('x-paystack-signature') || '';
  if (!paystackSecret || !Buffer.isBuffer(rawBody) || !/^[0-9a-f]{128}$/.test(legacySignature)) return false;
  const expected = createHmac('sha512', paystackSecret).update(rawBody).digest();
  return timingSafeEqual(expected, Buffer.from(legacySignature, 'hex'));
}

app.post('/api/checkout/paystack', express.json({ limit: '8kb' }), async (request, response) => {
  if (!paystackTestConfigured) return response.status(503).json({ error: 'Add a Paystack test secret key to the server .env to enable test checkout.' });
  const auth = await authenticatedUser(request);
  if (!auth) return response.status(401).json({ error: 'Sign in before checkout.' });
  const { ticketTypeId, quantity } = request.body || {};
  if (typeof ticketTypeId !== 'string' || !Number.isInteger(quantity) || quantity < 1 || quantity > 8) {
    return response.status(400).json({ error: 'Choose a ticket type and a quantity from 1 to 8.' });
  }
  const origin = request.get('origin');
  const ownOrigin = `${request.protocol}://${request.get('host')}`;
  if (!origin || (origin !== ownOrigin && !allowedOrigins.includes(origin))) return response.status(400).json({ error: 'Checkout origin is not allowed.' });

  let order;
  try {
    const { data, error } = await auth.client.rpc('create_ticket_order', { p_ticket_type_id: ticketTypeId, p_quantity: quantity }).single();
    if (error) throw error;
    order = data;
    const reference = `silva-${randomUUID()}`;
    const checkout = await paystackRequest('/transaction/initialize', {
      email: auth.user.email,
      amount: order.amount_minor,
      currency: order.currency,
      reference,
      callback_url: `${origin}/payment.html`,
      metadata: { order_id: order.id, event_id: order.event_id, user_id: auth.user.id },
    });
    const { error: attachError } = await auth.client.rpc('attach_paystack_checkout', {
      p_order_id: order.id,
      p_reference: checkout.reference,
      p_checkout_url: checkout.authorization_url,
    });
    if (attachError) throw attachError;
    return response.json({ checkoutUrl: checkout.authorization_url });
  } catch (error) {
    console.error('Could not initialize checkout:', error.message);
    return response.status(502).json({ error: 'Could not start Paystack checkout. Please try again.' });
  }
});

app.get('/api/payments/:reference', express.json(), async (request, response) => {
  const auth = await authenticatedUser(request);
  if (!auth) return response.status(401).json({ error: 'Sign in to view this order.' });
  const { data, error } = await auth.client.from('ticket_orders')
    .select('id,event_id,quantity,amount_minor,currency,status,hold_expires_at,payment_provider,payment_reference')
    .eq('payment_reference', request.params.reference).maybeSingle();
  if (error) return response.status(500).json({ error: 'Could not load payment status.' });
  if (!data) return response.status(404).json({ error: 'Order not found.' });
  if (data.status === 'pending_payment' && data.payment_provider === 'paystack' && data.payment_reference && paystackTestConfigured && adminSupabase) {
    try {
      const payment = await paystackRequest(`/transaction/verify/${encodeURIComponent(data.payment_reference)}`);
      if (payment.status === 'success' && payment.reference === data.payment_reference && payment.amount === data.amount_minor && payment.currency === data.currency) {
        await adminSupabase.rpc('finalize_paystack_order', { p_reference: data.payment_reference });
        const { data: refreshed } = await auth.client.from('ticket_orders')
          .select('id,event_id,quantity,amount_minor,currency,status,hold_expires_at')
          .eq('id', data.id).single();
        if (refreshed) return response.json(refreshed);
      }
    } catch (verifyError) {
      console.error('Could not verify Paystack order:', verifyError.message);
    }
  }
  const { payment_provider: _provider, payment_reference: _reference, ...publicOrder } = data;
  return response.json(publicOrder);
});

app.post('/api/webhooks/paystack', express.raw({ type: 'application/json', limit: '64kb' }), async (request, response) => {
  if (!paystackTestConfigured || !adminSupabase || !Buffer.isBuffer(request.body)) return response.sendStatus(503);
  if (!validPaystackWebhook(request)) return response.sendStatus(401);

  try {
    const event = JSON.parse(request.body.toString('utf8'));
    if (event.event !== 'charge.success' || !event.data?.reference) return response.sendStatus(200);
    const payment = await paystackRequest(`/transaction/verify/${encodeURIComponent(event.data.reference)}`);
    if (payment.status !== 'success' || payment.reference !== event.data.reference) return response.sendStatus(200);
    const { data: order, error: orderError } = await adminSupabase.from('ticket_orders')
      .select('id,amount_minor,currency,payment_provider,payment_reference,status')
      .eq('payment_reference', payment.reference).maybeSingle();
    if (orderError || !order || order.payment_provider !== 'paystack') return response.sendStatus(200);
    if (payment.amount !== order.amount_minor || payment.currency !== order.currency) return response.sendStatus(200);
    const { error } = await adminSupabase.rpc('finalize_paystack_order', { p_reference: payment.reference });
    if (error) throw error;
    return response.sendStatus(200);
  } catch (error) {
    console.error('Paystack webhook processing failed:', error.message);
    return response.sendStatus(500);
  }
});

app.use(express.json({ limit: '32kb' }));

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', service: 'silvatix-api' });
});

app.use('/api', (_request, response) => {
  response.status(404).json({ error: 'Route not found' });
});

app.use(express.static(distDirectory));
app.get(/.*/, (_request, response) => response.sendFile(`${distDirectory}index.html`));

export default app;
