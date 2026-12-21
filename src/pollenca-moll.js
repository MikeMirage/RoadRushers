import * as T from 'three';
import {pollencaWall,pollencaQuays} from './mallorca-formentor.js';
import {passeig} from './pollenca-passeig.js';
import {SEA} from './rally-water.js';

const awnings=[0x176460,0xe1bd86,0x1d3649,0x508ea0,0xbd5438,0x268b99,0x203c39];
const white=0xfff7e4,metal=0x383b40,teak=0xb6773c,cream=0xe4d2ac;
// Hand-lettered shop band. One prefiltered atlas for all street signs,
// keeping the urban pass available without a texture or a DOM in tests.
function fascia(kit,shops){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=640;
  const pen=canvas.getContext('2d');
  if(!pen)return;
  pen.textAlign='center';pen.textBaseline='middle';
  const names=['GELATS','CAN MAR','ES MOLL','CAFÈ  DEL  PORT','TALAIA','SAL  I  VENT','HOTEL   MIRAMAR'];
  const v=[],uv=[];
  shops.forEach(([z,id,w,x])=>{
    const y=id*80;
    pen.fillStyle='#'+awnings[id].toString(16).padStart(6,'0');
    pen.fillRect(0,y,1024,80);pen.fillStyle='#fff7db';
    pen.font='700 54px Georgia, serif';
    pen.fillText(names[id].split('').join(' '),512,y+42,910);
    const u=1-(y+6)/640,l=1-(y+74)/640;
    const top=id===6?4.963:3.22,base=id===6?4.47:2.80;
    const a=[x,top,z-w],b=[x,top,z+w],c=[x,base,z+w],d=[x,base,z-w];
    v.push(...a,...b,...c,...a,...c,...d);
    uv.push(0,u,1,u,1,l,0,u,1,l,0,l);
  });
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  const signs=new T.Mesh(g,new T.MeshLambertMaterial({map:tex,side:T.DoubleSide}));
  signs.name='pollença-rotuls';signs.receiveShadow=true;
  kit.distant(signs,97);
}

function terrace(f,width){
  const {box,rod,leaf}=f;
  for(let i=-1;i<=1;i++){
    const d=i*width*.59;
    rod(0,.48,d,.09,.71,.09,metal);
    rod(0,.846,d,.78,.064,.78,white);
    rod(0,.14,d,.45,.07,.45,metal);
    rod(0,.954,d,.14,.16,.14,teak);leaf(0,1.08,d,.26,.27,.27,0x487029);
    for(const side of [-1,1]){
      const s=d+side*.55;
      box(0,.55,s,.43,.055,.42,0xdca35f);
      box(0,.89,s+side*.18,.45,.225,.067,0xebc797);
      for(const n of [-1,1]){
        box(.185*n,.559,s+.187*side,.039,.903,.039,metal);
        box(.185*n,.322,s-.16*side,.038,.44,.038,metal);
      }
    }
  }
}

function cafés(kit,b){
  const shops=[];
  for(const [z,id,w,x] of [[38,1,4.74,10.21],[56.4,3,5.3,10.17],
    [66.88,0,2.87,10.52],[84.66,2,2.82,10.52],[96.1,1,5.55,10.23],
    [113.8,5,5.63,10.21],[136,4,4.6,10.23],[155,3,4.86,10.23]]){
    const {box}=b.frame(z,x);
    const tint=awnings[id],reach=x>10.4?1.53:1.27;
    box(0,1.62,0,.15,3.02,w*2,0x353c41);
    box(-.1,1.46,0,.049,2.3,w*1.88,0x4e666e);
    for(let i=-2;i<=2;i++){
      const t=i*w*.46;
      box(-.17,1.42,t,.16,2.51,.084,teak);
      box(-.16,.53,t+w*.21,.125,.5,w*.42,0x8f5d44);
    }
    // Projecting canvas valance, sloping fabric and two powder-coated arms.
    box(-.21,3.01,0,.146,.46,w*2,tint);
    box(-reach*.5,2.59,0,reach+.15,.067,w*2,white,.256);
    for(let i=0;i<11;i++){
      box(-reach*.5,2.625,w*((i+.5)/5.5-1),reach+.14,.048,w/6.2,i%2?white:tint,.256);
    }
    box(-reach,2.325,0,.055,.20,w*2,tint);
    for(const side of [-1,1])box(-reach*.51,2.37,side*w*.966,reach+.055,.043,.046,metal,-.077);
    if(w>4.5)terrace(b.frame(z,9.43),w);
    else{
      const {rod,leaf}=b.frame(z,x);
      for(const side of [-1,1]){
        const d=side*1.89;
        rod(-.53,.43,d,.62,.65,.60,0xba6848);
        rod(-.53,.72,d,.68,.09,.65,0xe09963);
        leaf(-.53,.90,d,.84,.62,.79,0x668124);
        for(let i=0;i<5;i++)leaf(-.53+.23*Math.sin(i*3),1.11+.07*(i%2),d+.29*Math.cos(i*2.5),.19,.15,.19,i===2?white:0xf83e68);
      }
      box(-.5,.636,0,.54,1.067,2.12,teak);
      for(let i=0;i<6;i++)box(-.51,1.55,i*.32-.83,.23,1.04,.3,[white,tint,0xe69b50][i%3]);
      box(-.49,2.11,0,.32,.046,2,metal);
    }
    shops.push([z,id,w,x-.289]);
  }
  shops.push([184.7,6,3.53,11.06]);
  fascia(kit,shops);
}

