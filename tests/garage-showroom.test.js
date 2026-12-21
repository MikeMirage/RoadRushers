import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Mesh,PerspectiveCamera,Vector3} from 'three';
import {shotAt} from '../studio/p2/cinema.js';
import {marques,showroomBadge,showroomMake} from '../src/showroom-marques.js';
import {VEHICLES} from '../src/game-catalog.js';
import {showroomFit,showroomCut} from '../src/garage.js';

test('every body has one showroom marque regardless of its legacy save ID',()=>{
  const models=marques.flatMap(m=>m.models);
  assert.deepEqual(models.sort(),VEHICLES.map(v=>v.model).sort());
  for(const {model} of VEHICLES){
    const badge=showroomBadge(model);
    if(model==='p1')assert.match(badge,/<img .*alt="PHANTOM"><span>BEYOND POWER<\/span>/);
    else assert.match(badge,/<svg .*<path .*<span>.+<\/span>/s);
  }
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
    assert.equal(showroomBadge(make.models[0]).includes('linearGradient'),make.finish==='silver'&&make.style!=='phantom');
  }
});

test('brand films stay consistent across models and use only detail lenses',()=>{
  const shots={F:1,W:2,B:5};
  for(const make of marques){
    for(const model of make.models)assert.equal(showroomMake(model),make);
    assert.ok(make.claim&&make.value);
    assert.match(make.grade,/^#[0-9a-f]{6}$/);
    for(const t of [-2.4,0,11.35,14.4,15.5])assert.equal(showroomCut(t,make).fade,0);
    assert.equal(showroomCut(13,make).copy,1);
    for(const [i,key] of [...make.shots].entries()){
      const cut=showroomCut((i+.5)*11.35/make.shots.length,make);
      assert.equal(cut.fade,1);
      assert.equal(shotAt(cut.lensTime).shot,shots[key]);
    }
  }
});

test('graphic idents skip car footage while racing cuts faster than touring',()=>{
  for(const model of ['borough','neyo','paris-2']){
    for(let t=1;t<11;t+=.5){
      const cut=showroomCut(t,showroomMake(model));
      assert.equal(cut.fade,0);
      assert.equal(cut.copy,1);
    }
  }
  assert.ok(showroomMake('apex').shots.length>showroomMake('rosso').shots.length);
});

test('the P-One keeps its save slot and carries the PHANTOM signature',()=>{
  const car=VEHICLES.find(v=>v.id==='p1');
  assert.equal(car.name,'PHANTOM P-One');
  const make=showroomMake(car.model);
  assert.equal(make.name+': '+make.claim,'PHANTOM: BEYOND POWER');
  assert.equal(make.shots,'');
  assert.equal(make.style,'phantom');
  assert.equal(showroomMake('woking').name,'Bramley');
});
