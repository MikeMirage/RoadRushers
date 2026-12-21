import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Mesh,PerspectiveCamera,Vector3} from 'three';
import {marques,showroomBadge} from '../src/showroom-marques.js';
import {VEHICLES} from '../src/game-catalog.js';
import {showroomFit} from '../src/garage.js';

test('every body has one showroom marque regardless of its legacy save ID',()=>{
  const models=marques.flatMap(m=>m.models);
  assert.deepEqual(models.sort(),VEHICLES.map(v=>v.model).sort());
  for(const {model} of VEHICLES)assert.match(showroomBadge(model),/<svg .*<path .*<span>.+<\/span>/);
  assert.equal(showroomBadge('unknown'),'');
});

test('the showroom keeps roofs below the marque and wheels above the gauges',()=>{
  for(const height of [.7,1.7]){
    const car=new Mesh(new BoxGeometry(1.5,height,3.3));
    car.position.y=height/2;car.updateMatrixWorld();
    const target=new Vector3(0,height/2+.15,0),camera=new PerspectiveCamera(49,.9,.05,180);
    camera.position.setFromSphericalCoords(6.2,1.37,.65).add(target);
    camera.lookAt(target);camera.updateMatrixWorld();
    const fit=showroomFit(car,camera);
    for(const aspect of [.55,1,2.5]){
      camera.aspect=aspect;camera.zoom=fit(aspect);camera.updateProjectionMatrix();
      const positions=car.geometry.attributes.position;
      for(let i=0;i<positions.count;i++){
        const point=new Vector3().fromBufferAttribute(positions,i).applyMatrix4(car.matrixWorld).project(camera);
        assert.ok(Math.abs(point.x)<.861&&point.y<.301&&point.y>-.571);
      }
    }
    car.geometry.dispose();car.material.dispose();
  }
});
