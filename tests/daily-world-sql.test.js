import test from 'node:test';
import {VEHICLES} from '../src/game-catalog.js';
import {garageClass} from '../src/garage-order.js';
import {zoneRows} from '../scripts/daily-world-zones.mjs';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const migration=read('supabase/migrations/20261223225721_daily_world.sql');

test('daily beta exposes narrow invoker RPCs and keeps results separate from verified records',()=>{
  assert.doesNotMatch(migration,/prl_private\.(bests|free_beta)|security definer(?! set search_path='')/i);
  assert.equal(migration.match(/security invoker set search_path=''/g).length,14);
  assert.equal(migration.match(/enable row level security/g).length,6);
  assert.ok(migration.includes(zoneRows()));
  assert.match(migration,/primary key \(race_day,account,category\)/);
  assert.match(migration,/where excluded.ms<old.ms/);
  assert.match(migration,/returns table\(place bigint,nickname text,car text,category text,ms integer,mine boolean,country text,seq bigint,total bigint\)/);
});

test('daily classes use the production garage catalog, with no class input in the RPC',()=>{
  const cars=VEHICLES.map(v=>" ('"+v.id+"','"+garageClass(v)+"')").join(',\n');
  assert.ok(migration.includes('daily_cars(car,category) values\n'+cars+';'));
  assert.ok(migration.includes('public.prl_daily_submit(day_id text,track_id text,model text,millis integer,laps_ms jsonb,replay jsonb default null)'));
});

