import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createCharacter} from './team-character.js';
import {waterLance} from './wash-effects.js';
import {fittingShine} from './workshop-shine.js';

const {sin,cos,PI}=Math,{smoothstep:ramp,lerp}=T.MathUtils;
const v=(...a)=>new T.Vector3(...a);
export const jobs={tool:'Neumáticos',rims:'Llantas',brakes:'Frenos',paint:'Repintado',wash:'Lavado',lights:'Luces',
  exhaust:'Escape',flame:'Llama',turbo:'Turbo',engine:'Motor',neon:'Neones',wing:'Alerón',bodykit:'Carrocería',plate:'Matrícula',lettering:'Rotulación'};
// These stations only appear when buying performance parts, outside the studio menu.
const stationsForUpgrade={...jobs,gears:'Transmisión',suspension:'Suspensión'};
export const serviceDuration=5.25;
// Share the animation beats with the instant the corresponding mesh seats.
const wheelSeat=3.51,mountSeat=2.93;
const fitTime={tool:wheelSeat,rims:wheelSeat,brakes:wheelSeat,flame:1.47,lights:2.32,paint:2.55,neon:2.68};
const stations={skin:'paint',tires:'tool',rims:'rims',brakes:'brakes',lettering:'lettering',label:'lettering',
  neon:'neon',bodykit:'bodykit',engine:'engine',turbo:'turbo',exhaust:'exhaust',flame:'flame',wing:'wing',plate:'plate',plateStyle:'plate'};
// A complete build gets one coordinated stop, independent of the last tab
// the player visited. The whole body changes as the wheels seat.
export function isCompleteKit(previous,next){
  const changed=k=>previous?.[k]!==next?.[k];
  return ['rims','tires'].some(changed)&&['wing','bodykit'].some(changed)&&['engine','turbo','exhaust'].some(changed);
}
export function serviceFor(previous,next,piece){
  if(isCompleteKit(previous,next)||piece==='rimColor')return 'rims';
  if(piece==='color'||piece==='secondary')return 'paint';
  const changed=k=>previous?.[k]!==next?.[k];
  if(piece==='bodykit'&&next.bodykit===2&&changed(piece))return 'lights';
  if(stations[piece]&&changed(piece))return stations[piece];
  return stations[Object.keys(stations).find(changed)]||'wash';
}
const atBack=new Set(['exhaust','flame','wing','plate']);
const atNose=new Set(['engine','turbo','lights']);
const axleWork=new Set(['tool','rims','brakes']);
const wheelJob=key=>axleWork.has(key)||key==='lettering';
export const crewCount=(key,opt)=>key==='gears'||atBack.has(key)||atNose.has(key)||key==='neon'?2:opt?.tricycle&&wheelJob(key)?3:4;
export function serviceCamera(key,opt,kit=false){
  if(key==='gears')return [78,13,.79,[0,.42,.12]];
  if(key==='suspension')return [60,19,.72,[0,.57,0]];
  if(kit)return [39,28,.685,[0,.6,0]];
  if(key==='exhaust'&&opt?.id==='velo')return [115,17,.845,[0,.49,-.35]];
  if(opt?.tricycle&&key==='engine')return [146,24,.92,[0,.77,-.86]];
  if(atBack.has(key))return [151,key==='wing'?28:19,.92,[0,.65,-.97]];
  if(atNose.has(key))return [32,key==='engine'?35:22,.93,[0,.7,.81]];
  if(axleWork.has(key))return [58,33,.677,[0,.48,0]];
  return [35,key==='neon'?17:35,.733,[0,.6,0]];
}
function prop(parent,geo,material,x,y,z){
  const o=new T.Mesh(geo,material);
  o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;
  parent.add(o);return o;
}
function cleanup(group){
  group.removeFromParent();
  const geo=new Set(),mats=new Set();
  group.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)mats.add(o.material);if(o.isInstancedMesh)o.dispose()});
  geo.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
}

