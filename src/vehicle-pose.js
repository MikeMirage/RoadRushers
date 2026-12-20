// Pipo's soles drive the first few metres. A fixed ground stroke is followed
// by a smooth recovery, then both feet tuck in as the electric drive takes over.
// Bind per clone so a rival or a time-trial ghost never borrows the player's pose.
export function bindRideOn(body){
  const head=body.getObjectByName('Casco y cabeza');
  const legs=[-1,1].map(side=>{
    const hip=body.getObjectByName('Muslo '+side),knee=hip.getObjectByName('Rodilla '+side);
    return {hip,knee,shoe:knee.getObjectByName('Bota '+side)};
  });
  return {head,legs,frames:[head,...legs.flatMap(({hip,knee,shoe})=>[hip,knee,shoe])],distance:0,speed:0,yaw:0,lift:0};
}

const easeStep=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const bendAngle=x=>Math.acos(Math.min(1,Math.max(-1,x)));
export function poseRideOn(rig,distance,speed,yaw,lift=0){
  rig.distance=distance;rig.speed=speed;rig.yaw=yaw;rig.lift=lift;
  const phase=distance/1.04,rate=Math.abs(speed);
  const start=easeStep(rate/.44),coast=easeStep((rate-2.75)/1.65),push=start*(1-coast);
  const body=rig.head.parent;
  rig.head.rotation.y=Math.max(-.34,Math.min(.34,yaw*.9));
  rig.head.rotation.z=-body.rotation.z*.55+push*.028*Math.sin(phase*2*Math.PI);
  rig.head.rotation.x=coast*.052+push*.037*Math.sin(phase*4*Math.PI);
  for(let i=0;i<2;i++){
    const {hip,knee,shoe}=rig.legs[i],u=phase+i*.5-Math.floor(phase+i*.5);
    const t=Math.max(0,(u-.42)/.58),recovery=Math.sin(Math.PI*t)**2;
    const z=.04+.084*coast+push*(.145-1.04*(u-easeStep(t)));
    const y=.12+.164*coast+push*.157*recovery;
    const dz=z-hip.position.z,dh=hip.position.y-y+lift+body.rotation.z*hip.position.x-body.rotation.x*z;
    // Exact two-link IK keeps a planted sole level instead of rotating it
    // about the hip. Clamp the reach for jumps and raised suspensions.
    const a=-knee.position.y,b=-shoe.position.y,r=Math.max(.001,Math.hypot(dh,dz));
    const axis=Math.atan2(dz,dh),thigh=axis+bendAngle((a*a+r*r-b*b)/(2*a*r));
    const calf=axis-bendAngle((b*b+r*r-a*a)/(2*b*r));
    hip.rotation.x=-thigh;
    knee.rotation.x=thigh-calf;
    shoe.rotation.x=calf-body.rotation.x+push*.22*recovery-coast*.14;
    shoe.rotation.z=-body.rotation.z;
  }
}

/** Terrain attitude belongs to the root, suspension attitude to the sprung shell.
 * All render paths use this contract, including instanced rivals and replays.
 */
export function animateVehicle(model,pose,dt=0,running=true,distance=null){
  const root=model.group;
  root.rotation.x=-(pose.pitch||0);root.rotation.z=pose.roll||0;
  const body=model.bodyRig;
  if(body){body.rotation.x=-(pose.bodyPitch||0);body.rotation.z=pose.bodyRoll||0;body.position.y=(model.restBodyY||0)+(model.customization?.rideHeight||0)+(pose.heave||0)/(model.visualScale||1);}
  else root.rotation.z+=(pose.steer*pose.speed*.003)||0;
  const radius=model.wheelRadius??root.userData.wheelRadius??1/3.3;
  for(const wheel of model.wheels||[]){
    const pivot=wheel.parent;
    if(pivot?.userData.roadField){
      const {roadField,restY}=pivot.userData;
      // Stop at the available travel relative to the sprung corner. A
      // compressed wheel must not emerge through the arch on a sharp crest.
      let rise=pose[roadField]||0;
      if(rise){
        const p=pivot.position,travel=root.userData.travel;
        const corner=(pose.heave||0)+(pose.bodyPitch||0)*p.z+(pose.bodyRoll||0)*p.x;
        rise=Math.max(corner-travel,Math.min(corner+travel,rise));
      }
      pivot.position.y=restY+rise;
    }
    const rollingRadius=wheel.userData.radius>0?wheel.userData.radius*(model.visualScale||1):radius;
    if(distance!=null)wheel.rotation.x=distance/rollingRadius;
    else if(running)wheel.rotation.x+=(pose.reversing?-1:1)*pose.speed*dt/rollingRadius;
  }
  if(model.orb){
    model.orb.position.y=model.orb.userData.rollingRadius;
    const radius=model.orb.userData.rollingRadius*(model.visualScale||1);
    if(distance!=null)model.orb.rotation.x=distance/radius;
    else if(running)model.orb.rotation.x+=(pose.reversing?-1:1)*pose.speed*dt/radius;
  }
  const steering=pose.steeringAngle??-pose.steer*.35,base=root.userData.wheelbase,track=root.userData.track;
  if(model.rider&&(running||distance!=null)){
    const rig=model.rider,size=body.scale.y*(model.visualScale||1);
    const v=(pose.reversing?-1:1)*(pose.speed||0)/size;
    poseRideOn(rig,distance==null?rig.distance+v*dt:distance/size,v,steering,body.position.y/body.scale.y);
  }
  for(const pivot of model.frontWheels||[]){
    // The inside tire turns farther than the outside tire (Ackermann steering).
    if(pivot.userData.side!==0&&base&&track&&Math.abs(steering)>.001){
      const radius=base/Math.tan(Math.abs(steering));
      const inner=Math.sign(steering)===pivot.userData.side;
      pivot.rotation.y=Math.sign(steering)*Math.atan(base/Math.max(.15,radius+(inner?-1:1)*track/2));
    }else pivot.rotation.y=steering;
  }
}
