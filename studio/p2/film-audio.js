import {MUSIC_TRACKS} from '../../src/music-library.js'
import {stopAt,leaveAt} from './film-journey.js'
import {drivingAt,transmissionAt,length,lineOffset,gantries,isLampPost,isBoard} from './film-lap.js'
import {filmSamples,screenFilm} from '../../src/audio.js'
import {studioPowertrains as powertrains} from '../../src/powertrain.js'
import {engineSignature,motorLoops,pressureLoop,shiftBuffer} from '../../src/engine-voice.js'
import {allowsPart} from './power.js'
import {drivingMix,blendLoopEdges} from '../../src/driving-audio-mix.js'
import {roadCuts} from '../../src/road-cuts.js'
import {loadPreferences} from '../../src/preferences.js'

const clamp=v=>Math.min(1,Math.max(0,v))
const sat=(x,a,b)=>clamp((x-a)/(b-a))
// Use the chassis ID (including the starter pickup), never a save-slot ID.
// Pitch reports relative redline for the old preview API, not a resampling factor.
export function voicing(id,kit={}){
  const powertrain=powertrains[id]??powertrains.apex
  const hardware=allowsPart(id,'engine')?kit:{...kit,engine:0,turbo:0}
  const signature=engineSignature(powertrain,hardware)
  const {turbo=0,exhaust=0,tires=0,brakes=0}=hardware
  return {powertrain,signature,cylinders:Number(signature.bank.slice(1))||0,
    pitch:powertrain.limit/7460,spread:[.04,.1,.3,.44][exhaust]??.04,
    // Kit settings and factory induction are independent.
    boost:[0,.68,.88,1][turbo]??0,turboHz:[1230,1210,1730,1460][turbo]??1230,
    tread:[1,.88,.74,1.42][tires]??1,brake:[.4,.64,.85,1][brakes]??.4}
}

// Use the same stations as the meshes. At each pass the pressure rises
// before the car draws level and the filtered wake drops in pitch behind it.
const markers=gantries.map(d=>[d,0,1.36,5.7])
for(let i=-4;i<=4;i++)markers.push([7*i+2,0,.27,1.34])
for(let j=0;j<length;j++){
  const d=j-128
  if(Math.abs(d)<38)continue
  if(isBoard(j))markers.push([d+.5,0,.86,3.8])
  if(isLampPost(j))markers.push([d+.5,0,.59,1.68])
}
export function trackSound(distance,speed){
  const offset=lineOffset(distance),d=distance-length*Math.round(distance/length)
  const crowd=1-sat(Math.abs(d)-26,0,17)
  let left=0,right=0,approach=0,peak=0
  for(const [station,,weight,width] of markers){
    const diff=station-distance
    const x=diff-length*Math.round(diff/length)
    if(Math.abs(x)>width*3.8)continue
    const u=x/width,amount=weight*speed*Math.exp(-u*u*(x>0?1.37:.53))
    // Armco is at -4.54 and +6.74 metres from the centre line.
    left+=amount*clamp(3.8/(4.54+offset))
    right+=amount*clamp(3.8/(6.74-offset))
    if(amount>peak){approach=Math.tanh(u*1.72);peak=amount}
  }
  return {left,right,crowd,approach,texture:.86+.14*Math.sin(distance*3.19)}
}

