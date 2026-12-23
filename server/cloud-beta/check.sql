-- Disposable empty PostgreSQL only. Emulate the authentication boundary locally.
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
\ir 001.sql
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
set role authenticated;
set test.uid='00000000-0000-0000-0000-000000000001';
select prl_save(0,'Ana','{"garage":["coda"]}');
select prl_save(1,'Ana','{"garage":["coda","borough"]}');
do $$begin
  begin perform prl_save(1,'Ana','{}'); raise exception 'stale save accepted';
  exception when raise_exception then if sqlerrm<>'save_conflict' then raise; end if; end;
  assert (select revision=2 from prl_load());
  begin perform prl_verified_best(null,'test',1,'x',null); raise exception 'client wrote a record';
  exception when insufficient_privilege then null; end;
  begin perform * from prl_private.pilots; raise exception 'profiles exposed';
  exception when insufficient_privilege then null; end;
end$$;
set test.uid='00000000-0000-0000-0000-000000000002';
do $$begin assert not exists(select from prl_load()); end$$;
select prl_save(0,'Pau','{"best":1}');
do $$begin assert not exists(select from prl_board('oasis')); end$$;
set role service_role;
do $$begin
 assert prl_verified_best('00000000-0000-0000-0000-000000000001','oasis',24000000,'coda','{}');
 assert prl_verified_best('00000000-0000-0000-0000-000000000002','oasis',25000000,'coda',null);
 assert prl_verified_best('00000000-0000-0000-0000-000000000002','oasis',23000000,'coda',null);
 assert not prl_verified_best('00000000-0000-0000-0000-000000000002','oasis',26000000,'coda',null);
end$$;
set role authenticated;
do $$begin
 assert (select count(*)=2 from prl_board('oasis'));
 assert (select place=1 and mine and nickname='Pau' and elapsed_us=23000000 from prl_board('oasis') where mine);
 assert not exists(select from prl_board('other'));
end$$;
reset role;
delete from auth.users;
do $$begin assert not exists(select from prl_private.bests); end$$;

\ir permissions.sql
\ir welcome-check.sql
