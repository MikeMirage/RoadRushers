import * as T from 'three';
import {VEHICLES} from './game-catalog.js';
import {buildVehicle} from './vehicles.js';

const W=1650,H=975,w=1100,h=650;
const surface=(width=W,height=H)=>Object.assign(document.createElement('canvas'),{width,height});
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
renderer.setSize(W,H);renderer.setClearColor(0,0);
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
const cached=new Map();
function environment(warm){
 if(cached.has(warm))return cached.get(warm);
 const room=new T.Scene(),pmrem=new T.PMREMGenerator(renderer);
 function softbox(x,y,z,w,h,tint,energy){
   const lamp=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(energy),side:T.DoubleSide,toneMapped:false}));
   lamp.position.set(x,y,z);lamp.lookAt(0,0,0);room.add(lamp);
 }
 const edge=warm?0xffad4f:0x858eff;
 softbox(4,2,0,10,.24,0xdcecff,11);
 softbox(4,1.45,0,8,.11,0xe2ecff,6);
 softbox(4,-.9,0,8,.22,edge,2);
 softbox(-3,3,-2,7,1.2,edge,4);
 softbox(-3,1,2,7,.16,0xffffff,10);
 softbox(-.3,4,0,3,10,0xf5f9ff,2.4);
 softbox(1.9,4,0,.25,10,0xffffff,7);
 softbox(0,2,-5,7,.3,edge,12);
 softbox(0,2,5,6,.4,0xf8f5ff,7);
 const env=pmrem.fromScene(room,.009,.1,60);
 for(const o of room.children){o.material.dispose();o.geometry.dispose()}
 pmrem.dispose();cached.set(warm,env.texture);return env.texture;
}
function frame(car){
 const group=car.group;
 group.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(group,true);
 box.min.y=Math.min(...car.wheelSlots.map(wh=>wh.steer.getWorldPosition(new T.Vector3()).y-wh.radius));
 const center=box.getCenter(new T.Vector3()),sz=box.getSize(new T.Vector3());
 group.position.y-=box.min.y;group.updateMatrixWorld(true);
 const cam=new T.PerspectiveCamera(2*Math.atan(36*H/W/110)*180/Math.PI,W/H,.05,85);
 const t=45*Math.PI/180,aim=new T.Vector3(center.x,sz.y*.455,center.z);
 let d=sz.z*1.8,dx=0,dy=0;
 for(let n=0;n<5;n++){
   cam.position.set(aim.x+d*Math.sin(t),sz.y*.545,aim.z+d*Math.cos(t));cam.lookAt(aim);cam.updateMatrixWorld(true);
   const pv=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),p=new T.Vector3(),bounds=new T.Box3();
   group.traverseVisible(o=>{
     const a=o.geometry?.attributes?.position;if(!a||o.material?.opacity===0)return;
     const m=new T.Matrix4().multiplyMatrices(pv,o.matrixWorld);
     for(let i=0;i<a.count;i++)bounds.expandByPoint(p.fromBufferAttribute(a,i).applyMatrix4(m));
   });
   const {min,max}=bounds;
   dx=(min.x+max.x)*W/4;dy=H*(.03-(min.y+max.y)/4);
   d*=Math.max((max.x-min.x)/1.81,(max.y-min.y)/1.42);
 }
 cam.setViewOffset(W,H,dx,dy,W,H);
 const mirror=cam.clone();mirror.position.y*=-1;mirror.lookAt(aim.x,-aim.y,aim.z);mirror.setViewOffset(W,H,dx,-dy,W,H);
 mirror.updateMatrixWorld(true);
 return {cam,mirror};
}
function glow(g,x,y,rx,ry,color,angle=0){
 g.save();g.translate(x,y);g.rotate(angle);g.scale(rx,ry);
 const r=g.createRadialGradient(0,0,0,0,0,1);
 r.addColorStop(0,color);r.addColorStop(1,'transparent');g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore();
}
function cyclorama(g,warm){
 const bg=g.createLinearGradient(0,0,0,H);
 const ramp=warm?['#100e15','#281f21','#633c22','#292222','#121216','#07080c']:['#0a0b17','#20243d','#454574','#242636','#101017','#07070c'];
 [0,.30,.568,.68,.85,1].forEach((p,i)=>bg.addColorStop(p,ramp[i]));
 g.fillStyle=bg;g.fillRect(0,0,W,H);
 glow(g,.34*W,.39*H,.72*W,.64*H,warm?'#eb8b3e99':'#7376efae');
 glow(g,.7*W,.40*H,.55*W,.59*H,warm?'#ffc574a8':'#9890ff8c',-.26);
 glow(g,.59*W,.23*H,.64*W,.15*H,warm?'#ffb35385':'#8c8fff9a',-.49);
 glow(g,.81*W,.113*H,.52*W,.066*H,warm?'#ffdea64a':'#c1d0ff53',-.49);
 glow(g,.63*W,.55*H,.5*W,.26*H,warm?'#ffcc92be':'#b0bdffc6');
 glow(g,.65*W,.70*H,.62*W,.12*H,warm?'#fb994c5f':'#8493ec6b');
 glow(g,.11*W,.73*H,.4*W,.06*H,warm?'#ffd4a262':'#c0caff50');
 glow(g,.95*W,.73*H,.34*W,.04*H,'#fcffff26');
}
function silhouette(img){
 const pixels=img.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data;
 let l=W,r=0,t=H,b=0;
 for(let i=3;i<pixels.length;i+=4)if(pixels[i]>32){
   const p=i>>2,x=p%W,y=Math.floor(p/W);
   l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);b=Math.max(y,b);
 }
 return [l,t,r,b].map(v=>Math.round(v*w/W));
}
window.renderStudio=id=>{
 const warm=id==='gold992',carId=warm?'neun':id,vehicle=VEHICLES.find(v=>v.id===carId);
 if(!vehicle)throw Error('No existe '+id);
 const env=environment(warm),scene=new T.Scene();
 scene.environment=env;scene.environmentIntensity=.88;
 const light=(tint,power,x,y,z)=>{const l=new T.DirectionalLight(tint,power);l.position.set(x,y,z);scene.add(l)};
 light(0xfff8ef,2.24,2,5,4);light(warm?0xffb75b:0x9faeff,3.25,-3,3,-4);
 light(0xdee3ff,.63,5,1,-2);
 scene.add(new T.HemisphereLight(0xcfe3ff,0x362d50,.84));
 const skin=warm?'c992-racing-vektor':null;
 const car=buildVehicle(vehicle,{quality:'garage',previewKit:warm?{skin,engine:1,turbo:1}:{},environment:env});
 const paint=car.materials.paint,pre=paint.onBeforeCompile;
 paint.onBeforeCompile=function(shader,r){pre.call(this,shader,r);if(shader.uniforms.uCel)shader.uniforms.uCel.value.x=.21};
 Object.assign(paint,{metalness:.37,roughness:.24,clearcoatRoughness:.077,envMapIntensity:1.02});
 scene.add(car.group);
 const {cam,mirror}=frame(car);
 const floor=surface(),f=floor.getContext('2d');
 renderer.render(scene,mirror);
 f.save();f.translate(0,H);f.scale(1,-1);f.drawImage(renderer.domElement,0,0);f.restore();
 f.globalCompositeOperation='destination-in';
 const fade=f.createLinearGradient(0,H*.6,0,H);fade.addColorStop(0,'#ffffff94');fade.addColorStop(.45,'#ffffff63');fade.addColorStop(1,'#ffffff15');f.fillStyle=fade;f.fillRect(0,0,W,H);
 const photo=surface(),g=photo.getContext('2d');cyclorama(g,warm);
 renderer.render(scene,cam);
 const raw=surface(),rc=raw.getContext('2d',{willReadFrequently:true});rc.drawImage(renderer.domElement,0,0);
 const box=silhouette(raw),bottom=box[3]*H/h;
 glow(g,W*.51,bottom-H*.073,W*.58,H*.159,'#030307ee',-.046);
 g.save();g.filter='blur(3.2px)';g.drawImage(floor,0,0);g.restore();
 // La carrocería proyecta una sombra difusa sobre su propio reflejo.
 const contacts=[],corners=[];
 for(const wh of car.wheelSlots){
   const contact=wh.steer.getWorldPosition(new T.Vector3());contact.y=0;
   contact.x*=1.10;contact.z*=1.40;contact.project(cam);
   corners.push([(1+contact.x)*W/2,(1-contact.y)*H/2]);
 }
 g.save();g.filter='blur(21px)';g.fillStyle='#010207e4';g.beginPath();
 for(const i of [0,1,3,2])g.lineTo(...corners[i]);g.closePath();g.fill();g.restore();
 for(const wh of car.wheelSlots){
   const p=wh.steer.getWorldPosition(new T.Vector3()).setY(0).project(cam),x=(1+p.x)*W/2,y=(1-p.y)*H/2;
   glow(g,x,y-.005*H,.137*W,.031*H,'#010104f8');glow(g,x,y,.063*W,.012*H,'#010105fa');contacts.push([Math.round(x*w/W),Math.round(y*h/H)]);
 }
 g.drawImage(raw,0,0);
 const final=surface(w,h),ctx=final.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(photo,0,0,w,h);
 const result={id,carId,name:vehicle.name,chassis:car.group.userData.chassis,skin:car.kit?.skin||car.skin?.id||null,paint:'#'+paint.color.getHexString(),box,contacts,url:final.toDataURL('image/webp',.925)};
 car.dispose();return result;
};