// Create control curves at 120 Hz independently of render frame rate.
// The near wheel, the pipes and the aerial each have their own perspective.
export function cues(period,shotAt,spec){
  const n=Math.round(period*120),frames=[]
  const rear=[0,0,0,.53,1,.2,.04,.1,.5,.1,.9,.25,1,.4,.1,.45,.9]
  let charge=0,release=0,near=0,tail=0,far=0
  for(let i=0;i<=n;i++){
    const t=i*period/n,{shot,chill}=shotAt(t)
    const box=transmissionAt(t,period,spec,chill)
    const {rpm,limit,load,clutch,popAge,popLevel,shiftAge,gear,up,electric}=box
    const {v,brake,lateral,distance}=drivingAt(t,period,chill)
    const speed=v/29,rev=clamp(rpm/limit)
    const {engine,engineRate,engineHz}=drivingMix({speed:v,transmission:box})
    const target=electric?0:rev*load
    if(i===0)charge=target
    release=Math.max(release*.954,(charge-target)*charge)
    charge+=(target-charge)*(charge<target?.032:.078)
    near+=((shot===2?1:0)-near)*.096
    tail+=((rear[shot]??0)-tail)*.096
    far+=((shot===5||shot===7?1:0)-far)*.085
    const blip=up?0:clutch
    const torque=(.34+.66*load+.30*blip)*(1-(up?.72:.29)*clutch)
    frames.push({rev,rpm,load,speed,brake,charge,release,near,tail,far,gear,
      engine,engineHz,engineRate,blip,up:up?1:0,
      ...(chill?{left:0,right:0,crowd:0,approach:0,texture:.9}:trackSound(distance,speed)),reverse:shot===0||shot===1||shot===6?-1:1,
      torque:torque*(1-.39*far),
      scrub:sat(Math.abs(lateral),.44,1.12)*(.39+.65*near),
      bang:electric?0:popLevel*(Math.exp(-popAge*22)+.39*Math.exp(-Math.abs(popAge-.098)*58)),
      kick:!box.shiftId||electric||shiftAge>.29?0:Math.exp(-shiftAge*23),shiftAge})
  }
  return frames
}