function round(g,m,x,y,z,w,h,d,r=.016){
  return prop(g,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z);
}
function pipe(g,m,x,y,z,r,h,axis='z'){
  const o=prop(g,new T.CylinderGeometry(r,r,h,18),m,x,y,z);
  if(axis==='z')o.rotation.x=PI/2;
  if(axis==='x')o.rotation.z=PI/2;
  return o;
}
const solid=(color,metalness=.13,roughness=.46)=>new T.MeshStandardMaterial({color,metalness,roughness});
function makeTool(job,m){
  const g=new T.Group();g.name='Útil · '+stationsForUpgrade[job];
  const {gold,silver,dark,bulb,paint,froth}=m;
  if(job==='rinse'){
    g.name='Lanza de lavado';
    round(g,dark,0,-.054,0,.066,.184,.075).rotation.x=-.14;
    round(g,gold,0,0,.058,.098,.098,.184);
    pipe(g,dark,0,0,.245,.029,.24);
    pipe(g,silver,0,0,.357,.032,.072);
    pipe(g,gold,0,0,.404,.045,.052);
    return g;
  }
  if(job==='wash'){
    round(g,gold,0,0,.081,.445,.292,.205,.058);
    round(g,froth,0,0,.139,.442,.289,.098,.045);
    for(let j=0;j<11;j++)prop(g,new T.SphereGeometry(.043+j%3*.014,9,6),froth,.154*cos(j*2.4),.108*sin(j*2.4),.125);
    return g;
  }
  if(job==='paint'){
    round(g,dark,0,-.043,.013,.063,.194,.066).rotation.x=-.21;
    pipe(g,silver,0,.043,.079,.046,.237);
    pipe(g,paint,0,.047,.194,.061,.048);
    pipe(g,dark,0,.046,.228,.023,.038);
    pipe(g,silver,0,.125,.052,.022,.119,'y');
    pipe(g,paint,0,.216,.052,.083,.147,'y');
    pipe(g,silver,0,.294,.052,.09,.025,'y');
    round(g,gold,0,-.015,.067,.027,.098,.028).rotation.x=-.39;
    return g;
  }
  if(job==='lettering'){
    pipe(g,dark,0,0,.044,.038,.183);pipe(g,bulb,0,0,.162,.021,.065);return g;
  }
  if(job==='engine'||job==='turbo'){
    round(g,silver,0,.01,.094,.044,.035,.33);
    pipe(g,silver,0,.015,.266,.064,.038,'y');
    pipe(g,dark,0,.015,.266,.042,.043,'y');
    round(g,dark,0,.005,.018,.066,.064,.172);
    return g;
  }
  round(g,dark,0,-.032,.016,.068,.181,.074);
  round(g,gold,0,.045,.052,.131,.135,.209,.031);
  pipe(g,silver,0,.045,.164,.052,.081);
  pipe(g,dark,0,.045,.24,.03,.105);
  round(g,dark,0,-.112,.015,.109,.071,.102);
  if(job==='lights')pipe(g,bulb,0,.045,.265,.064,.024);
  return g;
}

