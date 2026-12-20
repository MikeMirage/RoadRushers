import * as T from 'three';
import {serviceOnModel,podium,serviceDuration} from './team-service.js';
import {preloadVehicles,buildVehicle} from './vehicles.js';
import {disposeVehicle} from './vehicle-modeler.js';

// Keep the racing renderer and its context. Render into a small offscreen
// target only during the reveal. The last frame remains as an ordinary
// canvas, including when a results tab is replaced or the player moves on.
export async function paintTeam(slot,renderer,{racers,vehicle,model,job,reduced=false,layout}){
  if(!slot?.isConnected||!renderer?.isWebGLRenderer)return;
  const alive=()=>slot.isConnected&&!slot.closest('dialog:not([open])')&&!slot.closest('#result-overlay.hidden');
  const canvas=document.createElement('canvas');
  const scene=new T.Scene(),width=vehicle?448:racers.length>1?418:235,height=240;
  const y=vehicle?.55:1.206,h=vehicle?4:2.85,w=h*width/height;
  const cam=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.03,40);
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  canvas.width=width;canvas.height=height;
  canvas.style.cssText='display:block;position:relative;max-width:100%;width:auto;height:100%;margin:auto;object-fit:contain;pointer-events:none';
  canvas.setAttribute('aria-hidden','true');
  const key=new T.DirectionalLight('#fff2d8',2.48),rim=new T.DirectionalLight('#aadeff',2.1);
  key.position.set(4,6,5);rim.position.set(-4,3,-2);
  scene.add(key,rim,new T.HemisphereLight(0xfffafa,0x8e82be,1.79));
  if(vehicle)cam.position.set(4.4,8,9);
  else cam.position.set(1.05,3,11);
  cam.lookAt(0,y,0);
  const teamOf=(model,base)=>({
    paint:model?.materials?.paint?.color||model?.customization?.color||base||'#176dc5',
    accent:model?.materials?.secondary?.color||model?.customization?.secondary||'#ffbb22',
    foil:model?.skin?.foil||model?.materials?.rims?.color||'#fdf5df',team:model?.skin?.team
  });
  let car,actors,banner,target,done=false;
  function close(){
    if(done)return;
    done=true;
    if(car)disposeVehicle(car);
    actors?.dispose();target?.dispose();
  }
  try{
    if(vehicle){
      await preloadVehicles(vehicle,'race');
      if(!alive())return;
      car=buildVehicle(vehicle);
      scene.add(car.group);
      const box=new T.Box3().setFromObject(car.group),size=box.getSize(new T.Vector3());
      const scale=4.04/Math.max(.1,size.z);
      car.group.scale.multiplyScalar(scale);
      const center=box.getCenter(new T.Vector3());
      car.group.position.sub(center.setY(box.min.y).multiplyScalar(scale));
      actors=serviceOnModel(car,job);
    }else{
      const profiles=racers.map(driver=>({...teamOf(driver.isPlayer?model:null,driver.color),number:driver.number}));
      actors=podium(profiles);
    }
    scene.add(actors.root);
    target=new T.WebGLRenderTarget(width,height,{samples:2});
    target.texture.colorSpace=T.SRGBColorSpace;
    const pixels=new Uint8Array(width*height*4),frame=ctx.createImageData(width,height);
    const clear=new T.Color();
    const lifetime=vehicle?serviceDuration:3.1;
    let first,prev=-100;
    function draw(now){
      if(done)return;
      if(!alive()||renderer.getContext().isContextLost()){close();return;}
      first??=now;
      if(now-prev<1000/26){requestAnimationFrame(draw);return;}
      prev=now;
      const t=reduced?1.85:Math.min((now-first)/1000,lifetime);
      const before=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),shadows=renderer.shadowMap.enabled;
      renderer.getClearColor(clear);
      try{
        actors.step(t);
        renderer.shadowMap.enabled=false;
        renderer.setRenderTarget(target);renderer.setClearColor(0,0);
        renderer.render(scene,cam);
        renderer.readRenderTargetPixels(target,0,0,width,height,pixels);
        for(let row=0;row<height;row++)frame.data.set(pixels.subarray(row*width*4,(row+1)*width*4),(height-1-row)*width*4);
        ctx.putImageData(frame,0,0);
        if(!banner){
          if(layout==='result'){
            banner=document.createElement('div');
            banner.style.cssText='display:flex;align-items:center;justify-content:space-evenly;gap:6px;min-height:80px;margin-bottom:7px;background:linear-gradient(112deg,#263354,#101325);border-radius:13px;padding:4px 10px;color:#fff';
            const title=document.createElement('strong');
            title.style.cssText='font-size:15px;line-height:1.2;text-align:left;overflow-wrap:anywhere';
            title.textContent=racers[0].isPlayer?'¡Victoria!':'Ganador · '+racers[0].name;
            canvas.style.cssText+=';height:clamp(70px,11vh,110px);max-width:54%;margin:0';
            banner.append(title,canvas);
            slot.prepend(banner);
          }else{
            banner=canvas;
            const icon=slot.querySelector('.prl-fx-object'),fallback=slot.parentNode.querySelector('.celebration-car');
            if(icon)icon.style.visibility='hidden';
            if(fallback)fallback.style.display='none';
            canvas.style.zIndex=2;
            slot.style.height=vehicle?'clamp(96px,20vh,165px)':'clamp(108px,18vh,158px)';
            slot.hidden=false;slot.append(canvas);
          }
        }
      }catch(error){
        close();console.warn('Vista del equipo no disponible',error);return;
      }finally{
        renderer.setRenderTarget(before);renderer.setClearColor(clear,alpha);renderer.shadowMap.enabled=shadows;
      }
      if(t>=lifetime||reduced)close();
      else requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }catch(error){close();throw error;}
}
