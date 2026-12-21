import * as T from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {cupGeometry,stamp} from 'prl-trofeo';
import {medallon,vertexShader,fragmentShader} from 'prl-medallon';

const consulta=matchMedia('(prefers-reduced-motion: reduce)'), activos=new WeakMap();
let estudio, liberar, usos=0;
function sala(){
  if(estudio&&!estudio.renderer.getContext().isContextLost())return estudio;
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!context)throw Error('WebGL2 no disponible');
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  renderer.setClearColor(0x000000,0);
  const entorno=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
  const env=pmrem.fromScene(entorno,.025,.1,100,{size:64});
  entorno.dispose();pmrem.dispose();
  return estudio={renderer,env};
}
function descanso(){
  if(--usos>0)return;
  clearTimeout(liberar);
  liberar=setTimeout(()=>{
    if(usos||!estudio)return;
    estudio.env.dispose();estudio.renderer.dispose();estudio.renderer.forceContextLoss();estudio=null;
  },6500);
}
function categoria(o){
  if([0,1,2].includes(o.tier))return o.tier;
  const id=String(o.id??'').replace(/^(cup|league)-/,'');
  return ['brazil','reunion','tokyo','global','bund'].includes(id)?2:
    ['lake','mediterranean','sand','desert','winter','climb','pyrenees'].includes(id)?1:0;
}

// Replicamos el torneado del modelo de victoria. En la franja frontal se subdividen
// los anillos y se desplaza el metal según la silueta y los detalles del escudo.
function relieve(art,tier){
  const n=192,cv=document.createElement('canvas');
  cv.width=cv.height=n;
  const ctx=cv.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(art,9,9,n-18,n-18);
  const pixels=ctx.getImageData(0,0,n,n).data;
  const campo=new Float32Array(n*n),paso=campo.slice();
  for(let i=0;i<campo.length;i++){
    const p=4*i,lum=(pixels[p]*.28+pixels[p+1]*.57+pixels[p+2]*.15)/255;
    campo[i]=pixels[p+3]/255*(.39+.61*Math.min(1,lum*1.3));
  }
  for(let k=0;k<3;k++)for(const [de,a,d] of [[campo,paso,1],[paso,campo,n]]){
    for(let i=n;i<campo.length-n;i++)a[i]=(de[i-d]+2*de[i]+de[i+d])*.25;
  }
  const muestra=(u,v)=>{
    if(u<=0||u>=1||v<=0||v>=1)return 0;
    const x=u*(n-1),y=(1-v)*(n-1),i=Math.floor(x)+n*Math.floor(y),fx=x%1,fy=y%1;
    return (campo[i]*(1-fx)+campo[i+1]*fx)*(1-fy)+(campo[i+n]*(1-fx)+campo[i+n+1]*fx)*fy;
  };
  const base=cupGeometry(tier),p=base.attributes.position,normal=base.attributes.normal;
  const h=p.count/145,angulos=[],filas=[];
  for(let a=0;a<144;a++){
    const divs=a>=49&&a<95?5:1;
    for(let k=0;k<divs;k++)angulos.push(a+k/divs);
  }
  const columnas=angulos.length;
  angulos.push(144);
  for(let j=0;j<h;j++){
    const cortes=j>=7&&j<=15?16:1;
    for(let i=0;i<cortes;i++)filas.push(j+i/cortes);
  }
  const largo=filas.length,total=(columnas+1)*largo,xyz=new Float32Array(3*total);
  const uv=new Float32Array(2*total),rgb=new Float32Array(3*total),norm=xyz.slice(),idx=[];
  const P=new T.Vector3(),N=new T.Vector3(),B=new T.Vector3();
  function interp(v,attr,j,k,x,y){
    return v.fromBufferAttribute(attr,j).multiplyScalar((1-x)*(1-y))
      .addScaledVector(B.fromBufferAttribute(attr,j+1),(1-x)*y)
      .addScaledVector(B.fromBufferAttribute(attr,k),x*(1-y))
      .addScaledVector(B.fromBufferAttribute(attr,k+1),x*y);
  }
  for(let i=0;i<=columnas;i++){
    const col=angulos[i],a=col/144*Math.PI*2-Math.PI,u=.5+a*26/48;
    for(let j=0;j<largo;j++){
      const y=filas[j],r=Math.min(h-2,Math.floor(y)),l=Math.floor(col)*h+r,b=Math.min(144*h+r,l+h);
      interp(P,p,l,b,col%1,y-r);
      interp(N,normal,l,b,col%1,y-r).normalize();
      const v=.5+(P.y-16)/40,frente=y>=7&&y<=15.5;
      const m=frente?muestra(u,v):0,t=i*largo+j;
      if(m>0){
        P.x+=Math.sin(a)*m*1.13;
        P.z+=Math.cos(a)*m*1.13;
      }
      P.toArray(xyz,3*t);N.toArray(norm,3*t);
      uv[t*2]=u;uv[t*2+1]=frente?v:y<7?-1:2;
      // Las hendiduras reciben menos luz que las crestas pulidas.
      const tono=1-.82*T.MathUtils.smoothstep(m,.01,.38)+1.11*T.MathUtils.smoothstep(m,.42,.96);
      rgb[t*3]=rgb[t*3+1]=rgb[t*3+2]=tono;
      if(j<largo-1&&i<columnas)idx.push(t,t+largo,t+1,t+largo+1,t+1,t+largo);
    }
  }
  base.dispose();
  const geo=new T.BufferGeometry();
  for(const [name,arr,count] of [['position',xyz,3],['normal',norm,3],['uv',uv,2],['color',rgb,3]])
    geo.setAttribute(name,new T.BufferAttribute(arr,count));
  geo.setIndex(idx);
  return geo;
}

