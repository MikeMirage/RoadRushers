import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const V=T.Vector3,pi=Math.PI,up=new V(0,1,0),sides=[-1,1];
const iron=0x465b72,dark=0x142235,steel=0xaac0d2,bright=0xf0f6ff,brass=0xe18b34,blue=0x19cddd;
const finishes=[0xa3b4c3,0xff263c,0x2176ff,0xffb620];
const rearEngines=new Set(['c992','kafer','buggy','dune','speed56','burbuja']);
const transverse=new Set(['apex','delta','stern-a','selene4']);
const vec=a=>new V(...a);

// All dimensions are local workshop metres, +Z towards the nose. These
// are illustrative sections. Never replace the chassis or its drive data.
export function sectionLayout(o,spec){
  const ev=spec.engine==='EV',rear=rearEngines.has(o.id);
  const mid=!rear&&(o.mid||o.id==='stratos'||spec.frontWeight<.47);
  const z=rear?o.rear-.14:mid?o.rear+.41:o.front-.18;
  const sign=mid||rear?-1:1;
  const dz=spec.drive==='FWD'?o.front:o.rear;
  const y=Math.max(o.base+.18,o.radius-.047);
  const top=o.hull?.reduce((p,a)=>Math.abs(a[0]-z)<Math.abs(p[0]-z)?a:p)?.[2]??o.h*.63;
  const scale=Math.min(1.09,(o.axle-o.width*.5)/.65,Math.max(.63,(top-y)/.55));
  const cross=!ev&&(spec.drive==='FWD'||transverse.has(o.id));
  const boxZ=ev?dz*.58:rear?o.rear+.423:mid?o.rear-.17:z-(cross?.42:.67)*scale;
  return {ev,mid,rear,z,sign,dz,y,scale,cross,boxZ};
}

// Bake each coloured assembly once. The meshes share no owned resources
// with the production paint, wheels or articulated suspension.
function builder(simple=false){
  const pieces=[],color=new T.Color(),origin=new V(),rotation=new T.Quaternion();
  let scale=1;
  function local(x=0,y=0,z=0,k=1,angle=0){
    origin.set(x,y,z);scale=k;rotation.setFromAxisAngle(up,angle);
  }
  function add(g,c,p,q){
    if(q)g.applyQuaternion(q);
    if(p)g.translate(...p);
    g.scale(scale,scale,scale).applyQuaternion(rotation).translate(...origin.toArray());
    const a=g.index?g.toNonIndexed():g;
    if(a!==g)g.dispose();
    a.deleteAttribute('uv');
    const rgb=new Float32Array(a.attributes.position.count*3);
    color.setHex(c);
    for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);
    a.setAttribute('color',new T.BufferAttribute(rgb,3));
    pieces.push(a);
  }
  const box=(c,p,w,h,d,r=0,tilt=0)=>add(r&&!simple?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,p,
    tilt?new T.Quaternion().setFromAxisAngle(new V(0,0,1),tilt):null);
  function rod(c,a,b,r,r2=r,n=12){
    const d=vec(b).sub(vec(a));
    add(new T.CylinderGeometry(r2,r,d.length(),simple?6:n),c,d.clone().multiplyScalar(.5).add(vec(a)).toArray(),
      new T.Quaternion().setFromUnitVectors(up,d.normalize()));
  }
  function pipe(c,r,...path){
    add(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(vec)),Math.max(10,path.length*3),r,7),c);
  }
  function ring(c,p,r,t,axis='z'){
    const g=new T.TorusGeometry(r,t,simple?4:7,simple?16:32);
    if(axis==='x')g.rotateY(pi/2);
    if(axis==='y')g.rotateX(pi/2);
    add(g,c,p);
  }
  function gear(c,p,r,w,n,axis='z'){
    const shape=new T.Shape();
    for(let i=0;i<n*4;i++){
      const a=i*pi/(2*n),d=r*(i%4<2?1:.86);
      shape[i?'lineTo':'moveTo'](Math.cos(a)*d,Math.sin(a)*d);
    }
    shape.closePath();
    const g=new T.ExtrudeGeometry(shape,{depth:w,bevelEnabled:false}).translate(0,0,-w/2);
    if(axis==='x')g.rotateY(pi/2);
    add(g,c,p);
  }
  function finish(){
    const g=mergeGeometries(pieces);
    for(const piece of pieces)piece.dispose();
    pieces.length=0;
    return g;
  }
  return {local,add,box,rod,pipe,ring,gear,finish};
}

