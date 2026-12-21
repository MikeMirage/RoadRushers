import {formatTime} from './physics.js';
import {ResultRecords,createReport,fingerprint,validTime,centiseconds} from './results.js';

// The same route, physics, weather and contact rules, across grid sizes
// and cars. Certified timing, ghosts and leaderboard keys stay unchanged.
function courseKey(context){
  const {handling,count,...conditions}=context.category;
  return fingerprint({track:context.track.raceBaseId||context.track.id,conditions});
}

export class RaceRecords extends ResultRecords{
  write(context,record){
    super.write(context,{...record,course:courseKey(context),car:context.vehicle.id});
  }
  lapBests(context){
    // A legacy record only has an opaque key. Its exact match is safe to
    // include, but unidentified times cannot be attributed to another car.
    const course=courseKey(context);
    let car=this.get(context).bestLap,track=car;
    for(const e of Object.values(this.entries)){
      if(e?.course!==course||!validTime(e.bestLap))continue;
      track=Math.min(track??Infinity,e.bestLap);
      if(e.car===context.vehicle.id)car=Math.min(car??Infinity,e.bestLap);
    }
    return {track,car};
  }
  report({previousLaps,...options}){
    previousLaps??=this.lapBests(options.context);
    const result=createReport({...options,records:this});
    return {...result,previousLaps,lapBests:this.lapBests(options.context)};
  }
}

// Only enrich the display copy. Positions and rewards were settled at the
// player's crossing. A retry or exit invalidates pending slices immediately.
export function continueRivalClocks(race,report,settings,current,paint){
  if(!race?.finished||race.qualifying||!report.complete||!report.racers.some(r=>r.finishTime==null))return;
  const ticks=race.finishRivals(settings);
  function advance(){
    if(!current())return;
    const until=performance.now()+4;
    let changed=false;
    do{
      const {value,done}=ticks.next();
      if(done){
        report.clocksClosed=true;
        paint();
        return;
      }
      for(const arrival of value){
        const row=report.racers.find(r=>r.id===arrival.id);
        if(row){row.finishTime=arrival.finishTime;changed=true;}
      }
    }while(performance.now()<until);
    if(changed)paint();
    setTimeout(advance,0);
  }
  setTimeout(advance,0);
}

// Compare each target against this lap alone. Event cuts are inclusive,
// medals are awarded to the displayed centisecond, local records must improve.
export function lapTarget(elapsed,targets,records,completed,reference){
  if(!Number.isFinite(elapsed)||elapsed<0)return null;
  let goal=null;
  const now=centiseconds(elapsed);
  for(const t of targets){
    if(!validTime(t.time)||(t.medal?now>centiseconds(t.time):elapsed>t.time))continue;
    if(!goal||t.time<goal.time)goal=t;
  }
  if(targets.length)return goal;
  const consider=(label,time)=>{
    if(validTime(time)&&now<centiseconds(time)&&(!goal||time<goal.time))goal={label,time};
  };
  consider('Pista',records?.track);
  consider('Coche',records?.car);
  consider('Rival',reference?.time);
  for(const lap of completed)consider('Vuelta',lap);
  return goal;
}

// The running lap and total coincide before the first crossing. The goal takes
// the total's slot while attainable, so keep the running clock visible then.
export function lapReadout(total,tracker,targets,records,reference,finished=false){
  const laps=tracker.lapTimes,n=laps.length;
  const elapsed=Math.max(0,total-tracker.lapStartedAt);
  const target=finished||tracker.finishTime!=null?null:lapTarget(elapsed,targets,records,laps,reference);
  const label=target?.label==='Pista'?'Récord':target?.label;
  return {
    total:formatTime(total),
    goal:target?label+' '+formatTime(target.time):'',
    current:!finished&&tracker.finishTime==null&&(target||n)?`V${n+1} · ${formatTime(elapsed)}`:'',
    last:n?`V${n} · ${formatTime(laps[n-1])}`:'',
    older:n>1?`V${n-1} · ${formatTime(laps[n-2])}`:''
  };
}
