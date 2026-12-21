import * as T from 'three';
import {VEHICLES} from './game-catalog.js';
import {buildVehicle} from './vehicles.js';

import {poses,paintedAngles} from './car-shots.js';
// Offline photographs and personal garage finishes share the optical setup.
// Created on demand, never at module import. Keep the race renderer untouched.
export function createStudio({hd=false,live=false}={}){
  const scale=hd?2:live?2/3:1;
  const w=hd?902:live?492:328,h=hd?545:live?297:198,W=984*scale,H=594*scale;
  const surface=(width=W,height=H)=>Object.assign(document.createElement('canvas'),{width,height});
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(W,H);renderer.setClearColor(0,0);
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
  function environment(){
   const room=new T.Scene(),pmrem=new T.PMREMGenerator(renderer);
   function softbox(x,y,z,w,h,tint,energy){
     const lamp=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(energy),side:T.DoubleSide,toneMapped:false}));
     lamp.position.set(x,y,z);lamp.lookAt(0,0,0);room.add(lamp);
   }
   const edge=0x858eff;
   softbox(4,2,0,10,.24,0xdcecff,11);
   softbox(4,1.45,0,8,.11,0xe2ecff,6);
   softbox(4,-.9,0,8,.22,edge,2);
   softbox(-4,1.65,0,10,.24,0xfff8ec,10);
   softbox(-4,-.9,0,8,.17,edge,2.4);
   softbox(-3,3,-2,7,1.2,edge,4);
   softbox(-3,1,2,7,.16,0xffffff,10);
   softbox(-.3,4,0,3,10,0xf5f9ff,2.4);
   softbox(1.9,4,0,.25,10,0xffffff,7);
   softbox(0,2,-5,7,.3,edge,12);
   softbox(0,2,5,6,.4,0xf8f5ff,7);
   const env=pmrem.fromScene(room,.009,.1,60);
   for(const o of room.children){o.material.dispose();o.geometry.dispose()}
   pmrem.dispose();return env;
  }
  function glow(g,x,y,rx,ry,color,angle=0){
   g.save();g.translate(x,y);g.rotate(angle);g.scale(rx,ry);
   const r=g.createRadialGradient(0,0,0,0,0,1);
   r.addColorStop(0,color);r.addColorStop(1,'transparent');g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore();
  }

  const rad=Math.PI/180;
  function frame(car,aim,pose){
   const [yaw,elevation,roll,lens,steer]=poses[pose];
   for(const wh of car.wheelSlots)if(wh.front)wh.steer.rotation.y=steer*rad;
   car.group.updateMatrixWorld(true);
   const cam=new T.PerspectiveCamera(2*Math.atan(18*198/328/lens)/rad,328/198,.025,120);
   const eye=new T.Vector3().setFromSphericalCoords(1,Math.PI*.5-elevation*rad,yaw*rad);
   cam.position.copy(aim).add(eye);cam.lookAt(aim);cam.rotateZ(roll*rad);cam.updateMatrixWorld(true);
   // Para cada vértice calculamos la distancia mínima de cámara que deja un margen.
   const px=cam.projectionMatrix.elements[0]/.91,py=cam.projectionMatrix.elements[5]/.91;
   let dist=0;
   const mat=new T.Matrix4(),p=new T.Vector3();
   car.group.traverseVisible(o=>{
     const a=o.geometry?.attributes?.position;if(!a||o.material?.opacity===0)return;
     mat.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld);
     for(let i=0;i<a.count;i++){
       p.fromBufferAttribute(a,i).applyMatrix4(mat);
       dist=Math.max(dist,1+p.z+Math.max(Math.abs(p.x)*px,Math.abs(p.y)*py));
     }
   });
   cam.position.copy(aim).addScaledVector(eye,dist);cam.updateMatrixWorld(true);
   return cam;
  }
  function bounds(ctx){
   const {width:a,height:b}=ctx.canvas,pixels=ctx.getImageData(0,0,a,b).data;
   let l=a,r=-1,t=b,d=-1;let n=0;
   for(let i=3;i<pixels.length;i+=4)if(pixels[i]){
     const p=i>>2,x=p%a,y=Math.floor(p/a);
     l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);d=Math.max(y,d);n++;
   }
   return {l,r,t,d,cx:(l+r+1)/2,cy:(t+d+1)/2,width:r-l+1,height:d-t+1,count:n,border:Math.min(l,t,a-r-1,b-d-1)};
  }
  const raw=surface().getContext('2d',{willReadFrequently:true});
  const tile=surface(w,h).getContext('2d',{willReadFrequently:true});
  const composite=surface().getContext('2d');
  function shade(ctx,car,cam,roll){
   const floor=car.wheelSlots.map(wh=>{
     const contact=wh.steer.getWorldPosition(new T.Vector3());
     contact.y=0;contact.project(cam);
     return [(1+contact.x)*W/2,(1-contact.y)*H/2];
   });
   const cx=floor.reduce((s,p)=>s+p[0],0)/floor.length,cy=floor.reduce((s,p)=>s+p[1],0)/floor.length;
   floor.sort((a,b)=>Math.atan2(a[1]-cy,a[0]-cx)-Math.atan2(b[1]-cy,b[0]-cx));
   ctx.save();ctx.filter=`blur(${11*scale}px)`;ctx.fillStyle='#020309b8';ctx.beginPath();
   for(const [x,y] of floor)ctx.lineTo(cx+(x-cx)*1.17,cy+(y-cy)*1.24);
   ctx.closePath();ctx.fill();ctx.restore();
   for(const [x,y] of floor)glow(ctx,x,y,W*.086,H*.024,'#01010ae8',roll*rad);
  }
  function shot(car,aim,pose,masks){
   const [yaw,elev,roll]=poses[pose],cam=frame(car,aim,pose),s=Math.sign(yaw),z=Math.abs(yaw)>90?-1:1;
   key.position.set(2*s,5,4*z);fill.position.set(5*s,1,-2*z);rim.position.set(-3*s,3,-4*z);
   renderer.render(scene,cam);raw.clearRect(0,0,W,H);raw.drawImage(renderer.domElement,0,0);
   const b=bounds(raw);
   if(b.count<100||b.border<=1)throw Error('Silueta original recortada en '+pose);
   const k=Math.min(314/b.width,182/b.height)*w/328,x=w/2-k*b.cx,y=h/2-w/328-k*b.cy;
   composite.clearRect(0,0,W,H);shade(composite,car,cam,roll);
   tile.clearRect(0,0,w,h);tile.imageSmoothingEnabled=true;tile.imageSmoothingQuality='high';
   tile.drawImage(composite.canvas,x,y,k*W,k*H);
   // Difuminamos solo la sombra del suelo en los extremos del recuadro.
   tile.globalCompositeOperation='destination-in';
   for(const [a,b] of [[w,0],[0,h]]){
     const grad=tile.createLinearGradient(0,0,a,b),L=a+b;
     for(const [pos,color] of [[0,'#0000'],[3/L,'#0000'],[10/L,'#000'],[1-10/L,'#000'],[1-3/L,'#0000'],[1,'#0000']])grad.addColorStop(pos<.5?pos*w/328:1-(1-pos)*w/328,color);
     tile.fillStyle=grad;tile.fillRect(0,0,w,h);
   }
   tile.globalCompositeOperation='source-over';tile.drawImage(raw.canvas,x,y,k*W,k*H);
   const qa=bounds(tile);
   if(qa.border<=1)throw Error('Silueta final recortada en '+pose);
   const url=tile.canvas.toDataURL('image/webp',hd?.945:.925);
   if(!masks||!paintedAngles.includes(pose))return {pose,url};
   // Same lens, wheel angle, lighting and crop. Vary only the paint, so the
   // resulting mask leaves decals, reflections, glass and rims untouched.
   const paint=car.materials.paint,original=paint.color.clone();
   function pass(c){
     paint.color.setHex(c);renderer.render(scene,cam);
     tile.clearRect(0,0,w,h);tile.drawImage(renderer.domElement,x,y,k*W,k*H);
     return tile.getImageData(0,0,w,h);
   }
   const dark=pass(0).data,light=pass(0xffffff);
   paint.color.copy(original);
   let total=0;
   for(let i=0;i<dark.length;i+=4){
     const data=light.data;
     const span=Math.max(data[i]-dark[i],data[i+1]-dark[i+1],data[i+2]-dark[i+2]);
     data[i+3]*=Math.min(1,span/190);
     total+=data[i+3];data[i]=data[i+1]=data[i+2]=255;
   }
   if(total<255*100)throw Error('Empty paint mask for '+pose);
   tile.putImageData(light,0,0);
   // Supporting cars occupy less than half the field. A smaller mask is
   // sufficient for these angles, without downsampling the actual car.
   let mask=tile.canvas;
   if(pose!=='portada'&&pose!=='ataque'){
     mask=surface(w/2,h/2);
     mask.getContext('2d').drawImage(tile.canvas,0,0,mask.width,mask.height);
   }
   return {pose,url,mask:mask.toDataURL('image/webp',.9)};
  }
  const scene=new T.Scene(),key=new T.DirectionalLight(0xfff8ef,2.24),rim=new T.DirectionalLight(0x9faeff,3.25),fill=new T.DirectionalLight(0xdee3ff,.67);
  scene.environmentIntensity=.88;
  scene.add(key,rim,fill,new T.HemisphereLight(0xcfe3ff,0x463556,.89));
  const room=environment();
  scene.environment=room.texture;
  function photograph(id,angles,{factory=false,masks=false}={}){
   const vehicle=VEHICLES.find(v=>v.id===id);
   if(!vehicle)throw Error('No existe '+id);
   const car=buildVehicle(vehicle,{quality:'garage',previewKit:factory?{}:undefined,environment:scene.environment});
   try{
     const paint=car.materials.paint,pre=paint.onBeforeCompile;
     paint.onBeforeCompile=function(shader,r){pre.call(this,shader,r);if(shader.uniforms.uCel)shader.uniforms.uCel.value.x=.21};
     Object.assign(paint,{metalness:.37,roughness:.24,clearcoatRoughness:.077,envMapIntensity:1.02});
     scene.add(car.group);car.group.updateMatrixWorld(true);
     const box=new T.Box3().setFromObject(car.group,true);
     box.min.y=Math.min(...car.wheelSlots.map(wh=>wh.steer.getWorldPosition(new T.Vector3()).y-wh.radius));
     car.group.position.y-=box.min.y;car.group.updateMatrixWorld(true);
     const aim=box.getCenter(new T.Vector3());aim.y=(box.max.y-box.min.y)*.45;
     return angles.map(pose=>shot(car,aim,pose,masks));
   }finally{car.dispose()}
  }
  return {photograph,dispose(){
    room.dispose();renderer.dispose();renderer.forceContextLoss();
  }};
}
