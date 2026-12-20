import {RaceSession,makeRaceTrack} from './race.js'
import {VEHICLES} from './game-catalog.js'
import {TestPilot} from './test-pilot.js'
import {FIXED_STEP} from './timing.js'
import {editorTrackConfig} from './track-editor-state.js'

export function* circuitTestSteps(document,{count=8,seed=38171,interaction='contact',weather='clear',vehiclePool=VEHICLES.slice(0,4),progress=()=>{}}={}){
  const {circuit,error}=makeRaceTrack(editorTrackConfig(document))
  if(error)throw Error(error)
  const race=new RaceSession(circuit,vehiclePool[0],{count,laps:1,seed,interaction,vehiclePool})
  const pilot=new TestPilot(circuit)
  const rows=race.racers.map(r=>({name:r.isPlayer?'Piloto IA':r.name,car:r.drive.vehicle.name,
    level:r.level||'club',time:null,respawns:0,hits:0,stalls:0,peak:r.tracker.absolute,last:0,stuckSince:0,sections:[],edgeId:0}))
  const maxSeconds=Math.max(90,circuit.length/5+40)
  let next=0,contacts=0,contactActive=false
  yield race
  while(race.elapsed<maxSeconds&&race.finishers.length<race.count){
    // Continue timing the rest of the grid after the player's finish.
    race.finished=false
    const previous=race.contacts
    race.step(FIXED_STEP,pilot.input(FIXED_STEP,race.player.drive,{race,weather}),'track',weather)
    const touching=race.contacts>previous
    if(touching&&!contactActive)contacts++
    contactActive=touching
    for(const [index,r] of race.racers.entries()){
      const row=rows[index],car=r.drive
      if(row.time!==null)continue
      const distance=car.road.progress*circuit.length
      if(!Number.isFinite(distance+car.speed+car.y+r.tracker.absolute))throw Error('Posición inválida de '+row.name)
      const mark=()=>{
        const section=circuit.layout.sections.find(s=>s.to>=distance)?.index??0
        if(!row.sections.includes(section+1))row.sections.push(section+1)
      }
      if(car.respawned){row.respawns++;row.edgeId=0;mark()}
      if((car.edgeHitId||0)>row.edgeId){row.edgeId=car.edgeHitId;row.hits++;mark()}
      if((r.tracker.absolute-row.peak)*circuit.length>=2){row.peak=r.tracker.absolute;row.last=race.elapsed;row.stuckSince=race.elapsed}
      if(race.elapsed-row.last>6){row.stalls++;row.last=race.elapsed;mark()}
      if(r.finishTime!=null&&r.tracker.completed>=1){row.time=r.finishTime;row.place=r.place}
    }
    if(race.elapsed>=next){
      next=race.elapsed+2
      progress({seconds:Math.floor(race.elapsed),finished:race.finishers.length,count:race.count,
        percent:Math.floor(100*rows.reduce((sum,r)=>sum+(r.time?1:Math.max(0,r.peak)),0)/race.count)})
    }
    yield race
    if(rows.every(r=>r.time!==null||race.elapsed-r.stuckSince>20))break
  }
  for(const row of rows)if(row.time===null){
    const car=race.racers[rows.indexOf(row)].drive
    const index=circuit.layout.sections.findIndex(s=>s.to>=car.road.progress*circuit.length)+1
    if(index&&!row.sections.includes(index))row.sections.push(index)
  }
  const finished=race.finishers.length
  rows.sort((a,b)=>(a.time??Infinity)-(b.time??Infinity))
  return {finished,count:race.count,length:circuit.length,contacts,rows,seed,weather,interaction,
    clean:finished===race.count&&rows.every(r=>!r.hits&&!r.stalls&&!r.respawns)}
}

// Headless tests and the live player consume the exact same fixed-step simulation.
export function runCircuitTest(document,options){
  const steps=circuitTestSteps(document,options)
  let result=steps.next()
  while(!result.done)result=steps.next()
  return result.value
}
