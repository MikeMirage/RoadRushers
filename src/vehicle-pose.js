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
  for(const pivot of model.frontWheels||[]){
    // The inside tire turns farther than the outside tire (Ackermann steering).
    if(pivot.userData.side!==0&&base&&track&&Math.abs(steering)>.001){
      const radius=base/Math.tan(Math.abs(steering));
      const inner=Math.sign(steering)===pivot.userData.side;
      pivot.rotation.y=Math.sign(steering)*Math.atan(base/Math.max(.15,radius+(inner?-1:1)*track/2));
    }else pivot.rotation.y=steering;
  }
}
