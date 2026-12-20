import {circuitTestSteps} from './circuit-autotest.js'

let doc,steps,race
const runs=[]
function start(){
  steps=circuitTestSteps(doc,{interaction:runs.length?'ghost':'contact'})
  race=steps.next().value
}
function snapshot(){
  const order=race.standings()
  return {round:runs.length,elapsed:race.elapsed,finished:race.finishers.length,
    cars:race.racers.map(r=>{
      const d=r.drive
      const {x,y,z,heading,speed,pitch,roll,bodyPitch,bodyRoll,heave,steeringAngle,steer,brake,distance}=d
      return {x,y,z,heading,speed,pitch,roll,bodyPitch,bodyRoll,heave,steeringAngle,steer,brake,distance,
        ground:d.road.y,progress:d.road.progress,slot:r.slot,rank:order.indexOf(r)+1,
        vehicle:d.vehicle.id,name:r.isPlayer?'Piloto IA':r.name,time:r.finishTime}
    })}
}
self.onmessage=({data})=>{
  try{
    if(data.doc){doc=data.doc;start()}
    const ticks=data.finish?Infinity:data.ticks||0
    for(let i=0;i<ticks;i++){
      const step=steps.next()
      if(!step.done)continue
      runs.push(step.value)
      if(runs.length===2){self.postMessage({runs});return}
      start()
      if(!data.finish)break
    }
    self.postMessage({state:snapshot()})
  }catch(error){self.postMessage({error:error.message})}
}
