import {productionCount} from './roster.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {styleName,styleFlags} from '../studio/p2/anime.js';
import {defaultState,checked} from '../studio/p2/panel.js';
import {buildVehicle} from '../src/vehicles.js';
import {ShaderLib, Vector3, Scene, DirectionalLight, HemisphereLight, ShadowMaterial} from 'three';
import {VEHICLES,ORIGINAL_VEHICLES,NEW_VEHICLES} from '../src/game-catalog.js';
import {garageProfiles as slots,SURFACES} from '../src/game-catalog.js';
import {createCharacter} from '../src/team-character.js';
import {crewCount, jobs, pitService, serviceFor, serviceDuration} from '../src/team-service.js';
import {garageLighting} from '../studio/p2/hangar.js';
import {customCar,validateKit,confirmInstallation} from '../studio/p2/fitment.js';
import {registration} from '../studio/p2/plate.js';
import {series} from '../studio/p2/series.js';
import {skins} from '../studio/p2/liveries.js';

const profile={paint:'#1448be',accent:'#ffc523',foil:'#f44062'};

test('one factory car per chassis retains its slot and uses the body-specific performance ratings',()=>{
  assert.deepEqual(ORIGINAL_VEHICLES.map(v=>v.model).sort(),['apex','raptor','stratos','velo']);
  assert.equal(NEW_VEHICLES.length,productionCount-4);
  assert.equal(new Set(VEHICLES.map(v=>v.name)).size,productionCount);
  assert.equal(new Set(VEHICLES.map(v=>v.model)).size,productionCount);
  for(const o of series)assert.ok(VEHICLES.some(v=>v.model===o.id));
  for(const v of VEHICLES){
    const item=slots.find(x=>x.id===v.id);
    for(const key of ['number','batchIndex','factoryTier','unlock'])assert.equal(v[key],item[key]);
    assert.ok(Math.abs(v.speed*SURFACES.asphalt.speed*3.6-v.powertrain.top)<1e-6);
    assert.equal(v.handling.mass,v.powertrain.mass);
    assert.equal(v.looseGrip,v.powertrain.loose);
    assert.equal(skins[v.model].length,20);
    assert.equal(v.placeholder,false);
    assert.equal(v.skin,'');
  }
});

test('gloves have articulated fingers and both ankles stay weighted to the shins',()=>{
  for(const mechanic of [false,true]){
    const actor=createCharacter({...profile,mechanic});
    const {joints,skeleton,root}=actor;
    try{
      assert.equal(skeleton.bones.length,51);
      for(const side of ['L','R']){
        for(const name of ['Thumb','Index','Middle','Ring','Pinky']){
          let parent=joints['Hand_'+side];
          for(let joint=1;joint<=3;joint++){
            const bone=joints[name+joint+'_'+side];
            assert.equal(bone.parent,parent);
            parent=bone;
          }
        }
        const shin=skeleton.bones.indexOf(joints['Shin_'+side]);
        const foot=skeleton.bones.indexOf(joints['Foot_'+side]);
        const weights=new Set();
        for(const part of root.children.filter(o=>o.isSkinnedMesh)){
          const {skinIndex:a,skinWeight:w}=part.geometry.attributes;
          for(let i=0;i<a.count;i++){
            const total=w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i);
            assert.ok(Math.abs(total-1)<1e-5);
            if(a.getX(i)===foot&&a.getY(i)===shin&&w.getX(i)>0&&w.getY(i)>0)weights.add(w.getX(i));
          }
        }
        assert.ok(weights.size>=6,'interpolated ankle rings');
        actor.pose('run',.4);
        actor.reach(new Vector3(.15,.77,.27),1,side);
        root.updateMatrixWorld(true);
        assert.ok(skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)));
      }
    }finally{actor.dispose();}
  }
});

test('services have distinct stations and changing the exhaust only sends two people to the rear',()=>{
  assert.equal(Object.keys(jobs).length,15);
  for(const [piece,action] of Object.entries({skin:'paint',tires:'tool',plateStyle:'plate',label:'lettering',
    wing:'wing',neon:'neon',bodykit:'bodykit',engine:'engine',turbo:'turbo',exhaust:'exhaust',flame:'flame',rims:'rims',brakes:'brakes'})){
    assert.equal(serviceFor({},{[piece]:1},piece),action);
  }
  assert.equal(crewCount('exhaust'),2);
  const car=customCar('apex',validateKit('apex'));
  const service=pitService(profile,car.opt,'exhaust',car);
  try{
    service.step(2.23);
    const people=service.root.children.filter(o=>o.name==='PRL_Crew');
    assert.equal(people.length,2);
    assert.ok(people.every(o=>o.position.z<car.opt.rear));
  }finally{service.dispose();}
});

