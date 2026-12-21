// Mismos coches, rivales, contacto, cronómetro y boxes que la versión de Pages.
import assert from 'node:assert/strict';
import './pruebas-web.mjs';
const {FIXED_STEP:dt}=await import('../../src/timing.js');
const {pocketTracks}=await import('../../src/pocket-gp.js');
const {developerRace}=await import('../../src/developer.js');
const {raceCircuit}=await import('../../src/pro-circuit.js');
const {TestPilot}=await import('../../src/test-pilot.js');
const {RaceSession}=await import('../../src/race.js');
const {requestPit}=await import('../../src/pro-course.js');
const full=process.argv.includes('--completo');
const records=[];
for(const t of pocketTracks()){
  const g=t.pro.pocket;
  if(process.env.PRL_GP&&!process.env.PRL_GP.split(',').includes(g.slug))continue;
  const trials=[['bambino',4,1,t.weather,false],['woking',4,1,'rain',false]];
  if(full)trials.push(['bambino',8,3,'clear',true]);
  for(const [vehicle,count,laps,weather,pit] of trials){
    const {settings}=developerRace(t.id,vehicle,count-1);
    const circ=raceCircuit(settings.track);
    const race=new RaceSession(circ,settings.vehicle,{...settings.raceRules,laps});
    const driver=new TestPilot(circ),car=race.player.drive;
    if(pit)requestPit(car);
    const start=race.player.slot+1;let last=start,changes=0;
    while(!race.finished&&race.elapsed<200*laps){
      race.step(dt,driver.input(dt,car,{race,weather}),'track',weather,'normal');
      if(last!==race.position){changes++;last=race.position;}
    }
    for(const _ of race.finishRivals({weather})){/* Run the field to the flag. */}
    const completed=race.racers.filter(r=>Number.isFinite(r.finishTime)&&r.tracker.lapTimes.length===laps).length;
    const served=race.racers.filter(r=>r.drive.pit.stops>=1).length;
    const record={served,slug:g.slug,vehicle,weather,laps,count,completed,sec:+race.elapsed.toFixed(1),
      peak:Math.round(3.6*car.pit.peak),start,changes,place:race.player.place,stops:car.pit.stops,
      hits:car.edgeHitId,damage:Math.round((car.wear?.total||0)*100),ok:completed===count&&(!pit||served===count)};
    records.push(record);
    console.log(JSON.stringify(record));
  }
}
const failed=records.filter(x=>!x.ok);
console.log('Resumen GP Pocket',records.length,'sesiones,',records.reduce((sum,x)=>sum+x.completed,0),'llegadas,',failed.length,'sesiones incompletas');
assert.ok(records.length);
assert.deepEqual(failed,[]);
