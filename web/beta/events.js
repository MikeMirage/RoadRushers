// Optional account analytics. Never persist an event, credentials or a queue on disk.
const modes=new Set(['free','cup','league','daily','tournament','other']);
const vehicleOnly=new Set(['car_unlock','welcome_car','garage_open']);
const receiptId=/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
const id=/^[a-zA-Z0-9_-]+$/;
const valid=(value,max)=>typeof value==='string'&&value.length<=max&&id.test(value);
const integer=(value,max)=>Number.isInteger(value)&&value>=1&&value<=max;

// Copy only known fields. In particular never forward a car, course or player object.
function payload(kind,{track,car,mode,ms,position,season,races,tier}){
  if(kind==='pass_progress'||kind==='pass_claim'){
    if(integer(season,3)&&Number.isInteger(races)&&races>=0&&races<=60&&Number.isInteger(tier)&&tier>=0&&tier<=8)
      return {season,races,tier};
    return;
  }
  if(kind==='pack_open')return {};
  if(!valid(car,64))return;
  if(vehicleOnly.has(kind))return {car};
  if(!valid(track,96)||!modes.has(mode))return;
  if(kind==='race_start')return {track,car,mode};
  if(kind!=='race_finish'||!integer(ms,86400000))return;
  return {track,car,mode,ms,...(integer(position,64)?{position}:{})};
}

export function alphaEvents(rpc,doc=globalThis.document,now=()=>performance.now()){
  let consent=null,session=null,revision=0,stopped=false,timer,previous,activeMs,lastInput;

  function disable(){
    consent=session=null;
    clearInterval(timer);
    doc?.removeEventListener('visibilitychange',visibility);
    for(const name of inputEvents)doc?.removeEventListener(name,input,true);
  }

  async function send(kind,fields){
    if(!consent||!fields)return false;
    const current=consent;
    try{
      const result=await rpc('prl_alpha_event',{receipt:current,visit:session,kind,...fields});
      if(result==='off'&&current===consent)disable();
      return result==='ok';
    }catch{return false;} // A lost sample must never interrupt driving or cloud saves.
  }

  const inputEvents=['pointerdown','keydown','touchmove'];
  function accountTime(){
    const t=now();
    if(previous!==null){
      activeMs+=Math.max(0,Math.min(t,lastInput+60000,previous+35000)-previous);
      previous=t;
    }
  }
  function input(){
    const t=now();
    // Discard any idle gap without inspecting keystrokes or pointer coordinates.
    if(previous!==null&&t-lastInput>60000)accountTime();
    lastInput=t;
  }
  function pulse(){
    accountTime();
    const ms=Math.min(Math.floor(activeMs),35000);
    activeMs=0;
    if(ms>0)void send('active',{ms});
  }
  function visibility(){
    if(doc.hidden){
      pulse();
      previous=null;
    }else previous=lastInput=now();
  }

  function enable(token){
    if(token===consent)return;
    disable();
    if(!token)return;
    session=crypto.randomUUID();
    consent=token;
    activeMs=0;
    lastInput=now();
    previous=doc?.hidden?null:lastInput;
    doc?.addEventListener('visibilitychange',visibility);
    for(const name of inputEvents)doc?.addEventListener(name,input,{capture:true,passive:true});
    timer=setInterval(pulse,30000);
    void send('session_start',{});
  }

  // Reset immediately when opting out. Ignore responses predating logout or a new choice.
  async function preference(choice){
    if(stopped)return false;
    const request=++revision;
    if(choice===false)disable();
    const token=await rpc('prl_alpha_consent',{choice});
    if(request!==revision||stopped)return Boolean(consent);
    if((token!==null&&(typeof token!=='string'||!receiptId.test(token)))||
       (choice!==null&&choice!==Boolean(token))){
      disable();
      throw Error('Consent not confirmed');
    }
    enable(token);
    return Boolean(consent);
  }
  return {
    load:()=>preference(null),
    get enabled(){return Boolean(consent);},
    setEnabled(value){
      if(typeof value!=='boolean')throw TypeError('Expected boolean consent');
      return preference(value);
    },
    track(kind,data={}){return send(kind,payload(kind,data??{}));},
    stop(){stopped=true;disable();}
  };
}
