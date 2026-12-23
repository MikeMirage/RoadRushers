import * as T from 'three';

// Only the renderer owns these batches. Physics, replays, shadows and the
// effect emitters still see the original instanced meshes and animation rigs.
const attributes=g=>Object.keys(g.attributes).filter(k=>k!=='aBrake').sort();
const fields=['type','name','side','opacity','depthWrite','depthTest','blending','roughness','metalness','emissiveIntensity','envMapIntensity','vertexColors','flatShading','toneMapped','alphaTest','polygonOffset','polygonOffsetFactor','polygonOffsetUnits','fog','wireframe','premultipliedAlpha'];
function signature(m,g){
  return JSON.stringify([fields.map(k=>m[k]),m.emissive?.toArray(),m.customProgramCacheKey(),
    attributes(g).map(k=>[k,g.attributes[k].itemSize,g.attributes[k].normalized,g.attributes[k].array.constructor.name])]);
}

// Six RGBA texels per animated part, per compacted instance. Keep the
// project's shader hooks for paint, anime lighting, sky rim and braking.
function materialFor(base,table){
  const m=base.clone(),key=base.customProgramCacheKey();
  m.color.set(0xffffff);
  m.customProgramCacheKey=()=>key+'-rival-parts-v1';
  m.onBeforeCompile=(s,renderer)=>{
    base.onBeforeCompile.call(base,s,renderer);
    s.uniforms.partTable={value:table};
    s.vertexShader=`#define USE_INSTANCING
      uniform highp sampler2D partTable;
      attribute float partId;
      varying vec4 vPartColor;
    `+s.vertexShader.replace('attribute float aBrake;','')
      .replace(/void main\s*\(\s*\)\s*\{/,`void main(){
        int slot=int(partId)+gl_InstanceID;
        ivec2 loc=ivec2((slot%128)*6,slot/128);
        mat4 instanceMatrix=mat4(texelFetch(partTable,loc,0),texelFetch(partTable,loc+ivec2(1,0),0),
          texelFetch(partTable,loc+ivec2(2,0),0),texelFetch(partTable,loc+ivec2(3,0),0));
        vPartColor=texelFetch(partTable,loc+ivec2(4,0),0);
        float aBrake=texelFetch(partTable,loc+ivec2(5,0),0).x;`);
    s.fragmentShader='varying vec4 vPartColor;\n'+s.fragmentShader
      .replace('uniform float uBodyH,','uniform float ')
      .replace(/\buBodyH\b/g,'vPartColor.a')
      .replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb *= vPartColor.rgb;');
  };
  return m;
}

function buildPacket(rows,root,table){
  const first=rows[0].part,orig=first.geometry;
  const nv=rows.reduce((n,x)=>n+x.part.geometry.attributes.position.count,0);
  const ni=rows.reduce((n,x)=>n+x.part.geometry.index.count,0);
  const g=new T.InstancedBufferGeometry(),keys=attributes(orig);
  for(const k of keys){
    const a=orig.attributes[k];
    g.setAttribute(k,new T.BufferAttribute(new a.array.constructor(nv*a.itemSize),a.itemSize,a.normalized));
  }
  const ids=new Uint16Array(nv),idx=new Uint16Array(ni);
  let vertex=0,offset=0;
  for(const x of rows){
    const src=x.part.geometry,n=src.attributes.position.count;
    for(const k of keys)g.attributes[k].array.set(src.attributes[k].array,vertex*src.attributes[k].itemSize);
    ids.fill(x.id,vertex,vertex+n);
    x.indices=idx.subarray(offset,offset+src.index.count);
    for(let i=0;i<x.indices.length;i++)x.indices[i]=vertex+src.index.array[i];
    offset+=x.indices.length;vertex+=n;
  }
  g.setAttribute('partId',new T.BufferAttribute(ids,1));
  g.setIndex(new T.BufferAttribute(new Uint16Array(ni),1).setUsage(T.DynamicDrawUsage));
  const mesh=new T.Mesh(g,materialFor(first.material,table));
  mesh.frustumCulled=false;mesh.receiveShadow=first.receiveShadow;
  mesh.visible=false;mesh.name='rival-packet-'+first.material.name;
  root.add(mesh);
  for(const {part} of rows)part.removeFromParent();
  return {mesh,rows};
}

function updatePacket({mesh,rows},data){
  let dirty=false,count=0;
  for(const row of rows){
    const {part,id,family}=row,{start,count:limit}=part.geometry.drawRange;
    const visible=part.visible&&row.first<part.count;
    if(row.was!==visible||row.start!==start||row.limit!==limit)dirty=true;
    row.was=visible;row.start=start;row.limit=limit;
    if(!visible)continue;
    count=Math.min(part.count,row.copies);
    for(let slot=0;slot<count;slot++){
      const t=(id+slot)*24;
      const src=slot+row.first,a=part.instanceMatrix.array;
      for(let j=0;j<16;j++)data[t+j]=a[src*16+j];
      if(part.instanceColor){
        for(let i=0;i<3;i++)data[t+16+i]=part.instanceColor.array[src*3+i];
      }else part.material.color.toArray(data,t+16);
      data[t+19]=family.source.serviceCar.opt.h;
      data[t+20]=family.brakes.array[src];
    }
  }
  const g=mesh.geometry;
  g.instanceCount=count;
  mesh.visible=count>0;
  if(!dirty)return;
  // Visibility and high/low index ranges can change independently per car.
  let n=0;
  for(const row of rows)if(row.was){
    const visible=row.indices.subarray(row.start,row.start+row.limit);
    g.index.array.set(visible,n);n+=visible.length;
  }
  g.setDrawRange(0,n);
  if(n){g.index.clearUpdateRanges();g.index.addUpdateRange(0,n);g.index.needsUpdate=true;}
}

export class RivalPackets{
  constructor(fleet){
    this.families=(fleet.fleets??[fleet]).filter(f=>f.source?.serviceCar&&f.parts&&f.actors.length);
    this.packets=[];
    if(!this.families.length)return;
    const root=this.families[0].group,buckets=new Map();
    for(const [index,family] of this.families.entries()){
      // Share small fittings across models even on mixed grids with repeated
      // cars. Larger parts stay instanced to avoid duplicating body meshes.
      const copies=family.actors.length;
      for(const part of family.parts){
        const g=part.geometry,m=part.material;
        // Keep sorted glass, translucent ghosts and arbitrary decals native.
        if(part.castShadow||!g.index||g.attributes.position.count>65535||!m.color||m.transparent||
          !(m.isMeshStandardMaterial||m.isMeshBasicMaterial)||Object.values(m).some(v=>v?.isTexture))continue;
        const split=copies>1&&this.families.length>1&&g.attributes.position.count<=400;
        const key=(copies>1&&!split?index:'unique')+signature(m,g);
        if(!buckets.has(key))buckets.set(key,[]);
        if(split){
          for(let first=0;first<copies;first++)buckets.get(key).push({part,family,first,copies:1});
        }else buckets.get(key).push({part,family,first:0,copies});
      }
    }
    const chunks=[];
    let slots=0;
    for(const rows of buckets.values()){
      let chunk=[],count=0;
      for(const row of rows){
        const n=row.part.geometry.attributes.position.count;
        if(row.first===0&&count+n*(row.copies===1?row.family.actors.length:1)>65535){chunks.push(chunk);chunk=[];count=0;}
        chunk.push(row);count+=n;
      }
      chunks.push(chunk);
    }
    const grouped=chunks.filter(rows=>rows.some(row=>row.part!==rows[0].part));
    for(const rows of grouped)for(const row of rows){row.id=slots;slots+=row.copies;}
    if(slots){
      const pixels=new Float32Array(768*4*Math.ceil(slots/128));
      this.table=new T.DataTexture(pixels,768,pixels.length/3072,T.RGBAFormat,T.FloatType);
      this.packets=grouped.map(rows=>buildPacket(rows,root,this.table));
    }
    if(this.families.length>1){
      const glow=this.families[0].glows;
      this.glows=new T.InstancedMesh(glow.geometry,glow.material,fleet.session.rivals.length);
      this.glows.renderOrder=glow.renderOrder;this.glows.frustumCulled=false;this.glows.visible=false;
      this.glows.setColorAt(0,new T.Color());root.add(this.glows);
      for(const f of this.families)f.glows.removeFromParent();
    }
  }
  update(){
    if(this.table){
      for(const packet of this.packets)updatePacket(packet,this.table.image.data);
      this.table.needsUpdate=true;
    }
    const lights=this.glows;
    if(!lights)return;
    lights.count=0;
    for(const {glows} of this.families)if(glows.visible&&glows.count){
      lights.instanceMatrix.array.set(glows.instanceMatrix.array.subarray(0,glows.count*16),lights.count*16);
      lights.instanceColor.array.set(glows.instanceColor.array.subarray(0,glows.count*3),lights.count*3);
      lights.count+=glows.count;
    }
    lights.visible=lights.count>0;
    if(lights.visible)lights.instanceMatrix.needsUpdate=lights.instanceColor.needsUpdate=true;
  }
  dispose(){
    for(const {mesh,rows} of this.packets){
      mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();
      for(const {family,part} of rows)if(!part.parent)family.group.add(part);
    }
    if(this.glows){
      this.glows.removeFromParent();this.glows.dispose();
      for(const f of this.families)f.group.add(f.glows);
    }
    this.table?.dispose();
  }
}
