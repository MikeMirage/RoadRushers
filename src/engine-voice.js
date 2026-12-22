// Real-time engine voice. Bake short loops at a reference crank speed once,
// then let the audio thread resample them from the simulation's tachometer.
const tau=2*Math.PI;
const clamp=x=>Math.max(0,Math.min(1,x));
const reference=3600;
const follow=(param,target,time,lag)=>param.setTargetAtTime(target,time,lag);
const pulses={
  I1:[1],F2:[1,.768],I4:[1,.72,.93,.76],F4:[1,.54,.73,.92],I5:[1,.66,.92,.71,.84],I6:[1,.81,.87,1,.84,.91],
  V4:[1,.48,.88,.58],V6:[1,.63,.95,.73,.87,.55],F6:[1,.8,.58,.96,.84,.68],
  V8:[1,.45,.68,.93,.49,1,.82,.52],V10:[1,.58,.94,.76,.81,1,.73,.81,.57,.95],
  V12:[1,.64,.8,.89,.71,.92,1,.69,.91,.85,.74,.88],
  W16:[1,.57,.85,.44,.95,.64,.75,.53,.99,.62,.89,.49,.91,.65,.8,.54],
  F12:[1,.72,.55,.94,.75,.68,1,.86,.57,.93,.76,.6],
  '2R':[1,.93,.99,.96]
};

export function engineSignature(spec,kit={}){
  const engine=spec.engine==='EV'?'EV':kit.engine===3?'V8':spec.engine;
  const [bank,induction]=engine.split(' ');
  const electric=bank==='EV',diesel=induction==='D',rotary=bank==='2R';
  const low=diesel||bank==='W16'||bank==='V8'||spec.limit<5500;
  const inductionLevel=induction==='QT'?.96:induction==='TT'?.89:induction==='T'?.67:diesel?.5:0;
  return {
    spec,bank,electric,diesel,rotary,low,blower:induction==='SC',
    boost:electric?0:Math.max(inductionLevel,[0,.64,.83,1][kit.turbo]??0),
    intake:kit.engine===2?1.32:kit.engine?1.18:1,
    pipe:[1,1.09,1.13,1.22][kit.exhaust]??1,
    brightness:(diesel?.54:low?.77:rotary?1.36:1)*([1,1.35,1.13,1.25][kit.exhaust]??1),
    bed:electric?0:low?1.58:rotary?.52:1.01
  };
}

function randomSource(){
  let seed=0x9433;
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
}

