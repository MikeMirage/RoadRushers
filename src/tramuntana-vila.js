import * as T from 'three';
import {surface} from './tramuntana-relleu.js';
import {canopy} from './tramuntana-olivar.js';

const {smoothstep}=T.MathUtils;
const {sin,cos}=Math;
const v=(x,y,z)=>new T.Vector3(x,y,z);
const hue=(hex,k=1)=>new T.Color(hex).multiplyScalar(k);
const signs=[-1,1];

// A low spur in the bend of the valley. Local X points west, towards the
// orchards. Both ends sink under the terrain before reaching the next road.
function ground(x,z){
  const crown=26+10*smoothstep(x,4,44)+1.8*sin(.054*x+.011*z);
  const south=smoothstep(z,87,140),north=1-smoothstep(z,179,250);
  const sides=smoothstep(x,-8,5)*(1-smoothstep(x,96,155));
  const rough=1.1*sin(.36*x+.42*z)+.61*sin(.7*x-.53*z);
  return -5+(crown+5+rough)*south*north*sides;
}

function orchardHill(mesh){
  const rows=44;
  const dark=hue(0x283522),sun=hue(0x918346);
  let last;
  for(let i=0;i<=rows;i++){
    const row=[];
    for(let j=0;j<=rows;j++){
      const x=-9+166*j/rows+.37*sin(i*4.3+j),z=80+173*i/rows+.51*sin(.83*j+1.63*i);
      const p=v(x,ground(x,z),z);
      row.push(p);
      if(i&&j){
        const t=.49+.31*sin(.22*x+.13*z)+.17*cos(x*.61-z*.32);
        const shade=dark.clone().lerp(sun,t);
        mesh.tri(last[j-1],row[j-1],last[j],shade);
        mesh.tri(last[j],row[j-1],p,shade.clone().multiplyScalar(.87));
      }
    }
    last=row;
  }
}

function house(mesh,x,z,h,w,d,angle,seed,tower=false){
  const a=cos(angle),b=sin(angle);
  const q=(u,y,t)=>v(x+u*a+t*b,h+y,z+t*a-u*b);
  const roof=tower?1.24:1.12+.65*sin(seed);
  const deep=h+2;
  const stucco=[0xcbae8b,0x8e7565,0xc3a784,0xe0bf98,0x968274];
  const tile=hue(0xaf6038,.86+.12*sin(seed));
  const wall=hue(stucco[seed%5]),edge=hue(0xf1cfa4);
  const shutter=hue(seed%3===1?0x214736:0x1e4035);
  const voidColor=hue(0x29232a),wood=hue(0x603017);
  function opening(u,y,t,width,height,along){
    const frame=(shift,top,offset)=>along?q(u+shift,top,t+offset):q(u+offset,top,t+shift);
    const left=-width*.5,right=-left;
    const panel=(l,r,base,cap,offset,tone)=>{
      mesh.quad(frame(l,base,offset),frame(r,base,offset),frame(r,cap,offset),frame(l,cap,offset),tone);
    };
    panel(left-.16,right+.16,y-.13,y+height+.13,-.038,edge);
    panel(left,right,y,y+height,-.091,voidColor);
    if(tower){
      const mid=frame(0,y+height,-.094);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
        mesh.tri(mid,frame(right*cos(a),y+height+right*sin(a),-.092),
          frame(right*cos(b),y+height+right*sin(b),-.092),voidColor);
      }
    }else{
      panel(left-.41,left+.16,y,y+height,-.137,shutter);
      panel(right-.12,right+.41,y,y+height,-.137,shutter);
      panel(left-.15,right+.15,y-.18,y,-.19,edge);
    }
  }
  for(const side of signs){
    const ex=side*w,ez=side*d;
    const front=wall.clone().multiplyScalar(side===-1?.46:.62);
    const lit=wall.clone().multiplyScalar(side===-1?1.21:.62);
    // Front gable, side wall, projecting barrel tiles and a shaded soffit.
    mesh.quad(q(-w,-deep,ez),q(w,-deep,ez),q(w,0,ez),q(-w,0,ez),front);
    mesh.tri(q(-w,0,ez),q(w,0,ez),q(0,roof,ez),front);
    mesh.quad(q(ex,-deep,-d),q(ex,-deep,d),q(ex,0,d),q(ex,0,-d),lit);
    const e=ex+side*.29;
    mesh.quad(q(e,0,-d-.34),q(e,0,d+.34),q(0,roof,d+.34),q(0,roof,-d-.34),tile);
    mesh.quad(q(e,0,-d-.34),q(e,0,d+.34),q(e,-.21,d+.34),q(e,-.21,-d-.34),wood);
    mesh.quad(q(0,roof,-d-.34),q(e,0,-d-.34),q(e,-.22,-d-.34),q(0,roof-.22,-d-.34),edge);
  }
  if(tower){
    for(const k of signs){
      opening(k*.99,-3.5,-d,1.27,2.03,true);
      opening(-w,-3.5,k*.99,1.21,2.03,false);
      const l=k>0?-.11:-4;
      mesh.quad(q(-w-.11,l,-d-.06),q(w+.11,l,-d-.06),q(w+.11,l-.23,-d-.06),
        q(-w-.11,l-.23,-d-.06),edge);
    }
    // Iron cross and weather vane.
    for(const [width,y,h] of [[.075,roof,2.31],[.64,roof+1.43,.12]])
      mesh.quad(q(-width,y,0),q(width,y,0),q(width,y+h,0),q(-width,y+h,0),voidColor);
  }else{
    for(const j of [0,1]){
      const y=-3.11-3.19*j;
      for(const k of signs)opening(k*w*.47,y,-d,.94,1.77,true);
      for(const k of signs)opening(-w,y,k*d*.45,.91,1.79,false);
    }
    const t=d*.49;
    const chimney=(u,y,t)=>q(u+w*.37,y,t);
    for(const [r,h,y,color] of [[.32,1.76,.34,wall],[.44,.18,2.1,tile]]){
      mesh.quad(chimney(-r,y,t-r),chimney(r,y,t-r),chimney(r,y+h,t-r),chimney(-r,y+h,t-r),color);
      mesh.quad(chimney(-r,y,t-r),chimney(-r,y,t+r),chimney(-r,y+h,t+r),chimney(-r,y+h,t-r),color);
    }
  }
}