function breakwater(kit,b){
  // Three staggered lines of swing moorings. Keep a full boat length
  // between neighbours and leave the water beyond both beacons clear.
  const moorings=[];
  for(let j=0;j<48;j++){
    const row=j%3;
    const x=-78-row*29-9*Math.cos(j*.82)-3.5*Math.sin(j*.41);
    const z=5+j*4.5+2.79*Math.sin(j*.37)+1.16*Math.cos(j*.76);
    const a=1.31+.44*Math.cos(j*5.4);
    const t=kit.c.at(z/kit.c.length,x),k=.68+.25*Math.sin(j*1.2);
    const {box,point,angle}=b.frame(z,x,SEA-t.y,a);
    const centre=point(0,0,0),mast=j%6!==0||j%7===0;
    moorings.push({x:centre.x,z:centre.z,angle,k,mast});
    b.place('llaüt',point(0,.16*k,0),2.6*k,k,8.81*k,white,0,0,angle);
    b.place('llaüt',point(0,.64*k,0),2.66*k,.161*k,8.95*k,j%5?0x1b5264:0xad412b,0,0,angle);
    box(0,.89*k,0,1.77*k,.52*k,3.26*k,j%5?white:0x247399);
    box(0,.99*k,0,1.79*k,.21*k,3.29*k,0x30405a);
    if(mast){
      box(0,6.23*k,0,.133*k,11.81*k,.133*k,metal);
      box(0,1.99*k,-1.97*k,.23*k,.23*k,3.98*k,j%3?0x246488:0xaf4931);
    }
    if(j%7===0)b.place('vela',point(0,2.09*k,0),7*k,9.92*k,3.39*k,white,0,0,angle);
  }
  for(let j=0;j<2;j++){
    // Leave open sea beyond the swimming area instead of bridging the bay.
    const p=b.frame(j?133:14,j?-57:-52,SEA,j?.206:-.088);
    p.box(0,.7,0,4.2,1.79,47,0x938a80);
    p.box(0,1.65,0,4.44,.17,47,cream);
    p.rod(0,2.4,22,1.11,1.86,1.11,white);
    p.rod(0,4.01,22,.83,1.47,.83,j?0x9e4035:0x248c71);
    p.glow(0,4.94,22,.49,.41,.49,j?0xff4332:0x89ffbb);
  }
  return moorings;
}

// Low stone along the promenade never reaches the bonnet. Give it its own
// material so the cutout for tall scenery cannot remove the kayak supports.
function seawall(){
  const mat=new T.MeshLambertMaterial();
  mat.customProgramCacheKey=()=>'pollenca-muret';
  mat.onBeforeCompile=s=>{
    const varying='varying vec3 vWall;\n';
    s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vWall=(instanceMatrix*vec4(position,1.)).xyz;
    `);
    s.fragmentShader=varying+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float cap=step(.519,vWall.y);
      vec2 stone=vec2(vWall.z*1.29,vWall.y*4.65-.4);
      stone.x+=.47*floor(stone.y)*(1.-cap);
      vec2 d=abs(fract(stone)-.5);
      vec2 px=clamp(fwidth(stone),vec2(.001),vec2(.16));
      vec2 joint=smoothstep(.484-px,.501+px,d);
      float grain=fract(dot(floor(stone*vec2(32.,10.)),vec2(.389,.762)))-.5;
      float light=fract(dot(floor(stone),vec2(.311,.673)))-.5;
      float relief=.117*light+.076*grain-.31*max(joint.x,joint.y*(1.-cap));
      diffuseColor.rgb*=1.+relief*(1.-smoothstep(.04,.16,px.x));
      diffuseColor.rgb*=.76+.24*smoothstep(.04,.45,vWall.y);
    `);
  };
  return mat;
}

