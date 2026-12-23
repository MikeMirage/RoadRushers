create or replace function prl_private.dispatch_alpha(force_check boolean default false) returns void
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
      headers:=jsonb_build_object('x-prl-ticket',nonce,'x-prl-check',force_check::text),body:='{}'::jsonb,timeout_milliseconds:=45000);
  end if;
end $$;
