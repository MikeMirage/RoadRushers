import {voicing} from '../studio/p2/film-audio.js';

// Share Cinema's car/kit profile. Keep one continuous engine under the cuts,
// independent of button sounds and on the player's motor volume control.
export function revealEngine(audio,car,{lightsOn,traceStart,closeUp,slideStart,parked}){
  const ctx=audio?.context;
  if(!ctx||!audio.engineBus||!audio.enabled||audio.hidden||!audio.options.engineVolume||!audio.options.masterVolume)return;
  const {pitch,cylinders,signature,boost,turboHz,spread}=voicing(car.slot.model,car.kit);
  const {pipe,intake,brightness,electric,rotary}=signature;
  const cutoff=2170*brightness;
  const t=ctx.currentTime+.008, sources=[];
  const master=ctx.createGain();
  master.connect(audio.engineBus);
  const bed=!electric&&audio.buffers.get('v8-steady');
  // Time, crankshaft rpm, perceived level. Lift on each upshift and leave
  // room for the final chime as the wheels straighten.
  const keys=[
    [lightsOn+.06,850,0],[lightsOn+.18,1850,.66],[lightsOn+.39,1230,.44],
    [traceStart-.09,5680,1],[traceStart+.04,3730,.6],[traceStart+.66,5900,.79],
    [traceStart+.98,3980,.55],[traceStart+1.64,6350,.88],[traceStart+1.78,4420,.53],
    [traceStart+2.48,6050,.8],[closeUp-.48,4850,.41],[closeUp-.1,3190,.29],
    [closeUp+.18,4230,.86],[slideStart-.06,6500,1],[slideStart+.1,4760,.75],
    [slideStart+.51,6210,1],[slideStart+.91,4950,.84],[parked-.45,2280,.56],
    [parked,980,.32],[parked+.62,890,0]
  ];
  function sweep(param,value){
    param.setValueAtTime(value(...keys[0]),t);
    for(const key of keys)param.linearRampToValueAtTime(value(...key),t+key[0]);
  }
  sweep(master.gain,(_time,_rpm,volume)=>volume);
  function add(source,level,hz){
    const gain=ctx.createGain(),filter=ctx.createBiquadFilter();
    gain.gain.value=level;
    sweep(filter.frequency,(_time,rpm)=>hz(rpm/7300));
    source.connect(filter);filter.connect(gain);gain.connect(master);
    source.start(t+keys[0][0]);source.stop(t+keys.at(-1)[0]+.04);
    sources.push(source);
  }
  if(bed){
    const loop=ctx.createBufferSource();
    loop.loop=true;loop.buffer=bed;
    sweep(loop.playbackRate,(_time,rpm)=>pitch*(.38+.88*rpm/7300));
    add(loop,.65+.31*pipe,rev=>1250+rev*cutoff);
  }
  // Synthesised motor orders keep the engine audible on a cold cache.
  const partials=new Float32Array(42);
  // Two firing pulses per revolution for a twin rotor.
  const order=rotary?4:cylinders;
  for(let k=1;k<partials.length;k++){
    const weight=electric?(k===4?1:k===16?.25:0)
      :k%order===0?1.05:k===order/2?.88:k===2?.47:.105;
    partials[k]=weight*Math.exp(-k/17);
  }
  const pulse=ctx.createPeriodicWave(new Float32Array(partials.length),partials);
  for(const side of [-1,1]){
    const bank=ctx.createOscillator();
    bank.setPeriodicWave(pulse);
    sweep(bank.frequency,(_time,rpm)=>pitch*rpm/120*(1+side*spread*.009));
    add(bank,(.08*pipe+.046*intake)*(bed?1:1.65),rev=>440+cutoff*(.23+.77*rev));
  }
  if(boost&&!electric){
    const turbo=ctx.createOscillator();
    sweep(turbo.frequency,(_time,rpm)=>440+turboHz*(rpm/7300)**2);
    add(turbo,.018*boost,rev=>340+2700*rev);
  }
  let stopped=false;
  return ()=>{
    if(stopped)return;
    stopped=true;
    const now=ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(0,now,.012);
    for(const source of sources)source.stop(now+.065);
  };
}