test('wheel service is reversible, exposes the hubs and restores the model on skip',()=>{
  const car=customCar('apex',validateKit('apex'));
  const service=pitService(profile,car.opt,'tool',car);
  const allWheels=shown=>car.wheels.every(w=>w.pivot.visible===shown);
  const height=car.root.position.y;
  try{
    for(const t of [2.18,4.4,2.18]){
      const changing=t<3;
      service.step(t);
      assert.equal(service.root.getObjectByName('Buje').visible,changing);
      assert.equal(service.root.getObjectByName('Rueda nueva').visible,changing);
      assert.ok(allWheels(!changing));
      assert.equal(car.root.position.y>height,changing);
    }
    assert.notDeepEqual(service.root.getObjectByName('Rueda retirada').position.toArray(),service.root.getObjectByName('Rueda nueva').position.toArray());
  }finally{service.dispose();}
  assert.equal(car.root.position.y,height);
  assert.ok(allWheels(true));
});

test('changing lights pulses their emission and cleanup restores its exact value',()=>{
  const car=customCar('stratos',validateKit('stratos'));
  const lamp=car.materials.Faros,baseline=lamp.emissiveIntensity;
  const service=pitService(profile,car.opt,'lights',car);
  try{
    const samples=new Set();
    for(let i=0;i<16;i++){
      service.step(2+i*.045);
      samples.add(lamp.emissiveIntensity);
    }
    assert.ok(samples.size>1);
    assert.equal(service.step(serviceDuration),false);
    service.step(2.42);
  }finally{service.dispose();}
  assert.equal(lamp.emissiveIntensity,baseline);
});

test('the crew carries the fitted plate texture and restores the original on skip',()=>{
  for(const id of ['apex','stratos','velo','raptor','c7-sport','s15','c992']){
    assert.equal(registration(id,'míke02'),'MIKE02');
    const car=customCar(id,validateKit(id,{plate:'MIKE02'}));
    const {face,y,z}=car.plateMount;
    const artwork=face.material.map={name:'MIKE02'};
    const job=pitService(profile,car.opt,'plate',car);
    try{
      const panel=job.root.getObjectByName('Matrícula');
      job.step(1.8);
      assert.ok(panel.visible&&!face.visible);
      assert.ok(panel.children.some(o=>o.material.map===artwork));
      job.step(3);
      assert.ok(Math.abs(panel.position.y-y)<1e-6);
      assert.equal(panel.position.z,z);
      job.step(4.2);
      assert.ok(!panel.visible&&face.visible);
      job.step(1.91);
    }finally{job.dispose();}
    assert.equal(face.visible,true);
    assert.equal(face.material.map,artwork);
  }
});

test('changing the garage light is reversible and preserves custom daytime settings',()=>{
  const scene=new Scene(),floor=new ShadowMaterial({color:'#431448',opacity:.28});
  const lamps=[new HemisphereLight('#fff3fa','#123456',.6),new DirectionalLight('#fab932',2.1),
    new DirectionalLight('#90bcee',.8),new DirectionalLight('#72fafa',1.376)];
  scene.environmentIntensity=.48;
  const setNight=garageLighting(scene,lamps,floor);
  const sample=()=>[scene.environmentIntensity,floor.color.toArray(),floor.opacity,
    ...lamps.map(l=>[l.intensity,l.color.toArray()])];
  for(const intensity of [.31,3.65]){
    lamps[1].intensity=intensity;
    const day=sample();
    setNight(true);
    const night=sample();
    assert.notDeepEqual(day,night);
    assert.ok(scene.environmentIntensity<day[0]);
    setNight(true);assert.deepEqual(sample(),night);
    setNight(false);assert.deepEqual(sample(),day);
    setNight(false);assert.deepEqual(sample(),day);
  }
  floor.dispose();
});

