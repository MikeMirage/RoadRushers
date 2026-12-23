begin;
-- Only a positive choice creates a row. The random receipt rotates after opt-out.
create table prl_private.alpha_consents (
  account uuid primary key references auth.users(id) on delete cascade,
  receipt uuid not null unique default gen_random_uuid(),
  given_at timestamptz not null default now(),
  version smallint not null default 1
);
create table prl_private.alpha_events (
  receipt uuid not null references prl_private.alpha_consents(receipt) on delete cascade,
  visit uuid not null,
  recorded_at timestamptz not null default now(),
  kind text not null,
  car text check(car ~ '^[A-Za-z0-9_-]{1,64}$'),
  track text check(track ~ '^[A-Za-z0-9_-]{1,96}$'),
  mode text check(mode in ('free','cup','league','daily','tournament','other')),
  ms integer check(ms between 1 and 86400000),
  place smallint check(place between 1 and 64),
  season smallint check(season between 1 and 3),
  races smallint check(races between 0 and 60),
  tier smallint check(tier between 0 and 8),
  check (case when kind in ('pass_progress','pass_claim') then
    num_nonnulls(season,races,tier)=3 and num_nonnulls(car,track,mode,ms,place)=0
  else num_nonnulls(season,races,tier)=0 and case
    when kind in ('race_start','race_finish') then
      car is not null and track is not null and mode is not null and
      ((kind='race_start' and ms is null and place is null) or (kind='race_finish' and ms is not null))
    when kind in ('welcome_car','car_unlock','garage_open') then
      car is not null and num_nonnulls(track,mode,ms,place)=0
    when kind in ('session_start','pack_open') then num_nonnulls(car,track,mode,ms,place)=0
    when kind='active' then ms is not null and ms<=35000 and num_nonnulls(car,track,mode,place)=0
    else false end end)
);
create index alpha_events_rate on prl_private.alpha_events(receipt,recorded_at);
create index alpha_events_time on prl_private.alpha_events(recorded_at);
alter table prl_private.alpha_consents enable row level security;
alter table prl_private.alpha_events enable row level security;
-- No direct player table policies. This includes other players' visits and aggregates.
revoke all on prl_private.alpha_consents,prl_private.alpha_events from public,anon,authenticated;
grant usage on schema prl_private to authenticated;

create function prl_private.alpha_consent(choice boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
  if uid is null then raise insufficient_privilege; end if;
  if choice is false then
    delete from prl_private.alpha_consents c where c.account=uid;
    return null;
  elsif choice is true then
    insert into prl_private.alpha_consents(account) values(uid) on conflict do nothing;
  end if;
  return (select c.receipt from prl_private.alpha_consents c where c.account=uid);
end $$;

create function prl_private.alpha_event(receipt uuid, visit uuid, kind text, car text,
                                       track text, mode text, ms integer, "position" integer,
                                       season integer,races integer,tier integer)
returns text language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
  if uid is null then raise insufficient_privilege; end if;
  -- Serialize the quota and opt-out across devices. A stale receipt cannot upload.
  perform 1 from prl_private.alpha_consents c where c.account=uid and c.receipt=$1 for update;
  if not found then return 'off'; end if;
  if (select count(*) from prl_private.alpha_events e
      where e.receipt=$1 and e.recorded_at>=now()-interval '1 minute')>=90 then
    return 'limited';
  end if;
  insert into prl_private.alpha_events(receipt,visit,kind,car,track,mode,ms,place,season,races,tier)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11);
  return 'ok';
end $$;

create function public.prl_alpha_consent(choice boolean)
returns uuid language sql security invoker set search_path='' as $$
  select prl_private.alpha_consent(choice)
$$;
create function public.prl_alpha_event(receipt uuid, visit uuid, kind text, car text default null,
                                      track text default null, mode text default null,
                                      ms integer default null, "position" integer default null,
                                      season integer default null,races integer default null,tier integer default null)
returns text language sql security invoker set search_path='' as $$
  select prl_private.alpha_event($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
$$;
revoke all on function prl_private.alpha_consent(boolean),public.prl_alpha_consent(boolean),
  prl_private.alpha_event(uuid,uuid,text,text,text,text,integer,integer,integer,integer,integer),
  public.prl_alpha_event(uuid,uuid,text,text,text,text,integer,integer,integer,integer,integer) from public,anon;
grant execute on function prl_private.alpha_consent(boolean),public.prl_alpha_consent(boolean),
  prl_private.alpha_event(uuid,uuid,text,text,text,text,integer,integer,integer,integer,integer),
  public.prl_alpha_event(uuid,uuid,text,text,text,text,integer,integer,integer,integer,integer) to authenticated;

create view prl_private.alpha_live with (security_invoker=true) as
select count(distinct receipt) as recent_players,
       count(*) filter(where kind='race_start') as starts,
       count(*) filter(where kind='race_finish') as finishes,
       count(*) filter(where kind='car_unlock') as unlocked,
       count(*) filter(where kind='pack_open') as packs
from prl_private.alpha_events where recorded_at>=now()-interval '2 minutes';

create view prl_private.alpha_daily with (security_invoker=true) as
select (recorded_at at time zone 'Europe/Madrid')::date as day,
       count(distinct receipt) as players,
       count(*) filter(where kind='session_start') as sessions,
       coalesce(sum(ms) filter(where kind='active'),0) as active_ms,
       count(*) filter(where kind='race_start') as starts,
       count(*) filter(where kind='race_finish') as finishes,
       count(*) filter(where kind='pack_open') as packs
from prl_private.alpha_events group by 1;

create view prl_private.alpha_breakdown with (security_invoker=true) as
select (recorded_at at time zone 'Europe/Madrid')::date as day,kind,mode,car,track,season,races,tier,
       count(*) as events,count(distinct receipt) as players,
       round(avg(ms)) as mean_ms,min(ms) as best_ms,
       count(*) filter(where place=1) as victories
from prl_private.alpha_events where kind not in ('active','session_start') group by 1,2,3,4,5,6,7,8;
revoke all on prl_private.alpha_live,prl_private.alpha_daily,prl_private.alpha_breakdown
  from public,anon,authenticated;

-- Hosted alpha has pg_cron. Local disposable PostgreSQL can run the same purge manually.
do $$begin
  if exists(select from pg_extension where extname='pg_cron') then
    perform cron.schedule('prl-alpha-events-retention','20 3 * * *',
      $sql$delete from prl_private.alpha_events where recorded_at<now()-interval '90 days'$sql$);
  end if;
end$$;
commit;
