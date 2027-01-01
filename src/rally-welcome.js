import {playerCourses} from './course-roster.js';
import {stageType} from './rally-stage.js';
import {VEHICLES} from './game-catalog.js';
import {resolvePlayground} from './playground.js';
import {loadout,carLevel} from './car-progression.js';
import {deliverCar} from './club-calendar.js';
import {noteWeekRace,againstDebut} from './first-week.js';
import {recordFinish,seasonDay} from './season.js';
import {collectionTarget,FINISH_CARDS} from './economy-config.js';

// A closed rally loop is required for the side-by-side starts. Never fall
// through to the first playground track if a course is removed or replaced.
// Two heats cover the first paid transmission and Club Open entry for
// either starter, including a last-place finish. Sport remains a gift.
export const welcomeHeat=Object.freeze({credits:500,cards:12});
export const foundersPack=Object.freeze({car:'apex',credits:10000,gems:50});
export const foundersRounds=Object.freeze({
  duel:{car:'borough',category:'p1',next:'grid',number:1},
  grid:{car:'apex',category:'p2',next:'finale',number:2},
  finale:{car:'dune',category:'p3',next:'gift',number:3}
});
export const welcomeRounds={
  finale:   {trackId:'world-norway',count:8,loan:true,next:'gift'},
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
// Save keys differ from the model ID of the Silver S15 (s15).
export const welcomeCars=Object.freeze(['fairwind','borough']);
const otherCar=id=>id==='borough'?'fairwind':'borough';
const carName=id=>VEHICLES.find(v=>v.id===id).name;
export const qualifyingTargets=id=>id==='fairwind'?[26,33]:id==='borough'?[29,33]:[29,35];
export const inWelcome=s=>Boolean(s.welcome&&!s.welcome.parked&&s.welcome.step!=='complete');
export const openInProgress=w=>!!w?.paid&&['open1','open2','open3'].includes(w.step);
const canPark=w=>w.step==='invite'||openInProgress(w);
export function beginNewDriver(s){
  s.owned=[];s.credits=0;s.levels={};s.earnedTrophyCars={};
  s.welcome={version:3,starter:foundersPack.car,step:'duel',grid:6,pole:4,paid:false,qualified:false,challengeDone:false,scores:{},parked:false};
  // The welcome championship replaces the older instant Borough bonus.
  s.claims.firstContract=true;
}
export function validateWelcome(s){
  const w=s.welcome,loan=['duel','grid'].includes(w.step);
  if(w.version===3){
    const awarded=w.step==='gift'||w.step==='complete';
    if(!(Object.hasOwn(foundersRounds,w.step)||awarded)||w.parked||w.starter!==foundersPack.car||
       awarded!==!!s.claims?.founders||awarded&&!s.owned.includes(w.starter))
      throw Error('Progreso Founders incompatible');
    return;
  }
  // Before the gift, v1 drivers may still start with the new pair. A car that
  // was actually awarded stays with its driver, along with its cards and level.
  if(w.version===1){
    w.starter=loan?welcomeCars[0]:'kafer';
    w.version=2;
  }
  if(w.version!==2||!stages.includes(w.step)||w.parked&&!canPark(w)||
    (!welcomeCars.includes(w.starter)&&(loan||w.starter!=='kafer'))||
    !loan&&!s.owned.includes(w.starter)||
    w.step.startsWith('open')&&!w.paid)throw Error('Progreso de bienvenida incompatible');
  // Saves that already acknowledged the old interstitial go straight to the cup.
  if(w.step==='gift'&&w.deliverySeen)w.step='cup1';
}
export function welcomeCourse(id){
  const course=playerCourses().find(t=>t.id===id);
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
  if(w.version===3){
    const round=foundersRounds[step],carId=round?.car||w.starter;
    const trackId=welcomeRounds[round?step:'finale'].trackId;
    return {step,founders:true,number:round?.number??3,pack:foundersPack,carId,carName:carName(carId),
      rating:carLevel({},VEHICLES.find(v=>v.id===carId)),trackId,trackName:welcomeCourse(trackId).name,
      ready,showProfile:!!round&&step!=='duel'&&league.saved&&!league.readOnly&&!league.storage?.testMode,
      message:message||(!league.saved?'Solo se guardará el progreso de esta sesión.':'')};
  }
  const {trackId}=welcomeRounds[key],course=welcomeCourse(trackId);
  const open=league.event('club-open'),car=w.starter,rival=otherCar(car);
  const hint={
    cup2:'Manga 1 · P'+w.place+' · '+(w.scores.player||0)+' puntos · +'+welcomeHeat.credits+' CR · +'+welcomeHeat.cards+' cartas',
    upgrade:'P'+w.rank+' en la general · '+w.scores.player+' puntos'
  };
  return {step,carId:car,carName:carName(car),rivalId:rival,trackId,trackName:course.name,
    gridKey:(welcomeRounds[step]||step==='invite')?key:null,
    rivalScore:step==='duel'?carLevel({},VEHICLES.find(v=>v.id===rival)):null,
    debut:s.firstWeek?.debut,comparison:againstDebut(s.firstWeek?.debut,w.time),
    choices:welcomeCars,poleTime:qualifyingTargets(car)[0],
    credits:s.credits,cards:s.cards[car]||0,rating:carLevel(s,VEHICLES.find(v=>v.id===car)),place:w.place,
    grid:welcomeGrid(w,key),points:w.scores.player||0,qualified:w.qualified,challengeDone:w.challengeDone,
    entry:w.paid?w.entry??open.fee:open.fee,prizes:open.prizes,rank:w.rank,prize:w.prize,
    finalGoal:step==='open3'?openFinalGoal(w.scores,open.prizes):null,
    target:collectionTarget(s,rival),rivalName:carName(rival),targetFocused:s.focus===rival,
    time:w.time,paid:w.paid,ready,canLeave:canPark(w),rivalOwned:s.owned.includes(rival),
    showProfile:step!=='duel'&&step!=='upgrade'&&league.saved&&!league.readOnly&&!league.storage?.testMode,
    message:[message,!league.saved?'Solo se guardará el progreso de esta sesión.':'',hint[step]].filter(Boolean).join(' ')};
}

// The grid already granted the car. "gift" is the film itself, including
// when returning after a reload. Only its final button opens the cup.
export async function presentWelcomeGift(league,present,replay=false){
  const s=league.state,w=s.welcome;
  if(!w||!s.owned.includes(w.starter)||!replay&&w.step!=='gift')return false;
  const vehicle=VEHICLES.find(v=>v.id===w.starter);
  if(!vehicle)return false;
  // Even after the original receipt ages out of the ledger, the profile
  // can replay the cinematic from the owned starter without a new award.
  if(replay)return present(vehicle,{gift:w.starter},s);
  const welcome=w.version===3?'finale':'grid';
  const receipt=s.ledger.findLast(r=>r.welcome===welcome&&r.gift===w.starter)??{welcome,gift:w.starter};
  const played=await present(vehicle,receipt,s);
  if(!played)return false;
  await league.execute(()=>{
    const current=league.state.welcome;
    if(current?.step==='gift'&&current.starter===w.starter)welcomeAction(league,'play');
  });
  return true;
}

// Only the workshop can install the starter motor through fitComponent.
export function welcomeAction(league,action){
  const s=league.state,w=s.welcome;
  if(!w||w.parked&&action!=='resume')throw Error('Invitación no disponible');
  return league.transaction(draft=>{
    const next=draft.welcome;
    if(w.version===3){
      if(w.step!=='gift'||action!=='play'||!s.claims.founders)throw Error('Este paso ya no está disponible.');
      next.step='complete';
      next.deliverySeen=true;
    }else if(w.step==='duel'&&welcomeCars.includes(action)){
      next.starter=action;
      draft.focus=otherCar(action);
    }else if(w.step==='gift'&&action==='play')next.step='cup1';
    else if(canPark(w)&&action==='home'&&!s.run)next.parked=true;
    else if(canPark(w)&&w.parked&&action==='resume'&&!s.run)next.parked=false;
    else if(w.step==='done'&&action==='play')next.step='complete';
    else throw Error(s.run?'Termina tu competición antes de volver a la invitación.':'Este paso ya no está disponible.');
    draft.pending=null;
  });
}

// This is the same pending-attempt lifecycle as a League race. The entry
// belongs to the championship and survives abandoning or reloading a heat.
// A driver can inspect this exact field before accepting a loan or paying.
// The live attempt adds its id, receipt and entry state only after confirmation.
export function welcomeField(league,key){
  const s=league.state,w=s.welcome,round=welcomeRounds[key];
  if(!round)return null;
  const intro=w.version===3?foundersRounds[key]:null;
  if(w.version===3&&(!intro||key!==w.step))return null;
  const car=intro?.car||(key==='challenge'?'woking':w.starter);
  return {welcome:key,eventId:round.cup||'welcome-'+key,vehicleId:car,
    trackId:round.trackId,count:round.count,laps:1,mode:key==='qualify'?'practice':'race',
    category:intro?.category||(key==='duel'?'p1':'same-model'),rivalId:key==='duel'?otherCar(car):undefined,
    loan:!!round.loan,difficulty:round.cup==='club-open'?'club':'novice',seed:38171,level:round.loan?1:league.level(car),cap:2,
    components:round.loan?undefined:loadout(s,car).map(part=>part.grade),
    startPosition:welcomeGrid(w,key)};
}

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
  if(!round||w.version!==3&&key==='finale')throw Error('La prueba ya no está disponible.');
  welcomeCourse(round.trackId);
  const field=welcomeField(league,key);
  const open=round.cup==='club-open',car=field.vehicleId;
  if(!round.loan&&!league.owns(car))throw Error('Falta el coche de la copa.');
  const fee=open&&!w.paid?league.event('club-open').fee:0;
  if(state.credits<fee)throw Error('No tienes créditos suficientes para la inscripción.');
  return league.transaction(s=>{
    if(fee){
      s.credits-=fee;
      Object.assign(s.welcome,{paid:true,step:'open1',scores:{},place:null,rank:null,entry:fee});
      league.receipt(s,{type:'entry_paid',id:uid(),eventId:'club-open',credits:-fee,balanceAfter:s.credits});
    }
    const attempt={...field,id:uid(),welcomeStep:s.welcome.step,entryPaid:open?s.welcome.entry:0};
    noteWeekRace(s,league.today(),attempt);
    s.pending=attempt;
    return {...attempt};
  });
}
// Set the rival before preloading, so the 3D renderer and race use the same pair.
export function prepareWelcome(a,camera){
  const prepared=resolvePlayground({
    vehicleId:a.vehicleId,trackId:a.trackId,mode:a.mode,camera,carCategory:a.category,count:a.count,laps:1,
    difficulty:a.difficulty,interaction:a.welcome==='duel'?'ghost':'contact',fieldLevels:'uniform'
  },[welcomeCourse(a.trackId)]);
  const {vehicle,raceRules}=prepared.settings;
  if(vehicle.id!==a.vehicleId)throw Error('El coche de bienvenida no está disponible.');
  if(a.rivalId){
    const rival=VEHICLES.find(v=>v.id===a.rivalId);
    if(!rival)throw Error('El rival de bienvenida no está disponible.');
    raceRules.vehiclePool=[rival];
  }
  raceRules.startPosition=a.startPosition;
  return prepared;
}
const points=[12,9,7,5];
// Pick the best prize the driver controls, then the lowest finish that
// still secures it. Use the same last-heat tie break as settlement.
export function openFinalGoal(scores,prizes){
  const ids=Object.keys(scores);
  if(ids.length!==points.length||!ids.includes('player'))return null;
  const worst=Array(points.length).fill(1);
  function classify(order,remaining){
    if(remaining.length){
      for(const id of remaining)classify([...order,id],remaining.filter(other=>other!==id));
      return;
    }
    const index=order.indexOf('player');
    const rank=scoreHeat({place:index+1,scores:{...scores}},order.map(id=>({id})));
    worst[index]=Math.max(worst[index],rank);
  }
  classify([],ids);
  const rank=worst[0];
  return prizes[rank-1]>0?{place:worst.lastIndexOf(rank)+1,rank,prize:prizes[rank-1]}:null;
}
function scoreHeat(w,racers){
  racers.forEach((r,i)=>{w.scores[r.id]=(w.scores[r.id]||0)+points[i];});
  // A tie goes to the better finisher in the latest heat.
  return 1+racers.filter((r,i)=>w.scores[r.id]>w.scores.player||
    w.scores[r.id]===w.scores.player&&i<w.place-1).length;
}
export function settleWelcome(league,a,{position,lapTimes,racers}){
  const key=a.welcome,round=welcomeRounds[key],w=league.state.welcome;
  if(!inWelcome(league.state)||!round||w.step!==a.welcomeStep)return null;
  const intro=w.version===3?foundersRounds[key]:null;
  if(w.version===3&&(!intro||w.step!==key||a.vehicleId!==intro.car||a.trackId!==round.trackId||
    a.count!==round.count||a.mode!=='race'||league.state.claims.founders))return null;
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
      const time=lapTimes[0],[pole,second]=qualifyingTargets(progress.starter);
      Object.assign(progress,{time,qualified:true,pole:time<=pole?1:time<=second?2:3});
    }else{
      s.stats.races++;s.stats.wins+=Number(position===1);s.stats.podiums+=Number(position<=3);
      if(key!=='challenge')progress.place=position;
      if(key==='duel')progress.grid=position===1?3:6;
      if(intro?.next==='gift'){
        gift=foundersPack.car;
        deliverCar(s,gift);
        s.claims.founders=true;
        s.focus='fairwind';
        credits=foundersPack.credits;
        s.gems+=foundersPack.gems;
        // Move past the intro in the week route without inventing a cup or a paid finish.
        if(s.firstWeek)s.firstWeek.headStart=Math.max(4,s.firstWeek.headStart);
      }else if(!intro&&key==='grid'){
        gift=progress.starter;
        deliverCar(s,gift);
        s.focus=otherCar(gift);
        // The Open discovers the rival on its first card. Leave the rival's
        // actual podium contract unclaimed until the driver earns it.
      }
      if(key==='challenge')progress.challengeDone=true;
      if(round.cup){
        rank=scoreHeat(progress,racers);
        if(round.cup==='welcome'){
          credits=welcomeHeat.credits;league.addCards(s,progress.starter,welcomeHeat.cards,cards);
        }else{
          league.addCards(s,otherCar(progress.starter),FINISH_CARDS,cards);
          s.validFinishes++;recordFinish(s,seasonDay(league));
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
    s.credits+=credits;s.xp+=xp;progress.step=intro?.next||(key==='challenge'?a.welcomeStep:round.next);
    noteWeekRace(s,league.today(),a,{time:lapTimes[0],position});
    return league.receipt(s,{type:'welcome_finish',id:a.id,welcome:key,eventId:a.eventId,
      ...(intro?{foundersRace:intro.number,gems:gift?foundersPack.gems:0,gemsAfter:s.gems}:{}),
      position:a.mode==='race'?position:null,rank,credits,xp,gift,cards,balanceAfter:s.credits,
      startPosition:key==='qualify'?progress.pole:undefined});
  });
}
