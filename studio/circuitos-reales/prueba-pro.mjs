// Ensayo de parrillas largas sin WebGL, guardados, créditos ni red.
// Una sesión usa el mismo paso fijo, reglas, conductor y cronómetro que el juego.
import assert from 'node:assert/strict';
import {FIXED_STEP as dt} from '../../src/timing.js';
import {LOMBARDIA_ID} from '../../src/lombardia.js';
import {raceCircuit} from '../../src/pro-circuit.js';
import {requestPit} from '../../src/pro-course.js';
import {RaceSession} from '../../src/race.js';
import {TestPilot} from '../../src/test-pilot.js';
import {developerRace} from '../../src/developer.js';
import {resolvePlayground} from '../../src/playground.js';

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
