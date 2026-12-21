import test from 'node:test';
import assert from 'node:assert/strict';
import {copyFrame,videoRecorder} from '../src/ar-capture.js';

test('AR keeps the whole frame at a fixed video size across orientation changes',()=>{
  const source={width:1200,height:600},canvas={width:600,height:1200};
  const calls=[];
  copyFrame(source,{canvas,fillRect(...rect){calls.push(rect);},drawImage(...args){calls.push(args);}});
  assert.deepEqual(calls,[[0,0,600,1200],[source,0,450,600,300]]);
});

test('AR records the game mix, releasing only the recording tracks on stop or encoder failure',t=>{
  const stopped=[],disconnected=[],files=[];
  const video={stop:()=>stopped.push('video')},mix={stop:()=>stopped.push('mix')};
  const destination={stream:{getAudioTracks:()=>[mix]}};
  const audio={enabled:true,master:{connect:d=>assert.equal(d,destination),disconnect:d=>disconnected.push(d)},
    context:{state:'running',createMediaStreamDestination:()=>destination}};
  class Canvas{
    getContext(){return {canvas:this,fillRect(){},drawImage(){}};}
    captureStream(){
      const tracks=[video];
      return {addTrack:track=>tracks.push(track),getTracks:()=>tracks};
    }
  }
  let fail=false;
  class Recorder{
    static isTypeSupported(type){return type.startsWith('video/mp4');}
    start(){if(fail)throw Error('encoder');this.state='recording';}
    stop(){this.state='inactive';this.ondataavailable({data:new Blob(['video'])});this.onstop();}
  }
  for(const [key,value] of Object.entries({document:{createElement:()=>new Canvas()},HTMLCanvasElement:Canvas,MediaRecorder:Recorder})){
    const original=Object.getOwnPropertyDescriptor(globalThis,key);
    t.after(()=>original?Object.defineProperty(globalThis,key,original):delete globalThis[key]);
    globalThis[key]=value;
  }
  const record=()=>videoRecorder({width:585,height:1266},audio,file=>files.push(file),assert.fail);
  const take=record();
  take.frame();take.stop();take.stop();
  assert.equal(files.length,1);
  assert.equal(files[0].type,'video/mp4');
  fail=true;
  assert.throws(record,/encoder/);
  assert.deepEqual(stopped,['video','mix','video','mix']);
  assert.deepEqual(disconnected,[destination,destination]);
});
