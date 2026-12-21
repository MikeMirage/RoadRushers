import * as T from 'three';
import {markPlayerOccluder} from './local-occlusion.js';

const v=(x,y,z)=>new T.Vector3(x,y,z);
const tone=(color,k=1)=>new T.Color(color).multiplyScalar(k);
const {sin,cos,PI}=Math;

// Four seamless channels for mineral grain, changing patch sizes and
// rain streaks. Share the same mip chain across the masonry and valley.
let grain;
function textureData(){
  let key=336;
  const random=()=>((key=Math.imul(key,1664525)+1013904223|0)>>>0)/4294967296;
  const field=Float32Array.from({length:256*256},random);
  const s=t=>t*t*(3-2*t);
  const lerp=(a,b,t)=>a+(b-a)*t;
  function noise(x,y,cols,rows){
    const u=x*cols/256,w=y*rows/256,i=Math.floor(u),j=Math.floor(w);
    const a=s(u-i),b=s(w-j);
    const cell=(p,q)=>field[((p%cols)<<8)+(q%rows)];
    return lerp(lerp(cell(i,j),cell(i+1,j),a),lerp(cell(i,j+1),cell(i+1,j+1),a),b);
  }
  const bytes=new Uint8Array(256*256*4);
  for(let i=0;i<65536;i++){
    const x=i&255,y=i>>8;
    const a=noise(x,y,8,8),b=noise(x,y,17,17),c=noise(x,y,31,31),d=noise(x,y,67,67);
    bytes[i*4]=255*(.71*field[i]+.29*d);
    bytes[i*4+1]=255*(.36*a+.31*b+.21*c+.12*d);
    bytes[i*4+2]=255*(.37*noise(x,y,64,4)+.42*noise(x,y,27,6)+.21*d);
    bytes[i*4+3]=255*(.19*b+.27*c+.33*d+.21*field[i]);
  }
  return bytes;
}

