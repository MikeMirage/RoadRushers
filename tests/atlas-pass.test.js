import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {VEHICLES} from '../src/game-catalog.js'
import {RaceSession} from '../src/race.js'
import {scoringProgress,createDrive} from '../src/rally-drive.js'
import {atlasPracticeSection,startAtlasSection} from '../src/sahara-stages.js'
import {LapTracker} from '../src/rally-drive.js'
import {registerBoulders,resolveBoulders} from '../src/rally-boulders.js'
import {RallyInteraction} from '../src/rally-interaction.js'
import {playgroundTracks,resolvePlayground} from '../src/playground.js'
import {buildVenueBackdrop} from '../src/time-attack-venue.js'
import {disposeSceneGroup} from '../src/basic-scene.js'
import {TestPilot} from '../src/test-pilot.js'
import {LEAGUES} from '../src/economy-config.js'

const dt=1/120,truck=VEHICLES.find(v=>v.id==='coda')
function pass(t){
  const {circuit,error,options}=resolvePlayground({trackId:'sahara-cumbre',laps:5},playgroundTracks())
  assert.equal(options.laps,1);assert.ok(!error,error)
  const root=buildVenueBackdrop(circuit),fx=new RallyInteraction(new Scene(),root,circuit)
  t.after(()=>{fx.dispose();disposeSceneGroup(root)})
  return {circuit,root,fx}
}
test('Desert duels and the race selector share all four real routes',()=>{
  const tracks=playgroundTracks(),desert=LEAGUES.find(l=>l.id==='desert').tracks
  assert.deepEqual(desert,['world-sahara','sahara-palmeral','sahara-macizo','sahara-cumbre'])
  for(const trackId of desert)assert.equal(resolvePlayground({trackId},tracks).settings.track.id,trackId)
})
test('Atlas is open, takes about four minutes and scores only once at the finish',t=>{
  const {circuit:c}=pass(t)
  assert.equal(c.closed,false)
  assert.ok(c.length>5500&&c.length<5600)
  const racer=VEHICLES.find(v=>v.id==='raptor')
  const race=new RaceSession(c,racer,{count:4,laps:5,seed:38171})
  assert.equal(race.lapCount,1)
  assert.ok(race.racers.every(r=>r.drive.road.progress>=0&&r.drive.road.progress<.01))
  const pilot=new TestPilot(c),timer=new LapTracker(0,true),player=race.player.drive
  let laps=0,summit=0
  while(!race.finished&&race.elapsed<270){
    race.step(dt,pilot.input(dt,player,{weather:'clear'}),'track','clear')
    summit=Math.max(summit,player.y)
    if(timer.step(dt,scoringProgress(player))!==null)laps++
  }
  assert.ok(race.finished&&race.elapsed>220&&race.elapsed<260)
  assert.equal(laps,1)
  assert.equal(timer.step(dt,1),null)
  assert.equal(race.player.tracker.completed,1)
  assert.ok(summit>155&&player.y<1)
  assert.equal(player.recoveries,0)
  assert.ok(race.racers.every(r=>r.tracker.absolute>.8&&r.tracker.absolute<=1.000001))
})
test('three rock silhouettes have hulls and camera crews pan from dry land',t=>{
  const {circuit:c,root,fx}=pass(t)
  for(const name of ['atlas-shale','atlas-fin','atlas-hoodoo']){
    const group=root.userData.rallyProps.filter(p=>p.pieces[0].mesh.name===name)
    assert.ok(group.length>=10&&group.every(p=>p.hull?.length>=3),name)
    for(const prop of group){
      const road=c.nearest(prop.x,prop.z)
      assert.ok(road.distance-c.widthAt(road.progress)/2>prop.radius)
    }
  }
  const crowd=root.getObjectByName('sahara-spectators').children
  const crews=crowd.filter(m=>m.name==='film-camera')
  assert.ok(crews.length>=10)
  assert.ok(crowd.some(m=>m.name.startsWith('rally-tent')))
  assert.ok(crowd.some(m=>m.name.startsWith('service-truck')))
  for(const m of crowd){
    const p=m.position,ground=fx.at(p.x,p.z)
    assert.ok(ground.d>.4&&ground.height>-.4,m.name)
  }
  const p=crews[0].position
  root.userData.watchCar(p.x,p.z+8);assert.equal(crews[0].rotation.y,0)
  root.userData.watchCar(p.x+8,p.z);assert.equal(crews[0].rotation.y,Math.PI/2)
})
test('a lateral cliff departure preserves spin during free fall and a steep climb runs out of traction',t=>{
  const {circuit:c}=pass(t)
  const car=createDrive(c,VEHICLES.find(v=>v.id==='raptor'))
  const laps=new LapTracker(0,true)
  assert.equal(atlasPracticeSection(c,'__proto__'),null)
  startAtlasSection(c,car,laps,atlasPracticeSection(c,'barranco'))
  assert.equal(laps.nextGate,4)
  const y=car.y
  let prev,air=0,max=0
  for(let i=0;i<11/dt&&!car.respawned;i++){
    car.step(dt,0,'track','clear')
    const s=car.rally.roll
    if(!s)continue
    if(s.gap>2){
      if(prev!=null)assert.ok(Math.abs(prev-s.omega)<1e-7)
      prev=s.omega;air+=dt
    }else prev=null
    max=Math.max(max,Math.abs(s.angle))
  }
  assert.ok(air>1&&max>Math.PI*.65)
  assert.ok(car.respawned&&Math.abs(car.y-y)<1)
  assert.equal(car.rally.penaltyTotal,3)
  // Beyond this patch the roadside rocks can stop the car before tyre grip matters.
  startAtlasSection(c,car,laps,atlasPracticeSection(c,'ladera'))
  const start=car.y
  let top=0,slip=0
  for(let i=0;i<330;i++){
    car.step(dt,0,'track','clear','normal',false,1)
    top=Math.max(top,car.y-start);slip=Math.max(slip,car.slip)
  }
  assert.equal(car.edgeHitId,0)
  assert.ok(top>1&&top<6&&car.y<start+top-1&&slip>.6)
  assert.ok(car.vx*Math.sin(car.heading)+car.vz*Math.cos(car.heading)<0)
})
test('holding the brake selects reverse after stopping, releasing resumes forward drive',()=>{
  const {circuit:c}=resolvePlayground({trackId:'sahara-macizo'})
  const car=createDrive(c,truck),run=(steps,brake)=>{for(let i=0;i<steps;i++)car.step(dt,0,'track','clear','normal',brake)}
  run(90,true)
  assert.equal(car.reversing,true)
  assert.ok(car.vx*Math.sin(car.heading)+car.vz*Math.cos(car.heading)<0)
  run(180,false)
  assert.ok(!car.reversing&&car.speed>3)
  run(15,true)
  assert.ok(!car.reversing&&car.speed>0)
})
test('a palm brakes the car once at contact and stays down until a restart',()=>{
  const route={},tree={kind:'palm',x:0,z:1.85,radius:.37,height:5}
  let count=0
  const clear=registerBoulders(route,[tree],()=>count++)
  const car={vehicle:truck,rally:{},road:{edgeDistance:1},circuit:{route},x:0,z:0,vx:0,vz:24,heading:0,
    angularSpeed:0,impact:0,edgeHitId:0,pitchVelocity:0,rollVelocity:0,grounded:true,edgeCooldown:0,speed:24}
  try{
    resolveBoulders(car,dt)
    assert.ok(car.speed<20&&car.speed>0&&car.impact>0)
    const after=car.speed
    resolveBoulders(car,dt)
    assert.equal(car.speed,after);assert.equal(count,1)
    clear.reset();resolveBoulders(car,dt)
    assert.equal(count,2)
  }finally{clear()}
})

