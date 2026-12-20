import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {buildVehicle} from './vehicles.js';
import {modelName} from './driver-journey.js';
import {vehiclePowerClass,vehicleOrigin,ORIGINS} from './vehicle-regulations.js';
import {parts,gain} from './car-progression.js';
import {workshopThumb} from './workshop-thumbs.js';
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
    for(const spot of lights.children)spot.scale.setScalar(.65+intensity*1.55);
  },dispose(){material.dispose();map.dispose();}};
}

const ignition=1.38;
const heroShot=ignition+2.9;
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
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.04,70);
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
  if(flares)scene.add(flares.lights);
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
        shader.uniforms.prlLit=ignited;
        shader.vertexShader='varying vec3 prlPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          prlPos=(modelMatrix*vec4(transformed,1.)).xyz;
          #include <project_vertex>`);
        shader.fragmentShader='uniform float prlBlackout, prlLit, prlBeam; varying vec3 prlPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          float d=abs(${unlock?'prlPos.x+prlPos.y*.55+prlPos.z*.19':'prlPos.z+prlPos.y*.48'}-prlBeam);
          float glow=exp(-d*16.)+.66*exp(-d*96.);
          outgoingLight+=${unlock?'vec3(.51,.76,1.)':'vec3(1.,.53,.042)'}*glow*${unlock?'1.3':'4.2'};
          ${unlock?`
          // Steep, grazing reflections trace only the outer contours before ignition.
          float edge=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);
          float sky=smoothstep(-.25,.55,normal.y);
          vec3 shadow=vec3(.001,.002,.006)+vec3(.24,.65,1.)*
            (edge*(.06+sky*.85)+.012*pow(sky,8.)+.7*glow);
          ${m===lens?'shadow+=vec3(.83,.96,1.)*prlLit;':''}
          outgoingLight=mix(outgoingLight,shadow,prlBlackout);`:''}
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
    const t=Math.max(0,time),wide=unlock?heroShot:1.38;
    const done=t>=wide,light=smooth((t-wide)/.46);
    const opening=unlock&&time<ignition;
    const phase=unlock?t-ignition:t;
    const push=smooth(t/ignition);
    const on=smooth((t-.14)/.16);
    const flare=on*(1-smooth((t-.32)/.74));
    blackout.value=opening?1:0;
    ignited.value=on;
    beam.value=opening?-2.4+5.4*smooth((t-.23)/1.24):done?(unlock?5:2.8-smooth((t-wide)/1.24)*5.6):
      unlock?((phase*1.03)%1)*4.6-1.9:2.9-phase*3;
    flares?.set(opening?flare*1.35+on*.34:done?light*.32+Math.exp(-((t-wide-.18)**2)/.038):0);
    floor.visible=opening||done;
    scene.environmentIntensity=.11+light*.57;
    fill.intensity=.14+light*1.45;
    key.intensity=.21+light*3.9;
    rim.intensity=3.6+light*1.5;
    if(lens)lens.emissiveIntensity=power*(unlock&&done?3+light*1.2:light*4.2);
    strip.intensity=done||opening?0:.42;
    strip.position.set(2*Math.sin(t*4),.74,1.2);
    const fov=Math.tan(camera.fov*Math.PI/360);
    const distance=Math.max(4.9,(w*.78+l*.66)*.54/(camera.aspect*fov)+1.2);
    const shot=(target,angle,elev,dist)=>{
      camera.position.set(Math.sin(angle)*Math.cos(elev),Math.sin(elev),Math.cos(angle)*Math.cos(elev)).multiplyScalar(dist).add(target);
      camera.lookAt(target);
    };
    if(opening){
      shot(V(0,h*.48,0),.33+.34*push,.095+.06*push,distance*(.88-.27*push));
      scan.intensity=0;
    }else if(done){
      const end=clamp((t-wide)/2.6);
      shot(V(0,h*.49,0),.67+.12*(1-smooth(end)),.22+.1*end,distance*(unlock?.92+.04*smooth(end):1.09-.055*(1-end)));
      scan.position.set(-3,h+1,-1.6);
      scan.intensity=2;
    }else if(phase<.97||!unlock){
      const a=phase/(unlock?.97:1.38);
      shot(axle,1.62-a*.49,.12,Math.max(1.28,wheelRadius*1.56/(camera.aspect*fov)));
      scan.position.copy(axle).add(V(.88,.19,a*2-1));scan.intensity=4.5;
    }else if(phase<1.88){
      const a=(phase-.97)/.91;
      shot(V(w*.19,h*.65,l*.12),.94-.65*a,.41,Math.max(1.9,.69/(camera.aspect*fov)));
      scan.position.set(w*(.63-a),h+.46,l*.19);scan.intensity=5;
    }else{
      const a=phase-1.88;
      shot(V(0,h*.43,l*.38),-.32+.47*a,.11,Math.max(1.8,w*.51/(camera.aspect*fov)));
      const charge=smooth((a-.61)/.34);
      if(lens)lens.emissiveIntensity=power*charge*3;
      flares?.set(charge*.62);
      scan.position.set(w*(a*1.8-.82),h*.6,l*.66);scan.intensity=3.8;
    }
    renderer.render(scene,camera);
  }
  return {draw,dispose(){
    flares?.dispose();floor.dispose();floor.geometry.dispose();car.dispose();
    canvas.remove();renderer.setPixelRatio(oldRatio);renderer.setSize(oldSize.x,oldSize.y,false);canvas.style.cssText=oldStyle;
    if(oldParent?.isConnected)oldParent.append(canvas);
  }};
}

