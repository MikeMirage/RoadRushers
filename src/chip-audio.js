// A short, dry stack of composite chips. Each secondary strike is quieter
// and closer than the last. Cache the PCM, never a queue of future payouts.
const samples=new WeakMap();
export function chipSample(rate,kind,variant=0){
  const stack=kind==='chip-stack',gem=kind==='gem-chip';
  const pcm=new Float32Array(Math.ceil(rate*(stack ? .145 : .086)));
  let seed=8721+variant*997;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
  const taps=stack?[0,.006,.026,.034,.054,.087,.094]:[[0,.022,.029],[0,.008],[0,.012,.037],[0,.029],[0,.006,.024]][variant%5];
  for(const [j,time] of taps.entries()){
    const offset=Math.floor((time+(j ? .004*random() : 0))*rate);
    const pitch=(gem?1.23:stack ? .82 : 1)*(.99+.34*random()-.019*j);
    const velocity=(stack?[1,.47,.79,.46,.56,.42,.25]:[.94,.61,.44])[j]*(1+.33*random());
    let prev=0;
    for(let i=offset;i<pcm.length;i++){
      const t=(i-offset)/rate,phase=t*2*Math.PI*pitch;
      const noise=random(),edge=noise-prev;prev=noise;
      // Felt contact, hard rim, hollow body and the very short face click.
      const sound=.63*Math.sin(phase*389)*Math.exp(-t*307)
        +.52*Math.sin(phase*962)*Math.exp(-t*540)
        +.36*Math.sin(phase*2190)*Math.exp(-t*535)
        +.38*Math.sin(phase*3530)*Math.exp(-t*666)
        +.23*Math.sin(phase*5430)*Math.exp(-t*900)
        +1.27*edge*Math.exp(-t*770)+.57*noise*Math.exp(-t*272)
        +(gem ? .22*Math.sin(phase*3440)*Math.exp(-t*214) : 0);
      pcm[i]+=velocity*sound*Math.min(1,t*19000);
    }
  }
  for(let i=0;i<pcm.length;i++)pcm[i]=Math.tanh(pcm[i]*1.25)*.82;
  return pcm;
}

export function playChips(context,bus,kind,variant){
  if(!samples.has(context))samples.set(context,new Map());
  const bank=samples.get(context),key=kind+variant;
  if(!bank.has(key)){
    const pcm=chipSample(context.sampleRate,kind,variant);
    const buffer=context.createBuffer(1,pcm.length,context.sampleRate);
    buffer.getChannelData(0).set(pcm);
    bank.set(key,buffer);
  }
  const source=context.createBufferSource(),gain=context.createGain();
  source.buffer=bank.get(key);
  gain.gain.value=kind==='chip-stack' ? .61 : kind==='gem-chip' ? .32 : .47;
  source.connect(gain);gain.connect(bus);
  source.onended=()=>{source.disconnect();gain.disconnect();};
  source.start();
}
