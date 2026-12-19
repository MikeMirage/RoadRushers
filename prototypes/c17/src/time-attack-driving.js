import { bronzeGuide } from './bronze-guide.js';
import { formatTime } from './physics.js';
import { TIME_ATTACK_GATES } from './time-attack-splits.js';

// Select the complete comparison once per launch/reset, before a new PB can
// replace its source. An online ghost without splits must never borrow local ones.
export function raceReference({event,circuit,contextKey,record,personalGhost,rival}) {
  if (rival) return {kind:'rival',ghost:rival.ghost,splits:rival.splits ?? null,time:rival.time};
  if (record?.bestTime) return {kind:'personal',ghost:personalGhost,splits:record.splits,time:record.bestTime};
  const guide=bronzeGuide(event,circuit,contextKey);
  return guide ? {kind:'bronze',...guide,time:guide.ghost.duration} : null;
}

// Digital taps give a small, immediate correction, with full lock available
// by holding. Run before input recording, in simulation time. No steering assist.
export class TapSteering {
  reset() {this.side=0;this.held=0;}
  constructor(){this.reset();}
  step(input,dt,digital) {
    if(!digital || Math.abs(input.steer)!==1 || input.brake) {this.reset();return input;}
    if(this.side!==input.steer){this.side=input.steer;this.held=0;}
    this.held+=dt;
    const t=Math.min(1,this.held/.48);
    return {...input,steer:this.side*(.42+.58*t*t*(3-2*t))};
  }
}

export function cornerHint(circuit, progress, speed) {
  const look=Math.max(8,Math.min(19,speed*.89)), step=look/circuit.length;
  const from=circuit.at(progress), to=circuit.at(progress+step);
  const bend=Math.atan2(Math.sin(to.heading-from.heading),Math.cos(to.heading-from.heading));
  if(Math.abs(bend)<.19)return null;
  return {left:bend>0,tight:Math.abs(bend)/look>.053 && speed>13};
}

// After a head-on stop a corner sign can direct the player straight back into
// the barrier. Show the shortest steering correction back onto the course.
export function wallHint(drive,circuit) {
  if(!drive.edgeTouching || drive.speed>5 || drive.braking)return null;
  const target=circuit.at(drive.road.progress+10/circuit.length);
  const diff=Math.atan2(target.x-drive.x,target.z-drive.z)-drive.heading;
  const turn=Math.atan2(Math.sin(diff),Math.cos(diff));
  if(Math.abs(turn)<.25)return null;
  return turn>0?'left':'right';
}

function text(node,copy) { if(node.textContent!==copy)node.textContent=copy; }
export function mountTimeAttackHUD(panel) {
  panel.innerHTML='<div class="ta-bars" aria-hidden="true">'+TIME_ATTACK_GATES.map(()=>'<i></i>').join('')+
    '</div><div class="ta-split-line"><span></span><strong></strong></div>';
  const bars=[...panel.querySelectorAll('i')],caption=panel.querySelector('span'),value=panel.querySelector('strong');
  const guidance=document.createElement('div');
  guidance.id='ta-guidance';guidance.hidden=true;
  document.body.append(guidance);
  let lastGate=0,clearAt=-1;
  function reset() {
    lastGate=0;clearAt=-1;
    for(const bar of bars)delete bar.dataset.sector;
    guidance.hidden=true;
    panel.dataset.state='neutral';
  }
  function update({splits,reference,drive,circuit,laps,trackpad,playing}) {
    const split=splits.lastSplit;
    const delta=split?.delta, gate=splits.nextGate;
    if(!splits.valid){
      text(caption,'VUELTA NO VÁLIDA');text(value,'Reinicia');panel.dataset.state='invalid';
    } else {
      if(gate>lastGate){
        for(let i=lastGate;i<gate;i++) {
          const ref=splits.reference?.times;
          const change=ref ? (splits.times[i]-(splits.times[i-1]||0))-(ref[i]-(ref[i-1]||0)) : null;
          bars[i].dataset.sector=change==null?'done':change<=0?'gain':'loss';
        }
        lastGate=gate;
      }
      text(caption,gate===7?'ÚLTIMO SECTOR':`SECTOR ${Math.min(8,gate+1)} / 8`);
      const gap=delta==null?'':Math.abs(delta)<.005?'±0.00 s':`${delta<0?'−':'+'}${Math.abs(delta).toFixed(2)} s`;
      text(value,gap || (split?formatTime(split.time):''));
      const status=delta==null||Math.abs(delta)<.005?'neutral':delta<0?'ahead':'behind';
      if(panel.dataset.state!==status)panel.dataset.state=status;
    }
    guide({drive,circuit,laps,trackpad,playing,valid:splits.valid,first:reference?.kind==='bronze',gate});
  }
  function guide({drive,circuit,laps,trackpad,playing,valid=true,first=false,gate=-1}) {
    let label='',side='';
    if(playing){
      const recovery=wallHint(drive,circuit);
      // Keep the exit instruction steady through intermittent edge contact.
      // Only the HUD uses this timer. Steering and replay samples are untouched.
      if(drive.edgeTouching&&drive.speed<=5)clearAt=laps.time+.55;
      if(recovery){
        side=recovery;
        label=side==='left'?'Mantén izquierda':'Mantén derecha';
      } else if(drive.speed<7&&laps.time<clearAt&&!laps.wrongWay){
        label=trackpad?'Vuelve al centro':'Suelta para salir';
      } else if(laps.wrongWay || Math.cos(drive.heading-Math.atan2(drive.road.tx,drive.road.tz))<-.4) {
        label='Sentido contrario';side='warning';
      } else if(valid) {
        const bend=cornerHint(circuit,drive.road.progress,drive.speed);
        if(bend){
          side=bend.left?'left':'right';
          label=(bend.tight?'Frena · ':'')+(bend.left?'Izquierda':'Derecha');
        }else if(first&&laps.time<1.2)label=trackpad?'Centro para ir recto':'Acelera solo';
        else if(gate===7 && drive.road.progress>.965) label='Meta';
      }
    }
    guidance.hidden=!label;
    if(guidance.dataset.side!==side)guidance.dataset.side=side;
    text(guidance,label);
  }
  return {reset,update,guide,hide(){guidance.hidden=true;}};
}
