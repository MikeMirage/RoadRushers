// The demonstrator never enters the garage registry. Keep the 100 save slots
// untouched and use the shared tyre solver, nominal speeds and automatic box.
import {SURFACES,VEHICLES} from '../../src/game-catalog.js'
import {createDrive} from '../../src/rally-drive.js'
import {Circuit} from '../../src/circuit.js'
import {playgroundTracks} from '../../src/playground.js'
import {TestPilot} from '../../src/test-pilot.js'
import {FIXED_STEP} from '../../src/timing.js'

export function kartSpec(){
  const base=VEHICLES.find(v=>v.model==='flecha88')
  const powertrain={engine:'V4',gears:6,limit:11300,drive:'RWD',mass:336,
    zeroTo100:4.2,top:128,grip:1.16,slide:.45,loose:.97,frontWeight:.446}
  const {mass,drive,frontWeight,slide,loose,grip,top,zeroTo100}=powertrain
  const force=(top/3.6)*Math.atanh(100/top)/zeroTo100
  return {...base,id:'lince27',model:'lince27',name:'Lince 27',bodyWidth:2.25,bodyLength:3.372,
    powertrain,turn:1.015,grip,speed:top/3.6/SURFACES.asphalt.speed,acceleration:force/8,
    looseGrip:loose,drift:slide,handling:{...base.handling,mass,drive,frontWeight,
      wheelbase:1.96,track:1.75,cgHeight:.26,engineForce:mass*force,brakeForce:mass*15.2,
      rearSlip:slide,yawRate:5.08,steeringRate:10.8,suspensionTravel:.058}}
}
export function runSession(id='amalfi'){
  const track=playgroundTracks().find(t=>t.id==='world-'+id)
  const circuit=new Circuit(track),guide=new TestPilot(circuit),vehicle=kartSpec()
  const drive=createDrive(circuit,vehicle)
  let remainder=0,seconds=0
  function reset(progress=.203){
    drive.reset(circuit,progress)
    drive.y=drive.road.y
    drive.pitch=Math.atan(drive.road.grade);drive.roll=drive.road.bank
    guide.reset()
    seconds=remainder=0
  }
  function advance(delta,input){
    remainder+=Math.min(.1,delta)
    while(remainder>=FIXED_STEP){
      const {steer,brake}=input??guide.input(FIXED_STEP,drive,{weather:track.weather})
      drive.step(FIXED_STEP,steer,'track',track.weather,'normal',brake)
      remainder-=FIXED_STEP
      seconds+=FIXED_STEP
    }
    return drive.interpolated(remainder/FIXED_STEP)
  }
  reset()
  return {track,circuit,drive,vehicle,reset,advance,get time(){return seconds}}
}
