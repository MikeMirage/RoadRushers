import test from 'node:test';
import assert from 'node:assert/strict';
import {VEHICLES} from '../src/game-catalog.js';
import {gridScore} from '../src/race-grid.js';
import {garageScore} from '../src/vehicle-regulations.js';
import {loadCustomization} from '../src/vehicle-customization.js';
import {renderStudioDetail,renderStudioPanel} from '../src/vehicle-collection-ui.js';

const car=id=>VEHICLES.find(v=>v.id===id);
const facts=(id,context)=>renderStudioPanel(id,'facts',context);

test('Lagos shows the Silver S15 starting score, distinct from its stock and garage scores',()=>{
  const v=car('fairwind');
  const score=gridScore(v,4,3,[1,1,1,0]);
  assert.equal(garageScore(null,v),286);
  assert.equal(garageScore({levels:{fairwind:4}},v),293);
  assert.equal(score,290);
  const html=facts(v.id,Object.freeze({score,cap:3,borrowed:false}));
  assert.match(html,/Salida · B 290</);
  assert.doesNotMatch(html,/B 286|B 293|Préstamo|N3 máx/);
  assert.match(html,/Velocidad de serie<\/dt><dd>126 km\/h</);
  assert.match(html,/0–100 de serie<\/dt><dd>5,9 s</);
  assert.equal(html.match(/data-studio-close-panel/g)?.length,2);
  const evo=facts('apex',{score:290,cap:3});
  assert.match(evo,/Velocidad de serie<\/dt><dd>128 km\/h</);
  assert.match(evo,/0–100 de serie<\/dt><dd>4,5 s</);
  assert.doesNotMatch(evo,/3,7 \/ 10|Silver S15/);
});

test('stock loans use the starting score without internal grade limits',()=>{
  for(const cap of [1,2,3,4]){
    const html=facts('sovereign',{score:371,cap,borrowed:true});
    assert.match(html,/Préstamo de serie/);
    assert.match(html,/Salida · A 371</);
    assert.doesNotMatch(html,/N\d+ máx/);
  }
  for(const cap of [undefined,0,2.5,5,6,'3']){
    const html=facts('fairwind',{score:289,cap});
    assert.match(html,/Salida · B 289/);
    assert.doesNotMatch(html,/máx\.|Préstamo|undefined|NaN/);
  }
});

test('race context stays local and does not alter general facts or customization',()=>{
  const v=car('fairwind');
  const cfg=loadCustomization(v,{getItem:()=>null});
  const grid={score:290,cap:3,borrowed:true};
  const factory=facts(v.id);
  assert.match(factory,/B 286 · Japón/);
  assert.match(factory,/Velocidad de serie<\/dt><dd>4,3 \/ 10</);
  const panel=renderStudioPanel(v.id,'customize',cfg);
  assert.match(panel,/Personalizar/);
  assert.match(panel,/data-custom="color"/);
  assert.match(facts(v.id,grid),/Préstamo de serie/);
  assert.equal(renderStudioPanel(v.id,'customize',{...cfg,...grid}),panel);
  assert.equal(facts(v.id),factory);
  assert.equal(facts(v.id,cfg),factory);
  assert.equal(facts(v.id,{...grid,score:'<img>'}),factory);
  assert.doesNotMatch(renderStudioDetail(v.id),/B 290|N3 máx\.|Préstamo/);
});
