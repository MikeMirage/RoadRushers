// Ensayo de parrillas largas sin WebGL, guardados, créditos ni red.
// Una sesión usa el mismo paso fijo, reglas, conductor y cronómetro que el juego.
import assert from 'node:assert/strict';
import './pruebas-web.mjs';
const {FIXED_STEP:dt}=await import('../../src/timing.js');
const {LOMBARDIA_ID}=await import('../../src/lombardia.js');
const {raceCircuit}=await import('../../src/pro-circuit.js');
const {requestPit}=await import('../../src/pro-course.js');
const {RaceSession}=await import('../../src/race.js');
const {TestPilot}=await import('../../src/test-pilot.js');
const {developerRace}=await import('../../src/developer.js');
const {resolvePlayground}=await import('../../src/playground.js');

const cases=[
  ['coda',4,1,'novice','clear','same-model',false],
  ['woking',4,3,'expert','clear','p3',true],
  ['apex',8,3,'club','rain','same-model',true],
  ['woking',12,3,'expert','clear','any',true],
  ['turbine',16,3,'club','clear','developer',true],
  ['delta',4,1,'club','clear','qualifying',false]
];
let failed=0;
for(const [vehicleId,count,laps,difficulty,weather,carCategory,stop] of cases){
  const trial=['developer','qualifying'].includes(carCategory);
  const prepared=trial?developerRace(LOMBARDIA_ID,vehicleId,count-1,carCategory==='qualifying'):
    resolvePlayground({trackId:LOMBARDIA_ID,mode:'race',vehicleId,count,laps,difficulty,weather,carCategory,
      interaction:'contact',fieldLevels:'uniform'});
  assert.ok(prepared&&!prepared.error);
  const {settings}=prepared;
  const circuit=raceCircuit(settings.track),pilot=new TestPilot(circuit);
  const race=new RaceSession(circuit,settings.vehicle,settings.raceRules),car=race.player.drive;
  assert.equal(race.racers.length,count);
  assert.equal(race.lapCount,laps);
  if(stop)requestPit(car);
  while(!race.finished&&race.elapsed<laps*430){
    race.step(dt,pilot.input(dt,car,{race,weather}),'track',weather);
  }
  for(const tick of race.finishRivals({weather}))assert.ok(Array.isArray(tick));
  const missing=race.racers.filter(r=>!Number.isFinite(r.finishTime)||r.tracker.lapTimes.length!==laps);
  const result={vehicleId,count,laps,carCategory,weather,finished:count-missing.length,
    seconds:race.player.finishTime?.toFixed(2),stops:car.pit.stops,contacts:race.contacts};
  console.log(JSON.stringify(result));
  if(missing.length||stop&&car.pit.stops<1||!race.finished){
    failed++;
    for(const r of missing)console.error(r.id,r.drive.pit.phase,r.tracker.absolute,r.drive.speed);
  }
}
assert.equal(failed,0,'Hay sesiones sin completar o con paradas fallidas');

if(process.argv.includes('--garaje')){
  const {VEHICLES}=await import('../../src/game-catalog.js');
  const {lombardiaCourse}=await import('../../src/lombardia.js');
  const {createDrive}=await import('../../src/rally-drive.js');
  const circuit=raceCircuit(lombardiaCourse());
  for(const weather of ['clear','rain']){
    const peaks=[];
    for(const car of VEHICLES){
      const drive=createDrive(circuit,car),pilot=new TestPilot(circuit);
      drive.reset(circuit,0);
      let last=0,complete=false;
      for(let tick=0;tick<400/dt;tick++){
        const input=pilot.input(dt,drive,{weather});
        drive.step(dt,input.steer,'track',weather,'normal',input.brake,input.throttle??1);
        const u=drive.road.progress;
        if(last>.98&&u<.02){complete=true;break;}
        last=u;
      }
      assert.ok(complete&&drive.pit.phase==='track'&&!drive.wear,car.model+' '+weather);
      peaks.push(Math.round(drive.pit.peak*3.6));
    }
    console.log({weather,llegadas:peaks.length,minKmh:Math.min(...peaks),maxKmh:Math.max(...peaks)});
  }
}
