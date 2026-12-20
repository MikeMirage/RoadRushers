import { trip } from './rally-roll.js';

// Stable, metre-based scenery colliders. The tyre solver never reads the
// rendered meshes or the moving pebbles. One registration per stage layout.
export const LOOSE_RADIUS=.83;
const fields=new WeakMap();
const tile=v=>Math.floor(v/10);
const key=(x,z)=>x*65536+z;
export function registerBoulders(circuit,props){
  const cells=new Map();
  for(const {x,z,radius,kind} of props){
    if(kind!=='rock'||radius<LOOSE_RADIUS)continue;
    const r=radius+2.5;
    for(let i=tile(x-r);i<=tile(x+r);i++)for(let j=tile(z-r);j<=tile(z+r);j++){
      const k=key(i,j);
      if(!cells.has(k))cells.set(k,[]);
      cells.get(k).push({x,z,radius});
    }
  }
  fields.set(circuit,cells);
  return ()=>{if(fields.get(circuit)===cells)fields.delete(circuit);};
}

// Rounded front and rear. Only the incoming normal component rebounds.
// A glancing blow keeps its full tangent speed and does not reduce engine power.
export function resolveBoulders(car,dt){
  if(!car.grounded||car.road.edgeDistance<=0)return;
  const rocks=fields.get(car.circuit.route)?.get(key(tile(car.x),tile(car.z)));
  if(!rocks)return;
  const {vehicle:v,rally}=car;
  const width=v.bodyWidth??(v.design?v.design.width*2:1.7);
  const length=v.bodyLength??(v.design?v.design.halfLength*2:3.37);
  const radius=width*.5,half=Math.max(.1,length*.5-radius);
  const fx=Math.sin(car.heading),fz=Math.cos(car.heading);
  let changed=false,steered=false;
  for(const rock of rocks){
    const dx=rock.x-car.x,dz=rock.z-car.z;
    const t=Math.max(-half,Math.min(half,dx*fx+dz*fz));
    const rx=dx-fx*t,rz=dz-fz*t;
    const dist=Math.hypot(rx,rz),overlap=radius+rock.radius-dist;
    if(overlap<=0)continue;
    const nx=dist>.001?rx/dist:fx,nz=dist>.001?rz/dist:fz;
    const closing=nx*car.vx+nz*car.vz;
    // Never snap the car across the timed boundary at a narrow shoulder.
    const correction=Math.min(overlap,car.road.edgeDistance+.005);
    car.x-=nx*correction;car.z-=nz*correction;changed=true;
    if(closing<=0)continue;
    if(closing>3.25&&car.edgeCooldown<=0){
      const strength=Math.min(1,(closing*.7+car.speed*.3)/17);
      trip(car,closing,nx*fz-nz*fx,radius);
      rally.strike={x:rock.x,z:rock.z,strength};
      car.impact=Math.max(car.impact,strength);
      car.edgeHitId++;car.edgeImpact=strength;car.edgeCooldown=.28;
      car.edgeNormalX=nx;car.edgeNormalZ=nz;car.edgeClosingSpeed=closing;
      car.edgePan=(nx*fz-nz*fx)*.65;
      car.rollVelocity+=(nx*fz-nz*fx)*strength*.22;
      car.pitchVelocity+=(nx*fx+nz*fz)*strength*.24;
    }
    // The throttle is automatic. A nearly normal hit needs enough steering
    // lock to clear the nose even after the initial rebound has died away.
    // Defer to steering input. Keep the chosen side across adjacent rocks.
    const facing=nx*fx+nz*fz;
    if(!steered&&facing>.1&&!car.braking&&Math.abs(car.steer)<.36){
      const tangent=fx*nz-fz*nx;
      if(!rally.escapeSide||rally.escapeLeft<=0){
        rally.escapeSide=Math.abs(tangent)>.26?Math.sign(tangent):Math.sign(nz*car.road.tx-nx*car.road.tz)||1;
      }
      rally.escapeLeft=.29;steered=true;
      car.heading+=dt*rally.escapeSide*Math.min(2.2,facing*3.3)*(1-Math.abs(car.steer)/.36);
    }
    const impulse=closing*(closing>1.35?1.25:1);
    car.vx-=impulse*nx;car.vz-=impulse*nz;
    // Automatic throttle should not pin the bumper to a rock. Slip along
    // the nearest tangent, with no extra energy for a glancing blow.
    if(closing>2){
      const lateral=car.vx*nz-car.vz*nx;
      const sign=Math.abs(lateral)>.45?Math.sign(lateral):rally.escapeSide||1;
      const turn=sign*closing*.33;
      const limit=Math.max(1,Math.hypot(car.vx+turn*nz,car.vz-turn*nx)/car.speed);
      car.vx=(car.vx+turn*nz)/limit;car.vz=(car.vz-turn*nx)/limit;
      car.angularSpeed+=sign*Math.min(1.72,closing*.11);
    }
  }
  if(!changed)return;
  car.speed=Math.hypot(car.vx,car.vz);
  car.road=car.circuit.nearest(car.x,car.z,{progress:car.road.progress,y:car.y});
  car.y=car.road.y;
}
