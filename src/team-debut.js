import {profileStorage} from './test-profile.js';
import {teamMark, teamViews, currentTeam, escapeTeamName} from './team-liveries.js';

const deferredKey='prl.driver.debut.deferred.v1';
let deferred=false;

// Rally drivers already saw the stake. Choosing a car is reversible and
// only the final grid can debit an entry. Team editing lives in Profile.
export function clubEntryStep(state,request='prepare'){
  if(request==='prizes')return 'pass';
  if(request==='setup'||state.welcome)return 'setup';
  return needsDebut(state)?'team':'pass';
}

export function needsDebut(state,team=currentTeam()){
  if(team.name||deferred||state.mastery?.club||state.opened?.length>1||state.run?.eventId==='duel-club')return false;
  if(state.ledger?.some(r=>r.eventId==='duel-club' && r.finished))return false;
  try{return profileStorage()?.getItem(deferredKey)!=='1';}catch{return true;}
}

// The invitation returns to the existing preview. Only that preview can start enrolment.
export function inviteTeam(openPilot,animations,onSkip){
  const d=openPilot(`<div class="debut-panel">
    <span class="pilot-kicker">Liga Club · Invitación</span>
    <h2 id="pilot-title">Crea tu escudería</h2>
    <prl-teams data-debut>
      <div class="team-proof">${teamMark()}<span>Mi escudería${teamViews()}</span></div>
      <div class="prl-studio"></div>
      <small role="status"></small>
      <button type="button" class="pilot-launch" data-save-team>Crear escudería</button>
    </prl-teams>
    <button type="button" class="pilot-alt" data-defer-team>Más tarde</button>
  </div>`,{kind:'team'});
  d.querySelector('[data-defer-team]').onclick=()=>{
    deferred=true;
    try{profileStorage().setItem(deferredKey,'1');}catch{ /* This session only. */ }
    onSkip();
  };
  d.addEventListener('team-created',event=>{
    const team=currentTeam();
    openPilot(`<div class="debut-panel debut-ready">
      <span class="pilot-kicker">Escudería fundada</span>
      <h2 id="pilot-title">${escapeTeamName(team.name)}</h2>
      <prl-showcase data-flag ${animations?'':'data-still'}>${teamMark(team,true)}</prl-showcase>
      <p>${event.detail.saved?'Tu bandera ya está en la parrilla.':'Diseño guardado solo para esta sesión.'}</p>
      <button type="button" class="pilot-launch" data-club-pass>Ver Liga Club</button>
    </div>`,{kind:'flag'});
  },{once:true});
  return d;
}