function montaje(art,o,env){
  const scene=new T.Scene(),trofeo=o.tipo!=='torneo',tier=categoria(o);
  const ancho=trofeo?[48,53.8,59.8][tier]:1.075;
  const cam=new T.OrthographicCamera(-ancho,ancho,ancho,-ancho,.1,500);
  let objeto,textura,animar;
  if(trofeo){
    const centro=[-.4,1.3,5.7][tier];
    cam.position.set(0,centro+34,250);cam.lookAt(0,centro,0);
    scene.environment=env.texture;scene.environmentIntensity=.57;
    const key=new T.DirectionalLight(0xfff3de,2.55);key.position.set(-7,5,2.2);
    const edge=new T.DirectionalLight(0xcceaff,1.6);edge.position.set(6,3,-2);
    const strip=new T.DirectionalLight(0xfffcf2,1.25);strip.position.set(4,-1,3);
    textura=stamp(art);
    const metal=new T.MeshStandardMaterial({color:tier===1?0xafd7ec:0xffb327,metalness:.83,
      roughness:.25,side:T.DoubleSide,vertexColors:true,normalMap:textura,normalScale:new T.Vector2(1.25,1.25)});
    objeto=new T.Mesh(relieve(art,tier),metal);
    const peana=new T.Mesh(new T.CylinderGeometry(22+tier*2,23+tier*2,5,96),
      new T.MeshStandardMaterial({color:0x101932,metalness:.62,roughness:.25}));
    peana.position.y=[-38,-41,-43][tier];objeto.add(peana);
    scene.add(key,edge,strip,new T.HemisphereLight(0xfffaff,0x8060a2,.21));
    animar=(t,quieto)=>{
      const entrada=quieto?0:Math.pow(Math.max(0,1-t/1.15),3);
      objeto.rotation.y=.04+.31*Math.sin(t*1.35)-.78*entrada;
      objeto.rotation.x=.012+.035*Math.sin(.76*t);
      key.position.x=-7+3*Math.sin(t*1.6);
      strip.position.set(4+1.65*Math.cos(1.15*t),-.6+1.3*Math.sin(t*1.3),3);
    };
  }else{
    cam.position.z=4;
    textura=new T.Texture(art);textura.needsUpdate=true;
    const luz={value:2};
    const materiales=[0,1].map(edge=>new T.ShaderMaterial({vertexShader,fragmentShader,
      uniforms:{sweep:luz,enamel:{value:textura},edge:{value:edge}}}));
    objeto=new T.Mesh(medallon(art),materiales);
    animar=(t,quieto)=>{
      const entrada=quieto?0:Math.pow(Math.max(0,1-t/1.05),3);
      objeto.rotation.y=-.08+.38*Math.sin(t*1.58)-.78*entrada;
      objeto.rotation.x=-.08+.06*Math.sin(t*1.22);
      luz.value=quieto?4:(t%4.9-.88)*3.2;
    };
  }
  scene.add(objeto);
  return {scene,cam,animar,soltar(){
    textura.dispose();
    objeto.traverse(m=>{
      m.geometry?.dispose();
      for(const material of [m.material].flat())material?.dispose();
    });
  }};
}