function engine(b,spec,grade){
  const {box,rod,ring,pipe}=b,c=finishes[grade];
  const type=spec.engine[0],rotary=type==='2',flat=type==='F',inline=type==='I'||rotary;
  const count=Number(spec.engine.match(/\d+/)?.[0]||4);
  const n=inline?count:count/2,side=inline?[0]:sides;
  box(iron,[0,.079,0],.395,.31,.666,.045);
  box(dark,[0,-.074,0],.36,.096,.61,.025);
  if(rotary){
    for(let i=0;i<5;i++)rod(i%2?c:steel,[0,.19,-.31+i*.123],[0,.19,-.2+i*.123],.239,.239,9);
  }
  for(const s of side){
    const x=s*(flat?.29:.188),y=flat?.157:.327;
    if(!rotary){
      box(steel,[x*.79,y-.072,0],inline?.34:.24,.23,.672,.035,-s*(flat?1.57:.53));
      box(c,[x,y,0],flat?.12:inline?.39:.257,flat?.273:.122,.717,.037);
      for(const d of sides)box(dark,[x+d*.062,y+(flat?.14:.062),0],.016,.009,.61);
      for(let j=0;j<n;j++){
        const z=((j+.5)/n-.5)*.59;
        rod(dark,[x,y+.05,z],[x,y+(flat?.16:.083),z],.031);
        rod(bright,[x,y+(flat?.16:.083),z],[x,y+(flat?.17:.094),z],.019,.019,6);
      }
    }
    const a=s||1;
    for(let j=0;j<n;j++){
      const z=((j+.5)/n-.5)*.57;
      pipe(grade>1?brass:steel,.025,[x,.211,z],[a*.359,.197,z],[a*.416,.106,z],[a*.4,.043,z*.47-.128]);
    }
    rod(iron,[a*.4,.044,-.34],[a*.4,.044,.061],.055);
  }
  if(!inline||rotary)box(dark,[0,flat?.272:.303,0],.187,.11,.62,.03);
  for(const [x,y,r] of [[0,.042,.105],[-.117,.235,.073],[.123,.217,.068]]){
    rod(iron,[x,y,.337],[x,y,.393],r);
    ring(steel,[x,y,.391],r*.79,.01);
    rod(bright,[x,y,.39],[x,y,.416],.026,.026,6);
  }
  const u=inline?-.246:0,h=inline?.335:.42;
  rod(c,[u,h,-.323],[u,h,.301],.074);
  for(let j=0;j<4;j++){
    const z=j*.141-.222;
    pipe(grade>=2?bright:iron,.033,[u,h,z],[u-.084,h+.045,z],[u-.151,h-.043,z],[inline?-.147:-.155,.197,z]);
  }
  if(grade){
    pipe(dark,.06,[u,h,.27],[u,h,.369],[-.314,.351,.38],[-.413,.268,.24]);
    rod(c,[-.413,.268,.25],[-.413,.268,.06],.069,.106);
    for(let i=0;i<7;i++)ring(steel,[-.413,.268,.086+i*.021],.104-i*.004,.007);
  }
  if(grade>=2){
    for(const s of sides)pipe(blue,.015,[s*.18,.24,-.26],[s*.31,.31,-.34],[s*.31,.23,-.395],[s*.19,.07,-.38]);
  }
  if(grade===3){
    box(iron,[0,.399,0],.219,.091,.483,.015);
    box(c,[0,.468,0],.265,.088,.54,.022);
    for(const s of sides)for(const d of sides)rod(iron,[s*.098,.504,d*.236],[s*.098,.523,d*.236],.014,.014,6);
    for(let j=-3;j<=3;j++)box(bright,[0,.514,j*.058],.215,.009,.02);
  }
}

