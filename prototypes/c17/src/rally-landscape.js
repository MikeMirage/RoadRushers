import * as THREE from 'three';
import { TIME_ATTACK_GATES } from './time-attack-splits.js';

// Visual presets are addressed by race identity. The playground replaces the
// biome with "workshop" and gives width variants a different public id.
const locations = {
  'ta-oval':         ['lagoon',   '#53ac55','#90c951','#f2cf83','#0a8aac','#c2fb42','#1663ac'],
  'ta-esses':        ['marina',   '#45965b','#92c859','#edc198','#1370a4','#ff7060','#174484'],
  'ta-hairpin':      ['cape',     '#88934f','#dcc15e','#e5ae68','#1f8390','#ffb02b','#563783'],
  puerto:            ['harbor',   '#5ea24e','#acd75f','#f7c680','#0783a5','#ff5934','#1b4c98'],
  aserradero:        ['sawmill',  '#488253','#99b946','#b58954','#225956','#ffb730','#193e50'],
  faro:              ['sunset',   '#759342','#d9b252','#dc8856','#295990','#ff725c','#51346b'],
  'world-woodland':  ['forest',   '#39844f','#a1be40','#926938','#266763','#ffc043','#244450'],
  'world-grandprix': ['speedway', '#509e54','#93ce4d','#e0b779','#326c79','#a4f74b','#195791'],
  'world-sahara':    ['desert',   '#ce7644','#ffc776','#f9db87','#009db7','#29ebe2','#17415c'],
  'world-norway':    ['fjord',    '#93b5cc','#f0f5fd','#c0e2ea','#236285','#ff6240','#204d8b'],
  'world-amalfi':    ['amalfi',   '#7fa145','#b2c84c','#f7cc8e','#1566aa','#ff7552','#235a9d'],
  'world-tokyo':     ['tokyo',    '#38435b','#505775','#646275','#203957','#40efff','#c02575'],
  'world-bund':      ['bund',     '#495478','#71678c','#735778','#3c416e','#ffb825','#813556'],
  'world-pyrenees':  ['pass',     '#7c8e3c','#d7a53e','#97744a','#197f8e','#ffe04f','#7a3446'],
  'world-reunion':   ['jungle',   '#216c3f','#88b740','#9b693d','#098375','#fcad32','#114849'],
};

export function rallyLocation(config) {
  const id=config.raceBaseId||config.id;
  if(!Object.hasOwn(locations,id))return null;
  const [kind,base,top,sand,water,accent,team]=locations[id];
  return {id,kind,base,top,sand,water,accent,team,
    coastal:['lagoon','marina','cape','harbor','sunset','amalfi'].includes(kind),
    forest:['sawmill','forest','pass','fjord','jungle'].includes(kind),
    city:kind==='tokyo'||kind==='bund'};
}

// A single directional shadow and a cool bounce. Leave authored circuits,
// the kit and the editor's own lighting alone, even after a themed race.
export function setRallyLight(world,weather) {
  const {sun,hemisphere,renderer,scene}=world;
  if(!sun||!hemisphere||!renderer)return;
  const place=world.environment.getObjectByName('basic-grid')&&rallyLocation(world.circuit.config);
  const {kind,forest,city}=place||{};
  const gold=weather==='sunset'||kind==='sunset'||kind==='pass'||kind==='cape';
  const snow=weather==='snow'||kind==='fjord';
  const haze=weather==='fog', overcast=weather==='rain'||haze;
  const dunes=kind==='desert';
  // Sun, upper and lower hemisphere, haze, key strength, fill, X/Y/Z, exposure.
  const [key,sky,bounce,mist,power,fill,x,y,z,exposure]=
    !place ? [0xffe3b2,0xe2f5ff,0x768254,0x8faaa1,3.1,2.6,-65,100,45,1.15] :
    city ? [kind==='tokyo'?0xaccdff:0xffbdd8,0x9cc7ff,0xb76f93,kind==='tokyo'?0x273759:0x60456c,2.5,1.85,-86,68,41,1.08] :
    overcast ? [0xdeecff,0xd1e8ff,0x869ea4,haze?0xc9d6da:0x819ea9,2.05,2.66,-53,90,35,1.04] :
    snow ? [0xffede0,0xb5dcff,0x9da8c4,0xbbd7ec,3.35,2.14,-93,75,28,1.01] :
    gold ? [0xffb670,0xb9d2ff,0xb07883,0xffbe97,4.45,2.18,-97,52,57,1.16] :
    dunes ? [0xffdfa4,0xb2dcff,0xe5a572,0xffdea4,3.8,1.97,-88,76,37,1.12] :
    forest ? [0xffdf9c,0xbadfff,0x659665,0x9fcbb9,4.25,1.9,-82,81,48,1.12] :
      [0xffe3b4,0xc4ebff,0x74a995,0x97d7ea,3.72,2.08,-71,88,56,1.12];
  sun.color.setHex(key);sun.intensity=power;sun.shadow.intensity=!place ? .65 : overcast ? .44 : .79;
  hemisphere.color.setHex(sky);hemisphere.groundColor.setHex(bounce);hemisphere.intensity=fill;
  renderer.toneMappingExposure=exposure;
  scene.background=new THREE.Color(mist);
  scene.fog=place?new THREE.Fog(mist,65,182):null;
  world.sunOffset=new THREE.Vector3(x,y,z);sun.position.copy(sun.target.position).add(world.sunOffset);
  world.mistDepth=haze?58:overcast?85:city?100:forest?111:135;
  world.shadowReady=false;
}

