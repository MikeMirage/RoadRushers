// Todas las salidas y una vuelta completa por modelo, repartida por el calendario.
import assert from 'node:assert/strict';
import './pruebas-web.mjs';
const {FIXED_STEP:dt}=await import('../../src/timing.js');
const {pocketTracks}=await import('../../src/pocket-gp.js');
const {raceCircuit}=await import('../../src/pro-circuit.js');
const {createDrive}=await import('../../src/rally-drive.js');
const {VEHICLES}=await import('../../src/game-catalog.js');
const {TestPilot}=await import('../../src/test-pilot.js');
const {developerPractice}=await import('../../src/developer.js');
const failures=[],tracks=pocketTracks();
let starts=0,laps=0;
for(const [index,t] of tracks.entries()){
  const circuit=raceCircuit(t),pilot=new TestPilot(circuit);
  for(const [i,v] of VEHICLES.entries()){
    const drive=createDrive(circuit,v);
    assert.ok(drive.proEngine?.powertrain.top>v.powertrain.top,v.model);
    const complete=i%tracks.length===index;
    if(complete){
      const {settings}=developerPractice(t.id,null,v.id);
      assert.equal(settings.vehicle.model,v.model);
      pilot.reset();
    }
    let crossed=false,half=false,elapsed=0;
    for(;elapsed<(complete?circuit.length/8:1);elapsed+=dt){
      const prev=drive.road.progress;
      const input=complete?pilot.input(dt,drive,{weather:t.weather}):{steer:0,brake:false};
      drive.step(dt,input.steer,'track',t.weather,'normal',input.brake,input.throttle??1);
      // La línea de salida puede proyectarse como progreso 1 en el primer tick.
      half||=prev>.48&&prev<.52;
      if(half&&prev>.98&&drive.road.progress<.02){crossed=true;break;}
    }
    const left=drive.distance>(complete?.9*circuit.length:.25)&&Number.isFinite(drive.speed);
    if(left)starts++;
    if(complete&&crossed)laps++;
    if(!left||complete&&(!crossed||drive.recoveries||drive.edgeHitId))failures.push({
      model:v.model,gp:t.id,crossed,distance:Math.round(drive.distance),hits:drive.edgeHitId,recoveries:drive.recoveries
    });
  }
}
console.log(VEHICLES.length,'coches',tracks.length,'circuitos',starts,'salidas',laps,'vueltas');
assert.deepEqual(failures,[]);
assert.equal(starts,tracks.length*VEHICLES.length);
assert.equal(laps,VEHICLES.length);
