import {SEA} from './rally-water.js';
import {smokeOnset,wheelZones} from './race-damage.js';

// Local anchors are in road metres. The exhaust kit exports the same
// ports it uses for flames, including the roadster's lateral pipes.
export function damageEmitter(model={}){
  const scale=model.bodyRig?.scale.x??1;
  const ports=(model.serviceCar?.power?.outlets??[]).map(o=>o.position.clone().multiplyScalar(scale));
  if(!ports.length&&model.sockets?.['exhaust-left'])ports.push(model.sockets['exhaust-left'].position);
  const tri=model.wheelSlots?.some(w=>w.front&&w.side===0);
  const zones=tri?['wheelFC','wheelRL','wheelRR']:wheelZones;
  const wheels=zones.map(name=>{
    const front=name.startsWith('wheelF'),side=name==='wheelFC'?0:name.endsWith('R')?1:-1;
    const wheel=model.wheelSlots?.find(w=>w.side===side&&w.front===front);
    const p=wheel?.steer.position;
    return {x:(p?.x??side*.68)+side*(wheel?.width??.22)*.5,y:.06,z:p?.z??(front?1:-1)};
  });
  return {ports,wheels,zones,step:new Float32Array(2+zones.length),point:{},next:0,radius:model.wheelRadius??.3};
}

export function emitDamage(fx,state,d,dt,budget=1){
  const wear=d.wear;
  if(!wear||d.rollover||d.sink||d.inWater||d.recovering)return;
  const sin=Math.sin(d.heading),cos=Math.cos(d.heading),rand=fx.nextDust;
  const speed=Math.min(1,d.speed/24),vx=d.vx??sin*d.speed,vz=d.vz??cos*d.speed;
  const point=state.point;
  for(let i=0;i<state.step.length;i++){
    const spark=i>=2,soot=i===1;
    const zone=state.zones[i-2];
    const level=wear[spark?zone:soot?'exhaust':'engine']||0;
    const onset=spark ? .34 : smokeOnset,full=spark ? .90 : 1;
    if(level<=onset)continue;
    if(spark&&(d.grounded===false||d.roadSupported===false||d.speed<3.5))continue;
    let fade=1;
    if(!spark){
      const hitTime=soot?wear.exhaustAt:wear.engineAt;
      const age=(d.damageTime??0)-(hitTime??0);
      const t=Math.max(0,(age-.18)/(soot?1.45:2.05));
      if(t>=1){state.step[i]=0;continue;}
      fade=1-t*t*(3-2*t);
    }
    const strength=Math.min(1,(level-onset)/(full-onset));
    const rate=(spark?21+32*speed:soot?22+27*speed+12*(d.throttle??1):17+30*speed)
      *(spark ? .4+.6*strength : (.18+.49*strength)*(.55+.45*fade))*budget;
    state.step[i]+=dt*rate;
    while(state.step[i]>=1){
      state.step[i]--;
      const elapsed=state.step[i]/rate;
      const port=soot&&state.ports.length?state.ports[state.next++%state.ports.length]:null;
      const anchor=spark?state.wheels[i-2]:port;
      const x=anchor?.x??(soot?.4:0);
      const z=anchor?.z??(soot?-1.72:state.wheels[wear.rear?state.wheels.length-2:0].z*.91);
      const y=anchor?.y??(soot?.2:state.radius*2.5);
      point.x=d.x+cos*x+sin*z-vx*elapsed;
      point.z=d.z-sin*x+cos*z-vz*elapsed;
      point.y=(d.y||0)+y+z*Math.tan(d.pitch||0)+x*Math.tan(d.roll||0)+
        (spark?d[zone==='wheelFC'?'wheelFL':zone]||0:d.heave||0);
      if(spark&&fx.terrain){
        const ground=fx.terrain(point.x,point.z);
        if(ground&&!ground.wood&&(ground.height<SEA||fx.terrain.puddle?.(point.x,point.z,ground.d)))continue;
      }
      const n=fx.emit(point,point,0,sin,cos,Math.sign(x)||1,1,null,spark,true);
      const p=fx.particles[n],k=n*3;
      p.birth=elapsed;
      if(spark){
        const back=3+rand()*6,side=Math.sign(x)*(.4+3*rand());
        p.vx=side*cos-sin*back;p.vz=-side*sin-cos*back;
        p.vy=1+rand()*2.8;p.gravity=17;
        p.life=p.duration=.12+.14*rand();p.size=.41+.34*rand();p.opacity=1;
        fx.dust[n*2]=-2-p.vy/back;fx.dust[n*2+1]=Math.atan2(p.vx,p.vz);
        fx.colors[k]=5;fx.colors[k+1]=.56+rand();fx.colors[k+2]=.055;
      }else{
        const speedOut=soot?2.6+rand()*2:0;
        p.vx=.21*vx-sin*speedOut+(rand()-.5)*.86;
        p.vz=.21*vz-cos*speedOut+(rand()-.5)*.86;
        p.vy=(soot?1.44:2.24)+rand()*.85;
        p.life=p.duration=(soot?.38:.55)+rand()*.19;
        p.size=(soot?1.35:1.56)*(.85+.31*rand());
        p.fume=true;
        p.opacity=(soot?.49:.40)*(.2+.8*strength)*fade;
        const tint=soot?.019:1.96;
        fx.colors[k]=tint;fx.colors[k+1]=tint;fx.colors[k+2]=tint*1.12;
      }
    }
  }
}
