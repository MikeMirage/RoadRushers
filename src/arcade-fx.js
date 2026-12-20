// One input family per action. A routing button must not also fire the generic click.
export function menuCue(button){
  if(!button||button.disabled||button.closest('#touch-steering,[data-buy-pack],[data-pack],.pack-cinema'))return;
  const d=button.dataset;
  const action=d.action||d.raceAction||d.editorAction||d.result||d.kit||d.shop||d.envAction||d.env||d.playAction||d.welcome||d.film;
  if(button.tagName==='SUMMARY')return button.parentElement.open?'back':'open';
  if(/close|back|cancel|dismiss|exit|end-session/.test((button.id+' '+Object.keys(d).join(' ')).toLowerCase())||
    ['back','close','close-garage','hub','cancel-place','families','home','later','done','exit','summary'].includes(action))return 'back';
  if(button.matches('[data-journey-nav],[role=tab],[data-league-page],[data-tab],[data-preferences-tab]'))return 'switch';
  if(button.matches('[data-welcome=upgrade],[data-economy-upgrade],[data-shop-link],[aria-haspopup],[data-open-driver],[data-shop=custom],[data-shop=upgrade],[data-dev-shop],[data-bay-key],#dev-car,#pause-btn')||
    /open|settings|preferences|garage/.test((button.id+' '+Object.keys(d).join(' ')).toLowerCase()))return 'open';
  if(button.matches('[aria-pressed],[role=switch],[role=option],[data-option]'))return 'select';
  return 'confirm';
}

// Short local transients and pitched sweeps. Render only on first use, then
// play a single cached buffer at each event, including the first offline tap.
export function arcadeSample(rate,kind){
  const seconds={open:.22,back:.17,switch:.19,select:.085,confirm:.16,navigate:.06,
    lights:.135,horn:.54,finish:.73,victory:1.1,confetti:.63,slide:.45}[kind];
  if(!seconds)return;
  const pcm=new Float32Array(Math.ceil(seconds*rate));
  let seed=2738;
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648)-1;
  function note(start,length,freq,end,amp,brass=false){
    let phase=0;
    const begin=Math.round(rate*start),last=Math.min(pcm.length,Math.ceil(rate*(length+start)));
    for(let i=begin;i<last;i++){
      const t=(i-begin)/rate,x=t/length;
      phase+=2*Math.PI*(freq+(end-freq)*x+(brass?-13*Math.exp(-t*65):0))/rate;
      const env=Math.min(1,t/(brass ? .016 : .003))*(brass?Math.min(1,(1-x)*4):Math.exp(-5*x));
      const a=Math.sin(phase);
      pcm[i]+=amp*env*(brass?Math.tanh(a+.57*Math.sin(2*phase)+.37*Math.sin(3*phase)+.13*Math.sin(5*phase)):a);
    }
  }
  function rush(start,length,amp,reverse=false,pop=false){
    let low=0,body=0;
    for(let i=0;i<length*rate;i++){
      const x=i/(length*rate),pos=reverse?1-x:x;
      low+=(noise()-low)*(.045+.64*pos*pos);
      body+=.04*(low-body);
      const env=pop?Math.exp(-7*x):Math.sin(x*Math.PI)**2;
      pcm[i+Math.floor(start*rate)]+=amp*env*(low-body);
    }
  }
  if(['open','back','switch'].includes(kind)){
    const back=kind==='back';
    rush(0,seconds,.49,back);
    note(.008,.11,back?820:485,back?296:1060,.105);
    if(!back)note(.072,.105,1140,940,.08);
  }else if(kind==='select'||kind==='navigate'||kind==='confirm'){
    note(0,.051,1490,560,.24);rush(0,.044,.36,true,true);
    if(kind==='confirm')note(.044,.11,852,1190,.17);
  }else if(kind==='lights'){
    note(0,.09,682,660,.31);rush(0,.047,.7,true,true);
  }else if(kind==='horn'){
    for(const f of [392,493.88,587.33])note(0,.39,f,f+4,.22,true);
    rush(.02,.49,.24);
  }else if(kind==='finish'||kind==='victory'){
    rush(0,.34,.44);note(0,.28,246,1270,.36);
    const win=kind==='victory';
    (win?[392,494,587,784,988]:[440,554,659,880]).forEach((f,i,notes)=>{
      const at=.055+i*.082,last=i===notes.length-1;
      note(at,last ? .33 : .137,f,f,.22,win);
      note(at+.033,last ? .29 : .108,f*1.5,f*1.5,.11);
    });
  }else if(kind==='confetti'){
    for(const at of [0,.109]){
      note(at,.134,179,44,.49);rush(at,.175,.96,true,true);
      for(let i=0;i<36;i++)rush(at+.025+Math.abs(noise())*.41,.047,.13,true,true);
    }
  }else if(kind==='slide'){
    rush(0,.44,.38,true);note(.013,.34,940,610,.056);
  }
  let peak=1;
  for(const sample of pcm)peak=Math.max(peak,Math.abs(sample));
  if(peak>1)for(let i=0;i<pcm.length;i++)pcm[i]/=peak;
  return pcm;
}

export function arcadeHit(audio,kind,volume,bus=audio.fxBus){
  const c=audio.context;
  if(!c?.createBuffer||!bus)return;
  const key='arcade/'+kind;
  if(!audio.buffers.has(key)){
    const pcm=arcadeSample(c.sampleRate,kind);
    if(!pcm)return;
    const buffer=c.createBuffer(1,pcm.length,c.sampleRate);
    buffer.getChannelData(0).set(pcm);
    audio.buffers.set(key,buffer);
  }
  audio.oneShot(key,volume,bus);
}
