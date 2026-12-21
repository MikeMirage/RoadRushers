import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {customCar,validateKit} from '../studio/p2/fitment.js'
import {CarFilm,loopSeconds} from '../studio/p2/cinema.js'
import {createPollenca} from '../studio/p2/film-pollenca.js'
import {crossingX,stopAt,leaveAt,journeyAt,journeyCuts,journeyFade,journeyPose,journeySeconds} from '../studio/p2/film-journey.js'
import {filmPrefs} from '../studio/p2/film-card.js'
import {cues,musicGain,voicing} from '../studio/p2/film-audio.js'
import {transmissionAt} from '../studio/p2/film-lap.js'

test('the coastal loop visits the arches in both directions and parks at Albercutx',()=>{
  assert.equal(filmPrefs('pollenca').location,'pollenca')
  assert.equal(journeySeconds,76)
  assert.equal(journeyPose(2.1).z,75.78)
  assert.equal(journeyPose(54).z,75.78)
  assert.equal(journeyPose(54).yaw,Math.PI)
  assert.deepEqual(journeyPose(journeySeconds),journeyPose(0))
  assert.deepEqual(journeyAt(-1),journeyAt(journeySeconds-1))
  assert.equal(journeyFade(0),1)
  assert.equal(journeyFade(journeySeconds),1)
  assert.equal(journeyFade(54),0)
  const cuts=[]
  for(let i=1;i<journeySeconds*60;i++){
    const a=journeyPose((i-1)/60),b=journeyPose(i/60)
    if(Math.hypot(a.x-b.x,a.z-b.z)>.09){
      assert.notEqual(b.shot,a.shot)
      cuts.push(b.shot)
    }else assert.ok(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-(a.v+b.v)/120)<1e-5)
    if(b.peak){
      assert.equal(b.v,0)
      assert.equal(b.distance,journeyPose(23).distance)
    }
    if(a.pass&&b.pass)assert.equal(b.height>a.height,b.slope>0)
  }
  assert.deepEqual(cuts,[4,6,8,10,11])
})

test('the long film idles during the drone orbit without replacing the circuit gearbox',()=>{
  const spec=voicing('p1').powertrain
  const before=transmissionAt(2,loopSeconds,spec)
  const frames=cues(journeySeconds,journeyAt,spec)
  assert.ok(frames.every(f=>Object.values(f).every(Number.isFinite)))
  assert.ok(frames.every(f=>f.speed<.2&&!f.scrub&&!f.crowd))
  assert.equal(frames[30*120].speed,0)
  assert.ok(frames[48*120].speed>0)
  for(const t of [2,20,28,40,51,59])assert.ok(musicGain(t,journeyAt,journeySeconds,spec)>0)
  assert.deepEqual(transmissionAt(2,loopSeconds,spec),before)
})

test('the crane, orbit, night and both phone orientations preserve the workshop',()=>{
  const car=customCar('p1',validateKit('p1',{})),film=new CarFilm()
  Object.assign(film,{active:true,paused:true,location:'pollenca'})
  const room=new T.Group(),set=createPollenca(room)
  const rest=car.wheels.map(w=>w.spin.rotation.x)
  const parked=[]
  for(let i=0;i<journeyCuts.length-1;i++){
    assert.equal(film.time,journeyCuts[i])
    assert.equal(film.dark(false),i>=10)
    const lap=film.advance(car,0)
    assert.equal(lap.state.shot,i)
    set.drive(lap.state)
    assert.equal(set.root.getObjectByName('Cine · Contrallum').visible,i===14)
    const pair=set.root.getObjectByName('pollenca-caiacs')
    const yellow=set.root.getObjectByName('Cine · Caiac groc')
    assert.equal(yellow.geometry.attributes.position.count,pair.userData.lemonVertexCount)
    if(!lap.state.pass&&!lap.state.peak){
      assert.equal(pair.geometry.drawRange.start,i>=11?pair.userData.lemonVertexCount:0)
      assert.equal(yellow.parent.visible,i>=11)
    }
    if(lap.state.peak)parked.push(car.wheels.map(w=>w.spin.rotation.x))
    for(const aspect of [390/844,844/390]){
      const camera=film.update(car,aspect)
      assert.ok(camera.fov>0&&camera.fov<130)
      if(!i)assert.ok(set.root.worldToLocal(camera.position.clone()).x<-11)
      assert.ok(camera.projectionMatrix.elements.every(Number.isFinite))
    }
    lap.restore()
    film.next()
  }
  assert.equal(film.time,0)
  const restart=film.advance(car,0)
  set.drive(restart.state)
  assert.equal(set.root.getObjectByName('pollenca-caiacs').geometry.drawRange.start,0)
  assert.equal(set.root.getObjectByName('Cine · Caiac groc').parent.visible,false)
  assert.equal(set.root.getObjectByName('Cine · Contrallum').visible,false)
  restart.restore()
  assert.deepEqual(parked[0],parked[1])
  assert.deepEqual(car.wheels.map(w=>w.spin.rotation.x),rest)
  film.location='dia'
  const lap=film.advance(car,0)
  assert.ok(!lap.state.chill&&lap.input.speed>40)
  assert.equal(film.update(car,1).far,100)
  lap.restore()
  set.dispose()
  assert.equal(room.children.length,0)
})

