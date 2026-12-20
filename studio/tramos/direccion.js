// Visual studies for official layouts. Call once after World.build in place of
// buildTimeAttackVenue. No physics, input, collision or race settings are changed.
import * as T from 'three';
import {buildVenueBackdrop} from '../../src/time-attack-venue.js';
import {applyBiomeArt} from '../../src/biome-art.js';
import {rallyLocation} from '../../src/rally-landscape.js';
import {stageType} from '../../src/rally-stage.js';

const tau=2*Math.PI;
const C=value=>new T.Color(value);
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,v)=>T.MathUtils.smoothstep(v,a,b);
const seedRandom=i=>()=>((i=Math.imul(1664525,i)+1013904223|0)>>>0)/4294967296;

// Key, sky, reflected light, mist, key/fill intensities, elevation, exposure.
const light={
 noon:[0xffedcc,0xc4ecff,0x7dbb98,0x9ce4ee,3.78,2.23,79,1.08],
 fire:[0xffb178,0xabbaff,0xb46151,0xffb78a,4.6,2.03,49,1.09],
 clear:[0xffe0b0,0x9ac9ff,0xbb8865,0xf9d8ae,4.32,1.92,58,1.07],
 dusk:[0xffadb5,0x9abaff,0xd17993,0xffacbf,3.75,2.32,45,1.09],
 blue:[0xa4b8ff,0x91bbff,0x51628e,0x453c88,2.17,1.69,67,1.15],
 polar:[0x92edff,0x5b89ef,0x5f70a4,0x346895,2.04,1.51,50,1.07],
 lush:[0xffedb2,0xafe0ed,0x66ab6f,0x93dfac,4.26,2.1,63,1.14],
 magma:[0xffad81,0xb098da,0xff8224,0xff9c60,3.7,1.81,42,1.12],
 city:[0xa8b4ff,0x85adff,0xbc588d,0x415493,2.34,2.14,69,1.12],
 wine:[0xff958a,0x9e92d1,0x64224a,0xba5577,2.07,1.94,61,1.09],
 alpine:[0xfff1e4,0x9ac5ff,0xabbcea,0xcbe3ff,3.52,2.18,59,1.03],
};
// Sun rig, low and high ground, sand, water, livery, detail, wear bed or road.
const palettes={
 sahara:[
  'clear e7a24d ffd385 ffd592 00c6c7 fff2c7 307596 d28c43',
  'fire e49c50 ffd687 ffda91 0b939d ffa54a 873336 f49d59',
  'blue 887fb0 c5beda 909bc7 13889d ffb638 944c53 8678a8'],
 norway:[
  'alpine 84bcea e9f6ff e0f0ff 008bbc e1322a 13639e 80add7',
  'polar 294f9a c4f4ff 84dcfc 27bdbd 43fff9 164b9a 6398ca',
  'dusk 909dd7 fff6e8 ffe6f2 345699 ff5d2a 42335d 9c9fc0'],
 reunion:[
  'lush 174537 80ae3b 608333 127a80 f7b327 2f625d a46139',
  'magma 36283b 70493d b65335 b64122 ffa522 651b35 99543a',
  'blue 042962 257b8f 182440 00bb9a 2effed 673dba 52658a'],
 woodland:[
  'lush 387d38 b5d451 9c8d35 25765a f9c333 214844 736b62',
  'fire 97442f f3a542 ab702b 306579 ff9d28 6b2035 574a54',
  'blue 104145 3cb8af 405e82 225678 ffad35 124172 414d66'],
 grandprix:[
  'noon 278348 90c744 cab194 0a8aaa ec3d23 193566 414950',
  'city 0f2845 456596 554592 056c98 44f6ff 6f24df 37425d',
  'fire 467342 b7bf61 c0804c 117492 f4e1ad 247886 464753'],
 amalfi:[
  'noon 83b044 ced965 f5c889 008fbb fffaec 2e78c4 4a5062',
  'clear d99b63 ffe09c ffc889 009cae f37b50 ffe1a4 675963',
  'blue 165068 5e8fa5 9388a3 153d94 ffcc5d 397796 485173'],
 tokyo:[
  'city 26324f 51347d 335888 243373 1cffff f8009a 334566',
  'noon 718577 b8b59d bfa697 24aeb5 e94d44 f7e8d0 484859',
  'wine 351f3f 754243 702141 353771 ff3e26 ffa338 494252'],
 bund:[
  'wine 52263e 965372 593839 764061 ffbb37 e52127 59405c',
  'clear 967960 d5b890 c1ae91 1589a0 f4d69a 255c68 605b5d',
  'city 302967 6658b7 74619a 304cbe 45f1ff e751f6 3c4973'],
 pyrenees:[
  'noon 477d3b abc942 b3b579 269b9f d73835 285035 444a55',
  'fire 845225 e4a433 b87042 688383 ffbe3c 7a3530 5c4b4d',
  'alpine 97bad2 eaf9fe d2f1fd 27709a 37d6ff 185d94 475a77']
};

function setLight(world,p){
  // The selected forest, jungle and canyon use exactly the game's light rig.
  const principal=(!p.version&&['woodland','reunion'].includes(p.id))||(p.id==='sahara'&&p.version===1);
  if(principal){
    const sh=world.sun.shadow;
    Object.assign(sh.camera,{left:-48,right:48,top:48,bottom:-48});
    sh.camera.updateProjectionMatrix();sh.normalBias=.035;sh.bias=-.00015;
    return;
  }
  world.penumbra=0;
  world.renderPipeline.setLens(0);
  const [key,sky,ground,mist,power,fill,elevation,exposure]=
    p.id==='amalfi'&&p.version===1?[0xffdcb0,0xb0d3ff,0xf6a977,0xffdd9a,4.38,2.17,66,1.13]:
    !p.version&&p.id==='grandprix'?[0xffdf9f,0xa0bfff,0x8a976e,0xffdeae,4.68,1.82,54,1.11]:
    light[p.rig];
  const {sun,hemisphere,renderer,scene}=world;
  sun.color.setHex(key);sun.intensity=power;sun.shadow.intensity=.86;
  // Soft lateral shadow with sufficient resolution for the small car.
  const sh=sun.shadow;
  Object.assign(sh.camera,{left:-39,right:39,top:39,bottom:-39});
  sh.camera.updateProjectionMatrix();sh.normalBias=.022;sh.bias=-.00011;sh.radius=2.3;
  const azimuth=p.id==='sahara'?1.06:p.rig==='fire'||p.rig==='dusk'?.94:2.08;
  world.sunOffset.set(96*Math.cos(azimuth),p.id==='sahara'?72:elevation,96*Math.sin(azimuth));
  sun.position.copy(sun.target.position).add(world.sunOffset);
  hemisphere.color.setHex(sky);hemisphere.groundColor.setHex(ground);hemisphere.intensity=fill;
  renderer.toneMappingExposure=exposure;
  scene.background=new T.Color(mist);scene.fog=new T.Fog(mist,79,196);
  world.mistDepth=p.night?62:153;
  world.shadowReady=false;
}

