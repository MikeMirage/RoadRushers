import * as T from 'three';

// Keep a fixed scale as the chase camera pans. Enclose the footprint of its
// ground trapezoid (including a downhill allowance), not a square at the car.
// Snapping the centre in *light* space prevents shadows swimming on the sand.
const forward=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),basis=new T.Vector3();
export function fitVenueShadow(camera,sun,offset,ground) {
  const shadow=sun.shadow,cam=shadow.camera;
  const tan=Math.tan(T.MathUtils.degToRad(Math.max(50,camera.fov)*.5));
  camera.getWorldDirection(forward);
  const down=Math.max(.01,-forward.y),ahead=Math.hypot(forward.x,forward.z);
  const h=Math.max(1,camera.position.y-ground+3.5);
  const far=Math.min(206,h/Math.max(.04,down-ahead*tan));
  const near=h/(down+ahead*tan);
  const end=far*(ahead+tan*down),start=near*(ahead-tan*down);
  const farWidth=far*tan*camera.aspect,nearWidth=near*tan*camera.aspect;
  const center=Math.min(end,(start+end+(farWidth**2-nearWidth**2)/Math.max(1,end-start))/2);
  const radius=8*Math.ceil((Math.hypot(end-center,farWidth)+8)/8);
  const unit=2*radius/shadow.mapSize.x;
  forward.y=0;
  const aim=sun.target.position.copy(camera.position).addScaledVector(forward.normalize(),center);
  aim.y=ground;
  basis.copy(offset).normalize();
  right.set(basis.z,0,-basis.x).normalize();
  up.crossVectors(basis,right);
  for(const axis of [right,up]){
    const d=aim.dot(axis);
    aim.addScaledVector(axis,Math.round(d/unit)*unit-d);
  }
  sun.position.copy(aim).addScaledVector(basis,radius+40);
  if(cam.right!==radius||cam.far!==2*radius+80){
    Object.assign(cam,{left:-radius,right:radius,top:radius,bottom:-radius,far:2*radius+80});
    cam.updateProjectionMatrix();
  }
}

// Only positions and triangle indices are needed for silhouettes. Combine by
// rigid assembly once, leaving the four rotating wheels and suspension live.
function silhouette(anchor,meshes) {
  const inverse=anchor.matrixWorld.clone().invert(),m=new T.Matrix4(),point=new T.Vector3();
  let count=0,total=0;
  for(const {geometry:g} of meshes){
    count+=g.attributes.position.count;
    total+=g.index?.count||g.attributes.position.count;
  }
  const geo=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(count*3),3);
  const indices=count>65535?new Uint32Array(total):new Uint16Array(total);
  let v=0,t=0;
  for(const mesh of meshes){
    const {attributes:{position},index}=mesh.geometry;
    m.multiplyMatrices(inverse,mesh.matrixWorld);
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i).applyMatrix4(m);
      xyz.setXYZ(v+i,point.x,point.y,point.z);
    }
    if(index)for(let i=0;i<index.count;i++)indices[t++]=v+index.getX(i);
    else for(let i=0;i<position.count;i++)indices[t++]=v+i;
    v+=position.count;
  }
  geo.setAttribute('position',xyz);
  geo.setIndex(new T.BufferAttribute(indices,1));
  return geo;
}

// Small orthographic mask directly from the current car, in sun space. The
// terrain samples it on its own surface, including uneven banks and depressions.
// Updating it never waits on the scenery's slower shadow refresh interval.
export class VehicleShadow {
  constructor(){
    this.scene=new T.Scene();
    this.scene.background=new T.Color(0);
    this.white=new T.MeshBasicMaterial({side:T.DoubleSide,depthTest:false,depthWrite:false,toneMapped:false});
    this.camera=new T.OrthographicCamera(-3.5,3.5,3.5,-3.5,.05,20);
    this.target=new T.WebGLRenderTarget(192,192,{
      format:T.RedFormat,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
    });
    this.target.texture.name='player-sun-coverage';
    this.vp=new T.Matrix4();
    this.uniforms={
      carProjection:{value:this.vp},carMask:{value:this.target.texture},carStrength:{value:0}
    };
    this.pieces=[];this.casters=[];this.receivers=new WeakSet();
  }
  clear(){
    for(const o of this.casters)o.castShadow=true;
    for(const {mesh} of this.pieces)mesh.geometry.dispose();
    this.scene.clear();this.pieces.length=this.casters.length=0;
    this.uniforms.carStrength.value=0;
    this.model=null;
  }
  bind(model){
    this.clear();this.model=model;
    const groups=new Map(),wheels=new Set(model.wheels||[]);
    model.group.updateWorldMatrix(true,true);
    model.group.traverse(o=>{
      if(!o.isMesh||!o.castShadow)return;
      o.castShadow=false;this.casters.push(o);
    });
    model.group.traverseVisible(o=>{
      if(!o.isMesh||!this.casters.includes(o))return;
      let a=o;
      while(a!==model.group&&a!==model.bodyRig&&!wheels.has(a))a=a.parent;
      if(!groups.has(a))groups.set(a,[]);
      groups.get(a).push(o);
    });
    for(const [anchor,parts] of groups){
      const mesh=new T.Mesh(silhouette(anchor,parts),this.white);
      mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;
      this.scene.add(mesh);this.pieces.push({anchor,mesh});
    }
  }
  receive(material){
    if(this.receivers.has(material))return;
    this.receivers.add(material);
    const original=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'-player-sun';
    material.onBeforeCompile=(shader,renderer)=>{
      original.call(material,shader,renderer);
      Object.assign(shader.uniforms,this.uniforms);
      shader.vertexShader='varying vec2 vCarShadow; uniform mat4 carProjection;\n'+shader.vertexShader
        .replace('#include <project_vertex>',`#include <project_vertex>
          vCarShadow=(carProjection*modelMatrix*vec4(transformed,1.)).xy*.5+.5;`);
      shader.fragmentShader='varying vec2 vCarShadow;uniform sampler2D carMask;uniform float carStrength;\n'+shader.fragmentShader
        .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
          if(carStrength>0.&&max(abs(vCarShadow.x-.5),abs(vCarShadow.y-.5))<.499){
            float block=textureLod(carMask,vCarShadow,1.28).r*carStrength;
            reflectedLight.directDiffuse*=1.-block;
            reflectedLight.directSpecular*=1.-block;
          }`);
    };
    material.needsUpdate=true;
  }
  render(renderer,model,sunOffset,amount){
    if(model!==this.model)this.bind(model);
    this.uniforms.carStrength.value=amount;
    model.group.updateWorldMatrix(true,true);
    for(const {anchor,mesh} of this.pieces){
      mesh.matrix.copy(anchor.matrixWorld);
      mesh.matrixWorldNeedsUpdate=true;
    }
    const c=this.camera;
    model.group.getWorldPosition(c.position);c.position.y+=.52;
    const center=forward.copy(c.position);
    c.position.addScaledVector(sunOffset,9/sunOffset.length());c.lookAt(center);c.updateMatrixWorld();
    this.vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
    const target=renderer.getRenderTarget(),pending=renderer.shadowMap.needsUpdate;
    try{
      renderer.shadowMap.needsUpdate=false;
      renderer.setRenderTarget(this.target);
      renderer.render(this.scene,c);
    }finally{
      renderer.setRenderTarget(target);
      renderer.shadowMap.needsUpdate=pending;
    }
  }
  dispose(){this.clear();this.target.dispose();this.white.dispose();}
}
