// Run with node scripts/demo-tour-qa.mjs. No mock finishes or saved player data.
import {Circuit} from '../src/circuit.js';
import {RaceSession} from '../src/race.js';
import {TestPilot} from '../src/test-pilot.js';
import {FIXED_STEP as dt} from '../src/timing.js';
import {developerRace} from '../src/developer.js';
import {VEHICLES} from '../src/game-catalog.js';
import {upgradedVehicle} from '../src/economy-config.js';
import {stages,advance,configure,fresh,carId} from '../web/demo/tour.js';

let s=advance(fresh(),'play');
for(const stage of stages){
  if(s.screen==='garage'){
    while(s.installed<6)s=advance(s,'install');
    s=advance(s,'play');
  }
  const trial=developerRace(stage.track,carId,Math.max(3,stage.count-1),stage.qualifying);
  const {settings}=configure(trial,VEHICLES,upgradedVehicle,s);
  const c=new Circuit(settings.track),r=new RaceSession(c,settings.vehicle,settings.raceRules);
  const pilot=new TestPilot(c);
  for(let i=0;i<600/dt;i++){
    const input=pilot.input(dt,r.player.drive,{race:r,surface:settings.surface,weather:settings.weather,pace:settings.pace});
    if(r.step(dt,input,settings.surface,settings.weather,settings.pace))break;
  }
  const seconds=r.player.finishTime;
  console.log(stage.title,settings.vehicle.name,settings.vehicle.economyLevel,r.count,r.position,seconds);
  s=advance(s,'finish',{seconds,place:r.position});
}
if(s.screen!=='prizes')throw Error('Falta el premio de la demo');
