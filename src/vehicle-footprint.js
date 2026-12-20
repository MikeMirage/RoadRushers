import * as T from 'three';

// One atlas tile per unique chassis in the current race. Project the actual
// triangles in car space once, before steering and suspension start moving.
// A narrow blur preserves the contours and a second, wide lobe softens the edge.
const W=96,H=144;
const cache=new WeakMap();

function paint(mask,p,a,b,c){
  const x=p[a],z=p[a+1],u=p[b]-x,v=p[b+1]-z,s=p[c]-x,t=p[c+1]-z;
  const det=u*t-v*s;
  if(Math.abs(det)<1e-6)return;
  const left=Math.ceil(x+Math.min(0,u,s)),right=Math.floor(x+Math.max(0,u,s));
  const top=Math.ceil(z+Math.min(0,v,t)),bottom=Math.floor(z+Math.max(0,v,t));
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
    if(mask[j*W+i])continue;
    const m=((i-x)*t-(j-z)*s)/det,n=((j-z)*u-(i-x)*v)/det;
    if(m>=0&&n>=0&&m+n<=1)mask[j*W+i]=255;
  }
}

function soften(input,radius){
  const tmp=new Float32Array(W*H),out=new Float32Array(W*H);
  function pass(src,dst,n,lines,step,stride){
    for(let j=0;j<lines;j++){
      const first=j*stride;
      let sum=0;
      for(let i=-radius;i<n;i++){
        if(i+radius<n)sum+=src[first+(i+radius)*step];
        if(i>radius)sum-=src[first+(i-radius-1)*step];
        if(i>=0)dst[first+i*step]=sum/(2*radius+1);
      }
    }
  }
  for(let k=0;k<3;k++){
    pass(k?out:input,tmp,W,H,1,W);
    pass(tmp,out,H,W,W,1);
  }
  return out;
}

export function footprint(model){
  const root=model.representations?.race.group??model.group;
  if(cache.has(root))return cache.get(root);
  root.updateWorldMatrix(true,true);
  const inv=root.matrixWorld.clone().invert(),local=new T.Matrix4(),q=new T.Vector3();
  let left=Infinity,right=-Infinity,tail=Infinity,nose=-Infinity;
  const meshes=[];
  root.traverseVisible(node=>{
    // Omit luminous cards, transparent effects and the exhaust plume.
    // The clear sphere is load bearing. Its ground contact must remain
    // in the projected shadow when the tread rotates past the opening.
    if(!node.isMesh)return;
    if((node.material?.transparent||node.material?.depthWrite===false)&&node.parent!==model.orb)return;
    const g=node.geometry,xyz=g.attributes.position,p=new Float32Array(xyz.count*2);
    local.multiplyMatrices(inv,node.matrixWorld);
    for(let i=0;i<xyz.count;i++){
      q.fromBufferAttribute(xyz,i).applyMatrix4(local);
      p[i*2]=q.x;p[i*2+1]=q.z;
      left=Math.min(left,q.x);right=Math.max(right,q.x);
      tail=Math.min(tail,q.z);nose=Math.max(nose,q.z);
    }
    meshes.push({p,index:g.index?.array});
  });
  if(!meshes.length)return null;
  const x=(left+right)/2,z=(tail+nose)/2;
  // Leave transparent gutters even after the wide filter. Use a little
  // overscan to carry the soft shadow just beyond the sills and bumpers.
  const width=(right-left)*.57+.7,length=(nose-tail)*.548+.8;
  const mask=new Uint8Array(W*H);
  for(const {p,index} of meshes){
    for(let i=0;i<p.length;i+=2){
      p[i]=((p[i]-x)*.57/width+.5)*(W-1);
      p[i+1]=((p[i+1]-z)*.548/length+.5)*(H-1);
    }
    if(index){
      for(let i=0;i<index.length;i+=3)paint(mask,p,2*index[i],2*index[i+1],2*index[i+2]);
    }else for(let i=0;i<p.length;i+=6)paint(mask,p,i,i+2,i+4);
  }
  // The narrow ride-on has two open footwells next to a low battery tray.
  // A shorter penumbra keeps that tray shaded between the moving soles.
  const near=soften(mask,1),far=soften(mask,model.rider?5:6);
  for(let i=0;i<mask.length;i++)mask[i]=Math.round(.61*near[i]+.39*far[i]);
  const shape={x,z,width,length,mask};
  cache.set(root,shape);
  return shape;
}

export class FootprintAtlas{
  constructor(){
    this.map={value:null};this.step={value:1};
    this.shapes=new Map();
  }
  bind(player,fleet){
    const models=[player];
    if(fleet)for(const group of fleet.fleets??[fleet])models.push(group.source);
    this.shapes.clear();
    const stride=W*models.length,bytes=new Uint8Array(stride*H);
    models.forEach((model,slot)=>{
      if(!model)return;
      const shape=footprint(model);
      if(!shape)return;
      this.shapes.set(model,{...shape,slot});
      for(let j=0;j<H;j++)bytes.set(shape.mask.subarray(j*W,j*W+W),j*stride+slot*W);
    });
    this.map.value?.dispose();
    const texture=new T.DataTexture(bytes,stride,H,T.RedFormat);
    texture.minFilter=texture.magFilter=T.LinearFilter;
    texture.needsUpdate=true;
    this.map.value=texture;this.step.value=1/models.length;
  }
  dispose(){this.map.value?.dispose();this.shapes.clear();}
}
