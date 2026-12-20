import {currentCourses} from './course-roster.js';
import {stageType} from './rally-stage.js';
import {VEHICLES} from './game-catalog.js';
import {loadout} from './car-progression.js';
import {deliverCar} from './club-calendar.js';
import {recordFinish} from './season.js';

// A closed rally loop is required for the side-by-side starts. Never fall
// through to the first playground track if a course is removed or replaced.
export const welcomeRounds={
  duel:     {trackId:'world-sahara',   count:2,loan:true,next:'grid'},
  grid:     {trackId:'sahara-palmeral',count:8,loan:true,next:'gift'},
  cup1:     {trackId:'world-norway',   count:4,cup:'welcome',next:'cup2'},
  cup2:     {trackId:'sweden-mill',    count:4,cup:'welcome',next:'upgrade'},
  challenge:{trackId:'norway-eight',   count:2,loan:true,next:'invite'},
  qualify:  {trackId:'world-sahara',   count:1,next:'invite'},
  open1:    {trackId:'world-sahara',   count:4,cup:'club-open',next:'open2'},
  open2:    {trackId:'fuji-train',     count:4,cup:'club-open',next:'open3'},
  open3:    {trackId:'sahara-macizo',  count:4,cup:'club-open',next:'done'}
};
const previews={gift:'cup1',upgrade:'cup2',invite:'open1',done:'open3'};
const stages=['duel','grid','cup1','cup2','open1','open2','open3',...Object.keys(previews),'complete'];
const carName=id=>VEHICLES.find(v=>v.id===id).name;
export const inWelcome=s=>Boolean(s.welcome&&!s.welcome.parked&&s.welcome.step!=='complete');
export function beginNewDriver(s){
  s.owned=[];s.credits=0;s.levels={};
  s.welcome={version:1,step:'duel',grid:6,pole:4,paid:false,qualified:false,challengeDone:false,scores:{},parked:false};
  // The welcome championship replaces the older instant Borough bonus.
  s.claims.firstContract=true;
}
export function validateWelcome(s){
  const w=s.welcome;
  if(w.version!==1||!stages.includes(w.step)||w.parked&&w.step!=='invite'||
    !['duel','grid'].includes(w.step)&&!s.owned.includes('kafer')||
    w.step.startsWith('open')&&!w.paid)throw Error('Progreso de bienvenida incompatible');
}
export function welcomeCourse(id){
  const course=currentCourses().find(t=>t.id===id);
  if(!course||course.pointToPoint||!stageType(course))throw Error('Este circuito de rally no está disponible.');
  return course;
}
export function welcomeGrid(w,key){
  if(key==='duel')return 1;
  if(key==='grid')return w.grid;
  if(key==='open1')return w.pole;
  return welcomeRounds[key].count;
}
export function welcomeView(league,ready,message=''){
  const s=league.state,w=s.welcome,step=w.step,key=previews[step]||step;
  const {trackId}=welcomeRounds[key],course=welcomeCourse(trackId);
  const open=league.event('club-open');
  const hint={
    cup2:'Manga 1 · P'+w.place+' · '+(w.scores.player||0)+' puntos · +350 CR · +6 cartas',
    upgrade:'P'+w.rank+' en la general · '+w.scores.player+' puntos',
    invite:'Premios del 1.º al 4.º · '+open.prizes.join(' / ')+' CR',
    done:'P'+w.rank+' en la general · Premio '+(w.prize||0)+' CR · +6 cartas de Borough K'
  };
  return {step,carId:'kafer',carName:carName('kafer'),trackId,trackName:course.name,
    credits:s.credits,cards:s.cards.kafer||0,level:league.level('kafer'),place:w.place,
    grid:welcomeGrid(w,key),points:w.scores.player||0,qualified:w.qualified,challengeDone:w.challengeDone,
    entry:open.fee,time:w.time,paid:w.paid,ready,canLeave:step==='invite',
    message:[message,!league.saved?'Solo se guardará el progreso de esta sesión.':'',hint[step]].filter(Boolean).join(' ')};
}

// Non-racing actions are committed once, including the optional motor purchase.
export function welcomeAction(league,action){
  const s=league.state,w=s.welcome;
  if(!w||w.parked&&action!=='resume')throw Error('Invitación no disponible');
  if(w.step==='upgrade'&&action==='upgrade')return league.upgrade('kafer');
  return league.transaction(draft=>{
    const next=draft.welcome;
    if(w.step==='gift'&&action==='play')next.step='cup1';
    else if(w.step==='upgrade'&&action==='later')next.step='invite';
    else if(w.step==='invite'&&action==='home')next.parked=true;
    else if(w.step==='invite'&&w.parked&&action==='resume'&&!s.run)next.parked=false;
    else if(w.step==='done'&&action==='play')next.step='complete';
    else throw Error(s.run?'Termina tu competición antes de volver a la invitación.':'Este paso ya no está disponible.');
    draft.pending=null;
  });
}

