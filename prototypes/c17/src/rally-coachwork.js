import * as THREE from 'three';

// Single coloured mesh in sprung-body space. The livery comes last so a vinyl
// can replace it by changing the draw range without removing the hardware.
const IVORY=0xfff6d9, INK=0x101929, EDGE=0x354253, FLAP=0xf52f23, STEEL=0xbecadb;
const EDITIONS={
  coda:   {number:'07',accent:0x006076,lens:0xffb727,lights:2},
  bambino:{number:'21',accent:0xff4434,lens:0xffdc90,lights:2},
  borough:{number:'10',accent:0xa21a29,lens:0xfffbd6,lights:4},
  kafer:  {number:'63',accent:0x0a42ae,lens:0xffce21,lights:2},
};
const lerp=THREE.MathUtils.lerp;
const TAU=2*Math.PI;
const signs=[-1,1];

function coachwork(){
  const positions=[],colors=[],uvs=[],palette=new Map();
  function tri(color,a,b,c){
    if(!palette.has(color))palette.set(color,new THREE.Color(color).toArray());
    const rgb=palette.get(color);
    positions.push(...a,...b,...c);colors.push(...rgb,...rgb,...rgb);uvs.push(0,0,1,0,0,1);
  }
  function quad(col,a,b,c,d){tri(col,a,b,c);tri(col,c,d,a);}
  // Bridge a pair of circular cross sections. Reuse for open tubing, lips,
  // lamp housings and the pickup spare to avoid nodes per accessory.
  function tube(col,a,b,r,sides=8){
    const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b);
    const n=q.clone().sub(p).normalize();
    const u=(Math.abs(n.y)>.95?new THREE.Vector3(0,0,1):new THREE.Vector3(0,1,0)).cross(n).normalize();
    const v=n.clone().cross(u);
    const ring=(o,t)=>o.clone().addScaledVector(u,r*Math.cos(t)).addScaledVector(v,r*Math.sin(t)).toArray();
    for(let i=0;i<sides;i++){
      const t=TAU*i/sides,s=TAU*(i+1)/sides;
      quad(col,ring(p,t),ring(p,s),ring(q,s),ring(q,t));
    }
  }
  function disc(col,surface,r,h=0,count=20){
    const at=t=>surface(r*Math.cos(t),r*Math.sin(t),h);
    for(let i=0;i<count;i++)tri(col,surface(0,0,h),at(i*TAU/count),at((i+1)*TAU/count));
  }
  function panel(col,surface,x0,x1,z0,z1,steps=1,h=0){
    for(let i=0;i<steps;i++){
      const a=lerp(z0,z1,i/steps),b=lerp(z0,z1,(i+1)/steps);
      quad(col,surface(x0,a,h),surface(x1,a,h),surface(x1,b,h),surface(x0,b,h));
    }
  }
  function finish(model,hardware){
    const g=new THREE.BufferGeometry();
    for(const [name,data,size] of [['position',positions,3],['color',colors,3],['uv',uvs,2]])g.setAttribute(name,new THREE.Float32BufferAttribute(data,size));
    g.computeVertexNormals();
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.09,side:THREE.DoubleSide});
    mat.name='rally-accessories';mat.forceSinglePass=true;
    const mesh=new THREE.Mesh(g,mat);mesh.name=mat.name;mesh.receiveShadow=true;mesh.castShadow=true;
    (model.bodyRig||model.group).add(mesh);
    model.showFactoryLivery=show=>g.setDrawRange(0,show?g.attributes.position.count:hardware);
    model.showFactoryLivery(!model.customization?.wrap||model.customization.wrap==='none');
  }
  return {quad,disc,tube,panel,finish,vertices:()=>positions.length/3};
}

