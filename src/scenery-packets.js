import {Color,DynamicDrawUsage,Frustum,InstancedMesh,Matrix4,Sphere,Vector4} from 'three';

// Only routes where the trial showed a meaningful reduction.
const venues=new Set(['mallorca-formentor','mallorca-tramuntana','sweden-mill',
  'iceland-lava','fuji-lake','fuji-train','brasil-costa']);
export const supportsPackets=config=>venues.has(config.raceBaseId||config.id);
const identity=new Matrix4();
const compare=(a,b)=>a.object.material.id-b.object.material.id||a.depth-b.depth||a.object.id-b.object.id;

class Packet{
  constructor(first){
    this.first=first;
    this.capacity=0;
    this.sources=0;
    this.cache=[];
    this.start=this.length=0;
  }
  allocate(){
    const a=this.first;
    const mesh=this.mesh=new InstancedMesh(a.geometry,a.material,this.capacity);
    mesh.castShadow=a.castShadow;mesh.receiveShadow=a.receiveShadow;
    mesh.renderOrder=a.renderOrder;mesh.visible=false;
    mesh.boundingSphere=new Sphere();
    mesh.frustumCulled=false;
    mesh.setColorAt(0,new Color());
    mesh.instanceColor.setUsage(DynamicDrawUsage);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    a.parent.add(mesh);
  }
  draw(items,hidden){
    const {mesh,start,length,cache}=this;
    if(length<2)return 0;
    const end=start+length;
    let count=0,dirty=cache.length!==length;
    for(let i=start;i<end;i++){
      const entry=items[i],o=entry.object;
      count+=o.count;
      if(cache[i-start]!==entry||entry.mv!==o.instanceMatrix.version||
        entry.cv!==o.instanceColor.version||entry.count!==o.count)dirty=true;
    }
    if(count>this.capacity)return 0;
    if(dirty){
      cache.length=length;
      let offset=0;
      for(let i=start;i<end;i++){
        const entry=items[i],o=entry.object;
        cache[i-start]=entry;
        entry.mv=o.instanceMatrix.version;entry.cv=o.instanceColor.version;entry.count=o.count;
        const matrices=o.instanceMatrix.array,colors=o.instanceColor.array;
        mesh.instanceMatrix.array.set(o.count===o.instanceMatrix.count?matrices:matrices.subarray(0,o.count*16),offset*16);
        mesh.instanceColor.array.set(o.count===o.instanceColor.count?colors:colors.subarray(0,o.count*3),offset*3);
        offset+=o.count;
      }
      for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,count*attr.itemSize);attr.needsUpdate=true;
      }
    }
    mesh.boundingSphere.copy(items[start].object.boundingSphere);
    mesh.count=count;mesh.visible=true;
    for(let i=start;i<end;i++){
      const o=items[i].object;
      hidden.push(o);o.visible=false;
    }
    return length-1;
  }
}

// The original meshes remain authoritative for damage, animation and culling.
// Substitute only a consecutive run of visible instances in the final pass.
export class SceneryPackets{
  constructor(root,occlusion){
    this.entries=[];this.packets=[];this.hidden=[];this.sorted=[];
    this.vp=new Matrix4();this.frustum=new Frustum();this.center=new Vector4();
    const groups=new Map(),skip=new Set((occlusion?.records||[]).map(r=>r.mesh));
    root.traverse(o=>{
      if(!o.isInstancedMesh||o.material.transparent||Array.isArray(o.material)||skip.has(o)||
        o.morphTexture||o.customDepthMaterial||!o.instanceColor||o.layers.mask!==1||
        o.instanceColor.itemSize!==3||!o.matrix.equals(identity))return;
      const key=[o.geometry.id,o.material.id,o.castShadow,o.receiveShadow,o.renderOrder,o.parent.id].join('/');
      let packet=groups.get(key);
      if(!packet)groups.set(key,packet=new Packet(o));
      packet.sources++;packet.capacity+=o.instanceMatrix.count;
      this.entries.push({object:o,packet,depth:0,mv:-1,cv:-1,count:-1});
    });
    for(const p of groups.values())if(p.sources>=2){
      p.allocate();this.packets.push(p);
    }
  }
  begin(camera){
    const {frustum,vp,center,sorted}=this;
    sorted.length=0;
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const entry of this.entries){
      const o=entry.object;
      if(!o.visible||!o.count||!o.layers.test(camera.layers)||o.frustumCulled&&!frustum.intersectsObject(o))continue;
      if(!o.boundingSphere)o.computeBoundingSphere();
      entry.depth=center.copy(o.boundingSphere.center).applyMatrix4(o.matrixWorld).applyMatrix4(vp).z;
      sorted.push(entry);
    }
    sorted.sort(compare);
    for(const p of this.packets)p.length=0;
    let prev=null,run=0;
    for(let i=0;i<sorted.length;i++){
      const {object:o,packet:p}=sorted[i],m=p.mesh;
      if(!m||m.parent!==o.parent||o.material!==m.material||o.geometry!==m.geometry||
        !o.matrix.equals(identity)||o.castShadow!==m.castShadow||o.receiveShadow!==m.receiveShadow||
        o.renderOrder!==m.renderOrder||!o.instanceColor||o.layers.mask!==1||o.material.transparent){
        prev=null;continue;
      }
      run=prev===p?run+1:1;prev=p;
      if(run>p.length){p.length=run;p.start=i+1-run;}
    }
    this.saved=0;
    for(const p of this.packets)this.saved+=p.draw(sorted,this.hidden);
  }
  end(){
    for(const o of this.hidden)o.visible=true;
    this.hidden.length=0;
    for(const p of this.packets)p.mesh.visible=false;
  }
  dispose(){
    this.end();
    for(const p of this.packets){p.mesh.removeFromParent();p.mesh.dispose();}
  }
}
