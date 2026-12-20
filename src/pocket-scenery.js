import * as T from 'three';
import {gpHeight} from './pocket-gp.js';
import {boat,blossom,village,landmark,festivalGate,portTown,sunbelt} from './pocket-props.js';
import {frondMaterial,firGeometry,palmGeometry,woodlandTree,undergrowthGeometry} from './biome-foliage.js';
import {shoreMaterial} from './rally-water-shader.js';
import {paintModule,crowdModel} from './rally-camp.js';
import {supporterMaterial} from './rally-fans.js';
import {proRail} from './pro-course.js';

const tau=Math.PI*2;
const sat=x=>Math.max(0,Math.min(1,x));
const soft=x=>sat(x)**2*(3-2*sat(x));
const hues={
 sakura:[0x86be64,0x478355,0xff75a6],port:[0xe7ca8a,0x90aa57,0x22c3eb],
 alpine:[0x76ac57,0x3b824c,0xff5255],park:[0x9bc65b,0x457447,0xe63035],
 rio:[0xa2c63a,0x499c4f,0xffd62f],air:[0xa9b263,0x679765,0x36c1ed],
 castle:[0x8baf57,0x588149,0xffc132],fir:[0x70994c,0x205845,0xec6743],
 outback:[0xe19b57,0x985332,0xffcc23],canyon:[0xf1c17a,0xb66c42,0x25caca],
 fair:[0x8bb95b,0x4e8960,0xff6198],tuscany:[0xe1b955,0x95a74b,0xe64137],
 vine:[0x94ad48,0x6f953a,0xffab3c],coast:[0xead593,0x99b959,0xfa9636],
 lagoon:[0xb8ca5d,0x60a276,0xf47255],dunes:[0xf6bd6a,0xca7d44,0xfc42a0],
 mosaic:[0xe4be80,0x96ae48,0x2ab5cb],cliffs:[0xd7af77,0x78a944,0x2387c8]
};

// Cache the horizontal distance once on a grid. The verge, shoreline, rocks
// and trees all use the same clearance, including across adjacent switchbacks.
function landform(circuit,scene,material,clock){
  const g=circuit.config.pro.pocket,theme=g.theme,water=portTown.includes(theme);
  const [grass,forest]=hues[theme],coastal=new T.Color(0xffdfa3);
  const points=circuit.samples,step=5,pad=170;
  const x0=-pad,z0=Math.floor(Math.min(...points.map(p=>p.z)))-pad;
  const w=Math.ceil((Math.max(...points.map(p=>p.x))+pad-x0)/step);
  const h=Math.ceil((Math.max(...points.map(p=>p.z))+pad-z0)/step);
  const index=(i,j)=>j*(w+1)+i;
  const mesh=new T.PlaneGeometry(w*step,h*step,w,h).rotateX(-Math.PI/2).translate(x0+w*step/2,0,z0+h*step/2);
  const pos=mesh.attributes.position,colors=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  const dist=new Float32Array(pos.count).fill(10000);
  for(let k=0;k<points.length;k+=4){
    const a=points[k],u=Math.round((a.x-x0)/step),v=Math.round((a.z-z0)/step);
    for(let j=v-18;j<=v+18;j++)for(let i=u-18;i<=u+18;i++){
      const id=index(i,j),r=(x0+i*step-a.x)**2+(z0+j*step-a.z)**2;
      if(r<dist[id])dist[id]=r;
    }
  }
  const start=new T.Color(grass),far=new T.Color(forest),tint=new T.Color();
  const sea=water?mesh.clone():null;
  const depth=water?new T.BufferAttribute(new Float32Array(pos.count),1):null;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),d=dist[i]=Math.sqrt(dist[i]);
    const noise=Math.sin(.071*x+Math.sin(z*.06))*.28+Math.cos(.053*z-.032*x)*.18+.52;
    const ramp=soft((d-21)/51)*soft((Math.abs(x)-31)/33);
    const shore=water?soft((d-17)/13)*soft((x-24)/28):0;
    const mound=(sunbelt.includes(theme)?16:11)*(noise+.16)*ramp;
    const y=(gpHeight(g,x,z)+mound)*(1-shore)-shore*3-.13;
    pos.setY(i,y);
    tint.copy(start).lerp(far,sat(noise*(.32+ramp))).multiplyScalar(1+.04*Math.sin(x*.55+z*.23));
    if(water){
      tint.lerp(coastal,soft((d-15)/8)*soft((x-24)/25));
      depth.setX(i,Math.max(0,(-.82-y)*.72));
    }
    colors.setXYZ(i,tint.r,tint.g,tint.b);
  }
  mesh.setAttribute('color',colors);
  mesh.computeVertexNormals();
  material.vertexColors=true;
  const land=new T.Mesh(mesh,material);
  land.receiveShadow=true;land.name='GP · Relieve';scene.add(land);
  if(sea){
    sea.setAttribute('shoreDepth',depth);
    const mat=shoreMaterial({water:theme==='lagoon'?0x31b6b6:0x108ec4,kind:'coast'},clock);
    const bay=new T.Mesh(sea,mat);bay.position.y=-.82;bay.name='GP · Bahía';scene.add(bay);
  }
  function sample(array,x,z){
    const u=Math.max(0,Math.min(w-.001,(x-x0)/step)),v=Math.max(0,Math.min(h-.001,(z-z0)/step));
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=index(i,j),l=k+w+1;
    const get=id=>array?array[id]:pos.getY(id);
    return a+b<1?get(k)*(1-a-b)+get(k+1)*a+get(l)*b:
      get(l+1)*(a+b-1)+get(l)*(1-a)+get(k+1)*(1-b);
  }
  // Soft baked contact shadows keep the mobile profile legible with shadows off.
  function shade(x,z,r){
    const u=Math.round((x-x0)/step),v=Math.round((z-z0)/step),n=Math.ceil(r/step);
    for(let i=Math.max(0,u-n);i<=Math.min(u+n,w);i++)for(let j=Math.max(0,v-n);j<=Math.min(v+n,h);j++){
      const id=index(i,j),f=1-.32*sat(1-((pos.getX(id)-x)**2+(pos.getZ(id)-z)**2)/(r*r));
      colors.setXYZ(id,colors.getX(id)*f,colors.getY(id)*f,colors.getZ(id)*(.13+.87*f));
    }
  }
  return {height:(x,z)=>sample(null,x,z),distance:(x,z)=>sample(dist,x,z),shade,water};
}

