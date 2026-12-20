import {roadCuts} from './road-cuts.js';

const unit=v=>Math.min(1,Math.max(0,Number.isFinite(v)?v:0));
const range=(v,a,b)=>unit((v-a)/(b-a));
const motion=v=>range(v,.4,6)**.76;
const wheelFields=['wheelFL','wheelFR','wheelRL','wheelRR'];
// Gain, rate at walking speed, open tyre bandwidth and loose-ground slip gain.
const beds={
  asphalt:[.29,.62,1970,.08],wet:[.201,.69,6400,.28],
  gravel:[.345,.58,4910,.38],dirt:[.324,.55,2500,.23],
  sand:[.259,.56,3540,.42],snow:[.213,.61,3990,.29],
  mud:[.301,.49,2290,.36],ice:[.18,.62,3760,.61],wood:[.395,.57,2740,.23]
};

// Live cars expose the current contacts on rally. Film poses carry the four
// interpolated numbers and their own bridge flag, independent of the live car.
export function roadFrame(pose,stage,base,geometry,override=false,japan=pose.road?.forest?.japan){
  const r=pose.rally,wood=pose.road?.wood??pose.wood,sink=pose.sink??r?.sink;
  const recovering=pose.recovering||pose.respawned||r?.penaltyLeft>0;
  if(stage==='forest')stage=pose.forestSurface||(pose.road?.edgeDistance>0?'gravel':pose.road?.forest?.surface)||base;
  const surface=wood?'wood':!override&&(pose.road?.packed??pose.packed)<.5?'asphalt':!override&&stage?stage:base;
  return {surface,...(stage&&Number.isFinite(pose.forestTime??r?.forestTime)?{wetness:japan?(japan==='pass'?1:0):unit(((pose.forestTime??r.forestTime)-60)/42)}:{}),grounded:pose.grounded!==false&&!sink&&!recovering&&!pose.rollover&&!r?.roll,
    splash:sink&&!sink.falling&&!recovering?sink:null,heave:pose.heave,bodyRoll:pose.bodyRoll,bodyPitch:pose.bodyPitch,
    wheelFL:pose.wheelFL??r?.contacts?.[0],wheelFR:pose.wheelFR??r?.contacts?.[1],
    wheelRL:pose.wheelRL??r?.contacts?.[2],wheelRR:pose.wheelRR??r?.contacts?.[3],
    suspensionTravel:geometry?.travel,track:geometry?.track,wheelbase:geometry?.wheelbase,
    ...(geometry?.tricycle?{tricycle:true}:{}),
    kerbSide:Math.sign(pose.road?.offset||0)};
}

export function tyreBed(s){
  const velocity=Math.abs(s.speed||0),v=unit(velocity/31),slip=unit(s.slip);
  const wet=unit(s.wetness??(s.weather==='rain'?.8:0));
  const name=s.surface==='asphalt'&&wet>.08?'wet':Object.hasOwn(beds,s.surface)?s.surface:'asphalt';
  const [gain,pitch,hz,loose]=beds[name];
  const load=motion(velocity)*(.46+.54*Math.sqrt(v))*(1+loose*slip);
  return {name,level:s.grounded===false?0:gain*load,rate:pitch+.61*v+.085*slip,hz:hz*(.56+.44*v)};
}

// Measure wheel displacement relative to each sprung corner, as in
// vehicle-pose. The four wheels share one loudest-contact decision per tick.
export class Suspension {
  constructor(){
    this.prev=new Float64Array(4);
    this.reset();
  }
  reset(){
    this.time=-Infinity;this.last=-Infinity;this.lastLanding=-Infinity;
    this.kerb=false;this.landing=0;this.loaded=false;this.peak=0;
  }
  step(s,t){
    if(s.grounded===false||!Number.isFinite(s.speed)){this.reset();return null;}
    const dt=t-this.time;
    if(dt>=0&&dt<.002)return null;
    this.time=t;
    const valid=dt>0&&dt<=.095,travel=s.suspensionTravel||.075;
    const pitch=(s.bodyPitch||0)*(s.wheelbase||2.48)*.5;
    const lean=(s.bodyRoll||0)*(s.track||1.52)*.5;
    let strongest=0,side=0,axle=0;
    for(let i=0;i<4;i++){
      if(s.tricycle&&i===1)continue;
      const offset=s.tricycle&&i===0?0:i%2?1:-1;
      const corner=(s.heave||0)+(i<2?pitch:-pitch)+offset*lean;
      const compression=Math.max(-1,Math.min(1,((s[wheelFields[i]]||0)-corner)/travel));
      const speed=(compression-this.prev[i])/dt;
      this.prev[i]=compression;
      const strike=range(speed,3.3,15.5)*(.35+.65*range(compression,-.25,.75));
      if(strike>strongest){strongest=strike;side=offset;axle=i>>1;}
    }
    const kerb=s.kerb&&!this.kerb,landing=unit(s.landing);
    const touchdown=landing>this.landing+.15&&t-this.lastLanding>.25;
    this.landing=landing;this.kerb=!!s.kerb;
    const result=(name,force,pan,delay=0)=>{
      this.last=t;return {name,force,pan,delay};
    };
    if(touchdown){
      this.lastLanding=t;
      return result('compression',.38+.62*landing,0,.019);
    }
    if(!valid||Math.abs(s.speed)<1.8){this.loaded=false;this.peak=0;return null;}
    if(kerb&&t-this.last>.1)return result('axle',.38+.32*unit(s.speed/30),.58*(s.kerbSide||0));
    // Retrigger after a real relaxation. A sustained bank or a long crest
    // should not cause the same strut to knock continuously.
    if(strongest<.16)this.loaded=false;
    const onset=!this.loaded||strongest>this.peak+.22;
    this.peak=Math.max(strongest,this.peak*Math.exp(-dt*11));
    if(strongest>.60&&onset&&t-this.last>.25){
      this.loaded=true;
      return result(axle?'axle':'compression',strongest,side*.47);
    }
    return null;
  }
}

