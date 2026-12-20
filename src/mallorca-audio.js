/** Events are edges in recorded time and distance, never wall-clock timers. */
export function islandCue(before,now){
  if(!before||!now||before.id!==now.id||now.time<=before.time||now.time-before.time>.5)return null;
  if(now.id==='tramuntana'&&before.distance>59&&now.distance<=59&&before.distance-now.distance<28)return 'bell';
  if(now.id==='formentor'&&now.thunder>.24&&before.delay<0&&now.delay>=0)return 'thunder';
  return null;
}

export class IslandPlayer{
  constructor(context,bus,noise){
    this.c=context;
    this.bus=bus;
    this.noise=noise;
    this.sources=new Set();
  }
  reset(){
    this.previous=null;
    for(const source of this.sources)source.stop();
    this.sources.clear();
  }
  update(frame){
    if(!frame){
      if(this.previous)this.reset();
      return;
    }
    const before=this.previous,at=this.c.currentTime;
    if(before&&(before.id!==frame.id||frame.time<before.time||frame.time-before.time>.5))this.reset();
    const cue=islandCue(this.previous,frame);
    this.previous=frame;
    if(cue==='bell'){
      this.chime(at,.097,.3);
      this.chime(at+.284,.076,.14);
    }
    if(cue==='thunder')this.rumble(at,frame.thunder);
  }
  play(source,at,duration){
    this.sources.add(source);
    source.onended=()=>this.sources.delete(source);
    source.start(at);
    source.stop(at+duration);
  }
  chime(at,level,side){
    const c=this.c,pan=c.createStereoPanner?.();
    if(pan){
      pan.pan.setValueAtTime(side,at);
      pan.pan.linearRampToValueAtTime(-.36,at+1);
      pan.connect(this.bus);
    }
    // Split partials and a short metallic attack for the carriage bell.
    for(const [hz,gain,tail] of [[842,.73,1.2],[849,.31,1.08],[1514,.45,.67],[2258,.34,.45],[3976,.16,.14]]){
      const tone=c.createOscillator(),amp=c.createGain();
      tone.frequency.setValueAtTime(hz,at);
      tone.frequency.exponentialRampToValueAtTime(hz*.96,at+tail);
      amp.gain.setValueAtTime(0,at);
      amp.gain.linearRampToValueAtTime(level*gain,at+.004);
      amp.gain.exponentialRampToValueAtTime(.00001,at+tail);
      tone.connect(amp);amp.connect(pan||this.bus);
      this.play(tone,at,tail+.01);
    }
  }
  rumble(at,level){
    const c=this.c,noise=c.createBufferSource(),filter=c.createBiquadFilter(),amp=c.createGain();
    noise.buffer=this.noise;
    noise.playbackRate.value=.64;
    filter.type='lowpass';
    filter.frequency.setValueAtTime(1750,at);
    filter.frequency.exponentialRampToValueAtTime(242,at+.27);
    filter.frequency.exponentialRampToValueAtTime(81,at+2.7);
    filter.Q.value=.86;
    amp.gain.setValueAtTime(0,at);
    for(const [delay,gain] of [[.014,.85],[.10,.21],[.23,.96],[.54,.4],[.85,.65],[1.37,.28],[1.6,.37],[2.82,0]])
      amp.gain.linearRampToValueAtTime(gain*level*.55,at+delay);
    noise.connect(filter);filter.connect(amp);amp.connect(this.bus);
    this.play(noise,at,2.86);
  }
}
