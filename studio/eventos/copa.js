import * as T from 'three'
import {paintPRL} from '../../src/feather-flags.js'
import {muestrear} from './voxeles.js'
import {curva} from './fantasma.js'
import {halo} from './pista.js'

// La copa y los cubos se construyen con la misma superficie. Toda la
// animación depende del reloj del plano para poder retroceder en el visor.
function orfebreria(reloj){
  const raiz=new T.Group()
  const oro=new T.MeshStandardMaterial({color:0xffbb36,roughness:.24,metalness:.83,side:T.DoubleSide,envMapIntensity:1.72})
  const filo=new T.MeshStandardMaterial({color:0xffdf84,roughness:.17,metalness:.75,envMapIntensity:1.61})
  const obsidiana=new T.MeshStandardMaterial({color:0x11182b,metalness:.76,roughness:.36})
  function pieza(geo,material){
    raiz.add(new T.Mesh(geo,material))
  }
  function torno(mat,perfil){
    pieza(new T.LatheGeometry(perfil.map(p=>new T.Vector2(...p)),64),mat)
  }
  torno(obsidiana,[[0,0],[.65,0],[.71,.05],[.71,.13],[.65,.17],[.61,.49],[.57,.535],[0,.54]])
  torno(oro,[[0,.53],[.54,.53],[.54,.58],[.42,.61],[.27,.71],[.203,.8],[.144,1.1],[.148,1.17],
    [.23,1.26],[.41,1.34],[.59,1.47],[.74,1.68],[.85,1.97],[.91,2.33],[.965,2.54],[1.01,2.63],
    [.95,2.63],[.875,2.41],[.78,1.99],[.62,1.68],[.31,1.42],[0,1.4]])
  for(const [r,h,s] of [[.663,.16,.022],[.61,.49,.022],[.251,.81,.039],[.2,1.13,.026],[.257,1.24,.027],[.945,2.47,.02],[.989,2.63,.048]]){
    pieza(new T.TorusGeometry(r,s,8,64).rotateX(Math.PI/2).translate(0,h,0),filo)
  }
  for(const lado of [-1,1]){
    const asas=[[.81,2.24],[1.05,2.5],[1.35,2.53],[1.43,2.39],[1.38,2.17],
      [1.18,1.94],[.95,1.67],[.76,1.48],[.52,1.46]]
    const curva=new T.CatmullRomCurve3(asas.map(([x,y])=>new T.Vector3(lado*x,y,0)))
    pieza(new T.TubeGeometry(curva,42,.074,8),filo)
    pieza(new T.TubeGeometry(curva,42,.024,6).translate(0,0,.067),oro)
  }
  // Esmalte negro sobre el frente curvo, con el monograma oficial.
  const tela=document.createElement('canvas')
  tela.width=512;tela.height=192
  paintPRL(tela.getContext('2d'),256,96,482,'#091123')
  const mapa=new T.CanvasTexture(tela);mapa.colorSpace=T.SRGBColorSpace
  const insignia=new T.MeshBasicMaterial({map:mapa,transparent:true,alphaTest:.02,side:T.DoubleSide,depthWrite:false})
  pieza(new T.CylinderGeometry(.922,.853,.37,40,1,true,-.588,1.176).translate(0,2.14,.019),insignia)
  for(const mat of [filo,oro,obsidiana,insignia]){
    mat.onBeforeCompile=s=>{
      s.uniforms.instante=reloj
      s.vertexShader='varying vec3 localCopa;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nlocalCopa=position;')
      s.fragmentShader='uniform float instante; varying vec3 localCopa;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        float borde=instante-1.99-localCopa.y*.46;
        if(borde<0.)discard;
        float reflejo=localCopa.x-localCopa.y*.29-(instante-4.09)*3.5;
        outgoingLight+=vec3(1.,.86,.48)*(1.7*exp(-23.*borde)+.48*exp(-52.*reflejo*reflejo));
        #include <opaque_fragment>
      `)
    }
  }
  return {raiz,oro,filo}
}

function remolino(copa,reloj,metal){
  const paso=.116,celdas=muestrear(copa,paso)
  const geo=new T.BoxGeometry(paso*.94,paso*.94,paso*.94)
  geo.setAttribute('fin',new T.InstancedBufferAttribute(new Float32Array(celdas.flat()),4))
  const mat=new T.ShaderMaterial({
    uniforms:{instante:reloj,metal},vertexShader:`
      uniform float instante;
      uniform vec3 metal;
      attribute vec4 fin;
      varying vec3 tinta;
      float rnd(float i){return fract(sin(i*21.82)*714.22);}
      void main(){
        float i=float(gl_InstanceID),r=rnd(i),q=rnd(i+85.);
        float dt=instante-fin.y*.46;
        float a=smoothstep(.57+.48*r,1.71+.21*q,dt);
        float b=smoothstep(1.92,2.13,dt);
        float giro=(1.-a)*(7.+2.6*q)+3.14159*mod(i,2.)+2.1*fin.y+.76*r;
        float radio=(1.-a)*(2.3+1.35*r)+.63;
        vec3 v=vec3(cos(giro)*radio,-.66+.71*q+fin.y*a,sin(giro)*radio*.55);
        vec3 p=mix(v,fin.xyz,a*a);
        float ancho=sin(.5*a*3.14159)*(1.-b);
        vec3 cubo=position*ancho;
        float theta=7.*(1.-a)*q;
        cubo.xy=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*cubo.xy;
        float luz=.38+.65*max(dot(normal,normalize(vec3(-.5,.9,1.))),0.);
        tinta=mix(metal,vec3(1.,.98,.89),.58*q)*luz*(.68+.45*r+1.3*sin(3.14159*a));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(cubo+p,1.);
      }`,
    fragmentShader:`varying vec3 tinta;
      void main(){gl_FragColor=vec4(tinta,1.);
        #include <colorspace_fragment>
      }`
  })
  const m=new T.InstancedMesh(geo,mat,celdas.length)
  m.frustumCulled=false
  return m
}

// Dos cintas, con extremos afilados, siguen a los cubos en el espacio.
function espiral(reloj,metal){
  const geo=new T.PlaneGeometry(1,1,168,1)
  const material=new T.ShaderMaterial({
    uniforms:{instante:reloj,metal},transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float instante;
      varying vec2 pulso;
      void main(){
        float a=uv.x;
        float giro=a*10.+instante*5.+3.14159*float(gl_InstanceID);
        float radio=1.48+1.25*(1.-a)+.11*cos(instante*6.);
        float h=(instante-1.53)*1.75-(1.-a)*1.68;
        pulso=uv;
        vec3 pos=vec3(cos(giro)*radio,h+position.y*.2,sin(giro)*radio*.66);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`varying vec2 pulso;
      uniform float instante;
      uniform vec3 metal;
      void main(){
        float k=sin(3.14159*pulso.x);
        float p=abs(pulso.y-.5)*2.;
        float intensidad=(.73*exp(-16.*p*p)+.24*(1.-p))*k;
        float vida=smoothstep(1.,1.72,instante)*(1.-smoothstep(2.45,3.29,instante));
        gl_FragColor=vec4(mix(metal,vec3(1.),.27),intensidad*vida);
      }`
  })
  const m=new T.InstancedMesh(geo,material,2)
  m.frustumCulled=false
  return m
}

export function premio(grupo,mapa){
  const reloj={value:0},tinte={value:new T.Color()}
  const {raiz,oro,filo}=orfebreria(reloj)
  const cubos=remolino(raiz,reloj,tinte),cintas=espiral(reloj,tinte)
  const pieza=new T.Group(),destello=halo(mapa,'#ffedbb',4),aura=halo(mapa,'#ffd27b',5.5)
  pieza.add(raiz,cubos,cintas,destello,aura)
  grupo.add(pieza)
  return (e,t,vertical)=>{
    reloj.value=t
    const final=e.id==='final'
    oro.color.set(final?0xffb327:0x91ccff)
    filo.color.set(final?0xffde7b:0xf5f7ff)
    tinte.value.copy(oro.color)
    pieza.visible=t>.57
    raiz.visible=t>1.975
    cubos.visible=t<3.43
    cintas.visible=t>1&&t<3.3
    pieza.scale.setScalar(vertical?1.33:1.12)
    pieza.position.set(0,(vertical?7.91:2.03)+.075*Math.sin(2.95*t),vertical?-4.5:-2.3)
    pieza.rotation.y=-.48*(1-curva(1.48,3.64,t))+.17*Math.sin((t-4.11)*1.5)
    aura.position.set(0,1.52,-1.44)
    aura.material.color.copy(oro.color)
    aura.material.opacity=curva(.96,2.12,t)*(.26+.07*Math.cos(3.55*t))
    destello.position.set(.66,2.62,.87)
    destello.material.opacity=1.26*Math.exp(-38*(t-3.4)**2)+.8*Math.exp(-90*(t-4.1)**2)
  }
}