// Use the real wheel meshes, including livery, text and rim material. Only the
// carrier is temporary. The rotor and caliper stay on the car during the swap.
function axleStation(root,car,donor,seat,opt,m,borrowed,restore){
  const {s,front}=seat,dir=front?1:-1;
  const rf=front?opt.radius:opt.rearRadius??opt.radius;
  const track=front?(opt.tricycle?0:opt.axle):opt.rearAxle??opt.axle;
  const match=parts=>parts?.find(w=>w.s===s&&w.front===front);
  const installed=match(car?.wheels),before=match(donor?.wheels)??installed;
  if(!installed?.spin||!before?.spin)return;
  const borrow=(parent,source)=>{
    const mesh=source.clone(true);
    parent.add(mesh);borrowed.push(mesh);
    return mesh;
  };
  const stand=new T.Group();root.add(stand);stand.name='Buje';
  const brakeSet=(wheel)=>{
    const assembly=new T.Group();stand.add(assembly);
    if(wheel.hub)borrow(assembly,wheel.hub);
    for(const node of wheel.pivot.children)if(node!==wheel.spin)borrow(assembly,node);
    return assembly;
  };
  const hub=brakeSet(installed),oldHub=before!==installed?brakeSet(before):null;
  const jack=new T.Group();root.add(jack);jack.name='Gato';
  round(jack,m.dark,0,.03,0,.25,.062,.287);
  pipe(jack,m.gold,0,.1,0,.083,.2,'y');
  jack.position.set(s*(track-.17),0,seat.at.z-dir*.51);
  const wheel=(name,w)=>{
    const obj=new T.Group();obj.name=name;root.add(obj);
    for(const node of w.spin.children){
      if(node===w.hub||node.name==='Exposición de rueda')continue;
      borrow(obj,node);
    }
    return obj;
  };
  const old=wheel('Rueda retirada',before);
  const fresh=wheel('Rueda nueva',installed);
  const starting=installed.pivot.visible,prior=before.pivot.visible;
  if(before!==installed)before.pivot.visible=false;
  restore.push(()=>{installed.pivot.visible=starting;before.pivot.visible=prior;});
  seat.exchange=(t,k,lift)=>{
    const out=ramp(t,1.29,1.91),away=ramp(t,1.78,2.56),enter=ramp(t,2.34,3.027),lock=ramp(t,2.91,wheelSeat);
    const travel=1-k;
    // Clear the passenger step before rolling the single front wheel alongside it.
    const outboard=opt.tricycle&&front?.941:.61;
    // The old tyre clears the studs before rolling. The new one approaches
    // from the other side, lifts into alignment and seats axially.
    old.visible=t<4.86;
    old.position.set(s*(track+outboard*out+2.09*travel*away),rf+lift*(1-away),seat.at.z+dir*(.848+travel)*away);
    old.rotation.x=dir*(.848+travel)*away/rf;
    old.rotation.z=-s*.108*away;
    fresh.visible=t>.02&&t<wheelSeat;
    fresh.position.set(s*(track+outboard*(1-lock)+2.09*travel),rf+lift*enter,seat.at.z-dir*(.905+travel)*(1-enter));
    fresh.rotation.x=-dir*(.905+travel)*(1-enter)/rf;
    stand.position.set(s*track,rf+lift,seat.at.z);stand.visible=(oldHub||opt.tricycle&&front)?t<wheelSeat:out>.05&&lock<.99;
    jack.visible=lift>.001;jack.scale.y=.73+lift*4;
    if(oldHub){
      oldHub.visible=t<2.49;hub.visible=!oldHub.visible;
    }
    installed.pivot.visible=t>=wheelSeat&&starting;
    return {old,fresh,out,away,enter,lock};
  };
}

// A service is a deterministic timeline. Dragging backwards re-evaluates
// every pose, effect, contact and visibility from the requested instant.
export function serviceOnModel(model,job,donor=null,upgrade=false){
  const car=model.serviceCar;
  if(!car)return null;
  const {group,materials,skin}=model;
  const profile={paint:materials.paint.color,accent:materials.secondary.color,
    foil:skin?.foil||materials.rims.color,number:skin?.number,team:skin?.team};
  const service=pitService(profile,car.opt,job,car,donor,upgrade);
  // Chassis children are scaled to road metres. The crew operates in the
  // unscaled workshop frame, so each socket stays aligned on the turntable.
  const scale=model.wheelRadius/car.opt.radius;
  service.root.position.copy(group.position);
  service.root.quaternion.copy(group.quaternion);
  service.root.scale.copy(group.scale).multiplyScalar(scale);
  group.parent.add(service.root);
  return service;
}

