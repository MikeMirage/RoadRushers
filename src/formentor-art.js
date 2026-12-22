import * as T from 'three';
import {tramuntanaKit} from './tramuntana-kit.js';
import {sites} from './mallorca-route.js';
import {plants,herds} from './formentor-fauna.js';
import {serra} from './formentor-serra.js';
import {promenade} from './mallorca-promenade.js';
import {port} from './formentor-port.js';
import {belvedere,inscription} from './formentor-colomer.js';
import {keeperFrame,lighthouse} from './formentor-far.js';

const iron=0x34404a,cream=0xffe5b6,marble=0xc2a987,slate=0x786863;

// The old watchtower is entered via a ladder to the raised arch. Only the
// stone brackets of the former machicolation survive above the doorway.
export function watchtower(kit,s,rand){
  const b=kit.batch('albercutx',{reach:410});
  const m=s.baixada-Math.PI*32+9;
  const f=b.frame(m,14.6,0,-1.03);
  const {box,rod,rock}=f;
  const brick=new T.MeshLambertMaterial();
  brick.customProgramCacheKey=()=>'albercutx';
  brick.onBeforeCompile=shader=>{
    const vary='varying vec2 vTower;\n';
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vTower=uv*vec2(38.,27.);
    `);
    shader.fragmentShader=vary+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 uv=vTower;
      uv.y+=.14*sin(uv.x*1.65)+.06*cos(uv.x*3.63);
      uv.x+=.56*floor(uv.y)+.071*cos(6.1*uv.y);
      float stone=fract(dot(floor(uv),vec2(.369,.783)));
      vec2 seam=abs(fract(uv)-.5);
      float cracks=smoothstep(.373,.488,max(seam.x,seam.y));
      float light=1.17-stone*.32-cracks*.36;
      diffuseColor.rgb*=mix(1.,light,1.-smoothstep(.22,.75,fwidth(uv.y)));
    `);
  };
  kit.types.watch=[new T.CylinderGeometry(.392,.5,1,32),brick];
  for(let i=0;i<24;i++){
    const a=i*2.4,r=3.3+rand()*1.52;
    rock(Math.sin(a)*r,.03,Math.cos(a)*r,3.2+rand()*2,3.7+rand()*3,3.67,marble,.19,.34,a);
  }
  rod(0,.61,0,11,2.86,11,slate);
  for(let i=0;i<13;i++)box(-8.9+i*.48,.083+i*.16,0,.58,.32+i*.32,1.82,marble);
  b.place('watch',f.point(0,7,0),9.32,10.9,9.32,0xd8ad77,0,0,f.angle);
  rod(0,12.52,0,7.57,.28,7.57,marble);
  rod(0,12.68,0,6.88,.09,6.88,slate);
  // Uneven parapet and hollow roof terrace seen from the hairpin.
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,h=.98+.079*Math.sin(3*a)+.069*Math.cos(7*a);
    box(3.29*Math.sin(a),12.57+h*.5,3.29*Math.cos(a),.73,h,.76,i%3?0xc8a272:0xcca87b,0,0,a);
  }
  box(.64,12.76,-1.19,1.07,.12,1.39,iron);
  for(const side of [-1,1]){
    box(-4.22,7.52,side*.79,.5,2.47,.31,cream,0,0,-side*.16);
    box(-3.87,11.62,side*.79,1.21,.35,.37,marble);
    box(-3.93,11.97,side*.79,1.43,.29,.44,cream);
    for(let i=0;i<11;i++)
      box(-4.92+i*.054,2.1+.38*i,side*.34,.57,.073,.067,iron);
  }
  for(let i=0;i<11;i++)box(-5.16+i*.054,2.1+.38*i,0,.081,.08,.68,iron);
  box(-4.27,7.31,0,.29,2.17,1.27,0x2c2629,.11);
  box(-4.37,6.22,0,.79,.19,1.87,cream);
  for(let i=-5;i<=5;i++){
    const a=i*.287;
    box(-4.06,8.31+.82*Math.cos(a),.82*Math.sin(a),.45,.37,.236,cream,0,a);
  }
  for(const side of [-1,1])box(0,9.68,side*3.96,.26,1.1,.22,0x443636);
  b.done();
}

