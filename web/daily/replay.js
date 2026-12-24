import {validGhost} from '../../src/ghost.js';

// Relative simulation time in milliseconds, world coordinates in cm and angles
// in milliradians. Do not copy GPS, inputs, player names or vehicle identifiers.
const scales=[1000,100,100,100,1000,1000,1000];
const limits=[86400000,1e7,1e7,1e7,1e5,1e5,1e5];
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function encodeReplay(record,ms){
  if(!validGhost(record)||Math.round(record.duration*1000)!==ms)return null;
  const rows=[],frames=record.frames;
  const stride=Math.max(2,Math.ceil((frames.length-1)/1799));
  const encode=f=>scales.map((scale,i)=>Math.round(scale*(i>=4?angle(f[i]):f[i])));
  for(let i=0;i<frames.length-1;i+=stride){
    const row=encode(frames[i]);
    if(row[0]<ms&&row[0]>(rows.at(-1)?.[0]??-1))rows.push(row);
  }
  rows.push(encode(frames.at(-1)));
  return decodeReplay(rows,ms)?rows:null;
}

export function decodeReplay(rows,ms){
  if(!Array.isArray(rows)||rows.length<2||rows.length>1800||rows[0]?.[0]!==0||rows.at(-1)?.[0]!==ms)return null;
  let previous=-1;
  const frames=[];
  for(const row of rows){
    if(!Array.isArray(row)||row.length!==7||row[0]<=previous||
      !row.every((v,i)=>Number.isInteger(v)&&Math.abs(v)<=limits[i]))return null;
    previous=row[0];
    frames.push([...row.map((v,i)=>v/scales[i]),0,0,0]);
  }
  const record={version:1,duration:ms/1000,frames};
  return validGhost(record)?record:null;
}

export function rivalsFrom(rows){
  const rivals=new Map();
  if(Array.isArray(rows))for(const r of rows){
    if(![-2,-1,1,2].includes(r?.delta)||!Number.isSafeInteger(r.place)||r.place<1)continue;
    const record=decodeReplay(r.replay,r.ms);
    if(record)rivals.set(r.delta,{delta:r.delta,place:r.place,record});
  }
  return [...rivals.values()];
}
