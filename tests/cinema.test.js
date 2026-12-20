import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog} from '../studio/p2/cars.js'
import {customCar,validateKit} from '../studio/p2/fitment.js'
import {CarFilm,loopSeconds} from '../studio/p2/cinema.js'
import {coursePoint,drivingAt,length} from '../studio/p2/film-lap.js'
import {filmPrefs,saveFilmPrefs,composeFrame} from '../studio/p2/film-card.js'
import {fileName,exportSize} from '../studio/p2/film-export.js'

test('a film loop is one uninterrupted closed flying lap with acceleration, braking and a continuous tangent',()=>{
  const from=drivingAt(0,loopSeconds),end=drivingAt(loopSeconds-.0001,loopSeconds)
  assert.ok(Math.hypot(from.x-end.x,from.z-end.z)<.004)
  assert.ok(Math.abs(from.yaw-end.yaw)<.001)
  let prev=from,brake=false,straight=false,curve=false
  for(let i=1;i<684;i++){
    const p=drivingAt(i/30,loopSeconds)
    const step=Math.hypot(p.x-prev.x,p.z-prev.z)
    assert.ok(step>.45&&step<1.1,'metres per frame '+step)
    assert.ok(Math.abs(step-p.v/30)<.075)
    brake||=p.brake>.85
    straight||=Math.abs(p.curvature)<.001
    curve||=Math.abs(p.curvature)>.02
    prev=p
  }
  assert.ok(brake&&straight&&curve)
  const seam=coursePoint(-.0001)
  assert.ok(Math.hypot(seam.x,seam.z)<.0002)
  assert.deepEqual(coursePoint(length),coursePoint(0))
})

test('on both circuits all workshop chassis steer, roll, spin, brake and return to the untouched workshop pose',()=>{
  for(const {id} of catalog){
    const car=customCar(id,validateKit(id,{})),film=new CarFilm()
    const pose=()=>[...car.body.rotation.toArray(),car.body.position.y,...car.wheels.flatMap(w=>[w.spin.rotation.x,w.pivot.rotation.y])]
    const before=pose()
    film.active=true
    assert.equal(film.advance(car,.02),undefined)
    assert.equal(film.dark(true),true)
    film.location='dia';film.time=5
    const lap=film.advance(car,1/30)
    assert.equal(film.dark(true),false)
    assert.ok(Math.abs(car.body.rotation.z)>.015)
    assert.ok(car.wheels.every(w=>Math.abs(w.spin.rotation.x)>1))
    assert.ok(car.wheels.filter(w=>w.front).every(w=>Math.abs(w.pivot.rotation.y)>.01))
    assert.ok(lap.input.brake>0&&lap.input.speed>40)
    const day=pose()
    lap.restore()
    assert.deepEqual(pose(),before)
    film.location='noche';film.paused=true
    assert.equal(film.dark(false),true)
    film.advance(car,.5)
    assert.deepEqual(pose(),day)
    lap.restore()
    for(let i=0;i<7;i++){
      film.next()
      film.advance(car,.05)
      const cam=film.update(car,390/844)
      assert.ok(cam.fov>0&&cam.fov<130&&cam.position.toArray().every(Number.isFinite))
      lap.restore()
    }
    film.location='garaje'
    assert.equal(film.advance(car,.1),undefined)
    assert.deepEqual(pose(),before)
    assert.equal(film.dark(false),false)
  }
})

test('cinema saves the location and team without overwriting the league profile and survives blocked storage',()=>{
  const desc=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const values=new Map([['prl.league.v2','{"name":"Alex"}']])
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}})
  try{
    assert.equal(filmPrefs('other').location,'garaje')
    const prefs=filmPrefs('noche')
    assert.equal(prefs.pilot,'Alex')
    assert.ok(saveFilmPrefs({...prefs,pilot:'B',team:'Racing',badge:2,visible:false}))
    assert.deepEqual(filmPrefs(),{...prefs,team:'Racing',badge:2,visible:false})
    assert.equal(values.get('prl.league.v2'),'{"name":"Alex"}')
    assert.equal(filmPrefs('dia').location,'dia')
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('unavailable')}})
    assert.equal(filmPrefs().pilot,'Piloto')
    assert.equal(saveFilmPrefs(prefs),false)
  }finally{
    if(desc)Object.defineProperty(globalThis,'localStorage',desc)
    else delete globalThis.localStorage
  }
})

test('video is even sized and compositing exports only the render and optional card',()=>{
  assert.deepEqual(exportSize(780,1688,true),[780,1688])
  for(const [width,height] of [[1081,2241],[4000,2048],[1301,1803]]){
    const [w,h]=exportSize(width,height,true)
    assert.ok(w%2===0&&h%2===0&&w<=1920&&h<=1920&&w*h<=2073600)
    assert.ok(Math.abs(w/h-width/height)<.005)
  }
  const layers=[],target={width:780,height:1688,getContext:()=>({drawImage:src=>layers.push(src)})}
  const card={width:900,height:252}
  composeFrame(target,'render',card)
  composeFrame(target,'render',null)
  assert.deepEqual(layers,['render',card,'render'])
  assert.equal(fileName(catalog[1],'dia','video/mp4'),'PRL-Orbite-HF-dia.mp4')
})
