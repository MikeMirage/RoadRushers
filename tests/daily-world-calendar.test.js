import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {areas,challenge,scopes,standings,utcDay,clock} from '../web/daily/calendar.js';

test('Reto mundial · las dos rotaciones coinciden en UTC y las portadas existen',()=>{
  const sql=readFileSync(new URL('../supabase/migrations/20261223225721_daily_world.sql',import.meta.url),'utf8');
  const tracks=sql.match(/tracks text\[\]:=array\[([^\]]+)/)[1].match(/'[^']+'/g).map(s=>s.slice(1,-1));
  assert.equal(new Set(tracks).size,4);
  for(let i=-14;i<28;i++){
    const c=challenge(utcDay(Date.UTC(2026,11,23+i)));
    assert.equal(c.fee,100);assert.equal(c.laps,3);
    assert.equal(c.id,tracks[(i+16)%4]);
    assert.ok(existsSync(new URL('../public/assets/prl/courses/'+c.photo+'.webp',import.meta.url)));
  }
  assert.equal(utcDay('2026-12-24T00:59:59+01:00'),'2026-12-23');
  assert.throws(()=>challenge('2026-02-29'));
  assert.equal(clock(60123),'1:00.123');
});

test('Reto mundial · el ámbito elegido limita los códigos compartidos',()=>{
  const all={country:'ES',continent:'EU',eu:'EU',region:'R1',town:'N2',street:'W3'};
  assert.deepEqual(areas('private',all),{});
  assert.deepEqual(areas('world',all),{});
  assert.deepEqual(areas('continent',all),{continent:'EU'});
  assert.deepEqual(scopes({scope:'eu',zones:areas('eu',all)}),['world','continent','eu']);
  assert.deepEqual(scopes({scope:'town',zones:areas('town',all)}),['world','continent','eu','country','region','town']);
  assert.deepEqual(areas('street',all),all);
});

test('Reto mundial · empate, rivales próximos y tiempo local oculto',()=>{
  const rows=Array.from({length:58},(_,i)=>({place:i+1,ms:10000+i*10,mine:i===54}));
  rows[53].ms=rows[54].ms;
  const {visible,gap}=standings(rows);
  assert.equal(visible.length,8);
  assert.equal(visible[4].mine,true);
  assert.equal(gap,21);
  assert.equal(standings(rows.map(r=>({...r,ms:r.mine?r.ms:null}))).gap,null);
  assert.equal(standings([]).visible.length,0);
});

test('Reto mundial · la jerarquía une calle, localidad, municipio y mundo',async()=>{
  const {resolveZones}=await import('../web/daily/coverage.js');
  const pilot={longitude:3.0821476,latitude:39.9055154,accuracy:5};
  const {zones}=resolveZones(pilot,{zones:{street:'W50894046',town:'N142778723'},labels:{}});
  assert.equal(zones.city,'R347644');
  assert.equal(zones.street,'W50894046');
  assert.equal(scopes({scope:'street',zones}).length,8);
  assert.equal(resolveZones({longitude:-3.7,latitude:40.4,accuracy:10},{zones:{},labels:{}}).zones.country,'ES');
});

test('El reloj de la jornada UTC se detiene a cero sin saltar al reto siguiente',async()=>{
  const {countdown}=await import('../web/daily/calendar.js');
  const end=Date.parse('2027-01-01T00:00:00Z');
  for(const [offset,label] of [[86400000,'24:00:00'],[3600010,'01:00:01'],[1,'00:00:01'],[0,'00:00:00'],[-1,'00:00:00']]){
    assert.equal(countdown('2026-12-31',end-offset),label);
  }
});

test('Una vuelta pendiente no sigue al piloto si cambia su consentimiento o su zona',async()=>{
  const {sameAudience}=await import('../web/daily/calendar.js');
  const a={scope:'country',zones:{country:'ES',continent:'EU'},share_replay:true};
  assert.ok(sameAudience(a,{...a,zones:{continent:'EU',country:'ES'}}));
  assert.ok(!sameAudience(a,{...a,share_replay:false}));
  assert.ok(!sameAudience(a,{...a,zones:{...a.zones,country:'FR'}}));
  assert.ok(!sameAudience(a,{scope:'private',zones:{}}));
  assert.ok(!sameAudience(a,null));
});
