import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {customCar,validateKit,wrapCar} from '../../studio/p2/fitment.js';

// One stationary render per installation or resize, no idle animation loop.
export function studio(host){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.35;
  host.append(renderer.domElement);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(28,1,.1,80);
  const room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
  const light=pmrem.fromScene(room,.05);
  scene.environment=light.texture;
  room.dispose();pmrem.dispose();
  const key=new T.DirectionalLight(0xfff1df,2.1);
  key.position.set(-2,5,4);scene.add(key);
  let car,release,angle,signature,width=0,height=0;
  function retire(old,unwrap){
    if(!old)return;
    unwrap?.();
    const geometry=new Set(),materials=new Set();
    old.root.traverse(o=>{
      if(o.geometry)geometry.add(o.geometry);
      if(o.material)for(const m of [o.material].flat())materials.add(m);
    });
    for(const g of geometry)g.dispose();
    for(const m of materials)m.dispose();
  }
  function paint(){
    if(!car||!host.clientHeight)return;
    const w=host.clientWidth,h=host.clientHeight;
    if(!w)return;
    if(w!==width||h!==height){
      width=w;height=h;
      renderer.setSize(w,h,false);
    }
    camera.aspect=w/h;
    const distance=Math.max(6,9.8/camera.aspect);
    camera.position.set(Math.sin(angle)*distance,distance*.36,Math.cos(angle)*distance);
    camera.lookAt(0,0,0);camera.updateProjectionMatrix();renderer.render(scene,camera);
  }
  new ResizeObserver(()=>{
    if(host.clientWidth!==width||host.clientHeight!==height)paint();
  }).observe(host);
  renderer.domElement.addEventListener('webglcontextrestored',paint);
  return (kit,index,model='s15')=>{
    angle=[.85,.64,1.08,2.36,1.28,.72,1.05][index];
    const visual=validateKit(model,kit,model==='s15'?'fairwind':model);
    const key=JSON.stringify([model,visual]);
    // The first three installations change handling only. Move the camera
    // around the existing Silver instead of rebuilding identical geometry.
    if(key===signature){paint();return;}
    const old=car,unwrap=release;
    car=customCar(model,visual,{service:false});
    release=wrapCar(car,.5);
    car.root.position.sub(new T.Box3().setFromObject(car.root).getCenter(new T.Vector3()));
    if(old)scene.remove(old.root);
    scene.add(car.root);
    signature=key;
    // Keep shared GPU programs alive until their replacements have rendered.
    try{paint();}finally{retire(old,unwrap);}
  };
}
