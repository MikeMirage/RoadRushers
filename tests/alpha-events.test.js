import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {alphaEvents} from '../web/beta/events.js';

const consent='00000000-0000-0000-0000-000000000003';
function setup(t){
  let enabled=false,now=0;
  const calls=[],doc=new EventTarget();
  const events=alphaEvents(async(name,args)=>{
    if(name==='prl_alpha_consent'){
      if(args.choice!==null)enabled=args.choice;
      return enabled?consent:null;
    }
    assert.equal(name,'prl_alpha_event');
    calls.push(args);
    return enabled?'ok':'off';
  },doc,()=>now);
  t.after(()=>events.stop());
  return {events,calls,doc,at:t=>now=t,withdraw:()=>enabled=false};
}

test('telemetry starts off, never replays pre-consent actions and stops on withdrawal elsewhere',async t=>{
  const {events,calls,withdraw}=setup(t);
  assert.equal(await events.load(),false);
  assert.equal(await events.track('pack_open'),false);
  assert.throws(()=>events.setEnabled('true'),TypeError);
  await events.setEnabled(true);
  await events.load();
  assert.deepEqual(calls.map(c=>c.kind),['session_start']);
  withdraw();
  assert.equal(await events.track('pack_open'),false);
  assert.equal(events.enabled,false);
  await events.setEnabled(true);
  assert.notEqual(calls[0].visit,calls.at(-1).visit);
  await events.setEnabled(false);
  assert.equal(await events.track('pack_open'),false);
});

test('allowlisted events contain only structured fields with bounded values',async t=>{
  const {events,calls}=setup(t);
  await events.setEnabled(true);
  const race={track:'oasis-1',car:'p1',mode:'free',ms:55983,position:1};
  assert.ok(await events.track('race_finish',{...race,email:'private',token:'secret'}));
  const {visit,receipt,...payload}=calls.at(-1);
  assert.deepEqual(payload,{kind:'race_finish',...race});
  for(const key of ['car_unlock','garage_open','welcome_car']){
    assert.ok(await events.track(key,race));
    assert.deepEqual(calls.at(-1),{visit,receipt,kind:key,car:'p1'});
  }
  assert.ok(await events.track('race_start',race));
  assert.equal(calls.at(-1).ms,undefined);
  for(const field of [{car:'a@b.c'},{track:'a/b'},{ms:0},{ms:1.2},{mode:'custom'}])
    assert.equal(await events.track('race_finish',{...race,...field}),false);
  assert.equal(await events.track('location',race),false);
  assert.ok(await events.track('pass_progress',{season:1,races:0,tier:0}));
  assert.ok(await events.track('pass_claim',{season:3,races:60,tier:8}));
  assert.equal(await events.track('pass_claim',{season:4,races:60,tier:8}),false);
  assert.equal(await events.track('pass_claim',{season:1,races:60,tier:9}),false);
});

test('visible activity excludes hidden tabs, idle time and events after logout',async t=>{
  const {events,calls,doc,at}=setup(t);
  const change=hidden=>{doc.hidden=hidden;doc.dispatchEvent(new Event('visibilitychange'));};
  await events.setEnabled(true);
  at(15500);change(true);
  at(100000);change(false);
  at(105000);change(true);
  at(125000);change(false);
  at(235000);doc.dispatchEvent(new Event('keydown'));
  at(239000);change(true);
  events.stop();
  at(270000);change(false);
  at(280000);change(true);
  assert.deepEqual(calls.filter(c=>c.kind==='active').map(c=>c.ms),[15500,5000,35000]);
  assert.equal(await events.track('pack_open'),false);
});

test('a late response cannot restore tracking after logout, and failed opt-out stops local capture',async()=>{
  let resolve;
  const events=alphaEvents(()=>new Promise(r=>resolve=r));
  const load=events.load();
  events.stop();
  resolve('old');
  assert.equal(await load,false);
  const unknown=alphaEvents(async()=>({}));
  await assert.rejects(unknown.load());
  assert.equal(unknown.enabled,false);
  const offline=alphaEvents(async(name,args)=>{
    if(args.choice===false)throw Error('offline');
    return consent;
  });
  await offline.load();
  await assert.rejects(offline.setEnabled(false));
  assert.equal(offline.enabled,false);
});

