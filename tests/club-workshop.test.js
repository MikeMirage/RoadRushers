import test from 'node:test';
import assert from 'node:assert/strict';
import { upgradedVehicle } from '../src/economy-config.js';
import { VEHICLES } from '../src/game-catalog.js';
import { options, keyFor, readKit, storeKit, validateKit } from '../studio/p2/fitment.js';
import { skins } from '../studio/p2/liveries.js';
import { resolveWorkshopKit, saveWorkshopKit } from '../src/workshop-vehicle.js';
import {scoreLabel} from '../src/car-progression.js';
import { garageScore } from '../src/vehicle-regulations.js';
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
    assert.ok(summary.includes(scoreLabel(garageScore(null,v))));
    assert.ok(facts.includes(v.description));
    assert.doesNotMatch(facts,/vehicle-review|cuatro modelos|target="_blank"/);
    assert.doesNotMatch(facts+summary+panel,/undefined|NaN/);
    assert.ok(panel.includes('aria-pressed="true" data-studio-paint="'+v.color+'"'));
    assert.equal((panel.match(/aria-pressed="true"/g)||[]).length,1);
    assert.equal((panel.match(/data-studio-paint=/g)||[]).length,6);
    assert.equal((panel.match(/data-custom="color"/g)||[]).length,1);
    assert.equal((panel.match(/id="workshop-status"/g)||[]).length,1);
    assert.doesNotMatch(panel,/\.glb|\/models\/|vehicle-review|garage-package/);
    assert.match(panel,/id="vehicle-wrap-file"/);
    for(const key of ['secondary','rimColor','glass','glassOpacity'])assert.ok(panel.includes('data-custom="'+key+'"'));
    const factory=['miura','cuneo','testa','midori','viper','rosso','enduro','volt','woking','molsheim','modena','sovereign','boxer','tridente','p1','spyder','zen','alsace16','zeta-c','iska','serpe','siete','yang','neyo','cyber','ingol-q','sangue','jade-y','zeta-7x','neyo-el','avatar-11','flecha88','corsa04','kurz17','marano49','prisma74','onix-h'].includes(v.id);
    for(const key of [...Object.keys(options),'plate','label']){
      const offered=['accessory','pipeStyle'].includes(key)?['apex','fairwind','bambino','coda'].includes(v.id):!(factory&&['engine','turbo','nitro','nitroFx'].includes(key));
      assert.equal(panel.includes('data-kit="'+key+'"'),offered,v.id+' / '+key);
    }
    if(factory){
      assert.equal(upgradedVehicle(v,2).acceleration,v.acceleration*1.015,v.id);
      assert.equal(upgradedVehicle(v,2).speed,v.speed);
    }
    assert.equal((panel.match(/data-kit-design=/g)||[]).length,21);
    assert.ok(panel.includes('data-kit-design="'+v.skin+'" aria-current="true"'));
    assert.equal((panel.match(/aria-current="true"/g)||[]).length,1);
    for(const skin of skins[v.model])assert.ok(panel.includes('data-kit-design="'+skin.id+'"'));
  }
});

test('distinct cars have independent parts and the starter pickup survives legacy slot migration',t=>{
  const entries=new Map();
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>entries.get(key)??null,setItem:(key,val)=>entries.set(key,val)
  }});
  t.after(()=>{if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage;});
  const pickup=validateKit('raptor',{plate:'PRL203',rims:3,skin:skins.raptor[3].id});
  entries.set(keyFor('raptor'),JSON.stringify(pickup));
  assert.equal(resolveWorkshopKit('stratos').skin,'');
  assert.equal(saveWorkshopKit('stratos',{skin:'',plate:'REPL01',wing:2}),true);
  assert.deepEqual(resolveWorkshopKit('coda'),pickup);
  assert.deepEqual(readKit('raptor'),pickup);
  assert.equal(storeKit('raptor',{...pickup,rims:1}),true);
  assert.equal(resolveWorkshopKit('coda').rims,1);
  assert.deepEqual(resolveWorkshopKit('stratos'),validateKit('stratos',{skin:'',plate:'REPL01',wing:2}));
  const untouched=resolveWorkshopKit('apex');
  assert.equal(saveWorkshopKit('c7-sport',{skin:skins.apex[0].id,lettering:1,label:'GP',engine:2}),true);
  assert.equal(resolveWorkshopKit('c7-sport').skin,skins['c7-sport'][0].id);
  assert.equal(resolveWorkshopKit('c7-sport').engine,2);
  assert.deepEqual(resolveWorkshopKit('apex'),untouched);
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

