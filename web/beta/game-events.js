// Observe confirmed local transitions only, never profile restore or a replay.
export function profileChanged(events,previous,next,readPass){
  if(!events?.enabled||!previous||!next)return;
  for(const car of next.owned){
    if(previous.owned.includes(car))continue;
    const starter=next.welcome?.starter===car&&next.welcome?.step==='gift';
    events.track(starter?'welcome_car':'car_unlock',{car});
  }
  if(!readPass||!next.season)return;
  const after=readPass(next);
  if(after.status!=='live')return;
  const before=readPass(previous);
  const fields={season:after.number,races:Math.min(after.races,60),tier:after.claimed.length};
  if(after.races>before.races&&after.races<=60)events.track('pass_progress',fields);
  if(fields.tier>before.claimed.length)events.track('pass_claim',fields);
}

export function raceEvents(events){
  let current;
  return {
    start(track,car,mode){
      current=events?.enabled?{track,car,mode}:null;
      if(current)events.track('race_start',current);
    },
    finish(seconds,position){
      if(current)events.track('race_finish',{...current,ms:Math.round(seconds*1000),position});
      current=null;
    },
    clear(){current=null;}
  };
}