// PRL_TEST_POSTGRES=1 node --test tests/daily-world-sql.test.js
// Empty, disposable cluster. No TCP listener and no connection to Supabase.
if(process.env.PRL_TEST_POSTGRES==='1')test('daily UTC, permissions, bests, ties, scopes, privacy, withdrawal and deletion',()=>{
  const sql=`
    create role anon;
    create role authenticated;
    create role service_role;
    create schema auth;
    grant usage on schema auth to authenticated;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql as $$select current_setting('test.uid',true)::uuid$$;
    ${read('server/cloud-beta/001.sql')}
    ${migration}
    insert into auth.users select md5(i::text)::uuid from generate_series(1,60) i;
    insert into prl_private.pilots(account,nickname,revision,snapshot)
      select id,'Racer',1,'{}' from auth.users;
    do $$begin
      assert not exists(select from pg_proc where proname like '%daily_%'
                        and has_function_privilege('anon',oid,'execute'));
      assert not has_table_privilege('authenticated','prl_private.daily_profiles','select');
      assert not has_table_privilege('authenticated','prl_private.daily_world','insert');
      assert not has_table_privilege('authenticated','prl_private.daily_prizes','select');
      assert not has_function_privilege('authenticated','prl_private.daily_podium()','execute');
    end$$;
    set role authenticated;
    set timezone='Pacific/Kiritimati';
    do $$
    declare
      d text;
      track text;
      area jsonb:='{"continent":"EU","eu":"EU","country":"ES","region":"R348981","city":"R347644","town":"N142778723","street":"W50894046"}';
      sample text;
      bad_laps jsonb;
    begin
      assert prl_daily_today() is null and prl_daily_now() is null;
      begin perform prl_daily_profile('world','{}'); assert false; exception when insufficient_privilege then null;end;
      perform set_config('test.uid',md5('1'),false);
      d:=prl_daily_today();
      assert prl_daily_now()=floor(extract(epoch from statement_timestamp())*1000)::bigint;
      assert d=to_char(statement_timestamp() at time zone 'UTC','YYYY-MM-DD');
      track:=(array['world-sahara','norway-eight','sweden-mill','brasil-lama'])
        [1+((d::date-date '2026-12-23')%4+4)%4];
      assert prl_daily_get_profile()='{"scope":"private","zones":{},"share_replay":false}'::jsonb;
      begin perform prl_daily_submit(d,track,'fairwind',45000,jsonb_build_array(52000,null,45000)); assert false;
        exception when raise_exception then assert sqlerrm='daily_opt_in_required';end;
      for bad in 1..10 loop
        begin
          perform prl_daily_profile('street',case bad
            when 1 then area||'{"street":"Main Street"}'
            when 2 then area||'{"lat":42}'
            when 3 then area||'{"country":null}'
            when 4 then area||'{"street":"W0"}'
            when 5 then area||'{"continent":"AS"}'
            when 6 then area||'{"street":"W999999999999"}'
            when 7 then area||'{"town":"N30417672"}'
            when 8 then area||'{"city":"R340498"}'
            when 9 then area||'{"country":"FR"}'
            else area-'street' end);
          assert false;
        exception when raise_exception then assert sqlerrm='invalid_daily_zones';end;
      end loop;
      for i in 1..60 loop
        perform set_config('test.uid',md5(i::text),false);
        if i<=5 then assert prl_daily_profile('street',area);
        elsif i=6 then assert prl_daily_profile('eu','{"eu":"EU","country":"ES","continent":"EU"}');
        elsif i=7 then assert prl_daily_profile('continent','{"continent":"EU"}');
        elsif i=8 then assert prl_daily_profile('town','{"continent":"EU","country":"ES","region":"R348981","city":"R347644","town":"N30417672"}');
        else assert prl_daily_profile('world','{}');end if;
        assert prl_daily_submit(d,track,'fairwind',30000+greatest(i,2),jsonb_build_array(52000,null,30000+greatest(i,2)));
        if i=4 then assert not exists(select from prl_daily_board(d,'city'));end if;
        if i=6 then assert not exists(select from prl_daily_board(d,'country'));end if;
        if i=7 then assert not exists(select from prl_daily_board(d,'eu'));end if;
        if i=8 then assert not exists(select from prl_daily_board(d,'street'));end if;
      end loop;
      perform set_config('test.uid',md5('56'),false);
      assert (select count(*)=58 and min(place)=1 and min(place) filter(where mine)=56 from prl_daily_board(d,'world'));
      assert (select count(*)=50 and min(seq)=1 and max(seq)=50 and bool_and(total=60)
                and not bool_or(mine) and count(*) filter(where place=1)=2
              from prl_daily_board(d,'world',page_start=>0));
      assert (select count(*)=10 and min(seq)=51 and max(seq)=60 and bool_and(total=60)
                and min(seq) filter(where mine)=56
              from prl_daily_board(d,'world','all',50));
      assert (select count(*)=50 and min(seq)=5 and max(seq)=54 and bool_and(total=60)
              from prl_daily_board(d,'world','Sports',4));
      assert not exists(select from prl_daily_board(d,'world','all',-1));
      assert not exists(select from prl_daily_board(d,'world','all',2147483647));
      assert not exists(select from prl_daily_board(d,'world','all',60));
      assert not exists(select from prl_daily_board(d,'street','all',0));
      assert not exists(select from prl_daily_board('2000-01-01','world'));
      perform set_config('test.uid',md5('1'),false);
      assert (select count(*)=2 from prl_daily_board(d,'world') where place=1);
      assert (select count(*)=6 from prl_daily_board(d,'country'));
      assert (select count(country)=6 and min(country)='ES' from prl_daily_board(d,'world'));
      assert (select count(country)=1 and min(country) filter(where mine)='ES' from prl_daily_board(d,'street'));
      assert (select count(*)=8 from prl_daily_board(d,'continent'));
      assert (select count(*)=6 from prl_daily_board(d,'eu'));
      assert (select count(*)=5 and count(ms)=1 and bool_and(nickname<>'Racer')
              from prl_daily_board(d,'street'));
      select nickname into sample from prl_daily_board(d,'city') where mine;
      assert (select nickname<>sample and ms=30002 from prl_daily_board(d,'street') where mine);
      assert not prl_daily_submit(d,track,'fairwind',30002,jsonb_build_array(52000,null,30002));
      assert not prl_daily_submit(d,track,'fairwind',30003,jsonb_build_array(52000,null,30003));
      assert prl_daily_submit(d,track,'fairwind',29999,jsonb_build_array(52000,null,29999));
      assert (select ms=29999 and place=1 from prl_daily_board(d,'world') where mine);
      for bad_laps in select unnest(array[
        '[]'::jsonb,'[null,null,null]','[2000,null]','[2000,3000,4000,5000]','[1000,2000,3000]',
        '[999,2000,3000]','[2000,3000,86400001]','[2000,3000,2500.5]','["2000",null,null]',
        '[2000,3000,{}]','[2000,true,null]','[2000,[],null]','{}',null])
      loop
        begin perform prl_daily_submit(d,track,'fairwind',2000,bad_laps); assert false;
          exception when raise_exception then assert sqlerrm='invalid_daily_laps';end;
      end loop;
      for i in 1..3 loop
        begin
          perform prl_daily_submit(case when i=1 then '2000-01-01' else d end,
            case when i=2 then 'other' else track end,case when i=3 then 'other' else 'fairwind' end,2000,'[2000,null,null]');
          assert false;
        exception when raise_exception then assert sqlerrm='invalid_daily_challenge';end;
      end loop;
      -- #1 broke a Sports tie. Both world and Sports podiums notify #2.
      assert not exists(select from prl_daily_alerts());
      perform set_config('test.uid',md5('2'),false);
      assert (select count(*)=16 and bool_and(day=d) from prl_daily_alerts());
      assert (select count(*)=2 from prl_daily_alerts() where scope='street');
      assert (select count(*)=16 from prl_daily_alerts());
      assert (select count(car)=1 and count(category)=1 from prl_daily_board(d,'street'));
      assert (select count(*)=5 and bool_and(total=5) and count(country)=1 and count(ms)=1
                and count(car)=1 and count(category)=1 and bool_and(nickname<>'Racer')
              from prl_daily_board(d,'street','all',0));
      assert (select count(*)=1 and seq=5 and total=5 and country is null and ms is null
                and car is null and category='Sports'
              from prl_daily_board(d,'street','Sports',4) group by seq,total,country,ms,car,category);
      assert (select count(car)=1 and count(category)=5 from prl_daily_board(d,'street','Sports'));
      assert prl_daily_submit(d,track,'coda',40000,'[40000,40001,null]');
      assert not exists(select from prl_daily_board(d,'street','Offroad'));
      assert not exists(select from prl_daily_board(d,'street','Offroad',0));
      assert (select count(*)=1 and bool_and(mine and car='coda' and category='Offroad')
              from prl_daily_board(d,'world','Offroad'));
      assert (select count(*)=5 and count(ms)=1 from prl_daily_board(d,'street'));
      assert (select car='fairwind' and category='Sports' from prl_daily_board(d,'world') where mine);
      assert prl_daily_submit(d,track,'coda',29000,'[30000,29000,null]');
      assert (select car='coda' and place=1 from prl_daily_board(d,'world') where mine);
      assert (select count(*)=8 and bool_and(category='Sports') from prl_daily_alerts());
      perform set_config('test.uid',md5('1'),false);
      assert (select count(*)=8 and bool_and(category='all') from prl_daily_alerts());
      assert prl_daily_submit(d,track,'willy',29000,'[29000,null,30000]');
      assert not exists(select from prl_daily_alerts());
      perform set_config('test.uid',md5('2'),false);
      assert (select count(*)=8 and bool_and(category='Sports') from prl_daily_alerts());
      perform set_config('test.uid',md5('1'),false);
      assert prl_daily_submit(d,track,'willy',28000,'[29000,28000,30000]');
      perform set_config('test.uid',md5('2'),false);
      assert (select count(*)=5 from prl_daily_alerts() where category='Offroad');
      assert not exists(select from prl_daily_alerts() where category='Offroad' and scope='street');
      perform set_config('test.uid',md5('1'),false);
      assert prl_daily_profile('private','{}');
      assert not exists(select from prl_daily_alerts());
      assert prl_daily_get_profile()='{"scope":"private","zones":{},"share_replay":false}'::jsonb;
      begin perform prl_daily_profile('street',area); assert false;
        exception when raise_exception then assert sqlerrm='daily_zone_locked';end;
      perform set_config('test.uid',md5('2'),false);
      assert not exists(select from prl_daily_board(d,'street'));
      assert not exists(select from prl_daily_alerts() where scope in ('town','street'));
      assert not exists(select from prl_daily_board(d,'street','all',0));
      assert (select count(*)=5 from prl_daily_board(d,'country'));
    end$$;
    reset role;
    set role authenticated;
    do $$declare
      d text:=prl_daily_today();
      track text:=(array['world-sahara','norway-eight','sweden-mill','brasil-lama'])
        [1+((d::date-date '2026-12-23')%4+4)%4];
    begin
      -- #2 and #3 tie in the world standings. #2 also ties #5 for Sports.
      perform set_config('test.uid',md5('3'),false);
      assert prl_daily_submit(d,track,'willy',29000,'[29000,null,null]');
      perform set_config('test.uid',md5('5'),false);
      assert prl_daily_submit(d,track,'fairwind',30002,'[30002,null,null]');
      perform set_config('test.uid',md5('4'),false);
      assert prl_daily_submit(d,track,'borough',33500,'[33500,null,null]');
      assert prl_daily_submit(d,track,'viper',32500,'[32500,null,null]');
      perform set_config('test.uid',md5('6'),false);
      assert prl_daily_submit(d,track,'apex',20000,'[20000,null,null]');
      assert not exists(select from prl_daily_prizes());
    end$$;
    reset role;
    delete from auth.users where id=md5('6')::uuid;
    do $$begin
      assert (select count(*)=4 from prl_private.daily_prizes);
      assert (select count(*)=2 from prl_private.daily_prizes where category='all');
    end$$;
    -- Advance the fixtures through midnight without changing any system clocks.
    update prl_private.daily_world set race_day=race_day-1;
    update prl_private.daily_prizes set race_day=race_day-1;
    set role authenticated;
    do $$declare
      yesterday text:=to_char(prl_daily_today()::date-1,'YYYY-MM-DD');
    begin
      perform set_config('test.uid',md5('2'),false);
      assert prl_daily_profile('private','{}');
      for i in 1..2 loop
        assert (select count(*)=1 and bool_and(day=yesterday and category='all' and ms=29000 and car='coda')
                from prl_daily_prizes());
      end loop;
      perform set_config('test.uid',md5('3'),false);
      assert (select count(*)=1 and bool_and(category='all' and car='willy') from prl_daily_prizes());
      perform set_config('test.uid',md5('4'),false);
      assert (select count(*)=1 and bool_and(category='Supersports' and ms=32500) from prl_daily_prizes());
      perform set_config('test.uid',md5('5'),false);
      assert (select count(*)=1 and bool_and(category='Sports' and ms=30002) from prl_daily_prizes());
      perform set_config('test.uid',md5('1'),false);
      assert not exists(select from prl_daily_prizes());
    end$$;
    reset role;
    delete from auth.users where id=md5('2')::uuid;
    do $$begin assert (select count(*)=3 from prl_private.daily_prizes);end$$;
    delete from auth.users;
    do $$begin
      assert not exists(select from prl_private.daily_world);
      assert not exists(select from prl_private.daily_alerts);
      assert not exists(select from prl_private.daily_prizes);
      assert not exists(select from prl_private.daily_profiles);
    end$$;
    -- Isolated replay fixtures: 7 scored pilots and one yet to take part.
    insert into auth.users select md5(i::text)::uuid from generate_series(1,8) i;
    insert into prl_private.pilots(account,nickname,revision,snapshot)
      select id,'Private alias',1,'{}' from auth.users;
    do $$begin
      assert not has_function_privilege('authenticated','prl_private.daily_ranking(text,text,text)','execute');
      assert not has_table_privilege('authenticated','prl_private.daily_world','select');
    end$$;
    set role authenticated;
    do $$declare
      d text:=prl_daily_today();
      track text:=(array['world-sahara','norway-eight','sweden-mill','brasil-lama'])
        [1+((d::date-date '2026-12-23')%4+4)%4];
      area jsonb:='{"continent":"EU","eu":"EU","country":"ES","region":"R348981","city":"R347644","town":"N142778723","street":"W50894046"}';
      sample jsonb:='[[0,1,2,-3,4,5,6],[2000,1,2,3,4,-5,6]]';
      invalid jsonb;
      many jsonb;
    begin
      for i in 1..8 loop
        perform set_config('test.uid',md5(i::text),false);
        assert prl_daily_profile('street',area,true);
        assert prl_daily_get_profile()->>'share_replay'='true';
        if i<8 then
          assert prl_daily_submit(d,track,'apex',10000+i,jsonb_build_array(null,10000+i,null),
            jsonb_set(sample,'{1,0}',to_jsonb(10000+i)));
        end if;
        if i=4 then assert not exists(select from prl_daily_ghosts(d,'street'));end if;
      end loop;
      assert (select array_agg(delta order by delta)=array[-2,-1] and min(ms)=10006 and max(ms)=10007
              from prl_daily_ghosts(d,'street'));
      perform set_config('test.uid',md5('4'),false);
      assert (select array_agg(delta order by delta)=array[-2,-1,1,2]
                and array_agg(place order by delta)=array[2,3,5,6]::bigint[]
                and bool_and((replay->1->>0)::int=ms and ms<>10004)
                and bool_and(to_jsonb(g)-array['place','delta','ms','replay']='{}')
              from prl_daily_ghosts(d,'street','Sports') g);
      assert not exists(select from prl_daily_ghosts(d,'world','Offroad'));
      assert not exists(select from prl_daily_ghosts('2020-01-01','world'));
      assert not exists(select from prl_daily_ghosts(d,'private'));
      -- A revoked slot stays empty and can't be recovered by enabling it again.
      perform set_config('test.uid',md5('3'),false);
      assert prl_daily_profile('street',area,false);
      assert not exists(select from prl_daily_ghosts(d,'world'));
      begin perform prl_daily_submit(d,track,'apex',2000,'[2000,null,null]',sample);assert false;
        exception when raise_exception then assert sqlerrm='daily_replay_opt_in_required';end;
      assert prl_daily_profile('street',area,true);
      perform set_config('test.uid',md5('4'),false);
      assert (select array_agg(delta order by delta)=array[-2,1,2] from prl_daily_ghosts(d,'street'));
      -- A slower lap cannot replace the retained trace. An improved time without
      -- a trace removes it. A better class changes only the global neighbors.
      perform set_config('test.uid',md5('5'),false);
      assert not prl_daily_submit(d,track,'apex',11000,'[11000,null,null]');
      perform set_config('test.uid',md5('4'),false);
      assert exists(select from prl_daily_ghosts(d,'world') where delta=1 and ms=10005);
      perform set_config('test.uid',md5('5'),false);
      assert prl_daily_submit(d,track,'apex',9000,'[9000,null,null]');
      assert prl_daily_submit(d,track,'coda',2000,'[2000,null,null]',sample);
      perform set_config('test.uid',md5('1'),false);
      assert (select count(*)=1 and min(ms)=2000 from prl_daily_ghosts(d,'world') where delta=-1);
      assert not exists(select from prl_daily_ghosts(d,'world','Sports') where delta=-1);
      perform set_config('test.uid',md5('5'),false);
      assert prl_daily_profile('private','{}',true);
      assert prl_daily_get_profile()->>'share_replay'='false';
      perform set_config('test.uid',md5('1'),false);
      assert not exists(select from prl_daily_ghosts(d,'world') where ms=2000);

      select jsonb_agg(jsonb_build_array(i,0,0,0,0,0,0) order by i)
        into many from generate_series(0,1800) i;
      for invalid in select unnest(array[
        '[]'::jsonb, '{}', '[1,2]', '[[0,0,0,0,0,0,0]]', '[[0,1,2,3,4,5],[2000,1,2,3,4,5,6]]',
        '[[0,1,2,3,4,5,6],[0,1,2,3,4,5,6],[2000,1,2,3,4,5,6]]',
        '[[0,1,2,3,4,5,6],[1900,1,2,3,4,5,6],[1800,1,2,3,4,5,6],[2000,1,2,3,4,5,6]]',
        jsonb_set(sample,'{0,0}','1'),jsonb_set(sample,'{1,0}','1999'),
        jsonb_set(sample,'{0,1}','10000001'),jsonb_set(sample,'{1,3}','-10000001'),
        jsonb_set(sample,'{0,4}','100001'),jsonb_set(sample,'{1,6}','-100001'),
        jsonb_set(sample,'{0,2}','0.2'),jsonb_set(sample,'{0,2}','"1"'),
        jsonb_set(sample,'{0,5}','null'),jsonb_set(sample,'{1,5}','{}'),
        jsonb_set(many,'{1800,0}','2000')])
      loop
        begin perform prl_daily_submit(d,track,'apex',2000,'[2000,null,null]',invalid);assert false;
          exception when raise_exception then assert sqlerrm='invalid_daily_replay';end;
      end loop;
      assert prl_daily_submit(d,track,'apex',2000,'[2000,null,null]',jsonb_set(many-1800,'{1799,0}','2000'));
      perform set_config('test.uid',md5('2'),false);
      assert exists(select from prl_daily_ghosts(d,'world') where delta=-1 and jsonb_array_length(replay)=1800);
    end$$;
    reset role;
    do $$begin
      assert not exists(select from prl_private.daily_world
        where account in (md5('5')::uuid,md5('3')::uuid) and replay is not null);
    end$$;
  `;
  const dir=mkdtempSync('/tmp/prl-daily-');
  try{
    const result=spawnSync('sh',['-ec',`
      d="$1"
      initdb -D "$d/db" -A trust --no-locale -E UTF8 --no-sync >/dev/null
      pg_ctl -D "$d/db" -l "$d/log" -o "-h '' -k $d" -w start || { cat "$d/log"; exit 1; }
      trap 'pg_ctl -D "$d/db" -m fast stop >/dev/null' EXIT
      psql -X -h "$d" -d postgres -v ON_ERROR_STOP=1
    `,'sh',dir],{input:sql,encoding:'utf8'});
    assert.equal(result.status,0,result.stderr+result.stdout);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