// Real ruts and low, irregular shoulders on the shared terrain surface. Local
// normal and albedo response fades naturally into the surrounding material.
function terrainStudy(land,p) {
  const geom=land.geometry,position=geom.getAttribute('position'),trail=geom.getAttribute('aTrail');
  const {material}=land;
  const stage=p.stage;
  if((['norway','reunion'].includes(p.id)&&!p.version)||(p.id==='sahara'&&p.version===1))return;
  if(stage){
    const color=geom.getAttribute('color');
    const high=C(p.top),low=C(p.base),tint=C(p.sand),tmp=C(0);
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),z=position.getZ(i),d=trail.getZ(i),y=position.getY(i);
      const wave=Math.sin(z*.35+x*.56)+.69*Math.sin(x*.43-z*.29)+.3*Math.cos(z*.76);
      const ramp=smooth(-.93,1.43,d+.26*wave)*(1-smooth(2.1,6.6,d));
      const heave=(stage==='snow'?.5:stage==='sand'?.32:.18)*ramp*(.73+wave*.26);
      if(y>-.45)position.setY(i,y+heave);
      const intensity=1+wave*.033+Math.sin(x*11.31-z*7.4)*.031;
      tmp.copy(low).lerp(high,clamp(.45+wave*.31)).lerp(tint,1-smooth(1.4,8,d+.73*wave));
      tmp.multiplyScalar(intensity);
      color.setXYZ(i,tmp.r,tmp.g,tmp.b);
    }
    geom.computeVertexNormals();
    material.defines={...material.defines,[(stage+'_'+p.id+'_'+p.version).toUpperCase()]:1};
    const base=material.onBeforeCompile;
    material.onBeforeCompile=shader=>{
      base(shader);
      shader.fragmentShader=shader.fragmentShader.replace('smoothstep(width*.2,width+aa,dist)','smoothstep(width*.11,width*1.7+aa,dist)');
      shader.uniforms.bedTint={value:C(p.road)};
      shader.uniforms.rockHalo={value:C(p.accent)};
      shader.fragmentShader='uniform vec3 bedTint,rockHalo;\n'+shader.fragmentShader.replace(
       'diffuseColor.rgb=mix(diffuseColor.rgb,worn,wear)*(1.-slope*.052);',`
        float cuts=sin(dot(q,vec2(.68,.89))+.62*waves+.43*breath);
        float noiseG=texture2D(map,vMapUv*vec2(2.1,1.4)).r-.89;
        float grooves=clamp(brushed*.58+lines*.72-.58*rim,0.,1.25);
        float edgeD=vTrail.z+.28*waves+.24*cuts+noiseG*.81;
        float compaction=1.-smoothstep(-.9,.68,edgeD);
        float dimple=1.-smoothstep(.09,1.48,abs(edgeD+.58));
        vec3 compression=bedTint*(1.09-.092*grooves+.037*waves+.33*noiseG);
        compression*=1.-.121*clamp(lines,0.,1.2)+.068*rim;
        vec3 bed=mix(compression,worn,${stage==='mud'?'.19':'.21'});
        vec3 grit=diffuseColor.rgb*(1.+noiseG*.63+.034*cuts);
        diffuseColor.rgb=mix(grit,bed,compaction);
        diffuseColor.rgb*=1.-dimple*.08-.046*brushed*compaction;
        diffuseColor.rgb+=grit*.112*(1.-smoothstep(.07,.72,abs(edgeD-1.3)));
        ${stage==='mud'?`
          float stillWater=waves+.24*breath+.082*cuts+.08*wind-.18*brushed-.32*lines+.77*noiseG;
          float wetIsland=smoothstep(1.34,1.51,stillWater);
          diffuseColor.rgb*=1.-.17*exp(-abs(edgeD+.08)*3.2);
          float bankGlint=(1.-smoothstep(.012,.118,abs(stillWater-1.48)))*.58;
          float rippleGlint=smoothstep(.65,1.,sin(q.x*4.2+q.y*7.1+.26*wind+waves))*smoothstep(.08,.96,sin(q.x*3.4+q.y*.98));
          bankGlint+=rippleGlint*wetIsland*.47;
          vec3 puddleColor=${p.version===1?'vec3(.43,.17,.11)':p.version===2?'vec3(.025,.30,.47)':'vec3(.17,.26,.28)'};
          diffuseColor.rgb=mix(diffuseColor.rgb,puddleColor*(.91+bankGlint*compaction+.19*breath),wetIsland*.78*wear*compaction);
        `:''}
        ${stage==='snow'?`
          float glint=texture2D(map,vMapUv*vec2(.91,.85)).g;
          diffuseColor.rgb+=vec3(1.,1.,1.)*.13*smoothstep(.935,.978,glint);
          ${p.version===1?'diffuseColor.rgb+=vec3(.0,.35,.18)*(.5+.5*sin(q.x*.29+q.y*.24+.42*waves))*(1.-wear);':''}
        `:''}
        ${stage==='sand'?`
          float windGrain=sin(dot(q,vec2(3.,4.29))+.45*cuts+1.3*waves);
          diffuseColor.rgb*=1.+windGrain*(1.-compaction)*.072;
          ${p.version===2?`
            float salt=smoothstep(.37,.79,wind*.21+.37*waves+.2*cuts+noiseG)*smoothstep(1.28,2.31,edgeD);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.84,.96),salt*.54);
          `:''}
        `:''}
       `);
    };
  }
}