test('only a confirmed new part triggers service and ownership belongs to the slot',()=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const values=new Map();
  const storage={getItem:key=>values.get(key),setItem:(k,v)=>values.set(k,v)};
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
  try{
    const base=validateKit('apex'),gt=validateKit('apex',{wing:2});
    const install=(a,b,slot='apex')=>confirmInstallation(slot,'apex',a,b,'wing');
    assert.equal(values.size,0);
    assert.deepEqual(install(base,gt),{saved:true,piece:'wing'});
    assert.deepEqual(install(gt,base),{saved:true,piece:undefined});
    assert.deepEqual(install(base,gt),{saved:true,piece:undefined});
    assert.equal(install(base,gt,'other').piece,'wing');
    storage.setItem=()=>{throw Error('Quota exceeded');};
    assert.deepEqual(install(gt,{...gt,wing:3}),{saved:false});
  }finally{
    if(old)Object.defineProperty(globalThis,'localStorage',old);
    else delete globalThis.localStorage;
  }
});

test('service moves the chosen wing and tailpipes and leaves side pipes on the body',()=>{
  for(const id of ['apex','stratos','raptor','velo','c7-sport','s15','c992']){
    const car=customCar(id,validateKit(id,{wing:3,exhaust:3}));
    for(const [type,parts] of [['wing',[car.wingMount]],['exhaust',car.exhaustMounts]]){
      assert.equal(parts.length,type==='wing'?1:4);
      const saved=parts.map(o=>({o,rest:o.position.clone(),parent:o.parent,mesh:o.children[0]}));
      const job=pitService(profile,car.opt,type,car);
      function seated(){
        for(const {o,rest,parent,mesh} of saved){
          assert.ok(o.visible);
          assert.equal(o.parent,parent);
          assert.equal(o.children[0],mesh);
          assert.deepEqual(o.position.toArray(),rest.toArray());
        }
      }
      try{
        job.step(1.25);
        if(type==='exhaust'&&id==='velo')seated();
        else for(const {o,rest} of saved)assert.ok(o.position.z<rest.z-.3);
        job.step(3.41);seated();
        job.step(1.49);
      }finally{job.dispose();}
      seated();
    }
  }
});

test('the refit brings selected rims and tyres, removes the previous ones and keeps the hub',()=>{
  const old=customCar('apex',validateKit('apex',{rims:1}));
  const car=customCar('apex',validateKit('apex',{rims:3,tires:3,brakes:2}));
  const job=pitService(profile,car.opt,'rims',car,old);
  try{
    job.step(2.25);
    for(const [name,source] of [['Rueda nueva',car],['Rueda retirada',old]]){
      const parts=job.root.children.filter(o=>o.name===name);
      const meshes=new Set();
      for(const w of source.wheels)w.spin.traverse(o=>{if(o.isMesh)meshes.add(o.geometry);});
      assert.equal(parts.length,4);
      for(const obj of parts){
        assert.ok(obj.visible&&obj.children.length);
        assert.ok(!obj.getObjectByName('Disco de servicio'));
        obj.traverse(o=>{if(o.isMesh)assert.ok(meshes.has(o.geometry));});
      }
    }
    const stands=job.root.children.filter(o=>o.name==='Buje');
    assert.equal(stands.length,4);
    for(const stand of stands)assert.ok(stand.getObjectByName('Disco de servicio'));
  }finally{job.dispose();}
});

test('a purchase shows the previous assembly until the crew fits the new item',()=>{
  for(const [job,change,fit] of [
    ['lights',{bodykit:2},2.32],['bodykit',{bodykit:3},2.93],['paint',{skin:skins.apex[0].id},2.55],
    ['neon',{neon:2},2.68],['turbo',{turbo:3},2.93],['engine',{engine:2},2.93],
    ['lettering',{lettering:1,label:'PIT'},2.93],['flame',{exhaust:2,flame:2},1.47],['plate',{plate:'MIKE02'},2.93]
  ]){
    const before=customCar('apex',validateKit('apex'));
    const after=customCar('apex',validateKit('apex',change));
    const scene=new Scene();scene.add(after.root);
    const service=pitService(profile,after.opt,job,after,before);
    scene.add(service.root);
    try{
      for(const t of [0,fit-.01,fit,4.2,.34]){
        service.step(t);
        const shown=t<fit?before:after;
        assert.equal(service.displayedCar,shown,job);
        assert.equal(after.root.visible,t>=fit,job);
        assert.equal(before.root.visible,t<fit,job);
        assert.equal(shown.root.parent,scene);
        if(job==='lights')assert.equal(shown.lights.length,before.lights.length+(t>=fit?4:0));
        if(job==='plate'&&t<.5)assert.equal(shown.plateMount.face.visible,true);
      }
    }finally{service.dispose();}
    assert.deepEqual(scene.children,[after.root]);
    assert.equal(after.root.visible,true);
    assert.equal(after.plateMount.face.visible,true);
    assert.equal(service.displayedCar,after);
  }
});

