import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,MeshBasicMaterial,Scene,Vector3} from 'three';
import {GarageView} from '../src/garage.js';
import {VEHICLES} from '../src/game-catalog.js';
import {serviceOnModel} from '../src/team-service.js';
import {disposeVehicle} from '../src/vehicle-modeler.js';
import {createHangarCrew} from '../studio/p2/hangar.js';

test('background mechanics match the fitted service crew without moving their feet or the car',async()=>{
  const stage=new Group(),shade=new MeshBasicMaterial();
  const {crew,soles,release,dress}=createHangarCrew(stage,shade);
  const view=Object.assign(Object.create(GarageView.prototype),{
    scene:new Scene(),mode:'customize',hangar:{suit:dress},
    displays:new Map(),models:new Map(),modelData:new Map(),
    pendingModels:new Map(),modelRequests:new Map(),readDust:()=>0,readSnow:()=>0,readFine:()=>0
  });
  const worldScale=o=>o.getWorldScale(new Vector3()).x;
  const close=(a,b,id)=>assert.ok(Math.abs(a-b)<1e-5,id+' '+a+' vs '+b);
  for(const {id} of VEHICLES){
    view.displays.set(id,new Group());
    await view.ensureModel(id);
    const model=view.modelData.get(id),original=model.group.scale.clone();
    view.dressCrew(model);
    const service=serviceOnModel(model,'engine');
    try{
      const active=service.root.getObjectByName('PRL_Crew');
      assert.equal(crew.length,3);
      assert.equal(stage.children.length,4);
      const positions=soles.geometry.getAttribute('position');
      for(const [i,{root}] of crew.entries()){
        close(worldScale(root),worldScale(active),id);
        const a=new Vector3().fromBufferAttribute(positions,i*8);
        const b=new Vector3().fromBufferAttribute(positions,i*8+1);
        close(a.distanceTo(b),.82*service.root.scale.x,id);
        const centre=a.lerp(new Vector3().fromBufferAttribute(positions,i*8+3),.5);
        close(centre.x,root.position.x,id);
        close(centre.z,root.position.z,id);
        close(root.position.y,0,id);
      }
      assert.deepEqual(model.group.scale,original);
      // A new fit can reuse the same paint colours.
      model.group.scale.multiplyScalar(.9);
      view.dressCrew(model);
      close(worldScale(crew[0].root),.9*worldScale(active),id);
    }finally{
      service.dispose();disposeVehicle(model);
      view.modelData.delete(id);view.models.delete(id);view.displays.delete(id);
    }
  }
  release();soles.geometry.dispose();shade.dispose();
});