// Instanced local props, pooled by shape and shared materials. Vertex data and
// placement are anchored in track coordinates so the study can be driven.
function makeKit(root,circuit,p) {
  const g=root.getObjectByName('rally-terrain').geometry;
  const a=g.getAttribute('position');
  let w=1;while(w<a.count&&a.getZ(w)===a.getZ(0))w++;
  const step=a.getX(2)-a.getX(1),ox=a.getX(1)-step,oz=a.getZ(w)-step;
  function height(x,z){
    const u=(x-ox)/step,v=(z-oz)/step,i=Math.floor(u),j=Math.floor(v),r=u-i,s=v-j;
    const k=j*w+i;if(k<0||k+w+1>=a.count)return 0;
    return r+s<1?a.getY(k)*(1-r-s)+a.getY(k+1)*r+a.getY(k+w)*s:
      a.getY(k+1+w)*(r+s-1)+a.getY(k+1)*(1-s)+a.getY(k+w)*(1-r);
  }
  const shape={
    box:()=>new T.BoxGeometry(),rock:()=>new T.DodecahedronGeometry(.5),
    gem:()=>new T.OctahedronGeometry(.5),
    cylinder:()=>new T.CylinderGeometry(.5,.5,1,12),
    cone:()=>new T.ConeGeometry(.5,1,10),
    ring:()=>new T.TorusGeometry(.48,.022,6,44),
    half:()=>new T.SphereGeometry(.5,12,6,0,Math.PI*2,0,Math.PI*.5),
    sphere:()=>new T.SphereGeometry(.5,12,8),
    blade:()=>leaf(),
    glow:()=>new T.PlaneGeometry(),
  };
  function leaf(){
    const points=[],indices=[];
    for(const [i,[z,u,y]] of [[0,.04,0],[.32,.42,.36],[.6,.45,.45],[.85,.27,.33],[1,.015,.09]].entries()){
      points.push(-u,y-.24*u,z,0,y,z,u,y-.24*u,z);
      let n=i*3;
      if(n)indices.push(n-3,n,n-2,n-2,n,n+1,n-2,n+1,n-1,n-1,n+1,n+2);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(indices);geo.computeVertexNormals();
    return geo;
  }
  const sets=new Map(),pivot=new T.Object3D(),rng=seedRandom(32+p.version*382+Math.floor(circuit.length));
  const coord=(m,side,d)=>{
    const q=circuit.at(m/circuit.length,side*(circuit.widthAt(m/circuit.length)*.5+d));
    return {...q,m,side,d,y:height(q.x,q.z)};
  };
  function add(x,y,z,b,h,l,col,type='box',yaw=0,tilt=0,roll=0){
    const batch=type+(typeof col==='string'&&col[0]==='+'?'+':'');
    if(!sets.has(batch))sets.set(batch,{type,items:[]});
    pivot.position.set(x,y,z);pivot.rotation.set(tilt,yaw,roll,'YXZ');pivot.scale.set(b,h,l);pivot.updateMatrix();
    sets.get(batch).items.push([pivot.matrix.clone(),C(batch.endsWith('+')?col.slice(1):col)]);
  }
  function local(q,yaw=q.heading+(q.side<0?Math.PI:0),factor=1){
    const c=Math.cos(yaw)*factor,s=Math.sin(yaw)*factor;
    const f=(x,y,z,b,h,l,col,type='box',turn=0,tilt=0,roll=0)=>add(q.x+x*c+z*s,q.y+y*factor,q.z+z*c-x*s,b*factor,h*factor,l*factor,col,type,yaw+turn,tilt,roll);
    f.glow=(x,y,z,size,col)=>f(x,y,z,size,size,1,col,'glow');
    return f;
  }
  function finish(){
    const solid=new T.MeshLambertMaterial({side:T.DoubleSide,flatShading:true});
    const emit=new T.MeshBasicMaterial({toneMapped:false,side:T.DoubleSide});
    const geometries={};
    for(const [batch,{type,items}] of sets){
      const emissive=batch.endsWith('+');
      const mat=type==='glow'?glowMaterial():emissive?emit:solid;
      const mesh=new T.InstancedMesh(geometries[type]??=shape[type](),mat,items.length);
      items.forEach(([m,c],k)=>{mesh.setMatrixAt(k,m);mesh.setColorAt(k,c)});
      mesh.name='study-'+batch;mesh.castShadow=mesh.receiveShadow=!emissive&&type!=='glow';mesh.computeBoundingSphere();
      root.add(mesh);
    }
  }
  return {add,local,coord,height,rng,finish,ground:g,circuit,root};
}

function glowMaterial(){
  return new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying vec2 vGlow; varying vec3 vLit;
      void main(){
        vGlow=position.xy*2.;vLit=instanceColor;
        vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        center.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
        center.z+=.12;
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      varying vec2 vGlow; varying vec3 vLit;
      void main(){
        float r=dot(vGlow,vGlow);
        float alpha=pow(max(0.,1.-r),3.)*(.12+.68*exp(-20.*r));
        gl_FragColor=vec4(vLit,alpha);
      }`
  });
}


// Repaint only tagged batches. Palettes affect geometry, pavement response,
// scene lighting and the reflection colour, never the camera framebuffer.
function styleBatches(root,world,p){
  const {id,version:v,night}=p;
  const tint=(name,fn)=>{
    const layer=root.getObjectByName('venue-'+name);if(!layer)return;
    const c=C(0),m=new T.Matrix4(),pos=new T.Vector3();
    for(let i=0;i<layer.count;i++){
      layer.getColorAt(i,c);layer.getMatrixAt(i,m);pos.setFromMatrixPosition(m);
      const value=fn(c,i,pos,m);
      if(value)layer.setColorAt(i,typeof value==='string'?c.set(value):value);
    }
    layer.instanceColor.needsUpdate=true;
  };
  const winter=id==='norway'||id==='pyrenees'&&v===2;
  const fall=id==='woodland'&&v===1||id==='pyrenees'&&v===1;
  const pine=winter?['#124464','#9ebbd9','#f5faff']:fall?['#7d2e16','#c74a0f','#ffb419']:
    night?['#09375b','#166071','#1d947f']:['#0c534b','#218a56','#55ae42'];
  tint('pine',(c,i)=>pine[i%3]);
  tint('leaf',(c,i)=>{
    if(id==='sahara'&&v===1)return null; // colour is painted into the palm canopy
    if(id==='reunion'&&v===1)return ['#481934','#832227','#351523','#933e26'][i%4];
    if(night)return ['#13416d','#097a79','#11619f','#37d3b3'][i%4];
    return ['#006958','#53a52e','#80c726','#0d864b'][i%4];
  });
  tint('crown',(c,i)=>{
    if(fall&&c.g>c.r)return ['#9d3015','#e04c12','#f7930e'][i%3];
    if(winter&&c.g>c.r)return i%3?'#e8f6ff':'#6ba2c0';
    if(night&&c.g>c.r)return i%2?p.water:'#247e92';
    if(id==='reunion'&&v===1)return '#402a35';
    return null;
  });
  const pastel=id==='tokyo'&&v===1||id==='bund'&&v===1;
  tint('box',(c,i,pos,m)=>{
    const h=new T.Vector3().setFromMatrixScale(m).y;
    if(h>3&&p.city)return pastel?['#a69994','#f1d8ac','#a79a92'][i%3]:['#182348','#20294f','#263660'][i%3];
    if(c.g>.5&&c.r<.09&&c.b>.5)return p.accent;
    return null;
  });
  tint('light',(c,i)=>c.r>.77&&c.b<.1&&!p.city?null:(i%2?p.accent:p.team));
  const curbs=world.environment.getObjectByName('track-curbs');
  if(curbs){
    const red=C(p.city||night||id==='grandprix'&&v===2?p.team:v===1?'#de5b20':'#dc2d2b');
    const white=C(p.city||night?p.accent:'#fff7db');
    const attr=curbs.geometry.getAttribute('color'),color=C(0);
    for(let i=0;i<attr.count;i++){
      const c=attr.getY(i)<.16?red:white;
      color.copy(c).multiplyScalar(Math.min(1,attr.getX(i)*1.21));
      attr.setXYZ(i,color.r,color.g,color.b);
    }
    attr.needsUpdate=true;
  }
  const mat=world.roadMaterials[0];
  mat.color.set(p.road);
  const wet=p.city&&!pastel||night;
  mat.userData.conditions.set(wet?.9:0,0,winter?.8:0,0);
  mat.roughness=wet?.53:.86;
  if(id==='reunion'&&v===1){
    const falls=root.getObjectByName('venue-falls');
    if(falls){
      const old=falls.material;
      falls.material=new T.MeshBasicMaterial({toneMapped:false});old.dispose();
      tint('falls',(c,i)=>i%2?'#ff4d0e':'#ffb326');
    }
  }
  if(wet||fall||pastel){
    const compile=mat.onBeforeCompile,cache=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>cache+'-direction-'+id+v;
    mat.onBeforeCompile=shader=>{
      compile(shader);
      shader.uniforms.ribbonA={value:C(p.accent)};
      shader.uniforms.ribbonB={value:C(p.team)};
      shader.fragmentShader='uniform vec3 ribbonA,ribbonB;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
        ${wet?`
        float variation=sin(roadM.y*.92+roadPatch*3.5)+noiseBand*3.;
        float leadBank=roadM.x>0.?1.:0.;
        float flicker=.5+.5*sin(roadM.y*.36+leadBank*2.);
        float sweep=abs(apron-1.08-.6*roadSweep-.07*variation);
        float streak=(1.-smoothstep(.08,1.47,sweep))*(.17+.77*flicker);
        float ink=(1.-smoothstep(0.,4.8,apron))*.13;
        vec3 rimLight=mix(ribbonB,ribbonA,leadBank);
        outgoingLight+=rimLight*(streak*.24+ink)*(.43+wetPatch*.39+sin(roadM.y*7.+variation)*.12);
        `:''}
        #include <opaque_fragment>`);
    };
  }
}

