import test from 'node:test';
import assert from 'node:assert/strict';
import {VEHICLES} from '../src/game-catalog.js';
import {buildWorkshopVehicle} from '../src/workshop-vehicle.js';

test('pilot cutouts retain hood livery coordinates in the garage and on the road',t=>{
  // Only geometry is under test. Skip rasterising the artwork in Node.
  const gradient=()=>({addColorStop(){}});
  const canvas=()=>{
    const el={};
    const ctx=new Proxy({canvas:el,createRadialGradient:gradient,createLinearGradient:gradient,
      measureText:()=>({width:24})},{get:(target,key)=>target[key]??(()=>{})});
    el.getContext=()=>ctx;
    return el;
  };
  for(const [key,value] of Object.entries({document:{createElement:canvas},Path2D:class{}})){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  for(const [id,skin,engine] of [['apex','apex-ryu',0],['coda','raptor-racing-horizon',1]]){
    for(const quality of ['garage','race']){
      const model=buildWorkshopVehicle(VEHICLES.find(v=>v.id===id),{quality,showPilot:true,previewKit:{skin,engine}});
      try{
        model.driverRig.show(true);
        const panels=[];
        model.bodyRig.traverse(o=>{if(o.isMesh&&model.serviceCar.driverPaint.includes(o.material))panels.push(o);});
        assert.ok(panels.length);
        for(const mesh of panels){
          const {position,uv1,wrapUV,wrapBlend}=mesh.geometry.attributes;
          assert.equal(uv1.count,position.count);
          assert.equal(wrapUV?.count,position.count);
          assert.ok(wrapBlend.array.some(x=>x>.54));
        }
        model.driverRig.show(false);
        for(const mesh of panels)assert.equal(mesh.material,model.materials.paint);
      }finally{model.dispose();}
    }
  }
});