export function mottling(){
  const map=new T.DataTexture(grain??=textureData(),256,256);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

function material(map){
  const mat=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide});
  mat.addEventListener('dispose',()=>map.dispose());
  mat.customProgramCacheKey=()=>'tramuntana-pont';
  mat.onBeforeCompile=s=>{
    s.vertexShader='attribute vec4 portal; varying vec4 wall;\n'+s.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nwall=portal;');
    s.fragmentShader='varying vec4 wall;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=wall.xyz;
      float y=p.y;
      vec2 coord=vMapUv;
      vec4 grit=texture2D(map,coord*.143);
      float age=.57*grit.g+.22*grit.r+.21*grit.a;
      float bright=1.+(grit.r-.5)*.34+(grit.g-.5)*.57;
      if(wall.w<.5||wall.w>1.5){
        vec2 cell=coord*vec2(.94,2.13);
        cell.x+=.5*mod(floor(cell.y),2.);
        float hue=fract(dot(floor(cell),vec2(.67812,.79945)));
        vec2 edge=abs(fract(cell)-.5);
        vec2 px=max(fwidth(cell),vec2(.01));
        vec2 line=smoothstep(.466-px,.513+px,edge);
        bright*=1.+.12*(hue-.5)-.29*max(line.x,line.y)*(1.-smoothstep(.25,.64,px.y));
      }
      vec3 color=diffuseColor.rgb*bright;
      if(wall.w<1.5){
        float damp=.79*smoothstep(5.5,8.6,y)+.87*(1.-smoothstep(.36,3.81,y));
        float joint=.096*step(.5,wall.w)*smoothstep(5.7,7.6,y);
        float moss=smoothstep(.665,.82,age+.22*damp+joint+.42*(grit.b-.5));
        float trail=smoothstep(.53,.81,grit.b+.17*damp+.19*(grit.r-.5));
        color*=.63-.37*damp*trail;
        color=mix(color,vec3(.021,.029,.003)*(.54+1.31*grit.r),moss*.94);
      }else{
        // Six lamps are spaced 4.60 m apart along each haunch.
        float hz=mod(p.z-.2,4.6)-2.3;
        vec2 xy=vec2(abs(p.x)-6.84,p.y-3.16);
        float d=dot(xy,xy)+hz*hz;
        float pool=1./(.71+.69*d);
        float along=1.-smoothstep(.12,4.,min(p.z,28.-p.z));
        float mouth=1.-smoothstep(.0,1.01,abs(p.x)/7.16);
        color*=.62;
        color+=vec3(.64,.224,.033)*pool;
        color+=vec3(.078,.027,.003)*(.42+.58*mouth);
        color=mix(color,color*1.13+vec3(.035,.024,.012),along);
      }
      diffuseColor.rgb=color;
    `).replace('#include <map_fragment>','');
  };
  return mat;
}

// Continuous elliptical soffit and individually bevelled voussoirs. The
// crown, keystone and coping participate in the existing camera cutaway.
export function stoneBridge(kit,m,half,span,map){
  const origin=kit.c.at(m/kit.c.length);
  const positions=[],rgb=[],uv=[],portal=[];
  let kind=0;
  function vertex(p,color){
    positions.push(origin.x+p.x,origin.y+p.y,origin.z+p.z);
    rgb.push(color.r,color.g,color.b);
    portal.push(p.x,p.y,p.z,kind);
    uv.push(kind<2?p.x:p.z,kind===3?p.x:p.y);
  }
  function quad(a,b,c,d,A,B=A){
    vertex(a,A);vertex(b,A);vertex(c,B);
    vertex(a,A);vertex(c,B);vertex(d,B);
  }
  const spring=4.16;
  const arc=(a,r,z)=>v((half+r)*cos(a),spring+(3.24+r)*sin(a),z);
  const signs=[-1,1];
  const n=23;
  kind=2;
  for(const side of signs){
    const wall=(y,z)=>v(side*(half-.044),y,z);
    quad(wall(0,0),wall(0,span),wall(spring,span),wall(spring,0),tone(0x78462c),tone(0x9d6735));
  }
  kind=3;
  for(let i=0;i<n;i++){
    const a=i*PI/n,b=a+PI/n,lift=.92+.13*cos(a*5);
    quad(arc(a,0,-.17),arc(a,0,span+.17),arc(b,0,span+.17),arc(b,0,-.17),
      tone(0x956034,lift-.37*sin(a)),tone(0x956034,lift-.37*sin(b)));
  }
  for(const face of signs){
    const depth=d=>face===-1?-d:span+d;
    const block=(x,y,w,h,d,color)=>{
      const front=(q,r)=>v(q,r,depth(d));
      const a=front(x,y),b=front(x+w,y),c=front(x+w,y+h),e=front(x,y+h);
      const dark=color.clone().multiplyScalar(.56);
      const bevel=.039;
      const inset=(q,r)=>v(q,r,depth(d+.055));
      const f=inset(x+bevel,y+bevel),g=inset(x+w-bevel,y+bevel);
      const k=inset(x+w-bevel,y+h-bevel),l=inset(x+bevel,y+h-bevel);
      quad(a,b,g,f,dark);quad(b,c,k,g,dark);
      quad(c,e,l,k,color);quad(e,a,f,l,dark);
      quad(f,g,k,l,color);
      for(const q of [x,x+w])quad(v(q,y,depth(.09)),front(q,y),front(q,y+h),
        v(q,y+h,depth(.09)),dark);
    };
    for(let i=0;i<n;i++){
      const a=i*PI/n,b=(i+1)*PI/n;
      const u=arc(a,0,depth(.17)),w=arc(b,0,depth(.17));
      kind=0;
      quad(u,w,v(w.x,8.77,w.z),v(u.x,8.77,u.z),tone(0x896851),tone(0x624e44));
      const wedge=(angle,r,d)=>arc(angle,r,depth(d));
      const key=i===11;
      const l=a+.003,r=b-.003;
      const high=key?.63:.52,low=key?-.47:-.31,d=key?.906:.819;
      const color=tone([0xc2ae94,0xa89785,0xb09f84,0xbba992][i%4],key?1.19:1);
      const edge=tone(0x53463a);
      const outerA=wedge(l,high,d),outerB=wedge(r,high,d);
      const innerA=wedge(l,low,d),innerB=wedge(r,low,d);
      kind=1;
      quad(wedge(a,-.26,.49),wedge(b,-.26,.49),wedge(b,.54,.49),wedge(a,.54,.49),edge);
      quad(innerA,innerB,outerB,outerA,color);
      quad(wedge(l,low,.14),wedge(r,low,.14),innerB,innerA,tone(0x955f33),tone(0x5d442e));
      quad(wedge(l,high,.14),wedge(r,high,.14),outerB,outerA,edge);
      for(const a of [l,r])quad(wedge(a,low,.15),wedge(a,low,d),wedge(a,high,d),wedge(a,high,.15),edge);
      const inset=key?.011:.007;
      quad(innerA,innerB,wedge(r,low+.047,d+.019),wedge(l,low+.047,d+.019),edge);
      quad(outerA,outerB,wedge(r,high-.05,d+.019),wedge(l,high-.05,d+.019),edge);
      for(const [u,q] of [[l,l+inset],[r,r-inset]])
        quad(wedge(u,low,d),wedge(u,high,d),wedge(q,high,d+.027),wedge(q,low,d+.027),edge);
    }
    for(const side of signs){
      kind=0;
      const p=(x,y,z)=>v(side*(half+x),y,depth(z));
      quad(p(-.01,0,.16),p(11,0,.16),p(11,8.76,.16),p(-.01,8.76,.16),tone(0x594538),tone(0x936e53));
      const x=side*half;
      kind=1;
      for(let i=0;i<8;i++){
        const w=i%2?1.25:1.06;
        const color=tone(i%2?0x9f927f:0xc5b299,.67+.047*i);
        block(x-side*.082,i*.5,side*w,.48,.69,color);
      }
      block(x-side*.19,3.98,1.56*side,.25,.81,tone(0xb39d7e));
      for(let i=0;i<15;i++){
        const w=i%2?.82:.57;
        block(x+side*1.98,.58*i,w*side,.561,.52,tone(0x9c836a));
      }
    }
    kind=1;
    for(let j=-11;j<=11;j++)
      block(j*1.59-.788,8.43,1.56,.348,.856,tone(0xb8aa90,.85+.15*sin(j*2.26)));
  }
  const g=new T.BufferGeometry();
  for(const [name,values,size] of [['position',positions,3],['color',rgb,3],['uv',uv,2],['portal',portal,4]])
    g.setAttribute(name,new T.Float32BufferAttribute(values,size));
  const mesh=new T.Mesh(g,material(map));
  mesh.castShadow=true;
  mesh.name='tramuntana-pont-dovelles';
  markPlayerOccluder(mesh);
  kit.distant(mesh,250);
}
