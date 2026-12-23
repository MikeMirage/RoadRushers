import {playerGridSpec} from './race-grid.js';
import {acquire,awardCards,rollPack,raceDrops} from './dplus.js';
import {carStatus} from './economy-config.js';
import {migrateXP} from './driver-rank.js';
import {canEnterEvent} from './pilot-license.js';
import {driverRank} from './driver-rank.js';
import {beginNewDriver,validateWelcome,beginWelcome,settleWelcome,openInProgress} from './rally-welcome.js';
import {readFirstWeek,noteWeekRace,weekRace} from './first-week.js';
import {migrateCollection} from './catalog-slot.js';
import {keyFor} from '../studio/p2/fitment.js';
import {recordFinish,seasonDay} from './season.js';
import {starterMotor,loadout,parts,partOffer,aura,performanceParts} from './car-progression.js';
/** Local economic authority. UI animation never grants currency. */
import {missions,missionGrid,finishMission,localDay,readCalendar,calendarFor,trophyPrize,prizeCar,deliverCar} from './club-calendar.js';
import {VEHICLES} from './game-catalog.js';
import {vehiclePowerClass,eligibleScore,garageScore,rangeLabel} from './vehicle-regulations.js';
import {usefulCardsLeft} from './economy-config.js';
import {League as LegacyLeague,EVENTS as OLD_EVENTS,licenseTier,nextLicense,LICENSES} from './league-legacy.js';
import {LEAGUES,leagueById,acquisition,FREE_TRACKS,BALANCE_VERSION,freeRacePrizes,isFreeRaceEligible,FINISH_CARDS,DUEL_MASTERY} from './economy-config.js';
export {licenseTier,nextLicense,LICENSES,LEAGUES,acquisition};
export const LEAGUE_KEY='prl.league.v2';
// Local progress only. Online identity, driver livery, settings and editor
// documents have independent lifecycles, even on a shared Pages origin.
const progressKeys=new Set([
 'prl.league.v1','roadrushers.career.v1','roadrushers.results.v1',
 'roadrushers.time-attack.v1','roadrushers.time-attack.paint.v1','roadrushers.time-attack-capture.v1',
 'roadrushers.customization.v1','prl.garage.favorites.v1'
]);
const progressPrefixes=['roadrushers.ghost.v1.','roadrushers.v3.','prl.p2.garage.1.'];
const clone=x=>JSON.parse(JSON.stringify(x));
const uid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`;
const validId=id=>VEHICLES.some(v=>v.id===id);
const number=(x,d=0)=>Number.isFinite(x)&&x>=0?Math.min(1e9,Math.floor(x)):d;
// Territorial cups share venues and artwork with duels, never their stake or mastery.
const cupPrizes=[[300,220,160,100],[700,500,350,200],[900,640,450,260]];
const cupCalendar={
 forest:['sweden-mill','brasil-lama','sweden-skog'],
 mediterranean:['fuji-lake','norway-eight','norway-cascade'],
 bund:['sweden-skog','brasil-costa','fuji-pass']
};
const territoryCups=LEAGUES.map(l=>({
 id:'cup-'+l.id,territoryId:l.id,name:'Copa '+l.name,kind:'cup',tier:l.tier,category:l.category,
 tracks:cupCalendar[l.id]??l.tracks.slice(0,3),laps:1,fee:0,cap:l.cap,prizes:cupPrizes[l.tier],
 description:'Tres mangas. Suma puntos para ganar la copa.'
}));
export const EVENTS=[...OLD_EVENTS.map(e=>({...e,fee:e.id==='club-open'?300:e.id==='sport-open'?1200:e.fee,cap:e.tier===0?2:e.tier===1?3:5,
 prizes:({club:[300,220,160,100],sport:[700,500,350,200],pro:[1200,850,600,350],'club-open':[1000,450,150,0],'sport-open':[4000,1800,600,0]})[e.id]||e.prizes,
 description:e.kind==='tournament'?'Clasificatorias gratuitas y tres finales. Una entrada; el premio depende de tu puesto.':e.description})),
 {id:'masters-open',name:'Rally Mundial',kind:'tournament',tier:2,category:'p3',qualifiers:['sahara-macizo','norway-eight'],targets:[72,98],tracks:['brasil-costa','fuji-pass','norway-sunrise'],laps:1,fee:3000,prizes:[10000,4500,1500,0],cap:5,description:'Tres finales de rally. Inscripción única tras clasificar.'},
 ...[
  ['oasis','Vuelta al oasis','world-sahara',[38,30,25]],
  ['fiordo','Fiordo de invierno','world-norway',[37,29,23]],
  ['macizo','Gran Macizo','sahara-macizo',[95,75,62]]
 ].map(([key,name,track,targets])=>({id:'crono-'+key,name,kind:'challenge',chrono:true,tier:0,category:'same-model',loaner:'coda',
  tracks:[track],targets,laps:1,cap:1,fee:0,description:'Crono de rally · Badlands R de serie. Préstamo gratuito.'})),
 ...territoryCups,
 ...LEAGUES.map(l=>({id:`duel-${l.id}`,name:`Duelo · ${l.name}`,kind:'duel',league:l.id,tier:l.tier,category:l.category,tracks:l.tracks,laps:1,fee:l.fee,prizes:[l.fee*2,0],cap:l.cap,description:'Duelo contra IA. Victoria: doble de la entrada. Derrota: pierdes la entrada. Cartas y dominio al terminar.'}))];
export const eventById=id=>EVENTS.find(e=>e.id===id);
// A single timed lap has no standings or entry to reserve. Like a free
// recovery race, it can use the pending attempt without taking over a cup.
export const standaloneClock=e=>e?.kind==='challenge'&&!e.fee&&!e.qualifiers&&e.tracks.length===1;
// Opening a grid must never reserve an entry or roll a second opponent.
export function raceSeed(s,event,run){
 if(run?.seed!=null)return run.seed;
 const next=number(s.stats?.races)+1;
 return event?.kind==='duel'?Math.imul(next,0x9e3779b1)>>>0:next;
}
export function duelTrack(s,e){
 const saved=s.run?.eventId===e.id?s.run.trackId:null;
 return e.tracks.includes(saved)?saved:e.tracks[(s.stats.races||0)%e.tracks.length];
}
// The event, not the client, determines which stock model can be borrowed.
const loanFleet={mediterranean:'sovereign',desert:'mustang',winter:'boxer',pyrenees:'stratos',
 reunion:'viper',tokyo:'rosso',bund:'woking'};
function stockModel(s,e){
 if(!s.welcome||!e||e.loaner||!['p2','p3'].includes(e.category))return null;
 return loanFleet[e.territoryId??e.league]||(e.category==='p2'?'apex':'c7-sport');
}
function driverEvent(s,e){
 const stock=stockModel(s,e);
 if(!stock)return e;
 const run=s.run?.eventId===e.id?s.run:null;
 if(run)return run.loan?{...e,loaner:run.vehicleId}:e;
 if(s.owned.includes(stock))return e;
 const eligible=s.owned.some(id=>eligibleScore(s,VEHICLES.find(v=>v.id===id),e.category));
 return eligible?{...e,stock}:{...e,loaner:stock};
}
export const carOffer=v=>({...acquisition(v.id),tier:{p1:0,p2:1,p3:2}[vehiclePowerClass(v)]});
const initialGems=15;
const extend=s=>({...s,gems:initialGems,version:2,legacyEvents:[],balanceVersion:BALANCE_VERSION,revision:0,cards:{},levels:{},mastery:{},opened:['club'],focus:'borough',claims:{},calendar:readCalendar(),validFinishes:0,boxIndex:0,reserve:{series:0,special:0,icon:0},recordDetails:{},animations:true,telemetry:[]});
function clean(raw){
 migrateCollection(raw);
 if(raw?.version!==2)throw Error('Versión de guardado no compatible');
 const base=new LegacyLeague(null).state;
 const s={...extend(base),...raw};
 s.credits=number(raw.credits,600);s.gems=number(raw.gems,raw.gems===undefined?initialGems:0);s.xp=number(raw.xp);s.revision=number(raw.revision);
 const starters=raw.welcome?[]:['coda','bambino'];
 s.owned=[...new Set([...starters,...(Array.isArray(raw.owned)?raw.owned.filter(validId):[])])];
 if(s.welcome)validateWelcome(s);
 for(const key of ['components','packItems','carStyle','styleDefaults','cards','levels','mastery','claims','cups','medals','records','recordDetails','reserve'])if(!s[key]||typeof s[key]!=='object'||Array.isArray(s[key]))s[key]={};
 s.cards=Object.fromEntries(VEHICLES.map(v=>[v.id,number(s.cards[v.id])]));
 if(raw.balanceVersion!==BALANCE_VERSION){
  s.xp=migrateXP(s.xp);
  for(const [id,n] of Object.entries(s.cards)){
   if(!n||s.owned.includes(id))continue;
   const {cards,band}=acquisition(id),old={series:10,special:20,icon:40}[band];
   s.cards[id]=Math.max(n,Math.floor(Math.min(old,n)*cards/old)+Math.max(0,n-old));
  }
  s.balanceVersion=BALANCE_VERSION;
 }
 s.levels=Object.fromEntries(s.owned.map(id=>[id,Math.max(1,Math.min(5,number(s.levels[id],1)))]));
 s.mastery=Object.fromEntries(LEAGUES.map(l=>[l.id,Math.min(l.masteryCap,number(s.mastery[l.id]))]));
 s.opened=[...new Set(['club',...(Array.isArray(s.opened)?s.opened.filter(id=>leagueById(id)):[])])];
 s.stats=Object.fromEntries(Object.keys(base.stats).map(k=>[k,number(s.stats?.[k])]));
 s.ledger=Array.isArray(s.ledger)?s.ledger.slice(-200):[];s.telemetry=Array.isArray(s.telemetry)?s.telemetry.slice(-500):[];
 s.validFinishes=number(s.validFinishes);s.boxIndex=number(s.boxIndex);
 if(s.welcome){
  // Preserve unclaimed car prizes from saves predating the trophy change.
  if(s.collectionCredit===undefined&&s.earnedTrophyCars===undefined){
   s.earnedTrophyCars={};
   for(const level of LEAGUES){
    if(!s.opened.includes(level.id)||s.claims['trophy-'+level.id]||s.mastery[level.id]<level.masteryCap)continue;
    const gift=prizeCar(s,level);
    if(gift)s.earnedTrophyCars[level.id]=gift;
   }
  }
  s.earnedTrophyCars??={};
  delete s.collectionCredit;
  s.firstWeek=readFirstWeek(s);
 }
 s.focus=validId(s.focus)?s.focus:'borough';s.name=String(s.name||'Piloto').slice(0,20);
 if(s.run){
  const run=s.run,e=eventById(run.eventId);
  const allowed=e&&(run.loan?(e.loaner||stockModel(s,e))===run.vehicleId:
   s.owned.includes(run.vehicleId)||e.loaner===run.vehicleId);
  if(!allowed||!validId(run.vehicleId)||!Number.isInteger(run.stage)||run.stage<0||run.stage>=(run.qualifying?e.qualifiers?.length:e.tracks.length))throw Error('Competición guardada inválida; exporta el progreso para recuperarlo');
 }
 s.legacyEvents=Array.isArray(raw.legacyEvents)?raw.legacyEvents.filter(id=>typeof id==='string'):legacyAccess(s);
 refreshUnlocks(s);
 s.pending=null;return s;
}
// Snapshot the old entitlement once. New saves never earn licences through podiums.
function legacyAccess(s){
 const tier=licenseTier({...s,testAccess:false});
 return EVENTS.filter(e=>!e.territoryId&&['cup','tournament'].includes(e.kind)&&e.tier<=tier).map(e=>e.id);
}
export function refreshUnlocks(s){
 for(const l of LEAGUES.slice(1)){
  if(!s.opened.includes(l.id)&&canEnterEvent(s,eventById('duel-'+l.id)))s.opened.push(l.id);
 }
}
export class League {
 constructor(storage,{legacyVehicle,today=localDay,welcome=false}={}){
  this.today=today;
  this.storage=storage;this.saved=true;this.readOnly=false;
  try{
   const raw=storage?.getItem(LEAGUE_KEY);
   if(raw)this.state=clean(JSON.parse(raw));
   else{
    const legacy=new LegacyLeague({getItem:k=>storage?.getItem(k),setItem:()=>{}},{legacyVehicle});
    // Preserve original v1 verbatim. An in-progress run retains its old rule table.
    if(storage?.getItem('prl.league.v1')){const old=JSON.parse(storage.getItem('prl.league.v1'));if(old.version!==1)throw Error('Guardado anterior incompatible');}
    this.state=extend(legacy.state);this.state.migratedFrom=storage?.getItem('prl.league.v1')?'v1':null;
    if(this.state.migratedFrom)this.state.xp=migrateXP(number(this.state.xp));
    if(this.state.migratedFrom)this.state.legacyEvents=legacyAccess(this.state);
    refreshUnlocks(this.state);
    if(this.state.run)this.state.run.legacyRules=true;
    if(welcome&&!storage?.testMode&&!this.state.migratedFrom&&!storage?.getItem('roadrushers.career.v1'))beginNewDriver(this.state);
    if(this.state.welcome)this.state.firstWeek=readFirstWeek(this.state,this.today());
    for(const id of this.state.owned)this.state.levels[id]=1;
    this.persist(this.state);
   }
   // The workshop remains the authority for refits. Mirror its paid variants
   // for card distribution, including equipped upgrades from pre-inventory saves.
   this.state.equipment={};
   for(const id of this.state.owned){
    try{
     const kit=JSON.parse(storage?.getItem(keyFor(id))||'null');
     if(kit)this.state.equipment[id]=[...new Set([...(Array.isArray(kit.acquired)?kit.acquired:[]),
       ...Object.keys(performanceParts).filter(k=>kit[k]).map(k=>k+'='+kit[k])])].filter(k=>typeof k==='string'&&Object.hasOwn(performanceParts,k.split('=')[0]));
    }catch{/* Leave a damaged cosmetic record out of the card budget. */}
   }
   if(!storage?.testMode){delete this.state.testBalance;delete this.state.testAccess;}
  }catch(error){this.state=extend(new LegacyLeague(null).state);this.saved=false;this.readOnly=true;this.error=error.message;}
 }
 persist(s){
  if(this.storage?.testMode&&s.testBalance!=null)s.credits=1000000;
  if(this.readOnly){this.saved=false;this.state=s;return s;}
  try{if(!this.storage)throw Error('Sin almacenamiento');this.storage.setItem(LEAGUE_KEY,JSON.stringify(s));this.saved=true;}catch{this.saved=false;}
  if(this.saved&&this.storage?.profileChanged){
    try{this.storage.profileChanged(this.state,s);}catch{/* Optional metrics never affect purchases. */}
  }
  this.state=s;return s;
 }
 transaction(fn,{purchase=false}={}){
  // Race sessions may run without storage. Purchases must survive reload.
  const prior=this.state;
  if(purchase&&(!this.saved||this.readOnly||!this.storage))throw Error('No se puede guardar la compra.');
  if(this.saved&&this.storage){const raw=this.storage.getItem(LEAGUE_KEY);if(raw&&number(JSON.parse(raw).revision)!==this.state.revision)throw Error('El progreso cambió en otra pestaña. Recarga antes de continuar.');}
  const s=clone(this.state),result=fn(s);refreshUnlocks(s);s.revision++;s.balanceVersion=BALANCE_VERSION;this.persist(s);
  if(purchase&&!this.saved){
   this.state=prior;
   this.saved=true;
   throw Error('Compra cancelada. No se ha podido guardar.');
  }
  return result;
 }
 // Web Locks serializes writers across tabs; synchronous revision check rejects stale UI.
 async execute(fn){return globalThis.navigator?.locks?globalThis.navigator.locks.request(LEAGUE_KEY,()=>fn()):fn();}
 // Called under the same cross-tab lock as race settlements and purchases.
 resetProgress(){
  const store=this.storage,previous=this.state;
  if(!this.saved||this.readOnly||store?.testMode||typeof store?.key!=='function')
   throw Error('El reinicio solo está disponible en el perfil local guardado.');
  const raw=store.getItem(LEAGUE_KEY);
  if(!raw||number(JSON.parse(raw).revision)!==previous.revision)
   throw Error('Tu partida ha cambiado en otra pestaña. Recarga antes de reiniciar.');
  const next=extend(new LegacyLeague(null).state);
  beginNewDriver(next);
  next.firstWeek=readFirstWeek(next,this.today());
  next.name=previous.name;
  next.animations=previous.animations;
  // Never rewind the revision: a stale tab must not restore the old garage.
  next.revision=previous.revision+1;
  const removed=new Map();
  for(let i=0;i<store.length;i++){
   const key=store.key(i);
   if(key&&(progressKeys.has(key)||progressPrefixes.some(prefix=>key.startsWith(prefix)))){
    const value=store.getItem(key);
    if(value!==null)removed.set(key,value);
   }
  }
  const save=JSON.stringify(next);
  try{
   store.setItem(LEAGUE_KEY,save);
   if(store.getItem(LEAGUE_KEY)!==save)throw Error();
   for(const key of removed.keys()){
    store.removeItem(key);
    if(store.getItem(key)!==null)throw Error();
   }
  }catch{
   try{
    if(store.getItem(LEAGUE_KEY)!==raw)store.setItem(LEAGUE_KEY,raw);
    for(const [key,value] of removed)if(store.getItem(key)===null)store.setItem(key,value);
   }catch{throw Error('No se pudo restaurar toda la partida. Revisa el almacenamiento del dispositivo.');}
   throw Error('No se pudo guardar el reinicio. Tu partida sigue intacta.');
  }
  this.state=next;
 }
 owns(id){return this.state.owned.includes(id);}
 level(id){return this.state.levels[id]||1;}
 available(id,s=this.state){return validId(id)&&carStatus(s,id)!=='unseen';}
 event(id){
  const {run}=this.state;
  if(run?.legacyRules&&run.eventId===id)return OLD_EVENTS.find(e=>e.id===id);
  return driverEvent(this.state,eventById(id));
 }
 rename(name){this.transaction(s=>{s.name=String(name).trim().slice(0,20)||'Piloto';});}
 setFocus(id){if(!validId(id)||!this.available(id)||!usefulCardsLeft(this.state,id))throw Error('Elige un coche disponible sin maximizar');this.transaction(s=>{s.focus=id;});}
 calendar(){return calendarFor(this.state,this.today());}
 markInvitation(){
  const {day,invitation}=this.calendar();
  if(!invitation.seen)this.transaction(s=>{s.calendar.invited=day;});
 }
 claimMissions(day,batch){
  return this.transaction(s=>{
   const set=missions(s,this.today());
   if(!set.ready||day!==set.day||batch!==set.batch)throw Error('Sobre no disponible.');
   const drop=rollPack(s,0,this.random);
   s.missions={day,batch:batch+1,mask:0};
   return this.receipt(s,{id:'missions-'+day+'-'+batch,type:'pack',...drop,credits:drop.bonusCR,gems:drop.bonusGems,balanceAfter:s.credits,gemsAfter:s.gems});
  });
 }
 claimDaily(expectedDay){
  return this.transaction(s=>{
   const {day,canClaim,index,reward}=calendarFor(s,this.today());
   if(day!==expectedDay||!canClaim)throw Error('Consulta los premios de hoy');
   const cards=[],credits=reward.credits||0,opened=[...s.opened];
   if(reward.gift)deliverCar(s,reward.gift);
   if(reward.cards)awardCards(s,reward.cards,cards,this.random);
   s.calendar.day=day;
   s.calendar.visits++;
   s.credits+=credits;
   refreshUnlocks(s);
   return this.receipt(s,{id:uid(),type:'daily',day,index,gift:reward.gift,credits,cards,
    leagues:s.opened.filter(id=>!opened.includes(id)),balanceAfter:s.credits});
  });
 }
 claimTrophy(levelId){
  const level=leagueById(levelId);
  if(!level)throw Error('Liga desconocida');
  return this.transaction(s=>{
   const {gift,credits,cards:count,earned,claimed}=trophyPrize(s,level);
   if(!earned||claimed)throw Error('Este trofeo no está disponible');
   const opened=[...s.opened],cards=[];
   if(gift)deliverCar(s,gift);
   if(count)awardCards(s,count,cards,this.random);
   s.credits+=credits;
   s.claims['trophy-'+level.id]=true;
   refreshUnlocks(s);
   return this.receipt(s,{id:uid(),type:'trophy',levelId,gift,credits,cards,
    leagues:s.opened.filter(id=>!opened.includes(id)),balanceAfter:s.credits});
  });
 }
 setAnimations(value){this.transaction(s=>{s.animations=Boolean(value);});}
 export(){return JSON.stringify({exportedAt:new Date().toISOString(),profile:this.state,originalV1:this.storage?.getItem('prl.league.v1'),originalV2:this.readOnly?this.storage?.getItem(LEAGUE_KEY):undefined},null,2);}
 addCards(s,id,count,awards){
  if(!count)return;
  const b=acquisition(id).band;
  // A player can keep focusing a favourite. Never discard their existing
  // cards or convert a series reward into an icon. The receipt lists every split.
  const give=target=>{
   const amount=Math.min(count,usefulCardsLeft(s,target));
   if(!amount)return;
   const discovered=!s.cards[target]&&!s.owned.includes(target);
   s.cards[target]=number(s.cards[target])+amount;
   awards.push({id:target,count:amount,discovered});
   count-=amount;
  };
  give(id);
  if(!count)return;
  for(const v of VEHICLES){
   if(v.id!==id&&(s.cards[v.id]||s.owned.includes(v.id))&&acquisition(v.id).band===b&&this.available(v.id,s))give(v.id);
   if(!count)return;
  }
  s.reserve[b]=number(s.reserve[b])+count;
  awards.push({reserve:b,count});
 }
 receipt(s,r){s.ledger.push(r);s.ledger=s.ledger.slice(-200);s.telemetry.push({type:r.type||'reward_settled',id:r.id,eventId:r.eventId,credits:r.credits||0,balance:s.credits,version:BALANCE_VERSION});s.telemetry=s.telemetry.slice(-500);return clone(r);}
 unlock(id){
  if(!validId(id)||this.owns(id))throw Error('Coche desconocido o ya desbloqueado');
  if((this.state.cards[id]||0)<acquisition(id).cards)throw Error('Faltan cartas para desbloquear');
  return this.transaction(s=>{const cr=acquire(s,id),opened=[...s.opened];refreshUnlocks(s);return this.receipt(s,{id:uid(),type:'vehicle_unlocked',gift:id,credits:-cr,leagues:s.opened.filter(key=>!opened.includes(key)),balanceAfter:s.credits});},{purchase:true});
 }
 fitComponent(id,i,grade){
  const v=VEHICLES.find(v=>v.id===id);
  if(!v||!this.owns(id)||!Number.isInteger(i))throw Error('Coche o pieza no disponible');
  if(this.state.run?.vehicleId===id||this.activeRuns?.().some(r=>r.vehicleId===id))throw Error('Termina la competición antes de mejorar este coche');
  const offer=partOffer(this.state,id,i,grade);
  if(offer.installed||offer.required)throw Error('Comprueba la pieza anterior');
  if(offer.milestone)return this.upgrade(id);
  if(this.state.credits<offer.cost)throw Error('Faltan créditos');
  if((this.state.cards[id]||0)<offer.cards)throw Error('Faltan cartas de este coche');
  return this.transaction(s=>{
   const old=loadout(s,id)[i];
   s.components??={};s.components[id]??={};
   s.components[id][parts[i].key]={owned:Math.max(grade,old.owned),grade};
   s.credits-=offer.cost;
   if(offer.cards)s.cards[id]-=offer.cards;
   if(offer.cost&&s.firstWeek&&!s.firstWeek.best)s.firstWeek.testCar=id;
   return this.receipt(s,{type:'workshop',id:uid(),vehicleId:id,part:parts[i].key,grade,cardsSpent:offer.cards,credits:-offer.cost,balanceAfter:s.credits});
  },{purchase:true});
 }
 upgrade(id){
  const v=VEHICLES.find(v=>v.id===id),n=this.level(id),gift=starterMotor(this.state,id);
  if(!v||!this.owns(id)||n>=5)throw Error('Este coche no admite otra mejora');
  const {cost,cards}=partOffer(this.state,id,n-1,1);
  if(this.state.credits<cost||(this.state.cards[id]||0)<cards)throw Error('Faltan créditos o cartas');
  if(this.state.run?.vehicleId===id||this.activeRuns?.().some(r=>r.vehicleId===id))throw Error('Termina la competición antes de mejorar este coche');
  return this.transaction(s=>{s.credits-=cost;if(cards)s.cards[id]-=cards;s.levels[id]=n+1;
   if(!gift&&s.firstWeek&&!s.firstWeek.best)s.firstWeek.testCar=id;
   if(s.welcome?.step==='upgrade'&&id===s.welcome.starter)s.welcome.step='invite';
   return this.receipt(s,{id:uid(),type:'vehicle_upgraded',vehicleId:id,part:parts[n-1].key,level:n+1,score:garageScore(s,v),credits:gift?0:-cost,cardsSpent:cards,cards:[],balanceAfter:s.credits});},{purchase:!gift});
 }
 buy(){throw Error('Reúne las cartas y los CR del coche para adquirirlo');}
 retire(id=this.state.run?.eventId,revision=this.state.revision){
  if(!id||this.state.run?.eventId!==id||this.state.revision!==revision)
   throw Error('La competición ha cambiado. Revisa tu inscripción.');
  return this.transaction(s=>{
   s.run=null;
   if(s.pending?.eventId===id)s.pending=null;
  });
 }
 quote(id,vehicleId){const e=this.event(id);if(!e)throw Error('Evento desconocido');const fee=this.state.run?.eventId===id?(this.state.run.paid||this.state.run.qualifying?0:e.fee):e.qualifiers?0:e.fee;return {eventId:id,vehicleId,fee,revision:this.state.revision,balanceAfter:this.state.credits-fee};}
 beginWelcome(action){return beginWelcome(this,action,uid);}
 begin(id,vehicleId,quick={}){
  if(id==='club-open'&&openInProgress(this.state.welcome))
   throw Error('El Club Open ya está pagado. Retómalo desde Carrera.');
  if(this.state.run?.legacyRules&&id===this.state.run.eventId)return LegacyLeague.prototype.begin.call(this,id,vehicleId,quick);
  const mission=id==='quick'&&quick.mission;
  if(mission)quick=missionGrid(this.state,this.today(),mission);
  const weekId=quick.weekRace;
  if(weekId){
   const race=weekRace(this.state,weekId,this.calendar().invitation);
   if(!race||id!=='quick'||race.vehicleId!==vehicleId||race.invitationDay!==quick.invitationDay)
    throw Error('El reto ha cambiado. Vuelve a Carrera.');
   quick={...race,quoteRevision:quick.quoteRevision};
  }
  const e=id==='quick'?null:this.event(id);
  if(e?.loaner&&vehicleId&&vehicleId!==e.loaner&&!eventById(id).loaner)throw Error('Elige el coche de préstamo de esta prueba');
  const v=VEHICLES.find(v=>v.id===(e?.loaner||vehicleId));
  const loan=Boolean(e?.loaner||e?.stock&&e.stock===vehicleId);
  if(id!=='quick'&&!e)throw Error('Evento desconocido');
  if(!v||!loan&&!this.owns(v.id))throw Error('Elige un coche de tu garaje');
  if(e&&!canEnterEvent(this.state,e))throw Error('Esta liga o licencia todavía está bloqueada');
  const rule=e?.category??quick.carCategory;
  const continuing=e&&this.state.run?.eventId===id&&this.state.run.vehicleId===v.id;
  if(!continuing&&!eligibleScore(loan?null:this.state,v,rule))throw Error(`Necesitas un coche de ${rangeLabel(rule)}`);
  const solo=standaloneClock(e);
  if(this.state.run&&id!==this.state.run.eventId&&id!=='quick'&&!solo)throw Error('Continúa o retira la competición pendiente');
  if(quick.quoteRevision!=null&&quick.quoteRevision!==this.state.revision)throw Error('La inscripción cambió. Revisa el importe de nuevo.');
  return this.transaction(s=>{
   if(e&&!solo&&!s.run)s.run={eventId:id,stage:0,qualifying:Boolean(e.qualifiers),scores:{},times:{},lastPositions:{},results:[],vehicleId:v.id,loan,paid:false,level:loan?1:Math.min(this.level(v.id),e.cap||5),balanceVersion:BALANCE_VERSION};
   const run=e&&s.run?.eventId===id?s.run:null;if(run&&run.vehicleId!==v.id)throw Error('Mantén el coche de la competición');
   let debit=0;if(run&&!run.qualifying&&!run.paid){debit=e.fee;if(s.credits<debit)throw Error('Créditos insuficientes; juega una carrera libre');s.credits-=debit;run.paid=true;run.entryPaid=debit;if(debit)this.receipt(s,{id:uid(),type:'entry_paid',eventId:id,credits:-debit,balanceAfter:s.credits});}
   const qualifying=Boolean(run?.qualifying),stage=run?.stage||0;
   const trackId=e?(qualifying?e.qualifiers[stage]:e.kind==='duel'?duelTrack(s,e):e.tracks[stage]):quick.trackId??FREE_TRACKS[0];
   if(!FREE_TRACKS.includes(trackId))throw Error('Elige un tramo de rally del calendario.');
   const eligibleFree=!e&&isFreeRaceEligible({...quick,trackId});
   const attempt={id:uid(),eventId:id,vehicleId:v.id,stage,qualifying,trackId,laps:e?(qualifying||e.kind==='challenge'?1:e.laps):quick.laps||1,count:e?(e.kind==='duel'?2:4):quick.count||4,category:e?.category||quick.carCategory||'any',mode:qualifying||e?.kind==='challenge'||!e&&quick.mode==='practice'?'practice':'race',difficulty:['novice','club','expert'][e?.tier||0],level:run?.level||this.level(v.id),cap:e?.cap||5,focus:s.focus,debit,entryPaid:run?.entryPaid||0,eligible:Boolean(e)||eligibleFree,balanceBefore:s.credits,seed:raceSeed(s,e,run)};
   if(e?.kind==='duel'){
    run.trackId=trackId;
   }
   if(loan){attempt.loan=true;attempt.level=1;}
   else if(attempt.mode==='race'||id==='quick'){
    attempt.components=loadout(s,v.id).map(slot=>slot.grade);
    if(attempt.mode==='race')attempt.aura=aura(s,v.id);
   }
   attempt.score=playerGridSpec(v,s,{...attempt,quick:id==='quick'},attempt.mode).score;
   if(mission){attempt.mission=mission;attempt.interaction=quick.interaction;}
   if(weekId){
    attempt.weekRace=weekId;
    attempt.difficulty=quick.difficulty;
    attempt.interaction=quick.interaction;
    if(weekId==='final')attempt.seed=38171;
   }
   if(quick.invitationDay!=null){
    const invite=calendarFor(s,this.today()).invitation;
    if(!eligibleFree||invite.completed||invite.day!==quick.invitationDay||invite.trackId!==trackId)
      throw Error('Ha cambiado el evento. Revisa la invitación de hoy.');
    attempt.invitationDay=invite.day;
   }
   noteWeekRace(s,this.today(),attempt);
   if(run)run.seed=attempt.seed;s.pending=attempt;return clone(attempt);
  });
 }
 settle(attemptId,{complete,eliminated=false,lapTimes=[],position=4,racers=[],contextSignature=''}={}){
  const a=this.state.pending;
  if(eliminated&&a&&a.id===attemptId)return this.transaction(s=>{s.pending=null;return null;});
  if(!a||a.id!==attemptId||!complete||lapTimes.length!==a.laps||lapTimes.some(t=>!Number.isFinite(t)||t<=0)||a.mode==='race'&&(!Number.isInteger(position)||position<1||position>a.count))return null;
  if(a.welcome)return settleWelcome(this,a,{position,lapTimes,racers});
  if(a.weekRace==='final'&&(racers.length!==2||!racers[position-1]?.isPlayer||
     racers[position-1].id!=='player'||racers[2-position]?.id!=='rival-0'||racers[2-position].isPlayer))return null;
  if(this.state.run?.legacyRules&&a.eventId===this.state.run.eventId)return LegacyLeague.prototype.settle.call(this,attemptId,{complete,lapTimes,position,racers});
  return this.transaction(s=>{
   const e=eventById(a.eventId),run=e&&s.run?.eventId===a.eventId?s.run:null,oldRank=driverRank(s.xp).rank,opened=[...s.opened],awards=[];
   let bonusCR=0,bonusGems=0,pack;
   let credits=0,xp=0,medal=0,qualified=false,finished=false,rank=null,mastery=0,contract=null;
   const missionCount=a.mission?finishMission(s,this.today(),a):undefined;
   const best=Math.min(...lapTimes),key=[contextSignature,a.trackId,a.vehicleId,a.level,'physics-v2',a.mode,a.category,a.difficulty,a.laps].join('|')+(e?.chrono?'|'+e.id:''),previous=s.recordDetails[key]?.time;
   const record=previous!=null&&best<previous?{time:best,previous,trackId:a.trackId,vehicleId:a.vehicleId,level:a.level}:null;
   if(previous==null||best<previous)s.recordDetails[key]={score:a.score,time:best,trackId:a.trackId,vehicleId:a.vehicleId,level:a.level,...(e?.chrono?{chrono:e.id}:{})};
   s.records[a.trackId]=Math.min(s.records[a.trackId]||Infinity,best);s.stats.laps+=a.laps;
   if(a.qualifying){qualified=best<=e.targets[a.stage];if(qualified){run.stage++;if(run.stage===e.qualifiers.length){run.stage=0;run.qualifying=false;}}}
   else if(e?.kind==='challenge'){
    medal=e.targets.filter(t=>best<=t).length;const prior=number(s.medals[e.id]);credits=Math.max(0,medal-prior)*150+(medal?50:0);xp=medal?15+Math.max(0,medal-prior)*25:0;s.medals[e.id]=Math.max(prior,medal);
    if(run)s.run=null;
    finished=true;
   }else{
    if(!a.mission||a.mode==='race'){s.stats.races++;s.stats.wins+=position===1?1:0;s.stats.podiums+=position<=3?1:0;}
    if(a.eligible){
     const drops=raceDrops(s,position,a.count,this.random);
     ({xp,bonusCR,bonusGems,pack}=drops);
     awards.push(...drops.cards);recordFinish(s,seasonDay(this));
    }
    if(e?.kind==='duel'){
     const player=racers.find(r=>r.isPlayer),rival=racers.find(r=>!r.isPlayer);const tie=Number.isFinite(player?.finishTime)&&player.finishTime===rival?.finishTime;
     if(tie&&position===1)s.stats.wins--;
     credits=tie?e.fee:position===1?e.fee*2:0;
     const before=s.mastery[e.league]||0;
     mastery=Math.min(leagueById(e.league).masteryCap-before,tie||position!==1?DUEL_MASTERY.finish:DUEL_MASTERY.win);
     s.mastery[e.league]=before+mastery;
     s.run=null;finished=true;rank=tie?null:position;
    }else if(run){
     const field=racers.length===a.count&&racers.filter(r=>r.isPlayer).length===1&&new Set(racers.map(r=>r.id)).size===a.count?racers:null;
     if(!field)throw Error('La clasificación de la manga está incompleta');
     for(const [i,r]of field.entries()){const place=r.isPlayer?position:i+1;run.scores[r.id]=(run.scores[r.id]||0)+[12,9,7,5][place-1];run.lastPositions[r.id]=place;run.times[r.id]=Number.isFinite(r.finishTime)&&run.times[r.id]!==null?(run.times[r.id]||0)+r.finishTime:null;}
     run.results.push({trackId:a.trackId,position,best});run.stage++;
     if(run.stage===e.tracks.length){
      const playerId=field.find(r=>r.isPlayer).id;
      const cmp=(x,y)=>(run.scores[y]-run.scores[x])||((run.times[x]??Infinity)-(run.times[y]??Infinity))||(run.lastPositions[x]-run.lastPositions[y]);
      rank=1+Object.keys(run.scores).filter(id=>cmp(id,playerId)<0).length;
      credits=e.prizes[rank-1];finished=true;
      if(!e.territoryId&&(e.kind!=='cup'||!s.cups[e.id]?.completions))xp+=100;
      const old=s.cups[e.id];s.cups[e.id]={bestRank:Math.min(old?.bestRank||99,rank),podium:Boolean(old?.podium||rank<=3),completions:(old?.completions||0)+1,scores:clone(run.scores)};
      if(e.kind==='tournament')awardCards(s,[8,6,4,2][rank-1],awards,this.random);
      if(rank<=3&&e.gift&&!s.claims[`contract-${e.gift}`]){s.claims[`contract-${e.gift}`]=true;if(!s.owned.includes(e.gift)){this.addCards(s,e.gift,Math.max(0,acquisition(e.gift).cards-(s.cards[e.gift]||0)),awards);contract=e.gift;}}
      s.run=null;
     }
    }else{credits=a.eligible?freeRacePrizes(s)[position-1]||freeRacePrizes(s)[3]:0;finished=true;}
   }
   // Only the net winnings of a paid entry qualify, never the returned stake.
   const auraBonus=a.eligible&&a.mode==='race'&&finished
    ?Math.round(Math.max(0,credits-(a.entryPaid||0))*Math.min(5,number(a.aura))/100):0;
   credits+=auraBonus;
   // Once started, an invited race can cross midnight without losing its bonus.
   let eventBonus=0;
   if(a.eventId==='quick'&&a.eligible&&a.invitationDay>s.calendar.event){
    const invite=calendarFor(s,a.invitationDay).invitation;
    if(invite.trackId===a.trackId){
     s.calendar.event=a.invitationDay;
     eventBonus=invite.bonus;
     credits+=eventBonus;
    }
   }
   s.credits+=credits;s.xp+=xp;s.pending=null;refreshUnlocks(s);
   const fee=finished?a.entryPaid||0:0;
   const final=noteWeekRace(s,this.today(),a,{time:best,position});
   return this.receipt(s,{id:a.id,eventId:a.eventId,weekRace:a.weekRace,missionCount,final,credits:credits+bonusCR,gems:bonusGems,bonusCR,bonusGems,pack,eventBonus,auraBonus,net:credits+bonusCR-fee,entry:fee,xp,cards:awards,cardBalances:Object.fromEntries(awards.filter(c=>c.id).map(c=>[c.id,s.cards[c.id]])),mastery,contract,record,medal,qualified,qualifying:a.qualifying,finished,rank,position,eligible:a.eligible,balanceBefore:a.balanceBefore,balanceAfter:s.credits,license:driverRank(s.xp).rank.level>oldRank.level?driverRank(s.xp).rank.title:null,leagues:s.opened.filter(id=>!opened.includes(id))});
  });
 }
}
