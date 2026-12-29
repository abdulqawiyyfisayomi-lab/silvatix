create table public.events (
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references auth.users(id) on delete cascade,
  artist text not null check (char_length(trim(artist)) between 1 and 120),
  title text not null check (char_length(trim(title)) between 1 and 160),
  description text not null default '' check (char_length(description) <= 4000),
  genre text not null check (char_length(trim(genre)) between 1 and 60),
  venue text not null check (char_length(trim(venue)) between 1 and 160),
  city text not null check (char_length(trim(city)) between 1 and 100),
  country text not null check (char_length(trim(country)) between 1 and 100),
  starts_at timestamptz not null,
  image_url text not null default '' check (image_url = '' or image_url ~ '^https://'),
  ticket_url text not null check (ticket_url ~ '^https://'),
  price_minor integer not null check (price_minor >= 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'pending_review' check (status in ('pending_review', 'published', 'rejected', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index events_public_calendar_idx on public.events (starts_at) where status = 'published';
create index events_organiser_idx on public.events (organiser_id, created_at desc);

alter table public.events enable row level security;
revoke all on table public.events from public, anon, authenticated;
grant select on table public.events to anon, authenticated;
grant insert on table public.events to authenticated;
grant update on table public.events to authenticated;

create policy "Published events are public"
on public.events for select
to anon, authenticated
using (status = 'published');

create policy "Organisers can view their submissions"
on public.events for select
to authenticated
using (organiser_id = (select auth.uid()) or (select public.is_silvatix_admin()));

create policy "Signed in users can submit events for review"
on public.events for insert
to authenticated
with check (
  organiser_id = (select auth.uid())
  and status = 'pending_review'
);

create policy "SILVATIX admins can review events"
on public.events for update
to authenticated
using ((select public.is_silvatix_admin()))
with check ((select public.is_silvatix_admin()));

create or replace function public.set_event_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_event_updated_at() from public, anon, authenticated;
create trigger events_set_updated_at
before update on public.events
for each row execute function public.set_event_updated_at();
