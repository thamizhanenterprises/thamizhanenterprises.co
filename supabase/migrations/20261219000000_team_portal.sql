-- =====================================================================
-- Thamizhan Enterprises — team portal schema
-- Run once in the Supabase SQL editor (or `supabase db push`).
-- Safe to re-run: every statement is idempotent.
--
-- What it does
--   1. profiles table linked to Supabase Auth, with roles
--      (pending -> member -> editor -> admin). The first person to sign
--      up becomes admin; everyone after that waits for approval.
--   2. contact_messages table for the public contact form.
--   3. Row Level Security policies for the existing Route_data and
--      Delay_format tables (members read, editors write).
--   4. delay_dashboard() function so the dashboard is aggregated in
--      Postgres instead of in the browser.
--   5. Indexes for the filters the portal uses.
-- =====================================================================

create schema if not exists private;

-- ---------------------------------------------------------------------
-- 1. Profiles + roles
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  email       text,
  role        text not null default 'pending'
              check (role in ('pending', 'member', 'editor', 'admin')),
  created_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Role lookup used by every policy. security definer so it can read
-- profiles without recursing into the profiles policies.
create or replace function private.current_role_rank()
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select case p.role
           when 'admin'  then 3
           when 'editor' then 2
           when 'member' then 1
           else 0
         end
  from public.profiles p
  where p.id = (select auth.uid());
$$;

revoke all on function private.current_role_rank() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.current_role_rank() to authenticated;

-- Create a profile for every new auth user. First user ever = admin.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email,
    case when exists (select 1 from public.profiles) then 'pending' else 'admin' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Backfill profiles for users who signed up before this migration.
insert into public.profiles (id, full_name, email)
select u.id, coalesce(u.raw_user_meta_data ->> 'full_name', split_part(u.email, '@', 1)), u.email
from auth.users u
on conflict (id) do nothing;

-- Users can only change their own name, never their own role.
-- Column-level grants enforce that; admins change roles via the policy below.
revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;
grant update (full_name, role) on public.profiles to service_role;

drop policy if exists "profiles: read own or member reads all" on public.profiles;
create policy "profiles: read own or member reads all" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.current_role_rank()) >= 1);

drop policy if exists "profiles: update own name" on public.profiles;
create policy "profiles: update own name" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Admins change roles through this function (column grants block direct role updates).
create or replace function public.set_member_role(target uuid, new_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select private.current_role_rank()) < 3 then
    raise exception 'Only admins can change roles';
  end if;
  if new_role not in ('pending', 'member', 'editor', 'admin') then
    raise exception 'Unknown role %', new_role;
  end if;
  if target = (select auth.uid()) and new_role <> 'admin' then
    raise exception 'You cannot remove your own admin role';
  end if;
  update public.profiles set role = new_role where id = target;
end;
$$;

