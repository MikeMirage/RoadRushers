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
  let car,release,angle;
  function paint(){
    if(!car||!host.clientHeight)return;
    const w=host.clientWidth,h=host.clientHeight;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    const distance=Math.max(6,9.8/camera.aspect);
    camera.position.set(Math.sin(angle)*distance,distance*.36,Math.cos(angle)*distance);
    camera.lookAt(0,0,0);camera.updateProjectionMatrix();renderer.render(scene,camera);
  }
  new ResizeObserver(paint).observe(host);
  return (kit,index,model='s15')=>{
    if(car){
      release?.();scene.remove(car.root);
      car.root.traverse(o=>{o.geometry?.dispose();});
    }
    angle=[.85,.64,1.08,2.36,1.28,.72,1.05][index];
    car=customCar(model,validateKit(model,kit,model==='s15'?'fairwind':model),{service:false});
    release=wrapCar(car,.5);
    car.root.position.sub(new T.Box3().setFromObject(car.root).getCenter(new T.Vector3()));
    scene.add(car.root);paint();
  };
}