export class RoadPlayer {
  constructor(ctx,bus){
    this.ctx=ctx;this.bus=bus;this.suspension=new Suspension();
    this.voices=new Map();this.ones=new Set();this.variant=0;
  }
  fade(v){
    const t=this.ctx.currentTime;
    v.gain.gain.setTargetAtTime(0,t,.017);
    v.source.stop(t+.092);
  }
  reset(){
    for(const v of this.voices.values())this.fade(v);
    for(const v of this.ones)this.fade(v);
    this.voices.clear();this.ones.clear();
    this.suspension.reset();this.water=false;
  }
  voice(bank,name,loop,level,rate,hz,pan,delay=0){
    const c=this.ctx,t=c.currentTime;
    const source=c.createBufferSource(),gain=c.createGain(),filter=c.createBiquadFilter();
    const stereo=c.createStereoPanner?.();
    const [start,length]=roadCuts[name];
    source.buffer=bank;source.playbackRate.value=rate;
    filter.frequency.value=hz;filter.Q.value=.59;
    gain.gain.value=loop?0:level;
    source.connect(filter);filter.connect(gain);gain.connect(stereo||this.bus);
    if(stereo){stereo.pan.value=pan;stereo.connect(this.bus);}
    const voice={source,gain,filter,stereo,name,end:t+delay+length/rate};
    source.onended=()=>{
      this.ones.delete(voice);
      for(const node of [source,gain,filter,stereo])node?.disconnect();
    };
    if(loop){
      source.loop=true;source.loopStart=start;source.loopEnd=start+length;
      source.start(t,start);
    }else{
      source.start(t+delay,start,length);
      this.ones.add(voice);
    }
    return voice;
  }
  loop(bank,slot,name,level,rate,hz,pan){
    let v=this.voices.get(slot);
    if(v&&(v.name!==name||level<.001)){
      this.fade(v);this.voices.delete(slot);v=null;
    }
    if(level<.001)return;
    if(!v){
      v=this.voice(bank,name,true,level,rate,hz,pan);
      this.voices.set(slot,v);
    }
    const t=this.ctx.currentTime;
    v.gain.gain.setTargetAtTime(level,t,.033);
    v.source.playbackRate.setTargetAtTime(rate,t,.05);
    v.filter.frequency.setTargetAtTime(hz,t,.065);
    v.stereo?.pan.setTargetAtTime(pan,t,.048);
  }
  update(bank,s,enabled,mass=1350){
    if(!enabled||!bank){this.reset();return;}
    const t=this.ctx.currentTime;
    for(const v of this.ones)if(v.end<=t)this.ones.delete(v);
    const {name,level,rate,hz}=tyreBed(s);
    const kerb=level&&s.kerb,spd=unit(s.speed/32);
    this.loop(bank,'tyres',name,level*(kerb?.65:1),rate,hz,0);
    this.loop(bank,'kerb','kerb',kerb?.326*motion(s.speed):0,.39+1.13*spd,2050,.64*(s.kerbSide||0));
    if(s.splash&&!this.water&&s.splash.age<.22)
      this.voice(bank,'splash',false,.24+.19*unit(s.splash.speed/26),.89,6300,0);
    this.water=!!s.splash;
    const hit=this.suspension.step(s,t);
    if(!hit||this.ones.size>=5)return;
    const {name:part,force,pan,delay}=hit;
    const light=1.075-.17*unit((mass-860)/1450);
    const pitch=light*[.94,1.03,.98,1.07,.91][this.variant++%5];
    const damp=['mud','sand','snow'].includes(name)?.77:1;
    this.voice(bank,part,false,(.042+.205*force)*damp,pitch,930+force*1220,pan,delay);
    if(force>.49)this.voice(bank,force>.8?'spring':'rebound',false,
      (.026+.12*force)*damp,pitch*1.09,2480,pan,delay+.048+.027*force);
  }
}
