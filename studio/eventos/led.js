import * as T from 'three'
import {paintPRL} from '../../src/feather-flags.js'
import {sustituir,tomaActual} from './programas.js'
import {reloj,tanda} from './fantasma.js'
import {VUELTAS_FANTASMA} from './programas.js'
import {lectura,FIRMA,PODIO} from './llegada.js'

// Se sincroniza la firma con el primer plano en el que se ve el pórtico.
// En las salidas de precisión queda libre toda la cuenta del reloj.
const marcas={
  fantasma:[0,.84],libre:[0,.63],sector:[0,.61],crono:[1.85,.74],
  intervalos:[2.1,.7],duelo:[4.7,.81],sprint:[2.4,.73],parrilla:[5.12,.79],
  corte:[0,.73],pole:[2.13,.7],manga:[0,.73],final:[2.18,.78],debut:[4.75,.67],revancha:[2.3,.72]
}
export function fasePRL(e,t,meta){
  const [inicio,escala]=marcas[e.id]
  return meta?(t-FIRMA)*.94:(t-inicio)/escala
}

export function mensaje(e,t,config){
  const {final,otro,piloto,marca}=config
  const foto=e.id==='fantasma'
  const inicio=e.tomas.at(-1).inicio
  const duelo=e.id==='duelo'
  let panel=tomaActual(e,t).panel
  let color=e.color
  const campeonato=(config.campeonato||'Copa Mallorca').toLocaleUpperCase('es')
  const circuito=(config.circuito||'Palma').toLocaleUpperCase('es')
  if(foto&&!marca)panel=[piloto,'PRIMERA MARCA']
  if(!final){
    // Una sola tarjeta por dato, incluso cuando hay un contraplano.
    if(e.id==='crono'&&t>=e.tomas[1].inicio)panel=e.tomas[2].panel
    if(e.id==='pole'&&t>=e.tomas[1].inicio)panel=e.tomas[1].panel
    if(e.id==='revancha'&&t>=e.tomas[1].inicio)panel=e.tomas[1].panel
    if(e.id==='final'){
      panel=t<e.tomas[2].inicio?['PRL',campeonato]:t<inicio?[campeonato,'FINAL RACE']:['FINAL RACE',circuito]
    }
    if(e.id==='manga'&&t>=inicio)panel=['MANGA 2 / 3',circuito]
    if(e.id==='parrilla'&&t>=inicio)panel=['16 COCHES','3 VUELTAS']
    if(t>=inicio&&['intervalos','corte'].includes(e.id)){
      const n=Math.ceil(e.duracion-t)
      if(e.id==='intervalos')panel=['SALIDA INDIVIDUAL','00:0'+n]
      if(e.id==='corte')panel=['CORTE 1 / 2','0:40.00']
    }
    if(t>=e.duracion){
      panel=['PRL',({libre:'PISTA LIBRE',sector:'ENTRADA',intervalos:'00:00',fantasma:'VUELTA 1 / 10'})[e.id]||'GO GO GO']
    }
  }else{
    const r=lectura(e,config)
    panel=t<FIRMA?['PRL','META']:e.meta[otro?'otro':'mejor']
    if(t>=FIRMA&&e.id==='final'&&config.doblete)panel=['META P1  /  GENERAL P1','CAMPEÓN']
    if(t>=FIRMA&&foto){
      const n=config.vuelta??VUELTAS_FANTASMA
      const registro=Array.from({length:n},(_,i)=>marca?marca+(otro?12:-18)+3*(n-i-1):3040)
      const {numero,mejor,terminada}=tanda(marca,registro)
      panel=marca?[otro?'MEJOR DE LA TANDA  /  +0.12':'NUEVO RÉCORD  /  −0.18',
        '{piloto}  /  '+reloj(mejor)]:['PRIMERA MARCA','{piloto}  /  '+reloj(mejor)]
      if(!terminada)panel=[numero===9?'ÚLTIMA VUELTA':'VUELTA '+(numero+1)+' / '+VUELTAS_FANTASMA,
        marca?(otro?'+0.12':'−0.18'):reloj(mejor)]
    }
    if(t>=FIRMA&&duelo&&r.foto)panel=[(otro?'DERROTA':'VICTORIA')+'  /  '+Math.abs(r.margen).toFixed(2)+' S',otro?'VOLT':'{piloto}']
    if(t>=PODIO&&r.podio)panel=[e.id==='final'?'CAMPEÓN DE COPA':'GRAN PREMIO',r.orden[0]==='yo'?'{piloto}':'VOLT']
    if(t>=FIRMA&&duelo)color=otro?'#2198ff':e.color
    if(t>=FIRMA&&e.id==='crono')color=otro?'#ed9965':'#d3e7ff'
    if(t>=FIRMA&&e.id==='final'&&otro)color='#c2dcff'
    if(r.podio&&t>=PODIO)color='#ffca49'
  }
  const lineas=panel.map(s=>sustituir(s,piloto,reloj(marca)))
  return {lineas,color,doble:duelo&&!final&&t>=inicio&&t<e.duracion}
}

