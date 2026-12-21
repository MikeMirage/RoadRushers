import {carLevel,loadout,raceGrade} from './car-progression.js';
import {playerIdentity} from './player-banner.js';
import {currentLevel} from './driver-journey.js';
import {leagueById} from './economy-config.js';
import {rivalPilot} from './rival-identity.js';
import {RaceSession} from './race.js';
import {fitsRange} from './vehicle-regulations.js';
import {resolveWorkshopKit} from './workshop-vehicle.js';

// A mirror upgrade is allowed only while the rival still fits the category.
// Use the same rule before the start and in the field driven by the AI.
export function rivalLevel(vehicle,category,effective,cap,final=false){
  const level=final?1:Math.min(effective,cap);
  return fitsRange(category,carLevel({levels:{[vehicle.id]:level}},vehicle))?level:1;
}

export function gridScore(vehicle,level,cap,components,kit){
  const grades=[0,1,2,3].map(i=>raceGrade(i,level,cap,components));
  return carLevel({},vehicle,kit,grades,cap);
}

// A read-only preview never calls League.begin, writes a save, or charges a fee.
export function gridPilots(prepared,state={},rules={}){
  const {circuit,settings,error}=prepared;
  if(error||!settings)return [];
  const {vehicle,raceRules}=settings,id=vehicle.id,driver=playerIdentity(state);
  const borrowed=rules.loan??Boolean(state?.owned&&!state.owned.includes(id));
  const cap=rules.cap??5;
  const level=borrowed?1:(rules.level??state?.levels?.[id]??1);
  const grades=rules.components??loadout(state??{},id).map(part=>part.grade);
  const player={id,name:driver.pilot||'Piloto',isPlayer:true,borrowed,slot:1,
    team:driver.team,rank:driver.rank,league:state?.opened?.length?currentLevel(state):null,
    score:gridScore(vehicle,level,cap,grades,
      !borrowed&&settings.mode==='race'?resolveWorkshopKit(id):null)};
  if(settings.mode!=='race')return [player];
  const session=new RaceSession(circuit,vehicle,{...raceRules,seed:rules.seed,leagueDuel:rules.duel});
  player.slot=session.player.slot+1;
  const rivals=session.rivals.map(r=>{
    const v=r.drive.vehicle,pilot=rivalPilot(r.name);
    const rank=rivalLevel(v,raceRules.carCategory,level,cap,rules.final);
    return {name:r.name,id:v.id,paint:r.color,isPlayer:false,borrowed:false,slot:r.slot+1,
      team:pilot.team,rank:null,league:leagueById(pilot.leagueId),score:gridScore(v,rank,cap)};
  });
  const grid=[player,...rivals];
  return grid.length>2?grid.sort((a,b)=>a.slot-b.slot):grid;
}
