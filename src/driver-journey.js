import { VEHICLES } from './game-catalog.js';
import { LEAGUES, licenseTier, LICENSES } from './league.js';
import { trophyPrize } from './club-calendar.js';
import { acquisition, collectionTarget, freeRacePrizes, FINISH_CARDS, DUEL_MASTERY, UPGRADE_CARDS, UPGRADE_COSTS } from './economy-config.js';
import { vehiclePowerClass,eligibleScore } from './vehicle-regulations.js';
import {garageProgress} from './economy-config.js';

const model=id=>VEHICLES.find(c=>c.id===id);
export function modelName(id){return model(id)?.name||'Coche sorpresa';}
export const currentLevel=s=>LEAGUES.filter(l=>s.opened.includes(l.id)).at(-1)||LEAGUES[0];
export const awardName=p=>p.gift?modelName(p.gift):p.credits?p.credits+' CR':'+'+p.cards+' cartas';

// The learner uses the normal free-race contract. No alternate rewards or saves.
export function freeGrid(vehicleId,trackId='world-sahara'){
  return {vehicleId,trackId,mode:'race',count:4,laps:1,difficulty:'novice',
    carCategory:'same-model',weather:'clear',surface:'track',pace:'normal',
    width:'original',interaction:'contact',fieldLevels:'uniform'};
}

export function nextLesson(step,{steer,brake}){
  if(step==='turn'&&!brake&&Math.abs(steer)>.15)return 'brake';
  if(step==='brake'&&brake)return 'release';
  if(step==='release'&&!brake&&!steer)return 'done';
  return step;
}

// Optional detour alongside the Club mission. Don't replace an active event
// or a player's own card target, and never assume the fifth box's contents.
export function starterMotor(league){
  const s=league.state;
  if(s.welcome||s.run||s.opened.length!==1||!league.owns('coda')||!league.owns('borough')||league.level('coda')!==1||
     !['borough','coda'].includes(s.focus))return null;
  const cards=s.cards.coda||0,need=UPGRADE_CARDS[0],cost=UPGRADE_COSTS[vehiclePowerClass(model('coda'))][0];
  const kind=cards>=need?(s.credits>=cost?'upgrade':'fund'):s.focus==='coda'?'collect':'target';
  return {kind,cards,need,cost};
}

function unlockCandidates(league){
  const s=league.state;
  return VEHICLES.filter(v=>!league.owns(v.id)&&s.cards[v.id]>=acquisition(v.id).cards)
    .sort((a,b)=>Number(b.id===s.focus)-Number(a.id===s.focus));
}
export function trophyDue(s){
  return LEAGUES.find(l=>{const p=trophyPrize(s,l);return p.earned&&!p.claimed;});
}

