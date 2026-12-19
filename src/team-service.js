import * as T from 'three';
import {createCharacter} from './team-character.js';

const {sin,cos,PI}=Math, {smoothstep,lerp}=T.MathUtils;
export const jobs={paint:'Repintado',wash:'Lavado',tool:'Cambio de ruedas',lights:'Instalar luces',engine:'Ajuste del motor'};
export const serviceDuration=4.65;
export function serviceFor(previous,next){
  if(previous.skin!==next.skin)return 'paint';
  if(['tires','rims','brakes','lettering','label'].some(k=>previous[k]!==next[k]))return 'tool';
  if(['neon','bodykit'].some(k=>previous[k]!==next[k]))return 'lights';
  if(['engine','turbo','exhaust','flame'].some(k=>previous[k]!==next[k]))return 'engine';
  return 'wash';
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

export function pitService(profile,opt,job='tool'){
  const root=new T.Group();root.name='PRL_Service';
  const yellow=new T.MeshStandardMaterial({color:0xffb91a}),silver=new T.MeshStandardMaterial({color:0xb8c6cf,metalness:.36});
  const rubber=new T.MeshStandardMaterial({color:0x161728});
  const bulb=new T.MeshBasicMaterial({color:0xffffc6});
  const tire=job==='tool',wash=job==='wash',spray=job==='paint',light=job==='lights';
  const color=spray?profile.paint:wash?'#cffaff':light?'#fffdb8':'#ffd132';
  const particles=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({
    color,transparent:true,depthWrite:false,opacity:spray?.33:.76
  }),48);
  particles.frustumCulled=false;
  root.add(particles);
  const half=opt.axle+opt.width*.5,rf=opt.radius;
  const seats=[];
  for(let i=0;i<4;i++){
    const s=i%2?1:-1,front=i<2,axis=front?opt.front:opt.rear;
    const tech=createCharacter({...profile,mechanic:true,simple:true});
    const gun=new T.Group();gun.name='Tool';root.add(gun,tech.root);
    // Always hold the tool at the actual animated wrist. Its tip is aimed
    // into the panel, independent of the hand's roll during the reach.
    const box=(m,x,y,z,w,h,d)=>prop(gun,new T.BoxGeometry(w,h,d),m,x,y,z);
    if(wash){
      box(yellow,0,0,.058,.212,.113,.138);
      box(bulb,0,0,.127,.214,.092,.036);
    }else{
      box(rubber,0,-.035,.025,.051,.151,.062);
      box(yellow,0,.031,.078,.094,.104,.179);
      if(spray)box(silver,0,.141,.086,.092,.126,.09);
      if(light){
        box(rubber,0,.046,.151,.167,.122,.072);
        box(bulb,0,.046,.191,.147,.101,.019);
      }else box(silver,0,.031,.208,.041,.048,.134);
    }
    let wheel;
    if(tire){
      wheel=new T.Group();wheel.name='Recambio';root.add(wheel);
      prop(wheel,new T.CylinderGeometry(rf,rf,opt.width,26).rotateZ(PI/2),rubber,0,0,0);
      prop(wheel,new T.CylinderGeometry(.657*rf,.657*rf,opt.width+.013,24).rotateZ(PI/2),silver,0,0,0);
      prop(wheel,new T.CylinderGeometry(.51*rf,.51*rf,opt.width+.021,20).rotateZ(PI/2),rubber,0,0,0);
      for(let k=0;k<3;k++)prop(wheel,new T.BoxGeometry(.036,rf*1.06,rf*.105),silver,s*opt.width*.5,0,0).rotation.x=k*PI/3;
      prop(wheel,new T.TorusGeometry(.82*rf,.008,5,30).rotateY(PI/2),yellow,s*(opt.width*.5+.009),0,0);
    }
    const frontService=light||job==='engine'&&front;
    const at=frontService?new T.Vector3(s*.644,light?.592:.706,axis+(front?.79:-.79)):
      new T.Vector3(s*half,tire?rf:wash?.822:.74,axis*(tire?1:.63));
    const approach=frontService?new T.Vector3(s*.48,0,front?.877:-.877):new T.Vector3(s,0,0);
    seats.push({tech,gun,at,approach,wheel,s,front});
  }
  const hand=new T.Vector3(),dest=new T.Vector3(),point=new T.Vector3(),tmp=new T.Object3D();
  function step(t){
    let count=0;
    for(let i=0;i<seats.length;i++){
      const {tech,gun,at,approach,wheel,s,front}=seats[i];
      const local=t-i*.079;
      const enter=smoothstep(local,.025,.972),leave=smoothstep(local,3.337,4.33);
      const k=enter-leave,work=smoothstep(local,.87,1.265)*(1-smoothstep(local,3.095,3.548));
      const clock=local*1.03+i*.834;
      const target=dest.copy(at);
      if(wash||spray){
        target.z+=.446*sin(clock*3.68);
        target.y+=.161*cos(clock*5.12);
      }
      const actor=tech.root;
      actor.visible=k>.003;gun.visible=work>.12;
      actor.position.copy(at).addScaledVector(approach,(tire?.572:.661)+(1-k)*2.16);
      actor.position.y=0;
      actor.position.z+=(front?1:-1)*(.195*(1-k)+.08*sin(clock*3)*work);
      actor.rotation.y=Math.atan2(-approach.x,-approach.z)+(leave>.025?PI*smoothstep(leave,0,.39):0);
      tech.pose(work>.065?(job==='engine'?'tool':job):'run',clock,work);
      if(wheel){
        wheel.visible=actor.visible;
        const push=smoothstep(local,.93,1.94)*(1-smoothstep(local,2.46,3.33));
        wheel.position.set(at.x+s*lerp(.646,.146,push)+s*2.16*(1-k),rf,at.z+(front?1:-1)*(.665-.61*push));
        wheel.rotation.x=clock*1.2+push*5;
      }
      if(!gun.visible)continue;
      tech.joints.Grip_L.getWorldPosition(hand);root.worldToLocal(hand);
      gun.position.copy(hand);
      gun.lookAt(root.localToWorld(point.copy(target)));
      const f=smoothstep(work,.13,.9);
      for(let j=0;j<(spray||wash?12:6);j++){
        const u=((local+5)*(spray?2.58:wash?1.19:3.3)+j*.319)%1;
        const a=j*2.4+i;
        const expand=wash?.23:spray?.126:.1;
        point.lerpVectors(hand,target,.21+u*.78);
        tmp.position.set(point.x+cos(a)*expand*u,point.y+sin(a)*expand*u+(wash?.34:0)*u,point.z+sin(a*.61)*expand*u);
        const rad=(spray?.086:wash?.044:.022)*sin(PI*u)*f;
        tmp.scale.set(rad,rad,rad);
        if(!wash&&!spray)tmp.scale.y*=2.9;
        tmp.updateMatrix();particles.setMatrixAt(count++,tmp.matrix);
      }
    }
    particles.count=count;particles.instanceMatrix.needsUpdate=true;
    if(light)bulb.color.setHex(sin(t*15)>.3?0x82f5ff:0xfffcaa);
    return t<serviceDuration;
  }
  return {root,step,dispose(){
    for(const {tech} of seats)tech.dispose();
    cleanup(root);for(const mat of [silver,rubber,bulb,yellow])mat.dispose();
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
