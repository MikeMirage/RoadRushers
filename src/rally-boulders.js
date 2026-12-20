import { trip } from './rally-roll.js';

// Stable, metre-based scenery colliders. The tyre solver never reads the
// rendered meshes or the moving pebbles. One registration per stage layout.
export const LOOSE_RADIUS=.83;
import {fields,tile,key,stoneRoof} from './rally-stone.js';
// Build a 2D convex footprint from the actual lower courses of an outcrop.
// The source is a ring mesh. Clip the vertical edges at tyre and bonnet height
// so that neither buried skirts nor the top of an arch can block a car.
export function stoneFootprint(geometry,matrix,segments,ground,anchor){
  const cap=[]
  const {array}=geometry.attributes.position,m=matrix.elements
  const points=[], row=[], low=ground-.08,high=ground+1.18
  for(let i=0;i<array.length;i+=3){
    const x=array[i],y=array[i+1],z=array[i+2],slot=i/3%segments
    const a={x:m[0]*x+m[4]*y+m[8]*z+m[12],y:m[1]*x+m[5]*y+m[9]*z+m[13],z:m[2]*x+m[6]*y+m[10]*z+m[14]}
    if(anchor)cap.push(a)
    if(a.y>=low&&a.y<=high)points.push(a)
    const b=row[slot]
    if(b)for(const plane of [low,high]){
      if((b.y-plane)*(a.y-plane)>=0)continue
      const u=(plane-b.y)/(a.y-b.y)
      points.push({x:b.x+(a.x-b.x)*u,z:b.z+(a.z-b.z)*u})
    }
    row[slot]=a
  }
  if(anchor&&geometry.index)anchor.roof=stoneRoof(cap,geometry.index.array)
  if(points.length<3)return
  points.sort((a,b)=>a.x-b.x||a.z-b.z)
  function chain(source){
    const line=[]
    for(const p of source){
      while(line.length>=2){
        const a=line[line.length-2],b=line[line.length-1]
        if((b.x-a.x)*(p.z-a.z)>(p.x-a.x)*(b.z-a.z)+1e-7)break
        line.pop()
      }
      line.push(p)
    }
    line.pop()
    return line
  }
  const hull=chain(points).concat(chain(points.reverse()))
  if(hull.length<3)return
  for(const [i,a] of hull.entries()){
    const b=hull[(i+1)%hull.length],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
    a.nx=dz/len;a.nz=-dx/len
  }
  return hull
}

export const isTrunk=p=>p.kind==='palm'||p.kind==='tree'||(p.kind==='plant'&&p.height>3);

export function registerBoulders(circuit,props,onFall){
  const cells=new Map(),fallen=new Set();
  for(const prop of props){
    const {x,z,radius,kind,hull,height}=prop,trunk=isTrunk(prop);
    if(!trunk&&(kind!=='rock'||radius<LOOSE_RADIUS))continue;
    // Catch the lower branches too, without using the crown as a collider.
    const size=trunk?radius+(kind==='tree'?.17:.08):hull?Math.max(...hull.map(p=>Math.hypot(p.x-x,p.z-z))):radius;
    const peak=prop.roof?.peak??(prop.y??0)+height;
    const rock={x,z,radius:size,hull,height,peak,roof:prop.roof,clearance:prop.clearance,tree:trunk?{prop,fallen,onFall}:null};
    const r=size+2.5;
    for(let i=tile(x-r);i<=tile(x+r);i++)for(let j=tile(z-r);j<=tile(z+r);j++){
      const k=key(i,j);
      if(!cells.has(k))cells.set(k,[]);
      cells.get(k).push(rock);
    }
  }
  fields.set(circuit,cells);
  const unregister=()=>{if(fields.get(circuit)===cells)fields.delete(circuit);};
  unregister.reset=()=>fallen.clear();
  return unregister;
}