const citrus=[0x222e17,0x35461e,0x72793d,0xbdab4d];
const evergreen=[0x151c16,0x192a1c,0x344b28,0x68703b];
const olive=[0x2c372b,0x455543,0x7a885d,0xa4a678];

function trees(mesh){
  for(const [x,z,h] of [[5,145,11],[15,152,15],[29,160,11],[53,157,16],[68,147,18],
    [73,149,15],[81,142,13],[90,128,14],[102,138,15],[118,163,17]]){
    const p=v(x,ground(x,z)+h*.44,z);
    canopy(mesh,p,1.89,h*.75,x,evergreen);
    canopy(mesh,p.clone().add(v(-1,-1,1)),1.46,h*.49,x+.4,evergreen,5);
  }
  // Irregular lines of citrus, punctuated by taller olives and cypresses.
  for(let i=0;i<5;i++)for(let j=0;j<20;j++){
    const x=2+j*4.78+1.14*sin(i+j),z=106+i*6.14+1.64*cos(j*4.2+i);
    const h=ground(x,z);
    if(h<1)continue;
    const seed=7.3*j+3.94*i;
    const tree=v(x,h+1.83,z);
    const w=3.2+.54*sin(seed);
    canopy(mesh,tree,w,3+.76*cos(seed),seed,i%3?citrus:olive,5);
    if(i<2||i%3===0)continue;
    for(let k=0;k<7;k++){
      const u=sin(k*2.42+seed),r=.164+.04*sin(k+seed);
      const p=tree.clone().add(v(u*w*.68,.72+1.45*sin(k*1.22+seed),-.92*w+.19*u*u));
      mesh.tri(p.clone().add(v(-r,-r,0)),p.clone().add(v(r,-r,0)),p.clone().add(v(0,r,0)),
        hue(k%3?0xf99518:0xffbe32));
    }
  }
  for(let i=0;i<46;i++){
    const x=87+23*sin(2.21*i),z=121+1.41*i,r=4.1+sin(i*1.17);
    canopy(mesh,v(x,ground(x,z)+2,z),r,1.28*r,i,i%3?olive:evergreen,5);
  }
}

