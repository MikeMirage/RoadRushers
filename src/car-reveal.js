import * as T from 'three';
import {driftingCar,canvasLogo,lightsOn,traceStart,closeUp,slideStart,parked} from './drift-reveal.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {buildVehicle} from './vehicles.js';
import {modelName} from './driver-journey.js';
import {garageScore,vehicleOrigin,ORIGINS} from './vehicle-regulations.js';
import {parts,gain,scoreLabel} from './car-progression.js';
import {workshopThumb} from './workshop-thumbs.js';
import {prepareCelebration} from './reveal-audio.js';
import {revealEngine} from './reveal-engine.js';
import {packSound} from './pack-sound.js';

const clamp=x=>Math.max(0,Math.min(x,1));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const V=(...args)=>new T.Vector3(...args);
const tau=Math.PI*2;


// Find the foremost pair of actual headlight lenses in the fitted model.
// The flares are in world space so the reflection follows the camera move.
function optics(model,lens){
  const lamps=[new T.Box3(),new T.Box3()],v=V();
  model.traverseVisible(o=>{
    if(!o.isMesh||o.material!==lens)return;
    const pos=o.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
      if(v.z>1)lamps[Number(v.x>0)].expandByPoint(v);
    }
  });
  const image=document.createElement('canvas');
  image.width=image.height=256;
  const ctx=image.getContext('2d');
  const glint=(y,stops)=>{
    ctx.save();ctx.translate(128,128);ctx.scale(1,y);
    const gradient=ctx.createRadialGradient(0,0,0,0,0,128);
    for(const [t,c] of stops)gradient.addColorStop(t,c);
    ctx.fillStyle=gradient;ctx.fillRect(-128,-128,256,256);ctx.restore();
  };
  glint(1,[[0,'white'],[.06,'#ffffffea'],[.26,'#8ddfff69'],[1,'#1667ff00']]);
  glint(.036,[[0,'white'],[.27,'#a7ebffbd'],[1,'#009dff00']]);
  const map=new T.CanvasTexture(image);
  const material=new T.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest:false,
    blending:T.AdditiveBlending,toneMapped:false});
  const lights=new T.Group();
  for(const box of lamps){
    if(box.isEmpty())continue;
    const spot=new T.Sprite(material);
    box.getCenter(spot.position);spot.position.z=box.max.z;
    spot.renderOrder=5;
    lights.add(spot);
  }
  return {lights,set(intensity){
    lights.visible=intensity>.001;
    material.opacity=Math.min(intensity,1);
    for(const spot of lights.children)spot.scale.setScalar(.7+intensity*1.28);
  },dispose(){material.dispose();map.dispose();}};
}


function fireworks(canvas){
  const c=canvas.getContext('2d');
  if(!c)return ()=>{};
  const bursts=[[.12,.38,0],[.82,.30,.22],[.48,.36,.58],[.94,.44,.82],[.21,.31,1.06],[.71,.35,1.43]];
  const colors=['#ffbe47','#67e7ff','#fff6bf','#ff4868'];
  return t=>{
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(canvas.width!==w*2||canvas.height!==h*2){canvas.width=w*2;canvas.height=h*2;c.setTransform(2,0,0,2,0,0);}
    c.clearRect(0,0,w,h);
    c.globalCompositeOperation='lighter';
    bursts.forEach(([x,y,start],i)=>{
      const p=(t-start)/1.32;
      if(p<=0||p>=1)return;
      c.strokeStyle=colors[i%4];
      for(let j=0;j<84;j++){
        const a=tau*j/84+.31*i,d=(.58+.42*Math.sin(83*j+i)**2)*Math.min(w,h)*.3;
        c.globalAlpha=(1-p)**1.16*(.72+.28*Math.cos(j+34*p));
        c.lineWidth=j%3?1.6:3.1;
        c.beginPath();
        for(let k=0;k<2;k++){
          const f=Math.max(0,p-k*.088),r=d*(1-Math.exp(-4*f));
          c.lineTo(x*w+r*Math.cos(a),y*h+Math.sin(a)*r+90*f*f);
        }
        c.stroke();
      }
    });
  };
}