// Shape pressure pulses, not notes. Bake 24 complete crank cycles at 3600
// rpm. All delays wrap inside that period, including pressure ringing from
// the previous cycle. Pitch is controlled only by the live tachometer.
export function motorLoops(ctx,s){
  const cycles=24,n=Math.round(ctx.sampleRate*120*cycles/reference);
  const buffers=Array.from({length:2},()=>ctx.createBuffer(1,n,ctx.sampleRate));
  const [pipe,air]=buffers.map(b=>b.getChannelData(0)),noise=randomSource();
  const sr=ctx.sampleRate;
  if(s.electric){
    // Motor orders, gear mesh and low-level inverter sidebands. No firing.
    const tail=Float32Array.from({length:128},noise);
    let rush=0;
    for(const x of tail)rush+=.13*(x-rush);
    for(let i=0;i<n;i++){
      const t=tau*i/n,p=t*cycles;
      rush+=.13*((i>=n-tail.length?tail[i-n+tail.length]:noise())-rush);
      const ripple=.09*Math.sin(3*t)+.045*Math.sin(19*t);
      pipe[i]=.29*Math.sin(2*p+ripple)+.13*Math.sin(4*p)+.075*Math.sin(6*p)+.32*rush;
      air[i]=.11*Math.sin(8*p+2*ripple)+.038*Math.sin(16*p)+.017*Math.sin(18*p)+.24*rush;
    }
    balance(pipe,.264);balance(air,.099);
    return buffers;
  }
  // Exhaust arrival at the collector differs from spark timing. A bank of
  // the cross-plane eight has adjacent firings, the other has a long gap.
  const redline=s.spec?.limit??7000;
  const highEight=s.bank==='V8'&&s.spec?.engine==='V8 TT'&&redline>7000;
  const cross=s.bank==='V8'&&!highEight,flat=s.bank[0]==='F';
  const twelve=s.bank==='V12'||s.bank==='F12';
  const reach=Math.max(.83,Math.min(1.21,1+(6950-redline)/9500));
  const weights=cross?[1,.26,.33,1,.29,1,.91,.32]:
    highEight?[1,.56,.88,.47,1,.55,.9,.51]:pulses[s.bank];
  const order=weights.length,step=n/(cycles*order);
  const coarse=s.diesel||cross||s.low&&!highEight;
  const rough=coarse?.088:flat?.063:s.rotary?.033:order>=10?.052:.057;
  const width=(s.diesel?.00055:cross?.00069:s.rotary?.00046:flat?.00067:twelve?.00076:.00057)*sr*reach;
  const span=Math.ceil(width*9);
  let wander=0;
  for(let k=0;k<order*cycles;k++){
    const b=k%order;
    // Alternating banks feed different pipes. Emphasise the lower bank order
    // on a twelve to retain body below the top-end harmonics.
    const separation=s.bank==='W16'?.28:twelve?(flat?.35:.49):s.bank==='V6'?.27:0;
    const w=weights[b]*(b%2?1-separation:1);
    wander=.71*wander+rough*noise();
    const delay=(s.bank==='V10'?(b%2)*.165:0)+(flat?.22:twelve?.24:.13)*(1-w);
    const start=Math.round(step*(k+delay+wander+.025*noise()));
    const force=w*(1+noise()*(coarse?.33:.23)),scale=width*(1+.16*noise());
    // Fast opening, slower expansion, then a returning rarefaction.
    for(let j=0;j<span;j++){
      const i=(n+start+j)%n,u=j/scale;
      const front=u*Math.exp(1-u),back=u*u*Math.exp(1-.8*u);
      pipe[i]+=force*(front-.224*back);
      air[i]+=force*front*(1-.9*u);
    }
  }
  const delay=Math.round(sr*reach*(s.rotary?.0012:coarse?.0038:flat?.0027:twelve?.0029:.0021));
  const echo=Math.round(sr*reach*(s.diesel?.0061:cross?.0047:order>=10?.0042:.0034));
  const dry=pipe.slice(),inlet=air.slice();
  let slow=0,mid=0,fast=0;
  // Warm filters before sample zero. For a smooth seam, repeat the exact
  // end of the noise field, not just its nominal distribution.
  const head=Math.round(sr*.012),tail=Float32Array.from({length:head},noise);
  for(let i=-head;i<n;i++){
    const r=i<0?tail[head+i]:i>=n-head?tail[i-n+head]:noise();
    slow+=.037*(r-slow);mid+=.16*(r-mid);fast+=.39*(r-fast);
    if(i<0)continue;
    const hit=dry[i],wave=hit-.54*dry[(i+n-delay)%n]+.36*dry[(i+n-echo)%n];
    const shell=(.34+Math.abs(hit))*((s.diesel?.78:1.04)*slow+.245*mid);
    // The belt-driven blower rises immediately with shaft speed. It belongs
    // in the intake loop so it follows rpm without a turbo release on shifts.
    if(s.blower){
      const crank=tau*(cycles*2)*i/n
      const speed=redline>6700?8.5:9
      inlet[i]+=.094*Math.sin(crank*speed+.145*Math.sin(crank*2))+.025*Math.sin(crank*speed*2)
    }
    pipe[i]=Math.tanh((coarse?1.86:1.54)*wave+shell);
    air[i]=Math.tanh(.68*inlet[i]-.36*inlet[(i+n-delay)%n]+
      (.42+1.2*Math.abs(hit))*((s.rotary?1.15:.87)*mid+.49*fast));
  }
  balance(pipe,coarse?.34:.325);
  // A single cylinder has long quiet intervals. The limiter clips its
  // positive impulses asymmetrically. Centre the loop after saturation
  // and reserve the corresponding headroom without clipping again.
  if(order===1){
    const bias=pipe.reduce((sum,x)=>sum+x,0)/n;
    const trim=1/(1+Math.abs(bias));
    for(let i=0;i<n;i++)pipe[i]=(pipe[i]-bias)*trim;
  }
  balance(air,s.rotary?.34:.265);
  return buffers;
}

function balance(data,rms){
  let sum=0,power=0;
  for(let i=0;i<data.length;i++){sum+=data[i];power+=data[i]*data[i];}
  const mean=sum/data.length;
  const gain=rms/Math.sqrt(Math.max(.001,power/data.length-mean*mean));
  for(let i=0;i<data.length;i++){
    const v=(data[i]-mean)*gain;
    data[i]=Math.abs(v)>.82?Math.sign(v)*(.82+.18*Math.tanh((Math.abs(v)-.82)/.18)):v;
  }
}

// Split the contact of the dogs, the exhaust cough and the turbo release.
// The same buffer can be triggered once for a shift even at low frame rates.
export function shiftBuffer(ctx,s,up){
  const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.32),ctx.sampleRate);
  const samples=b.getChannelData(0),random=randomSource();
  let low=0;
  for(let i=0;i<samples.length;i++){
    const t=i/ctx.sampleRate,x=random();
    low=.78*low+.22*x;
    const clack=(low*1.3+Math.sin(tau*460*t)*.12)*Math.exp(-t*102);
    const thump=Math.sin(tau*(122-286*t)*t)*Math.exp(-t*30);
    const bark=(.25*x+low*1.8)*Math.exp(-Math.abs(t-.045)*49);
    const air=s.boost*(x-low)*Math.min(1,t*14)*Math.exp(-t*14);
    samples[i]=Math.tanh((clack+thump*.85+(up?.65:.32)*bark+(up?.38:.04)*air)*Math.min(1,t*1200));
  }
  return b;
}

