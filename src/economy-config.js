import {rules} from './dplus-settings.js';
import {dplusPrice,prices} from './dplus-catalog.js';
import {driverRank} from './driver-rank.js';
import {isMaxed,remainingCards} from './car-progression.js';
import {rallyIds} from './course-roster.js';
import {gain,kitPerformance,raceGrade,remainingParts,upgradeCardsFor} from './car-progression.js';
import {allowsPart} from '../studio/p2/power.js';
import {catalogSlot} from './catalog-slot.js';
export {UPGRADE_CARDS,upgradeCardsFor} from './car-progression.js';
import {groups,band} from './economy-catalog.js';
export {groups};
export const BALANCE_VERSION='dplus-1';
export const LEAGUES=[
 ['club','Club',2,0,100,2,0,'p1',['world-sahara','world-norway','sahara-palmeral']],
 ['forest','Bosque',4,40,200,2,0,'p1',['sweden-mill','fuji-train','brasil-lama']],
 ['mediterranean','Lagos',6,60,400,3,1,'p2',['fuji-lake','norway-eight']],
 ['desert','Desierto',8,80,700,3,1,'p2',['world-sahara','sahara-palmeral','sahara-macizo','sahara-cumbre']],
 ['winter','Invierno',10,100,1000,3,1,'p2',['world-norway','norway-eight','norway-cascade']],
 ['pyrenees','Montaña',12,120,1500,4,1,'p2',['fuji-pass','sahara-cumbre','norway-sunrise']],
 ['reunion','Brasil',15,140,2200,4,2,'p3',['brasil-lama','brasil-quedas','brasil-costa']],
 ['tokyo','Japón',18,160,3200,5,2,'p3',['fuji-train','fuji-lake','fuji-pass']],
 ['bund','Mundial',22,180,4500,5,2,'p3',['sweden-skog','sahara-cumbre','brasil-costa','fuji-pass','norway-sunrise']],
].map(([id,name,owned,previousMastery,fee,cap,tier,category,tracks],index)=>({id,name,owned,previousMastery,fee,cap,tier,category,tracks,index,masteryCap:[40,60,80,100,120,140,160,180,200][index]}));
export const leagueById=id=>LEAGUES.find(l=>l.id===id);
export const acquisition=id=>({band:band(id),cards:dplusPrice(id)?.cards,cr:dplusPrice(id)?.cr,league:Object.keys(groups).find(l=>groups[l].includes(id))});
// Base rewards only. Boxes, invitations and livery bonuses are separate.
export const FINISH_CARDS=2;
export const DUEL_MASTERY=Object.freeze({win:12,finish:6});
export const collectionFinishes=s=>(s.validFinishes||0)+(s.cups?.welcome?.completions?4:0);
export function collectionTarget(state,id){
 const count=state.cards[id]||0,need=acquisition(id).cards;
 if(state.owned.includes(id))return null;
 const missing=Math.max(0,need-count);
 return {id,count,need,missing,finishes:Math.ceil(missing/FINISH_CARDS)};
}
const ordered=prices.slice().sort((a,b)=>a.cards-b.cards).map(p=>p.id);
export function discoveryWindow(s){
 const i=driverRank(s.xp).rank.tier;
 return {tier:i,limit:[2,3,3,4,4,5,6,7,8,9,10,12][i],ids:ordered.slice(0,[6,10,15,21,29,38,48,60,72,83,93,100][i])};
}
export function carStatus(s,id){
 if(s.owned.includes(id))return isMaxed(s,id)?'maxed':'owned';
 if(s.cards[id]>0)return s.cards[id]>=dplusPrice(id).cards?'ready':'discovered';
 return discoveryWindow(s).ids.includes(id)?'eligible':'unseen';
}
export function usefulCardsLeft(s,id){
 return Math.max(0,(s.owned.includes(id)?remainingCards(s,id):dplusPrice(id).cards)-(s.cards[id]||0));
}
export const UPGRADE_COSTS={p1:[200,500,1200,2800],p2:[600,1500,3600,8400],p3:[1600,4000,9600,22400]};
export const FREE_TRACKS=rallyIds;
/** Never mutate factory catalogue. Caps apply equally to player and rivals. */
export function upgradedVehicle(vehicle,level=1,cap=5,components,kit){
 const n=Math.max(1,Math.min(5,level,cap));
 // A capped league admits only the grades covered by its regulation.
 // At the highest regulation every purchased grade must have a track effect.
 const boost=i=>gain(i,raceGrade(i,n,cap,components))/1000;
 const tune=kitPerformance(kit,cap);
 const force=1+boost(0)+boost(1)+tune.force/100,steer=1+boost(3)+tune.steer/100;
 const v={...vehicle,economyLevel:n,acceleration:vehicle.acceleration*force,speed:vehicle.speed*(1+tune.speed/100),
  grip:vehicle.grip*(1+boost(2)+tune.grip/100),response:vehicle.response*steer};
 if(tune.protection)v.damageScale=1-tune.protection/100;
 if(tune.nitro&&allowsPart(vehicle.model,'nitro',vehicle.id)&&vehicle.powertrain?.engine!=='EV')v.nitro=tune.nitro/100;
 if(tune.saving)v.acceleration/=1-tune.saving/100;
 if(tune.tyres&&kit.tires)v.tyres=tune.tyres;
 if(tune.braking)v.brakePower=1+tune.braking/100;
 if(vehicle.handling){
  v.handling={...vehicle.handling,engineForce:vehicle.handling.engineForce*force,steeringRate:vehicle.handling.steeringRate*steer};
  // Result records are grouped by handling. Include the actual compound
  // so an old lap on a different setup is not used as a like-for-like ghost.
  if(tune.saving)v.handling.mass*=1-tune.saving/100;
  if(v.nitro)v.handling.nitro=v.nitro;
  if(v.damageScale)v.handling.damageScale=v.damageScale;
  if(v.tyres)v.handling.tyres=v.tyres;
  if(v.brakePower)v.handling.brakeForce*=v.brakePower;
 }
 return v;
}

// A quick practice can test a build. Loans, challenges and qualifying runs
// never read a personal kit, even when the same model is in the garage.
export function playerVehicle(vehicle,attempt,readKit){
 if(!attempt||attempt.loan||attempt.vehicleId!==vehicle.id)return upgradedVehicle(vehicle);
 const personal=attempt.mode==='race'||attempt.eventId==='quick';
 return upgradedVehicle(vehicle,attempt.level,attempt.cap,attempt.components,personal?readKit(vehicle.id):null);
}

/** A completed recovery race funds at least one fifth of the highest open entry. */
export function freeRacePrizes(state){const highest=LEAGUES.filter(l=>state.opened.includes(l.id)).at(-1)||LEAGUES[0],base=Math.round(rules.yieldCR*Math.max([80,100,130,160,200,260,320,400,490,600,730,880][driverRank(state.xp).rank.tier],Math.ceil(highest.fee/50)*10));return [1.75,1.375,1.125,1].map(m=>Math.round(base*m));}

export const isFreeRaceEligible=o=>o.mode!=='practice'&&FREE_TRACKS.includes(o.trackId??FREE_TRACKS[0])&&(o.laps||1)===1&&(o.count||4)===4&&(o.pace||'normal')==='normal'&&(o.width||'original')==='original'&&(o.surface||'track')==='track'&&(o.weather||'clear')==='clear';