test('a full kit uses one four-person stop and reveals all fitted parts when the wheels seat',()=>{
  const initial=validateKit('raptor',{wing:1});
  const build=validateKit('raptor',{bodykit:3,wing:3,rims:3,tires:1,brakes:2,engine:1,exhaust:2,neon:1});
  const before=customCar('raptor',initial),after=customCar('raptor',build);
  const scene=new Scene();scene.add(after.root);
  const job=serviceFor(initial,build,'bodykit');
  assert.equal(job,serviceFor(initial,build,'wing'));
  const service=pitService(profile,after.opt,job,after,before);
  scene.add(service.root);
  try{
    assert.equal(service.root.userData.crew,4);
    service.step(.35);
    assert.equal(service.displayedCar.kit,initial);
    assert.ok(before.wheels.every(w=>!w.pivot.visible));
    const stand=service.root.getObjectByName('Buje');
    const geometry=w=>new Set(w.hub.children.map(c=>c.geometry));
    for(const [t,chassis] of [[2.3,before],[2.87,after],[2.3,before]]){
      service.step(t);
      const sources=geometry(chassis.wheels.find(w=>w.front&&w.s===-1));
      let matches=0;
      stand.traverseVisible(o=>{if(o.isMesh&&sources.has(o.geometry))matches++;});
      assert.ok(matches>0);
      assert.equal(service.displayedCar.kit,initial);
    }
    service.step(3.49);assert.equal(service.displayedCar,before);
    service.step(3.51);assert.equal(service.displayedCar,after);
    service.step(4.35);assert.ok(after.wheels.every(w=>w.pivot.visible));
    service.step(1.9);
  }finally{service.dispose();}
  assert.deepEqual(scene.children,[after.root]);
  assert.equal(after.root.position.y,0);
  assert.ok(after.root.visible&&after.wheels.every(w=>w.pivot.visible));
  assert.ok(before.wheels.every(w=>w.pivot.visible));
});

test('actual carried mounts survive rewinding and skipping a confirmed purchase',()=>{
  for(const id of ['apex','stratos','velo','raptor','c7-sport','s15','c992']){
    const old=customCar(id,validateKit(id,{wing:1,exhaust:1}));
    const car=customCar(id,validateKit(id,{wing:3,exhaust:3}));
    const scene=new Scene();scene.add(car.root);
    for(const [job,mounts] of [['wing',[car.wingMount]],['exhaust',car.exhaustMounts]]){
      const rest=mounts.map(o=>o.position.clone());
      const service=pitService(profile,car.opt,job,car,old);scene.add(service.root);
      const fixed=job==='exhaust'&&id==='velo';
      try{
        for(const t of [0,1.45,3.1,1.45]){
          service.step(t);
          const inHand=t<2.93&&!fixed;
          mounts.forEach((o,i)=>{
            assert.equal(o.parent,inHand?old.body:car.body);
            if(inHand)assert.ok(!o.visible||o.position.z<rest[i].z-.35);
            else assert.deepEqual(o.position.toArray(),rest[i].toArray());
          });
        }
      }finally{service.dispose();}
      assert.deepEqual(scene.children,[car.root]);
      assert.ok(car.root.visible);
      mounts.forEach((o,i)=>{
        assert.equal(o.parent,car.body);
        assert.deepEqual(o.position.toArray(),rest[i].toArray());
        assert.ok(o.visible);
      });
    }
  }
});

test('both anime controls start on and explicit choices survive presets and test drives',()=>{
  const car=customCar('apex',validateKit('apex'));
  const base=defaultState(car);
  assert.ok(base.cel&&base.anime&&base.ink&&base.animeGain);
  for(const cel of [false,true])for(const anime of [false,true]){
    const choice={cel,anime};
    assert.deepEqual(styleFlags(styleName(choice)),choice);
    const restored=checked(choice,base);
    assert.equal(restored.cel,cel);
    assert.equal(restored.anime,anime);
  }
  assert.deepEqual(styleFlags(null),{cel:true,anime:true});
});

