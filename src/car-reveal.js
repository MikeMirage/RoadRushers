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

// Fit the sheet to the highest coachwork vertices along each longitudinal slice.
// A travelling lift front peels the cloth from the nose towards the rear axle.
function satin(group,w,h,l){
  const cols=66,rows=76;
  const top=new Float32Array(rows+1).fill(h*.36),v=V();
  group.traverseVisible(o=>{
    if(!o.isMesh||o.material.isShaderMaterial)return;
    const a=o.geometry.attributes.position;
    for(let k=0;k<a.count;k++){
      v.fromBufferAttribute(a,k).applyMatrix4(o.matrixWorld);
      const i=Math.round(clamp(.5+v.z/l)*rows);
      top[i]=Math.max(top[i],v.y);
    }
  });
  const envelope=top.map((_,i)=>Math.max(...top.map((y,j)=>y-.018*Math.abs(i-j))));
  const profile=envelope.map((y,i)=>Math.max(y-.016,
    [0,1,2,3,4,5,6].reduce((sum,j)=>sum+envelope[Math.max(0,Math.min(rows,i+j-3))],0)/7));
  const geo=new T.PlaneGeometry(1,1,cols,rows);
  const mat=new T.MeshPhysicalMaterial({color:0x0d1020,roughness:.39,metalness:.27,
    sheen:1,sheenRoughness:.47,sheenColor:0x737e9a,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float satinEdge=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.5);
      outgoingLight+=vec3(.24,.55,1.)*satinEdge*1.45;
      #include <opaque_fragment>`);
  };
  const sheet=new T.Mesh(geo,mat);
  sheet.frustumCulled=false;
  function pull(t){
    const p=geo.attributes.position;
    for(let j=0;j<=rows;j++){
      const s=2*j/rows-1,roof=profile[Math.round(clamp(.5+s*.63)*rows)]+.07;
      for(let i=0;i<=cols;i++){
        const u=2*i/cols-1;
        const hem=smooth((Math.max(Math.abs(u),Math.abs(s))-.74)/.26);
        const fold=Math.sin(29*u+3*s)+.55*Math.sin(24*s+9*u)+.25*Math.cos(57*s-5*u);
        const lift=smooth((t*1.8+s*.48-.42+u*.07)*2.4);
        const y=.004+(roof-.004)*(1-hem)+(.003+.042*hem)*fold-.058*u*u*(1-hem);
        p.setXYZ(j*(cols+1)+i,u*w*.66+.032*fold*hem+t*lift*.8,
          Math.max(.001,y)+lift*(h+.38+.17*Math.sin(7*u+14*t+s*9))+t*t*2,
          s*l*.655-4.7*t*t*t+.042*fold*hem);
      }
    }
    p.needsUpdate=true;geo.computeVertexNormals();
  }
  pull(0);
  return {sheet,pull,dispose(){geo.dispose();mat.dispose();}};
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
  const cover=unlock?satin(model,w,h,l):null;
  if(cover)scene.add(cover.sheet);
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
        shader.vertexShader='varying vec3 prlPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          prlPos=(modelMatrix*vec4(transformed,1.)).xyz;
          #include <project_vertex>`);
        shader.fragmentShader='uniform float prlBeam; varying vec3 prlPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          float d=abs(${unlock?'prlPos.x+prlPos.y*.55+prlPos.z*.19':'prlPos.z+prlPos.y*.48'}-prlBeam);
          float glow=exp(-d*16.)+.66*exp(-d*96.);
          outgoingLight+=${unlock?'vec3(.51,.76,1.)':'vec3(1.,.53,.042)'}*glow*${unlock?'1.3':'4.2'};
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
    const t=Math.max(0,time),wide=unlock?3.95:1.38;
    const done=t>=wide,light=smooth((t-wide)/.46);
    const under=unlock&&time<1.05;
    const phase=unlock?t-1.05:t;
    const pull=smooth(t/1.05);
    beam.value=under?-6:done?(unlock?5:2.8-smooth((t-wide)/1.24)*5.6):
      unlock?((phase*1.03)%1)*4.6-1.9:2.9-phase*3;
    if(cover){
      cover.sheet.visible=under;
      if(under&&time>=0)cover.pull(pull);
    }
    model.visible=!under||pull>.06;
    floor.visible=under||done;
    scene.environmentIntensity=under?.19:.11+light*.57;
    fill.intensity=under?.35:.14+light*1.45;
    key.intensity=under?1.3:.21+light*3.9;
    rim.intensity=under?5.5:3.6+light*1.5;
    if(lens)lens.emissiveIntensity=power*light*4.2;
    strip.intensity=done||under?0:.42;
    strip.position.set(2*Math.sin(t*4),.74,1.2);
    const fov=Math.tan(camera.fov*Math.PI/360);
    const distance=Math.max(4.9,(w*.78+l*.66)*.54/(camera.aspect*fov)+1.2);
    const shot=(target,angle,elev,dist)=>{
      camera.position.set(Math.sin(angle)*Math.cos(elev),Math.sin(elev),Math.cos(angle)*Math.cos(elev)).multiplyScalar(dist).add(target);
      camera.lookAt(target);
    };
    if(under||done){
      const end=clamp((t-wide)/2.6);
      shot(V(0,h*.49,0),.67+(under?0:.12*(1-smooth(end))),.22+.1*end,distance*(under?1.23:1.09-.055*(1-end)));
      scan.position.set(3*(1-2*pull),h+1,-1.6);
      scan.intensity=under?4:2;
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
      shot(V(0,h*.43,l*.38),-.32+.47*a,.11,Math.max(1.8,w*.34/(camera.aspect*fov)));
      scan.position.set(w*(a*1.8-.82),h*.6,l*.66);scan.intensity=3.8;
    }
    if(time<0&&cover)renderer.compile(scene,camera);
    renderer.render(scene,camera);
  }
  return {draw,dispose(){
    cover?.dispose();floor.dispose();floor.geometry.dispose();car.dispose();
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
      try{world=studio(view,vehicle,host,unlock&&!reduced);world.draw(reduced?9:-1);}
      catch(error){console.warn('Presentación 3D',error);world?.dispose();world=null;}
    }
    if(!world){
      host.innerHTML=`<img src="${workshopThumb(vehicle.id,'meta')}" alt="">`;
    }
    const wide=unlock?3.95:1.38;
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
          }else if(unlock&&t>=[1.05,2.02,2.93][cut]){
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
        if(reduced){finish(true);sound('final');return;}
        sound(unlock?'buy':'burst');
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
