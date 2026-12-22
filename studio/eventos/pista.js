import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {pantalla} from './led.js'
import {enPista} from './llegada.js'

export function semaforo(e,t,c){
  const n=c.final?0:({crono:3,sprint:3,parrilla:5,duelo:5,final:5,manga:3,pole:3,corte:3,debut:3,revancha:3})[e.id]||0
  const inicio=e.tomas.at(-1).inicio
  const u=(t-inicio)/(e.duracion-inicio)
  return Array.from({length:n},(_,i)=>t>=e.duracion?'#27ff76':
    (e.id==='duelo'?u>.16:u>(i+.25)/(n+1))?'#ff0e24':'#311321')
}
import {paintPRL} from '../../src/feather-flags.js'
import {crowdModel} from '../../src/rally-camp.js'
import {supporterMaterial} from '../../src/rally-fans.js'


function texRadial(){
  const c=document.createElement('canvas')
  c.width=c.height=128
  const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64)
  for(const [t,a] of [[0,1],[.12,.78],[.38,.3],[.75,.05],[1,0]])r.addColorStop(t,'rgba(255,255,255,'+a+')')
  g.fillStyle=r;g.fillRect(0,0,128,128)
  return new T.CanvasTexture(c)
}
export function halo(mapa,color,tam,opacity=.6){
  const b=new T.Sprite(new T.SpriteMaterial({map:mapa,color,depthWrite:false,
    opacity,transparent:true,blending:T.AdditiveBlending,toneMapped:false}))
  b.scale.setScalar(tam)
  return b
}
export function mancha(mapa,root,x,y,z,w,l,color,opacity,aditiva=true){
  const mat=new T.MeshBasicMaterial({color,map:mapa,transparent:true,depthWrite:false,
    opacity,blending:aditiva?T.AdditiveBlending:T.NormalBlending})
  const m=new T.Mesh(new T.PlaneGeometry(w,l),mat)
  m.rotation.x=-Math.PI/2;m.position.set(x,y,z);root.add(m)
  return m
}
// Un único suelo para todos los pases de cámara. El grano rompe el reflejo
// del propio pórtico. La difusión aumenta hacia la distancia.
function asfalto(scene){
  const shader={...Reflector.ReflectorShader,
    vertexShader:'varying vec2 piso;\n'+Reflector.ReflectorShader.vertexShader
      .replace('#include <logdepthbuf_vertex>','piso=position.xy;\n#include <logdepthbuf_vertex>'),
    fragmentShader:`
      uniform sampler2D tDiffuse;
      varying vec4 vUv;
      varying vec2 piso;
      float rand(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
      }
      void main(){
        vec2 luv=vUv.xy/vUv.w;
        float n=rand(floor(piso*106.)),r=rand(floor(piso*vec2(24.,66.)));
        float asfalto=1.-smoothstep(.015,.18,length(fwidth(piso)));
        float surco=abs(abs(piso.x)-1.68);
        float marca=1.-smoothstep(.07,.25,abs(surco-.795));
        float lineas=step(5.45,abs(piso.x))-step(5.61,abs(piso.x));
        float cuadros=step(-2.98,piso.y)*step(piso.y,-2.36)*step(abs(piso.x),5.45)
          *mod(floor(piso.x/.31)+floor((piso.y+2.98)/.31),2.);
        vec2 caja=vec2(abs(abs(piso.x)-1.68),mod(piso.y+2.15,6.25));
        float pintura=max(lineas,cuadros)+step(caja.x,1.28)*max(step(caja.y,.075),
          step(1.18,caja.x)*step(caja.y,1.31));
        vec2 uv=luv+vec2((n-.5)*.005,(r-.5)*.048+(n-.5)*.021);
        vec3 espejo=texture2D(tDiffuse,uv).rgb*.45+texture2D(tDiffuse,uv+vec2(.001,.013)).rgb*.29
          +texture2D(tDiffuse,uv-vec2(0.,.013)).rgb*.26;
        vec3 base=mix(vec3(.022,.032,.057),vec3(.05,.071,.105),n*asfalto+.21);
        base+=vec3(.005,.009,.018)*cos(piso.x*.7);
        base*=1.-.22*marca;
        base+=vec3(.35,.42,.54)*pintura*(.62+.47*r);
        vec3 lit=base+min(vec3(2.),espejo)*(.13+.17*r)*(1.-.22*pintura);
        gl_FragColor=vec4(mix(lit,vec3(.035,.067,.135),smoothstep(37.,90.,length(piso))),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}
  const espejo=new Reflector(new T.PlaneGeometry(220,220),{shader,textureWidth:640,textureHeight:360,multisample:0,clipBias:.001})
  espejo.rotation.x=-Math.PI/2;espejo.renderOrder=-1
  scene.add(espejo)
}

export function construirPista(scene,renderer){
  scene.background=new T.Color('#183259')
  scene.fog=new T.FogExp2(0x24497d,.0185)
  const generador=new T.PMREMGenerator(renderer),sala=new RoomEnvironment()
  scene.environment=generador.fromScene(sala,.035).texture
  scene.environmentIntensity=.57
  generador.dispose();sala.dispose()
  scene.add(new T.HemisphereLight(0xfff9ff,0x8177ae,.98))
  function sol(x,y,z,color,intensidad){
    const l=new T.DirectionalLight(color,intensidad)
    l.position.set(x,y,z);scene.add(l)
  }
  sol(-5,9,3,0xfff0e3,2.13);sol(5,5,-7,0x65cfff,3.15)
  const festival={value:0},relojCielo={value:0}
  const sky=new T.Mesh(new T.SphereGeometry(112,24,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{festival,relojCielo},
    vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;uniform float festival,relojCielo;
      void main(){vec3 d=normalize(v);
        vec3 sky=mix(vec3(.033,.081,.187),vec3(.0012,.0044,.019),smoothstep(-.04,.38,d.y));
        float barrido=.15*sin(relojCielo*.81);
        float a=abs(d.x+.24*d.y+barrido*d.y);
        float b=abs(d.x-.32*d.y+.11*d.y*cos(relojCielo));
        float luz=exp(-92.*abs(a-.26))+.57*exp(-136.*abs(b-.19));
        sky+=festival*vec3(.11,.18,.34)*luz*smoothstep(-.04,.22,d.y)*(1.-smoothstep(.19,.62,d.y));
        gl_FragColor=vec4(sky+vec3(.18,.066,.054)*exp(-14.*abs(d.y))*max(0.,d.x),1.);
        #include <colorspace_fragment>
      }`
  }))
  scene.add(sky)
  asfalto(scene)
  const mapa=texRadial(),led=pantalla()
  const arco=new T.Group()
  scene.add(arco);arco.add(led.malla)
  const mat=(color,brillo=false)=>brillo?new T.MeshBasicMaterial({color,toneMapped:false}):
    new T.MeshStandardMaterial({color,roughness:.52,metalness:.28})
  const acero=mat('#41506d'),negro=mat('#141e33'),azul=mat('#158afa',true),rojo=mat('#ff344d',true)
  const tinta=mat('#57eaff',true),blanco=mat('#f3ffff',true)
  let capas=new Map()
  function hornear(parent){
    for(const [m,partes] of capas){
      parent.add(new T.Mesh(mergeGeometries(partes),m))
      partes.forEach(p=>p.dispose())
    }
    capas=new Map()
  }
  function caja(material,x,y,z,w,h,l,rot=0){
    const g=new T.BoxGeometry(w,h,l)
    if(rot)g.rotateZ(rot)
    g.translate(x,y,z)
    if(!capas.has(material))capas.set(material,[])
    capas.get(material).push(g)
  }
  const logo=document.createElement('canvas')
  logo.width=640;logo.height=208
  paintPRL(logo.getContext('2d'),320,104,606,'#ffffff')
  const marca=new T.CanvasTexture(logo)
  const pintado=new T.MeshBasicMaterial({map:marca,alphaTest:.32,side:T.DoubleSide})
  const sello=new T.PlaneGeometry(1.82,.593)
  function emblema(x,y,z,a){
    const m=new T.Mesh(sello,pintado)
    m.position.set(x,y,z);m.rotation.y=a;scene.add(m)
  }
  caja(negro,0,4.62,-5.16,12.52,2.97,.58)
  for(const y of [3.238,6.01])caja(tinta,0,y,-4.84,12.35,.035,.04)
  for(let i=0;i<20;i++)caja(acero,-5.87+i*.618,6.33,-5,.065,.807,.09,i%2?.88:-.88)
  caja(acero,0,6.58,-5,12.7,.085,.3)
  for(const s of [-1,1]){
    caja(negro,s*6.02,2.4,-5,.77,4.8,1.06)
    for(let i=0;i<5;i++)caja(acero,s*6.02,i*.58+.37,-4.455,.77,.26,.05)
    caja(tinta,s*5.67,1.61,-4.425,.054,3.21,.06)
  }
  hornear(arco)
  for(const s of [-1,1]){
    caja(negro,s*7.15,.57,0,1,1.14,174)
    caja(acero,s*7.15,1.17,0,1.08,.13,174)
    caja(s===1?rojo:azul,s*6.62,1.047,0,.09,.053,174)
    for(let z=-72;z<52;z+=4.6){
      caja(negro,s*8.31,2.4,z,.16,4.8,.18)
      for(let b=0;b<7;b++)caja(acero,s*(10.5+b*.64),.61+b*.42,z,1.4,.39,4.5)
      for(let k=0;k<3;k++)caja(acero,s*8.32,1.62+k*.51,z,.06,.04,4.6)
      caja(azul,s*13.71,4.31,z,.14,.045,4.35)
      caja(negro,s*11.8,5.09,z,8.2,.23,4.6)
      caja(blanco,s*7.72,4.95,z,.12,.065,4.31)
      caja(s<0?azul:rojo,s*7.63,5.20,z,.18,.075,4.57)
      if(Math.abs(z)<32)emblema(s*6.61,.6,z,-s*Math.PI/2)
    }
    for(let z=-54;z<=48;z+=12){
      caja(acero,s*8.4,4.1,z,.148,8.2,.148)
      caja(negro,s*8.4,8.3,z,.55,1.08,3.5)
      for(let j=0;j<6;j++)for(const y of [8.07,8.51])caja(blanco,s*8.4,y,z-1.44+j*.58,.59,.34,.49)
      const brillo=halo(mapa,'#c2deff',6,.52)
      brillo.position.set(s*8.03,8.3,z);scene.add(brillo)
      mancha(mapa,scene,s*5.4,.01,z,6,10,s>0?'#f32242':'#207bff',.25)
    }
  }
  hornear(scene)
  const reloj={value:0},gente=supporterMaterial(reloj)
  const gradas=Array.from({length:5},(_,i)=>{
    const grupo=new T.InstancedMesh(crowdModel(i),gente,80)
    const actor=new T.Object3D()
    for(let k=0;k<80;k++){
      const lado=(k%2)*2-1,fila=Math.floor(k/20),col=(Math.floor(k/2)%10)*5+(i+fila)%5
      actor.position.set(lado*(10.54+fila*.63),.78+fila*.42,col*.88-23.4+Math.sin(fila*21+i*4)*.18)
      actor.rotation.y=-lado*Math.PI/2+.31*Math.sin(k*75)
      actor.scale.setScalar(.82+Math.sin(i*7+k*31)*.085)
      actor.updateMatrix();grupo.setMatrixAt(k,actor.matrix)
    }
    scene.add(grupo)
    return grupo
  })
  const focos=[]
  for(let i=0;i<5;i++){
    const foco=new T.Group()
    const bombilla=new T.Mesh(new T.CylinderGeometry(.147,.147,.14,20),mat('#e81431',true))
    bombilla.rotation.x=Math.PI*.5
    const brillo=halo(mapa,'#ff163c',1.28,.65)
    brillo.position.z=.116
    const soporte=new T.Mesh(new T.BoxGeometry(.424,.424,.141),negro)
    soporte.position.z=-.096
    foco.add(bombilla,brillo,soporte)
    arco.add(foco);focos.push({foco,brillo,bombilla})
  }
  const salida=new T.Mesh(new T.BoxGeometry(10.82,.009,.105),mat('#57eaff',true))
  salida.position.set(0,.012,2.33);scene.add(salida)
  const resplandor=mancha(mapa,scene,0,.008,2.28,17,2.4,'#57eaff',.42)
  const luz=new T.PointLight(0x69cfff,32,13,2)
  luz.position.set(0,3.5,-3.53);scene.add(luz)
  function actualizar(e,t,config){
    festival.value=e.coches>1?1:0;relojCielo.value=t
    led.actualizar(e,t,config)
    reloj.value=t*(e.id==='final'?1.35:.82)
    const aforo=({fantasma:0,sector:0,libre:0,crono:4,corte:4,pole:12,parrilla:70,final:80})[e.id]??32
    for(const g of gradas){g.visible=aforo>0;g.count=aforo}
    const inicio=e.tomas.at(-1).inicio
    const frac=Math.max(0,Math.min(1,(t-inicio)/(e.duracion-inicio))),sale=t>=e.duracion
    const pulso=e.id==='fantasma'&&!config.final&&frac>0&&!sale?Math.pow(.5+.5*Math.cos(6*Math.PI*(frac-.12)),3):0
    const senales=semaforo(e,t,config),n=senales.length
    const grid=enPista(e,t,config)
    arco.rotation.y=grid?Math.PI:0
    arco.position.z=grid?3.35:0
    led.malla.rotation.x=grid?-.41:0
    led.malla.position.z=grid?-4.27:-4.84
    luz.position.z=grid?7.25:-3.53
    const vertical=e.id==='crono'
    for(const [i,{foco,brillo,bombilla}] of focos.entries()){
      foco.visible=i<n
      if(!foco.visible)continue
      brillo.visible=senales[i]!=='#311321'
      bombilla.material.color.set(senales[i])
      brillo.material.color.copy(bombilla.material.color)
      const d=(i-(n-1)*.5)*(grid?.78:.46)
      foco.scale.setScalar(grid?1.65:1)
      foco.rotation.x=grid?-.57:0
      foco.position.set(vertical?0:d,vertical?(grid?1.86:2.37)+d:grid?2.64:2.9,grid?-3.47:-4.18)
    }
    tinta.color.set(!config.final&&sale&&n?'#27ff76':e.color)
    if(e.id==='duelo'&&config.final)tinta.color.set(config.otro?'#168cff':e.color)
    luz.color.copy(tinta.color)
    salida.material.color.set(sale&&!config.final&&n?'#27ff76':e.color).lerp(new T.Color(0xffffff),pulso)
    resplandor.material.color.copy(salida.material.color)
    resplandor.material.opacity=config.final?.22:sale?.94:frac>0?.17+.83*pulso:.28
  }
  return {mapa,actualizar}
}