export function pantalla(){
  const c=document.createElement('canvas')
  c.width=2048;c.height=448
  const g=c.getContext('2d'),tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false,fog:false})
  // Dos barridos opuestos sobre las dos tintas del dibujo PRL original.
  const logo=document.createElement('canvas')
  logo.width=1280;logo.height=408
  paintPRL(logo.getContext('2d'),640,204,1234)
  const logotipo=new T.CanvasTexture(logo)
  logotipo.colorSpace=T.SRGBColorSpace
  const tiempo={value:0},fase={value:0},entrada={value:1}
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{tiempo,fase,entrada,logotipo:{value:logotipo}})
    s.fragmentShader='uniform float tiempo, fase, entrada; uniform sampler2D logotipo;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 uv=vMapUv, pixel=uv*vec2(400.,88.);
      float led=1.-smoothstep(.29,.56,length(fract(pixel)-.5));
      float peso=1.-smoothstep(.22,1.1,max(fwidth(pixel.x),fwidth(pixel.y)));
      float brillo=1.-smoothstep(0.,.1,abs(uv.x+uv.y*.08-fract(tiempo*.41)*1.72+.31));
      vec2 lectura=uv;
      float centro=smoothstep(.129,.177,uv.x)*(1.-smoothstep(.823,.871,uv.x));
      float avance=smoothstep(.0,.83,entrada-.14*(1.-uv.y));
      lectura.x+=centro*.047*pow(1.-avance,2.);
      vec3 muestra=texture2D(map,lectura).rgb;
      muestra=mix(muestra,vec3(.002,.007,.026),centro*(1.-avance));
      muestra+=vec3(.38,.16,.026)*centro*(1.-smoothstep(.012,.08,abs(uv.x-.055*uv.y-entrada)))*(1.-avance);
      if(fase>=0. && fase<1.04){
        float eje=uv.x-.085*(uv.y-.5);
        vec2 local=(uv-.5)*vec2(2.06,1.416)+.5;
        vec3 azul=vec3(.002,.286,.98),rojo=vec3(.98,.009,.031);
        vec3 fondo=vec3(.0018,.006,.024)+vec3(.001,.015,.048)*(1.-abs(eje-.5)*1.8);
        float lateral=abs(eje-.5);
        float guias=1.-smoothstep(.009,.014,abs(fract(lateral*23.+fase*1.3)-.5)*.04);
        fondo+=mix(azul,rojo,step(.5,eje))*smoothstep(.24,.51,lateral)*(.15+.54*guias);
        float corte=smoothstep(.0,.4,fase+.038)*1.2-.09;
        float u=local.x-.112*(local.y-.5);
        vec4 marca=texture2D(logotipo,local);
        float tinta=mix(1.-u,u,step(marca.r,marca.b));
        float mascara=(1.-smoothstep(corte-.065,corte,tinta))*marca.a;
        float destello=1.-smoothstep(.0,.155,abs(u-mix(-.24,1.24,smoothstep(.37,.81,fase))));
        vec3 color=mix(fondo,marca.rgb*1.24+destello*vec3(.91,.96,1.)*.64,mascara);
        float barrido=smoothstep(.786,1.03,fase)*1.41-.20;
        muestra=mix(color,muestra,1.-smoothstep(barrido-.042,barrido+.026,eje));
        muestra+=mix(rojo,azul,step(barrido,eje))*(1.-smoothstep(.014,.041,abs(eje-barrido)));
      }
      diffuseColor.rgb=muestra*mix(1.16,.52+1.04*led,peso)+brillo*(muestra*.22+.009);
    `)
  }
  const malla=new T.Mesh(new T.PlaneGeometry(12,2.625),mat)
  malla.position.set(0,4.62,-4.84)
  let anterior
  function titulo(texto,y,tamaño,max,color){
    g.font='italic 800 '+tamaño+'px Parrilla, sans-serif'
    g.fillStyle=color;g.textAlign='center';g.textBaseline='middle'
    g.fillText(texto,1024,y,max)
  }
  function actualizar(e,t,config){
    tiempo.value=t
    // El texto se pinta una vez por mensaje. El barrido se hace en la GPU.
    entrada.value=1
    if(!config.final&&e.id==='final'&&t>=e.tomas[2].inicio&&t<e.duracion){
      entrada.value=Math.min(1,(t-tomaActual(e,t).inicio)/.255)
    }
    fase.value=fasePRL(e,t,config.final)
    const {lineas,color,doble}=mensaje(e,t,config),clave=JSON.stringify([lineas,color,doble])
    if(anterior===clave)return
    anterior=clave
    g.fillStyle='#051126';g.fillRect(0,0,2048,448)
    for(const dir of [-1,1]){
      g.save()
      g.translate(dir<0?2048:0,0);g.scale(-dir,1)
      const bicolor=doble||lineas[1]==='GO GO GO'
      const tinte=bicolor?(dir<0?'#ff284f':'#168cff'):color
      const grad=g.createLinearGradient(0,0,900,0)
      grad.addColorStop(0,tinte+'b5');grad.addColorStop(.38,tinte+'47');grad.addColorStop(1,tinte+'00')
      g.fillStyle=grad;g.fillRect(0,0,920,448)
      if(lineas[1]==='GO GO GO'){
        for(let a=0;a<3;a++)for(let b=0;b<6;b++)if((a+b)%2===0){g.fillStyle='#ffffff71';g.fillRect(a*75,b*75,75,75)}
      }
      g.fillStyle=tinte
      for(let i=0;i<4;i++){
        g.globalAlpha=1-i*.145
        g.beginPath();g.moveTo(-125+i*73,-4);g.lineTo(-78+i*73,-4);g.lineTo(37+i*73,224)
        g.lineTo(-78+i*73,452);g.lineTo(-125+i*73,452);g.lineTo(-10+i*73,224);g.fill()
      }
      g.restore()
    }
    if(lineas[0]!=='PRL'){
      for(const x of [203,1845]){
        g.save();g.translate(x,224);g.transform(1,0,-.22,1,0,0)
        g.fillStyle='#03142cdb';g.fillRect(-182,-104,364,208)
        g.restore()
        paintPRL(g,x,224,238,'#f5fcff')
      }
    }
    g.shadowBlur=11;g.shadowColor=color+'77'
    if(lineas[0]==='PRL')paintPRL(g,1024,97,345,'#effaff')
    else titulo(lineas[0],95,120,1240,color)
    titulo(lineas[1],276,233,1350,'#f8fcff')
    g.shadowBlur=0
    tex.needsUpdate=true
  }
  return {malla,actualizar}
}
