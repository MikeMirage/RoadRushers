import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {paintPRL} from '../../src/feather-flags.js'
import {halo,mancha} from './pista.js'
import {curva} from './fantasma.js'
import {premio} from './copa.js'

// Las tres columnas comparten la misma cota de suelo.
const escalones=[
  {x:0,z:-1.42,h:5.92,angulo:-.91,tam:1.03},
  {x:-5.05,z:.22,h:4.12,angulo:.81,tam:.93},
  {x:5.05,z:.22,h:2.88,angulo:-.81,tam:.93}
]
const plazas=[
  {x:0,z:1.05,h:.28,angulo:-.52,color:'#ffcd65'},
  {x:-4.93,z:-.73,h:.09,angulo:.82,color:'#d9efff'},
  {x:4.93,z:-.73,h:.09,angulo:-.82,color:'#ec9c73'}
]
// Una sola pantalla panorámica. Los dos trazos repiten la silueta del logo.
function ciclorama(grupo){
  const lienzo=document.createElement('canvas')
  lienzo.width=4096;lienzo.height=1024
  const ctx=lienzo.getContext('2d')
  const textura=new T.CanvasTexture(lienzo);textura.colorSpace=T.SRGBColorSpace
  const titulo=document.createElement('canvas')
  titulo.width=2048;titulo.height=512
  const letras=titulo.getContext('2d')
  const rotulo=new T.CanvasTexture(titulo);rotulo.colorSpace=T.SRGBColorSpace
  const geo=new T.PlaneGeometry(41,10.25,96,1)
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
    const a=pos.getX(i)/16
    pos.setXYZ(i,16*Math.sin(a),pos.getY(i)+4.99,8.75-16*Math.cos(a))
  }
  const mat=new T.MeshBasicMaterial({map:textura,fog:false,toneMapped:false})
  const tiempo={value:0}
  mat.onBeforeCompile=shader=>{
    shader.uniforms.relojGala=tiempo
    shader.uniforms.rotuloGala={value:rotulo}
    shader.fragmentShader='uniform sampler2D rotuloGala; uniform float relojGala;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 st=vMapUv;
      float paso=fract(relojGala*.274-.05)*1.45-.21;
      float haz=exp(-390.*pow(abs(st.x-.066*st.y-paso),2.));
      // El titular entra al terminar de abrir el plano del ganador.
      vec4 texto=texture2D(rotuloGala,st*2.-vec2(.5,.8046875));
      diffuseColor.rgb=mix(diffuseColor.rgb,texto.rgb,texto.a*smoothstep(1.12,1.58,relojGala));
      diffuseColor.rgb*=1.+.44*haz;
      diffuseColor.rgb+=vec3(.12,.16,.26)*haz;
    `)
  }
  const pantalla=new T.Mesh(geo,mat)
  grupo.add(pantalla)
  let antes=''
  return (e,t,vertical)=>{
    tiempo.value=t
    const clave=e.id+vertical
    if(clave===antes)return
    antes=clave
    if(vertical)pantalla.scale.set(1.38,1.87,1.38)
    else pantalla.scale.setScalar(1)
    const final=e.id==='final'
    const f=ctx.createLinearGradient(0,0,4096,0)
    for(const [x,col] of [[0,'#03060d'],[.26,'#081638'],[.5,'#060715'],[.74,'#240719'],[1,'#070611']])f.addColorStop(x,col)
    ctx.fillStyle=f;ctx.fillRect(0,0,4096,1024)
    if(final){
      const luz=ctx.createRadialGradient(2048,450,50,2048,450,990)
      luz.addColorStop(0,'#34172b');luz.addColorStop(.48,'#110d25');luz.addColorStop(1,'#040a15')
      ctx.fillStyle=luz;ctx.fillRect(0,0,4096,1024)
    }
    for(const lado of [-1,1]){
      ctx.save()
      ctx.translate(2048,1024);ctx.scale(lado*(vertical?.55:1),vertical?1.36:1)
      const color=lado<0?'#007cfa':'#ff1235'
      const halo=ctx.createRadialGradient(735,0,0,735,0,890)
      halo.addColorStop(0,color+'db');halo.addColorStop(1,color+'00')
      ctx.fillStyle=halo;ctx.fillRect(0,-1024,2048,1024)
      if(final){
        // Abanico de luz y finos filetes dorados para la final de copa.
        for(let i=0;i<33;i++){
          const x=95+i*19
          const f=ctx.createLinearGradient(x,0,x,-822)
          f.addColorStop(0,'#ffb741b5');f.addColorStop(.42,'#ff904c59');f.addColorStop(1,'#ffb71c00')
          ctx.fillStyle=f;ctx.globalAlpha=.19+.33*Math.sin(i*2)**2
          ctx.beginPath();ctx.moveTo(x,24);ctx.lineTo(x*2.8,-902);ctx.lineTo(x*2.8+(i%5?5:26),-902);ctx.closePath();ctx.fill()
        }
        for(let i=0;i<4;i++){
          ctx.strokeStyle='#ffe28b';ctx.globalAlpha=.84-i*.17;ctx.lineWidth=i?2:5
          ctx.beginPath();ctx.moveTo(10,-76-i*11);ctx.bezierCurveTo(635,-67,624-i*12,-749,1476,-947+i*52);ctx.stroke()
        }
      }else{
        // El damero del Gran Premio se funde con los dos colores de PRL.
        ctx.fillStyle='#a1dfff'
        ctx.transform(1,0,-.31,1,0,0)
        for(let j=0;j<13;j++)for(let i=0;i<14;i++)if((i+j)%2){
          ctx.globalAlpha=.25*Math.sin(j*.24)**2*Math.sin(i*.23)**2
          ctx.fillRect(60*i,-60*j,60,60)
        }
        ctx.transform(1,0,.31,1,0,0)
      }
      for(const [y,l,a] of [[-90,10,.92],[-130,42,.85],[-204,3,.9],[-239,6,.55],[-265,3,.47],[-352,80,.19],[-425,2,.33]]){
        ctx.strokeStyle=color;ctx.lineWidth=l;ctx.globalAlpha=a*(final?.46:1);ctx.beginPath()
        ctx.moveTo(40,y+83);ctx.bezierCurveTo(890,y+88,502,y-440,1374,y-440);ctx.lineTo(2048,y-440);ctx.stroke()
      }
      ctx.restore()
    }
    letras.clearRect(0,0,titulo.width,titulo.height)
    letras.shadowColor=final?'#ed9c50':'#1882fd';letras.shadowBlur=16
    paintPRL(letras,vertical?1024:471,vertical?165:353,vertical?314:403,'#ffffff')
    letras.shadowBlur=0
    letras.textAlign='center';letras.fillStyle=final?'#ffdd91':'#c0eaff'
    letras.font='italic 800 '+(vertical?50:57)+'px Parrilla'
    letras.fillText(final?'FINAL DE CAMPEONATO':'GRAN PREMIO',vertical?1024:1577,vertical?266:372,vertical?612:502)
    rotulo.needsUpdate=true
    textura.needsUpdate=true
  }
}

export function gala(scene,mapa){
  const grupo=new T.Group()
  scene.add(grupo)
  const fondo=ciclorama(grupo),copa=premio(grupo,mapa)
  const suelo=new Reflector(new T.PlaneGeometry(64,86),{textureWidth:768,textureHeight:432,color:0x333750,multisample:0,clipBias:.003})
  // Suelo satinado. La caída de luz en primer plano deja sitio a los nombres.
  const movil={value:0}
  suelo.material.uniforms.movil=movil
  suelo.material.fragmentShader='uniform float movil;\n'+suelo.material.fragmentShader.replace(
    'gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',`
      vec2 st = vUv.xy / vUv.w;
      float vis = smoothstep(.112,.365,st.y);
      vec2 d = vec2(.0016,.0058)*(1.5-vis);
      vec3 reflejo = min(base.rgb,vec3(1.2))*.20;
      reflejo += min(texture2D(tDiffuse, st-d).rgb,vec3(1.2))*.2;
      reflejo += min(texture2D(tDiffuse, st+d).rgb,vec3(1.2))*.2;
      reflejo += min(texture2D(tDiffuse, st-vec2(-d.x,d.y)*2.).rgb,vec3(1.2))*.2;
      reflejo += min(texture2D(tDiffuse, st+vec2(-d.x,d.y)*2.).rgb,vec3(1.2))*.2;
      float sombra=mix(1.,.04*smoothstep(.43,.505,st.y),movil);
      vec3 baseSuelo=vec3(.0026,.0048,.0135)*(.56+.44*vis);
      gl_FragColor=vec4(baseSuelo+reflejo*.13*vis*vis*sombra,1.);
    `)
  suelo.rotation.x=-Math.PI/2;grupo.add(suelo)
  const metal=new T.MeshStandardMaterial({color:0x151931,metalness:.74,roughness:.48})
  const lamparas=[],puestos=[]
  for(const [i,p] of plazas.entries()){
    const {h,color}=p,x=0,z=0,radio=i?2.45:2.82
    const nivel=new T.Group()
    grupo.add(nivel)
    const base=new T.Mesh(new T.CylinderGeometry(radio,radio,h,96),metal)
    const columna=new T.MeshBasicMaterial({color:'#ffffff'})
    columna.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec2 etapa;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\netapa=uv;')
      shader.fragmentShader='varying vec2 etapa;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        float ang=6.283185*etapa.x;
        float borde=pow(abs(sin(ang)),5.);
        float luz=exp(-19.*(1.-etapa.y))+.18*exp(-28.*etapa.y);
        vec3 metal=vec3(.003,.006,.014)+borde*vec3(.022,.031,.051);
        metal+=vec3(.015,.021,.036)*pow(abs(sin(ang*2.)),12.);
        metal+=vec3(.002,.003,.006)*smoothstep(.2,.8,sin(ang*60.));
        diffuseColor.rgb=metal+luz*vec3(.06,.046,.024);
      `)
    }
    const pie=new T.Mesh(new T.CylinderGeometry(radio+.012,radio+.012,.021,96,1,true),
      new T.MeshBasicMaterial({color,toneMapped:false,transparent:true,opacity:.64}))
    pie.position.y=.077;grupo.add(pie)
    const cuerpo=new T.Mesh(new T.CylinderGeometry(radio,radio,1,96,1,true),columna)
    grupo.add(cuerpo)
    base.position.set(x,h*.5,z);nivel.add(base)
    puestos.push({nivel,pie,cuerpo})
    const tinta=new T.MeshBasicMaterial({color,toneMapped:false})
    const linea=new T.Mesh(new T.CylinderGeometry(radio+.01,radio+.01,.039,96,1,true),tinta)
    linea.position.set(x,h-.024,z);nivel.add(linea)
    const aro=new T.Mesh(new T.RingGeometry(radio-.068,radio-.03,96),tinta)
    aro.rotation.x=-Math.PI/2;aro.position.set(x,h+.006,z);nivel.add(aro)
    mancha(mapa,nivel,x,h+.014,z-.61,6.5,4.6,color,.12)
    const reflejo=mancha(mapa,grupo,x,.012,z+radio,6,1.33,color,.28)
    puestos[i].reflejo=reflejo
    for(const s of [-1,1]){
      const b=halo(mapa,color,1.27,.67)
      b.position.set(x+s*radio*.56,h+.02,z+radio*.83);nivel.add(b);lamparas.push(b)
    }
  }
  const focos=[]
  for(const lado of [-1,1])for(let i=0;i<3;i++){
    const luz=halo(mapa,'#ffedba',3.48,.64)
    luz.position.set(lado*(2.8+i*2.61),.25,-4.39);grupo.add(luz)
    const material=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 st;void main(){
        float k=abs(st.x-.5)/(st.y*.49+.014);
        float h=1.-smoothstep(.12,1.,k);
        gl_FragColor=vec4(.96,.85,.63,.27*h*(1.-st.y)*(1.-st.y));
      }`})
    const eje=new T.Group(),rayo=new T.Mesh(new T.PlaneGeometry(1.92,11),material)
    rayo.position.y=5.5;eje.add(rayo);eje.position.copy(luz.position);grupo.add(eje)
    focos.push({eje,i,lado,luz})
  }
  const chispas=new T.InstancedMesh(new T.BoxGeometry(.055,.115,.012),new T.MeshBasicMaterial({toneMapped:false}),526)
  chispas.frustumCulled=false;grupo.add(chispas)
  const mat=new T.Object3D()
  for(let j=0;j<chispas.count;j++)chispas.setColorAt(j,new T.Color(['#f8c362','#fff7d9','#df9235','#fffdee'][j%4]))
  return (e,t,r,coches,poner,{vertical})=>{
    grupo.visible=t>=0
    if(t<0)return
    movil.value=vertical?1:0
    fondo(e,t,vertical)
    copa(e,t,vertical)
    for(const [i,p] of (vertical?escalones:plazas).entries()){
      const tam=p.tam||1,coche=coches[r.orden[i]]
      const {nivel,pie,cuerpo,reflejo}=puestos[i]
      const altura=p.h-plazas[i].h
      nivel.position.set(p.x,altura,p.z)
      nivel.scale.set(tam,1,tam)
      cuerpo.visible=pie.visible=vertical
      cuerpo.position.set(p.x,altura*.5,p.z)
      cuerpo.scale.set(tam,altura+.01,tam)
      pie.position.set(p.x,.063,p.z);pie.scale.set(tam,1,tam)
      reflejo.position.set(p.x,.012,p.z+(i?2.45:2.82)*tam)
      reflejo.material.opacity=vertical?.042:.28
      poner(coche,p.x,p.z,p.angulo+(i?0:.20*curva(0,3.9,t)))
      coche.grupo.scale.setScalar(tam)
      coche.grupo.position.y=p.h+.018
    }
    for(const {eje,i,lado,luz} of focos){
      eje.position.set(lado*(vertical?3.13+i*1.74:2.8+i*2.61),vertical?3.24:.25,vertical?-7.63:-4.39)
      luz.position.copy(eje.position)
      eje.rotation.z=lado*((vertical?.13:.24)*Math.cos(t*.84+1.55*i)-.12*i)
    }
    for(const [i,b] of lamparas.entries())b.material.opacity=.42+.33*Math.cos(3*t+i)
    for(let j=0;j<chispas.count;j++){
      const a=Math.sin(j*134.44),b=Math.cos(j*245.65),s=j%2?1:-1
      const u=(t*1.05+j*.084)%4.4
      const y=8.5-(2.07+.43*a)*u
      mat.position.set(s*(.2+(1+a)*(vertical?4.1:4.85))+.42*Math.sin(2*u+j),y+(vertical?5.41:0),-2.5+2.95*b)
      mat.rotation.set(j+5*u,j+3*u,u*4)
      mat.scale.setScalar((.6+.4*b)*curva(0,.32,y)*(Math.abs(mat.position.x)<3&&y>3?.29:1))
      mat.updateMatrix();chispas.setMatrixAt(j,mat.matrix)
    }
    chispas.instanceMatrix.needsUpdate=true
  }
}
