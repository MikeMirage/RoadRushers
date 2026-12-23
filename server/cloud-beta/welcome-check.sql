alter table auth.users add column email text,add column created_at timestamptz default now(),add column email_confirmed_at timestamptz default now(),add column deleted_at timestamptz,add column banned_until timestamptz;
\ir ../../supabase/migrations/20261223000500_alpha_welcome_queue.sql
insert into auth.users(id,email) values ('00000000-0000-0000-0000-000000000003','pilot@example.com');
set role authenticated;
set test.uid='00000000-0000-0000-0000-000000000003';
select prl_save(0,'Test','{}');
do $$begin
  begin perform * from prl_claim_welcome(now()-interval '1 hour',now());raise exception 'email exposed';
  exception when insufficient_privilege then null;end;
  assert not has_function_privilege('anon','public.prl_finish_welcome(uuid,boolean)','execute');
end$$;
set role service_role;
do $$begin
  assert not exists(select from prl_claim_welcome(now(),now()+interval '1 day'));
  assert (select destination='pilot@example.com' from prl_claim_welcome(now()-interval '1 hour',now()));
  assert not exists(select from prl_claim_welcome(now()-interval '1 hour',now()));
  perform prl_finish_welcome('00000000-0000-0000-0000-000000000003',true);
end$$;
reset role;
do $$begin assert (select state='accepted' from prl_private.alpha_welcome);end$$;
delete from auth.users;
do $$begin assert not exists(select from prl_private.alpha_welcome);end$$;
