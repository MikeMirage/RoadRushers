import * as T from 'three';
import {miniature} from './pollenca-table.js';
import './garage-ar.css';

export function openTable(signal){
  const dialog=document.createElement('dialog');
  dialog.className='prl-table';
  dialog.setAttribute('aria-labelledby','table-title');
  const base=import.meta.env.BASE_URL+'ar/';
  const native=document.createElement('a').relList.supports?.('ar');
  dialog.innerHTML=`<div class="table-shell">
    <div class="table-stage">
      <canvas aria-label="Maqueta giratoria del Stelva QV rojo"></canvas>
      <header><div><small>POCKET RACING LEAGUE　/　AR</small><h2 id="table-title">Stelva QV</h2></div>
      <button type="button" aria-label="Cerrar" autofocus>×</button></header>
      <div class="table-caption">Arrastra para girar</div>
    </div>
    <section>
      <small>PORT DE POLLENÇA　·　MALLORCA</small>
      <h3>Tu mesa, en primera línea</h3>
      <p>${native?'Apunta a la mesa y mueve el iPhone despacio. Cuando aparezca el coche, toca el + verde para montar el paseo.':'Prueba la maqueta en 3D. Para colocarla en tu mesa, abre esta página en Safari desde un iPhone.'}</p>
      <a class="table-place" href="${base}stelva.usdz" rel="ar" type="model/vnd.usdz+zip"><img alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%230a2036' stroke-width='1.8'%3E%3Cpath d='M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10'/%3E%3C/svg%3E">${native?'Colocar en mi mesa':'Descargar para iPhone'}</a>
      <button type="button" class="table-build" aria-pressed="false">Montar el paseo en 3D</button>
      <a class="table-ready" rel="ar" type="model/vnd.usdz+zip" href="${base}pollenca.usdz"><img alt="" width="1" height="1" src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=">Abrir la maqueta completa en AR ↗</a>
    </section>
  </div>`;
  document.body.append(dialog);
  dialog.showModal();
  const close=()=>dialog.close();
  dialog.querySelector('header button').onclick=close;
  signal?.addEventListener('abort',close,{once:true});
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  let dispose;
  dialog.addEventListener('close',()=>{
    signal?.removeEventListener('abort',close);
    dispose?.();
    dialog.remove();
  },{once:true});
  try{dispose=preview(dialog);}
  catch(error){
    console.warn('Pollença 3D',error);
    dialog.querySelector('.table-caption').textContent='Vista 3D no disponible';
    dialog.querySelector('.table-build').hidden=true;
  }
  return dialog;
}

function preview(dialog){
  const canvas=dialog.querySelector('canvas'),build=dialog.querySelector('.table-build');
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,110);
  const {root,parts}=miniature();
  const sun=new T.DirectionalLight(0xffebcd,2.35);
  sun.position.set(6,12,7);
  scene.add(root,sun,new T.HemisphereLight(0xeaf7ff,0xffceb6,1.65));
  const shade=document.createElement('canvas');
  shade.width=shade.height=128;
  const ctx=shade.getContext('2d'),fade=ctx.createRadialGradient(64,64,0,64,64,64);
  fade.addColorStop(0,'#02091cfa');fade.addColorStop(.58,'#02091cad');fade.addColorStop(1,'#02091c00');
  ctx.fillStyle=fade;ctx.fillRect(0,0,128,128);
  const shadow=new T.Mesh(new T.PlaneGeometry(7.8,4.2).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}));
  shadow.position.y=.001;shadow.rotation.y=-.31;root.add(shadow);
  let yaw=.57,pitch=.25,t=0,expanded=false,last=0,frame=0,drag;
  const ease=T.MathUtils.smoothstep;
  function render(now){
    frame=0;
    const {clientWidth:w,clientHeight:h}=canvas;
    if(!w||!h)return;
    const delta=Math.min(.06,(now-last)/1000);
    last=now;
    t=T.MathUtils.clamp(t+(expanded?1:-1)*delta/2.35,0,1);
    const u=ease(t,0,.78);
    parts.forEach((o,i)=>{
      const scale=ease(t,.13+i*.205,.385+i*.205);
      o.visible=scale>0;
      o.scale.setScalar(scale);
    });
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    const r=T.MathUtils.lerp(Math.max(5.6,9.6/camera.aspect),Math.max(30,39/camera.aspect),u);
    const a=pitch+.23*u;
    const target=new T.Vector3(0,.76+.64*u,-.85*u);
    camera.position.setFromSphericalCoords(r,Math.PI/2-a,yaw).add(target);
    camera.lookAt(target);
    renderer.render(scene,camera);
    if(t!==(expanded?1:0))schedule();
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(render);}
  build.onclick=()=>{
    expanded=!expanded;
    build.textContent=expanded?'Volver al coche':'Montar el paseo en 3D';
    build.setAttribute('aria-pressed',String(expanded));
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)t=Number(expanded);
    schedule();
  };
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag=[e.clientX,e.clientY,yaw,pitch];
  };
  canvas.onpointermove=e=>{
    if(!drag)return;
    yaw=drag[2]+(drag[0]-e.clientX)*.009;
    pitch=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.006,.07,1.14);
    schedule();
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  const resize=new ResizeObserver(()=>{
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
    schedule();
  });
  resize.observe(canvas);
  return ()=>{
    resize.disconnect();
    cancelAnimationFrame(frame);
    const resources=new Set();
    root.traverse(o=>{
      if(o.isInstancedMesh)resources.add(o);
      if(o.geometry)resources.add(o.geometry);
      for(const m of [].concat(o.material||[]))resources.add(m);
    });
    shadow.material.map.dispose();
    for(const resource of resources)resource.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
