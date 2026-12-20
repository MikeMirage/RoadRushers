// Both the wash and the tool crew follow the visual clock. At double
// speed we move the cues closer together without pitching up the samples.
export class ServiceFoley {
  constructor(context,bus){
    this.context=context;
    this.bus=bus;
    this.active=new Set();
    this.last=-1;
  }
  reset(){
    const now=this.context.currentTime;
    for(const {source,gain} of this.active){
      gain.gain.setTargetAtTime(0,now,.004);
      source.stop(now+.02);
    }
    this.active.clear();
    this.last=-1;
  }
  play(buffer,cuts,cues,t,side=1,speed=1){
    const elapsed=t/speed;
    const c=this.context,now=c.currentTime;
    // Recover in phase if a stalled frame left the audio clock ahead.
    if(t<this.last||this.last>=0&&Math.abs(now-elapsed-this.epoch)>.16)this.reset();
    if(this.last<0)this.epoch=now-elapsed;
    for(const [at,name,pan,level,rate=1] of cues){
      if(at>t)break;
      if(at<=this.last)continue;
      const [start,length]=cuts[name],offset=(t-at)*rate/speed;
      // Join a sustained sound in phase, discard old transients.
      if(offset>=length-.02||length<.7&&offset>.09)continue;
      const source=c.createBufferSource(),gain=c.createGain(),panner=c.createStereoPanner?.();
      source.buffer=buffer;source.playbackRate.value=rate;
      const low=this.filter?.(name);
      if(low){
        source.connect(low);low.connect(gain);
      }else source.connect(gain);
      gain.gain.value=offset>.04?0:level;
      if(!low&&offset>.04)gain.gain.setTargetAtTime(level,now,.008);
      gain.connect(panner||this.bus);
      if(panner){panner.pan.value=side*pan;panner.connect(this.bus);}
      const voice={source,gain,panner,low,pan,level};
      this.active.add(voice);
      source.onended=()=>{
        this.active.delete(voice);
        for(const node of [source,gain,panner,low])node?.disconnect();
      };
      source.start(now,start+offset,length-offset);
    }
    this.last=t;
    for(const {panner,pan} of this.active)panner?.pan.setTargetAtTime(side*pan,now,.04);
  }
}
