import {Vector3,Quaternion,Euler} from 'three';
import {rockFloor} from './rally-stone.js';
import {SEA} from './rally-water.js';

const g=9.81;
const axis=new Vector3(),rotation=new Quaternion(),inverse=new Quaternion(),r=new Vector3();
const normal=new Vector3(),tangent=new Vector3(),torque=new Vector3(),velocity=new Vector3();
const up=new Vector3(),forward=new Vector3();
const V=(x,y,z)=>new Vector3(x,y,z);

// Convert a released axle into rotation about the last loaded contact.
// The available energy is bounded by the actual loss of support. Once
// clear of the lip there is no further drive torque or aerial correction.
export function freeChassis(car,s,base,track,pitch,bank,rate){
  const {width:w,height:h,cg}=s;
  const length=car.vehicle.bodyLength??2*(car.vehicle.design?.halfLength??1.84);
  const half=Math.max(base*.55,length*.5);
  const inertia=V((4*half*half+h*h)/12,(4*half*half+4*w*w)/12,s.inertia);
  const travel=car.vehicle.handling?.suspensionTravel??.11;
  const pivot=(span,delta,I)=>{
    const drop=Math.abs(Math.sin(delta))*span-travel;
    if(drop<=0||!car.grounded)return 0;
    return Math.sign(delta)*Math.sqrt(g*drop/(I+span*span*.25));
  };
  const pitch0=car.pitch+car.bodyPitch,bank0=car.roll+car.bodyRoll;
  const q=new Quaternion().setFromEuler(new Euler(-pitch0,car.heading,bank0,'YXZ'));
  const pitchRate=rate+car.pitchVelocity+pivot(base,pitch-pitch0,inertia.x);
  const rollRate=car.rollVelocity+(car.rally.bankRate||0)+pivot(track,bank-bank0,inertia.z);
  const angular=V(-pitchRate,0,rollRate).applyQuaternion(q);
  angular.y+=car.angularSpeed;
  const points=[];
  for(const a of [-1,1])for(const b of [-1,1]){
    const point=(x,y,z,tyre=false)=>points.push({local:V(a*x,y-cg,b*z),tyre});
    point(track*.5,0,base*.5,true);
    point(w,cg*.51,base*.51);             // rocker panel
    point(w*.83,cg*.56,half);            // corner of bumper
    point(w*.85,h*.58,half*.9);          // bonnet or tailgate
    point(w*.72,h,half*.48);             // roof rail
  }
  const center=V(0,cg,0).applyQuaternion(q);
  car.x+=center.x;car.z+=center.z;
  s.y=car.y+center.y;
  Object.assign(s,{q,prevQ:q.clone(),angular,points,half,tilt:pitch0,pitchRate,
    omega:rollRate,travel:0,up:1,spinRate:angular.length(),inverseI:V(1,1,1).divide(inertia)});
}

// The inverse inertia tensor is diagonal in the chassis frame. Work in
// metres and impulses per unit mass, including the off-centre moment.
function response(s,dir){
  torque.crossVectors(r,dir).applyQuaternion(inverse).multiply(s.inverseI).applyQuaternion(s.q);
  return 1+axis.crossVectors(torque,r).dot(dir);
}

export function impactChassis(car,s,local,closing){
  if(closing<3.2||s.dentDelay>0&&closing<(s.lastImpact||0)*1.3)return;
  const strength=Math.min(1,closing/11);
  const world=axis.copy(local).applyQuaternion(s.q);
  s.hit={strength};
  car.contactKick?.(world.x/s.half,world.z/s.half,strength);
  car.rally.strike={x:car.x+world.x,z:car.z+world.z,strength,
    panel:{x:local.x/s.width,y:(local.y+s.cg)/s.height,z:local.z/s.half},
    crush:Math.min(1,Math.max(0,(closing-8)/17))};
  s.lastImpact=closing;s.dentDelay=.15;
}

export function tumbleStep(car,s,dt,at){
  if(s.dentDelay>0)s.dentDelay-=dt;
  const w=s.angular,q=s.q;
  const step=w.length()*dt;
  if(step>1e-10){
    rotation.setFromAxisAngle(axis.copy(w).normalize(),step);
    q.premultiply(rotation).normalize();
    s.travel+=step;
  }
  s.angle+=s.omega*dt;s.tilt+=s.pitchRate*dt;
  inverse.copy(q).invert();
  s.vy-=g*dt;
  s.y+=s.vy*dt;car.x+=car.vx*dt;car.z+=car.vz*dt;
  const floor=(x,z)=>rockFloor(car.circuit.route,x,z,s.y+.15,Math.max(SEA,at(x,z).height));
  const v=velocity.set(car.vx,s.vy,car.vz);
  let gap=Infinity,high=-Infinity,hit=0,point,load=0;
  // Several simultaneous contacts share one impulse. Never reapply
  // restitution during the stabilisation passes.
  for(let pass=0;pass<3;pass++){
    for(let i=0;i<s.points.length;i++){
      const p=s.points[pass===1?s.points.length-i-1:i];
      if(!pass){
        p.r??=new Vector3();
        p.r.copy(p.local).applyQuaternion(q);
        const x=car.x+p.r.x,z=car.z+p.r.z;
        const dy=s.y+p.r.y-floor(x,z);
        gap=Math.min(gap,dy);
        if(p.tyre)high=Math.max(high,dy);
        p.active=dy<.003;
        if(!p.active)continue;
        p.n??=new Vector3();
        p.n.set(floor(x-.15,z)-floor(x+.15,z),.3,floor(x,z-.15)-floor(x,z+.15)).normalize();
      }
      if(!p.active)continue;
      normal.copy(p.n);r.copy(p.r);
      const vn=tangent.crossVectors(w,r).add(v).dot(normal);
      if(vn>=0)continue;
      if(-vn>hit){point=p.local;hit=-vn;}
      const bounce=!pass&&vn< -2?(p.tyre?.21:.16):0;
      const j=-(1+bounce)*vn/response(s,normal);
      load+=j;
      v.addScaledVector(normal,j);w.addScaledVector(torque,j);
      tangent.crossVectors(w,r).add(v);
      tangent.addScaledVector(normal,-tangent.dot(normal));
      const speed=tangent.length();
      if(speed<1e-6)continue;
      tangent.divideScalar(speed);
      const friction=-Math.min(speed/response(s,tangent),j*(p.tyre?.46:.67));
      v.addScaledVector(tangent,friction);w.addScaledVector(torque,friction);
    }
  }
  if(gap<0)s.y-=gap;
  s.gap=Math.max(0,gap);
  car.vx=v.x;s.vy=v.y;car.vz=v.z;
  if(hit>3.2)impactChassis(car,s,point,hit);
  up.set(0,1,0).applyQuaternion(q);
  s.up=up.y;
  if(load){
    // Deformation of the contact patch dissipates spin on the ground only.
    w.multiplyScalar(Math.exp(-.065*load));
    const local=axis.copy(w).applyQuaternion(inverse);
    s.omega=local.z;s.pitchRate=-local.x;s.yaw=w.y;
  }
  s.spinRate=w.length();
  s.downTime=s.up<.6?s.downTime+dt:0;
  if(high<.04&&load&&s.up>.85&&s.spinRate<.5&&Math.abs(s.vy)<.55){
    forward.set(0,0,1).applyQuaternion(q);
    car.heading=Math.atan2(forward.x,forward.z);
    car.pitch=Math.asin(forward.y);
    s.angle=Math.atan2(axis.set(1,0,0).applyQuaternion(q).y,up.y);
    return true;
  }
  return false;
}