export async function soundtrack(period,shotAt,kit,engineVolume=.8,effectsVolume=.8){
  const Offline=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext
  const rate=44100,ctx=new Offline(2,Math.round(period*rate),rate)
  const samples=filmSamples()
  const [voice,tyre,road]=await Promise.all(samples.map(async (url,index)=>{
    if(kit.signature.electric&&index===0)return null
    try{
      const response=await fetch(url)
      const decoded=await ctx.decodeAudioData(await response.arrayBuffer())
      if(index===2)return decoded
      return blendLoopEdges(decoded,ctx,index===0?.035:.095)
    }catch{return null} // Synthesised engine and tyre beds also work offline.
  }))
  const timeline=cues(period,shotAt,kit.powertrain)
  const curve=(param,value)=>{
    if(typeof value==='number')param.value=value
    else param.setValueCurveAtTime(Float32Array.from(timeline,value),0,period)
  }
  const bus=ctx.createGain()
  const compressor=ctx.createDynamicsCompressor()
  compressor.threshold.value=-11
  compressor.ratio.value=3.6;compressor.attack.value=.005;compressor.release.value=.175
  compressor.knee.value=9
  bus.connect(compressor);compressor.connect(ctx.destination)
  // Early trackside reflections. Keep the direct engine in the centre.
  for(const side of [-1,1]){
    const wall=ctx.createDelay(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
    wall.delayTime.value=side<0?.049:.079;filter.frequency.value=1650
    gain.gain.value=.149;pan.pan.value=side*.87
    bus.connect(wall);wall.connect(filter);filter.connect(gain);gain.connect(pan);pan.connect(compressor)
  }
  const motor=ctx.createGain()
  const engineLevel=clamp(engineVolume)/.8
  if(shotAt(0).chill)curve(motor.gain,(f,i)=>{
    const t=period*i/(timeline.length-1)
    const park=sat(t,22,23)*(1-sat(t,37,38))
    const waiting=sat(t,stopAt-2,stopAt)*(1-sat(t,leaveAt,leaveAt+2))
    return engineLevel*(.39-.32*park-.28*waiting)*(1-.7*f.far)*(1-.84*sat(t,period-4,period))
  })
  else motor.gain.value=engineLevel
  const sub=ctx.createBiquadFilter()
  sub.type='highpass';sub.frequency.value=44;sub.Q.value=.54
  motor.connect(sub);sub.connect(bus)
  function layer(source,gain,hz,type='lowpass',position=0,q=.6,out=bus){
    const filter=ctx.createBiquadFilter(),level=ctx.createGain(),pan=ctx.createStereoPanner()
    filter.type=type;filter.Q.value=q
    curve(filter.frequency,hz);curve(level.gain,gain);curve(pan.pan,position)
    source.connect(filter);filter.connect(level);level.connect(pan);pan.connect(out)
    source.start(0)
  }
  function loop(buffer,pitch){
    const a=ctx.createBufferSource()
    a.buffer=buffer;a.loop=true;curve(a.playbackRate,pitch)
    return a
  }
  function tone(freq){
    const osc=ctx.createOscillator()
    curve(osc.frequency,freq)
    return osc
  }
  let seed=13271
  const noise=ctx.createBuffer(1,rate*3,rate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    data[i]=seed/2147483648-1
  }
  const hiss=(rate,gain,hz,pan=0,q=.66)=>layer(loop(noise,rate),gain,hz,'bandpass',pan,q)
  const {signature:s,spread,turboHz,tread,brake}=kit
  // Same loops and crank calibration as MotorVoice. Camera distance and the
  // tail/bonnet shots change the balance, never the pitch or the gear timing.
  const [exhaust,inlet]=motorLoops(ctx,s)
  const rateAt=f=>s.electric?Math.max(.04,f.rev*4.4):f.rpm/3600
  const level=f=>s.electric?clamp(f.rev*9)*(.12+.12*f.load)*(1-.39*f.far):(.205+.134*f.rev)*f.torque
  const car=(src,gain,hz,type='lowpass',pos=0,q=.58)=>layer(src,gain,hz,type,pos,q,motor)
  car(loop(exhaust,rateAt),f=>level(f)*s.pipe*(1.83+.76*f.tail),
    f=>s.electric?1100:(410+f.rev*930+f.load*1240)*s.brightness,'lowpass',spread*.26)
  car(loop(inlet,rateAt),f=>(s.electric?level(f):f.torque*(.12+.26*f.rev))*s.intake*(1.82-.52*f.tail+.25*f.near),
    f=>s.electric?460+f.rev*1550:490+f.rev*880,'bandpass',-.1,.86)
  car(loop(pressureLoop(ctx,s),s.electric?1:rateAt),
    f=>1.72*(s.electric?.15*f.rev:f.torque*(.33+.34*f.rev)*s.intake),
    f=>(s.low?195:320)+(s.rotary?880:510)*f.rev,'bandpass',.04,.69)
  if(!s.electric){
    const shifts=[shiftBuffer(ctx,s,false),shiftBuffer(ctx,s,true)]
    for(let i=0;i<timeline.length-1;i++){
      const f=timeline[i]
      if(f.kick!==1)continue
      const event=ctx.createBufferSource(),gain=ctx.createGain()
      event.buffer=shifts[f.up]
      gain.gain.value=(f.up?.25:.175)*(.54+.46*f.rev)*s.pipe*(1.84-.64*f.far)
      event.connect(gain);gain.connect(motor)
      event.start(i*period/(timeline.length-1))
    }
    if(voice&&s.bed)car(loop(voice,f=>f.engineRate),f=>f.engine*s.bed*(1.78+.6*f.tail)*(1-.39*f.far),
      f=>f.engineHz+f.near*310)
    // Shift contact and exhaust are separate. A throttle stab need not shift,
    // and a lifted downshift gets a rev blip instead of another full cut.
    const pop=f=>s.diesel?0:f.bang*(f.up?.86:.57)
    car(loop(noise,.73),f=>.36*s.pipe*pop(f),660,'bandpass',.12)
    car(tone(f=>59+pop(f)*102),f=>.14*s.pipe*pop(f),220)
    if(s.boost){
      car(tone(f=>820+turboHz*f.charge),f=>.014*s.boost*f.charge*f.charge,3300,'lowpass',-.19)
      car(loop(noise,1.21),f=>s.boost*(.036*f.charge+.26*f.release),
        f=>1200+2300*f.charge,'bandpass',.23,1.64)
    }
  }
  const fx=clamp(effectsVolume)/.8
  if(tyre)layer(loop(tyre,f=>.9+.18*f.speed),f=>fx*.25*f.scrub,1850,'lowpass',.23)
  // The staged lap is paved. Use the circuit tyre bed at wheel speed.
  if(road){
    const contact=loop(road,f=>.62+.57*f.speed)
    const [start,duration]=roadCuts.asphalt
    contact.loopStart=start;contact.loopEnd=start+duration
    layer(contact,f=>fx*.16*tread*f.speed*(.76+.66*f.near)*(1-.61*f.far),
      f=>1030+950*f.speed,'lowpass',f=>.22*f.reverse)
  }else hiss(1.09,f=>fx*.29*tread*f.texture*f.speed*(.83+f.near),f=>420+250*f.speed,.22)
  hiss(.97,f=>fx*(.082*f.scrub+.068*brake*f.brake*(.4+f.near)),f=>1120+f.speed*499,.28,3.5)
  for(const side of [-1,1])hiss(1+side*.023,f=>.187*f.speed*f.speed*(1+f.far),f=>182+440*f.speed,side*.84)
  for(const side of [-1,1]){
    const pass=f=>(side===-1?f.left:f.right)*(1-.38*f.far)
    // Stereo gust, a low pressure wave, and bright slipstream vortices.
    hiss(.64+.073*side,f=>.56*pass(f),f=>570+330*f.approach,f=>side*.84*f.reverse,1.05)
    hiss(.97-.035*side,f=>.16*pass(f),f=>1790+1060*f.approach,f=>side*.72*f.reverse,1.22)
    hiss(.44-.044*side,f=>.41*pass(f),f=>177+86*f.approach,side*.48)
    hiss(.51+.046*side,f=>fx*(road?.062:.164)*f.speed*tread*f.texture,f=>148+f.speed*128,side*.67)
    hiss(1.13+.031*side,f=>.042+.132*f.crowd,720+side*110,side*.83,2.1)
    hiss(1.32+.033*side,f=>.018+.065*f.crowd,1420+side*170,side*.94,1.54)
  }
  const mix=await ctx.startRendering()
  // Short equal fades prevent clicks on repeats or a hard end in a saved take.
  let peak=.001
  for(let c=0;c<2;c++){
    const channel=mix.getChannelData(c)
    for(let i=0;i<channel.length;i++)peak=Math.max(peak,Math.abs(channel[i]))
  }
  const trim=Math.min(1,.824/peak)
  for(let c=0;c<2;c++){
    const channel=mix.getChannelData(c)
    for(let i=0;i<channel.length;i++)channel[i]*=trim*clamp(i/800)*clamp((channel.length-1-i)/3700)
  }
  return mix
}

export const theme=MUSIC_TRACKS['suno-golden-apex-a']
// The beat enters at ~16.47 s in the original. Land it on the 13.15 s
// rear close-up and leave the last travelling shot for the natural decay.
export function musicGain(t,shotAt,period,spec){
  const cuts=[0,4.2,6.8,9.65,13.15,15.95,19,period]
  const gain=[1.04,.69,.8,1.18,.66,1.03,1.13,0]
  const {shot:i,chill}=shotAt(t)
  if(chill)return .83*sat(t,0,.75)*sat(period-t,0,1.6)
  const ramp=sat(cuts[i+1]-t,0,.41)
  const box=transmissionAt(t,period,spec,chill)
  return (gain[i]*ramp+gain[i+1]*(1-ramp))*sat(t,0,.32)*sat(period-t,0,.97)
    *(1-.42*box.flash-.14*box.clutch)
}

async function editSong(ctx,engine,period,shotAt,spec){
  const url=import.meta.env.BASE_URL+theme.file.slice(2)
  const res=await fetch(url)
  if(!res.ok)throw Error('music')
  const raw=await ctx.decodeAudioData(await res.arrayBuffer())
  const mix=ctx.createBuffer(2,engine.length,engine.sampleRate)
  const cue=3.32,rate=engine.sampleRate
  // The mobile score is a short master. Overlap the tail and head of
  // each reprise instead of reading past the decoded sound.
  const repeat=period>raw.duration-cue
  const span=Math.min(20,raw.duration-cue-1.5)
  for(let ch=0;ch<2;ch++){
    const a=engine.getChannelData(ch),b=raw.getChannelData(ch%raw.numberOfChannels),out=mix.getChannelData(ch)
    let g0=0
    for(let i=0;i<out.length;i+=128){
      const g1=musicGain(Math.min(period-.00001,(i+128)/rate),shotAt,period,spec)
      for(let j=i;j<Math.min(i+128,out.length);j++){
        const time=j/rate,t=repeat?time%span:time
        const k=(cue+t)*raw.sampleRate,n=Math.floor(k)
        let sample=b[n]+(k-n)*(b[n+1]-b[n])
        if(repeat&&time>=span&&t<1.4){
          const fade=t/1.4
          sample=sample*fade+b[Math.floor(k+span*raw.sampleRate)]*(1-fade)
        }
        const sum=a[j]+sample*(g0+(g1-g0)*(j-i)/128)
        out[j]=Math.abs(sum)<.77?sum:Math.sign(sum)*(.77+.19*Math.tanh((Math.abs(sum)-.77)/.19))
      }
      g0=g1
    }
  }
  return mix
}

export class FilmAudio {
  constructor(car,period,shot){
    this.period=period
    this.spec=voicing(car.opt.id,car.kit)
    this.shot=shot
    try{this.settings=loadPreferences(localStorage)}catch{this.settings=loadPreferences()}
    this.volume=this.settings.soundEnabled?this.settings.masterVolume:0
  }
  async unlock(music=false){
    const AC=globalThis.AudioContext||globalThis.webkitAudioContext
    if(this.closed||!AC)return false
    try{
      const ctx=this.ctx??=new AC()
      if(ctx.state!=='running'){
        if(!navigator.userActivation?.isActive&&ctx.state==='suspended'&&navigator.userActivation)return false
        await Promise.race([ctx.resume(),new Promise(resolve=>setTimeout(resolve,1100))])
      }
      if(ctx.state!=='running'||this.closed)return false
      this.preparation??=soundtrack(this.period,this.shot,this.spec,this.settings.engineVolume,this.settings.effectsVolume)
      const engine=await this.preparation
      if(this.closed)return false
      if(music){
        this.edit??=editSong(ctx,engine,this.period,this.shot,this.spec.powertrain)
        this.scored=await this.edit
      }
      this.mix=engine
      return !this.closed
    }catch{this.edit=null;if(!this.mix)this.preparation=null;return false}
  }
  get ready(){return this.ctx?.state==='running'&&!!this.mix}
  monitor(on){
    this.audible=on
    this.level?.gain.setTargetAtTime(on?this.volume:0,this.ctx.currentTime,.012)
  }
  play(offset,recording=false){
    this.stop()
    if(!this.ready||this.music&&!this.scored)return
    const c=this.ctx,source=this.source=c.createBufferSource()
    source.buffer=this.music?this.scored:this.mix;source.loop=!recording
    this.level=c.createGain()
    this.level.gain.value=0
    this.monitor(this.audible)
    source.connect(this.level);this.level.connect(c.destination)
    if(recording){
      this.sink=c.createMediaStreamDestination()
      source.connect(this.sink)
    }
    this.offset=offset
    return this.sink?.stream.getAudioTracks()[0]
  }
  begin(){
    this.start=this.ctx.currentTime
    this.source.start(this.start,this.offset)
  }
  time(){return this.ctx.currentTime-this.start+this.offset}
  sync(film){
    screenFilm(film.onTrack)
    if(!film.onTrack||film.paused||document.hidden||!this.ready||!this.audible||this.music&&!this.scored){this.stop();return}
    this.play(film.time)
    this.begin()
  }
  stop(){
    if(!this.source)return
    const c=this.ctx,level=this.level
    level.gain.setTargetAtTime(0,c.currentTime,.006)
    this.source.stop(c.currentTime+.032)
    this.source.onended=()=>level.disconnect()
    for(const track of this.sink?.stream.getTracks()||[])track.stop()
    this.sink=this.source=this.level=null
  }
  dispose(){
    screenFilm(false)
    this.closed=true;this.stop()
    this.ctx?.close().catch(()=>{})
    this.mix=this.scored=this.edit=this.preparation=null
  }
}
