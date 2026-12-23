-- Optional worker only. No auth trigger or email in the ledger.
begin;
create table prl_private.alpha_welcome (
  account uuid primary key references auth.users(id) on delete cascade,
  claimed_at timestamptz not null default now(),
  state text not null default 'claimed' check(state in ('claimed','accepted','review'))
);
alter table prl_private.alpha_welcome enable row level security;
revoke all on prl_private.alpha_welcome from public, anon, authenticated;

-- Only the server can claim one registered pilot. Concurrent callers cannot both win.
create function public.prl_claim_welcome(starts timestamptz, ends timestamptz)
returns table(pilot_id uuid, destination text)
language sql security definer set search_path='' as $$
  with candidate as (
    select u.id,u.email from auth.users u
    join prl_private.pilots p on p.account=u.id
    where u.created_at>=starts and u.created_at<ends and u.created_at<=now()
      and u.email_confirmed_at is not null and u.deleted_at is null and u.email<>''
      and (u.banned_until is null or u.banned_until<=now())
      and not exists(select 1 from prl_private.alpha_welcome w where w.account=u.id)
    order by u.created_at,u.id limit 1
  ), claimed as (
    insert into prl_private.alpha_welcome(account)
      select id from candidate on conflict do nothing returning account
  )
  select id,email::text from candidate join claimed on id=account
$$;
create function public.prl_finish_welcome(pilot_id uuid, accepted boolean)
returns void language sql security definer set search_path='' as $$
  update prl_private.alpha_welcome set state=case when accepted then 'accepted' else 'review' end
  where account=pilot_id and state='claimed'
$$;
revoke execute on function public.prl_claim_welcome(timestamptz,timestamptz), public.prl_finish_welcome(uuid,boolean) from public, anon, authenticated;
grant execute on function public.prl_claim_welcome(timestamptz,timestamptz), public.prl_finish_welcome(uuid,boolean) to service_role;
commit;
