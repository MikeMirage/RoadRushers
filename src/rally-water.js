import * as T from 'three';
import {smoothStep} from './rally-stage.js';

export const SEA=-1.02;
const lakes=new WeakMap();
export function registerWater(circuit,at){
  if(!at)return ()=>{};
  const map={at};
  lakes.set(circuit,map);
  return ()=>{if(lakes.get(circuit)===map)lakes.delete(circuit);};
}

export const terrainSampler=circuit=>lakes.get(circuit)?.at;

// The rendered terrain and the water sheet share the same triangles. A
// shallow flood, an invalid sample beyond the grid, and mud decals are safe.
const deep=p=>p.d>.05&&SEA-p.height>.16;
export function checkLake(car){
  const at=lakes.get(car.circuit.route)?.at;
  if(!at||car.road.wood||!deep(at(car.x,car.z)))return;
  const channel=at.overChannel?.(car.x,car.z),spin=car.rally.roll;
  if(spin){
    // A roof or sill can meet the water before the axle. Wait for actual
    // contact and keep the wreck's orientation as it sinks.
    if(spin.gap>.02||car.road.y>SEA+.02)return;
    spin.previousAngle=spin.angle;spin.previousGap=spin.gap;
    spin.prevQ?.copy(spin.q);
  }else if(!channel&&(!car.grounded||car.y>SEA+.09))return;
  const falling=!spin&&car.y>SEA+.02&&!!channel;
  if(falling)car.grounded=false;
  car.rally.crashTime=car.rally.stillTime=0;
  // The splash animation is independent of the time already spent off road.
  car.rally.sink={age:0,falling,entryX:car.x,entryZ:car.z,speed:car.speed,duration:2.2};
}

// Viscous drag on fixed physics ticks. A current hit cannot take the car
// through a narrow inlet, collect a gate or restart the off-course clock.
export function sinkTick(car,dt){
  const {sink}=car.rally;
  for(const k in car.previousPose)car.previousPose[k]=car[k];
  if(sink.falling){
    const x=car.x+car.vx*dt,z=car.z+car.vz*dt;
    const surface=lakes.get(car.circuit.route)?.at;
    car.x=x;car.z=z;
    if(!surface||!deep(surface(x,z))){
      car.rally.sink=null;
      return;
    }
    car.y+=car.vy*dt-4.905*dt*dt;car.vy-=9.81*dt;
    car.pitch+=(Math.atan2(car.vy,Math.max(6,car.speed))-car.pitch)*(1-Math.exp(-3.5*dt));
    if(car.y>SEA)return;
    car.y=SEA;car.vy=0;sink.falling=false;
    car.contactKick?.(Math.sin(car.heading),Math.cos(car.heading),.61);
    return; // This tick was already integrated in free fall. Splash age starts at zero.
  }
  sink.age+=dt;
  const decay=Math.exp(-dt*(3.95+.098*sink.speed));
  car.vx*=decay;car.vz*=decay;
  const x=car.x+car.vx*dt,z=car.z+car.vz*dt;
  const at=lakes.get(car.circuit.route)?.at;
  if(at&&deep(at(x,z))){car.x=x;car.z=z;}
  else car.vx=car.vz=0;
  car.speed=Math.hypot(car.vx,car.vz);
  car.slip=car.steer=car.brake=car.bodyRoll=car.bodyPitch=car.heave=0;
  car.braking=false;
  car.transmission.step(dt,car.speed,0);
}
export function waterPose(sink){
  const t=Math.min(1,sink.age/sink.duration);
  // Bow wave, a short buoyant rebound and the final dip of the roof.
  const plunge=smoothStep(0,.29,t),flood=smoothStep(.29,1,t);
  return {depth:.52*plunge-.105*Math.sin(t*15)*Math.sin(Math.PI*t)+1.8*flood,
    pitch:.31*smoothStep(0,.21,t)-.21*flood,roll:Math.sin(10*t)*.115*Math.sin(Math.PI*t)};
}