export async function presentCar({vehicle,receipt,view,audio,reduced,priorScore}){
  const unlock=receipt.type==='vehicle_unlocked',name=modelName(vehicle.id);
  const part=parts[receipt.level-2];
  const specs=vehicle.stats.map((stat,i)=>`<div><b>${stat.toFixed(1).replace('.',',')}</b>${['Velocidad','Control','Derrape'][i]}</div>`).join('');
  const country=ORIGINS[vehicleOrigin(vehicle)];
  const details=[vehiclePowerClass(vehicle).toUpperCase(),vehicle.category,country].filter(Boolean).join(' · ');
  const stage=document.createElement('dialog');
  stage.className='delivery-studio '+(unlock?'new-car':'tuned-car')+(reduced?' still':'');
  stage.setAttribute('aria-label',unlock?'Nuevo coche':'Mejora de nivel');
  stage.innerHTML=`<canvas class="garage-sky"></canvas><div class="delivery-world"></div>
    <header><small>${unlock?'Nuevo coche':'Mejora instalada'}</small>
      <h2>${name}</h2><p>${details}</p></header>
    <div class="delivery-level">${unlock?'':`<b>NV. ${priorScore} → ${receipt.score}</b>
      <span>${part.name} · ${part.stat} +${(gain(receipt.level-2,1)/10).toLocaleString('es-ES')} %</span>`}</div>
    <footer><div class="delivery-specs">${specs}</div>
      <button class="delivery-accept" hidden>Aceptar <span>»</span></button></footer>
    <div class="delivery-intro"><small>PRL &nbsp; / &nbsp; COLECCIÓN</small><h3>Un nuevo coche</h3></div>
    <button class="delivery-reveal" hidden>Revelar <span>»</span></button>
    <button class="delivery-skip" hidden>Omitir »</button>`;
  const find=s=>stage.querySelector(s),host=find('.delivery-world');
  const accept=find('.delivery-accept'),skip=find('.delivery-skip'),reveal=find('.delivery-reveal');
  document.body.append(stage);
  const sound=packSound(audio);
  let world,frame,start,final=false,accepted=false;
  try{
    stage.showModal();
    if(view?.renderer){
      try{world=studio(view,vehicle,host,unlock);world.draw(reduced?9:-1);}
      catch(error){console.warn('Presentación 3D',error);world?.dispose();world=null;}
    }
    if(!world){
      host.innerHTML=`<img src="${workshopThumb(vehicle.id,'meta')}" alt="">`;
    }
    const wide=unlock?heroShot:1.38;
    const fireworksFrame=fireworks(find('.garage-sky'));
    await new Promise(resolve=>{
      function ready(){
        accept.hidden=false;accept.focus({preventScroll:true});
        skip.hidden=true;
      }
      function finish(immediate){
        if(!final){
          final=true;
          stage.classList.add('unveiled');
          if(!immediate)sound('reveal');
        }
        if(immediate){
          cancelAnimationFrame(frame);
          stage.classList.add('settled');
          fireworksFrame(4);
          world?.draw(10);
          ready();
        }
      }
      let cut=0;
      function tick(now){
        const t=Math.max(0,(now-start)/1000);
        try{
          world?.draw(t);
          if(t>=wide){
            finish(false);
            fireworksFrame(t-wide);
            if(t>=wide+.85&&accept.hidden)ready();
          }else if(unlock&&t>=[ignition,ignition+.97,ignition+1.88][cut]){
            sound('launch');cut++;
          }
          if(t<wide+3)frame=requestAnimationFrame(tick);
        }catch(error){
          console.warn('Presentación detenida',error);
          world?.dispose();world=null;
          host.innerHTML=`<img src="${workshopThumb(vehicle.id,'meta')}" alt="">`;
          finish(true);
        }
      }
      function play(){
        if(start!==undefined)return;
        start=performance.now();
        reveal.hidden=true;
        stage.classList.add('rolling');
        if(reduced||!world){finish(true);sound('final');return;}
        sound(unlock?'ignite':'burst');
        skip.hidden=false;
        skip.focus({preventScroll:true});
        frame=requestAnimationFrame(tick);
      }
      reveal.onclick=play;
      skip.onclick=()=>finish(true);
      accept.onclick=()=>{accepted=true;resolve();};
      stage.oncancel=e=>{e.preventDefault();if(final)resolve();else if(start===undefined)play();else finish(true);};
      if(unlock&&world&&!reduced){
        reveal.hidden=false;reveal.focus({preventScroll:true});
      }else play();
    });
  }finally{
    cancelAnimationFrame(frame);sound(accepted?'close':'skip');
    world?.dispose();stage.close();stage.remove();
  }
}
