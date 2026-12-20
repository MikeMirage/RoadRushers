import {lines} from './announcer-lines.js';

const bank=new URL('./race-announcer.mp3',import.meta.url);
export function finishCall({position,elapsed,winner,qualifying=false,field=0}={}){
  if(qualifying||!Number.isInteger(position)||position<1||position>field)return 'finish';
  if(position===1)return field>=4?'first':'win';
  if(position===2){
    if(winner>0&&winner===elapsed)return 'photo';
    if(Number.isFinite(winner)&&winner>0&&elapsed>winner&&elapsed-winner<1)return 'close';
    return field===2?'next':'second';
  }
  return position===3?'third':position===field?'next':'finish';
}

// Gates use the live player's verified lap tracker, never camera or replay time.
export class RaceRadio {
  constructor(audio){
    this.audio=audio;
    this.reset();
  }
  reset(){
    this.stop();
    this.called=new Set();
    this.after=0;
    this.wear=0;
  }
  load(){
    if(this.buffer||this.loading)return;
    const context=this.audio.context;
    this.loading=fetch(bank).then(r=>r.ok?r.arrayBuffer():null)
      .then(bytes=>bytes&&context.decodeAudioData(bytes))
      .then(clip=>{this.buffer=clip;})
      .catch(()=>{}).finally(()=>{this.loading=null;});
  }
  stop(){
    if(this.voice){this.voice.stop();this.voice=null;}
  }
  say(key,delay=0){
    const {context:c,voiceBus,options,enabled,hidden}=this.audio;
    if(!enabled||hidden||!options.masterVolume||!options.voiceVolume||!voiceBus||!this.buffer)return;
    this.stop();
    const [from,length]=lines[key];
    const src=c.createBufferSource();
    src.buffer=this.buffer;src.connect(voiceBus);
    this.voice=src;
    src.onended=()=>{src.disconnect();if(this.voice===src)this.voice=null;};
    src.start(c.currentTime+delay,from,length);
  }
  update(race){
    const {elapsed,player,lapCount}=race;
    const {absolute,completed,wrongWay}=player.tracker;
    const wear=player.drive.wear?.total||0;
    const delta=wear-this.wear;
    this.wear=wear;
    if(elapsed<5||elapsed<this.after||race.finished||race.qualifying||wrongWay)return;
    let call;
    if(absolute>=lapCount-.14&&absolute<lapCount-.055)call='almost';
    else if(absolute<lapCount-.18){
      if(delta>0&&wear>=.82)call='damage';
      else if(delta>=.16)call='careful';
      else if(lapCount>1&&completed===lapCount-1&&absolute-completed<.07)call='last';
    }
    if(!call||this.called.has(call))return;
    this.called.add(call);
    this.after=elapsed+8;
    this.say(call);
  }
}
