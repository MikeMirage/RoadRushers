import {engineSignature,MotorVoice} from './engine-voice.js';
import {ContactAudioEvents,bodyScrape} from './contact-audio.js';
import {CrashPlayer} from './crash-audio.js';
import {RaceRadio,finishCall} from './race-calls.js';
import {arcadeHit} from './arcade-fx.js';
import {playChips} from './chip-audio.js';
import {IslandPlayer} from './mallorca-audio.js';
import {RoadPlayer} from './road-audio.js';
import {WashPlayer} from './wash-audio.js';
import {ToolPlayer} from './tool-audio.js';
import {MUSIC_TRACKS,MusicDirector,musicPresence} from './music-library.js';
import {drivingMix,blendLoopEdges} from './driving-audio-mix.js';
/** Sample mixer: approved Magnific music/FX plus lightweight environmental and UI layers. */
const clamp=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
const approach=(p,v,t,s=.07)=>p.setTargetAtTime(v,t,s);
const ROOT='./audio/magnific-v2/';
// The player can live under /demo/ or /alpha/ while both share the build's audio.
const audioUrl=path=>(import.meta.env?.BASE_URL??'./')+path.slice(2);
// Cinema has an isolated bus, so game music and taps cannot enter a take.
let screening=false;
export function screenFilm(active){screening=active;}
export function filmSamples(){
  const base=audioUrl(ROOT);
  return [base+'v8-steady.mp3',base+'tire-scrub-r4.mp3',base+'road-foley.wav'];
}
export const UI_SAMPLES={navigate:'ui-navigate',confirm:'ui-confirm-r3',back:'ui-back-r3'};
const DRIVING_LOOPS=new Set(['v8-steady','tire-scrub-r4','gravel-roll','edge-scrape']);
const SIGNALS=new Set(['road-foley','accident-foley','wash-foley','tool-foley','contact-hit-a','contact-hit-b','edge-scrape','ui-confirm-r3','ui-back-r3','race-countdown-tick','race-start']);
export class EngineAudio {
  enabled=true;
  constructor(){this.options={soundEnabled:true,masterVolume:.8,musicVolume:.5,engineVolume:.8,effectsVolume:.8,ambientVolume:.6,uiVolume:.55,voiceVolume:.8};this.radio=new RaceRadio(this);this.buffers=new Map();this.loops=new Map();this.music=new Map();this.musicDirector=new MusicDirector();this.lastImpact=0;this.lastLanding=0;this.lastImpactAt=-Infinity;this.lastLandingAt=-Infinity;this.contactEvents=new ContactAudioEvents();this.activeImpacts=new Set();this.hitVariant=0;this.lastUI=-Infinity;this.hidden=false;}
  selectCar(spec,kit){
    this.radio.reset();
    this.roadPlayer?.reset();
    this.islandPlayer?.reset();
    this.crash?.reset();
    this.contactEvents=new ContactAudioEvents();
    this.lastLanding=0;this.lastLandingAt=-Infinity;
    this.motor?.stop();this.motor=null;
    this.signature=spec?engineSignature(spec,kit):null;
  }
  setOptions(options={}){
    Object.assign(this.options,options);this.enabled=this.options.soundEnabled!==false;this.applyLevels();
    if(!this.enabled||!this.options.masterVolume||!this.options.effectsVolume)this.stopWorkshop();
    if(!this.enabled||!this.options.masterVolume||!this.options.ambientVolume)this.islandPlayer?.reset();
    if(!this.enabled||!this.options.masterVolume||!this.options.voiceVolume)this.radio.stop();
  }
  setHidden(hidden){if(hidden){this.islandPlayer?.reset();this.radio.stop();this.stopWorkshop();this.crash?.reset();this.roadPlayer?.reset();}this.hidden=hidden;this.applyLevels();if(hidden)for(const track of this.music.values())track.element.pause();}
  applyLevels(){if(!this.context)return;const t=this.context.currentTime,o=this.options;approach(this.master.gain,this.enabled&&!this.hidden&&!screening?clamp(o.masterVolume):0,t);for(const [bus,key] of [[this.engineBus,'engineVolume'],[this.fxBus,'effectsVolume'],[this.ambientBus,'ambientVolume'],[this.uiBus,'uiVolume']])approach(bus.gain,clamp(o[key]),t);if(this.voiceBus)approach(this.voiceBus.gain,clamp(o.voiceVolume),t);}
  unlock(snapshot){
    if(snapshot)this.lastScene={...this.lastScene,...snapshot};
    if(!this.enabled||this.hidden||this.context?.state==='closed')return false;
    if(!this.context){
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
      const c=this.context=new AC();this.master=c.createGain();this.master.gain.value=0;
      const limiter=c.createDynamicsCompressor();limiter.threshold.value=-10;limiter.knee.value=8;limiter.ratio.value=5;limiter.attack.value=.004;limiter.release.value=.18;
      this.master.connect(limiter);limiter.connect(c.destination);
      for(const name of ['engineBus','fxBus','ambientBus','uiBus','musicBus','voiceBus']){this[name]=c.createGain();this[name].connect(this.master);}
      this.radio.load();
      this.makeAtmosphere();this.applyLevels();
      for(const name of [...Object.values(UI_SAMPLES),'race-countdown-tick','race-start','v8-steady','tire-scrub-r4','gravel-roll','road-foley','accident-foley','wash-foley','tool-foley','contact-hit-a','contact-hit-b','edge-scrape'])this.load(name);
    }
    // WebKit can remain interrupted until a recovery gesture requests resume.
    // The system may defer/reject recovery; never resume while hidden or muted.
    if(this.context.state==='suspended'||this.context.state==='interrupted')this.context.resume().catch(()=>{});
    for(const track of this.music.values())track.blocked=false;
    if(this.lastScene)this.updateMusic(this.lastScene);
    return true;
  }
  toggle(){this.setOptions({soundEnabled:!this.enabled});if(this.enabled)this.unlock();return this.enabled;}
  async load(name){try{const response=await fetch(`${audioUrl(ROOT)}${name}.${SIGNALS.has(name)?'wav':'mp3'}`);if(!response.ok)return;const buffer=await this.context.decodeAudioData(await response.arrayBuffer());this.buffers.set(name,DRIVING_LOOPS.has(name)?blendLoopEdges(buffer,this.context):buffer);}catch{/* Keep remaining layers available if one asset fails. */}}
  makeAtmosphere(){
    const c=this.context,b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);let last=0;
    for(let i=0;i<d.length;i++){last=last*.8+(Math.random()*2-1)*.2;d[i]=last;}
    const landing=c.createBuffer(1,Math.round(c.sampleRate*.20),c.sampleRate),samples=landing.getChannelData(0);let low=0;
    for(let i=0;i<samples.length;i++){const t=i/c.sampleRate;low=low*.92+(Math.random()*2-1)*.08;samples[i]=(Math.sin(t*2*Math.PI*65)*.65+low*.35)*Math.min(1,t/.006)*Math.exp(-t*28);}
    this.buffers.set('landing-thump',landing);
    this.islandPlayer=new IslandPlayer(c,this.ambientBus,b);
    const noise=c.createBufferSource();noise.buffer=b;noise.loop=true;noise.start();
    for(const [name,type,hz] of [['wind','lowpass',650],['road','bandpass',450],['rain','highpass',2000],['kerb','lowpass',170]]){const filter=c.createBiquadFilter();filter.type=type;filter.frequency.value=hz;filter.Q.value=.5;const gain=c.createGain();gain.gain.value=0;noise.connect(filter);filter.connect(gain);gain.connect(this.ambientBus);this[name]={filter,gain};}
  }
  loop(name,bus,volume,rate=1,cutoff=2200,pan=0){
    let voice=this.loops.get(name);const buffer=this.buffers.get(name);
    if(!voice&&buffer){
      const c=this.context,source=c.createBufferSource(),gain=c.createGain(),high=c.createBiquadFilter(),low=c.createBiquadFilter();
      source.buffer=buffer;source.loop=true;gain.gain.value=0;high.type='highpass';high.frequency.value=name==='v8-steady'?45:100;high.Q.value=.5;low.type='lowpass';low.frequency.value=cutoff;low.Q.value=.5;
      source.connect(high);
      if(name==='tire-scrub-r4'){const harsh=c.createBiquadFilter();harsh.type='peaking';harsh.frequency.value=2700;harsh.Q.value=.8;harsh.gain.value=-10;high.connect(harsh);harsh.connect(low);}else high.connect(low);
      low.connect(gain);const panner=name==='edge-scrape'&&c.createStereoPanner?c.createStereoPanner():null;gain.connect(panner||bus);if(panner)panner.connect(bus);source.start();voice={source,gain,low,panner};this.loops.set(name,voice);
    }
    if(voice){const t=this.context.currentTime;approach(voice.gain.gain,volume,t,volume<voice.gain.gain.value ? .11 : .07);approach(voice.source.playbackRate,rate,t,name==='v8-steady'?.031:.18);approach(voice.low.frequency,cutoff,t,.12);if(voice.panner)approach(voice.panner.pan,pan,t,.07);}
  }
  oneShot(name,volume=1,bus=this.fxBus){const buffer=this.buffers.get(name);if(!buffer)return;const source=this.context.createBufferSource(),gain=this.context.createGain();source.buffer=buffer;gain.gain.value=volume;source.connect(gain);gain.connect(bus);source.start();source.onended=()=>{source.disconnect();gain.disconnect();};}
  stopWorkshop(){
    this.washPlayer?.reset();
    this.toolPlayer?.reset();
  }
  toolStep(service,t,side,speed){
    const bank=this.buffers.get('tool-foley');
    if(!service||!bank||this.context?.state!=='running'||!this.enabled||this.hidden||screening||
       !this.options.masterVolume||!this.options.effectsVolume){
      this.toolPlayer?.reset();
      return;
    }
    this.toolPlayer??=new ToolPlayer(this.context,this.fxBus);
    this.toolPlayer.step(bank,service,t,side,speed);
  }
  washStep(t,side){
    const bank=this.buffers.get('wash-foley');
    if(t==null||!bank||this.context?.state!=='running'||!this.enabled||this.hidden||screening||
       !this.options.masterVolume||!this.options.effectsVolume){
      this.washPlayer?.reset();
      return;
    }
    this.washPlayer??=new WashPlayer(this.context,this.fxBus);
    this.washPlayer.step(bank,t,side);
  }
  accident(event){
    if(!this.context||!this.enabled||this.hidden||screening||!this.options.effectsVolume||!this.options.masterVolume)return false;
    const sprite=this.buffers.get('accident-foley');
    if(!sprite)return false;
    this.crash??=new CrashPlayer(this.context,this.fxBus,this.activeImpacts);
    this.crash.play(sprite,event,this.signature?.spec?.mass);
    return true;
  }
  damageSound(event){
    if(!this.lastScene?.running)return;
    if(event.kind==='stone'&&this.context&&this.context.currentTime-this.contactEvents.lastAt<.1)return;
    this.accident({...event,surface:this.lastScene.impactSurface||this.lastScene.surface});
  }
  contactHit(strength,pan=0,kind='rail'){
    if(!this.context||!this.enabled||this.hidden||screening||!this.options.effectsVolume||!this.options.masterVolume)return;
    if(this.accident({kind,strength,pan}))return;
    // Short local chassis hits are the fallback during decode or on a missing bank.
    const name=this.hitVariant++%2?'contact-hit-b':'contact-hit-a',buffer=this.buffers.get(name);if(!buffer)return;
    const c=this.context,source=c.createBufferSource(),low=c.createBiquadFilter(),gain=c.createGain(),panner=c.createStereoPanner?.();
    source.buffer=buffer;low.type='lowpass';low.frequency.value=1500+strength*1800;low.Q.value=.5;gain.gain.value=.09+strength*.29;
    source.connect(low);low.connect(gain);gain.connect(panner||this.fxBus);if(panner){panner.pan.value=pan;panner.connect(this.fxBus);}
    if(this.activeImpacts.size>=3)this.activeImpacts.values().next().value.stop();
    this.activeImpacts.add(source);source.onended=()=>{this.activeImpacts.delete(source);for(const node of [source,low,gain,panner])node?.disconnect();};source.start();
  }
  get currentMusic(){return this.musicDirector.current;}
  setMusicScope(options={}){
    this.musicDirector.setScope(options);
    if(this.context&&this.lastScene)this.updateMusic(this.lastScene);
    return this.currentMusic;
  }
  nextMusic(options={}){
    if(!this.lastScene)return null;
    this.musicFor(this.lastScene);this.musicDirector.skip(options);
    if(this.context)this.updateMusic(this.lastScene);
    return this.currentMusic;
  }
  musicFor(s){return this.musicDirector.select(s.scene);}
  updateMusic(s){
    let target=this.musicFor(s);const c=this.context;
    const current=this.music.get(target);
    if(current&&!current.retired&&this.enabled&&!this.hidden&&this.options.musicVolume>0&&this.options.masterVolume>0&&this.musicDirector.plan?.tracks.length>1&&((Number.isFinite(current.element.duration)&&current.element.duration-current.element.currentTime<1.8)||current.element.ended))target=this.musicDirector.advance();
    if(target&&!this.music.has(target)){
      const element=new Audio(audioUrl(MUSIC_TRACKS[target].file));element.preload='auto';element.hidden=true;element.dataset.gameMusic=target;document.body.append(element);
      const source=c.createMediaElementSource(element),gain=c.createGain();gain.gain.value=0;source.connect(gain);gain.connect(this.musicBus);
      this.music.set(target,{element,gain,blocked:false,pending:false,retired:false});
    }
    const duck=1-clamp(Math.max((s.slip||0)*.22,(s.impact||0)*.35));
    approach(this.musicBus.gain,clamp(this.options.musicVolume)*musicPresence(s.scene)*duck*(this.packFocus ? .22 : this.radio.voice ? .62 : 1),c.currentTime,.15);
    for(const [name,track] of this.music){const audible=name===target&&this.enabled&&!this.hidden&&this.options.musicVolume>0&&this.options.masterVolume>0;
      track.element.loop=this.musicDirector.plan?.tracks.length===1;
      approach(track.gain.gain,audible?1:0,c.currentTime,.45);
      if(audible&&track.retired){track.element.currentTime=0;track.retired=false;}
      if(audible&&track.element.paused&&!track.blocked&&!track.pending){track.pending=true;track.element.play().catch(()=>{track.blocked=true;}).finally(()=>{track.pending=false;});}
      if(!audible&&track.gain.gain.value<.002){if(!track.element.paused)track.element.pause();if(name!==target)track.retired=true;}
    }
  }
  ui(kind='confirm'){
    if(screening)return;
    if(kind==='confetti'){
      if(this.enabled&&!this.hidden&&this.options.masterVolume&&this.options.effectsVolume)arcadeHit(this,kind,.49);
      return;
    }
    if(!this.context||!this.enabled||this.hidden||!this.options.uiVolume||!this.options.masterVolume)return;
    const c=this.context,t=c.currentTime;if(t-this.lastUI<.065&&(kind==='navigate'||kind===this.lastUIKind))return;
    if(kind==='chip'||kind==='chip-stack'||kind==='gem-chip'){
      this.chipVariant=((this.chipVariant??0)+1)%5;
      playChips(c,this.uiBus,kind,this.chipVariant);
      return;
    }
    if(['open','switch','select'].includes(kind)){
      this.lastUI=t;this.lastUIKind=kind;
      arcadeHit(this,kind,.64,this.uiBus);
      return;
    }
    // Short stingers use the existing UI bus, including its mute and volume settings.
    const notesByCue={podium:[392,494,587,784,988],settled:[784,1175],ignition:[196,294,392,587,784]};
    const cue=notesByCue[kind];
    if(cue){
      const fast=kind==='settled';
      cue.forEach((hz,i)=>{
        const o=c.createOscillator(),g=c.createGain(),at=t+i*(fast ? .054 : .082);
        o.type=fast?'sine':'triangle';
        o.frequency.setValueAtTime(hz*.967,at);o.frequency.linearRampToValueAtTime(hz,at+.025);
        g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(fast ? .072 : .11,at+.009);
        g.gain.exponentialRampToValueAtTime(.0001,at+(fast ? .21 : .52));
        o.connect(g);g.connect(this.uiBus);o.onended=()=>{o.disconnect();g.disconnect();};o.start(at);o.stop(at+.53);
      });
      if(kind==='ignition'&&this.buffers.has('v8-steady')){
        const motor=c.createBufferSource(),gain=c.createGain();motor.buffer=this.buffers.get('v8-steady');
        motor.playbackRate.setValueAtTime(.72,t);motor.playbackRate.linearRampToValueAtTime(1.36,t+.48);
        gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.21,t+.14);gain.gain.linearRampToValueAtTime(0,t+.74);
        motor.connect(gain);gain.connect(this.uiBus);motor.onended=()=>{motor.disconnect();gain.disconnect();};
        motor.start(t);motor.stop(t+.75);
      }
      return;
    }
    // Interface samples use their own bus, independent of driving effects.
    if(UI_SAMPLES[kind]){
      const name=UI_SAMPLES[kind];
      if(kind==='back'||!this.buffers.has(name))arcadeHit(this,kind,.49,this.uiBus);
      if(!this.buffers.has(name))return;
      this.lastUI=t;this.lastUIKind=kind;this.oneShot(name,kind==='navigate' ? .35 : .3,this.uiBus);return;
    }
    this.lastUI=t;this.lastUIKind=kind;
    // Notifications retain a provisional cue until sample integration.
    const notes={notify:[880,1100]}[kind]||[660];
    notes.forEach((frequency,i)=>{const o=c.createOscillator(),g=c.createGain(),start=t+i*.055;o.type='sine';o.frequency.value=frequency;g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(kind==='navigate' ? .035 : .055,start+.004);g.gain.exponentialRampToValueAtTime(.0001,start+.065);o.connect(g);g.connect(this.uiBus);o.start(start);o.stop(start+.075);o.onended=()=>{o.disconnect();g.disconnect();};});
  }
  flare(beat){
    if(!this.context||!this.enabled||this.hidden||!this.options.effectsVolume||!this.options.masterVolume)return;
    // One short pitch drop under the hiss of the rising fountain.
    // Cache the two alternating voices only when a rally actually starts.
    const key='flare-'+(beat%2);
    if(!this.buffers.has(key)){
      const c=this.context,b=c.createBuffer(1,Math.round(c.sampleRate*.46),c.sampleRate);
      const samples=b.getChannelData(0),base=beat%2?79:68;
      let low=0;
      for(let i=0;i<samples.length;i++){
        const t=i/c.sampleRate,n=Math.random()*2-1;
        low+=(n-low)*.27;
        const crack=low*1.51*Math.exp(-t*27);
        const thud=Math.sin(2*Math.PI*(base*t+2.45*(1-Math.exp(-t*42))))*Math.exp(-t*14);
        const hiss=(n-low)*.13*Math.exp(-t*9);
        samples[i]=Math.min(1,t*480)*(.64*thud+crack+hiss);
      }
      this.buffers.set(key,b);
    }
    this.oneShot(key,.52);
  }
  sector(delta){
    if(!this.context||!this.enabled||this.hidden||!this.options.effectsVolume||!this.options.masterVolume)return;
    const c=this.context,now=c.currentTime;
    // Short gate ping, with a rising second note for a sector gain.
    const notes=delta!=null&&delta<-.005?[739.99,987.77]:[622.25];
    notes.forEach((frequency,i)=>{
      const tone=c.createOscillator(),envelope=c.createGain(),t=now+i*.052;
      tone.frequency.value=frequency;
      envelope.gain.setValueAtTime(0,t);envelope.gain.linearRampToValueAtTime(.048,t+.006);
      envelope.gain.exponentialRampToValueAtTime(.0001,t+.14);
      tone.connect(envelope);envelope.connect(this.fxBus);
      tone.onended=()=>{tone.disconnect();envelope.disconnect();};tone.start(t);tone.stop(t+.15);
    });
  }
  ghostPulse(step){
    if(!this.context||!this.enabled||this.hidden||screening||!this.options.masterVolume||!this.options.effectsVolume)return;
    const c=this.context,t=c.currentTime;
    // Tiny ascending pairs as the shell locks, routed through the normal FX bus.
    const note=[196,293.66,392,493.88,587.33,783.99,987.77,1174.66][step];
    if(!note)return;
    for(const ratio of [1,2.01]){
      const osc=c.createOscillator(),gain=c.createGain(),start=t+(ratio>1?.041:0);
      osc.frequency.setValueAtTime(note*ratio*.83,start);
      osc.frequency.exponentialRampToValueAtTime(note*ratio,start+.044);
      gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(.052/ratio,start+.012);
      gain.gain.exponentialRampToValueAtTime(.0001,start+.28);
      osc.connect(gain);gain.connect(this.fxBus);
      osc.onended=()=>{osc.disconnect();gain.disconnect();};
      osc.start(start);osc.stop(start+.31);
    }
  }
  countdown(step){
    if(!this.context||!this.enabled||this.hidden||screening||!this.options.masterVolume||![0,1,2,3].includes(step))return;
    if(step===3)this.radio.reset();
    this.radio.say(['go','one','two','three'][step],step===0 ? .12 : .055);
    if(!this.options.effectsVolume)return;
    const sample=step===0?'race-start':'race-countdown-tick';
    this.oneShot(sample,step===0 ? .3 : .46);
    if(step===0)arcadeHit(this,'horn',.32);
    else if(!this.buffers.has(sample))arcadeHit(this,'lights',.6);
  }
  finishRace(race){
    if(!this.context||!this.enabled||this.hidden||screening||!this.options.masterVolume)return;
    const call=finishCall({position:race?.position,elapsed:race?.player.finishTime,
      winner:race?.finishers[0]?.finishTime,field:race?.count,qualifying:race?.qualifying});
    this.radio.say(call,.32);
    if(this.options.effectsVolume)arcadeHit(this,['first','win'].includes(call)?'victory':'finish',.55);
  }
  update(value,running){
    const s=typeof value==='object'?value:{speed:value,running};
    if(this.lastScene?.running&&!s.running)this.crash?.reset();
    this.lastScene=s;
    if(!this.context)return;this.applyLevels();this.updateMusic(s);
    const active=this.enabled&&!this.hidden&&s.running,t=this.context.currentTime,m=drivingMix(s,active);
    if(m.tire<.04)this.sliding=false;
    if(m.tire>.1&&!this.sliding&&!screening&&this.options.effectsVolume&&this.options.masterVolume){
      this.sliding=true;
      if(t>=(this.nextSlide||0)){arcadeHit(this,'slide',.34);this.nextSlide=t+.85;}
    }
    const signature=s.transmission&&this.signature;
    if(active&&signature){
      this.motor??=new MotorVoice(this.context,this.engineBus,signature);
      this.motor.update(s.transmission,s.braking,s.reversing);
    }else if(this.motor){
      this.motor.stop();this.motor=null;
    }
    // The approved loop is now a quiet mechanical layer under the firing
    // orders. The EV uses its own inverter and never plays a combustion bed.
    this.loop('v8-steady',this.engineBus,m.engine*(signature?signature.bed:1),m.engineRate,m.engineHz);
    this.loop('tire-scrub-r4',this.fxBus,m.tire,m.tireRate,m.tireHz);
    const bank=this.buffers.get('road-foley');
    if(bank){
      this.roadPlayer??=new RoadPlayer(this.context,this.fxBus);
      this.roadPlayer.update(bank,s,active&&!screening&&this.options.effectsVolume>0&&this.options.masterVolume>0,this.signature?.spec?.mass);
    }
    this.loop('gravel-roll',this.fxBus,bank?0:m.loose,m.looseRate,m.looseHz);
    const flank=bodyScrape(s),grind=Math.max(flank,clamp(s.edgeScrape));
    this.loop('edge-scrape',this.fxBus,active?grind*(flank?.225:.17):0,
      (flank?.63:.78)+clamp((s.speed||0)/35)*.37,1280+grind*1060,flank?0:s.edgePan||0);
    const island=active&&!screening?s.island:null;
    this.islandPlayer?.update(this.options.ambientVolume&&this.options.masterVolume?island:null);
    const gust=island?.wind??0;
    const cobbles=island&&s.grounded!==false ? .045*island.cobbles*clamp(s.speed/13) : 0;
    approach(this.wind.gain.gain,m.wind+.085*gust,t,.2);
    approach(this.wind.filter.frequency,650+720*gust,t,.21);
    approach(this.road.gain.gain,bank?0:m.road,t,.12);
    approach(this.road.filter.frequency,m.roadHz,t,.2);
    approach(this.rain.gain.gain,island ? .044*island.rain : m.rain,t,.2);
    approach(this.kerb.gain.gain,cobbles||(bank?0:m.kerb),t,.04);
    const hit=s.impact||0,landing=s.landing||0;
    const contact=this.contactEvents.update(s,active,t);if(contact)this.contactHit(contact.strength,contact.pan,contact.kind);
    if(active&&landing>this.lastLanding+.15&&t-this.lastLandingAt>.22&&t-this.contactEvents.lastAt>.1){
      if(!bank)this.oneShot('landing-thump',.12+clamp(landing)*.15);
      this.accident({kind:'landing',strength:landing});
      this.lastLandingAt=t;
    }
    this.lastImpact=hit;this.lastLanding=landing;
  }
}
