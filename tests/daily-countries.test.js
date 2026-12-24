import test from 'node:test';
import assert from 'node:assert/strict';
import {countryAt} from '../web/daily/countries.js';
import atlas from '../web/daily/countries.json' with {type:'json'};

const at=(longitude,latitude,accuracy=10)=>countryAt({longitude,latitude,accuracy});
const empty={zones:{},labels:{}};

test('offline lookup returns only zone IDs and Spanish labels, without a remote lookup',t=>{
  t.mock.method(globalThis,'fetch',()=>assert.fail('Unexpected network request'));
  assert.deepEqual(at(-3.7,40.4),{
    zones:{country:'ES',continent:'EU',eu:'EU'},
    labels:{country:'España',continent:'Europa',eu:'Unión Europea'}
  });
  assert.equal(at(3.02,39.7).zones.country,'ES'); // Mallorca
  assert.deepEqual(at(33.4,35.1).zones,{country:'CY',continent:'AS',eu:'EU'});
  assert.deepEqual(at(2.35,48.86).zones,{country:'FR',continent:'EU',eu:'EU'});
});

test('continent is independent of EU membership, including enclaves and southern latitudes',()=>{
  for(const [x,y,country,continent] of [
    [-0.12,51.5,'GB','EU'],[10.75,59.91,'NO','EU'],[8.53,47.37,'CH','EU'],
    [31.23,30.04,'EG','AF'],[28.48,-29.3,'LS','AF'],[-99.13,19.43,'MX','NA'],
    [-47.9,-15.8,'BR','SA'],[139.7,35.67,'JP','AS'],[151.2,-33.87,'AU','OC'],[0,-80,'AQ','AN']
  ])assert.deepEqual(at(x,y).zones,{country,continent});
});

test('border buffer grows with uncertainty and excludes mapped shores, lakes and open ocean',()=>{
  assert.equal(at(-117,49.025).zones.country,'CA');
  assert.equal(at(-117,48.975).zones.country,'US');
  for(const point of [[-117,49],[-117,49.025,5000],[-117,48.975,5000],
    [0,0],[-87,44],[2.66,39.545],[12.45,41.9],[180,60],[-180,60]])assert.deepEqual(at(...point),empty);
});

test('missing, coarse or malformed positions yield no suggestion',()=>{
  for(const arg of [null,undefined,{}, {longitude:-3.7,latitude:40.4}])assert.deepEqual(countryAt(arg),empty);
  for(const value of [-1,0,5001,NaN,Infinity,'10',null])assert.deepEqual(at(-3.7,40.4,value),empty);
  for(const point of [[181,40.4],[0,-90],['-3.7',40.4],[NaN,40.4]])assert.deepEqual(at(...point),empty);
});

test('simplified atlas has unique country codes, no player data and the 27 EU members',()=>{
  assert.equal(new Set(atlas.map(([code])=>code)).size,230);
  assert.equal(atlas.length,230);
  for(const [code,continent,name,data] of atlas){
    assert.match(code,/^[A-Z]{2}$/);
    assert.match(continent,/^(EU|NA|SA|AS|OC|AF|AN)$/);
    assert.ok(name&&data);
  }
  for(const code of 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' ')){
    assert.ok(atlas.some(([id])=>id===code),code);
  }
});