// Recommendations are a read-only projection. They never choose a paid entry,
// replace a selected car, or open the next league by themselves.
export function nextDrive(league,journey={}) {
  const s=league.state,level=currentLevel(s),next=LEAGUES[level.index+1];
  const points=s.mastery[level.id]||0, trophy=trophyPrize(s,level);
  const destination=next?'Liga '+next.name:'Trofeo Mundial';
  const target=s.welcome&&league.available(s.focus)?collectionTarget(s,s.focus):null;
  const garage=s.owned.length<VEHICLES.length?garageProgress(s):null;
  const board={level,next,points,trophy,destination,target,garage};
  const prices=freeRacePrizes(s);
  const quick=(why,label='Gana créditos')=>({...board,kind:'quick',title:label,why,
    reward:prices[3]+'–'+prices[0]+' CR por carrera',action:'Correr gratis',badge:'Recuperación · 1 vuelta'});
  const event=(e,why)=>{
    const run=s.run,fee=league.quote(e.id).fee;
    if(fee>s.credits)return quick('Te faltan '+(fee-s.credits)+' CR para '+e.name+'. Tu progreso se conserva.');
    const qualifying=run?run.qualifying:!!e.qualifiers;
    const rounds=qualifying?e.qualifiers:e.tracks;
    const stage=e.kind==='duel'?'1 contra 1':(qualifying?'Corte ':'Manga ')+((run?.stage||0)+1)+' de '+rounds.length;
    return {...board,kind:'event',ref:e.id,title:e.name,why,fee,
      reward:run?.paid&&e.fee?'Entrada ya pagada':fee?'Entrada '+fee+' CR · Victoria '+e.prizes[0]+' CR':e.gift&&!s.owned.includes(e.gift)?'Podio · Cartas para '+modelName(e.gift):'Entrada gratis',
      badge:(run?'En curso':'Copa')+' · '+stage,action:run?'Continuar competición':'Empezar copa'};
  };
  if(s.run)return event(league.event(s.run.eventId),'Tu competición está guardada. Continúa con '+modelName(s.run.vehicleId)+'.');
  const due=trophyDue(s);
  if(due){
    const p=trophyPrize(s,due);
    return {...board,kind:'trophy',title:'Trofeo de '+due.name,ref:due.id,car:p.gift,
      badge:'Dominio completo',why:'Has dominado la liga. Tu premio está listo.',reward:awardName(p),action:p.gift?'Recoger coche':'Recoger premio'};
  }
  const ready=!garage?.remaining&&unlockCandidates(league)[0];
  if(ready){
    const second=!!target&&s.owned.length===1&&ready.id===target.id;
    return {...board,kind:'unlock',title:modelName(ready.id),ref:ready.id,car:ready.id,second,
      badge:'Todas las cartas',why:'Has reunido sus cartas. Añádelo al garaje para poder conducirlo.',
      reward:'Desbloqueo gratis',action:second?'Desbloquear coche':'Ver desbloqueo'};
  }
  if(!journey.completedCount&&!s.stats.races&&!s.xp&&s.owned.length===2){
    return {...board,kind:'school',title:'Tu primera vuelta',ref:journey.recommendedEventId,
      badge:'Gratis · 1 vuelta',why:'El coche acelera solo. Practica el giro y el freno antes de la salida.',
      reward:'Badlands R · Vuelta al oasis',action:'Empezar a correr gratis',then:'Gana tu primer coche'};
  }
  // The rally starter is already eligible for Club. Older profiles still
  // have the original free Borough contract before their first duel.
  const firstCar=!s.welcome&&s.owned.length<3;
  const canRace=s.owned.some(id=>next&&eligibleScore(s,model(id),next.category));
  const needsCar=!s.welcome&&next&&(s.owned.length<next.owned||!canRace);
  const cupId=next?.tier===2?'sport':'club';
  if(!firstCar&&next&&points>0&&licenseTier(s)<next.tier){
    const cup=league.event(cupId);
    if(!s.cups[cupId]?.podium)return event(cup,'Termina entre los tres primeros para aspirar a la licencia '+LICENSES[next.tier]+'.');
  }
  if(firstCar||(needsCar&&points>=level.masteryCap)){
    const choices=VEHICLES.filter(v=>!league.owns(v.id)&&league.available(v.id))
      .sort((a,b)=>{
        const score=v=>(!canRace&&next&&eligibleScore(s,v,next.category)?-1000:0)
          +(s.focus===v.id?-100:0)+acquisition(v.id).cards-(s.cards[v.id]||0);
        return score(a)-score(b);
      });
    const id=choices[0]?.id;
    if(id&&(!s.welcome||s.focus!==id)){
      const need=acquisition(id).cards, count=s.cards[id]||0;
      const welcome=id==='borough'&&!s.claims.firstContract?4:0;
      const steps=Math.ceil(Math.max(1,need-count-welcome)/FINISH_CARDS);
      const select=s.focus!==id;
      return {...board,kind:select?'target':'collect',ref:id,car:id,title:modelName(id),
        badge:firstCar?'Gana tu primer coche':'Colección · '+s.owned.length+' / '+next.owned,
        why:select?'Elige este coche como objetivo para conseguir sus cartas al competir.':
          'Termina '+steps+(steps===1?' carrera gratis':' carreras gratis')+' para completar sus cartas. Basta con llegar a meta.',
        count,need,reward:'+'+(FINISH_CARDS+welcome)+' cartas al terminar',action:select?'Ver coche':'Correr gratis',
        then:firstCar?'Tu primer duelo en Club':'Rumbo a '+destination};
    }
  }
  if(garage&&!garage.remaining&&!target){
    const options=VEHICLES.filter(v=>!league.owns(v.id)&&league.available(v.id))
      .map(v=>collectionTarget(s,v.id)).sort((a,b)=>a.missing-b.missing);
    if(options.length){
      const {id,need,count,missing}=options[0];
      return {...board,kind:'target',car:id,ref:id,title:modelName(id),count,need,
        badge:'Siguiente coche',why:'Ya has completado las carreras. Faltan '+missing+' cartas de este modelo.',
        reward:'+'+FINISH_CARDS+' cartas al terminar',action:'Elegir como objetivo'};
    }
  }
  if(!next&&points>=level.masteryCap&&!garage){
    return {...board,kind:'trials',title:'Supera tu marca',badge:'9 ligas dominadas',why:'Vuelve a tus pistas. Persigue el oro o mejora tu récord.',
      reward:'Contrarreloj · Coche de serie',action:'Ir al contrarreloj'};
  }
  if(s.credits<level.fee){
    const missing=level.fee-s.credits;
    return quick((missing===1?'Te falta ':'Te faltan ')+missing+' CR para volver a '+level.name+'.','Recupera la entrada');
  }
  const capped=points>=level.masteryCap;
  const xp=next&&licenseTier(s)<next.tier?[0,240,850][next.tier]-s.xp:0;
  const left=level.masteryCap-points;
  const why=capped&&!next?'Has dominado las nueve ligas. Sigue corriendo para ampliar el garaje.':
    capped?(xp>0?'Te faltan '+xp+' XP para la licencia '+LICENSES[next.tier]+'.':
    'Dominio completo. Amplía tu garaje para abrir '+destination+'.'):
    left<=DUEL_MASTERY.finish?'Termina un duelo para completar el dominio de '+level.name+'.':
    'Suma '+Math.min(left,DUEL_MASTERY.win)+' de dominio al ganar y '+DUEL_MASTERY.finish+' aunque pierdas.';
  const loaner=league.event('duel-'+level.id)?.loaner;
  return {...board,kind:'duel',ref:'duel-'+level.id,loaner,badge:'Tu liga · 1 contra 1 · IA',title:'Liga '+level.name,
    why,
    reward:'Entrada '+level.fee+' CR · Victoria '+(level.fee*2)+' CR',action:'Preparar duelo',fee:level.fee,
    then:'Al alcanzar '+level.masteryCap+' de dominio'};
}