function motor(b,grade){
  const {rod,box,ring}=b;
  rod(iron,[-.36,0,0],[.36,0,0],.155);
  for(const s of sides){
    rod(steel,[s*.29,0,0],[s*.36,0,0],.164,.106);
    for(let i=0;i<6;i++)ring(i%2?brass:finishes[grade],[s*(.084+i*.031),0,0],.146,.024,'x');
    for(let i=0;i<=grade;i++)ring(bright,[s*(.27+i*.019),0,0],.16,.009,'x');
  }
  box(finishes[grade],[0,.188,0],.414,.108,.269,.017);
  for(let i=-3;i<=3;i++)box(steel,[0,.252,.03*i],.364,.021,.014);
  for(const s of sides)b.pipe(brass,.022,[s*.121,.19,-.117],[s*.116,.151,-.228],[s*.235,.022,-.161]);
}

function transmission(b,grade,spec){
  const {rod,gear,box,ring}=b,n=spec.gears===1?2:spec.gears;
  const len=.537,step=len/n;
  for(const s of sides){
    rod(steel,[s*.097,0,-.353],[s*.097,0,.353],.029);
    rod(iron,[0,0,s*.276],[0,0,s*.332],.218,.183,20);
    ring(finishes[grade],[0,0,s*.284],.196,.022);
    rod(dark,[s*.183,-.06,-.285],[s*.183,-.06,.285],.016);
  }
  for(let i=0;i<n;i++){
    const z=(i+.5)*step-len*.5;
    const r=.063+(.077-.009*grade)*i/(n-1);
    gear(i%2?steel:bright,[-.097,0,z],r,step*.59,Math.round(r*154));
    gear(finishes[grade],[.097,0,z],.204-r,step*.59,Math.round((.204-r)*154));
    if(i%2===0)ring(brass,[.097,0,z+step*.34],.05,.012);
  }
  box(iron,[0,-.144,0],.32,.08,.56,.03);
  if(grade)rod(steel,[-.213,.093,-.31],[-.213,.093,.31],.024);
  for(let j=0;j<grade;j++)ring(blue,[-.097,0,(j-1)*step],.131,.012);
}

function differential(b,grade){
  const {rod,gear,ring,box}=b;
  rod(iron,[-.39,0,0],[.39,0,0],.043);
  gear(finishes[grade],[-.105,0,0],.199,.05,30,'x');
  ring(steel,[-.08,0,0],.153,.014,'x');
  for(const s of sides){
    rod(steel,[s*.118,0,0],[s*.195,0,0],.106,.054);
    gear(brass,[s*.07,0,0],.092,.047,14,'x');
    rod(bright,[0,s*.062,0],[0,s*.136,0],.081,.039);
    box(iron,[0,0,s*.113],.249,.063,.029,.012);
    for(let i=0;i<grade;i++)ring(i%2?blue:finishes[grade],[s*(.14+i*.03),0,0],.102,.015,'x');
  }
  gear(steel,[.006,0,.187],.105,.065,14);
  rod(iron,[0,0,.17],[0,0,.31],.051);
}