test('nose-first and oblique Atlas drops tumble in 3D, damage panels and recover only at rest or the deadline',t=>{
  const {circuit:c}=pass(t)
  for(const turn of [1.35,1.75,.42]){
    const car=createDrive(c,VEHICLES.find(v=>v.id==='raptor'))
    startAtlasSection(c,car,new LapTracker(0,true),{...atlasPracticeSection(c,'barranco'),turn})
    let spin,up=1,hits=new Set(),elapsed=0,lastClock=0,quiet=0
    for(;elapsed<11&&!car.respawned;elapsed+=dt){
      const s=car.rally
      lastClock=s.crashTime||0;quiet=s.stillTime||0
      car.step(dt,0,'track','clear')
      if(s.strike?.panel)hits.add(s.strike)
      if(!s.roll?.q)continue
      spin=s.roll
      up=Math.min(up,spin.up)
      assert.ok(Math.abs(spin.q.lengthSq()-1)<1e-6)
    }
    assert.ok(up<-.55&&spin.travel>Math.PI*2)
    assert.ok(hits.size>=2&&[...hits].some(h=>h.crush>0))
    assert.ok(car.respawned&&lastClock<=10)
    assert.ok(quiet+dt>=.45-1e-8||lastClock+dt>=10-1e-8)
  }
})
