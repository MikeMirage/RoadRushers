import {formatTime} from './physics.js';

export const GHOST_LAPS=10;
export const GHOST_GRID_SECONDS=11.4;
const ease=(a,b,t)=>{
  const k=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return k*k*(3-2*k);
};

// A standing start and a flying crossing have different speeds at the
// timing line. Freeze one real reference of each kind for this session.
// Frame layout: time, xyz, heading, pitch, roll, steer, speed, distance.
export const flyingLap=lap=>Math.abs(lap?.frames?.[0]?.[8]??0)>1;
export const playbackTime=(lap,t)=>lap?Math.min(lap.duration,Math.max(0,t)):0;
// The normal key stays the absolute PB, including for practice. Retain the
// other start type only when the two would otherwise displace one another.
const alternateKey=(context,flying)=>({key:context.key+(flying?':flying':':grid')});
export function saveChallengeLap(records,context,lap){
  const previous=records.get(context);
  const improved=records.recordLap(context,lap);
  if(previous&&flyingLap(previous)!==flyingLap(lap)){
    const alternate=improved?previous:lap;
    records.recordLap(alternateKey(context,flyingLap(alternate)),alternate);
  }
}

export class GhostChallenge {
  static load(pilot,records,context,guide){
    const best=records.get(context);
    const other=best&&records.get(alternateKey(context,!flyingLap(best)));
    return new GhostChallenge(pilot,best,guide,other);
  }
  constructor(pilot,personal,guide=null,other=null){
    this.personal=personal;
    const rolling=flyingLap(personal);
    const standing=rolling?other:personal;
    this.reference=standing||guide?.record||personal||null;
    this.flying=(rolling?personal:other)||guide?.flying||null;
    this.flyingGuide=!!this.flying&&this.flying===guide?.flying;
    this.guide=!!this.reference&&this.reference===guide?.record;
    this.pilot=pilot?.trim()||'Piloto';
    this.best=null;
    this.laps=0;
    this.finalLap={title:'ÚLTIMA VUELTA',pilot:'VUELTA '+GHOST_LAPS,time:'META'};
    this.result=null;
    this.opening=personal?{title:'RÉCORD PERSONAL',pilot:this.pilot,time:formatTime(personal.duration)}:this.card('REFERENCIA');
    this.target=this.card('REFERENCIA');
  }
  card(title){
    return this.reference?
      {title:this.guide?'VUELTA GUÍA':title,pilot:this.guide?'PRL':this.pilot,time:formatTime(this.reference.duration)}:
      {title:'PRIMERA VUELTA',pilot:this.pilot,time:'CREA TU MARCA'};
  }
  get done(){return this.laps>=GHOST_LAPS;}
  get number(){return Math.min(this.laps+1,GHOST_LAPS);}
  get status(){
    const target=this.reference?(this.guide?'GUÍA ':'◇ ')+formatTime(this.reference.duration):'CREA TU MARCA';
    return this.number+'/'+GHOST_LAPS+'  ·  '+target;
  }
  cross(time,record){
    if(this.done||!Number.isFinite(time)||time<=0)return;
    this.laps++;
    this.best=Math.min(this.best??Infinity,time);
    const ref=this.reference?.duration;
    this.delta=ref==null?null:time-ref;
    if(!this.flying&&flyingLap(record))this.flying=record;
    const next=this.flying||this.reference||record;
    if(!this.done&&next&&next!==this.reference){
      this.reference=next;
      this.guide=this.flyingGuide;
      this.target=this.card('REFERENCIA');
    }
    const caption=this.laps===GHOST_LAPS-1?'ÚLTIMA VUELTA':this.done?'FIN DE TANDA':'VUELTA '+this.number+' / '+GHOST_LAPS;
    this.last={title:caption,pilot:formatTime(time),time:this.delta==null?'MARCA':this.gap};
    if(this.done){
      const better=!this.personal||this.best<this.personal.duration;
      this.result={time:this.best,title:better?'NUEVO RÉCORD':'MEJOR DE LA TANDA',delta:ref==null?null:this.best-ref};
    }
  }
  get gap(){return this.delta==null?'':(this.delta<0?'−':'+')+Math.abs(this.delta).toFixed(2)+' s';}
  board(countdown,elapsed,progress){
    if(countdown>3)return countdown>this.duration-.72?null:this.opening;
    if(countdown>0||!(elapsed>=2.4))return null;
    if(this.laps>0&&progress<.09)return this.last;
    if(progress>.88)return this.number===GHOST_LAPS?this.finalLap:this.reference?this.target:null;
    return null;
  }
  get duration(){return this.reference?GHOST_GRID_SECONDS:5.7;}
}

// The offset belongs to the presentation only, never the recorded path.
export function gridMotion(remaining){
  const t=GHOST_GRID_SECONDS-remaining;
  const arrive=(a,b)=>1-ease(a,b,t);
  return {t,build:ease(2.55,5.25,t),ghostZ:-8.3*arrive(2.48,5.25),
    carZ:-14.8*arrive(5.36,7.53),speed:40.92*Math.max(0,(t-5.36)/2.17)*Math.max(0,(7.53-t)/2.17)};
}