// Stair and lookout over the western cliff. Each foot is socketed below
// the turnout, even where the lay-by slopes into the pass.
function colomer(kit,s,plant){
  const b=kit.batch('colomer'),f=b.frame(s.colomer+63,0);
  belvedere(kit,b,f);
  const {terrain}=kit;
  for(const side of [-1,1]){
    for(let j=0;j<17;j++){
      const a=j*2.4,r=1.75+.87*Math.cos(a);
      const x=13.7+Math.cos(a)*4.76,z=side*(5.28+.83*j);
      const p=f.point(x,0,z);
      p.y=terrain.contactHeight(p.x,p.z);
      b.place('rock',p,1.59*r,r,1.88*r,j%2?marble:cream,.28,.16,a);
      const q=f.point(x-1.83,0,z-side*.33);
      q.y=terrain.contactHeight(q.x,q.z);
      if(j===11||j===14&&side>0)plant(b,'pine',q,.61+.14*side,0xffdb94,a);
      else plant(b,'scrub',q,.82+.34*Math.sin(a),0xe4dcaa,a);
    }
  }
  b.done();
}

// Rock tunnel under Es Fumat. Polygonal barrel with radial limestone
// voussoirs, two portal rings and a line of recessed service lamps.
function tunnel(kit,s){
  const b=kit.batch('fumat',{cut:true,reach:268});
  const {box,glow,rock,point}=b.frame(s.fumat+106);
  const count=18,r=6.98;
  for(let j=0;j<count;j++){
    const a=(j+.5)*Math.PI/count,sn=Math.sin(a),cs=Math.cos(a);
    for(let k=0;k<4;k++)
      box(r*cs,r*sn+1.15,(k-1.5)*23.4,1.31,1.22,23.48,(k+j)%2?0x766b63:0x655b5a,a-Math.PI/2);
    for(const sign of [-1,1]){
      box(7.44*cs,1.15+7.44*sn,46.78*sign,1.47,2.29,1.48,j%2?marble:cream,a-Math.PI/2);
      box(8.71*cs,1.15+8.71*sn,46.52*sign,1.61,.36,1.82,slate,a-Math.PI/2);
    }
  }
  for(const side of [-1,1]){
    for(let i=-7;i<=7;i++){
      const z=i*6.15;
      box(side*6.86,.14,z,1.06,2.05,6.19,slate,0,0,0,true);
      glow(side*6.23,.91,z,.09,.22,.31,0xff8b1b);
      if(i%2===0)glow(side*4.36,5.55,z,.71,.18,2.62,0xffdd87,-side*.68);
    }
    box(side*6.27,.25,0,.34,.53,93.6,marble);
    box(side*6.1,2.05,0,.18,.23,93.6,iron);
    for(const sign of [-1,1]){
      box(side*10.08,.5,sign*46.36,7.44,2.16,1.79,marble);
      box(side*11.45,4.29,sign*45.51,5.57,7.8,2.71,slate);
      rock(side*15.2,6,sign*43,11.53,16.34,12.21,marble,.23,.23,sign);
    }
  }
  for(let i=-4;i<=4;i++){
    const z=i*9.34;
    rock(0,12.83,z,19.8,8.7,13.1,marble,.09,.21,i);
    for(const side of [-1,1]){
      const h=17+8*Math.cos(i*1.63+.42*side);
      b.place('cape',point(side*18.28,1,z),7.17,h+14,8.6,0xe3cebb,0,0,i*1.36);
      b.place('cape',point(side*6.81,11.32,z),8.49,h*.76,8.78,0xd7ccb4,0,0,i*1.86);
    }
  }
  b.done();
}

