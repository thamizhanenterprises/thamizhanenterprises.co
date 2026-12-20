-- Ride mode: team members on a train share their phone's GPS so the Live tracker
-- shows that train's true position. Pings are anonymous to other members (no
-- user id leaves the database) and are deleted after 24 hours.
-- Everything goes through two functions; the table itself has no API grants.

create table if not exists public.ride_pings (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  train_no    text not null check (train_no ~ '^[0-9]{4,6}$'),
  lat         double precision not null check (lat between -90 and 90),
  lon         double precision not null check (lon between -180 and 180),
  accuracy_m  real,
  speed_kmh   real,
  heading     real,
  created_at  timestamptz not null default now()
);

create index if not exists ride_pings_recent_idx on public.ride_pings (train_no, created_at desc);
create index if not exists ride_pings_user_idx on public.ride_pings (user_id, created_at desc);

alter table public.ride_pings enable row level security;
-- no policies and no grants: only the security-definer functions below touch it
revoke all on public.ride_pings from anon, authenticated;

-- Send one position (members and up). Ignores pings closer than 5 s apart,
-- poor fixes (> 500 m accuracy), and tidies up rows older than 24 h.
create or replace function public.ride_ping(
  p_train_no text, p_lat double precision, p_lon double precision,
  p_accuracy real default null, p_speed real default null, p_heading real default null
) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(private.current_role_rank(), 0) < 1 then
    raise exception 'Members only' using errcode = '42501';
  end if;
  if p_accuracy is not null and p_accuracy > 500 then
    return false;
  end if;
  if exists (select 1 from public.ride_pings
             where user_id = auth.uid() and created_at > now() - interval '5 seconds') then
    return false;
  end if;
  insert into public.ride_pings (user_id, train_no, lat, lon, accuracy_m, speed_kmh, heading)
  values (auth.uid(), trim(p_train_no), p_lat, p_lon, p_accuracy, p_speed, p_heading);
  delete from public.ride_pings where created_at < now() - interval '24 hours';
  return true;
end $$;

-- Latest position of every train someone is riding (last 10 minutes), no user ids.
create or replace function public.live_rides()
returns table (train_no text, lat double precision, lon double precision, speed_kmh real,
               heading real, accuracy_m real, riders integer, seen_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select distinct on (p.train_no)
         p.train_no, p.lat, p.lon, p.speed_kmh, p.heading, p.accuracy_m,
         (select count(distinct q.user_id)::int from public.ride_pings q
           where q.train_no = p.train_no and q.created_at > now() - interval '10 minutes'),
         p.created_at
  from public.ride_pings p
  where coalesce(private.current_role_rank(), 0) >= 1
    and p.created_at > now() - interval '10 minutes'
  order by p.train_no, p.created_at desc
$$;

revoke all on function public.ride_ping(text, double precision, double precision, real, real, real) from public, anon;
revoke all on function public.live_rides() from public, anon;
grant execute on function public.ride_ping(text, double precision, double precision, real, real, real) to authenticated;
grant execute on function public.live_rides() to authenticated;