// This is the same pending-attempt lifecycle as a League race. The entry
// belongs to the championship and survives abandoning or reloading a heat.
export function beginWelcome(league,action,uid){
  const state=league.state,w=state.welcome;
  if(!inWelcome(state)||state.run)throw Error('No puedes iniciar esta prueba.');
  let key;
  if(action==='challenge'&&['invite','done'].includes(w.step)&&!w.challengeDone)key=action;
  else if(w.step==='invite'){
    if(action==='qualify'&&!w.qualified)key=action;
    if(action==='enter'&&!w.paid)key='open1';
  }else if(action==='play'&&welcomeRounds[w.step])key=w.step;
  const round=welcomeRounds[key];
  if(!round)throw Error('La prueba ya no está disponible.');
  welcomeCourse(round.trackId);
  const open=round.cup==='club-open',car=key==='challenge'?'woking':'kafer';
  if(!round.loan&&!league.owns(car))throw Error('Falta el coche de la copa.');
  const fee=open&&!w.paid?league.event('club-open').fee:0;
  if(state.credits<fee)throw Error('No tienes créditos suficientes para la inscripción.');
  return league.transaction(s=>{
    if(fee){
      s.credits-=fee;
      Object.assign(s.welcome,{paid:true,step:'open1',scores:{},place:null,rank:null,entry:fee});
      league.receipt(s,{type:'entry_paid',id:uid(),eventId:'club-open',credits:-fee,balanceAfter:s.credits});
    }
    const attempt={id:uid(),welcome:key,welcomeStep:s.welcome.step,eventId:round.cup||'welcome-'+key,vehicleId:car,
      trackId:round.trackId,count:round.count,laps:1,category:'same-model',mode:key==='qualify'?'practice':'race',
      loan:!!round.loan,difficulty:open?'club':'novice',seed:38171,level:round.loan?1:league.level(car),cap:2,
      components:round.loan?undefined:loadout(s,car).map(part=>part.grade),
      startPosition:welcomeGrid(s.welcome,key),entryPaid:open?s.welcome.entry:0};
    s.pending=attempt;
    return {...attempt};
  });
}
const points=[12,9,7,5];
function scoreHeat(w,racers){
  racers.forEach((r,i)=>{w.scores[r.id]=(w.scores[r.id]||0)+points[i];});
  // A tie goes to the better finisher in the latest heat.
  return 1+racers.filter((r,i)=>w.scores[r.id]>w.scores.player||
    w.scores[r.id]===w.scores.player&&i<w.place-1).length;
}
export function settleWelcome(league,a,{position,lapTimes,racers}){
  const key=a.welcome,round=welcomeRounds[key],w=league.state.welcome;
  if(!inWelcome(league.state)||!round||w.step!==a.welcomeStep)return null;
  if(a.mode==='race'){
    const field=new Set(['player',...Array.from({length:a.count-1},(_,i)=>'rival-'+i)]);
    if(racers.length!==a.count||racers[position-1]?.id!=='player'||
      !racers.every(r=>r&&field.delete(r.id)&&!!r.isPlayer===(r.id==='player')))return null;
  }
  return league.transaction(s=>{
    const progress=s.welcome,cards=[];
    let credits=0,xp=0,gift,rank;
    s.pending=null;s.stats.laps++;
    if(key==='qualify'){
      const time=lapTimes[0];
      Object.assign(progress,{time,qualified:true,pole:time<=29?1:time<=35?2:3});
    }else{
      s.stats.races++;s.stats.wins+=Number(position===1);s.stats.podiums+=Number(position<=3);
      if(key!=='challenge')progress.place=position;
      if(key==='duel')progress.grid=position===1?3:6;
      if(key==='grid'){gift='kafer';deliverCar(s,gift);}
      if(key==='challenge')progress.challengeDone=true;
      if(round.cup){
        rank=scoreHeat(progress,racers);
        if(round.cup==='welcome'){
          credits=350;league.addCards(s,'kafer',6,cards);
        }else{
          league.addCards(s,'borough',2,cards);
          s.validFinishes++;recordFinish(s,league.today());
          xp=40+(position<=3?20:0);
          if(key==='open3'){credits=league.event('club-open').prizes[rank-1];xp+=100;}
        }
        if(key==='cup2'||key==='open3'){
          progress.rank=rank;progress.prize=credits;
          const old=s.cups[round.cup];
          s.cups[round.cup]={bestRank:Math.min(old?.bestRank||99,rank),podium:!!old?.podium||rank<=3,
            completions:(old?.completions||0)+1,scores:{...progress.scores}};
        }
      }
    }
    s.credits+=credits;s.xp+=xp;progress.step=key==='challenge'?a.welcomeStep:round.next;
    return league.receipt(s,{type:'welcome_finish',id:a.id,welcome:key,eventId:a.eventId,
      position:a.mode==='race'?position:null,rank,credits,xp,gift,cards,balanceAfter:s.credits,
      startPosition:key==='qualify'?progress.pole:undefined});
  });
}