// A pool of ballistic drops, broken foam crests, and three expanding
// waterline rings. Evaluate from the simulation age, including at rest.
export function createSplash(scene){
  const foam=new T.InstancedMesh(new T.SphereGeometry(1,7,5),
    new T.MeshBasicMaterial({toneMapped:false,transparent:true,opacity:.92,depthWrite:false}),224);
  foam.name='Agua · espuma y gotas';foam.frustumCulled=false;foam.renderOrder=3;
  const tmp=new T.Object3D(),color=new T.Color();
  const rings=new T.Mesh(new T.PlaneGeometry(14,14).rotateX(-Math.PI/2),
    new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{age:{value:0},fade:{value:1}},
      vertexShader:`varying vec2 vP;
        void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 vP;uniform float age,fade;
        void main(){
          float d=length(vP);
          float r=d+.04*sin(vP.y*7.+vP.x*4.)+.032*cos(vP.x*11.-vP.y*8.);
          float a=0.;
          for(int i=0;i<4;i++){
            float t=age-float(i)*.36;
            float gap=r-.49-2.72*t+.54*t*t;
            float wave=1.-smoothstep(.014,.12+.043*t,abs(gap));
            a+=step(0.,t)*wave*(1.-smoothstep(.02,2.,t));
          }
          gl_FragColor=vec4(.44,.93,1.,fade*a*.68);
          #include <colorspace_fragment>
        }`}));
  rings.name='Agua · ondas';rings.renderOrder=2;
  scene.add(rings,foam);
  function update(drive){
    const sink=drive.sink?.falling?null:drive.sink;
    rings.visible=foam.visible=!!sink;
    if(!sink)return;
    const age=sink.age,t=Math.min(1,age/sink.duration),fade=1-smoothStep(.8,1.24,age/sink.duration);
    const h=drive.heading,s=Math.sin(h),c=Math.cos(h);
    const strength=.62+.42*Math.min(1,sink.speed/21);
    const x=drive.x,z=drive.z;
    rings.position.set(x,SEA+.024,z);
    rings.material.uniforms.age.value=age;rings.material.uniforms.fade.value=fade;
    let n=0;
    for(let i=0;i<224;i++){
      const a=2.399963*i,l=i%13/13,initial=i<88;
      const start=initial?l*.14:(i-88)/136*sink.duration*.94;
      const time=age-start;
      if(time<0)continue;
      const bubble=start>sink.duration*.6,crest=i%3===0;
      const life=(initial?.6:bubble?.31:.43)+l*.37;
      const f=time/life;
      if(f>=1)continue;
      const power=(initial?strength:bubble?.22:.56)*(.53+.47*l);
      const y=crest?.035:4*f*(1-f)*power*life*1.87;
      const radius=(crest?.184:.095)*(1-f*f)*(.55+.45*l)*fade;
      const side=Math.cos(a)*(.85*(1-.6*t)+power*f*2.33);
      const forward=Math.sin(a)*(1.56*(1-.67*t)+power*f*1.83)-t*.61;
      tmp.position.set(x+c*side+s*forward,SEA+.045+y,z-s*side+c*forward);
      tmp.rotation.set(0,h-a,crest?0:1.6*(f-.5),'YXZ');
      tmp.scale.set(radius*(crest?2.3:1),radius*(crest?.52:1+1.64*Math.abs(2*f-1)),radius);
      tmp.updateMatrix();
      foam.setColorAt(n,color.set(i%4===0?0x8be8fc:i%4===1?0x47c9e8:0xf2ffff));
      foam.setMatrixAt(n++,tmp.matrix);
    }
    foam.count=n;foam.instanceMatrix.needsUpdate=true;
    if(n)foam.instanceColor.needsUpdate=true;
  }
  function dispose(){
    for(const node of [foam,rings]){
      node.removeFromParent();node.material.dispose();node.geometry.dispose();
    }
    foam.dispose();
  }
  return {update,dispose};
}
