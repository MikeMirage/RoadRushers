import * as T from 'three';
import {vehicleProjectedDiameter,selectVehicleLOD} from './vehicle-lod.js';

// Optional. A browser with WebAssembly disabled still gets the exact race mesh
// and visibility culling. Never compile or decimate during a lap.
let simplifier,loading;
export function prepareRivalDetail(){
  return loading??=import('three/addons/libs/meshopt_simplifier.module.js')
    .then(async({MeshoptSimplifier:api})=>{
      if(api.supported){await api.ready;simplifier=api;}
    }).catch(()=>{});
}

// Keep both index ranges in the same buffer. Existing normals, livery UVs,
// material boundaries and instanced attributes stay on the original vertices.
function indexRanges(geometry){
  const {index,attributes:{position}}=geometry;
  if(!simplifier||!index||index.count<1700||position?.itemSize!==3||!position.isBufferAttribute)return;
  const high=index.array;
  const [low]=simplifier.simplify(high,position.array,3,3*Math.floor(high.length*.23/3),.004,['LockBorder']);
  if(low.length>=high.length*.9)return;
  const both=new high.constructor(high.length+low.length);
  both.set(high);both.set(low,high.length);
  geometry.setIndex(new T.BufferAttribute(both,1));
  geometry.setDrawRange(0,high.length);
  return {geometry,high:high.length,low:low.length};
}

const thresholds={enterRace:132,leaveRace:104};

export class RivalDetail{
  constructor(parts){
    this.ranges=[...new Set(parts.map(p=>p.geometry))].map(indexRanges).filter(Boolean);
    this.frustum=new T.Frustum();
    this.vp=new T.Matrix4();
    this.sphere=new T.Sphere();
    this.level='race';
  }
  begin(camera,height,margin=8){
    this.camera=camera;this.height=height;this.maxPixels=0;
    if(!camera)return;
    this.frustum.setFromProjectionMatrix(this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    // Include trailing light, cast shadow, bank and a rolling chassis. When
    // the stadium screen is on air, retain its entire local camera range.
    this.sphere.radius=margin;
  }
  includes(pose){
    if(!this.camera)return true;
    this.sphere.center.set(pose.x,pose.y+.75,pose.z);
    if(!this.frustum.intersectsSphere(this.sphere))return false;
    const pixels=vehicleProjectedDiameter(this.camera,this.sphere.center,2.4,this.height);
    this.maxPixels=Math.max(this.maxPixels,pixels);
    return true;
  }
  finish(count){
    if(!count||!this.ranges.length)return;
    // One draw per material. Use the closest member's detail for the batch.
    const next=this.camera?selectVehicleLOD(this.maxPixels,this.level,thresholds):'race';
    if(this.level===next)return;
    for(const {geometry,high,low} of this.ranges){
      if(next==='far')geometry.setDrawRange(high,low);
      else geometry.setDrawRange(0,high);
    }
    this.level=next;
  }
}