const white='#fff6de',ink='#182740',oak='#874122',brass='#e8a044',red='#ef3424';

function palm(f,rng,night=false){
  const c=night?['#145772','#147b80','#348e94','#11af9e']:['#147648','#41901d','#97bd23','#67a821'];
  f(0,1.03,0,.48,2.62,.49,'#773c23','cylinder',0,0,.12);
  f(-.08,3.25,0,.36,2.16,.37,'#975122','cylinder',0,0,-.19);
  for(let j=0;j<11;j++){
    const l=1.99+rng()*.89;
    f(.11,4.22,0,.84,l*.61,l,c[j%4],'blade',tau*j/11,j%3*.18-.05);
  }
  for(let i=0;i<3;i++)f((i-1)*.34,4.18,.3,.43,.52,.46,brass,'rock');
}
function fir(f,snow=false){
  f(0,.71,0,.4,2.7,.4,oak,'cylinder');
  for(let i=0;i<3;i++){
    const w=3.63-i*.7;
    f(0,1.88+i*1.14,0,w,3.13,w,['#173a43','#0d5c56','#247465'][i],'cone');
    if(snow)f(0,2.37+i*1.14,0,w*.89,2.56,w*.89,['#abc8df','#d7eeff','#fffcf4'][i],'cone');
  }
}
function crown(f,rng,colors){
  f(0,1.1,0,.43,2.95,.46,'#653728','cylinder');
  for(const s of [-1,1])f(s*.31,2.35,0,.29,1.78,.29,'#67392c','cylinder',0,0,-s*.62);
  for(let j=0;j<7;j++){
    const a=tau*j/7,sz=1.68+.6*rng();
    f(Math.cos(a)*1.14,2.75+rng(),Math.sin(a)*1.19,sz,sz*.92,sz,colors[(j+1)%3],'rock',a);
  }
  f(.03,4.35,0,3.1,2.9,3.1,colors[2],'rock');
}
function wildflower(f,hue){
  for(let i=0;i<6;i++)f(0,0,0,.53,1.26,.79,i%2?'#479322':'#266f43','blade',i*tau/6,-i*.1);
  for(let i=0;i<3;i++)f(i*.35-.27,.87-.26*(i%2),i*.2,.28,.39,.28,hue,'rock',i*.2,-.18,.32);
}
function house(f,wall,roof,lit=false,snow=false){
  f(0,0,0,4.6,1.29,5.83,'#664e4d');
  f(0,1.67,0,4.48,2.67,5.61,wall);
  f(0,2.91,0,3.49,1.33,5.56,wall);
  f(0,3.42,0,1.66,1.42,5.46,wall);
  for(const s of [-1,1]){
    f(s*1.28,3.62,0,3.08,.27,6.31,roof,'box',0,0,-s*.57);
    if(snow)f(s*1.31,3.82,0,3.13,.24,6.39,'#eff8ff','box',0,0,-s*.57);
    f(0,1.4,s*2.81,.94,2.13,.18,oak);
    f(0,2.04,s*2.94,.57,.7,.1,lit?'+#ffcf5c':'#146678');
  }
  for(const z of [-1.76,0,1.76]){
    f(-2.28,1.73,z,.18,1.48,1.29,white);
    f(-2.38,1.73,z,.13,1.02,.94,lit?'+#ffdf77':'#1a465e');
    f(-2.46,1.73,z,.06,1.02,.085,white);
    f(-2.46,1.73,z,.06,.083,.94,white);
    if(lit)f.glow(-2.48,1.75,z,2.53,'#ff812e');
  }
  f(.39,4.37,1.61,.55,1.9,.71,'#985335');
  f(.39,5.29,1.61,.73,.23,.86,white);
}
function gondola(f,cap){
  f(0,2.42,0,.37,5.92,.42,ink);
  f(0,5.19,0,4.3,.34,.51,ink);
  for(const s of [-1,1]){
    f(s*1.68,5.42,0,.075,.075,13.46,'#192343');
    f(s*1.68,4.82,s*2.29,.12,1.42,.15,ink);
    f(s*1.68,3.42,s*2.29,1.97,1.85,2.07,cap);
    f(s*1.68,3.79,s*2.29,2,1.03,2.12,'#173353');
    f(s*1.68,4.33,s*2.29,2.15,.18,2.16,white);
    f(s*1.68,2.79,s*2.29,2,.12,2.12,white);
  }
}

