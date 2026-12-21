import * as T from 'three';

// Bake a seamless tile of irregular fieldstones once. The nearest two
// centres give the chiselled edge and the deep dry joint between stones.
let surface;
function fieldstones(n){
  const pixels=new Uint8Array(n*n*4),cols=11,rows=14;
  const cells=Array.from({length:cols*rows},(_,i)=>{
    const a=i*83.76;
    return [.48+.31*Math.cos(a),.5+.35*Math.sin(a*2.57),.81+.27*Math.sin(a*.71)];
  });
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=cols*i/n,y=rows*j/n;
    let near=10,next=10,value=1,dy=0;
    for(let b=Math.floor(y)-1;b<=Math.floor(y)+1;b++)for(let a=Math.floor(x)-1;a<=Math.floor(x)+1;a++){
      const [u,v,g]=cells[(a+cols)%cols+cols*((b+rows)%rows)];
      const dx=x-a-u,dz=y-b-v,r=dx*dx+dz*dz;
      if(r<near){next=near;near=r;dy=dz;value=g;}
      else if(r<next)next=r;
    }
    const noise=Math.sin(6.32*i-2.65*j)*Math.sin(1.27*i+.91*j);
    const joint=next-near+.034*noise+.021*Math.cos(1.24*i+j*.1);
    const relief=joint<.086?.39:joint<.19?(dy>0?1.41:.66):1;
    const c=185*value*(relief+.12*dy+.067*noise);
    const k=(i+j*n)*4;
    pixels[k]=Math.min(255,c);pixels[k+1]=Math.min(255,c+7);
    pixels[k+2]=Math.min(255,c+12);pixels[k+3]=255;
  }
  return pixels;
}

export function dryStone({instanced=true}={}){
  const n=256;
  const map=new T.DataTexture(surface??=fieldstones(n),n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=4;map.generateMipmaps=true;map.needsUpdate=true;
  const mat=new T.MeshLambertMaterial({map});
  mat.addEventListener('dispose',()=>map.dispose());
  if(!instanced)return mat;
  mat.customProgramCacheKey=()=>'tramuntana-marges';
  mat.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec3 dim=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 v=dim*position;
      vec2 face=vec2(mix(v.z,v.x,abs(normal.z)),mix(v.y,v.x,abs(normal.y)));
      vMapUv=face/vec2(4.57,3.62)+instanceMatrix[3].xz*.17;
    `);
  };
  return mat;
}
