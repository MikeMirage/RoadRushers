// One transient mix per opening, routed through the player's existing UI bus.
export function packSound(audio){
  const c=audio?.context;
  if(!c||!audio.enabled||!audio.uiBus||!audio.options.uiVolume||!audio.options.masterVolume)return ()=>{};
  const mix=c.createGain();
  mix.gain.value=.82;
  mix.connect(audio.uiBus);
  const noise=c.createBuffer(1,Math.ceil(c.sampleRate*1.5),c.sampleRate);
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const active=new Set();
  let closed=false;
  function voice(at,dur,attack,volume,start,end,type='sine'){
    const filtered=type==='bandpass'||type==='lowpass';
    const source=filtered?c.createBufferSource():c.createOscillator();
    const gain=c.createGain();
    let pitch=source.frequency;
    if(filtered){
      source.buffer=noise;
      const filter=c.createBiquadFilter();
      filter.type=type;filter.Q.value=type==='bandpass'?1.55:.65;
      source.connect(filter);filter.connect(gain);
      pitch=filter.frequency;
    }else{
      source.type=type;
      source.connect(gain);
    }
    pitch.setValueAtTime(start,at);
    pitch.exponentialRampToValueAtTime(end,at+dur*.8);
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime(volume,at+attack);
    gain.gain.exponentialRampToValueAtTime(.0001,at+dur);
    gain.connect(mix);
    active.add(source);
    source.onended=()=>{
      active.delete(source);source.disconnect();gain.disconnect();
      if(closed&&!active.size)mix.disconnect();
    };
    source.start(at);source.stop(at+dur+.01);
  }
  function drive(name,time,duration,level,from,to){
    const buffer=audio.buffers?.get(name);
    if(!buffer)return;
    const src=c.createBufferSource(),gain=c.createGain();
    src.buffer=buffer;src.loop=true;
    src.playbackRate.setValueAtTime(from,time);
    src.playbackRate.linearRampToValueAtTime(to,time+duration);
    gain.gain.setValueAtTime(0,time);
    gain.gain.linearRampToValueAtTime(level,time+.074);
    gain.gain.setValueAtTime(level*.82,time+duration*.65);
    gain.gain.linearRampToValueAtTime(0,time+duration);
    src.connect(gain);gain.connect(mix);
    active.add(src);
    src.onended=()=>{active.delete(src);src.disconnect();gain.disconnect();if(closed&&!active.size)mix.disconnect();};
    src.start(time);src.stop(time+duration);
  }
  // A major pentatonic. Inharmonic upper partials give each note a glassy attack.
  const scale=[440,554.37,659.26,880,987.77,1318.51];
  function chime(at,hz,v){
    voice(at,.81,.008,v,hz*1.007,hz);
    voice(at,.42,.003,v*.39,hz*2.002,hz*2);
    voice(at,.18,.002,v*.2,hz*3.94,hz*3.9);
    voice(at+.1,.55,.015,v*.18,hz*1.5,hz*1.5);
  }
  return (cue,i=0)=>{
    const t=c.currentTime+.008;
    if(cue==='close'||cue==='skip'){
      closed=true;
      if(cue==='skip'){
        mix.gain.setTargetAtTime(0,t,.012);
        for(const source of active)source.stop(t+.06);
      }
      if(!active.size)mix.disconnect();
      return;
    }
    if(closed||audio.hidden||!audio.enabled)return;
    if(cue==='tiles'||cue==='chips'){
      const peel=cue==='chips';
      for(let k=0;k<(peel?64:33);k++){
        const a=t+k*(peel?.034:.018),pitch=360+((k*757)%2300);
        voice(a,.09,.003,.10,pitch,pitch*.33,'bandpass');
        if(k%3===0)voice(a,.088,.002,.043,pitch*.67,pitch*.35);
      }
      voice(t,.82,.43,.32,peel?580:1780,peel?4000:104,'lowpass');
      if(!peel)voice(t+.56,.28,.01,.33,94,38);
    }else if(cue==='trace'||cue==='drift'){
      const drift=cue==='drift';
      drive('v8-steady',t,drift?2:1.7,.44,drift?1.46:.86,drift?.6:1.61);
      drive('tire-scrub-r4',t+.16,drift?1.48:.67,.43,1.2,.85);
      if(!drift){
        drive('v8-steady',t+1.51,1.87,.41,1.07,1.66);
        drive('tire-scrub-r4',t+1.62,.78,.28,.94,1.23);
      }
      for(const k of [1,2,3,5]){
        voice(t,1.25,.21,.13/k,75*k,197*k,'triangle');
        voice(t+.89,1.73,.18,.17/k,146*k,(drift?43:253)*k,'triangle');
      }
      voice(t,1.46,.41,.31,350,drift?850:2700,'bandpass');
      if(drift){
        voice(t,1.22,.11,.31,2300,590,'bandpass');
        voice(t+.18,1.3,.09,.047,1060,628);
      }else [0,.9,1.73].forEach((delay,j)=>chime(t+delay,scale[j],.09));
    }else if(cue==='ignite'){
      drive('v8-steady',t+.16,1.36,.36,.54,1.22);
      // Relay, ballast and the rising air of the first camera push.
      voice(t,.17,.002,.24,1250,94,'bandpass');
      voice(t+.15,.6,.008,.43,143,42);
      voice(t+.15,.54,.028,.19,6900,740,'bandpass');
      voice(t+.16,1.11,.07,.065,1170,1320);
      voice(t+.27,1.24,.9,.28,185,4850,'bandpass');
      voice(t+.29,1.13,.82,.12,55,165,'triangle');
    }else if(cue==='buy'){
      voice(t,.32,.004,.37,244,83);
      voice(t,.14,.002,.32,4700,900,'bandpass');
      chime(t+.05,554.37,.14);
      voice(t+.06,1.2,.88,.19,240,3500,'bandpass');
      voice(t+.15,1,.73,.09,110,220,'triangle');
    }else if(cue==='tear'){
      for(let j=0;j<12;j++)voice(t+j*.024,.064,.002,.16+(j%3)*.04,2700+j*240,1300,'bandpass');
      voice(t,.4,.3,.34,760,6200,'bandpass');
    }else if(cue==='burst'){
      voice(t,.54,.006,.54,222,48);
      voice(t,.94,.008,.47,8400,320,'lowpass');
      for(const f of [110,164.81,220,277.18])voice(t,1.34,.047,.105,f*.98,f,'triangle');
      voice(t+.16,1.24,.89,.3,420,5100,'bandpass');
      scale.forEach((hz,j)=>chime(t+.15+j*.139,hz,.075));
    }else if(cue==='reveal'){
      [440,554.37,659.26,987.77].forEach((hz,j)=>chime(t+j*.068,hz,.162));
      voice(t,.55,.008,.35,191,91);
    }else if(cue==='launch'){
      voice(t,.35,.24,.22,510,3820,'bandpass');
    }else if(cue==='hit'||cue==='final'){
      voice(t,.32,.003,.46,285,67);
      voice(t,.19,.004,.28,4900,540,'lowpass');
      chime(t+.016,scale[i%scale.length],.19);
      if(cue==='final'){
        voice(t,.64,.012,.17,110,109,'triangle');
        chime(t+.09,880,.115);chime(t+.18,1318.51,.09);
      }
    }
  };
}