function desert(kit,p) {
  if(p.version===1)return;
  const {coord,local,rng}=kit;
  if(p.version===0){
    // Lush splash of blue in a basin beyond the wheel corridor.
    for(const m of [182,463]){
      const q=coord(m,1,10.6);
      saltPool(kit,q,7.5,13.6,false);q.y=-1.1;
      const f=local(q);
      for(let j=0;j<18;j++)f(rng()*6-3,.951,rng()*15-7.5,rng()*.66+.41,.04,.076,'+#8aebf4');
      for(let i=0;i<12;i++){
        const angle=i*tau/12,s=.25+rng()*.98;
        f(6.58*Math.cos(angle),.84,12.78*Math.sin(angle),s,s*.62,s*.95,i%2?'#d18c3e':'#ecc387','rock',angle);
      }
      for(const [x,z,k] of [[-5,-8,.97],[-6.3,-4,1.3],[-5.8,6,1.15],[-3.7,10,.8]]){
        const tr=(xx,y,zz,b,h,l,c,t,r,a,e)=>f(x+xx*k,1.02+y*k,z+zz*k,b*k,h*k,l*k,c,t,r,a,e);
        palm(tr,rng);
      }
    }
  }
  if(p.version===2){
    saltPool(kit,coord(158,-1,6.6),5.6,7.96,true);
    saltPool(kit,coord(142,1,7.2),5.9,6.2,true);
    for(const m of [181,257,376,555]){
      const f=local(coord(m,1,6));
      for(let j=-1;j<=1;j++){
        const z=j*5.94;
        f(0,.69,z,3.95,1.93,4.67,j?'#8e2d44':'#c86530');
        f(-2.01,.82,z,.21,1.37,1.66,'+#ffae41');
        for(const i of [-1,1])f(i*1.15,2.35,z,2.92,.19,5.33,'#ef9044','box',0,0,-i*.6);
        for(let i=0;i<5;i++)f(-1.19,2.43,z-2.02+i,2.91,.13,.31,'#fff1b5','box',0,0,.6);
        f.glow(-2.08,1.14,z,5.67,'#fb6a1b');
      }
      for(let j=0;j<6;j++){
        const x=-3.6+.31*rng(),z=j*2.64-6.7;
        f(x,.84,z,.12,1.87,.12,oak);
        f(x,1.81,z,.4,.48,.4,'+#ffbc33','sphere');
        f.glow(x,1.8,z,3.38,'#ff9026');
      }
      for(const j of [-8,10,14])palm(local(coord(m+j,1,j===14?4:8)),rng,true);
    }
  }
  for(const [m,side] of [[144,1],[151,-1],[162,1],[167,-1],[169,1],[188,1],[192,-1]]){
    const f=local(coord(m,side,1.53));
    if(p.version===0&&side===1)palm(local(coord(m,side,2.45),undefined,.84),rng);
    if(p.version===2){
      f(.33,.35,0,1.39,1.21,1.78,'#242941','rock');
      f(.85,.47,.94,.72,1.57,.68,'#dbf6ff','gem',.18,.12,.26);
      f(-.21,.27,1.11,.43,.82,.46,'#9cf9ff','gem',.3);
    }
  }
  for(let m=2;m<650;m+=2.7+rng()*3.1){
    const q=coord(m,rng()>.51?1:-1,1.6+rng()*2.7),f=local(q),s=.21+rng()*.81;
    f(0,.11,0,s,.58*s,s,p.version!==2?'#b65b2b':'#514661','rock');
    f(.54,.08,.22,s*.45,.42*s,s*.57,p.version!==2?'#dc893b':'#9686a7','rock');
  }
}

function snowland(kit,p){
  const {coord,local,rng}=kit;
  for(const m of [44,195,308,409]){
    const f=local(coord(m,1,5.17));
    if(p.version===0){
      house(f,'#c5382e',ink,true,true);
      house(local(coord(m+7.61,1,5.7),undefined,.79),'#e88529','#8f2f1c',true,true);
    }
    if(p.version===2)gondola(f,'#ed3918');
  }
  for(let m=0;m<464;m+=1.84+rng()*6.2){
    const q=coord(m,rng()>.35?1:-1,3.08+rng()*2.23);
    if(p.version!==1&&Math.abs(m-197)<8&&q.side===1)continue;
    const f=local(q);
    if(p.version===1){
      for(let i=-1;i<=1;i++){
        const b=.69+rng(),h=i===0?5.23:2+rng()*1.87;
        f(i*.8,h*.3,i*.73,b,h,b*1.14,i===0?'#40e7ef':'#84aafb','gem',.41,.18,-i*.32);
        f.glow(i*.8,h*.42,i*.73,h*.8,'#58fdff');
      }
    }else if(rng()>.35)fir(local(q,undefined,.47+rng()*.47),true);
    else f(0,0,0,2.78,1.39,2.49,'#e2f4fb','rock');
  }
}
function jungle(kit,p){
  const {coord,local,rng}=kit;
  for(let m=1;m<480;m+=2.28+rng()*2.88)for(const side of [1,-1]){
    if(p.version!==0&&rng()<.33)continue;
    const q=coord(m+rng(),side,1.63+rng()*4.66),f=local(q,undefined,.39+rng()*.86);
    if(p.version===0){
      wildflower(f,rng()>.5?'#ff5033':'#ffb321');
      if(rng()>.68)palm(local(coord(m,side,5.7+rng()*4.11),undefined,.82+rng()*.41),rng);
      if(rng()>.53)for(let j=0;j<6;j++)f(.12,.29,-.46,1.17,2.36,1.77,j%2?'#0a643d':'#70b423','blade',j*tau/6,-.42);
    }else if(p.version===1){
      const size=1.09+rng()*2.26;
      f(0,.08,0,size,1.45*size,size*1.21,'#2e2533','rock',rng()*tau,.3);
      for(let j=0;j<4;j++)f(-.44,.1,j*.5-.84,size*.86,.12,.39,'+#ff5612','rock',.38,.07);
      f.glow(-1.11,.41,.31,4.73,'#ff410e');
    }else{
      const tone=rng()>.48?'#38ebff':'#a457ff';
      for(let i=-1;i<=1;i++){
        if(i!==0&&rng()<.48)continue;
        const h=i===0?1.47+rng():.61+rng()*.41;
        f(i*.81,h*.48,i*.47,.26,h,.26,'#d9c8ee','cylinder');
        f(i*.81,h,i*.47,h*.93,h*.49,h*.87,'+'+tone,'half');
      }
      f.glow(.3,1.8,.73,3.9,tone);
    }
  }
}


