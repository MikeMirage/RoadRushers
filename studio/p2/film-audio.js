import {MUSIC_TRACKS} from '../../src/music-library.js'
import {drivingAt,transmissionAt,length,lineOffset,gantries,isLampPost,isBoard} from './film-lap.js'
import {filmSamples,screenFilm} from '../../src/audio.js'
import {blendLoopEdges} from '../../src/driving-audio-mix.js'
import {loadPreferences} from '../../src/preferences.js'

const clamp=v=>Math.min(1,Math.max(0,v))
const sat=(x,a,b)=>clamp((x-a)/(b-a))
import {byId} from './series.js'
const banks={apex:[4,1.01],stratos:[6,1.08],velo:[8,.79],raptor:[8,.72],'c7-sport':[8,.92],s15:[4,1.13],c992:[6,.975]}
export function voicing(id,{engine=0,exhaust=0,turbo=0,tires=0,brakes=0}={}){
  const [cylinders,pitch]=engine===3?[8,.86]:banks[id]??byId[id]?.bank
  return {cylinders,pitch,intake:[.62,1,1.3,1.15][engine],pipe:[.65,1.08,1.17,1.38][exhaust],
    cutoff:[1200,3400,2250,2780][exhaust],spread:[.04,.1,.3,.44][exhaust],
    boost:[0,.68,.88,1][turbo],turboHz:[0,1210,1730,1460][turbo],
    tread:[1,.88,.74,1.42][tires],brake:[.4,.64,.85,1][brakes]}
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
export function cues(period,shotAt){
  const n=Math.round(period*120),frames=[]
  let charge=0,release=0,near=0,tail=0,far=0
  for(let i=0;i<=n;i++){
    const t=i*period/n,{shot}=shotAt(t)
    const {rpm,load,clutch,popAge,popLevel,shiftAge}=transmissionAt(t,period)
    const {v,brake,lateral,distance}=drivingAt(t,period)
    const speed=v/29,rev=rpm/7300
    const target=rev*load
    if(i===0)charge=target
    release=Math.max(release*.954,(charge-target)*charge)
    charge+=(target-charge)*(charge<target?.032:.078)
    near+=((shot===2?1:0)-near)*.096
    tail+=(([0,0,0,.53,1,.2,.04][shot])-tail)*.096
    far+=((shot===5?1:0)-far)*.085
    frames.push({rev,rpm,load,speed,brake,charge,release,near,tail,far,
      ...trackSound(distance,speed),reverse:shot===0||shot===1||shot===6?-1:1,
      torque:(.48+.52*load)*(1-.71*clutch)*(1-.39*far),
      scrub:sat(Math.abs(lateral),.44,1.12)*(.39+.65*near),
      bang:popLevel*(Math.exp(-popAge*22)+.39*Math.exp(-Math.abs(popAge-.098)*58)),
      kick:Math.exp(-shiftAge*23),shiftAge})
  }
  return frames
}

async function soundtrack(period,shotAt,kit){
  const Offline=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext
  const rate=44100,ctx=new Offline(2,Math.round(period*rate),rate)
  const samples=filmSamples()
  const [voice,tyre]=await Promise.all(samples.map(async url=>{
    try{
      const response=await fetch(url)
      const decoded=await ctx.decodeAudioData(await response.arrayBuffer())
      return blendLoopEdges(decoded,ctx,.095)
    }catch{return null} // Synthesised engine and tyre beds also work offline.
  }))
  const timeline=cues(period,shotAt)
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
  function layer(source,gain,hz,type='lowpass',position=0,q=.6){
    const filter=ctx.createBiquadFilter(),level=ctx.createGain(),pan=ctx.createStereoPanner()
    filter.type=type;filter.Q.value=q
    curve(filter.frequency,hz);curve(level.gain,gain);curve(pan.pan,position)
    source.connect(filter);filter.connect(level);level.connect(pan);pan.connect(bus)
    source.start(0)
  }
  function loop(buffer,pitch){
    const a=ctx.createBufferSource()
    a.buffer=buffer;a.loop=true;curve(a.playbackRate,pitch)
    return a
  }
  function tone(type,freq){
    const osc=ctx.createOscillator()
    if(typeof type==='string')osc.type=type
    else osc.setPeriodicWave(type)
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
  const {pitch,cylinders,pipe,spread,cutoff,intake,boost,turboHz,tread,brake}=kit
  if(voice)layer(loop(voice,f=>pitch*(.38+f.rev*.88)),f=>f.torque*(1.08+pipe*.5+f.tail*.55),
    f=>1250+f.load*cutoff+f.near*620)
  // Combustion orders of a four-stroke. Uneven pulse weights add the low
  // half-orders underneath the brighter induction harmonics.
  const partials=new Float32Array(42)
  for(let k=1;k<partials.length;k++){
    const even=k%cylinders===0
    partials[k]=(even?1.05:k===cylinders/2?.88:k===2?.47:.105)*Math.exp(-k/17)
  }
  const pulse=ctx.createPeriodicWave(new Float32Array(partials.length),partials)
  for(const side of [-1,1]){
    const bank=tone(pulse,f=>pitch*f.rpm/120*(1+side*spread*.009))
    layer(bank,f=>f.torque*(.14+.073*f.tail)*pipe*(voice?1:1.7),
      f=>440+cutoff*(.23+.77*f.load),'lowpass',side*spread)
  }
  // Intake rasp and valvetrain ride above the bass on a phone speaker.
  layer(tone(pulse,f=>pitch*f.rpm/120),f=>.17*intake*f.torque,
    f=>620+800*f.rev,'bandpass',-.1,1.16)
  layer(tone('triangle',f=>pitch*f.rpm/60),f=>.077*f.torque+.095*f.kick,435)
  hiss(.93,f=>.146*intake*f.torque*(1-.38*f.tail),f=>225+f.rev*550,-.1,1.24)
  hiss(.73,f=>.53*pipe*f.bang+.24*f.kick,660,.12)
  layer(tone('sine',f=>59+f.bang*102),f=>.235*pipe*f.bang+.12*f.kick,220)
  if(boost){
    layer(tone('sine',f=>440+turboHz*f.charge),f=>.015*boost*f.charge*f.charge,3300,'lowpass',-.19)
    hiss(1.21,f=>boost*(.039*f.charge+.39*f.release),f=>1200+2300*f.charge,.23,1.64)
  }
  if(tyre)layer(loop(tyre,f=>.9+.18*f.speed),f=>.25*f.scrub,1850,'lowpass',.23)
  hiss(1.09,f=>.29*tread*f.texture*f.speed*(.83+f.near),f=>420+250*f.speed,.22)
  hiss(.97,f=>.082*f.scrub+.068*brake*f.brake*(.4+f.near),f=>1120+f.speed*499,.28,3.5)
  for(const side of [-1,1])hiss(1+side*.023,f=>.187*f.speed*f.speed*(1+f.far),f=>182+440*f.speed,side*.84)
  for(const side of [-1,1]){
    const pass=f=>(side===-1?f.left:f.right)*(1-.38*f.far)
    // Stereo gust, a low pressure wave, and bright slipstream vortices.
    hiss(.64+.073*side,f=>.56*pass(f),f=>570+330*f.approach,f=>side*.84*f.reverse,1.05)
    hiss(.97-.035*side,f=>.16*pass(f),f=>1790+1060*f.approach,f=>side*.72*f.reverse,1.22)
    hiss(.44-.044*side,f=>.41*pass(f),f=>177+86*f.approach,side*.48)
    hiss(.51+.046*side,f=>.164*f.speed*tread*f.texture,f=>148+f.speed*128,side*.67)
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
  for(let c=0;c<2;c++){
    const channel=mix.getChannelData(c)
    for(let i=0;i<channel.length;i++)channel[i]*=.824/peak*clamp(i/800)*clamp((channel.length-1-i)/3700)
  }
  return mix
}

export const theme=MUSIC_TRACKS['suno-golden-apex-a']
// The beat enters at ~16.47 s in the original. Land it on the 13.15 s
// rear close-up and leave the last travelling shot for the natural decay.
export function musicGain(t,shotAt,period){
  const cuts=[0,4.2,6.8,9.65,13.15,15.95,19,period]
  const gain=[1.04,.69,.8,1.18,.66,1.03,1.13,0]
  const i=shotAt(t).shot
  const ramp=sat(cuts[i+1]-t,0,.41)
  const box=transmissionAt(t,period)
  return (gain[i]*ramp+gain[i+1]*(1-ramp))*sat(t,0,.32)*sat(period-t,0,.97)
    *(1-.42*box.flash-.14*box.clutch)
}

async function editSong(ctx,engine,period,shotAt){
  const url=import.meta.env.BASE_URL+theme.file.slice(2)
  const res=await fetch(url)
  if(!res.ok)throw Error('music')
  const raw=await ctx.decodeAudioData(await res.arrayBuffer())
  const mix=ctx.createBuffer(2,engine.length,engine.sampleRate)
  const cue=3.32,rate=engine.sampleRate
  for(let ch=0;ch<2;ch++){
    const a=engine.getChannelData(ch),b=raw.getChannelData(ch%raw.numberOfChannels),out=mix.getChannelData(ch)
    let g0=0
    for(let i=0;i<out.length;i+=128){
      const g1=musicGain(Math.min(period-.00001,(i+128)/rate),shotAt,period)
      for(let j=i;j<Math.min(i+128,out.length);j++){
        const k=(cue+j/rate)*raw.sampleRate,n=Math.floor(k)
        const sample=b[n]+(k-n)*(b[n+1]-b[n])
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
      this.preparation??=soundtrack(this.period,this.shot,this.spec)
      const engine=await this.preparation
      if(this.closed)return false
      if(music){
        this.edit??=editSong(ctx,engine,this.period,this.shot)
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
