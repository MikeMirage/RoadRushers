-- Self-reported Libre results never enter the verified standings.
create table prl_private.free_beta (
 account uuid references prl_private.pilots(account) on delete cascade,
 track text check(track ~ '^[A-Za-z0-9_-]{1,96}$'),
 car text not null check(car ~ '^[A-Za-z0-9_-]{1,64}$'),
 ms integer not null check(ms between 1000 and 86400000),
 achieved timestamptz not null default now(),
 primary key (track,account)
);
alter table prl_private.free_beta enable row level security;
revoke all on prl_private.free_beta from public,anon,authenticated;
create index free_pilot on prl_private.free_beta(account);

create function prl_private.free_submit(track_id text,model text,millis integer)
returns boolean language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null then raise insufficient_privilege; end if;
 perform 1 from prl_private.pilots where account=uid for update;
 if not found then raise exception 'missing pilot'; end if;
 if not exists(select from prl_private.free_beta where account=uid and track=track_id)
    and (select count(*) from prl_private.free_beta where account=uid)>=256
 then raise exception 'track limit'; end if;
 insert into prl_private.free_beta as old(account,track,car,ms)
 values(uid,track_id,model,millis)
 on conflict(track,account) do update set car=excluded.car,ms=excluded.ms,achieved=now()
 where excluded.ms<old.ms;
 return found;
end $$;
create function prl_private.free_board(track_id text)
returns table(place bigint,nickname text,car text,ms integer,mine boolean)
language sql stable security definer set search_path='' as $$
 with ranks as (
 select row_number() over(order by b.ms,b.achieved,p.pilot) pos,p.nickname,b.car,b.ms,b.account=auth.uid() own
 from prl_private.free_beta b join prl_private.pilots p using(account)
 where b.track=track_id and auth.uid() is not null)
 select * from ranks where pos<=50 or own order by pos
$$;
grant usage on schema prl_private to authenticated;
revoke all on function prl_private.free_submit(text,text,integer),prl_private.free_board(text) from public,anon;
grant execute on function prl_private.free_submit(text,text,integer),prl_private.free_board(text) to authenticated;
create function public.prl_free_submit(track_id text,model text,millis integer)
returns boolean language sql security invoker set search_path='' as $$
 select prl_private.free_submit(track_id,model,millis)
$$;
create function public.prl_free_board(track_id text)
returns table(place bigint,nickname text,car text,ms integer,mine boolean)
language sql stable security invoker set search_path='' as $$
 select * from prl_private.free_board(track_id)
$$;
revoke all on function public.prl_free_submit(text,text,integer),public.prl_free_board(text) from public,anon;
grant execute on function public.prl_free_submit(text,text,integer),public.prl_free_board(text) to authenticated;