const sat=t=>Math.min(1,Math.max(0,t));
function ramp(a,b,x){const t=sat((x-a)/(b-a));return t*t*(3-2*t);}
const tau=2*Math.PI;
const sea=-1.02;

// Signed clearance is sampled only within a local strip around each section.
// This keeps generation bounded, including hairpins and alternate road widths.
function groundField(circuit) {
  const box=new THREE.Box3().setFromPoints(circuit.samples).expandByScalar(64);
  const {x:x0,z:z0}=box.min;
  const step=Math.max(2.15,(box.max.x-x0)/142,(box.max.z-z0)/142);
  const w=Math.ceil((box.max.x-x0)/step)+1,h=Math.ceil((box.max.z-z0)/step)+1;
  const clear=new Float32Array(w*h).fill(46);
  for(let k=0;k<circuit.count;k+=3) {
    const p=circuit.samples[k],half=circuit.widthAt(k/circuit.count)*.5;
    const gx=(p.x-x0)/step,gz=(p.z-z0)/step,r=(half+46)/step;
    const endX=Math.min(w-1,Math.floor(gx+r)),endZ=Math.min(h-1,Math.floor(gz+r));
    for(let j=Math.max(0,Math.ceil(gz-r));j<=endZ;j++){
      const dz2=(j-gz)*(j-gz);
      for(let i=Math.max(0,Math.ceil(gx-r));i<=endX;i++){
        const index=i+j*w;
        clear[index]=Math.min(clear[index],Math.sqrt(dz2+(i-gx)*(i-gx))*step-half);
      }
    }
  }
  return {x0,z0,w,h,step,clear};
}

// A tiny seamless tile adds directional wind ripples on dunes and broken
// flecks on turf. It's shared across the entire terrain with mip filtering.
function grit(random,sand) {
  const n=128,data=new Uint8Array(n*n*4);
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
    const u=tau*i/n,v=tau*j/n;
    const wave=Math.sin(v*13+Math.sin(2*u+v)*1.6+Math.sin(3*u-v)*.44);
    const value=sand?221+wave*17+random()*14:204+random()*47;
    data[k++]=value;data[k++]=value;data[k++]=value;data[k++]=255;
  }
  const map=new THREE.DataTexture(data,n,n);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