function induction(b,grade,spec){
  const {rod,ring,pipe,box}=b;
  const finish=[iron,steel,0xffb620,0x2266ff][grade];
  const n=grade===2?2:grade?1:/ (TT|QT)$/.test(spec.engine)?2:/ T$/.test(spec.engine)?1:0;
  if(!n){
    box(iron,[.389,.288,.214],.214,.201,.253,.03);
    for(let j=0;j<6;j++)box(steel,[.39,.395,.116+.039*j],.175,.012,.017);
    pipe(brass,.053,[.39,.28,.126],[.427,.263,-.278],[.16,.31,-.346],[0,.312,-.234]);
    return;
  }
  for(const s of n===2?sides:[1]){
    const x=s*.417,y=.276,z=.301,r=grade===0?.103:grade===3?.168:n===2?.122:.138;
    rod(iron,[x,y,z-.2],[x,y,z-.064],r*.89);
    rod(steel,[x,y,z-.051],[x,y,z-.024],r*.94);
    for(let i=0;i<8;i++){
      const a=i*pi/4;
      const p=d=>[x+Math.sin(a)*r*.879,y+Math.cos(a)*r*.879,z+d];
      rod(iron,p(.011),p(.031),.009,.009,6);
    }
    ring(finish,[x,y,z-.078],r*.75,.043);
    ring(bright,[x,y,z],r*.765,r*.229);
    ring(iron,[x,y,z+.018],r*.558,.012);
    rod(dark,[x,y,z-.072],[x,y,z-.027],r*.567);
    for(let i=0;i<10;i++){
      const a=i*pi/5;
      box(steel,[x+Math.cos(a)*r*.29,y+Math.sin(a)*r*.29,z-.007],r*.51,.013,.025,0,a+.35);
    }
    rod(brass,[x,y,z-.037],[x,y,z+.04],.029,.014);
    pipe(finish,.041,[x+s*r*.69,y,z-.042],[x+s*r*.75,y-.131,z-.038],[x,.071,.41],[s*.253,.044,.458]);
    pipe(steel,.033,[s*.186,.099,-.21],[x,.074,-.15],[x,.084,.013],[x,y,.111]);
    rod(iron,[s*.141,.099,-.21],[s*.221,.099,-.21],.061,.051,8);
    pipe(iron,.031,[x,y+.071,z-.071],[s*.342,.446,.223],[s*.172,.449,.057],[0,.32,.057]);
    rod(bright,[s*.189,.446,.074],[s*.213,.446,.101],.038);
    for(const d of [.037,.081])rod(iron,[x,y,z-d-.014],[x,y,z-d],r*.912);
  }
  box(iron,[0,.049,.46],.573,.18,.094,.018);
  for(const s of sides)box(finish,[s*.283,.049,.46],.05,.188,.107,.015);
  const fins=grade?3:2;
  for(let i=-fins;i<=fins;i++)box(steel,[0,.049+i*.023,.51],.53,.009,.015);
}

function suspension(b,car,grade){
  const {rod,pipe}=b;
  for(const {mesh,mount,hub,pivot} of car.suspension.links){
    const from=mount.clone(),to=hub.clone().add(pivot.position.clone().divideScalar(car.body.scale.x));
    const at=t=>from.clone().lerp(to,t);
    if(mesh.name.startsWith('Brazo')){
      rod(steel,from.toArray(),to.toArray(),.028);
      for(const p of [from,to])rod(iron,[p.x,p.y-.044,p.z],[p.x,p.y+.044,p.z],.046);
      continue;
    }
    if(!mesh.name.startsWith('Amortiguador'))continue;
    const axis=to.clone().sub(from).normalize();
    const u=new V().crossVectors(axis,new V(0,0,1)).normalize(),v=new V().crossVectors(axis,u);
    const segment=(lo,hi,r,c)=>rod(c,at(lo).toArray(),at(hi).toArray(),r);
    const bolt=(p,w,c,r)=>rod(c,[p.x-w,p.y,p.z],[p.x+w,p.y,p.z],r,r,8);
    bolt(to,.078,iron,.048);
    bolt(to,.089,bright,.027);
    bolt(from,.057,iron,.041);
    segment(0,1,.028,bright);
    segment(.39,.96,.051,iron);
    segment(.02,.12,.099,steel);
    segment(.754,.824,.096,brass);
    const points=[];
    for(let i=0;i<=72;i++){
      const a=i/72*pi*2*[5,6,7,8][grade];
      points.push(at(.134+.598*i/72).addScaledVector(u,.076*Math.cos(a)).addScaledVector(v,.076*Math.sin(a)));
    }
    b.add(new T.TubeGeometry(new T.CatmullRomCurve3(points),100,.012+grade*.002,7),finishes[grade]);
    if(grade)segment(.85,.902,.066,blue);
    for(let i=0;i<3;i++)segment(.035+i*.021,.046+i*.021,.1,iron);
    if(grade>=2){
      const offset=v.clone().multiplyScalar(-.146);
      rod(finishes[grade],at(.27).add(offset).toArray(),at(.71).add(offset).toArray(),.041);
      pipe(steel,.014,at(.83).toArray(),at(.82).add(offset).toArray(),at(.7).add(offset).toArray());
    }
    if(grade===3)for(let i=0;i<4;i++)segment(.17+i*.05,.19+i*.05,.045,steel);
  }
}