// Angled stencil numerals. Mapping local coordinates through the panel's own
// surface keeps the same plate legible along a curved roof or a vertical door.
function roundel(kit,surface,number,r,edge){
  const {quad,panel}=kit;
  // Horizontal slices follow the roof crown. Concentric flat fans would sink
  // through it on the two shortest cars or float above the outer shoulder.
  function plate(color,radius,h){
    const point=(sign,i)=>{
      const angle=(i/16-.5)*(Math.PI-.02);
      return surface(sign*radius*Math.cos(angle),radius*Math.sin(angle),h);
    };
    for(let i=0;i<16;i++)quad(color,point(-1,i),point(1,i),point(1,i+1),point(-1,i+1));
  }
  plate(edge,r,.004);plate(IVORY,r*.91,.008);
  const bars=[
    [-.22,.33,.22,.49],[.07,-.04,.23,.44],[.07,-.44,.23,.04],[-.22,-.49,.22,-.33],
    [-.23,-.44,-.07,.04],[-.23,-.04,-.07,.44],[-.22,-.08,.22,.08],
  ];
  const digits={0:'012345',1:'12',2:'01643',3:'01623',6:'056432',7:'012'};
  [...number].forEach((digit,i)=>{
    const cx=(i-.5)*.59-(digit==='1'?.12:0);
    const face=(x,y,h)=>surface(r*(x+cx+y*.11),r*y*1.18,h);
    for(const bar of digits[digit]){
      const [x0,y0,x1,y1]=bars[bar];panel(INK,face,x0,x1,y0,y1,3,.012);
    }
  });
}

function lightBar({tube,disc},edition,L,lift,pickup){
  const four=edition.lights===4,r=four?.087:pickup?.115:.103;
  const y=(pickup?.581:four?.506:.467)+lift,z=L+(pickup?.146:.121);
  const half=(edition.lights-1)*r*1.13;
  for(const side of signs){
    const x=side*half;
    tube(EDGE,[x,(pickup?.402:.336)+lift,L],[x,y-r*.75,z-.035],.028);
  }
  tube(INK,[-half-.05,y-r*.78,z-.04],[half+.05,y-r*.78,z-.04],.026);
  for(let i=0;i<edition.lights;i++){
    const x=lerp(-half,half,i/(edition.lights-1));
    const lens=(u,v,h)=>[x+u,y+v,z+h];
    tube(INK,[x,y,z-.103],[x,y,z],r,16);
    disc(INK,lens,r,-.103,16);disc(STEEL,lens,r,0,16);
    disc(INK,lens,r*.91,.003,16);disc(edition.lens,lens,r*.77,.006,16);
    disc(0xfffde3,(u,v,h)=>lens(u-r*.19,v+r*.25,h),r*.28,.009,10);
  }
}

function gravelArches({quad},widthAt,axle,r,track,tire,id){
  const beetle=id==='kafer',outer=track+tire*.60;
  for(const side of signs)for(const z0 of [-axle,axle]){
    const point=(angle,rad,edge)=>{
      const z=z0+Math.cos(angle)*r*rad;
      return [side*(edge??widthAt(z)-.035),r+Math.sin(angle)*r*rad,z];
    };
    for(let i=0;i<16;i++){
      const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
      const lip=beetle?1.21:1.28;
      quad(INK,point(a,1.095,outer),point(b,1.095,outer),point(b,lip,outer),point(a,lip,outer));
      quad(beetle?0x213f89:EDGE,point(a,lip,outer),point(b,lip,outer),point(b,lip+.055,outer-.024),point(a,lip+.055,outer-.024));
      quad(INK,point(a,lip+.055,outer-.024),point(b,lip+.055,outer-.024),point(b,lip+.055),point(a,lip+.055));
    }
    // Flexible tapered mudflaps hang behind the tire, clear of the road.
    const flap=(x,y)=>[side*(track+tire*x),y,z0-r*1.18-(r-y)*.25];
    quad(FLAP,flap(-.51,r+.012),flap(.58,r+.012),flap(.51,.088),flap(-.46,.068));
    quad(INK,flap(-.51,r+.035),flap(.58,r+.035),flap(.58,r+.012),flap(-.51,r+.012));
  }
}

function compactTrim({tube,panel,disc,quad},d,body,accent){
  const {L,W,lift,deck}=body;
  const [rb,,front,hood,H,rwf]=d.cabin;
  const sill=Math.max(deck(0,rb*L,0)[1],deck(0,hood*L,0)[1])+.011;
  for(const side of signs){
    // Rubber bucket and pressed lip behind the factory headlight glass.
    const x=side*W*.7,y=deck(0,L*.85,0)[1]-.087;
    const bucket=(u,v,h)=>[x+u,y+v,L+h];
    tube(INK,[x,y,L-.118],[x,y,L+.002],.127,16);
    disc(INK,bucket,.127,-.118,16);disc(STEEL,bucket,.122,.004,16);
    const lamp=side*W*d.stations[0][1]*.62;
    const rear=(u,v,h)=>[lamp+u,deck(0,-L,0)[1]-.107+v,-L-.009-h];
    const edge=W*d.stations[0][1]*.225;
    panel(INK,rear,-edge-.016,edge+.016,-.068,.068);
    panel(0xff8125,rear,side*edge*.48,side*edge*.91,.008,.043,1,.026);
    // Small side mirror glass sits in the painted housing.
    const mirror=(u,v,h)=>[side*W*1.03+u,sill+.1+v,hood*L-.222-h];
    panel(INK,mirror,-.079,.079,-.034,.034);
    panel(STEEL,mirror,-.064,.064,-.026,.026,1,.003);
  }
  // Folded skid pan and a red recovery tab, aligned with the bumper.
  const skid=(x,t)=>[x,lift+.316-.13*t,L+.017-.103*t];
  quad(EDGE,skid(-.388,0),skid(.388,0),skid(.295,1),skid(-.295,1));
  for(const end of signs){
    const strap=(x,t)=>[x,lift+.339-.139*t,end*(L+.024+.042*t)];
    quad(FLAP,strap(.163,0),strap(.217,0),strap(.199,1),strap(.145,1));
  }
}

