import test from 'node:test';
import assert from 'node:assert/strict';
import {VEHICLES} from '../src/game-catalog.js';
import {buildWorkshopVehicle,saveWorkshopKit,resolveWorkshopKit} from '../src/workshop-vehicle.js';
import {Scene} from 'three';
import {options,validateKit} from '../studio/p2/fitment.js';
import {skins} from '../studio/p2/liveries.js';
import {showDents} from '../src/garage-repair.js';

const models='burbuja kafer aichi enduro paris-2 b95 iska kurz17 marano49 neyo onix-h selene4 serpe volt yang'.split(' ');
for(const id of models)test(id+' keeps workshop bindings after remodelling',t=>{
  // Exercise the same texture bindings as WebGL without rasterising the artwork.
  const gradient=()=>({addColorStop(){}});
  const canvas=()=>{
    const el={};
    const ctx=new Proxy({canvas:el,createRadialGradient:gradient,createLinearGradient:gradient,
      measureText:()=>({width:24})},{get:(target,key)=>target[key]??(()=>{})});
    el.getContext=()=>ctx;
    return el;
  };
  const data=new Map();
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  for(const [key,value] of Object.entries({localStorage,document:{createElement:canvas},Path2D:class{}})){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  const spec=VEHICLES.find(v=>v.model===id);
  assert.ok(spec);
  for(const n of [1,2,3]){
    const previewKit=Object.fromEntries(Object.entries(options).map(([k,v])=>[k,Math.min(n,v.length-1)]));
    Object.assign(previewKit,{skin:skins[id][n-1].id,plate:'PRL057',label:'POCKET',visorMode:3,visorPilot:'Driver',visorTeam:'PRL'});
    const quality=n===2?'race':'garage';
    const expected=validateKit(id,previewKit,spec.id);
    assert.ok(saveWorkshopKit(spec.id,previewKit));
    assert.deepEqual(resolveWorkshopKit(spec.id),expected);
    const saved=JSON.parse(data.get('prl.p2.garage.1.'+spec.id));
    for(let i=1;i<=n;i++)assert.ok(saved.acquired.includes('rims='+i),'previous purchases');
    const model=buildWorkshopVehicle(spec,{quality,showPilot:true});
    try{
      const car=model.serviceCar;
      assert.deepEqual(model.kit,expected);
      assert.equal(model.kit.plate,'PRL057');
      for(const key of ['Placa','Rotulo','Parasol']){
        const material=model.materials[key];
        assert.ok(material?.map&&model.group.getObjectByProperty('material',material),key);
      }
      const {outlets}=car.power;
      assert.equal(outlets.length,[0,1,2,4][n]);
      for(const [i,tip] of outlets.entries()){
        for(const other of outlets.slice(0,i)){
          assert.ok(tip.position.distanceTo(other.position)>tip.r+other.r,'overlapping exhaust tips');
        }
      }
      assert.equal(model.skin.id,previewKit.skin);
      let panels=0;
      model.bodyRig.traverse(o=>{
        if(!o.isMesh||o.material!==model.materials.paint)return;
        panels++;
        const {wrapUV,wrapBlend,position}=o.geometry.attributes;
        assert.equal(wrapUV?.count,position.count);
        assert.equal(wrapBlend?.count,position.count);
      });
      assert.ok(panels>0);
      assert.equal(model.wheelSlots.length,4);
      for(const wheel of model.wheelSlots){
        assert.ok(Math.abs(wheel.steer.position.y-wheel.radius)<1e-5,'wheel contact');
        assert.equal(wheel.roll.parent,wheel.steer);
      }
      if(quality==='garage'){
        assert.ok(car.wingMount?.parent,'wing');
        for(const w of car.wheels)assert.equal(w.hub.parent,w.spin);
      }
      model.driverRig.show(true);
      model.setCustomization({color:'#ed3344',glass:'#264065',glassOpacity:.45,rimColor:'#ffbb55',caliperColor:'#31aaff'});
      assert.equal(model.materials.glass.opacity,.45);
      assert.equal(model.materials.rims.color.getHexString(),'ffbb55');
      assert.equal(model.materials.paint.color.getHexString(),'ed3344');
      assert.equal(model.materials.Pinzas.color.getHexString(),'31aaff');
      assert.ok(car.lights.length>=2&&car.stops.length>=2,'optics');
      model.setDust(.9,.4,.2);
      assert.equal(car.powder.value,.4);
      assert.equal(car.fineDust.value,.2);
      model.setDust(0);
      assert.equal(car.powder.value+car.fineDust.value,0);
      model.power.update({nitro:true,dt:.05});
      if(model.kit.nitro)assert.ok(model.bodyRig.getObjectByName('Llamaradas')?.visible);
      model.power.update({nitro:false,dt:.05});
      model.group.updateMatrixWorld(true);
      model.group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name));
      model.driverRig.show(false);
      if(n===3){
        const scene=new Scene(),original=new Map();
        model.bodyRig.traverse(o=>{if(o.isMesh)original.set(o,o.geometry);});
        showDents(scene,model,[{x:1,y:.38,z:0,force:.75}]);
        assert.ok([...original].some(([o,g])=>o.geometry!==g),'dent');
        showDents(scene,model,[]);
        for(const [o,g] of original)assert.equal(o.geometry,g);
      }
    }finally{model.dispose();}
  }
});