// Sweep a rounded fascia from the instrument plane to the actual sill.
// The profile is symmetric, including the swept corners of the 992.
export function dashShell({rim,halfWidth,dashboard,scale:k}){
  const vertices=[],indices=[],n=rim.length-1;
  for(let i=-n;i<=n;i++){
    const [x,y,z]=rim[Math.abs(i)],t=i/n;
    const edge=[Math.sign(i)*x,y-.018*k,z-.018*k];
    const px=t*halfWidth,py=dashboard[1],pz=dashboard[2];
    const profile=[
      [px,py-.061*k,pz-.096*k],[px,py+.052*k,pz-.096*k],
      [px,py+.078*k,pz-.078*k],[px,py+.089*k,pz-.043*k],
      edge,[edge[0],edge[1]-.065*k,edge[2]],
      [px,py-.089*k,pz-.066*k]
    ];
    const m=profile.length,start=vertices.length/3;
    for(const point of profile)vertices.push(...point);
    for(let j=0;j<m;j++){
      const a=start+j,b=start+(j+1)%m;
      if(i>-n)indices.push(a-m,b-m,a,a,b-m,b);
      if(j>0&&j<m-1&&Math.abs(i)===n)
        indices.push(start,...(i>0?[a,b]:[b,a]));
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Built only for close-ups. The caller owns one merged vertex-colour geometry.
// Mount in body-local space, never over a hand-built interior.
export function cockpitGeometry(layout,moving=null){
  if(layout.bespoke)return null;
  const b=builder(moving?.simple),k=layout.scale,trim=0x202637,fabric=0x465269,seam=0xf25737;
  for(const seat of [layout.driverSeat,layout.passengerSeat]){
    b.local(...seat,k);
    b.box(trim,[0,-.077,.06],.414,.108,.438,.044);
    b.box(fabric,[0,-.021,.067],.284,.055,.365,.023);
    b.add(new RoundedBoxGeometry(.397,.472,.096,1,.047).rotateX(-.14),trim,[0,.184,-.148]);
    b.add(new RoundedBoxGeometry(.28,.37,.065,1,.03).rotateX(-.14),fabric,[0,.189,-.106]);
    for(const s of sides){
      b.box(trim,[s*.173,.011,.04],.071,.11,.39,.033);
      b.rod(trim,[s*.17,.018,-.06],[s*.165,.355,-.121],.049,.06,8);
      b.rod(steel,[s*.065,.39,-.18],[s*.065,.49,-.18],.012);
      b.box(seam,[s*.089,.309,-.085],.067,.023,.016,.006);
    }
    b.box(trim,[0,.507,-.183],.253,.175,.109,.045);
  }
  const [,y,z]=layout.driverSeat;
  b.local(0,y,z,k);
  b.box(trim,[0,-.214,.157],layout.driverSeat[0]*2/k+.46,.043,.86,.018);
  for(const s of sides)b.box(iron,[s*layout.driverSeat[0]/k,-.159,.062],.27,.079,.35,.015);
  b.local();
  b.add(dashShell(layout),trim);
  b.local(...layout.dashboard,k);
  const half=layout.halfWidth/k;
  for(const s of sides){
    const vent=s*(half-.066);
    b.box(dark,[vent,.009,-.097],.088,.052,.009,.004);
    for(const y of [-.002,.013,.028])b.box(iron,[vent,y,-.103],.074,.005,.004);
  }
  b.box(dark,[layout.driverSeat[0]/k,.037,-.095],.23,.118,.043,.019);
  b.box(steel,[0,-.034,-.096],2*half-.032,.012,.008);
  b.box(dark,[0,.018,-.101],.184,.101,.016,.007);
  b.box(blue,[0,.022,-.11],.139,.006,.003);
  b.local(...layout.steeringWheel,k);
  b.rod(trim,[0,0,0],[0,-.042,moving?.18:.135],.036);
  if(moving)b.local(layout.steeringWheel[0],layout.steeringWheel[1],layout.dashboard[2]-.16*k,k);
  for(const x of [-.055,.055]){
    b.rod(dark,[x,.04,.063],[x,.04,.047],.048);
    b.ring(steel,[x,.04,.046],.045,.004);
    b.rod(seam,[x,.04,.043],[x+.017,.069,.043],.004);
  }
  b.local(...layout.shifter,k);
  b.box(trim,[0,-.19,0],.136,.14,.56,.026);
  const fixed=moving?b.finish():null;
  b.local(...layout.steeringWheel,k);
  b.ring(trim,[0,0,0],.134,.016);
  for(const p of [[-.135,0,0],[.135,0,0],[0,-.134,0]])b.rod(iron,[0,0,0],p,.022,.012);
  b.rod(trim,[0,0,-.026],[0,0,.026],.043);
  b.box(seam,[0,.134,0],.029,.034,.034,.006);
  if(moving)moving.wheel=b.finish().translate(...layout.steeringWheel.map(x=>-x));
  b.local(...layout.shifter,k);
  b.rod(steel,[0,-.122,0],[0,0,0],.014);
  b.box(iron,[0,0,0],.056,.058,.056,.025);
  if(moving){
    moving.lever=b.finish().translate(...layout.shifter.map((x,i)=>-x+(i===1?.122*k:0)));
    return fixed;
  }
  return b.finish();
}

export function sectionGeometry(car,spec,key,grade,kit={},grades={}){
  const o=car.opt,{y,z,sign,dz,boxZ,scale:k,ev,cross}=sectionLayout(o,spec);
  const b=builder(),result=[];
  const part=(name,draw)=>{
    b.local();
    draw(name===key?grade:grades[name]??(name==='engine'?0:kit[name]??0));
    result.push({name,geometry:b.finish()});
  };
  const block=()=>b.local(0,y,z,k,cross?pi/2:sign<0?pi:0);
  part('engine',g=>{
    if(ev){
      for(const a of spec.drive==='AWD'?[o.front,o.rear]:[dz]){
        b.local(0,y,a+(a<0?.21:-.21),k);
        motor(b,g);
      }
    }else{block();engine(b,spec,g);}
  });
  part('gears',g=>{
    b.local(0,y,boxZ,Math.min(.86,k),sign<0?pi:0);
    transmission(b,g,spec);
  });
  part('differential',g=>{
    for(const a of spec.drive==='AWD'?[o.front,o.rear]:[dz]){
      b.local(0,y,a,Math.min(.98,k),a>0?pi:0);
      differential(b,g);
    }
  });
  if(!ev)part('turbo',g=>{block();induction(b,g,spec);});
  part('suspension',g=>suspension(b,car,g));
  // A stock selection shows the mounting tray or the factory panels.
  const floor=o.base+.16,span=o.front-o.rear;
  const cabin=car.cockpit,roof=o.h-.094;
  const half=cabin?.windows?cabin.driverSeat[0]+.279*cabin.scale:Math.min(.57,o.axle*.62);
  const seat=cabin?cabin.driverSeat[2]-.31*cabin.scale:o.rear+span*.32;
  if(key==='cage'&&cabin&&!cabin.bespoke)result.push({name:'cockpit',geometry:cockpitGeometry(cabin)});
  if(!ev&&(key==='nitro'||kit.nitro))part('nitro',g=>{
    b.local(0,floor+.045,Math.max(o.rear+.22,seat-.31),Math.min(1,span/2.1));
    b.box(iron,[0,0,0],.674,.04,.5,.015);
    for(const s of sides)b.box(steel,[s*.29,.027,0],.035,.037,.45);
    for(const x of g===2?[-.147,.147]:g?[0]:[]){
      b.rod(0x196eff,[x,.14,-.207],[x,.14,.204],.109,.109,24);
      b.rod(blue,[x,.14,.204],[x,.14,.254],.109,.048,24);
      b.rod(iron,[x,.14,-.229],[x,.14,-.207],.085,.109,24);
      for(const z of [-.135,.119])b.ring(steel,[x,.14,z],.11,.013);
      b.rod(brass,[x,.14,.248],[x,.14,.32],.034);
      b.rod(brass,[x,.14,.301],[x,.226,.301],.019);
      b.ring(0xff3434,[x,.23,.301],.052,.011,'y');
      b.rod(bright,[x,.2,.26],[x,.2,.238],.038);
      b.rod(dark,[x,.2,.235],[x+.02,.221,.235],.004);
      b.pipe(blue,.008,[x,.14,.32],[x+.058,.075,.36],[x+.077,.01,.5]);
      for(let j=0;j<3;j++)b.box(bright,[x,.249,j*.038-.05],.082,.006,.02);
    }
  });
  if(key==='cage'||kit.cage)part('cage',g=>{
    const lead=cabin?cabin.dashboard[2]+.08:seat+span*.326,c=g===2?0xff4433:brass;
    for(const s of sides){
      const x=s*half;
      b.box(steel,[x,floor,seat],.15,.036,.16);
      if(!g)continue;
      b.pipe(c,.032,[x,floor,seat],[x,o.h*.65,seat],[x*.86,roof-.045,seat],[x*.67,roof,seat],[0,roof,seat]);
      b.rod(c,[x*.87,roof-.07,seat],[x,floor,seat-.19*span],.028);
      b.rod(c,[x,floor+.05,seat],[-x*.85,roof-.1,seat],.024);
      if(g===2){
        b.pipe(c,.031,[x*.77,roof,seat],[x*.76,roof,lead-.10*span],[x,o.h*.62,lead],[x,floor,lead]);
        b.rod(c,[x,floor+.08,seat],[x,floor+.39,lead],.026);
        b.rod(c,[x,floor+.39,seat],[x,floor+.08,lead],.026);
        b.rod(c,[x*.76,roof,lead-.1*span],[0,roof,lead-.1*span],.025);
      }
    }
  });
  if(key==='lightening'||kit.lightening)part('lightening',g=>{
    const color=[steel,blue,0x263957][g],length=span*.43;
    for(const s of sides){
      const x=s*half*1.14;
      b.box(color,[x,floor+.26,0],g?.032:.09,.43,length,.014);
      for(const t of [-1,0,1])b.rod(g===2?blue:iron,[x+s*.044,floor+.09,t*length*.28-.07],[x+s*.044,floor+.424,t*length*.28+.07],.016);
      if(!g)b.box(iron,[x*.65,floor+.083,0],.35,.17,length,.035);
      if(g===2)b.box(blue,[x*.5,floor+.044,0],half,.026,length);
    }
  });
  part('frame',()=>{
    for(const a of [o.front,o.rear]){
      const w=a<0?o.rearAxle??o.axle:o.axle;
      b.rod(iron,[-w,y,a],[w,y,a],.031);
    }
    b.rod(steel,[0,y,boxZ],[0,y,dz],.042);
    for(const s of sides)b.rod(iron,[s*.38,o.base+.05,o.rear],[s*.38,o.base+.05,o.front],.039);
    if(ev){
      b.box(iron,[0,o.base+.074,0],1.08,.136,(o.front-o.rear)*.51,.031);
      for(let j=-4;j<=4;j++)b.box(blue,[j*.111,o.base+.148,0],.094,.018,(o.front-o.rear)*.46);
    }
  });
  return result;
}

function sectionView(o,spec,key,detail,geometry){
  const {z,y,dz,sign,boxZ,ev,cross}=sectionLayout(o,spec);
  const a=sign>0?34:146;
  const x=o.axle-o.width*.5;
  const views={
    nitro:[138,34,1.52,[0,o.base+.34,o.rear+(o.front-o.rear)*.32]],
    cage:[48,25,1.24,[0,o.h*.5,0]],
    lightening:[64,27,1.29,[0,o.base+.36,0]],
    engine:[ev?144:a,33,1.4,[0,y+.147,ev?dz+.21:z]],
    turbo:[cross?69:sign>0?21:159,22,1.63,[0,y+.22,z]],
    suspension:[55,24,1.65,[x-.08,o.radius+.077,o.front]],
    differential:[dz>0?54:124,21,1.78,[0,y,dz]],
    gears:[sign>0?71:109,32,1.56,[0,y,boxZ]]
  };
  const [yaw,pitch,zoom,target]=views[key];
  // Frame the actual inlet assembly. A twin setup straddles the block,
  // while a single blower sits off-centre, sometimes on a transverse motor.
  if(key==='nitro'||key==='turbo'||key==='engine'&&!ev){
    geometry.computeBoundingBox();
    geometry.boundingBox.getCenter(new V()).toArray(target);
  }
  if(!detail)return [yaw,Math.max(25,pitch),Math.min(1.35,zoom),[target[0]*.5,target[1],target[2]*.48]];
  const magnify={nitro:2.33,cage:1.55,lightening:1.92,engine:2.22,gears:2.6,differential:2.83,suspension:2.56,turbo:1.77};
  return [yaw,pitch,zoom*magnify[key],target];
}

// Render the exact selected shell as a translucent contour. Clone transforms
// only. The wheel and body buffers continue to belong to the garage.
function silhouette(car,detail){
  const ghost=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{strength:{value:detail?.46:1}},
    vertexShader:`varying float edge;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        float d=abs(dot(normalize(normalMatrix*normal),normalize(-mv.xyz)));
        edge=pow(1.-min(1.,d),2.3);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`uniform float strength;varying float edge;
      void main(){
        gl_FragColor=vec4(.19,.68,1.,strength*(.039+.45*edge));
        #include <colorspace_fragment>
      }`
  });
  const shell=new T.Group();
  car.root.updateWorldMatrix(true,true);
  const inv=car.root.matrixWorld.clone().invert();
  car.root.traverseVisible(o=>{
    if(!o.isMesh||!o.geometry.attributes.normal||o.material.isShaderMaterial||
      o.material.name==='Bastidor'||o.isInstancedMesh||o.material.opacity===0)return;
    const mesh=new T.Mesh(o.geometry,ghost);
    mesh.matrixAutoUpdate=false;
    mesh.matrix.multiplyMatrices(inv,o.matrixWorld);
    shell.add(mesh);
  });
  return {shell,ghost};
}

export function createSection(model,key,grade,grades,detail=false){
  const {serviceCar:car,kit,vehicle}=model,spec=vehicle.powertrain;
  const {shell,ghost}=silhouette(car,detail);
  const scene=new T.Scene(),unit=new T.Group();
  scene.add(shell,unit);
  scene.position.copy(model.group.position);
  scene.scale.copy(model.group.scale);
  unit.scale.copy(car.body.scale);
  const lit=new T.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.38});
  const muted=new T.MeshStandardMaterial({color:0x43688a,roughness:.65,transparent:true,
    opacity:detail?.32:.41,depthWrite:true});
  const sections=sectionGeometry(car,spec,key,grade,kit,grades);
  for(const {name,geometry} of sections){
    const mesh=new T.Mesh(geometry,(name===key||name==='cockpit')?lit:muted);
    mesh.name=name;mesh.renderOrder=name===key?0:-1;
    unit.add(mesh);
  }
  scene.add(new T.HemisphereLight(0xebfaff,0x849abf,1.5));
  for(const [x,y,z,color,intensity] of [[4,7,3,0xfff4e3,2.1],[-3,2,-4,0xbce7ff,2.85]]){
    const light=new T.DirectionalLight(color,intensity);
    light.position.set(x,y,z);scene.add(light);
  }
  const background=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=vec4(p,.999,1.);}`,
    fragmentShader:`varying vec2 p;
      void main(){
        vec2 q=gl_FragCoord.xy/35.;
        vec2 line=abs(fract(q-.5)-.5)/fwidth(q);
        float grid=1.-smoothstep(.0,1.,min(line.x,line.y));
        gl_FragColor=vec4(mix(vec3(.006,.013,.036),vec3(.012,.065,.132),max(0.,1.-length(p)))+grid*vec3(.002,.006,.009),1.);
        #include <colorspace_fragment>
      }`
  }));
  background.frustumCulled=false;background.renderOrder=-10;scene.add(background);
  return {
    key,grade,view:sectionView(car.opt,spec,key,detail,unit.getObjectByName(key).geometry),scene,
    dispose(){
      for(const part of sections)part.geometry.dispose();
      lit.dispose();muted.dispose();ghost.dispose();
      background.geometry.dispose();background.material.dispose();
    }
  };
}
