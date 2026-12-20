import {smoothStep} from './rally-stage.js';

// Compacted, polished patches on the approach to, and exit of, each bend.
// The same XZ centres and normals feed the fixed-step solver and the snow shader.
const bends=[[.266,-.31],[.404,.23],[.802,.27],[.906,-.28]];
const patches=new WeakMap();
export const PATCH_COUNT=bends.length;
export const ICE_LENGTH=16.5,ICE_WIDTH=6.4;
const tyres=new WeakMap();

// Let the rear slide before the front. Preserve longitudinal drive and braking
// on packed snow, so a straight launch still feels like the selected car.
export function snowTyres(vehicle){
  if(!tyres.has(vehicle)){
    const h=vehicle.handling;
    const handling=h&&{...h,frontGrip:h.frontGrip*.61,rearGrip:h.rearGrip*.40,
      driftEntry:h.driftEntry*.55,driftBuild:h.driftBuild*1.45,recovery:h.recovery*.62,
      rearSlip:Math.min(.84,h.rearSlip+.065)};
    tyres.set(vehicle,handling?{...vehicle,handling}:{...vehicle,grip:vehicle.grip*.49});
  }
  return tyres.get(vehicle);
}

export function snowPatches(route){
  if(!patches.has(route)){
    const field=new Float32Array(PATCH_COUNT*4);
    bends.forEach(([u,offset],i)=>{
      const p=route.at(u,offset*route.widthAt(u)*.5);
      field.set([p.x,p.z,p.normal.x,p.normal.z],4*i);
    });
    patches.set(route,field);
  }
  return patches.get(route);
}

export function iceAt(field,x,z,edge){
  if(edge>=0)return 0;
  let dist=1;
  for(let i=0;i<field.length;i+=4){
    const dx=x-field[i],dz=z-field[i+1],nx=field[i+2],nz=field[i+3];
    const a=(dx*nx+dz*nz)/ICE_WIDTH,b=(dz*nx-dx*nz)/ICE_LENGTH;
    dist=Math.min(dist,a*a+b*b);
  }
  return (1-smoothStep(.13,1,dist))*(1-smoothStep(-1.2,0,edge));
}

// Keep the authored speed ceiling. Less tyre grip also lengthens braking.
// Each car owns its scratch surface, including rivals using the same circuit.
export function snowSurface(car,base){
  const r=car.rally;
  if(!r?.snow||car.homologated)return base;
  if(r.snow.base!==base){
    r.snow.base=base;
    r.snow.surface={...base};
  }
  let patch=iceAt(r.snow.field,car.x,car.z,car.road.edgeDistance);
  if(car.road.wood){
    const route=car.circuit.route;
    const span=route.layout.sections.find(s=>s.spec.kind==='bridge');
    const z=car.road.progress*route.length-(span.from+span.to)*.5;
    patch=Math.max(patch,.72*(1-smoothStep(.44,1.06,Math.hypot(car.road.offset*.15,z*.061))));
  }
  const packed=car.road.packed??1;
  r.snow.ice=patch*packed;
  r.snow.surface.grip=Math.min(base.grip,7.45-4.65*patch);
  if(packed<1)r.snow.surface.grip+=(base.grip*.96-r.snow.surface.grip)*(1-packed);
  return r.snow.surface;
}
