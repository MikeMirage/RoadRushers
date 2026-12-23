begin;
create extension if not exists pg_cron;
create extension if not exists pg_net;
create table prl_private.welcome_dispatch (
  id boolean primary key default true check(id),
  started timestamptz not null default now(), ticket uuid, expires timestamptz,
  request_id bigint
);
alter table prl_private.welcome_dispatch enable row level security;
revoke all on prl_private.welcome_dispatch from public,anon,authenticated;
insert into prl_private.welcome_dispatch default values;
create function public.prl_authorize_welcome(ticket uuid) returns timestamptz
language sql security definer set search_path='' as $$
  update prl_private.welcome_dispatch d set ticket=null
  where d.ticket=$1 and expires>now() returning started
$$;
revoke all on function public.prl_authorize_welcome(uuid) from public,anon,authenticated;
grant execute on function public.prl_authorize_welcome(uuid) to service_role;
create function prl_private.dispatch_alpha(force_check boolean default false) returns void
language plpgsql set search_path='' as $$
declare nonce uuid:=gen_random_uuid();
begin
  if force_check or exists(
    select 1 from auth.users u join prl_private.pilots p on p.account=u.id
    where u.created_at>=(select started from prl_private.welcome_dispatch)
      and u.email_confirmed_at is not null and u.deleted_at is null and u.email<>''
      and (u.banned_until is null or u.banned_until<=now())
      and not exists(select 1 from prl_private.alpha_welcome w where w.account=u.id)
  ) then
    update prl_private.welcome_dispatch set ticket=nonce,expires=now()+interval '50 seconds',
    request_id=net.http_post(url:='https://jaqltekqxrffsjiknxkc.supabase.co/functions/v1/prl-welcome',
      headers:=jsonb_build_object('x-prl-ticket',nonce),body:='{}'::jsonb,timeout_milliseconds:=45000);
  end if;
end $$;
revoke all on function prl_private.dispatch_alpha(boolean) from public,anon,authenticated;
-- End the alpha by unscheduling this job. No historic account backfill.
select cron.schedule('prl-alpha-welcome','* * * * *','select prl_private.dispatch_alpha()');
commit;