revoke all on function public.set_member_role(uuid, text) from public, anon;
grant execute on function public.set_member_role(uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- 2. Contact messages (public site form)
-- ---------------------------------------------------------------------
create table if not exists public.contact_messages (
  id          bigint generated always as identity primary key,
  name        text not null check (char_length(name) between 1 and 120),
  email       text not null check (char_length(email) between 3 and 200),
  subject     text check (char_length(subject) <= 200),
  message     text not null check (char_length(message) between 1 and 5000),
  handled     boolean not null default false,
  created_at  timestamptz not null default now()
);

alter table public.contact_messages enable row level security;

drop policy if exists "contact: anyone can send" on public.contact_messages;
create policy "contact: anyone can send" on public.contact_messages
  for insert to anon, authenticated
  with check (handled = false);

drop policy if exists "contact: admins read" on public.contact_messages;
create policy "contact: admins read" on public.contact_messages
  for select to authenticated
  using ((select private.current_role_rank()) >= 3);

drop policy if exists "contact: admins update" on public.contact_messages;
create policy "contact: admins update" on public.contact_messages
  for update to authenticated
  using ((select private.current_role_rank()) >= 3);

-- ---------------------------------------------------------------------
-- 3. Existing railway tables: members read, editors write
-- ---------------------------------------------------------------------
alter table public."Route_data"   enable row level security;
alter table public."Delay_format" enable row level security;

drop policy if exists "routes: members read" on public."Route_data";
create policy "routes: members read" on public."Route_data"
  for select to authenticated using ((select private.current_role_rank()) >= 1);

drop policy if exists "routes: editors write" on public."Route_data";
create policy "routes: editors write" on public."Route_data"
  for all to authenticated
  using ((select private.current_role_rank()) >= 2)
  with check ((select private.current_role_rank()) >= 2);

drop policy if exists "delays: members read" on public."Delay_format";
create policy "delays: members read" on public."Delay_format"
  for select to authenticated using ((select private.current_role_rank()) >= 1);

drop policy if exists "delays: editors write" on public."Delay_format";
create policy "delays: editors write" on public."Delay_format"
  for all to authenticated
  using ((select private.current_role_rank()) >= 2)
  with check ((select private.current_role_rank()) >= 2);

-- The old Employee_details table stored passwords in plain text.
-- Logins now go through Supabase Auth, so nobody should read it via the API.
do $$
begin
  if to_regclass('public."Employee_details"') is not null then
    execute 'alter table public."Employee_details" enable row level security';
    execute 'revoke all on public."Employee_details" from anon, authenticated';
  end if;
end $$;
-- Once you're happy with the new portal you can drop it:
-- drop table public."Employee_details";

-- ---------------------------------------------------------------------
-- 3b. Fix delay maths across midnight
--     The original generated columns did (actual - scheduled) on plain
--     times, so a train due 23:58 that arrived 00:05 showed -1433 min.
--     The new formula wraps the difference into -720..+719 min.
--     Generated columns hold no data of their own, so re-creating them
--     loses nothing (values are recomputed from the time columns).
-- ---------------------------------------------------------------------
alter table public."Delay_format" drop column if exists dep_delay;
alter table public."Delay_format" drop column if exists arr_delay;

alter table public."Delay_format"
  add column dep_delay integer generated always as (
    ((((extract(epoch from (actual_dep - sched_dep)) / 60)::int + 2160) % 1440) - 720)
  ) stored,
  add column arr_delay integer generated always as (
    ((((extract(epoch from (actual_arr - sched_arr)) / 60)::int + 2160) % 1440) - 720)
  ) stored;

-- ---------------------------------------------------------------------
-- 4. Indexes for portal filters
-- ---------------------------------------------------------------------
create index if not exists route_data_train_seq_idx on public."Route_data" (train_no, stop_seq);
create index if not exists delay_format_date_idx    on public."Delay_format" ("Date" desc);
create index if not exists delay_format_train_idx   on public."Delay_format" (train_no, stop_seq);
create index if not exists delay_format_station_idx on public."Delay_format" (station);

-- ---------------------------------------------------------------------
-- 5. Dashboard aggregation (runs as the caller, so RLS still applies)
-- ---------------------------------------------------------------------
create or replace function public.delay_dashboard()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
with d as (
  select "Date" as day, train_no, station, weather, peak_hour, holiday_flag,
         arr_delay, dep_delay,
         coalesce(arr_delay, dep_delay, 0) as delay
  from public."Delay_format"
)
select jsonb_build_object(
  'total_records', (select count(*) from d),
  'trains',        (select count(distinct train_no) from d),
  'stations',      (select count(distinct station) from d),
  'trips',         (select count(distinct (train_no, day)) from d),
  'avg_arr_delay', coalesce((select round(avg(arr_delay)::numeric, 1) from d), 0),
  'avg_dep_delay', coalesce((select round(avg(dep_delay)::numeric, 1) from d), 0),
  'on_time_pct',   coalesce((select round(100.0 * count(*) filter (where delay <= 5) / nullif(count(*), 0), 1) from d), 0),
  'by_day', coalesce((
     select jsonb_agg(x order by x.date) from (
       select day::text as date, round(avg(delay)::numeric, 1) as avg_delay, count(*) as records
       from d group by day order by day desc limit 30
     ) x), '[]'::jsonb),
  'by_station', coalesce((
     select jsonb_agg(x) from (
       select station, round(avg(delay)::numeric, 1) as avg_delay, count(*) as records
       from d where station is not null group by station order by avg(delay) desc limit 10
     ) x), '[]'::jsonb),
  'by_weather', coalesce((
     select jsonb_agg(x) from (
       select weather, round(avg(delay)::numeric, 1) as avg_delay, count(*) as records
       from d where weather is not null group by weather order by avg(delay) desc
     ) x), '[]'::jsonb),
  'by_train', coalesce((
     select jsonb_agg(x) from (
       select train_no, round(avg(delay)::numeric, 1) as avg_delay, count(*) as records
       from d group by train_no order by avg(delay) desc limit 8
     ) x), '[]'::jsonb),
  'buckets', jsonb_build_array(
     jsonb_build_object('label', 'Early',     'count', (select count(*) from d where delay < 0)),
     jsonb_build_object('label', 'On time',   'count', (select count(*) from d where delay between 0 and 5)),
     jsonb_build_object('label', '5–15 min',  'count', (select count(*) from d where delay > 5  and delay <= 15)),
     jsonb_build_object('label', '15–30 min', 'count', (select count(*) from d where delay > 15 and delay <= 30)),
     jsonb_build_object('label', '30–60 min', 'count', (select count(*) from d where delay > 30 and delay <= 60)),
     jsonb_build_object('label', '60+ min',   'count', (select count(*) from d where delay > 60))
  ),
  'peak', jsonb_build_object(
     'peak_avg',    coalesce((select round(avg(delay)::numeric, 1) from d where peak_hour), 0),
     'offpeak_avg', coalesce((select round(avg(delay)::numeric, 1) from d where peak_hour = false), 0)
  ),
  'holiday', jsonb_build_object(
     'holiday_avg', coalesce((select round(avg(delay)::numeric, 1) from d where holiday_flag), 0),
     'workday_avg', coalesce((select round(avg(delay)::numeric, 1) from d where holiday_flag = false), 0)
  )
);
$$;

revoke all on function public.delay_dashboard() from public, anon;
grant execute on function public.delay_dashboard() to authenticated;

-- ---------------------------------------------------------------------
-- 6. Table privileges for the API roles
--    Newer Supabase projects don't auto-grant these, and without them
--    every query fails with "permission denied". RLS above still decides
--    which ROWS each person sees; these only allow the table to be used.
-- ---------------------------------------------------------------------
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

grant insert on public.contact_messages to anon, authenticated;
grant select, update (handled) on public.contact_messages to authenticated;

grant select, insert, update, delete on public."Route_data"   to authenticated;
grant select, insert, update, delete on public."Delay_format" to authenticated;

grant usage, select on all sequences in schema public to authenticated;
grant usage on sequence public.contact_messages_id_seq to anon;