function studio(view,vehicle,host,unlock){
  const renderer=view.renderer,canvas=renderer.domElement;
  const oldStyle=canvas.style.cssText,oldRatio=renderer.getPixelRatio(),oldSize=renderer.getSize(new T.Vector2()),oldParent=canvas.parentNode;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.04,360);
  scene.environment=view.scene.environment;
  const car=buildVehicle(vehicle,{quality:'garage',environment:scene.environment});
  const model=car.group;
  scene.add(model);model.updateMatrixWorld(true);
  const box=new T.Box3(),part=new T.Box3();
  model.traverseVisible(o=>{
    if(!o.isMesh||o.material.isShaderMaterial)return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    box.union(part.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
  });
  const center=box.getCenter(V()),size=box.getSize(V());
  const fit=3.6/Math.max(size.x,size.z);
  model.scale.multiplyScalar(fit);
  model.position.set(-center.x,-box.min.y,-center.z).multiplyScalar(fit);
  model.updateMatrixWorld(true);
  const {x:w,y:h,z:l}=size.multiplyScalar(fit);

  const floor=new Reflector(new T.PlaneGeometry(44,44),{textureWidth:512,textureHeight:768,multisample:0,color:0x929ab5,clipBias:.002});
  // Only the reflected model is opaque in the target. Fade out the mirror
  // plane itself to avoid a hard horizon across the workshop backdrop.
  floor.material.transparent=true;
  floor.material.fragmentShader=floor.material.fragmentShader.replace('color ), 1.0 );','color ), base.a*.42 );');
  floor.rotation.x=-Math.PI/2;floor.position.y=-.023;scene.add(floor);
  const rim=new T.DirectionalLight(0x97cfff,4),key=new T.DirectionalLight(0xffefdf,2);
  const fill=new T.HemisphereLight(0xf2f6ff,0x495584,1.4);
  const scan=new T.PointLight(unlock?0xb3ddff:0xffc550,3,5);
  scene.add(rim,key,fill,scan);
  rim.position.set(-2,2,-3);key.position.set(3,4,2);
  const lens=car.materials.headlights;
  const flares=unlock?optics(model,lens):null;
  const drift=unlock?driftingCar(scene,car,flares.lights.children.map(l=>l.position)):null;
  if(flares)drift.rig.add(flares.lights);
  const blackout={value:0},ignited={value:0};
  // The travelling light uses world coordinates so adjacent panels catch
  // the same highlight, without changing the paint or the workshop mesh.
  const beam={value:-6},materials=new Set();
  model.traverse(o=>{
    if(!o.isMesh)return;
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(materials.has(m)||!m.isMeshStandardMaterial)continue;
      materials.add(m);
      const before=m.onBeforeCompile,cache=m.customProgramCacheKey();
      m.customProgramCacheKey=()=>cache+'-delivery-'+unlock;
      m.onBeforeCompile=function(shader,r){
        before.call(this,shader,r);
        shader.uniforms.prlBeam=beam;
        shader.uniforms.prlBlackout=blackout;
        if(drift){
          shader.uniforms.prlLocal=drift.local;
          shader.uniforms.prlPeel=drift.peel;
        }
        shader.uniforms.prlLit=ignited;
        shader.vertexShader='uniform mat4 prlLocal; varying vec3 prlPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          prlPos=(${unlock?'prlLocal*':''}modelMatrix*vec4(transformed,1.)).xyz;
          #include <project_vertex>`);
        shader.fragmentShader='uniform float prlBlackout, prlLit, prlBeam, prlPeel; varying vec3 prlPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          float d=abs(${unlock?'prlPos.x+prlPos.y*.55+prlPos.z*.19':'prlPos.z+prlPos.y*.48'}-prlBeam);
          float glow=exp(-d*16.)+.66*exp(-d*96.);
          outgoingLight+=${unlock?'vec3(.51,.76,1.)':'vec3(1.,.53,.042)'}*glow*${unlock?'1.3':'4.2'};
          ${unlock?`
          // Steep, grazing reflections trace only the outer contours before ignition.
          float edge=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);
          float sky=smoothstep(-.25,.55,normal.y);
          vec3 shadow=vec3(.001,.002,.006)+vec3(.24,.65,1.)*
            (edge*(.06+sky*.85)+.006*pow(sky,8.)+.7*glow);
          shadow+=vec3(.73,.86,1.)*min(.14,dot(outgoingLight,vec3(.2,.7,.1))*.032);
          ${m===lens?'shadow+=vec3(.83,.96,1.)*prlLit;':''}
          float release=prlPeel-(1.8-prlPos.z)*.59;
          float mask=prlBlackout*(1.-smoothstep(-.06,.06,release));
          outgoingLight=mix(outgoingLight,shadow,mask);
          outgoingLight+=vec3(.42,.76,1.)*exp(-abs(release)*38.)*.57;`:''}
          #include <opaque_fragment>`);
      };
    }
  });
  // Tiny elongated softboxes moving along the paintwork.
  const strip=new T.DirectionalLight(0xebf7ff,1);
  scene.add(strip);
  const power=lens?.emissiveIntensity||1;
  const wheel=car.frontWheels?.[0]?.getWorldPosition(V());
  const axle=wheel?V(Math.abs(wheel.x),wheel.y,wheel.z):V(w*.44,h*.24,l*.31);
  const wheelRadius=car.wheelRadius*fit;
  host.append(canvas);
  let width,height;
  function draw(time){
    if(width!==host.clientWidth||height!==host.clientHeight){
      width=host.clientWidth;height=host.clientHeight;
      if(!width||!height)return;
      renderer.setPixelRatio(Math.min(1.65,devicePixelRatio));renderer.setSize(width,height);
      camera.aspect=width/height;camera.updateProjectionMatrix();
    }
    const t=Math.max(0,time),wide=unlock?parked:1.38;
    const done=t>=wide,light=smooth((t-wide)/.46);
    const entry=t-lightsOn,tracing=unlock&&t>=traceStart&&t<closeUp;
    const intro=unlock&&t<traceStart;
    const on=smooth(entry/.09),flare=on*(1-smooth((entry-.1)/.48));
    const lightUp=unlock?smooth((t-closeUp+.12)/.46):light;
    blackout.value=unlock?1:0;
    ignited.value=on;
    beam.value=unlock?(intro?-6:t<wide?1.8-(t-closeUp)*1.22:5):
      done?2.8-smooth((t-wide)/1.24)*5.6:2.9-t*3;
    flares?.set(intro?flare*.75+on*.64:tracing?.26:t<slideStart?0:.32+.53*(1-smooth((t-slideStart)/.73)));
    floor.visible=unlock?t>=slideStart:done;
    scene.environmentIntensity=.11+lightUp*.57;
    fill.intensity=.14+lightUp*1.45;
    key.intensity=.21+lightUp*3.9;
    rim.intensity=3.6+lightUp*1.5;
    if(lens)lens.emissiveIntensity=power*(unlock?on*3.6:light*4.2);
    strip.intensity=done||intro?0:.42;
    strip.position.set(2*Math.sin(t*4),.74,1.2);
    const fov=Math.tan(camera.fov*Math.PI/360);
    const distance=Math.max(4.9,(w*.78+l*.66)*.54/(camera.aspect*fov)+1.2);
    const shot=(target,angle,elev,dist)=>{
      camera.position.set(Math.sin(angle)*Math.cos(elev),Math.sin(elev),Math.cos(angle)*Math.cos(elev)).multiplyScalar(dist).add(target);
      camera.lookAt(target);
    };
    if(drift){
      drift.move(time,camera,shot,h,distance,axle);
      scan.position.set(2.5*Math.cos(t*3),h+.66,1.6);
      scan.intensity=tracing||intro?0:done?2:4.6;
    }else if(done){
      const end=clamp((t-wide)/2.6);
      shot(V(0,h*.49,0),.67+.12*(1-smooth(end)),.22+.1*end,distance*(1.09-.055*(1-end)));
      scan.position.set(-3,h+1,-1.6);scan.intensity=2;
    }else{
      const a=t/1.38;
      shot(axle,1.62-a*.49,.12,Math.max(1.28,wheelRadius*1.56/(camera.aspect*fov)));
      scan.position.copy(axle).add(V(.88,.19,a*2-1));scan.intensity=4.5;
    }
    renderer.render(scene,camera);
    drift?.mask(renderer,time);
  }
  return {draw,car,dispose(){
    drift?.dispose();flares?.dispose();floor.dispose();floor.geometry.dispose();car.dispose();
    canvas.remove();renderer.setPixelRatio(oldRatio);renderer.setSize(oldSize.x,oldSize.y,false);canvas.style.cssText=oldStyle;
    if(oldParent?.isConnected)oldParent.append(canvas);
  }};
}

