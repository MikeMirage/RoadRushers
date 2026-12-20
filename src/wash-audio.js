// Mono field recordings, in seconds, with 25 ms of guard space between cuts.
export const washCuts={
  jet:[0,3.57],rubA:[3.595,.35],rubB:[3.97,.35],rubC:[4.345,.35],
  squeeze:[4.72,.56],drain:[5.305,.475],spatter:[5.805,.435],drops:[6.265,.805]
};

const cues=[
  // Two triggers, offset by the crew stagger. The release is in the recording.
  [.925,'jet',-.49,.285,.995],[.99,'jet',.49,.25,.983],
  [1.16,'squeeze',.28,.245,1.04],[1.91,'spatter',-.32,.29,.97],
  [2.49,'drain',.25,.37,1],[3.13,'squeeze',-.35,.32,.92],
  [3.72,'spatter',.37,.41,1.09],[4.22,'drops',-.13,.39,1]
];
// In team-service the two front hands sweep as sin(6.4 * clock).
// Centre each stroke on a zero crossing, where the sponge moves fastest.
for(let i=0;i<2;i++){
  for(let n=2;n<=10;n++){
    const middle=(n*Math.PI/6.4-i*.834)/1.03+i*.065;
    if(middle<1.1||middle>3.88)continue;
    const rate=[.96,1.07,.9,1.02,.94][(n+i)%5];
    const level=(i?.29:.44)*(middle<1.3?.68:middle<2.66?1:.52);
    cues.push([middle-.15/rate,['rubA','rubB','rubC'][(n+2*i)%3],i?.43:-.43,level,rate]);
  }
}
cues.sort((a,b)=>a[0]-b[0]);

// Driven only by the paid service's animation clock. Never queue a sound
// past a skip, a trip to the background or the next car.
export class WashPlayer {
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
  step(buffer,t,side=1){
    const c=this.context,now=c.currentTime;
    // Recover in phase if a stalled frame left the audio clock ahead.
    if(t<this.last||this.last>=0&&Math.abs(now-t-this.epoch)>.16)this.reset();
    if(this.last<0)this.epoch=now-t;
    for(const [at,name,pan,level,rate] of cues){
      if(at>t)break;
      if(at<=this.last)continue;
      const [start,length]=washCuts[name],offset=(t-at)*rate;
      // A late load can join running water, never a backlog of old splashes.
      if(offset>=length-.02||name!=='jet'&&offset>.09)continue;
      const source=c.createBufferSource(),gain=c.createGain(),panner=c.createStereoPanner?.();
      source.buffer=buffer;source.playbackRate.value=rate;
      const low=name==='jet'?c.createBiquadFilter():null;
      if(low){
        low.type='lowpass';low.frequency.value=5300;low.Q.value=.52;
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
    for(const {gain,panner,low,pan,level} of this.active){
      panner?.pan.setTargetAtTime(side*pan,now,.04);
      if(!low)continue;
      // Leave space for the sponge, then open the jets for the rinse.
      const rinse=Math.max(0,Math.min(1,(t-2.39)/.69));
      const sweep=Math.cos((t-.13*pan)*4.3);
      low.frequency.setTargetAtTime(4740+2050*rinse+910*sweep,now,.04);
      gain.gain.setTargetAtTime(level*(.72+.42*rinse+.11*sweep),now,.016);
    }
  }
}