function woods(kit,p) {
 const {local,coord,rng}=kit,v=p.version;
 const leaves=v===0?['#507729','#8ab916','#b5cf27']:v===1?['#a32612','#e85717','#ffad20']:['#255169','#007773','#138e72'];
 for(let m=1;m<255;m+=4.79)for(const side of [1,-1]){
   const q=coord(m+1.7*rng(),side,3.42+rng()*2.96);
   if(v===2&&Math.abs(m-39)<6&&side===1)continue;
   if(rng()>.32)crown(local(q,undefined,.61+rng()*.38),rng,leaves);
   else fir(local(q,undefined,.73),false);
   const small=local(coord(m,side,1.57+rng()*.9),undefined,.86);
   if(v===0)wildflower(small,rng()<.5?'#ff7634':'#ffe343');
   if(v===1&&rng()<.42){
     for(let n=0;n<2;n++)for(let j=0;j<3-n;j++){
       small((j-1+n*.5)*.46,.26+n*.45,0,.49,2.77,.49,'#9e4321','cylinder',0,Math.PI/2);
       for(const s of [-1,1])small((j-1+n*.5)*.46,.26+n*.45,s*1.4,.39,.02,.39,'#ffbf5a','cylinder',0,Math.PI/2);
     }
   }
   if(v===2){
     for(let j=0;j<3;j++){
       const x=rng()*2,y=.6+rng()*1.62,z=rng()*3-1.5;
       small(x,y,z,.115,.115,.115,'+#fff8ad','sphere');
       small.glow(x,y,z,1.56,'#ffcd28');
     }
   }
 }
 if(v===2)for(const m of [39,117,185,219]){
   const f=local(coord(m,1,4.5));
   for(const x of [-1.25,1.25])for(const z of [-1.28,1.28])f(x,1.75,z,.25,4.5,.25,oak);
   f(0,3.5,0,3.92,.33,3.74,oak);
   f(0,4.13,0,2.9,.94,2.85,'#193852');
   f(0,5.02,0,2.8,1.03,2.7,'+#ffbc53');
   for(const x of [-1.4,0,1.4])for(const z of [-1.35,1.35])f(x,5.1,z,.18,1.36,.18,ink);
   f(0,5.54,0,3.65,.16,3.56,red);
   f(0,6.19,0,4.71,1.24,4.7,ink,'cone',.31);
   f.glow(-1.42,5.01,0,6.87,'#ff9635');
 }
}

function stadium(kit,p) {
 const {coord,local,rng}=kit,v=p.version;
 for(const m of [119,264,409,554]){
   const f=local(coord(m,1,5.4));
   if(v===2){
     for(const x of [-1.5,1.5]){
       f(x,2.57,-1.26,.34,7.21,.35,p.team,'box',0,.46);
       f(x,2.57,1.26,.34,7.21,.35,p.team,'box',0,-.46);
     }
     for(const x of [-.64,.64])f(x,5.64,0,10,10,.19,white,'ring',Math.PI/2);
     for(let i=0;i<14;i++){
       const a=i*tau/14,z=4.92*Math.sin(a),y=4.92*Math.cos(a);
       f(0,5.64+.5*y,z*.5,.11,5,.13,red,'box',0,a);
       f(0,5.07+y,z,1.87,1.21,1.49,i%2?red:p.team);
       f(0,5.31+y,z,1.9,.54,1.51,'#253a54');
       f(0,5.78+y,z,1.92,.19,1.69,white);
     }
     f(0,5.64,0,1.63,2,1.69,'#f7c335','cylinder',0,0,Math.PI/2);
     for(const side of [-1,1]){
       f(0,.92,side*9,5,3.73,5,red,'cylinder');
       for(let j=0;j<5;j++)f(0,3.6+j*.36,side*9,6.69-j*1.25,.52,6.69-j*1.25,j%2?red:white,'cylinder');
     }
   }else{
     const hues=[p.team,p.accent,white,'#e33826','#038da2','#fbb828'];
     for(let n=0;n<4;n++){
       f(n-1.93,n*.29,0,1.1,1.18+n*.69,20,p.team);
       for(let j=-13;j<=13;j++){
         const z=j*.707,h=.96+n*.62;
         f(n-1.94,h,z,.45,.64,.48,hues[Math.floor(rng()*6)]);
         f(n-1.93,h+.51,z,.38,.43,.41,rng()>.4?'#f6b06e':'#92401c','rock');
       }
     }
     for(let j=-2;j<=2;j++)f(1.65,2.7,j*4.71,.23,5.89,.23,ink);
     for(let j=-3;j<=3;j++){
       f(.47,5.34,j*2.91,3.54,.29,2.86,j%2===0?p.team:white,'box',0,0,-.15);
     }
     f(-1.36,5.51,0,.18,.51,20.45,'+'+p.accent);
     if(v===1)for(let j=-3;j<=3;j++){
       f(-1.41,5.6,j*2.83,.37,.59,1.19,'+#dcfdff');
       f.glow(-1.5,5.6,j*2.83,4.38,p.accent);
     }
   }
 }
 for(let m=3;m<575;m+=5.83){
   const f=local(coord(m,1,1.26));
   f(0,1.48,0,.1,3.13,.1,ink);
   f(0,2.76,.58,.07,.75,1.19,'+'+p.accent);
   f(0,2.5,.58,.09,.23,1.21,p.team);
 }
}

