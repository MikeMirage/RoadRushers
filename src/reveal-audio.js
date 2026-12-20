// Decode during the drive-in. Missing or late clips must never block the reward
// or start speaking after the player has left the scene.
const fireworks=new URL('./fireworks.wav',import.meta.url);
const announcer=new URL('./new-car-unlocked.wav',import.meta.url);
const upgraded=new URL('./upgrade-complete.wav',import.meta.url);
export function prepareCelebration(audio,unlock,upgrade=false){
  const c=audio?.context;
  if(!c||!audio.enabled||audio.hidden||!audio.options.masterVolume)return;
  const clips=[],active=[];
  let done=false;
  function prepare(url,bus,level,delay){
    if(!bus)return;
    const key=url.href;
    const clip={buffer:audio.buffers.get(key),bus,level,delay};
    clips.push(clip);
    if(!clip.buffer)fetch(url).then(r=>r.ok?r.arrayBuffer():null)
      .then(bytes=>bytes&&c.decodeAudioData(bytes))
      .then(buffer=>{
        if(buffer){audio.buffers.set(key,buffer);clip.buffer=buffer;}
      }).catch(()=>{}); // The procedural chime remains available offline.
  }
  if(!upgrade&&audio.options.effectsVolume)prepare(fireworks,audio.fxBus,.60,0);
  if((unlock||upgrade)&&audio.options.uiVolume)prepare(upgrade?upgraded:announcer,audio.uiBus,1.35,.13);
  return {
    play(){
      if(done||audio.hidden||!audio.enabled)return;
      done=true;
      const now=c.currentTime+.008;
      for(const {buffer,bus,level,delay} of clips){
        if(!buffer)continue;
        const source=c.createBufferSource(),gain=c.createGain();
        source.buffer=buffer;gain.gain.value=level;
        source.connect(gain);gain.connect(bus);
        source.onended=()=>{source.disconnect();gain.disconnect();};
        source.start(now+delay);
        active.push({source,gain});
      }
      return active.length>0;
    },
    cancel(){
      done=true;
      for(const {source,gain} of active.splice(0)){
        gain.gain.setTargetAtTime(0,c.currentTime,.012);
        source.stop(c.currentTime+.065);
      }
    }
  };
}