// Broadband exhaust turbulence is tied to the firing envelope. Its
// inharmonic content and the pipe resonance carry on small phone speakers.
export function pressureLoop(ctx,s){
  const n=Math.round(ctx.sampleRate*1.6);
  const buffer=ctx.createBuffer(1,n,ctx.sampleRate),data=buffer.getChannelData(0),random=randomSource();
  const beats=(pulses[s.bank]?.length??2)*48;
  let low=0,slow=0;
  for(let i=0;i<n;i++){
    const u=i/n,x=random();
    low+=.15*(x-low);slow+=.019*(low-slow);
    const angle=tau*beats*u;
    const gate=.61+.32*Math.cos(angle)+.18*Math.sin(angle*.5);
    data[i]=((low-slow)*2.1+.23*x)*gate;
  }
  return buffer;
}

export class MotorVoice{
  constructor(ctx,bus,s){
    this.ctx=ctx;this.s=s;this.bus=bus;
    this.gate=ctx.createGain();this.gate.gain.value=0;
    const high=ctx.createBiquadFilter();
    high.type='highpass';high.frequency.value=44;high.Q.value=.54;
    this.gate.connect(high);high.connect(bus);
    const breath=ctx.createBufferSource(),resonance=ctx.createBiquadFilter(),air=ctx.createGain();
    breath.buffer=pressureLoop(ctx,s);breath.loop=true;
    resonance.type='bandpass';resonance.Q.value=.69;
    air.gain.value=0;
    breath.connect(resonance);resonance.connect(air);air.connect(this.gate);breath.start();
    this.flow={breath,resonance,air};
    this.layers=motorLoops(ctx,s).map((buffer,i)=>{
      const voice=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
      voice.buffer=buffer;voice.loop=true;
      filter.type=i?'bandpass':'lowpass';filter.Q.value=i?.86:.58;
      gain.gain.value=0;
      voice.connect(filter);filter.connect(gain);gain.connect(this.gate);
      voice.start();
      return {voice,gain,filter};
    });
    if(!s.electric){
      this.shifts=[shiftBuffer(ctx,s,false),shiftBuffer(ctx,s,true)];
      if(s.boost){
        const turbine=ctx.createOscillator(),level=ctx.createGain();
        level.gain.value=0;turbine.connect(level);level.connect(this.gate);turbine.start();
        this.turbo={turbine,level};
      }
    }
  }
  update(box,brake,reversing){
    const {ctx,s}=this,t=ctx.currentTime;
    const [exhaust,inlet]=this.layers;
    const rev=clamp(box.rpm/box.limit),load=brake?0:clamp(box.load);
    const cut=box.clutch,blip=!box.up&&cut>.02?cut:0;
    const torque=(.34+.66*load+.30*blip)*(1-(box.up?.72:.29)*cut);
    const rate=s.electric?Math.max(.04,rev*4.4):box.rpm/reference;
    follow(this.gate.gain,1,t,.018);
    for(const {voice} of this.layers)follow(voice.playbackRate,rate,t,cut>.05?.012:.027);
    const {breath,resonance,air}=this.flow;
    follow(breath.playbackRate,s.electric?1:rate,t,.039);
    follow(resonance.frequency,(s.low?195:320)+(s.rotary?880:510)*rev,t,.041);
    const pressure=s.electric?.15*rev:torque*(.33+.34*rev)*s.intake;
    follow(air.gain,pressure,t,.024);
    const level=s.electric?clamp(rev*9)*(.12+.12*load):(.205+.134*rev)*torque;
    follow(exhaust.gain.gain,level*s.pipe,t,.014);
    follow(exhaust.filter.frequency,s.electric?1100:(410+rev*930+load*1240)*s.brightness,t,.03);
    follow(inlet.gain.gain,(s.electric?level:torque*(.12+.26*rev))*s.intake,t,.021);
    follow(inlet.filter.frequency,s.electric?460+rev*1550:490+rev*880,t,.033);
    if(this.turbo){
      follow(this.turbo.turbine.frequency,820+rev*1230,t,.099);
      follow(this.turbo.level.gain,.012*s.boost*load*rev*rev,t,.048);
    }
    if(this.lastShift!=null&&box.shiftId>this.lastShift&&box.shiftAge<.22&&!reversing&&this.shifts){
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=this.shifts[Number(box.up)];
      gain.gain.value=(box.up?.25:.175)*(.54+.46*rev)*s.pipe;
      source.connect(gain);gain.connect(this.gate);source.start(t);
      source.onended=()=>{source.disconnect();gain.disconnect();};
    }
    this.lastShift=box.shiftId;
  }
  stop(){
    const t=this.ctx.currentTime;
    follow(this.gate.gain,0,t,.015);
    for(const layer of this.layers)layer.voice.stop(t+.09);
    this.flow.breath.stop(t+.09);
    this.turbo?.turbine.stop(t+.09);
    this.layers[0].voice.onended=()=>this.gate.disconnect();
  }
}
