import { VEHICLES } from './game-catalog.js';
import { LEAGUES, licenseTier, LICENSES } from './league.js';
import { trophyPrize } from './club-calendar.js';
import { acquisition, freeRacePrizes, UPGRADE_CARDS, UPGRADE_COSTS } from './economy-config.js';
import { vehiclePowerClass } from './vehicle-regulations.js';

const model=id=>VEHICLES.find(c=>c.id===id);
// Keep the workshop's technical slot name out of player-facing copy.
export function modelName(id){
  const v=model(id);
  const serial=v?.placeholder&&/^placeholder_(\d+)$/.exec(v.name);
  return serial&&v.modelName ? v.modelName+' #'+serial[1] : v?.name||'Coche sorpresa';
}
export const currentLevel=s=>LEAGUES.filter(l=>s.opened.includes(l.id)).at(-1)||LEAGUES[0];
export const awardName=p=>p.gift?modelName(p.gift):p.credits?p.credits+' CR':'+'+p.cards+' cartas';

// The learner uses the normal free-race contract. No alternate rewards or saves.
export function freeGrid(vehicleId,trackId='puerto'){
  return {vehicleId,trackId,mode:'race',count:4,laps:1,difficulty:'novice',
    carCategory:'same-model',weather:'clear',surface:'track',pace:'normal',
    width:'original',interaction:'ghost',fieldLevels:'uniform'};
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
  if(s.run||s.opened.length!==1||!league.owns('borough')||league.level('coda')!==1||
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
  const destination=next?'Liga '+next.name:'Trofeo Bund';
  const board={level,next,points,trophy,destination};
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
  const ready=unlockCandidates(league)[0];
  if(ready){
    return {...board,kind:'unlock',title:modelName(ready.id),ref:ready.id,car:ready.id,
      badge:'Todas las cartas',why:'Has reunido sus cartas. Añádelo al garaje para poder conducirlo.',
      reward:'Desbloqueo gratis',action:'Ver desbloqueo'};
  }
  if(!journey.completedCount&&!s.stats.races&&!s.xp&&s.owned.length===2){
    return {...board,kind:'school',title:'Tu primera vuelta',ref:journey.recommendedEventId,
      badge:'Gratis · 1 vuelta',why:'El coche acelera solo. Practica el giro y el freno antes de la salida.',
      reward:'Badlands R · Curvas del Puerto',action:'Empezar a correr gratis',then:'Gana tu primer coche'};
  }
  // Never send a new driver into a paid duel by default.
  const firstCar=s.owned.length<3;
  const canRace=s.owned.some(id=>vehiclePowerClass(model(id))===next?.category);
  const needsCar=next&&(s.owned.length<next.owned||!canRace);
  const cupId=next?.tier===2?'sport':'club';
  if(!firstCar&&next&&points>0&&licenseTier(s)<next.tier){
    const cup=league.event(cupId);
    if(!s.cups[cupId]?.podium)return event(cup,'Termina entre los tres primeros para aspirar a la licencia '+LICENSES[next.tier]+'.');
  }
  if(firstCar||(needsCar&&points>=level.masteryCap)){
    const choices=VEHICLES.filter(v=>!league.owns(v.id)&&league.available(v.id))
      .sort((a,b)=>{
        const score=v=>(!canRace&&vehiclePowerClass(v)===next?.category?-1000:0)
          +(s.focus===v.id?-100:0)+acquisition(v.id).cards-(s.cards[v.id]||0);
        return score(a)-score(b);
      });
    const id=choices[0]?.id;
    if(id){
      const need=acquisition(id).cards, count=s.cards[id]||0;
      const welcome=id==='borough'&&!s.claims.firstContract?4:0;
      const steps=Math.ceil(Math.max(1,need-count-welcome)/2);
      const select=s.focus!==id;
      return {...board,kind:select?'target':'collect',ref:id,car:id,title:modelName(id),
        badge:firstCar?'Gana tu primer coche':'Colección · '+s.owned.length+' / '+next.owned,
        why:select?'Consigue sus cartas en carreras gratis.':
          'Termina '+steps+(steps===1?' carrera gratis':' carreras gratis')+' para completar sus cartas. Basta con llegar a meta.',
        count,need,reward:'+'+(2+welcome)+' cartas al terminar',action:select?'Ver coche':'Correr gratis',
        then:firstCar?'Tu primer duelo en Club':'Rumbo a '+destination};
    }
  }
  if(next&&licenseTier(s)<next.tier&&points>=level.masteryCap){
    const xp=[0,240,850][next.tier];
    return quick('Faltan '+Math.max(0,xp-s.xp)+' XP para la licencia '+LICENSES[next.tier]+'.','Completa tu licencia');
  }
  if(!next&&points>=level.masteryCap){
    return {...board,kind:'trials',title:'Supera tu marca',badge:'9 ligas dominadas',why:'Vuelve a tus pistas. Persigue el oro o mejora tu récord.',
      reward:'Contrarreloj · Coche de serie',action:'Ir al contrarreloj'};
  }
  if(s.credits<level.fee)return quick('Te faltan '+(level.fee-s.credits)+' CR para entrar en la liga '+level.name+'.');
  return {...board,kind:'duel',ref:'duel-'+level.id,badge:'Tu liga · 1 contra 1 · IA',title:'Liga '+level.name,
    why:points?'Gana dominio hasta llegar a '+level.masteryCap+'. Sumas 12 al ganar y 6 aunque pierdas.':
    'Termina tu primer duelo en '+level.name+'. Incluso si pierdes sumas 6 de dominio.',
    reward:'Entrada '+level.fee+' CR · Victoria '+(level.fee*2)+' CR',action:'Preparar duelo',fee:level.fee,
    then:'Al alcanzar '+level.masteryCap+' de dominio'};
}
