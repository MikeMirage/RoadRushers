// Run offline with node scripts/bake-mallorca-clouds.mjs. No network, renderer or
// native libraries needed. A 360-degree bank of cumuli in optical depth space.
// RGB stores coverage and the two opposed, self-shadowed sun responses. At
// runtime the lighting, opacity, wind and altitude vary with the storm front.
import {deflateSync,crc32} from 'node:zlib';
import {mkdirSync,writeFileSync} from 'node:fs';
const W=2560,H=320,D=112,plane=W*D;
const volume=new Uint8Array(W*H*D);
let seed=3727;
function rnd(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296;}
const table=Float32Array.from({length:65536},()=>rnd()-.5);
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const clamp=x=>Math.min(1,Math.max(0,x));
function noise(x,y,z){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
  const u=smooth(x-i),v=smooth(y-j),w=smooth(z-k);
  const l=i+j*137+k*1579;
  return mix(mix(mix(table[l&65535],table[l+1&65535],u),
    mix(table[l+137&65535],table[l+138&65535],u),v),
    mix(mix(table[l+1579&65535],table[l+1580&65535],u),
    mix(table[l+1716&65535],table[l+1717&65535],u),v),w);
}
// Each cell is a stack of thermals and smaller turbulent lobes, with a
// common condensation floor. Include a clear patch for the cape at dusk.
function lobe(x,y,z,rx,ry,rz){
  for(let h=Math.max(0,Math.floor(y-ry));h<Math.min(H,y+ry);h++){
    const t=1-((h-y)/ry)**2;
    if(t<0)continue;
    for(let d=Math.max(0,Math.floor(z-rz));d<Math.min(D,z+rz);d++){
      const r=t-((d-z)/rz)**2;
      if(r<=0)continue;
      const w=Math.sqrt(r)*rx;
      for(let p=Math.ceil(x-w);p<x+w;p++){
        const index=h*plane+d*W+(p+W)%W;
        volume[index]=Math.max(volume[index],Math.floor(255*(r-((p-x)/rx)**2)));
      }
    }
  }
}
function cloud(mid,base,span,rise){
  const count=6+Math.ceil(span*.064);
  for(let j=0;j<count;j++){
    const t=j/count*2-1;
    const x=mid+t*span*.52,z=32+rnd()*49;
    const ht=(.25+.75*(1-t*t))*(.62+.45*rnd())*rise;
    const y=base+ht*.5,r=Math.max(6,Math.min(span*.31,ht*.64));
    lobe(x,y,z,r*1.35,ht*.61,r);
    for(let k=0;k<6;k++){
      const q=r*(.23+.47*rnd()),a=rnd()*Math.PI;
      lobe(x+r*Math.cos(a),y+ht*(.41*Math.sin(a)+.23*rnd()-.11),z-r*(rnd()-.08),q,q*(.66+rnd()*.45),q);
    }
  }
}
for(const cell of [
  [40,23,201,44],[261,38,254,134],[495,36,86,27],[550,26,133,36],
  [822,20,290,79],[1081,35,137,109],[1185,49,88,31],[1418,60,247,106],
  [1577,54,146,73],[1677,22,96,37],[1952,40,345,162],[2272,22,209,42],[2365,25,137,77]
])cloud(...cell);
for(let i=0;i<29;i++)cloud(rnd()*W,7+rnd()*16,28+rnd()*120,5+rnd()*16);

// Erode with a warped field, then sweep the light down through the volume.
// Retain only two slices of incident radiance, independent of sky height.
let left=new Float32Array(plane).fill(1),right=left.slice(),l1=left.slice(),r1=left.slice();
const raw=Buffer.alloc((W*3+1)*H);
for(let y=H-1;y>=0;y--){
  const row=y*plane;
  for(let z=0;z<D;z++)for(let x=0;x<W;x++){
    const i=z*W+x;
    let density=volume[row+i]/255;
    if(density>0){
      const a=x/29,b=y/23,c=z/23;
      const warp=noise(a,b,c);
      const billow=noise(2*a+warp,2*b+warp,2*c);
      const n=warp+.56*billow+.28*noise(4.5*a,4.5*b,4.5*c)+.13*noise(10.6*a,10.6*b,10.6*c);
      density=smooth(clamp((density+.83*n-.28)*2.14))*.143;
      volume[row+i]=Math.round(density*255);
    }
    const beam=1-.85*density;
    const prev=z?i-W:i;
    const west=x?prev-1:prev+W-1,east=x+1<W?prev+1:prev+1-W;
    l1[i]=beam*(.24*left[prev]+.62*left[west]+.14*left[i]);
    r1[i]=beam*(.24*right[prev]+.62*right[east]+.14*right[i]);
  }
  [left,l1]=[l1,left];[right,r1]=[r1,right];
  let cursor=(H-1-y)*(3*W+1);
  raw[cursor++]=1; // PNG Sub predictor
  let R=0,G=0,B=0;
  for(let x=0;x<W;x++){
    let t=1,l=0,r=0;
    for(let i=x;i<plane&&t>.005;i+=W){
      const d=volume[row+i]/255;
      l+=t*d*left[i];r+=t*d*right[i];t*=1-d;
    }
    const q=Math.round((1-t)*255),g=Math.round(l*255),b=Math.round(r*255);
    raw[cursor++]=q-R;raw[cursor++]=g-G;raw[cursor++]=b-B;
    R=q;G=g;B=b;
  }
}
function chunk(type,data){
  const block=Buffer.alloc(12+data.length);
  block.writeUInt32BE(data.length,0);block.write(type,4);
  data.copy(block,8);block.writeUInt32BE(crc32(block.subarray(4,-4)),block.length-4);
  return block;
}
const header=Buffer.alloc(13);
header.writeUInt32BE(W);header.writeUInt32BE(H,4);header[8]=8;header[9]=2;
const folder=new URL('../public/assets/prl/mallorca/',import.meta.url);
mkdirSync(folder,{recursive:true});
writeFileSync(new URL('cumulus.png',folder),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',header),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));
