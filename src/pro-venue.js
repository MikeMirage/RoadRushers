import {pocketGrandstand} from './pocket-grandstand.js';
import {currentTeam,teamUniform} from './team-liveries.js';
import {pocketPaddock,pocketServiceView} from './pocket-paddock.js';
import {buildPocketScenery} from './pocket-scenery.js';
import {gpHeight} from './pocket-gp.js';
import * as T from 'three';
import {createRallyDamage} from './rally-car-damage.js';
import {createCharacter} from './team-character.js';
import {proRail,proSection} from './pro-course.js';
const {clamp}=T.MathUtils;
const white=0xfaf7dc,red=0xe52934,black=0x202330,steel=0xbcc8cf,yellow=0xffcc21;
const palette=[0x1762b4,white,0x162b51,red,0xffa71d,0x46a5ae];
function surface(color,mode){
 const mat=new T.MeshStandardMaterial({color,roughness:.94,side:T.DoubleSide});
 mat.customProgramCacheKey=()=>mode;
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 world;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n world=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=`varying vec3 world;
  float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
  float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 p=world.xz;float fine=(hash(floor(p*35.))-.5)*(1.-smoothstep(4.,37.,distance(world,cameraPosition)));
   diffuseColor.rgb*=${mode==='grass'?'(.77+.28*n(p*.18)+.10*sin(p.x*.85+p.y*.22)+.16*n(p*2.)+.38*fine)':mode==='gravel'?'(.76+.48*n(p*11.)+.63*fine)':'(.9+.12*n(p*.4)+.09*n(p*5.)+.24*fine)'};`);
 };
 return mat;
}
function print(text,bg,fg,width=1024){
 const c=document.createElement('canvas');c.width=width;c.height=128;const g=c.getContext('2d');
 g.fillStyle=bg;g.fillRect(0,0,width,128);g.fillStyle=fg;g.font='italic 1000 94px Arial';g.textAlign='center';g.fillText(text,width/2,99,width*.93);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return new T.MeshBasicMaterial({map,side:T.DoubleSide});
}
export function buildProVenue(scene,circuit){
 const spec=circuit.config.pro,L=circuit.length,p=spec.pit;
 const half=s=>circuit.widthAt(s/L)/2;
 const at=(s,x=0)=>circuit.at(s/L,x);
 const ground=(z,x)=>spec.pocket?gpHeight(spec.pocket,x,z):-z*spec.slope;
 const signs=new Set(),banners=[],cells=[];
 const actors=new T.Group();scene.add(actors);
 const local=s=>s-L*Math.round(s/L);
 const tyres=[],springs=new Set();
 let seed=317;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const cube=new T.BoxGeometry(),leaf=new T.IcosahedronGeometry(1,0),ring=new T.TorusGeometry(.31,.114,6,14).rotateX(Math.PI/2);
 const paint=new T.MeshStandardMaterial({roughness:.75}),batches=new Map(),unit=new T.Object3D();
 const backdrop=spec.pocket?buildPocketScenery(scene,circuit,surface(0xffffff,'grass')):null;
 if(!backdrop){
  const grass=new T.Mesh(new T.PlaneGeometry(5000,5000).rotateX(-Math.PI/2),surface(0x719046,'grass'));
  grass.rotation.x=Math.atan(spec.slope);
  grass.position.set(500,ground(-400)-.045,-400);grass.receiveShadow=true;scene.add(grass);
 }
 function put(s,x,y,w,h,d,c,rot=0,geo=cube,a=at(s,x)){
  const key=[geo.id,Math.floor(a.x/130),Math.floor(a.z/130)].join('/');
  if(!batches.has(key))batches.set(key,{geo,items:[]});
  unit.position.set(a.x,a.y+y,a.z);unit.rotation.set(0,a.heading+rot,0);unit.scale.set(w,h,d);unit.updateMatrix();
  batches.get(key).items.push([unit.matrix.clone(),new T.Color(c),s,x,y,a.normal]);
 }
 function ribbon(start,end,x1,x2,y,mat){
  const pos=[],idx=[],n=Math.ceil((end-start)/1.45);
  for(let i=0;i<=n;i++){
   const s=start+(end-start)*i/n;
   for(const x of [x1,x2]){const a=at(s,typeof x==='function'?x(s):x);pos.push(a.x,a.y+y,a.z)}
   const j=i*2;if(i)idx.push(j-2,j,j-1,j-1,j,j+1);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
  const m=new T.Mesh(geo,mat);m.receiveShadow=true;scene.add(m);
 }
 const road=surface(0x54575b,'asphalt'),stone=surface(0xd3b18a,'gravel');
 const line=new T.MeshStandardMaterial({color:white,side:T.DoubleSide});

 for(const side of [-1,1])ribbon(0,L,s=>side*half(s)-.075,s=>side*half(s)+.075,.054,line);
 for(const [a,b,side] of spec.curves){
  const escape=spec.runoff?.find(([lo,hi,x])=>x===-side&&lo<=a&&hi>=b);
  ribbon(escape?.[0]??a,escape?.[1]??b,s=>-side*proRail(circuit,s,-side),s=>-side*half(s),.003,stone);
  for(let s=a;s<b;s+=1.55){
   put(s,side*(half(s)+.5),.044,1,.076,1.59,Math.round((s-a)/1.55)%2?white:red);
   if(proRail(circuit,s,side)>half(s)+1.5)put(s,side*(half(s)+1.25),.002,.5,.025,1.59,backdrop?.accent??0x189272);
  }
 }
 const brands=[print('PRL  ///  '+spec.name.toUpperCase(),'#112548','#fff9e5'),print('VOLT   •   RACING','#ffce1b','#161d35'),print('APICE   /   CORSE','#c52032','white')];
 function sign(s,x,y,w,h,mat,angle=0){
  const a=at(s,x),m=new T.Mesh(new T.PlaneGeometry(w,h),mat);
  m.rotation.y=a.heading+Math.PI+angle;m.position.set(a.x,y+a.y,a.z);scene.add(m);signs.add(mat.map);return m;
 }
 for(const [i,s] of spec.bridges.entries()){
  const left=proRail(circuit,s,1),right=s>=p.wall&&s<=p.end?-7.4:-proRail(circuit,s,-1);
  const span=left-right+.58,center=(left+right)/2;
  for(const x of [left,right])put(s,x,3.4,.58,6.8,1,steel);
  const face=sign(s-.52,center,6.25,span-.04,2.28,brands[i%3]);
  const beam=new T.Mesh(cube,paint);
  const a=at(s,center);beam.position.set(a.x,a.y+6.25,a.z);beam.rotation.y=a.heading;beam.scale.set(span,2.34,1);
  scene.add(beam);banners.push({s,face,beam});
 }
 spec.boards.forEach((s,i)=>{for(const side of [-1,1])sign(s,side*(proRail(circuit,s,side)+.36),1.66,10,1.25,brands[(i+1)%3],side*1.48)});
 const boards=new Map();
 for(const [s,first] of spec.braking){
  for(let m=first;m>=50;m-=50){
   if(!boards.has(m))boards.set(m,print(String(m),'white','#0b1422',224));
   const x=proRail(circuit,s-m,1);
   put(s-m,x,1.9,2.12,1.36,.16,white);
   sign(s-m-.1,x,1.9,2,1.20,boards.get(m));
  }
 }
 // Each rail connects its actual posts. Distances along the outside of
 // a hairpin can be twice the corresponding centreline spacing.
 function beam(s,side,spacing,setback,heights,w,h,color){
  const end=Math.min(L,s+spacing);
  const offset=d=>side*(proRail(circuit,d,side)+setback);
  const x=offset(s),a=at(s,x),b=at(end,offset(end));
  const dx=b.x-a.x,dz=b.z-a.z;
  const frame={x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2,heading:Math.atan2(dx,dz)};
  for(const y of heights)put(s,x,y,w,h,Math.hypot(dx,dz)+.044,color,0,cube,frame);
 }
 for(let s=0;s<L;s+=3){
  const {pit,u}=proSection(circuit,s/L);
  for(const side of [-1,1]){
   const x=side*proRail(circuit,s,side);
   if(side<0&&pit){
    if(u>=p.wall&&u<=p.end)put(s,-7.4,.55,.48,1.1,3.1,0xe2e1d7);
    continue;
   }
   put(s,x,.55,.16,1.1,.16,black);
   beam(s,side,3,0,[.34,.64,.94],.21,.24,steel);
   if(s%6===0){
    put(s,x+side*.28,1.79,.075,3.58,.085,black);
    beam(s,side,6,.28,[1.48,2.45,3.48],.035,.032,black);
   }
  }
 }
 for(const [a,b,side] of spec.tyres){
  const offset=s=>side*(proRail(circuit,s,side)-.4);
  for(let s=a;s<b;){
   const x=offset(s),here=at(s,x),next=at(s+.42,offset(s+.42));
   for(let i=0;i<4;i++)put(s,x,.13+i*.25,1,1,1,Math.floor(s/5)%3===0?red:0x202331,0,ring,here);
   s+=clamp(.84*.42/Math.hypot(next.x-here.x,next.z-here.z),.22,1.14);
  }
 }
 const grandstand=backdrop?pocketGrandstand(scene,spec,backdrop.accent,sign,print):null;
 if(!backdrop)for(const s of spec.stands){
  for(let i=0;i<9;i++){
   put(s,14+i*.95,.42+i*.32,1,.76+i*.64,59,steel);
   for(let j=-28;j<=28;j++){
    if(j%10===0||rand()<.18)continue;
    const x=14+i*.95,y=1.12+i*.64;
    put(s+j,x,y,.46,.63,.53,palette[Math.floor(rand()*palette.length)]);
    put(s+j,x,y+.44,.32,.34,.33,rand()<.5?0xffbf89:0x633e34,0,leaf);
   }
  }
  for(let i=-28;i<=28;i+=14)put(s+i,22,5.7,.32,11.4,.32,steel);
  put(s,17.1,11.5,13,.38,61,white);put(s,10.64,11.26,.19,.66,61,red);
 }
 if(!backdrop)for(let s=0;s<L;s+=3.6)for(const side of [-1,1]){
  const x=side*(34+rand()*47),h=6+rand()*12,a=at(s,x);
  if(circuit.nearest(a.x,a.z).distance<29)continue;
  put(s,x,h*.32,.62,h*.64,.7,0x604c34);
  put(s,x,h*.77,3+rand()*3,h*.47,4.6,[0x2e583d,0x4f783e,0x416534,0x688940][Math.floor(rand()*4)],rand()*3,leaf);
 }
 // Talleres, calle de servicio, cajón del equipo y parrilla.
 const apron=s=>-half(s)-12*clamp(Math.min((s-p.entry)/(p.wall-p.entry),(p.exit-s)/(p.exit-p.end)),0,1);
 ribbon(p.entry,p.exit,apron,s=>-half(s),-.004,road);
 ribbon(p.wall,p.end,-10.15,-10,.017,line);
 // A fixed beacon marks the decision point. The stripe matches the solver.
 const pitBoard=print('BOXES  ↗','#ffcf32','#101c2f',490);
 for(const s of [p.entry-(backdrop?54:100),p.entry]){
  for(const dx of [-1.3,1.3])put(s,-10.65+dx,1.15,.11,2.3,.11,steel);
  put(s,-10.65,2.38,3.77,1.04,.14,black);
  sign(s-.08,-10.65,2.38,3.7,.98,pitBoard);
 }
 for(let s=p.entry;s<p.wall;s+=6)ribbon(s,s+3.3,-half(s)-.2,-half(s)-.06,.021,line);
 for(let s=p.end;s<p.exit-4;s+=6)ribbon(s,s+3.3,-half(s)-.2,-half(s)-.06,.021,line);
 put(p.wall,-7.4,1.21,.63,.24,.7,yellow);
 put(p.end,-7.4,1.21,.63,.24,.7,yellow);
 for(let s=backdrop?4:-132;s<=(backdrop?42:132);s+=12){
  put(s,-22,4,11,8,11.98,0xe2e0d4);put(s,-16.4,2.1,.32,4.2,10.6,black);
  put(s,-16.25,5,.58,.86,12,red);put(s,-16.36,6.64,.31,2.1,11.2,0x234664);
  put(s,-20,8.4,14,.43,12,white);put(s,-15.9,3.93,.45,.1,9,white);
  sign(s,-15.89,5,6.3,.76,brands[0],-Math.PI/2);
 }
 // Banco de trabajo, almacén de ruedas y pórtico de mangueras.
 if(!backdrop)for(const side of [-1,1]){
  for(let j=0;j<3;j++)for(let i=0;i<4;i++)
   put(p.box+side*(6+j*.94),-15.35,.14+i*.25,1,1,1,i===3?0x343b48:black,0,ring);
  put(p.box+side*3.8,-15.77,1.84,.13,3.68,.13,yellow);
  put(p.box+side*3.8,-13.77,3.65,4.14,.14,.13,yellow);
  put(p.box+side*3.8,-11.87,3.1,.06,1.05,.06,black);
  put(p.box+side*3.8,-11.87,2.55,.13,.24,.18,red);
  for(let i=0;i<5;i++)put(p.box+side*2.85,-16.14,.37+i*.57,.12,.041,3.58,steel);
  put(p.box,p.lane+side*2,.024,.13,.023,7.5,yellow);
  put(p.box+side*3.75,p.lane,.024,4.1,.023,.13,yellow);
  put(p.box+side*4.7,-15.1,.57,.84,1.14,1.7,red);
  for(let i=0;i<4;i++)put(p.box+side*4.7,-14.66,.38+i*.19,.04,.045,1.41,steel);
 }
 for(let i=0;i<20;i++){
  const x=i%2?2.3:-2.3,s=-3-Math.floor(i/2)*5.1-(i%2)*.5+2.2;
  put(s,x,.052,2.9,.02,.13,white);
  for(const side of [-1,1])put(s-.6,x+side*1.4,.052,.09,.02,1.3,white);
 }
 const squares=Math.round(half(0)*2/.415),tile=half(0)*2/squares;
 for(let i=0;i<squares;i++)for(let j=0;j<3;j++)put(j*tile,-half(0)+(i+.5)*tile,.052,tile+.003,.02,tile+.003,(i+j)%2?black:white);
 for(const {items,geo} of batches.values()){
  const mesh=new T.InstancedMesh(geo,paint,items.length);
  items.forEach(([m,c,s,x,y,normal],i)=>{
   mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);
   if(geo===ring&&Math.abs(x)<proRail(circuit,s,Math.sign(x)))tyres.push({mesh,i,s,x,y,normal,rest:m,d:0,v:0});
  });
  mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
  mesh.computeBoundingSphere();cells.push(mesh);
 }
 const home=backdrop?currentTeam():null;
 const uniform=teamUniform(home??currentTeam());
 const crew=[-1,1,-1,1].map((side,i)=>{
  const c=createCharacter({mechanic:true,simple:true,...uniform});
  actors.add(c.root);return {...c,side,z:i<2?-1.24:1.24};
 });
 const paddock=backdrop?pocketPaddock(scene,p,crew,home):null;
 const debris=Array.from({length:5},()=>{const m=new T.Mesh(ring,new T.MeshStandardMaterial({color:black}));actors.add(m);m.visible=false;return m});
 let last,previous,damage,model,strike;
 return {
 backdrop,
 serviceView:backdrop?pocketServiceView:null,
 dispose(){
  paddock?.dispose();
  damage?.dispose();
  for(const actor of crew)actor.dispose();
  for(const texture of signs)texture.dispose();
 },
 update(drive,dt,vehicle,session){
  grandstand?.(drive,dt);
  backdrop?.update(drive,dt);
  const car=drive.pit;
  if(!car)return;
  if(model!==vehicle){
   damage?.dispose();
   model=vehicle;
   damage=model?createRallyDamage(scene,model,p=>ground(p.z,p.x)+.04):null;
   strike=null;
  }
  if(strike!==car.strike){
   strike=car.strike;
   if(strike)damage?.hit(strike);
   else damage?.reset();
  }
  damage?.update(dt,drive);
  const metres=drive.progress*L;
  for(const mesh of cells){
   const {center,radius}=mesh.boundingSphere;
   mesh.visible=(center.x-drive.x)**2+(center.z-drive.z)**2<(radius+330)**2;
  }
  for(const {s,face,beam} of banners){
   const gap=local(s-metres);
   face.visible=beam.visible=gap>6||gap< -24;
  }
  if(previous!==car){
   previous=car;last=null;
   for(const a of springs){a.d=a.v=0;a.mesh.setMatrixAt(a.i,a.rest);a.mesh.instanceMatrix.needsUpdate=true}
   springs.clear();debris.forEach(m=>m.visible=false);
  }
  actors.visible=Math.abs(local(metres-p.box))<220||debris.some(m=>m.visible);
  const work=car.phase==='service';
  if(paddock)paddock.update(drive,session,vehicle);
  else crew.forEach(({root,pose,side,z},i)=>{
   root.visible=Math.abs(local(metres-p.box))<165;
   if(!root.visible)return;
   const approach=work?clamp(Math.min(car.duration-car.remaining,car.remaining)*2.5,0,1):0;
   const a=at(p.box+z,p.lane+side*(2.64-1.21*approach));
   root.position.set(a.x,a.y+.04,a.z);root.rotation.y=a.heading-side*Math.PI/2;pose(work?'tool':'idle',car.time+i);
  });
  if(car.impact!==last){
   last=car.impact;
   if(last?.tyres)for(const a of tyres){
    const gap=Math.abs(local(a.s-last.s));
    if(gap>2.8||Math.sign(a.x)!==last.side)continue;
    a.v+=last.side*Math.min(5,last.normal*.38)*(1-gap/2.8)*(.6+a.y*.6);
    springs.add(a);
   }
   debris.forEach((m,i)=>{
    m.visible=!!last?.tyres&&last.normal>6;if(!m.visible)return;
    m.userData.age=0;m.rotation.set(0,0,0);
    const a=at(last.s+i*.8,last.side*(proRail(circuit,last.s,last.side)-.6));m.position.set(a.x,a.y+.48+i*.14,a.z);
    m.userData.v=a.normal.clone().multiplyScalar(-last.side*(1+i*.29)).addScaledVector(a.tangent,last.normal*.32);m.userData.v.y=2+i*.68;
   });
  }
  for(const a of springs){
   const steps=Math.ceil(dt*120);
   for(let i=0;i<steps;i++){
    a.v+=(-190*a.d-11*a.v)*dt/steps;a.d+=a.v*dt/steps;
   }
   if(Math.abs(a.d)+Math.abs(a.v)<.002){a.d=a.v=0;springs.delete(a)}
   const m=a.rest.clone();m.elements[12]+=a.normal.x*a.d;m.elements[14]+=a.normal.z*a.d;
   a.mesh.setMatrixAt(a.i,m);a.mesh.instanceMatrix.needsUpdate=true;
  }
  for(const m of debris)if(m.visible){
   m.userData.age+=dt;
   if(m.userData.age>7){m.visible=false;continue;}
   const v=m.userData.v;v.y-=9.81*dt;m.position.addScaledVector(v,dt);
   const floor=ground(m.position.z,m.position.x)+.39;
   if(m.position.y<floor){m.position.y=floor;v.y*=-.36;v.x*=.91;v.z*=.91}
   m.rotation.x+=dt*Math.hypot(v.x,v.z)*2.5;
  }
 }};
}