export function pitService(profile,opt,job='tool',car=null,donor=null,upgrade=false){
  if(!Object.hasOwn(stationsForUpgrade,job))job='tool';
  const root=new T.Group();root.name='PRL_Service';
  const m={gold:solid(0xffb811),silver:solid(0xc9d9e8,.53),dark:solid(0x15192b),
    red:solid(0xfa3f2b),steel:solid(0x60697a,.47),charcoal:solid(0x2e3143),
    paint:solid(profile.paint),froth:solid(0xf3ffff,.02,.2),bulb:new T.MeshBasicMaterial({color:0xffffc6})};
  const gearbox=job==='gears',spring=job==='suspension';
  const tire=axleWork.has(job),wash=job==='wash',spray=job==='paint',light=job==='lights';
  const rearMotor=opt.tricycle&&job==='engine';
  const rear=rearMotor||atBack.has(job),nose=!rearMotor&&atNose.has(job),half=opt.axle+opt.width*.5,rf=opt.radius;
  const zNose=opt.tricycle?opt.nose:{raptor:2.29,apex:2,stratos:2,velo:1.94}[opt.id]??2;
  const zTail=opt.tricycle?opt.back:-({raptor:2.305,apex:2,stratos:2,velo:1.895}[opt.id]??2);
  const body=car?.root,y0=body?.position.y??0;
  const paint=car?.materials?.Esmalte,lamp=car?.materials?.Faros;
  const bodyScale=car?.wheels?.[0]?.pivot.scale.x||1;
  const base=paint?.color.clone(),lampStart=lamp?.emissiveIntensity;
  const borrowed=[],restore=[],seats=[];
  const color=spray?profile.paint:wash?'#edffff':light||job==='neon'?'#8ef9ff':'#ffac39';
  const droplets=new T.InstancedMesh(new T.SphereGeometry(1,9,7),wash?
    new T.MeshStandardMaterial({color:'#d2faff',emissive:0x4c899b,transparent:true,depthWrite:false,roughness:.12,opacity:.88}):
    new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,opacity:spray?.54:.98,blending:spray?T.NormalBlending:T.AdditiveBlending}),160);
  droplets.name='Partículas · '+stationsForUpgrade[job];droplets.frustumCulled=false;root.add(droplets);
  const accent=new T.Color(profile.accent),shine=new T.Color('#fffde2');
  const servicePart=new T.Group();root.add(servicePart);servicePart.name=stationsForUpgrade[job];
  // A part already belongs to the car. Animate that exact mount in body
  // space. Rewinding and cancelling always return it to the original socket.
  const wing=job==='wing'?car?.wingMount:null;
  const outlets=job==='exhaust'?car?.exhaustMounts||[]:[];
  const sidePipes=opt.id==='velo'&&job==='exhaust';
  const moving=wing?[wing]:sidePipes?[]:outlets;
  const mounts=moving.filter(o=>o.visible).map(node=>{
    const rest=node.position.clone(),parent=node.parent;
    restore.push(()=>{
      if(node.parent!==parent)parent.add(node);
      node.position.copy(rest);node.visible=true;
    });
    return {node,rest,parent};
  });
  // A purchase is already saved. Keep its preview off-stage until the tools
  // make contact, including the livery, batched meshes and all light effects.
  const prior=donor&&donor!==car&&body&&donor.root?donor:null;
  const fitAt=fitTime[job]??mountSeat;
  const fullShine=upgrade||spray||job==='bodykit'||light||(prior&&isCompleteKit(prior.kit,car.kit));
  const sheen=(prior||fullShine) ? fittingShine(car,fullShine) : null;
  let shown=car;
  const removed=[];
  if(prior){
    const {root:old}=prior;
    const visible=old.visible,parent=old.parent,ready=body.visible;
    const prev=job==='wing'?[prior.wingMount]:job==='exhaust'&&!sidePipes?prior.exhaustMounts:
      job==='plate'?[prior.plateMount?.face]:null;
    for(const node of prev||[])if(node?.visible)removed.push(node);
    if(body.parent)body.parent.add(old);
    restore.push(()=>{
      body.visible=ready;old.visible=visible;shown=car;
      for(const node of removed)node.visible=true;
      if(parent)parent.add(old);else old.removeFromParent();
    });
  }
  function present(t){
    if(!prior)return;
    const waiting=t<fitAt;
    const old=prior.root;
    shown=waiting?prior:car;
    body.visible=!waiting;old.visible=waiting;
    if(!waiting)return;
    old.position.copy(body.position);old.quaternion.copy(body.quaternion);old.scale.copy(body.scale);
    prior.body.position.copy(car.body.position);
    prior.body.quaternion.copy(car.body.quaternion);
    prior.flaps.forEach((node,i)=>node.quaternion.copy(car.flaps[i].quaternion));
    if(!tire)prior.wheels.forEach(({pivot,spin},i)=>{
      pivot.quaternion.copy(car.wheels[i].pivot.quaternion);
      spin.quaternion.copy(car.wheels[i].spin.quaternion);
    });
    for(const node of removed)node.visible=t<1.3;
    old.updateWorldMatrix(true,true);
  }
  const tailY=wing?.position.y??(opt.id==='raptor'?1.09:opt.id==='apex'?1.235:.98);
  const tailZ=wing?.position.z??zTail;
  const shift=v();
  const plate=car?.plateMount;
  if(job==='plate'){
    const w=plate?.w??.592,h=plate?.h??.179;
    round(servicePart,m.dark,0,0,.017,w+.018,h+.018,.03);
    // The crew carries the same registration and ink as the fitted panel.
    // Reuse its texture but own the temporary geometry and material.
    const map=plate?.face.material.map;
    const front=map?new T.MeshBasicMaterial({map}):m.bulb;
    prop(servicePart,new T.PlaneGeometry(w,h).rotateY(PI),front,0,0,0);
    if(plate){
      const visible=plate.face.visible;
      restore.push(()=>{plate.face.visible=visible;});
    }
  }
  const single=opt.tricycle&&wheelJob(job);
  for(let i=0;i<crewCount(job,opt);i++){
    // The fork is serviced once, from the side that carries the brake.
    const index=single?i+1:i;
    const s=index%2?1:-1,front=rear?false:nose||index<2,axis=front?opt.front:opt.rear;
    const tech=createCharacter({...profile,mechanic:true,simple:true});
    const rinse=wash&&!front;
    const gun=makeTool(rinse?'rinse':job,m);root.add(gun,tech.root);
    const at=rear?v(s*(job==='plate'?.22:job==='wing'?.64:.491),job==='plate'?(plate?.y??.531):job==='wing'?tailY:.261,job==='plate'?(plate?.z??zTail):job==='wing'?tailZ:zTail):
      nose?v(s*(light?.651:.377),light?.57:job==='engine'?.921:.452,zNose):
      v(s*half,tire?rf:wash?.814:spray?.749:job==='lettering'?rf:.288,
        tire||job==='lettering'?axis:job==='neon'?0:axis*.63);
    if(rearMotor)at.set(s*.134,.763,zTail-.178);
    if(opt.tricycle&&job==='turbo')at.set(s*.085,.79,zNose+.044);
    if(opt.tricycle&&wheelJob(job)){
      at.x=s*(front?opt.width*.5:opt.rearAxle+opt.rearWidth*.5);
      at.y=front?rf:opt.rearRadius;
    }
    if(gearbox){
      at.set(s*(half-.08),.23,.19);
      const jack=new T.Group();root.add(jack);jack.name='Gato de transmisión';
      jack.position.set(s*(half-.13),0,-.27);
      round(jack,m.dark,0,.048,0,.195,.095,.42);
      pipe(jack,m.gold,0,.17,0,.075,.26,'y');
      tech.piston=pipe(jack,m.silver,0,.24,0,.052,.21,'y');
    }
    if(spring){
      at.set(s*(opt.tricycle&&front?.166:half),rf+.22,axis);
      const coil=new T.Group();root.add(coil);coil.name='Amortiguador';
      pipe(coil,m.silver,0,.17,0,.026,.36,'y');
      const turns=Array.from({length:81},(_,j)=>v(.09*cos(j*PI/8),.04+.0035*j,.09*sin(j*PI/8)));
      prop(coil,new T.TubeGeometry(new T.CatmullRomCurve3(turns),80,.017,6,false),m.gold,0,0,0);
      tech.coil=coil;
    }
    const tips=outlets.filter(o=>Math.sign(o.position.x)===s);
    if(tips.length){
      at.setScalar(0);
      for(const o of tips)at.add(o.position);
      at.divideScalar(tips.length);
    }else if(job==='exhaust'&&outlets.length){
      at.copy(outlets[0].position);at.x-=.41;
    }
    const approach=sidePipes?v(s*.952,0,-.306):rear?v(s*.264,0,-1).normalize():nose?v(s*.264,0,1).normalize():v(s,0,0);
    const seat={tech,gun,at,approach,s,front,lifts:!!wing||tips.length>0};
    if(rinse)seat.lance=waterLance(root,gun,opt,car,s);
    if(tire)axleStation(root,car,donor,seat,opt,m,borrowed,restore);
    seats.push(seat);
  }
  const hand=v(),target=v(),reach=v(),point=v(),aim=v(),tmp=new T.Object3D();
  const flicker=t=>ramp(t,.84,1.11)*(1-ramp(t,3.48,3.77));
  const powerPulse=t=>job==='exhaust'?ramp(t,4.64,4.76)*(1-ramp(t,4.82,4.91)):job==='flame'?ramp(t,fitTime.flame,1.69)*(1-ramp(t,3.47,3.72))*(.64+.36*cos(t*11)):0;
  const startPaint=donor?.materials?.Esmalte?.color||new T.Color('#727f94');
  const headlights=car?.lights?.filter(l=>l.amplitude===1)||[];
  function step(t){
    let count=0;
    const raised=ramp(t,.66,1.12)*(1-ramp(t,3.86,4.28));
    const settle=upgrade&&t>4.28?sin((t-4.28)*14)*Math.exp(-(t-4.28)*5):0;
    const lift=(tire?.136:spring?.245:gearbox?.17:0)*raised-(spring?.105:.025)*settle;
    if(body)body.position.y=y0+lift*bodyScale;
    body?.updateWorldMatrix(true,true);
    present(t);
    sheen?.step(t-(upgrade?4.18:fitAt));
    const perform=flicker(t);
    const flash=sin(17*t)+.54*sin(31*t)>.16;
    if(light&&lamp)lamp.emissiveIntensity=lerp(lampStart,flash?5.4:0,perform);
    if(spray&&paint&&!prior)paint.color.lerpColors(startPaint,base,ramp(t,1.01,3.66));
    const install=ramp(t,1.29,mountSeat);
    const arrival=ramp(t,.02,.92);
    const reachIn=1-install;
    const carrying=mounts.length>0&&t>.02&&t<mountSeat;
    shift.set(0,(wing?1.005-tailY:.445)*reachIn+.108*sin(PI*install),
      -(.625+2.641*(1-arrival))*reachIn);
    for(const {node,rest,parent} of mounts){
      // Carry the actual part on the currently visible chassis, never a
      // second copy. Both body frames use the same local socket coordinates.
      const owner=prior&&shown===prior?prior.body:parent;
      if(node.parent!==owner)owner.add(node);
      node.position.copy(rest).add(shift);
      node.visible=t>.02;
    }
    servicePart.visible=job==='plate'&&t>.77&&t<(prior?fitAt:3.24);
    if(job==='plate'){
      servicePart.position.set(0,(plate?.y??.52)+.15*sin(PI*install),(plate?.z??zTail)-.62*(1-install));
      if(plate)plate.face.visible=!servicePart.visible;
    }
    for(let i=0;i<seats.length;i++){
      const {tech,gun,at,approach,s,front,exchange,lifts,lance}=seats[i];
      const local=t-i*.065;
      const enter=ramp(local,.02,.92),leave=ramp(local,3.995,5.02);
      const k=enter-leave,work=ramp(local,.76,1.215)*(1-ramp(local,3.756,4.156));
      const clock=local*1.03+i*.834;
      const swap=exchange?.(local,k,lift);
      const loose=swap&&local>1.31&&local<3.48;
      const wheelCarry=loose&&(job!=='brakes'||local<1.99||local>2.91);
      const shared=carrying&&lifts;
      const carry=wheelCarry||shared;
      const actor=tech.root;
      actor.visible=k>.001;
      const sweep=lance?.15*sin(clock*3.5):wash?.323*sin(clock*6.4):spray?.524*sin(clock*3.72):0;
      target.copy(at);
      if(shared)target.add(shift);
      if(light){
        const beam=headlights.find(l=>l.s===s);
        if(beam){beam.o.getWorldPosition(target);root.worldToLocal(target)}
      }
      if(spring){
        const seat=ramp(local,1.42,3.22);
        const coil=tech.coil;
        coil.visible=local>.78&&local<3.55;
        coil.position.set(at.x+s*(.51-.61*seat),rf+.015+lift*.65,at.z);
        coil.scale.y=1-.34*seat+.09*sin(local*14);
        target.copy(coil.position);target.y+=.16;
      }else if(gearbox){
        tech.piston.position.y=.21+lift;target.z+=.21*sin(clock*4);target.y+=lift+.045*sin(clock*17);
      }else if(lance)lance.aim(target,local);
      else if(wash||spray){
        target.z+=sweep;target.y+=wash?.193*cos(clock*6.4):.174*cos(clock*2.56);
      }else if(tire){
        target.y+=lift;
        const radius=job==='rims'?.11:.069;
        target.z+=radius*sin(17*local);target.y+=radius*cos(17*local);
      }else if(job==='lettering'){
        target.z+=rf*.78*cos(clock*3.52);target.y+=rf*.78*sin(clock*3.52);
      }else if(job==='engine'){
        if(!rearMotor)target.z-=.24;
        target.y+=.05*sin(clock*9);target.x+=s*.086*sin(clock*6);
      }else if(job==='neon'||job==='bodykit')target.z+=.45*sin(3.71*clock);
      if(wheelCarry){
        const load=local<2.25?swap.old:swap.fresh;
        target.copy(load.position);target.x+=s*((front?opt.width:opt.rearWidth??opt.width)*.5+.01);target.y+=at.y*.415;
      }
      // Staggered footwork clears the rolling tyre and alternates a deep
      // squat, approach and reach. Tools have a fixed length from the grip.
      const reachOut=carry?.535:tire?.752:lance?1.065:wash?.57:spray?1.013:job==='lettering'?.54:job==='engine'?.457:.692;
      actor.position.copy(at).addScaledVector(approach,reachOut+(1-k)*2.715);
      if(shared){
        actor.position.copy(target).addScaledVector(approach,.392+.268*install);
        actor.position.x+=s*.078;
      }
      if(swap){
        const cross=.524*ramp(local,1.29,1.91)*(1-ramp(local,2.91,wheelSeat));
        actor.position.x+=s*cross*(opt.tricycle&&front?1.59:1);
        actor.position.z+=(front?1:-1)*(.39*swap.away-.74*ramp(local,2.04,2.63)+.35*swap.enter);
      }
      actor.position.y=0;
      if(!rear&&!nose)actor.position.z+=sweep*.81-s*.128*k;
      if(job==='plate')actor.position.x+=s*.186;
      actor.rotation.y=Math.atan2(-approach.x,-approach.z)+(leave>.009?PI*ramp(leave,0,.455):0);
      const act=wash?'wash':spray?'paint':light||job==='wing'||job==='engine'?'lights':'tool';
      const grip=shared?ramp(t,.02,.17):work;
      tech.pose(work>.057?act:'run',clock,work*(carry?.756:job==='lettering'?1.13:1));
      gun.visible=work>.045&&!carry&&!(spring&&local<3.15);
      if(job==='neon')m.bulb.color.copy(flash?accent:shine);
      if(!grip)continue;
      const strength=ramp(grip,.07,.82);
      reach.copy(target).addScaledVector(approach,carry?.021:wash?.173:spray?.597:job==='lettering'?.166:.29);
      reach.y-=carry||wash?0:.04;
      if(lance)reach.set(actor.position.x-s*.39,.99+.12*sin(4*local),actor.position.z+s*.135);
      tech.reach(root.localToWorld(point.copy(reach)),strength);
      if(carry||spring||wash||job==='wing'||job==='exhaust'){
        reach.z+=nose||rear?0:-s*(wash?.161:.27);
        if(lance)reach.x-=s*.065;
        reach.y+=carry?-.072:.041;reach.x+=rear?-.18*s:0;
        tech.reach(root.localToWorld(point.copy(reach)),strength,'R');
      }
      if(!gun.visible)continue;
      tech.joints.Grip_L.getWorldPosition(hand);root.worldToLocal(hand);
      gun.position.copy(hand);
      gun.lookAt(root.localToWorld(point.copy(target)));
      if(wash&&!lance)gun.rotateZ(.4*sin(clock*7.8));
      else if(job==='engine')gun.rotateY(.484*sin(clock*10));
      else if(job==='turbo')gun.rotateZ(.629*sin(clock*8.4));
      else if(gearbox)gun.rotateZ(.81*sin(clock*12));
      else if(job==='rims'||job==='brakes')gun.rotateZ(clock*9);
      const electrical=(upgrade&&work>.5&&(!tire||local<1.31||local>3.5))||light||job==='neon'||job==='exhaust';
      const sparks=electrical&&flash;
      const total=wash?36:spray?34:sparks?16:0;
      if(!total)continue;
      const nozzle=lance?lance.spray(target,strength):aim.lerpVectors(hand,target,.33);
      for(let j=0;j<total;j++){
        const u=((local+5)*(spray?2.58:wash?.93:3.7)+j*.381966)%1;
        const a=j*2.4+i,h=(j%5)*.16+.35;
        if(lance){
          const radius=(.017+.042*h)*strength;
          if(j%3){
            tmp.position.lerpVectors(nozzle,target,u);
            tmp.position.y+=.21*u*sin(a)*h;
            tmp.position.z+=.22*u*cos(a)*h;
            tmp.scale.setScalar(radius*(.46+.68*u));
          }else{
            tmp.position.copy(target);
            tmp.position.x+=s*.39*u*h;
            tmp.position.z+=.47*u*cos(a);
            tmp.position.y+=u*(.86+.45*h-1.25*u);
            tmp.scale.setScalar(radius*1.64*(1-u));
          }
        }else if(wash){
          const foam=j%3!==0;
          const rad=(foam?.169:.117)*h*sin(PI*u)*strength;
          tmp.position.copy(target).addScaledVector(approach,.047+u*.17);
          tmp.position.x+=cos(a)*u*.32;
          tmp.position.y+=foam?.155*sin(a)-.36*u:.92*u;
          tmp.position.z+=.27*sin(a)*h+cos(a*.67)*u*.255;
          tmp.scale.setScalar(rad);
        }else if(spray){
          tmp.position.lerpVectors(nozzle,target,u);
          tmp.position.y+=.29*u*sin(a)*h;tmp.position.z+=.296*u*cos(a)*h;
          tmp.scale.setScalar((.028+.149*u)*strength*sin(PI*u));
        }else{
          const spread=.789*u*h;
          tmp.position.copy(target).addScaledVector(approach,.026+.196*u*h);
          tmp.position.x+=cos(a)*spread;tmp.position.y+=sin(a)*spread+.135*u-.272*u*u;
          tmp.position.z+=sin(a*.67)*spread*.652;
          tmp.scale.set(.021,.127,.021).multiplyScalar((1-u)*strength);
        }
        tmp.rotation.set(sparks?cos(a):0,0,sparks?a-1.571:0);
        tmp.updateMatrix();droplets.setMatrixAt(count,tmp.matrix);
        droplets.setColorAt(count++,spray?newInk:j%3===1?shine:sparks?amber:blue);
      }
    }
    droplets.count=count;droplets.instanceMatrix.needsUpdate=true;
    if(droplets.instanceColor)droplets.instanceColor.needsUpdate=true;
    if(light)m.bulb.color.setHex(flash?0xc8fcff:0x282f4b);
    return t<serviceDuration;
  }
  const newInk=new T.Color(0xffffff).multiplyScalar(1.7),blue=new T.Color(0xc2eeff),amber=new T.Color(0xffc832);
  root.userData.crew=seats.length;
  return {root,step,job,fitAt,powerPulse,get displayedCar(){return shown;},dispose(){
    sheen?.dispose();
    if(body)body.position.y=y0;
    if(light&&lamp)lamp.emissiveIntensity=lampStart;
    if(spray&&paint)paint.color.copy(base);
    for(const f of restore)f();
    for(const obj of borrowed)obj.removeFromParent();
    for(const {tech} of seats)tech.dispose();
    cleanup(root);for(const mat of Object.values(m))mat.dispose();
  }};
}

