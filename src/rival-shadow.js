import * as T from 'three';
import {SEA} from './rally-water.js';

// One independent, fixed-scale sun projection per visible car. Its origin
// moves with the chassis, never with the chase camera or scenery shadow grid.
const TILE=128,SPAN=8,N=8,VERTICES=(N+1)**2,INDICES=N*N*6;

// For a coverage mask, retain positions only and weld details smaller than
// one shadow texel. Read the original index range once, before live LOD swaps.
function casterGeometry(source){
  const root=source.representations?.race.group??source.group;
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert(),m=new T.Matrix4(),p=new T.Vector3();
  const cells=new Map(),vertices=[],indices=[];
  const step=TILE/SPAN;
  root.traverseVisible(node=>{
    if(!node.isMesh||node.material.transparent||!node.material.depthWrite)return;
    const g=node.geometry,pos=g.attributes.position,idx=g.index;
    m.multiplyMatrices(inverse,node.matrixWorld);
    const ids=new Uint32Array(pos.count);
    for(let i=0;i<pos.count;i++){
      p.fromBufferAttribute(pos,i).applyMatrix4(m);
      const key=Math.round(p.x*step)+512*(Math.round(p.y*step)+512*Math.round(p.z*step));
      let id=cells.get(key);
      if(id===undefined){
        id=vertices.length/3;
        cells.set(key,id);
        vertices.push(p.x,p.y,p.z);
      }
      ids[i]=id;
    }
    const limit=idx?Math.min(idx.count,g.drawRange.start||g.drawRange.count):pos.count;
    for(let i=0;i<limit;i+=3){
      const a=ids[idx?idx.getX(i):i],b=ids[idx?idx.getX(i+1):i+1],c=ids[idx?idx.getX(i+2):i+2];
      if(a!==b&&b!==c&&c!==a)indices.push(a,b,c);
    }
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);
  g.computeBoundingSphere();
  return g;
}

function receivers(size,texture,columns){
  const g=new T.BufferGeometry(),indices=[];
  for(let i=0;i<size;i++)for(let z=0;z<N;z++)for(let x=0;x<N;x++){
    const a=i*VERTICES+z*(N+1)+x;
    indices.push(a,a+N+1,a+1,a+1,a+N+1,a+N+2);
  }
  g.setIndex(indices);
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(size*VERTICES*3),3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('rivalUv',new T.BufferAttribute(new Float32Array(size*VERTICES*4),4).setUsage(T.DynamicDrawUsage));
  const material=new T.ShaderMaterial({
    fog:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),atlas:{value:texture},columns:{value:columns}},
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      attribute vec4 rivalUv;
      uniform float columns;
      varying vec2 cell;
      varying vec3 shade;
      #include <fog_pars_vertex>
      void main(){
        cell=vec2(mod(rivalUv.z,columns),floor(rivalUv.z/columns))+.5;
        shade=rivalUv.xyw;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      uniform float columns;
      varying vec2 cell;
      varying vec3 shade;
      #include <fog_pars_fragment>
      void main(){
        vec2 uv=(cell+clamp(shade.xy,vec2(-.46),vec2(.46)))/columns;
        float coverage=textureLod(atlas,uv,.88).r;
        gl_FragColor=vec4(.014,.022,.048,coverage*shade.z);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  const mesh=new T.Mesh(g,material);
  mesh.name='rival-sun-shadows';
  mesh.frustumCulled=false;
  mesh.renderOrder=-2;
  mesh.visible=false;
  return mesh;
}

export class RivalShadows {
  constructor(scene,fleet){
    const count=fleet.session.rivals.length;
    this.columns=Math.ceil(Math.sqrt(count));
    const side=TILE*this.columns;
    this.target=new T.WebGLRenderTarget(side,side,{
      format:T.RedFormat,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
    });
    this.target.texture.name='rival-sun-coverage';
    this.scene=new T.Scene();
    this.scene.background=new T.Color(0);
    this.camera=new T.Camera();
    this.mask=new T.ShaderMaterial({
      side:T.DoubleSide,depthTest:false,depthWrite:false,
      vertexShader:'void main(){gl_Position=instanceMatrix*vec4(position,1.);}',
      fragmentShader:'void main(){gl_FragColor=vec4(1.);}'
    });
    this.batches=new Map();
    this.casters=[];
    for(const group of fleet.fleets??[fleet]){
      const batch=new T.InstancedMesh(casterGeometry(group.source),this.mask,group.session.rivals.length);
      // Keep receiving the scenery map, but suppress its coarser second
      // silhouette only while this fleet owns a local projection.
      for(const part of group.parts)if(part.castShadow){
        this.casters.push(part);
        part.castShadow=false;
      }
      batch.frustumCulled=false;
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.batches.set(group.source,batch);
      this.scene.add(batch);
    }
    this.ground=receivers(count,this.target.texture,this.columns);
    this.attributes=Object.values(this.ground.geometry.attributes);
    scene.add(this.ground);
    this.centre=new T.Vector3();
    this.right=new T.Vector3();
    this.up=new T.Vector3();
    this.projection=new T.Matrix4();
    this.cached=false;
  }

  begin(at,light,strength){
    this.at=at;
    this.count=0;
    this.ground.visible=false;
    this.enabled=Boolean(light&&light.y>0&&strength>0);
    if(!this.enabled)return;
    this.strength=strength*.6;
    this.right.set(light.z,0,-light.x);
    if(this.right.lengthSq()<1e-10)this.right.set(1,0,0);
    this.right.normalize();
    this.up.crossVectors(light,this.right).normalize();
    this.sx=T.MathUtils.clamp(light.x/light.y,-4,4);
    this.sz=T.MathUtils.clamp(light.z/light.y,-4,4);
    for(const batch of this.batches.values()){
      batch.userData.previousCount=batch.count;
      batch.count=0;
    }
  }

  add(source,model,pose){
    if(!this.enabled||pose.inWater||pose.sink)return;
    const batch=this.batches.get(source);
    if(!batch)return;
    const matrix=model.group.matrixWorld,origin=batch.geometry.boundingSphere.center;
    const c=this.centre.copy(origin).applyMatrix4(matrix);
    const level=pose.groundY??pose.y;
    const x=c.x-(c.y-level)*this.sx,z=c.z-(c.y-level)*this.sz;
    const at=this.at,terrain=at?.contactHeight;
    if(!terrain&&pose.roadSupported===false)return;
    const height=terrain?at.contactHeight(x,z,level):level+.041;
    if(terrain&&(height<=SEA||Math.abs(height-level)>2.4))return;

    const slot=this.count++,n=this.columns,s=2/(SPAN*n);
    const r=this.right,u=this.up;
    // Centre in model space. World translation must never be rounded to the
    // atlas texels, even many kilometres from the start.
    this.projection.set(
      r.x*s,r.y*s,r.z*s,0,
      u.x*s,u.y*s,u.z*s,0,
      0,0,0,0, 0,0,0,1
    ).multiply(matrix);
    const e=this.projection.elements;
    e[12]=(2*(slot%n)+1)/n-1-e[0]*origin.x-e[4]*origin.y-e[8]*origin.z;
    e[13]=(2*Math.floor(slot/n)+1)/n-1-e[1]*origin.x-e[5]*origin.y-e[9]*origin.z;
    // Translation alone (or a moving camera) cannot change coverage. A
    // stationary grid and straight sections can reuse the previous atlas.
    const index=batch.count++;
    if(this.cached){
      const elements=this.projection.elements,previous=batch.instanceMatrix.array;
      for(let j=0;j<16;j++)if(previous[index*16+j]!==Math.fround(elements[j])){
        this.cached=false;
        break;
      }
    }
    if(!this.cached)batch.setMatrixAt(index,this.projection);

    const {position,rivalUv}=this.ground.geometry.attributes;
    const sin=Math.sin(pose.heading),cos=Math.cos(pose.heading);
    const pitch=Math.tan(pose.pitch||0),bank=Math.tan(pose.roll||0);
    const dx=sin*pitch+cos*bank,dz=cos*pitch-sin*bank;
    const halfX=3.1+1.15*Math.abs(this.sx),halfZ=3.1+1.15*Math.abs(this.sz);
    let i=slot*VERTICES;
    for(let j=0;j<=N;j++)for(let k=0;k<=N;k++,i++){
      const px=x+(2*k/N-1)*halfX,pz=z+(2*j/N-1)*halfZ;
      const h=terrain?at.contactHeight(px,pz,level):height+(px-pose.x)*dx+(pz-pose.z)*dz;
      // A shadow cannot fall through a bridge deck onto the lower road.
      const valid=!terrain||h>SEA&&Math.abs(h-height)<1.6;
      const y=valid?h:height;
      position.setXYZ(i,px,y+.017,pz);
      rivalUv.setXYZW(i,((px-c.x)*r.x+(pz-c.z)*r.z)/SPAN,
        ((px-c.x)*u.x+(y-c.y)*u.y+(pz-c.z)*u.z)/SPAN,slot,valid?this.strength:0);
    }
  }

  render(renderer){
    if(!this.count){this.cached=false;return;}
    const geometry=this.ground.geometry;
    geometry.setDrawRange(0,this.count*INDICES);
    for(const attr of this.attributes){
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,this.count*VERTICES*attr.itemSize);
      attr.needsUpdate=true;
    }
    if(this.cached)for(const batch of this.batches.values()){
      if(batch.count!==batch.userData.previousCount){this.cached=false;break;}
    }
    if(this.cached){this.ground.visible=true;return;}
    for(const batch of this.batches.values()){
      batch.visible=batch.count>0;
      if(batch.visible)batch.instanceMatrix.needsUpdate=true;
    }
    const previous=renderer.getRenderTarget(),pending=renderer.shadowMap.needsUpdate;
    try{
      renderer.shadowMap.needsUpdate=false;
      renderer.setRenderTarget(this.target);
      renderer.render(this.scene,this.camera);
      this.cached=true;
      this.ground.visible=true;
    }finally{
      renderer.setRenderTarget(previous);
      renderer.shadowMap.needsUpdate=pending;
    }
  }

  dispose(){
    for(const part of this.casters)part.castShadow=true;
    this.casters.length=0;
    this.ground.removeFromParent();
    this.ground.geometry.dispose();this.ground.material.dispose();
    for(const batch of this.batches.values()){batch.dispose();batch.geometry.dispose();}
    this.batches.clear();
    this.scene.clear();this.mask.dispose();this.target.dispose();
  }
}