export async function presentCar({stage,vehicle,receipt,view,audio,reduced,priorScore}){
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  reduced ||= motion.matches||document.body.dataset.clubMotion==='off';
  const unlock=Boolean(receipt.gift),name=modelName(vehicle.id);
  const part=parts[receipt.level-2];
  const specs=vehicle.stats.map((stat,i)=>`<div><b>${stat.toFixed(1).replace('.',',')}</b>${['Velocidad','Control','Derrape'][i]}</div>`).join('');
  const country=ORIGINS[vehicleOrigin(vehicle)];
  const details=[unlock?scoreLabel(garageScore(null,vehicle)):null,vehicle.category,country].filter(Boolean).join(' · ');
  stage.className='delivery-studio '+(unlock?'new-car':'tuned-car')+(reduced?' still':'');
  stage.setAttribute('aria-label',unlock?'Nuevo coche':'Mejora de nivel');
  stage.innerHTML=`<canvas class="garage-sky"></canvas><div class="delivery-world"></div>
    <header><small>${receipt.foundersRace?'Founders Edition':unlock?'Nuevo coche':'Mejora instalada'}</small>
      <h2>${name}</h2><p>${receipt.foundersRace?'Founders Pack · +10.000 CR · +50 G':details}</p></header>
    <div class="delivery-level">${unlock?'':`<b>${scoreLabel(priorScore)} → ${scoreLabel(receipt.score)}</b>
      <span>${part.name} · ${part.stat} +${(gain(receipt.level-2,1)/10).toLocaleString('es-ES')} %</span>`}</div>
    <footer><div class="delivery-specs">${specs}</div>
      <button class="delivery-accept${receipt.welcome==='grid'?' to-cup':''}" hidden>${receipt.foundersRace?'Entrar al juego':receipt.welcome==='grid'?'Ver mi garaje':'Aceptar'} <span>»</span></button></footer>
    <button class="delivery-skip" hidden>Omitir »</button>`;
  const find=s=>stage.querySelector(s),host=find('.delivery-world');
  const accept=find('.delivery-accept'),skip=find('.delivery-skip');
  if(!stage.isConnected)document.body.append(stage);
  // The car is already owned. An unavailable audio node must never cancel
  // the film, its controls or the return of the canvas to the garage.
  function cue(play,...args){
    try{return play?.(...args);}
    catch(error){console.warn('Audio de presentación',error);}
  }
  const effects=cue(packSound,audio);
  const sound=name=>cue(effects,name);
  const celebration=reduced?null:cue(prepareCelebration,audio,unlock);
  let world,frame,onMotion,stopEngine,final=false,accepted=false;
  try{
    if(!stage.open)stage.showModal();
    if(view?.renderer){
      try{world=studio(view,vehicle,host,unlock);world.draw(reduced?13:0);}
      catch(error){console.warn('Presentación 3D',error);world?.dispose();world=null;}
    }
    if(!world){
      host.innerHTML=`<img src="${workshopThumb(vehicle.id,'meta')}" alt="">`;
      if(unlock&&!reduced){
        try{world=canvasLogo(host);}
        catch(error){console.warn('Presentación 2D',error);}
      }
    }
    const flatLogo=unlock&&world&&!world.car;
    const wide=flatLogo?4.55:unlock?parked:1.38;
    const fireworksFrame=fireworks(find('.garage-sky'));
    await new Promise(resolve=>{
      function ready(){
        accept.hidden=false;accept.focus({preventScroll:true});
        skip.hidden=true;
      }
      function finish(immediate){
        if(!final){
          final=true;
          stage.classList.remove('covering');stage.classList.add('unveiled');
          if(!immediate){
            const played=cue(celebration?.play);
            if(!unlock||!played)sound('reveal');
          }
        }
        if(immediate){
          cancelAnimationFrame(frame);cue(stopEngine);cue(celebration?.cancel);
          if(!reduced&&world)sound('skip');
          stage.classList.add('settled');
          fireworksFrame(4);
          try{world?.draw(13);}catch(error){console.warn('Plano final',error);}
          ready();
        }
      }
      const beats=flatLogo?[[.2,'trace'],[3.85,'chips']]:[[lightsOn,'ignite'],[traceStart,'trace'],[closeUp,'chips'],[slideStart,'drift']];
      let cut=0;
      function tick(now){
        const t=Math.max(0,(now-start)/1000);
        try{
          if(unlock&&t>=lightsOn)stage.classList.remove('covering');
          world?.draw(t);
          if(t>=wide){
            finish(false);
            fireworksFrame(t-wide);
            if(t>=wide+.50&&accept.hidden)ready();
          }else if(unlock&&beats[cut]&&t>=beats[cut][0]){
            sound(beats[cut++][1]);
          }
          if(t<wide+3)frame=requestAnimationFrame(tick);
        }catch(error){
          console.warn('Presentación detenida',error);
          world?.dispose();world=null;
          host.innerHTML=`<img src="${workshopThumb(vehicle.id,'meta')}" alt="">`;
          finish(true);
        }
      }
      onMotion=()=>{
        if(motion.matches&&!stage.classList.contains('settled')){
          reduced=true;
          stage.classList.add('still');
          finish(true);
        }
      };
      motion.addEventListener('change',onMotion);
      stage.onclose=resolve;
      skip.onclick=()=>{if(!skip.hidden)finish(true);};
      accept.onclick=()=>{accepted=true;resolve();};
      stage.oncancel=e=>{e.preventDefault();if(final)resolve();else finish(true);};
      stage.classList.add('rolling');
      if(reduced||!world){finish(true);return;}
      if(unlock){
        stage.classList.add('covering');
        if(world.car)stopEngine=cue(revealEngine,audio,world.car,{lightsOn,traceStart,closeUp,slideStart,parked});
      }else sound('burst');
      const start=performance.now();
      skip.hidden=false;
      frame=requestAnimationFrame(tick);
    });
  }finally{
    if(onMotion)motion.removeEventListener('change',onMotion);
    stage.onclose=stage.oncancel=null;
    skip.onclick=accept.onclick=null;
    cancelAnimationFrame(frame);cue(stopEngine);sound(accepted?'close':'skip');
    if(!accepted)cue(celebration?.cancel);
    world?.dispose();stage.close();stage.remove();
  }
}