// The cycle lane and the two low pavements share a single fixed batch.
// Keeping them separate from the buildings avoids a transparent hole in
// the ground in the low reverse shot from the beach.
function pavement(kit,quay){
  const mat=new T.MeshLambertMaterial();
  mat.customProgramCacheKey=()=>'pollenca-vorera';
  mat.onBeforeCompile=s=>{
    const vary='varying vec3 paving;\n';
    s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 p=(instanceMatrix*vec4(position,1.)).xz;
      paving=vec3(p,step(.18,length(instanceMatrix[1].xyz))*step(.5,normal.y));
    `);
    s.fragmentShader=vary+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 uv=paving.xy*vec2(2.08,1.32);
      uv.y+=.5*floor(uv.x);
      float seam=max(abs(fract(uv.x)-.5),abs(fract(uv.y)-.5));
      float px=max(.002,max(fwidth(paving.x),fwidth(paving.y)));
      float shade=fract(dot(floor(uv),vec2(.319,.158)))-.5;
      diffuseColor.rgb*=1.+paving.z*(1.-smoothstep(.025,.15,px))*
        (.086*shade-.23*smoothstep(.483-px,.504+px,seam));
    `);
  };
  kit.types.vorera=[kit.types.box[0],mat];
  const path=quay.frame(114);
  function flag(x,y,z,w,h,d,colour){
    quay.place('vorera',path.point(x,y,z),w,h,d,colour,0,0,path.angle);
  }
  for(const side of [-1,1]){
    flag(side*8.73,-.068,0,5.16,.34,176,0xe3d6be);
    flag(side*6.37,.076,0,.41,.23,176,cream);
  }
  flag(-11,-.97,0,.66,2.11,176,0x978678);
  flag(-7.34,.108,0,1.83,.015,176,0x9a8771);
  for(const k of [-.914,.914])flag(-7.34+k,.118,0,.048,.011,176,white);
  for(let j=0;j<59;j++)flag(-7.34,.119,j*3-87,.078,.012,1.11,cream);
}

export function waterFront(kit,b){
  passeig(kit,b);
  cafés(kit,b);
  const quay=kit.batch('moll',{reach:114});
  const moorings=breakwater(kit,quay);
  kit.types.muret=[kit.types.box[0],seawall()];
  const {channel,access,fishing}=pollencaQuays;
  for(const [a,d] of [[26,channel-1.7],[channel+1.7,access-2],[access+2,98.5],
    [101.9,fishing-2.75],[fishing+2.75,136],[140,177],[180,201.6]]){
    const f=quay.frame(.5*(a+d),pollencaWall.x);
    quay.place('muret',f.point(0,.278,0),.49,.52,d-a,0xcba97b,0,0,f.angle);
    quay.place('muret',f.point(0,pollencaWall.top-.043,0),pollencaWall.width,.086,d-a,0xead3a6,0,0,f.angle);
  }
  pavement(kit,quay);
  for(let j=0;j<33;j++){
    const z=31.2+j*5.15;
    if((z>70&&z<81)||Math.abs(z-135)<3.3)continue;
    const f=quay.frame(z,6.59);
    f.box(0,.342,0,.47,.49,.47,0xf9eddb);
    f.box(0,.13,0,.506,.064,.506,0xa88365);
  }
  for(const z of [48,138,178]){
    const f=quay.frame(z,0);
    for(let j=-6;j<6;j++)f.box(j+.5,.009,0,.57,.013,3.26,0xece0ca);
    f.box(0,.009,-2.3,11.95,.014,.18,0xede3d2);
    for(const s of [-1,1])f.box(6.23*s,.198,0,.45,.04,3.26,0xe6d0a0);
  }
  quay.done();
  return moorings;
}