// Explicit integration mode uses its own empty cluster, no TCP listener or cloud credentials.
if(process.env.PRL_TEST_POSTGRES==='1')test('authenticated RPCs, isolation, limits, aggregates and revocation',()=>{
  const migration=readFileSync(new URL('../supabase/migrations/20261223011439_alpha_events.sql',import.meta.url),'utf8');
  const sql=`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql as $$select current_setting('test.uid',true)::uuid$$;
    create schema prl_private;
    revoke all on schema prl_private from public,anon,authenticated;
    insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
    ${migration}
    do $$begin
      assert not has_function_privilege('anon','public.prl_alpha_consent(boolean)','execute');
      assert not has_function_privilege('anon','public.prl_alpha_event(uuid,uuid,text,text,text,text,integer,integer,integer,integer,integer)','execute');
      assert not has_table_privilege('authenticated','prl_private.alpha_daily','select');
      assert not has_table_privilege('authenticated','prl_private.alpha_events','select');
      assert not has_table_privilege('authenticated','prl_private.alpha_events','insert');
    end$$;
    set role authenticated;
    set test.uid='00000000-0000-0000-0000-000000000001';
    do $$declare r uuid; v uuid:=gen_random_uuid(); begin
      assert prl_alpha_consent(null) is null;
      r:=prl_alpha_consent(true);
      assert r=prl_alpha_consent(true);
      assert prl_alpha_event(r,v,'race_start','one','course','league')='ok';
      assert prl_alpha_event(r,v,'race_finish','one','course','league',30123,1)='ok';
      assert prl_alpha_event(r,v,'pass_claim',season=>2,races=>44,tier=>3)='ok';
      assert prl_alpha_event(r,v,'active',ms=>2000)='ok';
      begin perform prl_alpha_event(r,v,'other');raise exception 'invalid kind'; exception when check_violation then null;end;
      begin perform prl_alpha_event(r,v,'race_finish','one','a@b','free',1);raise exception 'invalid track'; exception when check_violation then null;end;
      begin perform prl_alpha_event(r,v,'pass_claim',season=>4,races=>0,tier=>1);raise exception 'invalid season'; exception when check_violation then null;end;
      begin perform prl_alpha_event(r,v,'pack_open',ms=>10);raise exception 'unexpected field'; exception when check_violation then null;end;
      perform set_config('test.uid','00000000-0000-0000-0000-000000000002',false);
      assert prl_alpha_event(r,v,'pack_open')='off';
      assert prl_alpha_consent(false) is null;
    end$$;
    reset role;
    do $$begin
      assert (select active_ms=2000 and players=1 and finishes=1 from prl_private.alpha_daily);
      assert (select victories=1 and best_ms=30123 from prl_private.alpha_breakdown where kind='race_finish');
      assert (select tier=3 from prl_private.alpha_breakdown where kind='pass_claim');
      assert (select recent_players=1 from prl_private.alpha_live);
    end$$;
    set role authenticated;
    set test.uid='00000000-0000-0000-0000-000000000001';
    do $$declare r uuid:=prl_alpha_consent(null); v uuid:=gen_random_uuid(); begin
      for i in 1..86 loop assert prl_alpha_event(r,v,'pack_open')='ok';end loop;
      assert prl_alpha_event(r,v,'pack_open')='limited';
      assert prl_alpha_consent(false) is null;
      assert r<>prl_alpha_consent(true);
      assert prl_alpha_event(r,v,'pack_open')='off';
    end$$;
    reset role;
    do $$begin assert not exists(select from prl_private.alpha_events);end$$;
    delete from auth.users;
    do $$begin assert not exists(select from prl_private.alpha_consents);end$$;
  `;
  const result=spawnSync('sh',['-ec',`
    d=$(mktemp -d /tmp/prl-analytics.XXXXXXXX)
    initdb -D "$d/db" -A trust --no-locale -E UTF8 >/dev/null
    trap 'pg_ctl -D "$d/db" -m fast stop >/dev/null' EXIT
    pg_ctl -D "$d/db" -l "$d/log" -o "-h '' -k $d" -w start || { cat "$d/log"; exit 1; }
    psql -X -h "$d" -d postgres -v ON_ERROR_STOP=1
  `],{input:sql,encoding:'utf8'});
  assert.equal(result.status,0,result.stderr+result.stdout);
});
