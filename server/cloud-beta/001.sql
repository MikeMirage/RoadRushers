-- Apply as migration owner. The game never holds a privileged key.
begin;
create schema prl_private;
revoke all on schema prl_private from public, anon, authenticated;

create table prl_private.pilots (
  account uuid primary key references auth.users(id) on delete cascade,
  pilot uuid not null unique default gen_random_uuid(),
  nickname text not null check (char_length(nickname) between 2 and 20 and nickname !~ '[[:cntrl:]<>@]'),
  revision bigint not null check(revision > 0),
  snapshot jsonb not null check(jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<=524288),
  saved_at timestamptz not null default now()
);
-- Backup is untrusted. It cannot grant an official time or change another account.
create function public.prl_save(expected bigint, alias_name text, progress jsonb)
returns bigint language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); rev bigint;
begin
  if uid is null then raise insufficient_privilege; end if;
  if expected=0 then
    insert into prl_private.pilots(account,nickname,revision,snapshot)
    values(uid,trim(alias_name),1,progress) on conflict(account) do nothing returning revision into rev;
  else
    update prl_private.pilots set revision=revision+1, nickname=trim(alias_name),
      snapshot=progress,saved_at=now() where account=uid and revision=expected returning revision into rev;
  end if;
  if rev is null then raise exception 'save_conflict'; end if;
  return rev;
end $$;
create function public.prl_load()
returns table(pilot uuid,nickname text,revision bigint,snapshot jsonb,saved_at timestamptz)
language sql stable security definer set search_path='' as $$
  select pilot,nickname,revision,snapshot,saved_at from prl_private.pilots where account=auth.uid()
$$;

-- Only the trusted replay verifier writes here. The board identifier must include
-- layout, direction, physics, class/vehicle regulations and race conditions.
create table prl_private.bests (
  account uuid references prl_private.pilots(account) on delete cascade,
  board text check(char_length(board) between 1 and 2048),
  elapsed_us bigint not null check(elapsed_us>0),
  car text not null check(char_length(car) between 1 and 64),
  achieved timestamptz not null default now(),
  ghost jsonb check(jsonb_typeof(ghost)='object' and octet_length(ghost::text)<=2097152),
  primary key(board,account)
);
create index best_order on prl_private.bests(board,elapsed_us,achieved,account);
create function public.prl_verified_best(uid uuid,context_id text,micros bigint,model text,trajectory jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  insert into prl_private.bests as old(account,board,elapsed_us,car,ghost)
    values(uid,context_id,micros,model,trajectory)
    on conflict(board,account) do update set elapsed_us=excluded.elapsed_us,
    car=excluded.car,ghost=excluded.ghost,achieved=now()
    where excluded.elapsed_us<old.elapsed_us;
  return found;
end $$;
create function public.prl_board(context_id text)
returns table(place bigint,pilot uuid,nickname text,car text,elapsed_us bigint,mine boolean)
language sql stable security definer set search_path='' as $$
  with standings as (
    select row_number() over(order by b.elapsed_us,b.achieved,p.pilot) pos,
      p.pilot,p.nickname,b.car,b.elapsed_us,b.account=auth.uid() as mine
    from prl_private.bests b join prl_private.pilots p using(account) where b.board=context_id
  )
  select * from standings where pos<=50 or pos between
    (select pos from standings where mine)-4 and (select pos from standings where mine)+3 order by pos
$$;
revoke all on all tables in schema prl_private from public, anon, authenticated;
alter table prl_private.pilots enable row level security;
alter table prl_private.bests enable row level security;
revoke execute on function public.prl_save(bigint,text,jsonb), public.prl_load(),public.prl_board(text),
 public.prl_verified_best(uuid,text,bigint,text,jsonb) from public,anon,authenticated;
grant execute on function public.prl_save(bigint,text,jsonb),public.prl_load(),public.prl_board(text) to authenticated;
grant execute on function public.prl_verified_best(uuid,text,bigint,text,jsonb) to service_role;
commit;