function plaster(map){
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false});
  mat.customProgramCacheKey=()=>'tramuntana-vila';
  mat.onBeforeCompile=s=>{
    s.uniforms.stain={value:map};
    s.vertexShader='varying vec3 facade;\n'+s.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nfacade=position;');
    s.fragmentShader='uniform sampler2D stain; varying vec3 facade;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 st=vec2(facade.x+.57*facade.z,facade.y-.28*facade.z);
      vec4 grit=texture2D(stain,st*.051);
      float tone=.72*(grit.g-.5)+.52*(grit.a-.5)+.29*(grit.r-.5);
      float haze=smoothstep(67.,317.,length(facade-cameraPosition));
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.+tone),vec3(.124,.204,.248),haze*.59);
    `);
  };
  return mat;
}

// Deià appears between the descending rows of olives. A folded shoulder
// rises behind the inlet, then flattens into short stone-walled plots.
function deia(kit,material){
  const mesh=surface(p=>v(p.x-39+43*smoothstep(p.z,1660,1710),p.y*.88,1584+.52*(p.z-1647)));
  const ground=(x,z)=>{
    const south=smoothstep(z,1474,1630),end=1-smoothstep(z,1669,1752);
    const sides=smoothstep(x,49,102)*(1-smoothstep(x,119,185));
    const rough=2.5*sin(.073*x+.072*z)+.92*cos(.37*x-.24*z);
    return -5+south*end*sides*(48+rough+6*sin(.077*z));
  };
  const stone=hue(0xc7ae8a),moss=hue(0x48472b);
  let last;
  for(let i=0;i<=30;i++){
    const row=[];
    for(let j=0;j<=17;j++){
      const x=49+j*8,z=1474+i*9.3+2*cos(.9*j+.23*i),h=ground(x,z);
      const p=v(x,h,z);
      row.push(p);
      if(i&&j){
        const field=hue(j%3===1?0x686541:0x76713c,.89+.27*cos(j*2.16+i*.79));
        mesh.tri(last[j-1],row[j-1],last[j],moss,field,field);
        mesh.tri(row[j-1],last[j],p,field);
      }
    }
    last=row;
  }
  for(let j=0;j<6;j++){
    const z=1540+12*j;
    let previous;
    for(let i=0;i<=9;i++){
      const x=78+i*5,a=z+3*sin(i*.7+j*.6),h=ground(x,a);
      const p=v(x,h+2.4,a),base=v(x-1,h-2.2,a-2.1);
      if(i){
        mesh.quad(previous.p,p,base,previous.base,stone,moss);
        mesh.quad(previous.p,p,v(x,h,a+5),previous.to,hue(0x868044));
      }
      if((i+j)%3!==2&&h>12)
        canopy(mesh,v(x,h+3.68,a+2.7),3.4,3.3,i*2.4+j,i%2?olive:citrus,5);
      previous={p,base,to:v(x,h,a+5)};
    }
  }
  for(const [i,[x,z,w,d,theta]] of [
    [99,1617,6,5,-.31],[110,1619,4,5,-.55],[91,1629,5,6,-.79],
    [103,1633,7,5,-.51],[115,1634,5.3,6,.18],[87,1644,4.5,6,-.72],
    [97,1651,5.5,5,-.31],[110,1654,6.4,6,.25],[81,1607,4,4,-.65]
  ].entries())house(mesh,x,z,ground(x,z)+7.41,w,d,theta,i);
  house(mesh,99,1647,ground(99,1647)+17,3.14,3.14,-.52,0,true);
  for(const [x,z,h] of [[95,1604,12],[103,1600,16],[85,1622,15],[84,1631,14],
    [77,1608,13],[115,1610,17],[127,1640,13],[74,1640,11],[88,1651,17]])
    canopy(mesh,v(x,ground(x,z)+h*.37,z),2.38,h*.74,z,evergreen,6);
  kit.distant(mesh.mesh('deia',material),332);
}

export function hillVillage(kit,m,map){
  const o=kit.c.at(m/kit.c.length),origin=v(o.x,o.y,o.z);
  const mesh=surface(p=>origin.clone().add(p));
  orchardHill(mesh);
  for(const [i,[x,z,h,w,d,a]] of [
    [67,142,40,5,4,.11],[56,146,38,5.2,5,-.54],[53,167,46,4,3.6,-.67],
    [40,154,43.7,7.1,5.3,-.29],[35,138,41,7.48,5.2,-.52],[26,154,41.2,6.3,4,-.17],
    [19,141,37,4.6,4.1,-.47],[12,147,35.18,5.4,4.6,-.29],[5,143,31.6,3.81,4.3,-.54],
    [69,160,42,6.2,5.7,-.33],[83,171,38,5.3,4.2,-.56]
  ].entries())house(mesh,x,z,h,w,d,a,i);
  house(mesh,41,151,48.8,2.67,2.71,-.54,3,true);
  trees(mesh);
  const material=plaster(map);
  deia(kit,material);
  const village=mesh.mesh('vila-de-soller',material);
  kit.distant(village,247);
}
