create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'organiser')),
  granted_at timestamptz not null default now()
);
alter table private.user_roles enable row level security;
revoke all on table private.user_roles from public, anon, authenticated;

create or replace function public.is_silvatix_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.user_roles
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$$;
revoke all on function public.is_silvatix_admin() from public, anon;
grant execute on function public.is_silvatix_admin() to authenticated;

create or replace function private.assign_silvatix_admin_on_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if lower(coalesce(new.email, '')) = 'abdulqawiyyfisayomi@gmail.com' then
    insert into private.user_roles (user_id, role)
    values (new.id, 'admin')
    on conflict (user_id) do update set role = 'admin';
  end if;
  return new;
end;
$$;

drop trigger if exists assign_silvatix_admin_on_signup on auth.users;
create trigger assign_silvatix_admin_on_signup
after insert on auth.users
for each row execute function private.assign_silvatix_admin_on_signup();

insert into private.user_roles (user_id, role)
select id, 'admin'
from auth.users
where lower(email) = 'abdulqawiyyfisayomi@gmail.com'
on conflict (user_id) do update set role = 'admin';
