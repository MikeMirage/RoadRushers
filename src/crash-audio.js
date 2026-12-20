import {cuts} from './crash-cuts.js';

const unit=x=>Math.min(1,Math.max(0,Number.isFinite(x)?x:0));
const side=x=>Math.max(-.8,Math.min(.8,x||0));
const pitch=[1,.958,1.049,.982,1.025,.932];
const material={plate:'plate',plastic:'plastic',rubber:'rubber',lens:'plastic',panel:'panel'};

// One bank and one output bus. The hit, buckle, snap and each later floor
// contact have separate lifetimes. A body hit always takes priority over grit.
export class CrashPlayer {
  constructor(ctx,bus,playing=new Set()){
    this.ctx=ctx;this.bus=bus;this.playing=playing;
    this.layers=new Map();
    this.reset();
  }
  reset(){
    for(const node of this.playing)this.release(node);
    this.seq=0;this.lastBody=-Infinity;this.lastBreak=-Infinity;
    this.lastDrop=-Infinity;this.lastGlass=-Infinity;
  }
  release(node){
    const t=this.ctx.currentTime;
    this.layers.get(node)?.gain.gain.setTargetAtTime(0,t,.003);
    node.stop(t+.018);
    this.playing.delete(node);this.layers.delete(node);
  }
  play(buffer,event,mass=1350){
    if(!buffer)return;
    const {kind,part,bounce=0}=event;
    const force=unit(event.strength),pan=side(event.pan),ctx=this.ctx,t=ctx.currentTime;
    if(!force)return;
    // Audio time can pass a cut before the main thread receives onended
    // (also true when an entire replay is scheduled for offline rendering).
    for(const [node,voice] of this.layers)if(voice.end<=t){
      this.layers.delete(node);this.playing.delete(node);
    }
    const variant=this.seq++%pitch.length;
    const tone=pitch[variant],alt=variant%2;
    const weight=Math.min(1,Math.max(-.5,Math.log2((mass||1350)/1350)*.48));
    const layer=(name,gain,rate,hz,delay=0,pos=pan,priority=1)=>{
      if(gain<.006)return;
      if(this.layers.size>=10){
        let victim,lowest=priority;
        for(const [node,l] of this.layers)if(l.priority<=lowest){
          victim=node;lowest=l.priority;if(!lowest)break;
        }
        if(!victim)return;
        this.release(victim);
      }
      const source=ctx.createBufferSource(),amp=ctx.createGain(),filter=ctx.createBiquadFilter();
      const stereo=ctx.createStereoPanner?.();
      source.buffer=buffer;
      source.playbackRate.value=rate*tone;
      filter.frequency.value=hz;filter.Q.value=.51;
      amp.gain.value=gain;
      source.connect(filter);filter.connect(amp);amp.connect(stereo||this.bus);
      if(stereo){stereo.pan.value=side(pos);stereo.connect(this.bus);}
      this.playing.add(source);this.layers.set(source,{gain:amp,priority,end:t+delay+cuts[name][1]/(rate*tone)});
      source.onended=()=>{
        this.playing.delete(source);this.layers.delete(source);
        for(const n of [source,amp,filter,stereo])n?.disconnect();
      };
      source.start(t+delay,...cuts[name]);
    };
    if(kind==='detach'){
      if(t-this.lastBreak>.045){
        layer('clip',.072+.102*force,part==='panel'?.83:1.08,4450,.009);
        this.lastBreak=t;
      }
      if(part==='lens'&&t-this.lastGlass>.16){
        layer('lens',.13+.19*force,1.04,6550,.026);
        this.lastGlass=t;
      }
      return;
    }
    if(kind==='drop'){
      // A handful of assemblies can land together. Space the transients and
      // damp the second/third bounce by velocity, distance and ground type.
      if(bounce>2||force<.068)return;
      const soft=['sand','dirt','gravel','mud','snow'].includes(event.surface);
      const level=force*(soft?.69:1)*(.8**bounce);
      const gap=t-this.lastDrop<.022?.015:0;
      this.lastDrop=t;
      const clip=material[part]||'panel';
      layer(clip,level*(part==='panel'?.31:.26),1+bounce*.09,soft?2000:5350,gap,pan,0);
      if(!bounce&&part==='lens')layer('chips',level*.116,1.1,soft?2800:6500,gap+.02,pan,0);
      return;
    }
    if(kind==='landing'){
      layer('rubber',.12+force*.21,.94-.12*weight,760+force*490,0,0);
      if(force>.55)layer('clip',(force-.54)*.18,.72,1750,.045,0,0);
      return;
    }
    if(t-this.lastBody<.075)return;
    this.lastBody=t;
    const roll=kind==='roll',stone=kind==='stone',car=kind==='car';
    const hard=unit((force-.22)/.78),severity=Math.sqrt(force);
    const fundamental=(roll?.86:stone?.92:car?.98:1.07)-.13*weight-.115*force;
    layer(alt?'bodyB':'bodyA',.095+.52*severity,fundamental,670+2300*force,0,pan,3);
    if(force<.43||stone)layer('clip',.041+force*.076,stone?.87:1.09,2450+force*1200,.006,pan,1);
    if(hard>0){
      const folded=(roll?.78:car?.98:1.06)-weight*.1;
      layer(alt?'foldB':'foldA',(.045+.337*hard)*(roll?.88:1),folded,1700+3650*hard,.012,pan*.87,2);
      if(car||roll)layer('panel',hard*.205,.8,2300,.069,pan*.5,1);
      if(force>.55)layer('settle',hard*(roll?.12:.24),.97-weight*.14,1610,.148,pan*.39,0);
      if(stone||roll)layer('grind',hard*.155,.94,1950,.046,pan,0);
    }
    if(kind==='rail'&&force>.35)layer('plate',.105*force,.71,3450,.024,pan,1);
  }
}

export function partMaterial(name){
  if(name==='Matrícula')return 'plate';
  if(name==='Retrovisor'||name==='Faldilla')return 'plastic';
  if(name==='Repuesto')return 'rubber';
  if(/óptica|faro|lámpara|foco|lente|luz|proyector/i.test(name))return 'lens';
  return 'panel';
}

// Project the contact direction onto the car's right axis. A detached
// assembly stays at the roadside while its listener keeps driving.
export function debrisSound(part,position,speed,bounce,listener){
  const dx=position.x-listener.x,dz=position.z-listener.z;
  const distance=Math.hypot(dx,dz);
  const heading=listener.heading||0;
  return {kind:'drop',part,bounce,pan:side((dx*Math.cos(heading)-dz*Math.sin(heading))/Math.max(2,distance)),
    strength:unit(speed/5.5)/(1+(distance/13)**2)};
}
