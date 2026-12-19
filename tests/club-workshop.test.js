import test from 'node:test';
import assert from 'node:assert/strict';
import { VEHICLES } from '../src/config.js';
import { vehiclePowerClass } from '../src/vehicle-regulations.js';
import { loadCustomization } from '../src/vehicle-customization.js';
import { renderGarage, renderStudioPanel, renderStudioDetail, bindStudioPalette } from '../src/vehicle-collection-ui.js';

test('the workshop distinguishes owned cars and loans and has only one way back to the collection',()=>{
  const owned=renderGarage(null,'coda',{ownedVehicleIds:['coda','bambino']});
  const loan=renderGarage(null,'borough',{ownedVehicleIds:['borough'],testing:true});
  assert.match(owned,/Mis coches/);
  assert.match(loan,/Préstamo/);
  assert.match(loan,/studio-single/);
  assert.doesNotMatch(owned,/studio-single/);
  for(const html of [owned,loan]){
    assert.doesNotMatch(html,/data-club-nav|club-navigation/);
    assert.equal((html.match(/data-action="close-garage"/g)||[]).length,1);
    assert.match(html,/data-studio-panel="customize"[^>]+aria-controls="garage-panel"/);
    assert.match(html,/data-studio-panel="facts"[^>]+aria-controls="garage-panel"/);
    assert.match(html,/Ver ficha/);
  }
});

test('every car shows its factory ratings, class and original paint, with the correct controls',()=>{
  for(const v of VEHICLES){
    const cfg=loadCustomization(v,{getItem:()=>null});
    const panel=renderStudioPanel(v.id,'customize',cfg);
    const facts=renderStudioPanel(v.id,'facts');
    const summary=renderStudioDetail(v.id);
    assert.equal((summary.match(/<meter /g)||[]).length,3);
    for(const name of ['Velocidad','Control','Derrape']){
      assert.ok(summary.includes(name+' de serie'));
      assert.ok(facts.includes(name+' de serie'));
    }
    assert.ok(summary.includes(vehiclePowerClass(v).toUpperCase()));
    assert.ok(facts.includes(v.description));
    assert.doesNotMatch(facts+summary+panel,/undefined|NaN/);
    assert.ok(panel.includes('aria-pressed="true" data-studio-paint="'+v.color+'"'));
    assert.equal((panel.match(/aria-pressed="true"/g)||[]).length,1);
    assert.equal((panel.match(/data-studio-paint=/g)||[]).length,6);
    assert.equal((panel.match(/data-custom="color"/g)||[]).length,1);
    assert.equal((panel.match(/id="workshop-status"/g)||[]).length,1);
    assert.equal(panel.includes('id="vehicle-wrap-file"'),Boolean(v.prototype));
    assert.equal(panel.includes('data-custom="secondary"'),Boolean(v.prototype));
  }
});

test('quick paint bubbles through the native input and a custom shade clears the selection',()=>{
  const input=new EventTarget(),label={},edits=[];
  const swatches=[['De fábrica','#c9a45d'],['Rojo carrera','#eb3549']].map(([name,studioPaint])=>
    Object.assign(new EventTarget(),{dataset:{studioPaint},
      setAttribute(key,value){assert.equal(key,'aria-pressed');this.pressed=value;},
      getAttribute(key){assert.equal(key,'aria-label');return name;}}));
  const panel={querySelector:selector=>selector.includes('data-custom')?input:label,querySelectorAll:()=>swatches};
  input.addEventListener('input',event=>{assert.ok(event.bubbles);edits.push(input.value);});
  bindStudioPalette(panel);
  swatches[1].dispatchEvent(new Event('click'));
  assert.equal(label.textContent,'Rojo carrera');
  assert.deepEqual(swatches.map(s=>s.pressed),['false','true']);
  input.value='#557788';
  input.dispatchEvent(new Event('input',{bubbles:true}));
  assert.equal(label.textContent,'A medida');
  assert.deepEqual(swatches.map(s=>s.pressed),['false','false']);
  swatches[0].dispatchEvent(new Event('click'));
  assert.equal(label.textContent,'De fábrica');
  assert.deepEqual(edits,['#eb3549','#557788','#c9a45d']);
  assert.doesNotThrow(()=>bindStudioPalette({querySelector:()=>null}));
});