// Physical direction boards, all printed on a single small atlas. A sign
// faces the arriving car, so increasing world offset goes towards its left.
function wayfinding(kit,s){
  if(typeof document==='undefined')return;
  const signs=[
    [197,1,'Port de Pollença'],[s.colomer+43,1,'Mirador des Colomer'],
    [s.albercutx+69,1,'Talaia d’Albercutx'],[s.platja+4,-1,'Platja de Formentor'],
    [s.fumat+41,-1,'Túnel del Fumat'],[s.meta+50,-1,'Far de Formentor']
  ];
  const canvas=document.createElement('canvas');
  const w=512,h=136;
  const tablet=334;
  const boardsHeight=h*(signs.length+2);
  canvas.width=w;canvas.height=boardsHeight+tablet;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const b=kit.batch('indicadors');
  const xyz=[],uv=[],index=[];
  signs.forEach(([m,side,label],i)=>{
    ctx.save();ctx.translate(0,h*i);
    ctx.fillStyle='#633721';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=ctx.fillStyle='#fff2ce';
    ctx.lineWidth=5;ctx.strokeRect(7,7,w-14,h-14);
    ctx.textAlign='center';
    ctx.font='bold 53px Arial, sans-serif';ctx.fillText(label,w*.5,86,w-43);
    ctx.restore();
    const x=side*(kit.c.widthAt(m/kit.c.length)*.5+3.19);
    const f=b.frame(m,x,0,side*.17);
    f.box(0,2.48,0,4.52,1.21,.127,iron);
    for(const end of [-1,1])f.rod(end*1.32,.82,0,.107,3.61,.107,slate);
    for(const v of [0,1])for(const a of [0,1]){
      const p=f.point((.5-a)*4.44,2.48+(v-.5)*1.15,-.078);
      xyz.push(p.x,p.y,p.z);
      uv.push(a,1-(i+.994-.988*v)*h/canvas.height);
    }
    const n=i*4;
    index.push(n,n+1,n+2,n+1,n+3,n+2);
  });
  // The tablet shares the sign atlas so even a close pass needs no extra draw.
  const start=xyz.length/3,plinth=b.frame(s.colomer+63);
  ctx.save();ctx.translate(w/2,boardsHeight);
  ctx.fillStyle='#ded1bb';ctx.fillRect(-w/2,0,w,tablet);
  ctx.fillStyle='#59483a';ctx.textAlign='center';
  ctx.font='bold 31px Georgia';ctx.fillText('FORMENTOR',0,77);
  ctx.fillRect(-61,105,122,4);
  ctx.font='bold 51px Georgia';ctx.fillText('A. PARIETTI',0,181);
  ctx.font='bold 44px Georgia';ctx.fillText('COLL',0,234);
  ctx.font='28px Georgia';ctx.fillText('ENGINYER',0,296);
  ctx.restore();
  for(const v of [0,1])for(const a of [0,1]){
    const p=inscription(plinth,a,v);
    xyz.push(p.x,p.y,p.z);
    uv.push(.012+.976*a,(.015+.97*v)*tablet/canvas.height);
  }
  index.push(start,start+1,start+2,start+1,start+3,start+2);
  const house=keeperFrame(b,kit.c);
  const plates=[
    ['FAR DE FORMENTOR',-6.36,6.75,-9.54,1.93,.412,'#302e2e'],
    ['‹  CAFETERIA',-4.83,2.07,-12.48,1.24,.317,'#213761']
  ];
  plates.forEach(([label,x,y,z,width,height,base],i)=>{
    const row=signs.length+i,n=xyz.length/3;
    ctx.fillStyle=base;ctx.fillRect(0,row*h,w,h);
    ctx.font='bold 54px Arial, sans-serif';ctx.textAlign='center';
    ctx.fillStyle='#ffe2a5';ctx.fillText(label,w/2,row*h+86,w-46);
    for(const v of [0,1])for(const a of [0,1]){
      const p=house.point(x+(.5-a)*width,y+(v-.5)*height,z);
      xyz.push(p.x,p.y,p.z);
      uv.push(a,1-(row+.983-.966*v)*h/canvas.height);
    }
    index.push(n,n+1,n+2,n+1,n+3,n+2);
  });
  b.done();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  const mat=new T.MeshBasicMaterial({map,toneMapped:false});
  mat.addEventListener('dispose',()=>map.dispose());
  const board=new T.Mesh(g,mat);
  board.name='formentor-ma-2210';
  kit.root.add(board);
}

export function formentorArt(c,root,u,random){
  const kit=tramuntanaKit(c,root,'formentor'),s=sites(c);
  const plant=plants(kit,u);
  serra(kit,s,plant,random,u);
  herds(kit,s,u);
  port(kit,s,plant,u);
  const walk=promenade(kit);
  wayfinding(kit,s);
  watchtower(kit,s,random);
  colomer(kit,s,plant);
  tunnel(kit,s);
  const light=lighthouse(kit,u);
  return (pose,time,fx)=>{
    kit.cull(pose);
    walk(pose,time,fx);
    light(pose,time,fx);
  };
}