// Each position is driven by a real result. The studio may pass two sample
// palettes while the compact race banner can present just the winner.
export function podium(profiles){
  const root=new T.Group();root.name='PRL_Podium';
  const charcoal=new T.MeshStandardMaterial({color:0x20213b,roughness:.52});
  const drivers=profiles.slice(0,3).map((colors,i)=>{
    const driver=createCharacter({...colors,trophy:i===0});
    const x=[0,-1.43,1.43][i],y=[.526,.342,.21][i],z=i?-.206:0;
    const ring=new T.MeshStandardMaterial({color:[0xffac16,0xd3dce5,0xe06b29][i],metalness:.3});
    const r=i?.694:.753;
    for(const [h,d,m,w] of [[y*.5,y,charcoal,r],[y-.051,.065,ring,r+.006],[y*.41,.061,ring,r+.008]]){
      prop(root,new T.CylinderGeometry(w,w,d,48),m,x,h,z);
    }
    const digit=i===0?['010','110','010','010','111']:i===1?['111','001','111','100','111']:['111','001','111','001','111'];
    const unit=i===2?.029:i===1?.043:.064;
    const plate=new T.Group();root.add(plate);plate.position.set(x,y*.527,z+r);
    prop(plate,new T.BoxGeometry(unit*4.6,unit*6,.04),charcoal,0,0,.004);
    digit.forEach((row,k)=>[...row].forEach((bit,j)=>{
      if(bit==='1')prop(plate,new T.BoxGeometry(unit*1.006,unit*1.006,.02),ring,(j-1)*unit,(2-k)*unit,.03);
    }));
    root.add(driver.root);driver.root.position.set(x,y,z);driver.root.rotation.y=i===0?-.19:i===1?.34:-.4;
    return driver;
  });
  return {root,step(t){
    drivers.forEach((d,i)=>d.pose(['win','wave','idle'][i],t+.351*i));
  },dispose(){drivers.forEach(d=>d.dispose());cleanup(root)}};
}