function truckBed({tube,disc,quad}){
  // An anchored sports bar with paired stays and a strapped full-size spare.
  for(const side of signs){
    const top=[side*.485,1.272,-.631];
    tube(INK,[side*.575,.721,-.69],top,.042);
    tube(EDGE,[side*.567,.718,-1.505],top,.035);
    tube(IVORY,[side*.485,1.272,-.631],[side*.39,1.315,-.631],.042);
  }
  tube(IVORY,[-.39,1.315,-.631],[.39,1.315,-.631],.042);
  const seat=(x,z,h)=>[x,.727+h,z-1.087];
  tube(INK,[0,.52,-1.087],[0,.727,-1.087],.283,24);
  disc(INK,seat,.283,0,24);disc(EDGE,seat,.238,.004,24);
  disc(IVORY,seat,.178,.007,20);disc(INK,seat,.13,.01,20);
  for(let i=0;i<6;i++){
    const a=i*TAU/6;tube(IVORY,seat(0,0,.018),seat(.155*Math.cos(a),.155*Math.sin(a),.018),.02,5);
  }
  for(const side of signs){
    for(const rear of signs){
      const strip=(x,t,y)=>seat(side*.32*t+x,rear*.31*t,y);
      quad(FLAP,strip(-.025,0,.049),strip(.025,0,.049),strip(.025,.67,.049),strip(-.025,.67,.049));
      quad(FLAP,strip(-.025,.67,.049),strip(.025,.67,.049),strip(.025,1,-.196),strip(-.025,1,-.196));
    }
  }
  disc(INK,seat,.056,.052,8);disc(STEEL,seat,.037,.055,8);
}

// Both coachwork generators use measured longitudinal stations, one in metres
// and one in half lengths. Match each generator's interpolation at the decals.
function bodySurface(d,pickup){
  const L=pickup?d.length/2:d.halfLength;
  const W=pickup?d.width/2:d.width;
  const lift=pickup?0:d.clearance-.24;
  const stations=d.stations;
  const at=(z,index)=>{
    const t=pickup?z:z/L;
    let i=1;while(i<stations.length-1&&stations[i][0]<t)i++;
    const a=stations[i-1],b=stations[i],f=THREE.MathUtils.clamp((t-a[0])/(b[0]-a[0]),0,1);
    return lerp(a[index],b[index],pickup?f*f*(3-2*f):f);
  };
  const widthAt=z=>at(z,1)*(pickup?1:W);
  const deck=(x,z,h)=>[x,at(z,2)+lift+.007+h-(pickup?.075*(x/widthAt(z))**2:0),z];
  return {L,W,lift,widthAt,deck};
}

export function compactRoofHeight(id,t,height){
  return height+.026+(id==='borough'?.026:id==='kafer'?.067:.052)*Math.sin(Math.PI*THREE.MathUtils.clamp(t,0,1));
}

