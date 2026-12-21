import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Mesh,PerspectiveCamera,Vector3} from 'three';
import {shotAt} from '../studio/p2/cinema.js';
import {marques,showroomBadge} from '../src/showroom-marques.js';
import {VEHICLES} from '../src/game-catalog.js';
import {showroomFit,showroomCut} from '../src/garage.js';

test('every body has one showroom marque regardless of its legacy save ID',()=>{
  const models=marques.flatMap(m=>m.models);
  assert.deepEqual(models.sort(),VEHICLES.map(v=>v.model).sort());
  for(const {model} of VEHICLES)assert.match(showroomBadge(model),/<svg .*<path .*<span>.+<\/span>/s);
  assert.equal(showroomBadge('unknown'),'');
});

test('the showroom keeps roofs below the marque and wheels above the gauges',()=>{
  for(const height of [.7,1.7]){
    const car=new Mesh(new BoxGeometry(1.5,height,3.3));
    car.position.y=height/2;car.updateMatrixWorld();
    const target=new Vector3(0,height/2+.15,0),camera=new PerspectiveCamera(49,.9,.05,180);
    camera.position.setFromSphericalCoords(6.2,1.37,.65).add(target);
    camera.lookAt(target);camera.updateMatrixWorld();
    const fit=showroomFit(car,camera,target);
    for(const aspect of [.55,1,2.5])for(let step=0;step<32;step++){
      camera.position.setFromSphericalCoords(6.2,1.37,step*Math.PI/16).add(target);
      camera.lookAt(target);camera.updateMatrixWorld();
      camera.aspect=aspect;camera.zoom=fit(aspect);camera.updateProjectionMatrix();
      const positions=car.geometry.attributes.position;
      for(let i=0;i<positions.count;i++){
        const point=new Vector3().fromBufferAttribute(positions,i).applyMatrix4(car.matrixWorld).project(camera);
        assert.ok(Math.abs(point.x)<.881&&point.y<.311&&point.y>-.581);
      }
    }
    car.geometry.dispose();car.material.dispose();
  }
});

test('each marque uses its own wall finish and tint',()=>{
  assert.deepEqual(new Set(marques.map(m=>m.finish)),new Set(['silver','satin','led']));
  for(const make of marques){
    assert.match(make.tone,/^#[0-9a-f]{6}$/);
    assert.equal(showroomBadge(make.models[0]).includes('linearGradient'),make.finish==='silver');
  }
});

test('the presentation wall loops between the marque and three detail lenses',()=>{
  for(const t of [-2.4,0,4.8,9.6,14.4,15.5])assert.equal(showroomCut(t).fade,0);
  for(const [i,shot] of [1,2,5].entries()){
    const cut=showroomCut(2.4+4.8*i);
    assert.equal(cut.fade,1);
    assert.equal(shotAt(cut.lensTime).shot,shot);
  }
});