function coast(kit,p){
 const {local,coord,rng}=kit,v=p.version;
 for(const m of [35,158,315,446]){
   if(v===0||v===2){
     for(const [j,z] of [-6,1,8].entries()){
       const f=local(coord(m+z,1,6.76),undefined,[.79,1.1,.94][j]);
       house(f,v===0?[white,'#ffc149','#fc9971'][j]:'#d4948f','#c55522',v===2);
       if(v===2){
         for(let i=0;i<4;i++){
           f(-2.82,2.55,i-1.5,.34,.42,.34,'+#ffc13f','sphere');
           f.glow(-2.82,2.55,i-1.5,2.75,'#ffb833');
         }
       }
     }
   }
   if(v===1){
     for(let i=-2;i<=3;i++){
       const f=local(coord(m+i*3.94,1,4.56));
       f(0,.93,0,.13,2.36,.13,white);
       f(0,2.12,0,3.32,1.42,3.38,i%2?red:'#e27c39','half');
       f(0,2.37,0,3.12,.98,3.17,white,'half');
       f(0,2.57,0,2.55,.74,2.55,i%2?red:'#e27c39','half');
       f(0,2.91,0,.37,.27,.38,white,'sphere');
       f(.52,.35,0,1.08,.22,2.31,white);
     }
     const q=coord(m+16,1,19);q.y=-1.02;
     const f=local(q);
     f(0,.26,0,2.24,1.49,6.51,white,'rock');
     f(0,2.69,0,.14,5.59,.15,ink);
     for(let i=0;i<10;i++){
       f(0,1.36+i*.43,.96-i*.081,.12,.46,1.89-i*.16,i>=5&&i<7?red:white);
     }
   }
 }
 for(let m=0;m<595;m+=4){
   const f=local(coord(m,1,2.68),undefined,.83+rng()*.36);
   if(v===0&&rng()>.52){
     f(0,2.21,0,1.18,4.88,1.21,'#214a37','rock');f(0,4.13,0,.93,2.41,.94,'#17643a','cone');
   }else if(v===2){
     f(0,1.56,0,.15,3.62,.15,ink);
     f(0,3.16,0,.82,.84,.83,'+#ffd074','sphere');
     f.glow(0,3.21,0,4.82,'#ffbe52');
   }else{
     for(let i=-1;i<=1;i++){
       f(0,.35,i,.91,.81,.94,i?'#b7184c':'#ff459c','rock');
     }
   }
 }
}
function cityscape(kit,p){
 const {coord,local,rng}=kit,v=p.version,tokyo=p.id==='tokyo';
 const modern=tokyo?v!==1:v===2;
 for(let m=3;m<(tokyo?493:276);m+=8.55+rng()*.53){
   const q=coord(m,1,4.94+rng()*.79),f=local(q,undefined,.89+rng()*.18);
   if(modern){
     const h=3+rng()*3.2;
     const hue=rng()>.55?p.accent:p.team;
     f(0,h*.47,0,4,h+1,5.33,v===2?'#371a39':'#101a38');
     f(0,h*1.02,0,4.3,.19,5.61,'+'+hue);
     f(.2,h*1.02+.37,0,2.42,.76,2.93,'#233456');
     for(let k=0;k<5;k++){
       for(let j=0;j<3;j++)f(-2.04,.71+k*h*.17,j*1.56-1.5,.09,.37,1.29,rng()>.62?'+'+hue:'#283766');
       f(0,.86+k*h*.18,-2.72,3.36,.23,.12,rng()>.43?'+'+hue:'#274167');
     }
     f(-2.43,h*.68,-1.46,.48,3.59,1.07,'+'+p.accent);
     for(let i=0;i<4;i++)f(-2.7,h*.68-1.13+i*.71,-1.46,.11,.36,.71,ink,'box',0,-.28);
     f.glow(-2.68,h*.62,-1.41,4,hue);
   }else if(tokyo) {
     crown(local(q,undefined,1.15),rng,['#e98096','#fda9c8','#ffcfde']);
     const gate=local(coord(m-3.62,1,3.92),q.heading+.41);
     for(const j of [-1,1]){
       gate(0,1.97,j*1.72,.3,4.66,.3,red,'cylinder');
       gate(0,.33,j*1.72,.47,.86,.46,ink,'cylinder');
     }
     gate(0,3.39,0,.28,.28,4.61,red);
     gate(0,4.16,0,.69,.38,5.37,red);
     gate(0,4.46,0,.81,.27,5.82,ink);
   }else if(v===0){
     f(0,1.28,0,4.13,3.06,5.08,'#891422');
     for(let i=0;i<2;i++){
       const w=5.9-i*1.76,y=2.91+i*1.74;
       f(0,y,0,w,.19,w,'#f37628');
       f(0,y+.44,0,w*.86,.76,w*.88,'#233648');
       f(0,y+1.15,0,w*.6,.87,w*.6,'#7b1927');
       f(0,y+1.17,0,w*.62,.54,w*.62,'+#ffb448');
     }
     f(0,6.58,0,3.81,1.39,3.81,ink,'cone');
     for(let j=-2;j<=2;j++){
       f(-2.55,2,j*1.05,.73,.89,.73,'+#fb4313','sphere');
       f(-2.55,1.42,j*1.05,.16,.29,.16,brass);
       f.glow(-2.55,2,j*1.05,2.11,'#ff9f2f');
     }
   }else{
     f(0,1.92,0,4.69,4.96,6.18,'#d4a978');
     f(0,4.45,0,5.09,.51,6.91,white);
     for(let j=-2;j<=2;j++){
       f(-2.43,2.26,j*1.17,.24,2.58,.89,'#244456');
       f(-2.71,2.42,j*1.17,.33,3.81,.33,white,'cylinder');
     }
     f(0,4.87,0,3.86,.63,3.86,'#2e5a58','cylinder');
     f(0,5.11,0,3.78,3.86,3.78,'#46928a','half');
     f(0,7.12,0,.17,1.37,.17,brass);
   }
 }
 if(modern&&!tokyo)for(const m of [82,176,242]){
    const f=local(coord(m,1,7.6));
    f(0,4.75,0,.87,10.1,.87,'#317fb4','cylinder');
    for(const h of [4.26,8.24]){
     f(0,h,0,3.72,3.64,3.72,'#ff349f','sphere');
     f(0,h,0,4.28,4.28,4.28,'+#50faff','ring',0,1.35);
     f.glow(.12,h,.14,6.31,'#fb30c8');
    }
 }
}
function peaks(kit,p) {
 const {coord,local,rng}=kit,v=p.version;
 for(let m=1;m<467;m+=4.46){
   const q=coord(m+rng()*1.8,1,3.75+rng()*3.15),f=local(q,undefined,.59+rng()*.81);
   if(v===0){
     if(Math.abs(m-197)>5&&Math.abs(m-384)>5&&rng()>.16)fir(f);
     for(let j=-1;j<=1;j++)wildflower(local(coord(m+j,1,1.96),undefined,.73),'#ffbf1a');
   }else if(v===1){
     if(rng()>.44)crown(f,rng,['#9d3818','#e67b12','#ffc635']);
     else f(0,.54,0,3.78,3.19,3.71,'#8e584a','rock',m);
   }else{
     if(Math.abs(m-195)>5&&Math.abs(m-384)>6&&rng()>.19)fir(f,true);
     f(-1.02,0,0,3.51,1.24,3.79,'#dbeaf4','rock');
   }
 }
 if(v===0)for(const m of [197,384])house(local(coord(m,1,6.33)),'#ead4a4','#962f1d');
 if(v===2)for(const m of [195,384])gondola(local(coord(m,1,5.49)),'#0277ef');
}