function teamPaint(kit,id,body,d,edition){
  const {panel}=kit,{W,L,widthAt,deck,lift}=body;
  const pickup=id==='coda',borough=id==='borough',beetle=id==='kafer';
  const {accent,number}=edition;
  const [,rear,front,hood,H,rwf]=pickup?[0,-.47/L,.35/L,.81/L,1.37,.8]:d.cabin;
  const roofL=(front-rear)*L,mid=(front+rear)*L*.5;
  const roof=(x,z,h)=>{
    const y=pickup?H:compactRoofHeight(id,(z-mid)/roofL+.5,H);
    return [x,y+.006+h,z];
  };
  function racingStripes(surface,back,nose){
    if(borough){
      for(const side of signs)panel(IVORY,surface,side*.108,side*.23,back,nose,18);
    }else{
      const center=pickup?.273:beetle?-.113:.123,wide=pickup?.219:.174;
      panel(accent,surface,center-wide/2,center+wide/2,back,nose,18);
      panel(IVORY,surface,center-wide/2-.075,center-wide/2-.017,back,nose,18);
    }
  }
  racingStripes(deck,hood*L+.016,L-.012);
  if(!borough)racingStripes(roof,rear*L+.012,front*L-.012);
  const badgeX=pickup?-.159:borough?0:beetle?.074:-.071;
  roundel(kit,(u,v,h)=>roof(badgeX-u,mid+v,h),number,Math.min(.362,roofL*.41),borough?INK:accent);
  for(const side of signs){
    // Forward kick from the sill into the rear quarter.
    const sidePanel=(u,y,h)=>[side*(widthAt(-side*u)+.007+h),y,-side*u];
    const x=(pickup?.665:d.wheelbase-d.radius*1.32);
    const y=(pickup?.266:.2)+lift;
    panel(accent,sidePanel,-x,x,y,y+.078);
    panel(IVORY,sidePanel,-x,x,y+.081,y+.103);
    const r=pickup?.201:borough?.182:.166;
    // Keep numerals and their backplate coplanar across the Käfer's waist.
    const badgeX=Math.max(widthAt(-r),widthAt(0),widthAt(r))+.008;
    roundel(kit,(u,v,h)=>[side*(badgeX+h),(pickup?.51:.452)+lift+v,-side*u],number,r,INK);
  }
  if(pickup){
    const tail=(x,y,h)=>[x,y,-1.666-h];
    panel(accent,tail,-.56,.56,.595,.716);panel(IVORY,tail,-.56,.56,.545,.581);
  }else{
    const tail=(x,y,h)=>[x,y,-L-.016-h];
    const y=deck(0,-L,0)[1]-.084;
    panel(accent,tail,-.182,.182,y-.039,y+.039);
    for(let i=-1;i<=1;i++)panel(IVORY,tail,i*.058-.015,i*.058+.015,y-.022,y+.022,1,.003);
  }
}

function seriesPaint(kit,vehicle,body){
  const {W,L,deck}=body,d=vehicle.design;
  const hood=d.cabin[3]*L+.016;
  if(hood>L-.1){
    // The cab-over van has no bonnet. Its flat roof carries the service stripe.
    if(d.shape==='van'){
      const roof=(x,z,h)=>[x,d.cabin[4]+.024+h,z];
      kit.panel(INK,roof,.105,.275,d.cabin[1]*L,d.cabin[2]*L);
      kit.panel(FLAP,roof,.3,.387,d.cabin[1]*L,d.cabin[2]*L);
    }
    return;
  }
  // Leave the centre free for scoops. Echo the team's colour on the hood of
  // later unlocks, without repeating the four introductory race numbers.
  const color={heritage:0x235858,americana:INK,drivers:0xf53424,exotics:0xf79a15,adventure:0xd5451e}[vehicle.batch]||INK;
  const side=vehicle.batch==='drivers'?-1:1;
  const width=Math.min(W*.39,body.widthAt(L)*.59);
  const end=d.features.includes('nose-cone')?L*.88:L-.014;
  kit.panel(IVORY,deck,side*width,side*width*.38,hood,end,12);
  kit.panel(color,deck,side*width*.31,side*width*.1,hood,end,12);
}

export function fitRallyKit(model,d=model.vehicle.design){
  const {id}=model.vehicle,edition=EDITIONS[id];
  const pickup=id==='coda';
  const kit=coachwork(),body=bodySurface(d,pickup);
  if(edition){
    const track=pickup?d.track/2:d.width*.97;
    const axle=pickup?d.wheelbase/2:d.wheelbase;
    if(pickup){
      truckBed(kit);
      model.materials.rims.color.set(IVORY);
      model.materials.rims.metalness=.28;
      for(const wheel of model.wheels)wheel.scale.x=1.14;
    }else compactTrim(kit,d,body,edition.accent);
    gravelArches(kit,body.widthAt,axle,d.radius,track,d.tireWidth,id);
    lightBar(kit,edition,body.L,body.lift,pickup);
  }
  const hardware=kit.vertices();
  if(edition)teamPaint(kit,id,body,d,edition);
  else seriesPaint(kit,model.vehicle,body);
  if(kit.vertices())kit.finish(model,hardware);
  return model;
}