test('the carried kayak leaves a groove but no contact shadow, even after seeking',()=>{
  const set=createPollenca(new T.Group())
  const sand=set.root.getObjectByName('pollenca-arena')
  const shader={...T.ShaderLib.lambert,uniforms:{}}
  sand.material.onBeforeCompile(shader)
  const map=shader.uniforms.marks.value
  const {width,height,data}=map.image
  const sample=(x,z)=>data[Math.round((z-43)*height/162)*width+Math.round((-11.3-x)*width/27)]
  const visit=time=>set.drive({...journeyPose(time),time,scale:1,origin:new T.Vector3()})
  visit(2.1)
  const original=data.slice(),revision=map.version
  const lemon=sample(-13.4,74.95),amber=sample(-13.4,76.49)
  assert.ok(lemon<100&&amber<100)
  visit(52)
  assert.ok(sample(-13.4,74.95)>lemon+50)
  assert.equal(sample(-13.4,76.49),amber)
  assert.ok(sample(-15.3,74.73)<sample(-15.3,74.24),'the keel groove remains')
  assert.equal(map.version,revision+1)
  visit(65)
  visit(54)
  assert.equal(map.version,revision+1,'no per-frame upload')
  visit(4.2)
  assert.equal(map.version,revision+2)
  assert.deepEqual(data,original)
  set.dispose()
})

test('the reverse shot frames both kayaks before tracking even the longest car',()=>{
  const set=createPollenca(new T.Group())
  const pair=set.root.getObjectByName('pollenca-caiacs')
  const pos=pair.geometry.attributes.position
  const v=new T.Vector3()
  try{
    for(const id of ['p1','tempesta','raptor']){
      const car=customCar(id,validateKit(id,{}))
      const film=Object.assign(new CarFilm(),{active:true,paused:true,location:'pollenca'})
      for(const t of [4.21,4.74,5.2,6.79]){
        film.time=t
        const lap=film.advance(car,0)
        set.drive(lap.state)
        set.root.updateMatrixWorld(true)
        for(const aspect of [320/640,844/390,16/9]){
          const camera=film.update(car,aspect)
          if(t<5.3)for(let i=0;i<pos.count;i++){
            v.fromBufferAttribute(pos,i).applyMatrix4(pair.matrixWorld).project(camera)
            assert.ok(Math.abs(v.x)<.96&&v.y>0&&v.y<.94&&v.z<1,'both kayaks above the car')
          }
          for(const x of [-car.opt.axle,car.opt.axle])for(const z of [car.plateMount.z,-car.plateMount.z]){
            v.set(x,.4,z).applyMatrix4(car.body.matrixWorld).project(camera)
            assert.ok(Math.abs(v.x)<.95&&Math.abs(v.y)<.92&&v.z<1,'room for both bumpers')
          }
        }
        lap.restore()
      }
    }
  }finally{set.dispose()}
})

test('the driver waits before the stripes until both walkers clear the road',()=>{
  const stopped=journeyPose(stopAt)
  assert.ok(stopped.z-2.6>48+1.63)
  assert.ok(crossingX(stopAt)+2.34>-6)
  assert.ok(crossingX(leaveAt)-2.39>6.35)
  for(let t=stopAt;t<leaveAt;t+=1/30){
    const car=journeyPose(t)
    assert.equal(car.v,0)
    assert.equal(car.brake,1)
    assert.ok(Math.abs(car.distance-stopped.distance)<1e-8)
    assert.ok(Math.abs(car.z-stopped.z)<1e-8)
  }
  assert.ok(journeyPose(72).v>0)
})
