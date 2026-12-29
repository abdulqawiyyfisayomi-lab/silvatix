create table public.ticket_types (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  price_minor integer not null check (price_minor >= 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  quantity_total integer not null check (quantity_total > 0),
  quantity_reserved integer not null default 0 check (quantity_reserved >= 0),
  quantity_sold integer not null default 0 check (quantity_sold >= 0),
  sales_start_at timestamptz,
  sales_end_at timestamptz,
  status text not null default 'active' check (status in ('active', 'paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ticket_types_inventory_check check (quantity_reserved + quantity_sold <= quantity_total),
  constraint ticket_types_sales_window_check check (sales_start_at is null or sales_end_at is null or sales_start_at < sales_end_at)
);

create index ticket_types_event_status_idx on public.ticket_types (event_id, status);

create table public.ticket_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  event_id uuid not null references public.events(id) on delete restrict,
  ticket_type_id uuid not null references public.ticket_types(id) on delete restrict,
  quantity integer not null check (quantity between 1 and 8),
  unit_price_minor integer not null check (unit_price_minor >= 0),
  amount_minor integer not null check (amount_minor >= 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'pending_payment' check (status in ('pending_payment', 'paid', 'failed', 'expired', 'cancelled', 'refunded')),
  payment_provider text check (payment_provider in ('paystack', 'stripe')),
  payment_reference text unique,
  checkout_url text check (checkout_url is null or checkout_url ~ '^https://'),
  hold_expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ticket_orders_amount_check check (amount_minor = unit_price_minor * quantity)
);

create index ticket_orders_user_created_idx on public.ticket_orders (user_id, created_at desc);
create index ticket_orders_expiring_idx on public.ticket_orders (hold_expires_at) where status = 'pending_payment';

alter table public.ticket_types enable row level security;
alter table public.ticket_orders enable row level security;
revoke all on table public.ticket_types, public.ticket_orders from public, anon, authenticated;
grant select, insert, update, delete on table public.ticket_types to authenticated;
grant select on table public.ticket_orders to authenticated;

create policy "Public can view active tiers for published events"
on public.ticket_types for select
to anon, authenticated
using (
  status = 'active'
  and exists (
    select 1 from public.events e
    where e.id = ticket_types.event_id and e.status = 'published'
  )
);

create policy "Organisers can view and manage their ticket tiers"
on public.ticket_types for all
to authenticated
using (
  (select public.is_silvatix_admin())
  or exists (
    select 1 from public.events e
    where e.id = ticket_types.event_id and e.organiser_id = (select auth.uid())
  )
)
with check (
  (select public.is_silvatix_admin())
  or exists (
    select 1 from public.events e
    where e.id = ticket_types.event_id and e.organiser_id = (select auth.uid())
  )
);

create policy "Customers can view their own orders"
on public.ticket_orders for select
to authenticated
using (user_id = (select auth.uid()) or (select public.is_silvatix_admin()));

create or replace function public.create_ticket_order(p_ticket_type_id uuid, p_quantity integer)
returns table (
  id uuid,
  event_id uuid,
  ticket_type_id uuid,
  quantity integer,
  unit_price_minor integer,
  amount_minor integer,
  currency text,
  hold_expires_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_ticket_type public.ticket_types%rowtype;
  v_order_id uuid;
  v_now timestamptz := clock_timestamp();
begin
  if v_user_id is null then
    raise exception 'Sign in before starting checkout.' using errcode = '28000';
  end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 8 then
    raise exception 'Choose between 1 and 8 tickets.' using errcode = '22023';
  end if;

  with expired_orders as (
    update public.ticket_orders
       set status = 'expired', updated_at = v_now
     where status = 'pending_payment' and hold_expires_at <= v_now
    returning ticket_type_id, quantity
  ), released_inventory as (
    select ticket_type_id, sum(quantity)::integer as quantity
    from expired_orders
    group by ticket_type_id
  )
  update public.ticket_types tt
     set quantity_reserved = greatest(0, tt.quantity_reserved - released_inventory.quantity),
         updated_at = v_now
    from released_inventory
   where tt.id = released_inventory.ticket_type_id;

  select tt.*
    into v_ticket_type
    from public.ticket_types tt
    join public.events e on e.id = tt.event_id
   where tt.id = p_ticket_type_id
     and tt.status = 'active'
     and e.status = 'published'
     and e.starts_at > v_now
     and (tt.sales_start_at is null or tt.sales_start_at <= v_now)
     and (tt.sales_end_at is null or tt.sales_end_at > v_now)
   for update of tt;

  if not found then
    raise exception 'This ticket tier is not available for sale.' using errcode = 'P0002';
  end if;
  if v_ticket_type.quantity_total - v_ticket_type.quantity_reserved - v_ticket_type.quantity_sold < p_quantity then
    raise exception 'There are not enough tickets left in this tier.' using errcode = 'P0001';
  end if;

  update public.ticket_types
     set quantity_reserved = quantity_reserved + p_quantity,
         updated_at = v_now
   where ticket_types.id = v_ticket_type.id;

  insert into public.ticket_orders (
    user_id, event_id, ticket_type_id, quantity, unit_price_minor,
    amount_minor, currency, hold_expires_at
  ) values (
    v_user_id, v_ticket_type.event_id, v_ticket_type.id, p_quantity,
    v_ticket_type.price_minor, v_ticket_type.price_minor * p_quantity,
    v_ticket_type.currency, v_now + interval '15 minutes'
  ) returning ticket_orders.id into v_order_id;

  return query
  select o.id, o.event_id, o.ticket_type_id, o.quantity, o.unit_price_minor,
         o.amount_minor, o.currency, o.hold_expires_at
    from public.ticket_orders o
   where o.id = v_order_id;
end;
$$;

revoke all on function public.create_ticket_order(uuid, integer) from public, anon;
grant execute on function public.create_ticket_order(uuid, integer) to authenticated;

create or replace function public.attach_paystack_checkout(
  p_order_id uuid,
  p_reference text,
  p_checkout_url text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in before attaching checkout.' using errcode = '28000';
  end if;
  if p_reference is null or p_reference !~ '^[A-Za-z0-9._=-]{1,100}$'
     or p_checkout_url is null or p_checkout_url !~ '^https://' then
    raise exception 'Invalid Paystack checkout details.' using errcode = '22023';
  end if;

  update public.ticket_orders
     set payment_provider = 'paystack',
         payment_reference = p_reference,
         checkout_url = p_checkout_url,
         updated_at = now()
   where id = p_order_id
     and user_id = (select auth.uid())
     and status = 'pending_payment'
     and hold_expires_at > now()
     and payment_reference is null;

  return found;
end;
$$;

revoke all on function public.attach_paystack_checkout(uuid, text, text) from public, anon;
grant execute on function public.attach_paystack_checkout(uuid, text, text) to authenticated;