// Mild, depth-coloured water. The foam follows the actual triangles of the
// beach. This is a single opaque pass with no screen copy or reflection probe.
function waterSheet(root,position,index,place,land) {
  const points=position.slice(),depth=new Float32Array(points.length/3),triangles=[],exposed=[];
  for(let i=0;i<depth.length;i++){
    depth[i]=sea-points[i*3+1];points[i*3+1]=sea;
  }
  for(let k=0;k<index.length;k+=3){
    if(depth[index[k]]>0||depth[index[k+1]]>0||depth[index[k+2]]>0)
      triangles.push(index[k],index[k+1],index[k+2]);
    if(depth[index[k]]<.04||depth[index[k+1]]<.04||depth[index[k+2]]<.04)
      exposed.push(index[k],index[k+1],index[k+2]);
  }
  if(!triangles.length)return;
  land.setIndex(exposed);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(points,3));
  g.setAttribute('shoreDepth',new THREE.BufferAttribute(depth,1));
  g.setIndex(triangles);g.computeVertexNormals();
  const mat=new THREE.MeshLambertMaterial({color:place.water});
  const clock={value:0};mat.userData.waveTime=clock;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.waveTime=clock;
    shader.vertexShader='attribute float shoreDepth; varying vec3 vBay;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vBay=vec3(position.xz,shoreDepth);');
    shader.fragmentShader='varying vec3 vBay; uniform float waveTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>
      float smallWave=sin(vBay.x*1.63+sin(vBay.y*1.7)+waveTime);
      float swell=sin(vBay.y*4.+.5*smallWave+waveTime*1.8);
      float depth=vBay.z+.026*swell+.032*smallWave;
      float shore=1.-smoothstep(.0,1.45,depth);
      float foam=1.-smoothstep(.07,.15,depth);
      float shine=smoothstep(1.50,1.93,smallWave+swell);
      diffuseColor.rgb*=1.+.08*swell;
      diffuseColor.rgb+=vec3(.035,.29,.18)*shore + vec3(.62,.84,.82)*(foam*.86+shine*.39);`);
  };
  const water=new THREE.Mesh(g,mat);water.name='rally-water';water.receiveShadow=true;
  root.add(water);
}

function makeTerrain(circuit,root,place,random) {
  const {x0,z0,w,h,step,clear}=groundField(circuit);
  const {kind,coastal,city}=place,desert=kind==='desert',fjord=kind==='fjord';
  const position=new Float32Array(w*h*3),rgb=new Float32Array(w*h*3),uv=new Float32Array(w*h*2),index=[];
  const base=new THREE.Color(place.base),ridge=new THREE.Color(place.top),sand=new THREE.Color(place.sand);
  const color=new THREE.Color(),cx=x0+(w-1)*step*.5,cz=z0+(h-1)*step*.5;
  const apron=(a,n)=>a===0?-160:a===n-1?160:0;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++) {
    const k=i+j*w,x=x0+i*step,z=z0+j*step,d=clear[k];
    const ripple=Math.sin(x*.22+z*.14+Math.sin(z*.067));
    const wave=.48+.24*ripple+.23*Math.sin(z*.19-x*.08)+random()*.055;
    const cut=ramp(step*1.46+1,10,d),rise=ramp(7,31,d);
    let y=0;
    color.copy(base).lerp(ridge,sat(wave));
    if(coastal||kind==='bund'){
      const shore=d+2.2*ripple+1.2*Math.sin(z*.41);
      y=.68*wave-(2.6+.4*wave)*ramp(8,21,shore);
      color.lerp(sand,ramp(5,11,shore));
    }else if(desert){
      // Asymmetric ridges and a basin, both outside the driving corridor.
      const crest=.5+.5*Math.sin(x*.15+z*.119+Math.sin(z*.078)*1.8);
      const oasis=Math.min(Math.hypot((x-cx)/.84,(z-cz)/1.52),
        Math.hypot((x-cx-43)*1.56,(z-cz+9)*.63))+ripple*2;
      y=(.38+crest*crest*1.25+(8*crest*crest+3*wave)*rise)*ramp(17,31,oasis)-2.45*(1-ramp(13,23,oasis));
      color.copy(base).lerp(ridge,.12+crest*.77+wave*.11).lerp(sand,1-ramp(17,26,oasis));
    }else if(city||kind==='speedway'){
      y=wave*.22;
    }else {
      y=(.45+wave)*(.5+rise*(kind==='pass'||fjord?10:4));
      const river=Math.abs(x-cx+Math.sin(z*.11)*3);
      if(fjord)y=y*ramp(12,28,river)-2.2*(1-ramp(10,22,river));
      color.lerp(sand,ramp(.55,.8,wave)*.32);
    }
    // Stretch only the unoccupied perimeter beyond the chase camera's far
    // sightline. The same coordinates feed both land and water at the seam.
    position[k*3]=x+apron(i,w);position[k*3+1]=-.09+y*cut;position[k*3+2]=z+apron(j,h);
    color.multiplyScalar((.55+.55*ramp(-.2,4,d))*(.94+random()*.12)).toArray(rgb,k*3);
    uv[k*2]=(x*.86-z*.51)/11;uv[k*2+1]=(z*.86+x*.51)/11;
    if(i&&j)index.push(k-w-1,k-1,k-w,k-w,k-1,k);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(position,3));
  g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  g.setIndex(index);g.computeVertexNormals();
  const map=grit(random,desert);
  const mat=new THREE.MeshLambertMaterial({map,vertexColors:true});
  mat.addEventListener('dispose',()=>map.dispose());
  const land=new THREE.Mesh(g,mat);
  land.name='rally-terrain';land.receiveShadow=true;root.add(land);
  waterSheet(root,position,index,place,g);

  // Place props at the actual interpolated face, including steep dune slopes.
  function at(x,z) {
    const u=(x-x0)/step,v=(z-z0)/step,i=Math.floor(u),j=Math.floor(v);
    if(i<0||j<0||i>=w-1||j>=h-1)return {height:sea-1,d:-1};
    const a=i+j*w,s=u-i,t=v-j;
    const mix=(values,stride,offset)=>{
      const q=a*stride+offset,r=stride*w;
      return s+t<=1?values[q]*(1-s-t)+values[q+stride]*s+values[q+r]*t
        :values[q+r+stride]*(s+t-1)+values[q+stride]*(1-t)+values[q+r]*(1-s);
    };
    return {height:mix(position,3,1),d:mix(clear,1,0)};
  }
  // Bake the soft base of trees, boulders and buildings into the same draw.
  function shade(x,z,r,strength=.4) {
    const u=(x-x0)/step,v=(z-z0)/step,n=r/step;
    for(let j=Math.max(0,Math.floor(v-n));j<=Math.min(h-1,v+n);j++)
      for(let i=Math.max(0,Math.floor(u-n));i<=Math.min(w-1,u+n);i++){
        const k=3*(i+j*w),f=1-strength*sat(1-((i-u)**2+(j-v)**2)/(n*n));
        rgb[k]*=f;rgb[k+1]*=f;rgb[k+2]*=f;
      }
  }
  return {at,shade,cx,cz};
}

// Small models share the venue's primitives, including trim and window lights.
// The only mutable object in the scenery is the wave time uniform.
export function furnishLandscape(circuit,root,place,random,add,stands) {
  const ground=makeTerrain(circuit,root,place,random);
  const {kind,accent,team,coastal,city,forest}=place;
  const desert=kind==='desert',snow=kind==='fjord',autumn=kind==='pass'||kind==='cape';
  const white='#fff5dc',ink='#172739',red='#d74632',timber='#905129';
  const pick=colors=>colors[Math.floor(random()*colors.length)];
  const reserved=stands.map(p=>({...p,r:8.5}));
  const free=(p,r)=>p.d>r+1&&reserved.every(other=>(p.x-other.x)**2+(p.z-other.z)**2>(other.r+r)**2);
  function verge(m,sign,offset){
    const u=m/circuit.length,p=circuit.at(u,sign*(circuit.widthAt(u)/2+offset));
    return {...p,...ground.at(p.x,p.z)};
  }

  // Local coordinates for roadside dioramas. The long axis runs along the road.
  function model(p,angle=p.heading,y=p.height) {
    const c=Math.cos(angle),s=Math.sin(angle);
    return (x,h,z,w,b,d,color,shape='box',tilt=0,roll=0)=>{
      add(shape,p.x+c*x+s*z,y+h,p.z-s*x+c*z,w,b,d,color,angle,tilt,roll);
    };
  }
  function rock(p,size){
    const color=snow?pick(['#718295','#a0abba']):desert?pick(['#ac5231','#d6763c','#8b4632']):
      coastal?pick(['#917f78','#a89985','#655d62']):pick(['#61635b','#868575','#656469']);
    const chunk=model(p,random()*tau);
    chunk(0,.19*size,0,1.52*size,size,1.14*size,color,'crown',.13);
    if(snow||desert)chunk(0,.46*size,0,1.33*size,.56*size,1.01*size,snow?'#ffffff':'#ed9d5c','crown',.13);
    ground.shade(p.x,p.z,size+1.2,.31);
  }

  function palm(p,size){
    const h=size*(3.75+random()),yaw=random()*tau;
    add('trunk',p.x,p.height+h*.44,p.z,.53*size,h*1.12,.53*size,timber,yaw);
    for(let i=0;i<7;i++){
      const l=size*(2.18+random()*.8);
      add('leaf',p.x,p.height+h,p.z,l,l,l,['#176c55','#4c9c3a','#7ebf38','#2b8743'][i%4],yaw+i*tau/7,i%2?.14:-.12);
    }
    add('crown',p.x,p.height+h,p.z,.81*size,.79*size,.78*size,'#a1bc34');
    ground.shade(p.x,p.z,size*2.65);
  }

  function pine(p,s){
    const warm=autumn&&random()>.48;
    const colors=snow?['#204958','#c8dee6','#f5fdff']:warm?['#97422e','#de6e25','#ffb12e']:
      random()>.47?['#10534a','#21734e','#57a147']:['#134b41','#1c6850','#36844c'];
    const yaw=random()*tau;
    add('trunk',p.x,p.height+s*.5,p.z,.53*s,2.04*s,.53*s,timber);
    for(let i=0;i<3;i++){
      const w=s*(4.15-i*.86);
      add('pine',p.x,p.height+s*(2.1+i*1.32),p.z,w,s*3.26,w,colors[i],yaw+i*.7);
    }
    ground.shade(p.x,p.z,s*3.25,.47);
  }

  function bush(p,size) {
    const f=model(p,random()*tau);
    const colors=desert?['#82642e','#b8a33e','#d8c94d']:snow?['#385c6c','#e5f2ff','#ffffff']:
      autumn?['#876023','#ca7026','#efaa32']:['#1b6045','#448d36','#90b33b'];
    for(let i=0;i<3;i++){
      const w=size*(1.28-i*.15);
      f((i-1)*size*.6,w*.25,0,w,w*.83,w,colors[i],'crown');
    }
  }

  function lighthouse(p){
    const f=model(p);
    f(0,0,0,6,2,5,'#726d66','crown');
    f(0,.89,0,4.1,.28,4.1,ink,'disc');
    for(let i=0;i<4;i++){
      const d=3.12-i*.29;
      f(0,1.66+1.28*i,0,d,1.29,d,i%2?red:white,'disc');
    }
    f(0,6.19,0,3.4,.33,3.4,ink,'disc');
    f(0,6.91,0,1.62,1.22,1.62,'#ffe07b','light');
    for(const i of [-1,1])for(const j of [-1,1])f(i*.84,6.94,j*.84,.16,1.28,.16,ink);
    f(0,8.11,0,3.33,1.24,3.33,red,'pine');
    f(0,8.87,0,.1,.74,.1,ink);
    for(let i=0;i<4;i++)f(1.58-i*.145,1.61+i*1.28,0,.05,.57,.41,ink);
  }

  function chalet(p,wood) {
    const f=model(p),wall=wood?'#b75432':pick(['#f0c274','#eb9374','#ffe3ab']);
    f(0,.12,0,6.5,2.32,8.5,'#83726b');
    f(0,2.5,0,5.9,2.72,8.2,snow?'#b33428':wall);
    f(0,4,0,4.4,1,8.1,wall);
    f(0,4.54,0,2,.68,8.1,wall);
    for(const side of [-1,1]){
      f(side*1.66,4.38,0,3.93,.29,9.3,snow?'#fffcf6':wood?'#284352':'#c34823','box',0,-side*.44);
      for(let i=-1;i<=1;i++){
        f(side*2.97,2.55,i*2.68,.12,1.48,1.49,white);
        f(side*3.05,2.55,i*2.68,.09,1.13,1.16,wood?'#ffc84e':'#265560',wood?'light':'box');
      }
      f(0,2.41,side*4.12,2.21,2.53,.11,wood?timber:team);
    }
    f(1.88,5.09,2.37,.82,2.09,.85,wood?red:white);
    f(1.88,6.18,2.37,.96,.19,.97,ink);
    if(wood){
      for(let i=0;i<3;i++)for(let j=0;j<3-i;j++){
        const x=(j+.5*i-1)*.67,y=1.39+i*.59;
        f(x,y,-6.11,.7,3.54,.7,timber,'disc',Math.PI/2);
        f(x,y,-7.89,.6,.04,.6,'#f1b568','disc',Math.PI/2);
      }
      f(0,.33,-6.12,3.21,1.39,3.9,'#7a6547');
    }
  }

  function tower(p,h,signal){
    const f=model(p),side=signal?6:4+random()*4;
    const light=pick([accent,'#ffe0a3','#91d9ff','#f672bb']);
    f(0,h*.5-1,0,side,h+2,side,pick(['#233147','#324360','#2f314f']));
    const n=Math.floor(h/2);
    for(let i=1;i<n;i+=2){
      f(0,i*2,0,side+.04,.43,side+.04,random()>.4?light:'#516383','light');
    }
    f(0,h+.11,0,side+.33,.42,side+.33,light,'light');
    f(0,h+.61,0,side*.58,1,side*.48,ink);
    if(signal){
      f(0,h+4,0,.33,7,.33,ink);
      f(0,h+7.5,0,.5,.5,.5,red,'light');
      f(-side*.5,h*.51,-side*.5,.26,h*.84,.26,light,'light');
    }
  }

  function market(p){
    const f=model(p);
    f(0,.06,0,5.55,1.1,8.51,timber);
    for(const x of [-2,2])for(const z of [-3.5,3.5])f(x,1.75,z,.16,3.41,.16,ink);
    for(let i=0;i<9;i++)for(const side of [-1,1]){
      f(side*1.32,3.55,(i-4)*.94,2.86,.17,.96,i%2?white:accent,'box',0,-side*.3);
    }
    f(0,1.04,0,3.46,.86,7.29,team);
    for(let i=0;i<5;i++)f(0,1.62,(i-2)*1.37,3,.37,1.23,pick([red,'#83b236','#ffaa19']));
  }

  function boat(p) {
    const f=model(p,p.heading,sea);
    f(0,.21,0,2.1,.69,5.5,white);
    f(0,.57,0,2.22,.22,5.65,team);
    f(0,.78,-.18,1.82,.26,3.59,timber);
    f(0,1.16,.54,1.55,.64,1.64,'#3d6679');
    f(0,1.56,.54,1.82,.14,1.9,white);
    f(0,2.11,.54,.07,1.02,.07,ink);
    f(0,2.46,.89,.08,.42,.65,accent);
  }

  // Signature landmarks frame the opening turn and repeat only where the
  // route calls for a village, skyline or spectator paddock.
  function landmark(m,side,offset,r,make) {
    const p=verge(m,side,offset);
    if(!free(p,r)||p.height<sea+.21)return;
    make(p);reserved.push({...p,r});ground.shade(p.x,p.z,r+1);
  }
  if(kind==='sunset'||kind==='cape')landmark(32,-1,8.4,5,lighthouse);
  else if(forest)landmark(30,kind==='forest'?1:-1,8.8,7,p=>chalet(p,true));
  else if(!city)landmark(30,desert?1:-1,7,5.4,market);
  if(city) {
    for(let m=0;m<circuit.length;m+=12)for(const side of [-1,1]){
      const h=6+random()*4;
      landmark(m,side,11.4,4.2,p=>tower(p,h,false));
    }
    for(let m=0;m<circuit.length;m+=15){
      const h=12+random()*10;
      const p=verge(m,-1,27);
      if(p.d<21)continue;
      if(kind==='bund')p.height=sea;
      tower(p,h,true);
    }
  }
  if(kind==='amalfi'||kind==='harbor'||kind==='marina'||desert) {
    for(let m=79;m<circuit.length;m+=52) {
      landmark(m,random()>.5?1:-1,8,5.5,kind==='amalfi'?p=>chalet(p,false):market);
    }
  }
  if(desert){
    // Date palms and sunlit sandstone at the water's rim.
    for(let n=0;n<20;n++){
      const a=n*tau/20,r=21+random()*5,x=ground.cx+Math.cos(a)*r*.8,z=ground.cz+Math.sin(a)*r*1.52;
      const p={x,z,...ground.at(x,z)};
      if(p.d>10&&p.height>sea+.1)palm(p,.88+random()*.6);
    }
    for(let m=25;m<90;m+=5.5){
      const p=verge(m,-1,6.2+random()*3.2);
      if(free(p,2.9)&&p.height>sea+.2)palm(p,.7+random()*.36);
    }
    for(let m=0;m<circuit.length;m+=39){
      const p=verge(m,-1,22+random()*10);
      if(p.d<14)continue;
      const f=model(p),n=2+Math.floor(random()*3);
      for(let i=0;i<n;i++){
        const w=14-i*2;
        f(0,i*2.23-1,0,w,3.01,w,i%2?'#dd8050':'#ae5531','trunk');
      }
      f(0,n*2.23-1.81,0,15-n*2,.92,15-n*2,'#efb46c','trunk');
    }
  }

  for(let m=0;m<circuit.length;m+=5.1)for(const side of [-1,1]){
    const p=verge(m+random()*2,side,3.95+random()*4.7);
    if(!free(p,1.3)||p.height<sea+.15)continue;
    const t=random(),size=.62+random()*.53;
    if(t<(forest ? .12 : .24)||p.d<4.32||desert||city){
      if(t<.16||desert)rock(p,size*1.56);
      else bush(p,size);
    }else if(t<.9){
      const scale=Math.min(size,p.d*.131);
      if(kind==='jungle'||coastal&&!autumn)palm(p,scale);
      else pine(p,scale);
    }else bush(p,size);
  }
  if(forest||autumn||kind==='speedway'){
    for(const offset of [9,14,22,35])for(let m=0;m<circuit.length;m+=7.7){
      const p=verge(m,random()>.46?-1:1,offset+random()*3.3);
      if(p.height<sea+.1||p.d<7.5||!free(p,2))continue;
      const size=Math.min(p.d*.12,.75+random()*.86);
      if(random()<.23)rock(p,3.38*size);
      else if(kind==='jungle')palm(p,size);
      else pine(p,size);
    }
  }
  if(coastal||kind==='bund'){
    for(let m=0;m<circuit.length;m+=15){
      const p=verge(m,-1,18+random()*8);
      if(p.height>sea-.46||p.d<15)continue;
      if(random()>.48)boat(p);
      else{
        add('disc',p.x,sea+.28,p.z,.9,.66,.9,red);
        add('disc',p.x,sea+.69,p.z,.55,.33,.55,white);
      }
    }
  }
  // Signs face the approaching driver and point through the bend. Skip the
  // immediate surroundings of the split gates to avoid competing markers.
  for(let m=13;m<circuit.length-7;m+=7.5){
    const h=circuit.at((m+5)/circuit.length).heading-circuit.at((m-5)/circuit.length).heading;
    const turn=Math.atan2(Math.sin(h),Math.cos(h));
    if(Math.abs(turn)<(desert ? .14 : .22)||TIME_ATTACK_GATES.some(u=>Math.abs(m-u*circuit.length)<4.5))continue;
    const dir=Math.sign(turn),p=verge(m,-dir,1.68);
    if(p.d<1.4)continue;
    const f=model(p,p.heading-dir*.53,p.y);
    f(0,.64,0,.16,1.42,.16,ink);
    f(0,1.49,0,1.59,1.23,.15,ink);
    for(const side of [-1,1])f(0,1.49+side*.21,-.1,.93,.26,.08,city?accent:'#ffcc46','light',0,-side*dir*.56);
  }
  // A small moving-pace reference at the edge of the road. These posts
  // sit outside both curbs, never on a racing line or above the vehicle.
  for(let m=3;m<circuit.length;m+=11)for(const side of [-1,1]){
    const p=verge(m,side,1.29);
    if(p.d<.74)continue;
    const f=model(p,p.heading,p.y);
    const pennant=m<17||m%67<5;
    const h=pennant?3.45:1.05;
    f(0,h*.5,0,.14,h,.17,ink);
    f(0,h-.23,0,.19,.43,.21,accent,'light');
    if(pennant){
      f(0,h-.57,.68,.09,1.07,1.22,team);
      f(0,h-.22,.68,.12,.33,1.26,accent);
      f(0,h-1.03,.68,.12,.16,1.26,white);
    }
  }
}
