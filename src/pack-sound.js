// One transient mix per opening, routed through the player's existing UI bus.
export function packSound(audio,tier=0){
  const c=audio?.context;
  if(!c||!audio.enabled||!audio.uiBus||!audio.options.uiVolume||!audio.options.masterVolume)return ()=>{};
  const mix=c.createGain();
  mix.gain.value=tier?1.08:.82;
  mix.connect(audio.uiBus);
  const noise=c.createBuffer(1,Math.ceil(c.sampleRate*1.5),c.sampleRate);
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const active=new Set();
  let closed=false;
  function voice(at,dur,attack,volume,start,end,type='sine',pan=0){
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
    if(pan&&c.createStereoPanner){
      const stereo=c.createStereoPanner();
      stereo.pan.setValueAtTime(pan,at);
      stereo.pan.linearRampToValueAtTime(-pan*.5,at+dur);
      gain.connect(stereo);stereo.connect(mix);
    }else gain.connect(mix);
    active.add(source);
    source.onended=()=>{
      active.delete(source);source.disconnect();gain.disconnect();
      if(closed&&!active.size)mix.disconnect();
    };
    if(filtered&&tier)source.start(at,Math.random()*Math.max(0,noise.duration-dur-.02));
    else source.start(at);
    source.stop(at+dur+.01);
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
  // One noise envelope per material. Short irregular grains create the
  // creases of the wrapper and the stiffer, paired edges of a card.
  function rustle(t,foil,pan,level){
    const length=foil?.32:.115;
    const buffer=c.createBuffer(1,Math.floor(c.sampleRate*length),c.sampleRate);
    const samples=buffer.getChannelData(0);
    let next=0,energy=0,low=0;
    const decay=Math.exp(-1/(c.sampleRate*(foil?.0024:.004)));
    for(let j=0;j<samples.length;j++){
      const x=j/samples.length;
      if(j>=next){
        energy=.25+.75*Math.random();
        next=j+c.sampleRate*(.0008+Math.random()*(foil?.010:.003));
      }
      energy*=decay;
      low+=.42*(data[j]-low);
      const envelope=foil?Math.sin(Math.PI*x)**.55:
        Math.exp(-100*(x-.29)**2)+.78*Math.exp(-155*(x-.73)**2);
      samples[j]=(.12+energy)*envelope*(foil?data[j]-low:low);
    }
    const src=c.createBufferSource(),gain=c.createGain();
    src.buffer=buffer;gain.gain.value=level;
    src.connect(gain);
    if(c.createStereoPanner){
      const p=c.createStereoPanner();
      p.pan.setValueAtTime(pan,t);p.pan.linearRampToValueAtTime(-pan,t+length);
      gain.connect(p);p.connect(mix);
    }else gain.connect(mix);
    active.add(src);
    src.onended=()=>{active.delete(src);src.disconnect();gain.disconnect();if(closed&&!active.size)mix.disconnect();};
    src.start(t);
  }
  // The midrange transient carries the impact on a phone speaker.
  function punch(t,level,deep=false){
    voice(t,.085,.002,.5*level,1940,350,'lowpass');
    voice(t,.125,.002,.29*level,370,148,'triangle');
    voice(t,deep?.68:.27,.004,.54*level,deep?104:151,deep?48:77);
  }
  function pluck(t,f,v,pan){
    voice(t,.64,.004,v,f*1.014,f,'triangle',pan);
    voice(t+.006,.24,.002,v*.42,f*2.76,f*2.71,'sine',-pan);
    voice(t+.072,.72,.016,v*.22,f*.997,f,'sine',-pan);
  }
  // A wide suspended fifth holds the tension under successive cards.
  // Keep the fundamental centred so the downmix still works in mono.
  function swell(t,root,dur,v){
    voice(t,dur,dur*.55,v,root*.99,root,'triangle');
    for(const side of [-1,1]){
      voice(t,dur,dur*.62,v*.5,root*1.49,root*(1.5+.004*side),'triangle',side*.73);
      voice(t,dur,dur*.72,v*.28,root*3.94,root*(4+.013*side),'sine',side*.83);
    }
  }
  function opening(cue,t,i){
    const side=i%2?-.55:.55;
    const pitch=[293.66,369.99,440,554.37,587.33,739.99][i%6];
    switch(cue){
      case 'buy':
        audio.packFocus=true;
        voice(t,.36,.16,.45,400,3200,'bandpass',-.52);
        punch(t+.21,.65);
        rustle(t+.235,false,.3,.27);
        swell(t+.19,73.42,1.05,.115);
        voice(t+.31,.65,.51,.23,180,1630,'lowpass');
        break;
      case 'tear':
        rustle(t,true,-.68,.59);
        voice(t,.32,.19,.37,1130,6200,'bandpass',-.6);
        voice(t+.27,.069,.002,.38,5800,1100,'lowpass');
        break;
      case 'burst':
        punch(t,.82);
        swell(t+.06,73.42,.83+tier*.084,.17);
        voice(t,.62,.016,.44,6500,290,'lowpass');
        voice(t+.14,.55+tier*.055,.41+tier*.055,.34,230,3800,'bandpass',.35);
        for(let n=0;n<tier;n++)voice(t+.03+n*.052,.36,.012,.13,8300,1240,'bandpass',n%2?.65:-.65);
        break;
      case 'deal':
        rustle(t,false,side,.46);
        voice(t,.19,.093,.32,850,4270,'bandpass',side);
        break;
      case 'card':
        punch(t,.72);
        if(tier>=2)swell(t+.016,i%2?110:73.42,.86,.105);
        voice(t+.044,.39,.02,.12,7000,940,'bandpass',-side);
        pluck(t+.017,pitch,.19,side*.45);
        if(tier>=3)pluck(t+.068,pitch*1.5,.072,-side);
        break;
      case 'charge':
        swell(t,110,.385,.22);
        voice(t,.37,.302,.41,330,6200,'bandpass');
        voice(t,.36,.3,.155,73.42,146.83,'triangle');
        break;
      case 'crown':
        punch(t,1.1,true);
        swell(t+.055,73.42,1.48,.159);
        voice(t,.91,.013,.42,7300,220,'lowpass');
        [146.83,220,369.99,440,587.33,880].forEach((f,j)=>{
          const pan=j%2?.52:-.52;
          voice(t+.024*j,1.42,.088,.112,f*.995,f,'triangle',pan);
          pluck(t+.038*j,f,.092,-pan);
        });
        voice(t+.18,1.1,.24,.17,2700,9400,'bandpass',-.4);
        break;
      case 'reveal':
        if(tier>=3)swell(t+.01,146.83,.94,.071);
        rustle(t,false,-.32,.32);
        punch(t+.045,.45);
        break;
      case 'launch':
        voice(t,.178,.092,.21,460,3550,'bandpass',side);
        break;
      case 'hit':case 'final':
        punch(t,.65);
        voice(t,.083,.002,.25,3900,670,'bandpass',side);
        pluck(t+.006,pitch*1.5,.088,side);
        if(cue==='final')pluck(t+.064,880,.091,-side);
    }
  }
  return (cue,i=0)=>{
    const t=c.currentTime+.008;
    if(cue==='close'||cue==='skip'){
      closed=true;
      if(tier)audio.packFocus=false;
      if(cue==='skip'){
        mix.gain.setTargetAtTime(0,t,.012);
        for(const source of active)source.stop(t+.06);
      }
      if(!active.size)mix.disconnect();
      return;
    }
    if(closed||audio.hidden||!audio.enabled)return;
    if(tier)return opening(cue,t,i);
    if(cue==='chips'){
      for(let k=0;k<64;k++){
        const a=t+k*.034,pitch=360+((k*757)%2300);
        voice(a,.09,.003,.10,pitch,pitch*.33,'bandpass');
        if(k%3===0)voice(a,.088,.002,.043,pitch*.67,pitch*.35);
      }
      voice(t,.82,.43,.32,580,4000,'lowpass');
    }else if(cue==='trace'||cue==='drift'){
      const drift=cue==='drift';
      drive('tire-scrub-r4',t+.16,drift?1.48:.67,.43,1.2,.85);
      if(!drift){
        drive('tire-scrub-r4',t+1.62,.78,.28,.94,1.23);
      }
      voice(t,1.46,.41,.31,350,drift?850:2700,'bandpass');
      if(drift){
        voice(t,1.22,.11,.31,2300,590,'bandpass');
        voice(t+.18,1.3,.09,.047,1060,628);
      }else [0,.9,1.73].forEach((delay,j)=>chime(t+delay,scale[j],.09));
    }else if(cue==='ignite'){
      // Relay, ballast and the rising air of the first camera push.
      voice(t,.17,.002,.24,1250,94,'bandpass');
      voice(t+.15,.6,.008,.43,143,42);
      voice(t+.15,.54,.028,.19,6900,740,'bandpass');
      voice(t+.16,1.11,.07,.065,1170,1320);
      voice(t+.27,1.24,.9,.28,185,4850,'bandpass');
      voice(t+.29,1.13,.82,.12,55,165,'triangle');
    }else if(cue==='burst'){
      voice(t,.54,.006,.54,222,48);
      voice(t,.94,.008,.47,8400,320,'lowpass');
      for(const f of [110,164.81,220,277.18])voice(t,1.34,.047,.105,f*.98,f,'triangle');
      voice(t+.16,1.24,.89,.3,420,5100,'bandpass');
      scale.forEach((hz,j)=>chime(t+.15+j*.139,hz,.075));
    }else if(cue==='reveal'){
      [440,554.37,659.26,987.77].forEach((hz,j)=>chime(t+j*.068,hz,.162));
      voice(t,.55,.008,.35,191,91);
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
