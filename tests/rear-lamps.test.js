import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Scene,Texture,Vector3} from 'three';
import {buildCar,catalog} from '../studio/p2/cars.js';
import {customCar,validateKit} from '../studio/p2/fitment.js';
import {VEHICLES} from '../src/game-catalog.js';
import {TRACKS} from '../src/config.js';
import {RaceSession,makeRaceTrack} from '../src/race.js';
import {RivalFleet} from '../src/rival-fleet.js';
import {buildVehicle,setBrakeLights} from '../src/vehicles.js';

test('each chassis has its own rear signature, two stop lenses and an elevated brake light',()=>{
  const signatures={alsace16:'Corona de freno', 'zeta-c':'Freno de racimo',iska:'Freno de espátula',serpe:'Freno en Y',tridente:'Aro de freno',p1:'Freno curvo',spyder:'Célula roja',zen:'Cuchilla de freno',stern:'Tulipa roja',apex:'Freno de tres celdas',stratos:'Corona de posición',velo:'Tope cromado',raptor:'Freno de caja','c7-sport':'Freno GT',s15:'Freno Spec-R',c992:'Freno Carrera'};
  for(const {id} of catalog){
    const {body,stops,materials}=buildCar(id,{batch:false});
    const circles=['hakone','aichi','rotor','buggy','kafer','classic','rosso','enduro'];
    const signature=signatures[id]??(circles.includes(id)?'Óptica de freno':'Freno');
    assert.ok(body.getObjectByName(signature),id);
    const high=body.getObjectByName(id==='velo'?'Freno de carrera':'Freno elevado');
    assert.equal(high.material,materials.FrenoAlto);
    assert.notEqual(high.material,materials.Pilotos);
    assert.equal(stops.length,3);
    const [a,b,c]=stops;
    assert.equal(a[0],-b[0]);assert.equal(a[1],b[1]);assert.equal(a[2],b[2]);
    assert.ok(c[1]>a[1]&&c[0]===0);
    assert.ok(stops.every(([x,y,z])=>Number.isFinite(x+y+z)&&z<0));
    assert.notEqual(materials.Pilotos,materials['Posición']);
    assert.ok(materials['Posición'].emissiveIntensity>0);
  }
});

test('all three glints move with dented lenses, keep depth testing and release their geometry',()=>{
  for(const {id} of catalog){
    const car=customCar(id,validateKit(id,{exhaust:3,wing:3,neon:1,plate:'MIKE02'}));
    const power=car.power.mount();
    const glow=car.body.getObjectByName('Halo de frenada');
    assert.ok(glow&&!glow.visible);
    assert.equal(glow.material.depthTest,true);assert.equal(glow.material.depthWrite,false);
    const coords=glow.geometry.attributes.position;
    assert.equal(coords.count,12);
    for(const [i,center] of car.stops.entries()){
      const first=new Vector3().fromBufferAttribute(coords,i*4);
      const opposite=new Vector3().fromBufferAttribute(coords,i*4+2);
      assert.ok(first.distanceTo(opposite)>.08);
      assert.ok(first.lerp(opposite,.5).distanceTo(new Vector3(...center))<1e-5);
    }
    let lens,high;
    car.body.traverse(o=>{
      if(o.material===car.materials.Pilotos)lens=o.geometry.attributes.position;
      if(o.material===car.materials.FrenoAlto)high=o.geometry.attributes.position;
    });
    const x=coords.getX(0),z=coords.getZ(8);
    for(let i=0;i<lens.count;i++)lens.setX(i,lens.getX(i)+.1);
    lens.needsUpdate=true;
    power.update({dt:1/60,brake:true});
    assert.ok(glow.visible&&Math.abs(coords.getX(0)-x-.1)<1e-5);
    assert.equal(coords.getZ(8),z);
    for(let i=0;i<high.count;i++)high.setZ(i,high.getZ(i)+.05);
    high.needsUpdate=true;
    power.update({dt:1/60,brake:true});
    assert.ok(Math.abs(coords.getZ(8)-z-.05)<1e-5);
    power.update({dt:1/60,brake:false});
    assert.ok(!glow.visible);
    power.dispose();
    assert.ok(!glow.parent);
  }
});

test('race batches retain the stop circuit separately from the steady rear position guides',()=>{
  for(const id of ['apex','stratos','velo','coda','c7-sport']){
    const vehicle=VEHICLES.find(v=>v.id===id);
    const car=buildVehicle(vehicle,{quality:'race'});
    try{
      const steady=car.materials['Posición'],level=steady.emissiveIntensity;
      const stop=car.materials.Pilotos;
      const lamps=[];
      car.bodyRig.traverse(o=>{if(o.material===stop)lamps.push(o);});
      assert.equal(lamps.length,1);
      const bounds=new Box3().setFromObject(lamps[0]);
      assert.ok(bounds.min.x<0&&bounds.max.x>0&&bounds.max.z<0);
      for(const b of [0,1,.65,0]){
        setBrakeLights(car.brakeMaterials,b);
        car.power.update({dt:1/60,brake:b});
        const glow=car.bodyRig.getObjectByName('Halo de frenada');
        assert.equal(glow.visible,!!b);
        assert.equal(stop.emissiveIntensity,b*2.6);
        assert.equal(car.materials.FrenoAlto.emissiveIntensity,b*2.6);
        assert.equal(steady.emissiveIntensity,level);
      }
    }finally{car.dispose();}
  }
});

test('each rival controls its own three stops without dimming the position guides',()=>{
  const circuit=makeRaceTrack(TRACKS[0]).circuit;
  for(const id of ['apex','stratos','velo','coda']){
    const session=new RaceSession(circuit,VEHICLES.find(v=>v.id===id),{count:4,interaction:'contact'});
    const texture=new Texture(),fleet=new RivalFleet(new Scene(),session,texture);
    try{
      const lenses=fleet.parts.filter(part=>part.geometry.hasAttribute('aBrake'));
      assert.deepEqual(lenses.map(p=>p.material.name).sort(),['FrenoAlto','taillights']);
      const steady=fleet.parts.find(p=>p.material.name==='Posición');
      assert.equal(steady.geometry.hasAttribute('aBrake'),false);
      Object.assign(session.rivals[0].drive,{braking:true,brake:1});
      fleet.update(1/60,1,true);
      for(const part of lenses)assert.deepEqual([...part.geometry.getAttribute('aBrake').array],[1,0,0]);
      fleet.update(1/60,1,false);
      assert.deepEqual([...fleet.brakes.array],[0,0,0]);
    }finally{fleet.dispose();texture.dispose();}
  }
});