function saltPool(kit,q,rx,rz,night){
 const attr=kit.ground.attributes.position,distance=kit.ground.attributes.aTrail;
 const c=Math.cos(q.heading),s=Math.sin(q.heading);
 for(let i=0;i<attr.count;i++){
   const dx=attr.getX(i)-q.x,dz=attr.getZ(i)-q.z;
   const r=Math.hypot((c*dx-s*dz)/rx,(s*dx+c*dz)/rz)+.092*Math.sin(dx*.91+dz*.46);
   if(r>1.5||distance.getZ(i)<1.16)continue;
   const strength=1-smooth(.73,1.43,r);
   const h=attr.getY(i);
   attr.setY(i,h*(1-strength)-strength*.67);
 }
 kit.ground.computeVertexNormals();
 // A single sheet receives the silhouettes of leaves and rocks. Its edge is
 // clipped naturally by the displaced ground. A depth tint changes near shore.
 const g=new T.PlaneGeometry(rx*2.88,rz*2.88);
 const material=new T.MeshLambertMaterial({side:T.DoubleSide});
 material.defines={SALT_POOL:night?1:0};
 material.onBeforeCompile=shader=>{
   shader.uniforms.uWave=kit.root.userData.clock;
   shader.vertexShader='varying vec2 vBath;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vBath=(uv-.5)*2.88;');
   shader.fragmentShader='varying vec2 vBath; uniform float uWave;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 q=vBath;
    float swell=sin(q.y*19.0-q.x*11.0+uWave*.86);
    float bed=length(q)+sin(q.x*7.4+q.y*3.+swell*.3)*.059+.033*swell;
    float shine=sin(q.y*64.-q.x*23.+.43*swell+.46*uWave);
    float ribbons=smoothstep(.75,1.,shine)*smoothstep(.26,.96,sin(q.y*43.+q.x*16.-swell-.71*uWave));
    float froth=1.-smoothstep(.01,.042,abs(bed-.91));
    #if SALT_POOL == 1
      vec3 shallows=vec3(.11,.61,.75),abyss=vec3(.03,.087,.27);
    #else
      vec3 shallows=vec3(.12,.83,.74),abyss=vec3(.01,.25,.33);
    #endif
    diffuseColor.rgb=mix(abyss,shallows,smoothstep(.55,1.06,bed))*(.99+.03*shine+.077*swell);
    diffuseColor.rgb+=vec3(.56,.72,.83)*(.47*ribbons+froth*.31);
   `);
 };
 const sheet=new T.Mesh(g,material);
 sheet.rotation.set(-Math.PI/2,q.heading,0,'YXZ');
 sheet.position.set(q.x,-.132,q.z);
 sheet.name='study-water';sheet.receiveShadow=true;kit.root.add(sheet);
}

function headlight(material,world){
 const prior=material.onBeforeCompile,cache=material.customProgramCacheKey();
 const pose=new T.Vector4();
 material.customProgramCacheKey=()=>cache+'-beams';
 material.onBeforeRender=()=>{
   const car=world.car;
   pose.set(car.position.x,car.position.z,Math.sin(car.rotation.y),Math.cos(car.rotation.y));
 };
 material.onBeforeCompile=shader=>{
   prior(shader);
   shader.uniforms.uLights={value:pose};
   shader.vertexShader='varying vec2 groundWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n groundWorld=position.xz;');
   shader.fragmentShader='varying vec2 groundWorld; uniform vec4 uLights;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 nearCar=groundWorld-uLights.xy;
      float forwardZ=dot(nearCar,uLights.zw);
      float sideways=abs(dot(nearCar,vec2(uLights.w,-uLights.z)));
      float radius=max(0.,forwardZ);
      float fillBeam=(1.-smoothstep(.09+.074*radius,.39+.38*radius,abs(sideways-.61)));
      float fadeBeam=smoothstep(1.1,2.68,forwardZ)*(1.-smoothstep(2.18,10.5,forwardZ));
      outgoingLight+=vec3(.81,.56,.24)*fillBeam*fadeBeam*.59*(.57+.67*diffuseColor.r);
      #include <opaque_fragment>`);
 };
}

function motes(root,p,circuit){
  const snow=p.id==='norway'||p.id==='pyrenees'&&p.version===2;
  const petals=p.id==='tokyo'&&p.version===1;
  const ember=p.id==='reunion'&&p.version===1;
  const leaves=p.id==='woodland'&&p.version===1;
  if(!snow&&!petals&&!ember&&!leaves)return;
  const rng=seedRandom(657),g=new T.BufferGeometry(),a=[];
  for(let i=0;i<circuit.length*4;i++){
    const q=circuit.at(rng(),(rng()-.5)*27);
    a.push(q.x,q.y,q.z);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(a,3));
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{time:root.userData.clock,tint:{value:C(snow?'#fffaff':petals?'#ff8fa5':ember?'#ff9325':'#ff9d25')}},
    vertexShader:`
      uniform float time;
      varying float amount;
      void main(){
        float phase=fract(position.x*31.1+position.z*21.23);
        float life=fract(phase+time*.22);
        vec3 q=position.xyz;
        q.y+=.12+${ember?'life':'1.-life'}*6.3;
        q.x+=.44*sin(phase*4.+time*2.);
        vec4 p=modelViewMatrix*vec4(q,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp((54.+66.*phase)/max(1.,-p.z),1.,6.);
        amount=.85*sin(3.14*life);
      }`,
    fragmentShader:`
      varying float amount;
      uniform vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,amount*(1.-smoothstep(.18,.51,length(gl_PointCoord-.5))));
      }`
  });
  const dots=new T.Points(g,mat);
  dots.name='study-motes';dots.frustumCulled=false;root.add(dots);
}


// A direction is tied to a layout identity, including widened race grids.
export function applyDirection(world,letter='a'){
 const circuit=world.circuit,place=rallyLocation(circuit.config);
 if(!place)throw Error('Selecciona un trazado de liga');
 const id=place.id.replace(/^world-/,''),version='abc'.indexOf(letter);
 if(!palettes[id]?.[version])throw Error('Variante desconocida');
 const [rig,...hex]=palettes[id][version].split(' ');
 const [base,top,sand,water,accent,team,road]=hex.map(c=>'#'+c);
 const p={...place,id,base,top,sand,water,accent,team,road,version,rig,stage:stageType(circuit.config),
   night:['wine','blue','city','polar'].includes(rig)};
 const root=buildVenueBackdrop(circuit,{...place,base,top,sand,water,accent,team,wetland:!version,bankRelief:(id==='norway'&&!version)||(id==='sahara'&&version===1)});
 world.environment.getObjectByName('basic-grid').visible=false;
 if(world.directionArrows)world.directionArrows.visible=false;
 world.environment.add(root);
 world.waveTime=root.userData.clock;
 setLight(world,p);
 terrainStudy(root.getObjectByName('rally-terrain'),p);
 styleBatches(root,world,p);
 if(p.night||p.rig==='magma')headlight(p.stage?root.getObjectByName('rally-terrain').material:world.roadMaterials[0],world);
 const kit=makeKit(root,circuit,p);
 const build={sahara:desert,norway:snowland,reunion:jungle,woodland:woods,grandprix:stadium,amalfi:coast,pyrenees:peaks,tokyo:cityscape,bund:cityscape};
 build[id]?.(kit,p);
 kit.finish();
 if((!version&&['norway','reunion','woodland','grandprix'].includes(id))||(version===1&&['amalfi','pyrenees'].includes(id)))applyBiomeArt(root,circuit,id);
 motes(root,p,circuit);
 root.updateMatrixWorld(true);
 root.traverse(node=>{node.matrixAutoUpdate=false;});
}
