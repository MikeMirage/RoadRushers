import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {VEHICLES} from './game-catalog.js';
import {buildVehicle} from './vehicles.js';

window.s15=async function(){
 const D=256,H=768;
 const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const rect=ctx=>{
   const d=ctx.canvas.width,data=ctx.getImageData(0,0,d,d).data;
   let l=d,t=d,r=-1,b=-1;
   for(let i=3;i<data.length;i+=4){
     if(!data[i])continue;
     const j=i>>2,x=j%d,y=Math.floor(j/d);
     l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
   }
   if(l<1||t<1||r>=d-1||b>=d-1||r<l)throw Error('Recorte o imagen vacía '+[l,t,r,b]);
   return {l,t,r,b,w:r-l+1,h:b-t+1,cx:(l+r+1)/2,cy:(t+b+1)/2};
 };
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(H,H);renderer.setClearColor(0,0);
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
 const studio=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer),env=pmrem.fromScene(studio,.045);
 studio.dispose();pmrem.dispose();
 const scene=new T.Scene();
 scene.environment=env.texture;scene.environmentIntensity=.58;
 const key=new T.DirectionalLight(0xfff4dc,2.35),rim=new T.DirectionalLight(0x93caff,2.15);
 key.position.set(-3,6,5);rim.position.set(4,3,-5);
 scene.add(new T.HemisphereLight(0xfffcfc,0x8582b4,1.5),key,rim);
 const v=VEHICLES.find(v=>v.id==='fairwind');
 const car=buildVehicle(v,{quality:'garage',previewKit:{},environment:env.texture});
 if(car.group.userData.chassis!=='s15')throw Error('Modelo inesperado');
 scene.add(car.group);
 const el=32*Math.PI/180;
 const cam=new T.OrthographicCamera(-3,3,3,-3,.01,50);
 cam.position.set(0,.5+10*Math.sin(el),10*Math.cos(el));cam.lookAt(0,.5,0);
 const shots=[];
 let crop=0;
 for(let angle=-60;angle<=60;angle+=6){
   car.group.rotation.y=Math.PI-angle*Math.PI/180;
   renderer.render(scene,cam);
   const big=canvas(H,H),ctx=big.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(renderer.domElement,0,0);
   const box=rect(ctx);
   shots.push({big,box,angle,axis:new T.Vector3(0,0,1).applyQuaternion(car.group.quaternion)});
   crop=Math.max(crop,box.w,box.h);
 }
 crop=490; // Escala idéntica a la vista original, misma ventana sobre el render de 768 px.
 const sheet=canvas(7*176,3*195),sc=sheet.getContext('2d');
 const urls=[],metrics=[];
 for(const [i,{big,box,angle,axis}] of shots.entries()){
   const tile=canvas(D,D),tc=tile.getContext('2d');
   tc.imageSmoothingEnabled=true;tc.imageSmoothingQuality='high';
   tc.drawImage(big,box.cx-crop/2,box.cy-crop/2,crop,crop,0,0,D,D);
   const url=tile.toDataURL('image/webp',.955);
   const image=new Image();image.src=url;await image.decode();
   tc.clearRect(0,0,D,D);tc.drawImage(image,0,0);
   const qa=rect(tc);metrics.push({angle,...qa,forwardX:axis.x,forwardZ:axis.z});urls.push(url);
   const x=(i%7)*176,y=Math.floor(i/7)*195;
   sc.fillStyle=i%2?'#172339':'#486281';sc.fillRect(x,y,176,195);
   sc.drawImage(image,x,y,176,176);sc.fillStyle='#fff';sc.font='bold 14px system-ui';
   sc.textAlign='center';sc.fillText(angle+'°',x+88,y+187);
 }
 const result={orientation:"rear",elevation:32,urls,sheet:sheet.toDataURL('image/png'),metrics,car:v.name,paint:'#'+car.materials.paint.color.getHexString(),crop,D,H};
 car.dispose();env.dispose();renderer.dispose();
 return result;
};