export function buildPocketScenery(scene,circuit,grass){
  const gp=circuit.config.pro.pocket,{theme}=gp,L=circuit.length;
  let seed=gp.seed;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const clock={value:0},land=landform(circuit,scene,grass,clock),{height,distance,shade}=land;
  const accent=hues[theme][2],batch=new Map(),animated=[];
  const unit=new T.Object3D(),solid=new T.MeshLambertMaterial({vertexColors:true});
  const fauna=supporterMaterial(clock);
  const foliage=frondMaterial(theme==='park'||theme==='vine',true);
  const pine=['alpine','fir','castle'].includes(theme);
  const sand=sunbelt.includes(theme);
  const palm=land.water||theme==='dunes';
  const mainTree=palm?palmGeometry():pine?firGeometry(false):woodlandTree(false);
  const bush=undergrowthGeometry(palm,true);
  const stones=new T.IcosahedronGeometry(1,0);
  const mineral=new T.MeshLambertMaterial({flatShading:true});
  const sakura=theme==='sakura'?[blossom(1),blossom(2)]:null;
  const boats=[],houses=[],fans=[];
  function instance(geo,mat,x,y,z,rx,ry,rz,yaw,tint=0xffffff){
    const tile=mat===foliage||mat===mineral?130:geo===sakura?.[0]||geo===sakura?.[1]?90:310;
    const key=geo.id+'-'+Math.floor(x/tile)+'-'+Math.floor(z/tile);
    if(!batch.has(key))batch.set(key,{geo,mat,list:[]});
    unit.position.set(x,y,z);unit.rotation.set(0,yaw,0);unit.scale.set(rx,ry,rz);unit.updateMatrix();
    batch.get(key).list.push([unit.matrix.clone(),new T.Color(tint)]);
  }
  const frame=(s,d=0)=>circuit.at(s/L,d);
  const anchor=(s,d)=>{
    const a=frame(s,d);
    return {x:a.x,z:a.z,y:height(a.x,a.z),heading:a.heading};
  };
  const keep=[];
  function reserve(a,r){
    keep.push([a.x,a.z,r]);
    shade(a.x,a.z,r);
  }
  const busy=(a,r)=>keep.some(([x,z,w])=>(x-a.x)**2+(z-a.z)**2<(r+w)**2);
  // Put the local landmark on the far side of the opening bend. Its facing
  // follows the incoming straight. Position and orientation double as photo cues.
  const first=gp.turns[0],s=first.s;
  const spot=anchor(s,-first.side*35);
  const hero=new T.Group();
  hero.name='GP · '+theme;hero.position.set(spot.x,Math.max(land.water?-.9:0,spot.y),spot.z);
  hero.rotation.y=Math.PI+.21;scene.add(hero);
  reserve(spot,26);
  const motion=landmark(hero,theme,solid,clock,gp.seed%4);
  // A second landmark belongs to the longest inner straight. Its two pillars
  // sit outside both rails. Fade it out of the chase camera's path on exit.
  const spans=circuit.config.pro.curves;
  const longest=spans.slice(1).map(([end],i)=>{
    const from=spans[i][1];return {s:(from+end)*.5,length:end-from};
  }).sort((a,b)=>b.length-a.length)[0];
  const bridgeFrame=frame(longest.s);
  const bridge=new T.Group();
  const rock=pine||theme==='outback'||theme==='canyon';
  const paint=rock?0xcd9d79:theme==='sakura'?0xcc2137:0xf5f6e5;
  const crossing=paintModule(({add,rod})=>{
    for(const d of [-1,1]){
      add('box',paint,d*15,3.21,0,4,17,7.8);
      add('box',0x253452,d*15,10.2,0,5,1,8.6);
      for(let j=0;j<4;j++){
        const a=j/4*Math.PI/2;
        add('box',paint,d*(12-j*.86),7.1+j*.77,0,1.9,1.65,7.4,0,0,-d*a*.46);
      }
      for(let i=-6;i<=6;i++){
        const x=i*3.7;
        rod(0x203147,.072,x,11,d*3.31,x,12.61,d*3.31);
        if(i<6)rod(accent,.12,x,12.58,d*3.31,x+3.7,12.58,d*3.31);
      }
    }
    add('box',paint,0,10.43,0,48,2.14,7.41);
    add('box',accent,0,11.06,0,48,.44,7.61);
    if(rock){
      for(const side of [-1,1])add('box',0x515c6b,0,11.54,side*1.24,46,.13,.19);
    }
  });
  const stoneBridge=new T.Mesh(crossing,solid);
  stoneBridge.castShadow=stoneBridge.receiveShadow=true;
  bridge.add(stoneBridge);
  bridge.position.set(bridgeFrame.x,bridgeFrame.y,bridgeFrame.z);bridge.rotation.y=bridgeFrame.heading;
  scene.add(bridge);
  for(const d of [-1,1])reserve(anchor(longest.s,d*15),5);
  let train;
  if(rock){
    train=new T.Mesh(paintModule(({add})=>{
      for(const i of [-1,0,1]){
        const x=7.36*i;
        add('round',i===1?accent:0xd53132,x,1.55,0,7.17,2.46,2.88);
        add('box',0xf4eee5,x,2.55,0,7.03,.5,2.97);
        for(let j=-2;j<=2;j++)add('box',0x12354d,x+j*1.32,1.85,0,1.01,.8,2.96);
        for(const p of [-1,1])add('wheel',0x243046,x+p*2,.28,0,.44,2.77,.44,Math.PI/2);
      }
    }),solid);
    train.position.y=11.66;bridge.add(train);
  }
  if(motion){motion();animated.push(motion);}
  if(theme==='sakura'||theme==='mosaic'){
    const gate=festivalGate(theme);
    for(let i=0;i<3;i++){
      const a=anchor(92+i*19,24);
      instance(gate,solid,a.x,a.y,a.z,1,1,1,0);reserve(a,8);
    }
  }
  const stripe=paintModule(({add})=>{
    add('tube',0x394259,0,2.9,0,.056,6.2,.056);
    add('box',accent,0,4.1,0,.055,3.8,.97);
    for(let j=0;j<3;j++)add('box',0xffffff,0,3.35+j*.41,0,.062,.18,1.01,-.24);
  });
  for(const [j,t] of gp.turns.entries()){
    const side=-t.side;
    for(let k=-2;k<=2;k++){
      const d=t.s+k*5.1,a=anchor(d,side*(proRail(circuit,d,side)+2));
      if(a.y>-.6&&distance(a.x,a.z)>10)instance(stripe,solid,a.x,a.y,a.z,1,1,1,a.heading+.22);
    }
    for(let k=-9;k<=9;k++){
      const d=t.s+k*1.46;
      const a=anchor(d,side*(proRail(circuit,d,side)+3.86+rand()*1.7));
      if(a.y<-.6||distance(a.x,a.z)<12||busy(a,1)||rand()<.27)continue;
      const i=(j+k+12)%5;
      instance(fans[i]??=crowdModel(i),fauna,a.x,a.y,a.z,1,1,1,a.heading-side*Math.PI/2);
    }
  }
  for(let s=5;s<L;s+=11){
    if(s<99||s>L-162)continue;
    for(const side of [-1,1]){
      const a=anchor(s,side*(26+rand()*41)),d=distance(a.x,a.z);
      if(d<18||busy(a,5)||a.x<27&&a.x>-36&&Math.abs(a.z)<167)continue;
      if(land.water&&a.y< -1.9&&d>32&&rand()<.48){
        const i=Math.floor(rand()*4);
        instance(boats[i]??=boat(i),solid,a.x,-.91,a.z,1,1,1,a.heading+rand()*.86);
        reserve(a,7);continue;
      }
      if(sand||a.y<-.68||d<22||rand()>(land.water?.7:pine?.095:.23))continue;
      const i=Math.floor(rand()*5),size=.83+rand()*.44;
      instance(houses[i]??=village(theme,i),solid,a.x,a.y-.08,a.z,size,size,size,a.heading-side*Math.PI/2);
      reserve(a,8);
    }
  }
  const cactus=theme==='canyon'?paintModule(({rod})=>{
    rod(0x4f883f,.35,0,-.3,0,0,5,0);
    for(const d of [-1,1]){
      rod(0x608b35,.22,0,1.43,0,d*1.06,2.2,0);
      rod(0x608b35,.22,d*1.06,2.2,0,d*1.06,3.2+d*.41,0);
    }
  }):null;
  for(let s=1;s<L;s+=2.9){
    for(const side of [-1,1]){
      const x=side*(14+Math.pow(rand(),1.5)*65),a=anchor(s,x);
      if(a.y<-.75||busy(a,2)||distance(a.x,a.z)<15||a.x<27&&a.x>-36&&Math.abs(a.z)<158)continue;
      const k=.8+rand()*(pine?1.39:.97),angle=rand()*tau;
      if(sand&&rand()<.74||pine&&rand()<.13){
        const size=1.2+rand()**2*(Math.abs(x)>31?9:3);
        if(cactus&&rand()<.28)instance(cactus,solid,a.x,a.y,a.z,k,k,k,angle);
        else instance(stones,mineral,a.x,a.y-.19,a.z,size*1.3,size*(.53+rand()),size,angle,
          sand?[0x9f502e,0xdc8352,0xe2a463][Math.floor(rand()*3)]:0x748184);
        shade(a.x,a.z,size+2);continue;
      }
      if(sand&&theme!=='dunes'&&rand()<.72)continue;
      if(sakura&&rand()<.64){
        instance(sakura[seed%2],solid,a.x,a.y,a.z,k*.87,k*.82,k*.87,angle);
      }else{
        const w=(palm?1.04:1.3)*k;
        instance(mainTree,foliage,a.x,a.y,a.z,w,k*(palm?1.55:1.31),w,angle,
          rand()<.5?0xc8ecbf:0xfff4d8);
      }
      shade(a.x,a.z,4.6*k);
    }
  }
  for(let s=85;s<L-145;s+=2.3){
    const side=rand()<.5?-1:1;
    const a=anchor(s,side*(proRail(circuit,s,side)+.94+rand()*3));
    if(a.y<-.72||distance(a.x,a.z)<11.3||busy(a,.8))continue;
    instance(bush,foliage,a.x,a.y,a.z,1.6,1.8,1.6,rand()*tau);
  }
  const groups=[];
  for(const {geo,mat,list} of batch.values()){
    const m=new T.InstancedMesh(geo,mat,list.length);
    list.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color);});
    m.castShadow=mat!==fauna;m.receiveShadow=true;
    m.computeBoundingSphere();groups.push(m);scene.add(m);
  }
  return {hero,accent,update(d,dt){
    clock.value+=dt;
    for(const f of animated)f();
    const gap=longest.s-d.progress*L;
    bridge.visible=gap>9||gap< -32;
    if(train)train.position.x=Math.sin(clock.value*.39)*12;
    for(const m of groups){
      const {center,radius}=m.boundingSphere;
      m.visible=(center.x-d.x)**2+(center.z-d.z)**2<(radius+163)**2;
    }
  }};
}
