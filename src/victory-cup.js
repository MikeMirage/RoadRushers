import * as T from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
// Height derived from the crest silhouette and its internal boundaries.
// Only tangent-space normals are sampled by the metal. No colour, decal or extra mesh.
function stamp(img){
 const n=512,cv=document.createElement('canvas')
 cv.width=cv.height=n
 const ctx=cv.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(img,24,24,n-48,n-48)
 const src=ctx.getImageData(0,0,n,n).data
 const field=new Float32Array(n*n),temp=field.slice()
 for(let i=0;i<field.length;i++){
  const k=4*i,luma=(src[k]*.28+src[k+1]*.57+src[k+2]*.15)/255
  field[i]=(src[k+3]/255)*(8+Math.min(1,Math.max(0,(luma-.12)*1.4))*6)
 }
 // Smooth the relief before differentiation to retain broad bevels at thumbnail size.
 for(let pass=0;pass<3;pass++){
   for(const [src,dst,d] of [[field,temp,1],[temp,field,n]]){
    for(let i=n*5;i<field.length-n*5;i++){
      let sum=0
      for(let t=-4;t<=4;t++)sum+=src[i+t*d]
      dst[i]=sum/9
    }
   }
 }
 const out=ctx.createImageData(n,n)
 for(let i=0;i<field.length;i++){
   const x=(field[i-1]-field[i+1])*.9||0,y=(field[i+n]-field[i-n])*.9||0
   const scale=127.5/Math.hypot(x,y,1)
   out.data[i*4]=128+x*scale;out.data[i*4+1]=128+y*scale
   out.data[i*4+2]=128+scale;out.data[i*4+3]=255
 }
 ctx.putImageData(out,0,0)
 const normal=new T.CanvasTexture(cv)
 normal.anisotropy=4
 return normal
}
function emboss(mesh,map,width,height,centre){
 const material=mesh.material.clone()
 material.normalMap=map
 material.normalScale.set(.9,.9)
 mesh.material=material
 const {position,uv}=mesh.geometry.attributes
 for(let i=0;i<uv.count;i++){
   const a=(uv.getX(i)-.5)*Math.PI*2
   uv.setXY(i,.5+a*26/width,.5+(position.getY(i)-centre)/height)
 }
}

// Continuous turned profiles. The upper classes cut a swept rim into the bowl.
// Use a single uninterrupted front surface for the competition's normal map.
export function cupGeometry(tier){
  const profiles=[
    [[0,-42],[22,-42],[23,-40],[22,-35],[18,-33],[12,-32],[7,-29],[5,-25],[5,-12],
      [8,-9],[17,-5],[24,2],[29,13],[31,26],[32,35],[33,37],[32,39],[30,39],[29,36],[27,18],[21,6],[12,0],[0,-2]],
    [[0,-45],[23,-45],[24,-44],[24,-39],[21,-37],[15,-36],[9,-31],[6,-20],[7,-14],
      [12,-8],[19,-4],[26,2],[29,12],[31,23],[34,35],[35,39],[34,41],[31,41],[30,39],[27,19],[23,7],[16,2],[0,-1]],
    [[0,-47],[26,-47],[27,-45],[26,-39],[21,-37],[14,-35],[10,-30],[8,-24],[10,-18],
      [15,-11],[23,-5],[29,3],[32,16],[33,24],[37,34],[40,40],[40,42],[37,42],[36,40],[30,21],[24,7],[15,0],[0,-4]]
  ];
  const geo=new T.LatheGeometry(profiles[tier].map(p=>new T.Vector2(...p)),144,-Math.PI);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=Math.atan2(p.getX(i),p.getZ(i)),y=p.getY(i);
    const depth=Math.max(0,Math.min(1,(y-19)/16));
    const cut=tier===1?9*Math.sin(a):tier===2?6-12*Math.cos(2*a+.35):0;
    p.setY(i,y+cut*depth);
    if(tier===2&&y>-37&&y<3){
      const flute=1+.055*Math.sin(16*a+y*.23)*Math.sin(Math.PI*(y+37)/40);
      p.setX(i,p.getX(i)*flute);p.setZ(i,p.getZ(i)*flute);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

export function mountCup(host,art,tier,reduced){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setSize(420,420,false);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-56,56,56,-56,.1,500);
  camera.position.set(0,28,250);camera.lookAt(0,3,0);
  const room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
  const env=pmrem.fromScene(room,.025,0.1,100,{size:64});
  room.dispose();pmrem.dispose();
  scene.environment=env.texture;scene.environmentIntensity=.57;
  const key=new T.DirectionalLight(0xfff3de,2.55);key.position.set(-7,5,2.2);
  const edge=new T.DirectionalLight(0xcceaff,1.6);edge.position.set(6,3,-2);
  const strip=new T.DirectionalLight(0xfffcf2,1.25);strip.position.set(4,-1,3);
  const metal=new T.MeshStandardMaterial({color:tier===1?0xafd7ec:0xffb327,metalness:.83,roughness:.25,side:T.DoubleSide});
  const cup=new T.Mesh(cupGeometry(tier),metal);
  const normal=stamp(art);
  emboss(cup,normal,48,40,16);
  metal.dispose();
  const base=new T.Mesh(new T.CylinderGeometry(22+tier*2,23+tier*2,5,96),
    new T.MeshStandardMaterial({color:0x101932,metalness:.62,roughness:.25}));
  base.position.y=[-38,-41,-43][tier];cup.add(base);
  scene.add(cup,key,edge,strip,new T.HemisphereLight(0xfffaff,0x8060a2,.21));
  let raf=0,then=-Infinity;
  const start=performance.now();
  function render(now){
    const still=host.hasAttribute('data-still')||reduced.matches;
    if(!still)raf=requestAnimationFrame(render);
    if(now-then<33&&!still)return;
    then=now;
    const t=still?0:(now-start)/1000;
    cup.rotation.y=.09+.24*Math.sin(t*1.7);
    key.position.x=-7+3*Math.sin(t*1.7);
    renderer.render(scene,camera);
  }
  const refresh=()=>{cancelAnimationFrame(raf);then=-Infinity;render(performance.now());};
  refresh();
  host.append(renderer.domElement);host.classList.add('live');
  reduced.addEventListener('change',refresh);
  return ()=>{
    cancelAnimationFrame(raf);reduced.removeEventListener('change',refresh);
    for(const mesh of [cup,base]){mesh.geometry.dispose();mesh.material.dispose();}
    normal.dispose();env.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
  };
}