test('the paint flash and depth-tested stars follow the actual fit and clear on skip or rewind',()=>{
  for(const [id,job,kit,at] of [
    ['coda','bodykit',{bodykit:3},2.93],['apex','rims',{wing:2,tires:2,rims:3,engine:2},3.51],
    ['stratos','paint',{skin:skins.stratos[1].id},2.55],['velo','lights',{bodykit:2},2.32]
  ]){
    const vehicle=VEHICLES.find(v=>v.id===id);
    const model=buildVehicle(vehicle,{quality:'garage',previewKit:kit});
    const car=model.serviceCar,old=customCar(car.opt.id,validateKit(car.opt.id));
    const scene=new Scene();scene.add(car.root);
    const paint=car.materials.Esmalte,before=paint.color.clone();
    const shader={...ShaderLib.physical,uniforms:{}};
    paint.onBeforeCompile(shader);
    assert.ok(shader.fragmentShader.indexOf('float mainCut')>shader.fragmentShader.indexOf('vec3 toonLight'));
    const phase=shader.uniforms.uFit.value;
    assert.equal(shader.uniforms.uFitBody.value,car.body.matrixWorld);
    assert.ok(!car.shine.surfaces.has(car.materials.Cristal));
    const service=pitService(profile,car.opt,job,car,old);
    scene.add(service.root);
    const star=car.body.getObjectByName('Destellos de carrocería');
    let released=0;
    star.geometry.addEventListener('dispose',()=>released++);
    star.material.addEventListener('dispose',()=>released++);
    try{
      assert.ok(star.material.depthTest&&!star.material.depthWrite);
      assert.ok(star.geometry.attributes.position.count>=12);
      service.step(at-.01);assert.equal(phase.y,0);assert.equal(star.visible,false);
      service.step(at);assert.ok(phase.y>0&&star.visible);
      service.step(at+.32);const mid=phase.clone();
      service.step(at+.88);assert.equal(phase.y,0);assert.equal(star.visible,false);
      service.step(at+.32);assert.deepEqual(phase,mid);
      service.step(0);assert.equal(phase.y,0);
      service.step(at+.17);
    }finally{service.dispose();}
    assert.equal(released,2);assert.equal(star.parent,null);
    assert.equal(phase.y,0);assert.deepEqual(paint.color,before);
    assert.equal(car.root.visible,true);
    model.dispose();
  }
});

test('racing uses the lighter two-colour rim and never mounts workshop effects',()=>{
  for(const quality of ['race','rival']){
    const model=buildVehicle(VEHICLES[0],{quality});
    try{
      const shader={...ShaderLib.standard,uniforms:{}};
      model.materials.paint.onBeforeCompile(shader);
      assert.ok(shader.fragmentShader.includes('vec3 toonLight'));
      assert.ok(shader.fragmentShader.includes('mix(uRimCold,uRimWarm'));
      assert.equal(shader.uniforms.uFit,undefined);
      assert.equal(model.serviceCar.shine,undefined);
    }finally{model.dispose();}
  }
});

test('upgrade shots use separate stations and restore ride height and wheels when interrupted',()=>{
  const car=customCar('raptor',validateKit('raptor'));
  const rest=car.root.position.y;
  for(const [job,crew,prop] of [['engine',2,'Útil · Motor'],['gears',2,'Gato de transmisión'],
    ['tool',4,'Rueda retirada'],['suspension',4,'Amortiguador']]){
    const service=pitService(profile,car.opt,job,car,null,true);
    try{
      service.step(2.14);
      assert.equal(service.root.userData.crew,crew);
      assert.equal(service.root.getObjectByName(prop)?.visible,true,job);
      assert.equal(car.root.position.y>rest,job!=='engine');
      assert.ok(car.wheels.every(w=>w.pivot.visible===(job!=='tool')));
      if(job==='suspension'){
        const coil=service.root.getObjectByName(prop),x=Math.abs(coil.position.x);
        service.step(3.1);
        assert.ok(Math.abs(coil.position.x)<x);
      }
    }finally{service.dispose();}
    assert.equal(car.root.position.y,rest);
    assert.ok(car.wheels.every(w=>w.pivot.visible));
  }
});

test('Switching only the Silver kit print calls the paint crew',()=>{
  const current={bodykit:3,aeroPrint:1};
  assert.equal(serviceFor(current,{...current,aeroPrint:2},'bodykit'),'paint');
  assert.equal(serviceFor(current,{bodykit:2,aeroPrint:0},'bodykit'),'lights');
});