// Separating axes of a convex rock against the rounded car footprint.
// Include the two end caps, so a nose near a corner slides instead of
// catching on the extension of a flat face. No mesh reads during a tick.
function contact(rock,x,z,fx,fz,half,radius){
  const dx=rock.x-x,dz=rock.z-z
  if(dx*dx+dz*dz>(rock.radius+half+radius)**2)return
  if(!rock.hull){
    const t=Math.max(-half,Math.min(half,dx*fx+dz*fz))
    const rx=dx-fx*t,rz=dz-fz*t
    const dist=Math.hypot(rx,rz),overlap=radius+rock.radius-dist
    if(overlap>0)return {nx:dist>.001?rx/dist:fx,nz:dist>.001?rz/dist:fz,overlap,t}
    return
  }
  let overlap=Infinity,nx=0,nz=0,min=Infinity,max=-Infinity
  for(const a of rock.hull){
    const ax=a.x-x,az=a.z-z
    const d=radius+half*Math.abs(a.nx*fx+a.nz*fz)+ax*a.nx+az*a.nz
    if(d<=0)return
    if(d<overlap){overlap=d;nx=-a.nx;nz=-a.nz}
    const side=ax*fz-az*fx
    min=Math.min(min,side);max=Math.max(max,side)
  }
  if(min>=radius||max<=-radius)return
  if(radius-min<overlap){overlap=radius-min;nx=fz;nz=-fx}
  if(radius+max<overlap){overlap=radius+max;nx=-fz;nz=fx}
  // In a vertex region the closest pair is one end of the centreline
  // and a hull vertex whose exterior normal cone contains that end.
  let prev=rock.hull[rock.hull.length-1]
  for(const a of rock.hull){
    const ax=a.x-x,az=a.z-z,along=ax*fx+az*fz
    if(Math.abs(along)>half){
      const t=half*Math.sign(along),rx=ax-fx*t,rz=az-fz*t
      if(rx*prev.nz-rz*prev.nx>=0&&rx*a.nz-rz*a.nx<=0){
        const dist=Math.hypot(rx,rz)
        if(dist>=radius)return
        if(dist>.0001&&radius-dist<overlap){overlap=radius-dist;nx=rx/dist;nz=rz/dist}
      }
    }
    prev=a
  }
  return {nx,nz,overlap,t:half*Math.sign(nx*fx+nz*fz)}
}