window.prlEmblema=function(canvas,imagen,o={}){
  activos.get(canvas)?.();
  const ctx=canvas.getContext('2d',{alpha:true});
  let set,gl,raf,ro,io,mo,visible=true,fin=false,fijo=false,entonces=-1000,inicio,uso=false;
  const quieto=()=>o.quieto||consulta.matches||document.body?.dataset.clubMotion==='off';
  const tam=()=>Math.max(160,Math.min(640,Math.round((canvas.clientWidth||200)*Math.max(1.45,devicePixelRatio))));
  function dibujar(ahora){
    if(fin)return;
    if(!canvas.isConnected)return cerrar();
    if(document.hidden||!visible||!imagen.naturalWidth||!ctx)return;
    const pausa=quieto();
    if(!pausa&&!fijo)raf=requestAnimationFrame(dibujar);
    if(ahora-entonces<1000/33&&!pausa)return;
    entonces=ahora;
    const n=tam();
    if(canvas.width!==n||canvas.height!==n)canvas.width=canvas.height=n;
    try{
      if(!set&&!fijo){
        clearTimeout(liberar);usos++;uso=true;
        gl=sala();set=montaje(imagen,o,gl.env);
        inicio=performance.now();
      }
      if(fijo||gl.renderer.getContext().isContextLost())throw Error();
      const t=pausa?0:Math.max(0,(ahora-inicio)/1000);
      set.animar(t,pausa);
      if(gl.renderer.domElement.width!==n)gl.renderer.setSize(n,n,false);
      gl.renderer.render(set.scene,set.cam);
      ctx.clearRect(0,0,n,n);ctx.drawImage(gl.renderer.domElement,0,0);
      if(canvas.dataset.emblema!=='webgl')canvas.dataset.emblema='webgl';
    }catch{
      fijo=true;cancelAnimationFrame(raf);
      ctx.clearRect(0,0,n,n);ctx.drawImage(imagen,0,0,n,n);
      if(canvas.dataset.emblema!=='estatico')canvas.dataset.emblema='estatico';
    }
  }
  function mostrar(){
    cancelAnimationFrame(raf);entonces=-1000;
    if(!fin)raf=requestAnimationFrame(dibujar);
  }
  function cerrar(){
    if(fin)return;
    fin=true;cancelAnimationFrame(raf);
    io?.disconnect();ro?.disconnect();mo?.disconnect();
    document.removeEventListener('visibilitychange',mostrar);
    consulta.removeEventListener('change',mostrar);
    imagen.removeEventListener('load',mostrar);
    set?.soltar();if(uso)descanso();activos.delete(canvas);
    delete canvas.dataset.emblema;
  }
  activos.set(canvas,cerrar);
  document.addEventListener('visibilitychange',mostrar);
  consulta.addEventListener('change',mostrar);
  imagen.addEventListener('load',mostrar);
  if(window.ResizeObserver){ro=new ResizeObserver(mostrar);ro.observe(canvas);}
  if(window.IntersectionObserver){
    io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;mostrar()});io.observe(canvas);
  }
  mo=new MutationObserver(()=>{if(!canvas.isConnected)cerrar();});
  mo.observe(document.documentElement,{subtree:true,childList:true});
  mostrar();
  return cerrar;
};
