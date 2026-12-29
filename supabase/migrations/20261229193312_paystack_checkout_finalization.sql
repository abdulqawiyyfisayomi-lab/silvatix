create or replace function public.finalize_paystack_order(p_reference text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.ticket_orders%rowtype;
begin
  if p_reference is null or p_reference !~ '^[A-Za-z0-9._=-]{1,100}$' then
    raise exception 'Invalid payment reference.' using errcode = '22023';
  end if;

  select o.*
    into v_order
    from public.ticket_orders o
   where o.payment_reference = p_reference
     and o.payment_provider = 'paystack'
   for update;

  if not found then
    return false;
  end if;
  if v_order.status = 'paid' then
    return true;
  end if;
  if v_order.status <> 'pending_payment' then
    return false;
  end if;

  update public.ticket_types
     set quantity_reserved = quantity_reserved - v_order.quantity,
         quantity_sold = quantity_sold + v_order.quantity,
         updated_at = now()
   where id = v_order.ticket_type_id
     and quantity_reserved >= v_order.quantity;

  if not found then
    raise exception 'Ticket reservation is no longer available.' using errcode = 'P0001';
  end if;

  update public.ticket_orders
     set status = 'paid', updated_at = now()
   where id = v_order.id;

  return true;
end;
$$;

revoke all on function public.finalize_paystack_order(text) from public, anon, authenticated;
grant execute on function public.finalize_paystack_order(text) to service_role;