// Rocks rebound along the normal. A falling trunk also scrubs some tangential speed.
export function resolveBoulders(car,dt,inFlight=false){
  if(car.road.edgeDistance < -2.5)return;
  const rocks=fields.get(car.circuit.route)?.get(key(tile(car.x),tile(car.z)));
  if(!rocks)return;
  const {vehicle:v,rally}=car;
  const width=v.bodyWidth??(v.design?v.design.width*2:1.7);
  const length=v.bodyLength??(v.design?v.design.halfLength*2:3.37);
  const radius=width*.5,half=Math.max(.1,length*.5-radius);
  const fx=Math.sin(car.heading),fz=Math.cos(car.heading);
  let changed=false,steered=false;
  for(const rock of rocks){
    const bottom=rally.roll?rally.roll.y-rally.roll.cg:car.y;
    if(rock.tree){
      // A hop over the verge lifts the tyres, not the whole car over the tree.
      const {prop,fallen}=rock.tree;
      if(fallen.has(prop)||bottom>=rock.peak||bottom+(v.bodyHeight??1.4)<(prop.y??0))continue;
    }else{
      if(rock.clearance!=null){
        if(bottom+(v.bodyHeight??1.4)<rock.clearance)continue;
      }else if(car.road.edgeDistance<=0)continue;
      if(bottom>=rock.peak-.025)continue;
      // A car landing on a sloped cap is supported vertically. Do not
      // project it all the way to the side of the much wider base.
      if(rock.roof&&bottom>rock.peak-rock.height*.76){
        const surface=rock.roof.at(car.x,car.z);
        if(Number.isFinite(surface)&&bottom>=surface-.22)continue;
        if(rally.rockSupport&&bottom>=rock.peak-rock.height*.45)continue;
      }
    }
    const hit=contact(rock,car.x,car.z,fx,fz,half,radius);
    if(!hit)continue;
    const {nx,nz,overlap,t}=hit;
    const closing=nx*car.vx+nz*car.vz;
    if(rock.tree){
      if(closing<=0)continue;
      // Charge the breakaway impulse once, before the rendered fall begins.
      const {prop,fallen,onFall}=rock.tree;
      const mass=v.handling?.mass??(v.design?.shape==='utility'?1550:1150);
      const wood=Math.min(2400,Math.max(450,Math.PI*prop.radius**2*prop.height*1200));
      const loss=Math.min(.60,Math.max(.35,wood/(mass+wood)));
      const normal=closing*loss,drag=.12+.14*loss;
      const dx=nx*normal+(car.vx-nx*closing)*drag;
      const dz=nz*normal+(car.vz-nz*closing)*drag;
      const impulse=Math.hypot(dx,dz),force=Math.min(1,impulse/10);
      fallen.add(prop);
      onFall?.(prop,car);
      car.vx-=dx;car.vz-=dz;
      car.speed=Math.hypot(car.vx,car.vz);
      car.angularSpeed-=t*(nx*fz-nz*fx)*normal*.075;
      car.impact=Math.max(car.impact,force);
      car.pitchVelocity+=(nx*fx+nz*fz)*force*.32;
      car.rollVelocity+=(nx*fz-nz*fx)*force*.27;
      if(impulse>.35){
        car.contactKick?.(nx,nz,force,true);
        car.edgeHitId++;car.edgeImpact=force;car.edgeNormalX=nx;car.edgeNormalZ=nz;
        car.edgeClosingSpeed=impulse;car.edgePan=(nx*fz-nz*fx)*.65;
        if(force>.25)rally.strike={x:prop.x,z:prop.z,nx,nz,strength:force*.72};
      }
      continue;
    }
    // Never snap the car across the timed boundary at a narrow shoulder.
    const correction=Math.min(overlap,car.road.edgeDistance+.005);
    car.x-=nx*correction;car.z-=nz*correction;changed=true;
    if(closing<=0)continue;
    if(inFlight){
      // Slide along the adjoining cliff without re-triggering the trip.
      car.vx-=closing*nx;car.vz-=closing*nz;
      continue;
    }
    if(closing>.85&&closing<=3.25&&car.edgeCooldown<=0)car.contactKick?.(nx,nz,closing/17);
    let liftImpulse;
    if(closing>3.25&&car.edgeCooldown<=0){
      const strength=Math.min(1,(closing*.7+car.speed*.3)/17);
      liftImpulse=trip(car,closing,nx*fz-nz*fx,radius,t,rock.height);
      rally.strike={x:car.x+fx*t+nx*radius,z:car.z+fz*t+nz*radius,nx,nz,strength,normalSpeed:closing};
      car.impact=Math.max(car.impact,strength);
      car.edgeHitId++;car.edgeImpact=Math.min(1,closing/17);car.edgeCooldown=.28;
      car.edgeNormalX=nx;car.edgeNormalZ=nz;car.edgeClosingSpeed=closing;
      car.edgePan=(nx*fz-nz*fx)*.65;
      car.rollVelocity+=(nx*fz-nz*fx)*strength*.22;
      car.pitchVelocity+=(nx*fx+nz*fz)*strength*.24;
    }
    // The throttle is automatic. A nearly normal hit needs enough steering
    // lock to clear the nose even after the initial rebound has died away.
    // Defer to steering input. Keep the chosen side across adjacent rocks.
    const facing=nx*fx+nz*fz;
    if(!rally.roll&&!steered&&facing>.1&&!car.braking&&Math.abs(car.steer)<.36){
      const tangent=fx*nz-fz*nx;
      if(!rally.escapeSide||rally.escapeLeft<=0){
        rally.escapeSide=Math.abs(tangent)>.26?Math.sign(tangent):Math.sign(nz*car.road.tx-nx*car.road.tz)||1;
      }
      rally.escapeLeft=.29;steered=true;
      car.heading+=dt*rally.escapeSide*Math.min(2.2,facing*3.3)*(1-Math.abs(car.steer)/.36);
    }
    const direct=Math.min(1,closing/Math.max(.01,car.speed));
    const impulse=liftImpulse??closing*(closing>1.35?1.05+.21*direct:1);
    car.vx-=impulse*nx;car.vz-=impulse*nz;
    // Automatic throttle should not pin the bumper to a rock. Slip along
    // the nearest tangent, with no extra energy for a glancing blow.
    if(!rally.roll&&closing>2){
      const lateral=car.vx*nz-car.vz*nx;
      const sign=Math.abs(lateral)>.45?Math.sign(lateral):rally.escapeSide||1;
      const turn=sign*closing*.33*direct**3;
      const limit=Math.max(1,Math.hypot(car.vx+turn*nz,car.vz-turn*nx)/car.speed);
      car.vx=(car.vx+turn*nz)/limit;car.vz=(car.vz-turn*nx)/limit;
      car.angularSpeed+=sign*Math.min(1.72,closing*.11)*(.36+.64*direct);
    }
  }
  if(!changed)return;
  car.speed=Math.hypot(car.vx,car.vz);
  car.road=car.circuit.nearest(car.x,car.z,{progress:car.road.progress,y:car.y});
  if(rally.mesh&&car.grounded)car.road.y=car.y;
  else if(car.grounded)car.y=car.road.y;
}
