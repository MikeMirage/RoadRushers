import {bloqueo,curva} from './fantasma.js'
import {tomaActual} from './programas.js'
import {rodaje,lectura,jugadorX,enPista,avanceSalida,anticipacion,CRUCE,FIRMA,PODIO,FIN_GALA} from './llegada.js'
export const duracionPase=(e,config)=>config.final?(lectura(e,config).podio?FIN_GALA:PODIO):e.duracion+2.4

// Travelling corto a la altura del faro. El angular y el frenado
// se resuelven juntos. Se mantiene la pose hasta el corte a resultados.
function planoGanador(r,t,vertical,aspecto=16/9){
  const a=curva(CRUCE+.28,CRUCE+1.98,t),fin=curva(CRUCE+1.64,FIRMA,t)
  const x=5.13-1.65*a-.22*fin
  const hfov=vertical?38.8-2.4*fin:47.1-3.1*fin
  const lente=360/Math.PI*Math.atan(Math.tan(hfov*Math.PI/360)/aspecto)
  return [x,1.94-.73*a+.09*fin,25.64-.69*a-.28*fin,
    r.x-.19,.79+(vertical?.36:.06)*a,r.z+.22*(1-a),lente]
}

// Cámara, punto de mira y campo vertical de visión. Todas las trayectorias
// dependen del reloj de la secuencia, incluida la revisión hacia atrás.
export function camara(e,t,config){
  const s=tomaActual(e,t),i=e.tomas.indexOf(s)
  const u=e.id==='final'&&s.plano==='pareja'?curva(e.tomas[2].inicio,e.duracion,t):
    curva(s.inicio,e.tomas[i+1]?.inicio??e.duracion,t)
  const accion=bloqueo(t)
  if(config.vertical)return retrato(e,t,config,s,u)
  if(config.led)return [0,4.62,5,0,4.62,-4.85,40.5]
  if(config.final){
    const r=rodaje(e,config,t)
    if(t<CRUCE+.28){
      const lado=r.foto?0:r.x*.76
      return r.foto?[6.07,2.43,3.1,lado,.73,r.z*.8,51]:
        [-3.8+t*.65,1.69,8.6,lado,1.32,r.z+1,36+4*t]
    }
    if(t<FIRMA){
      const v=curva(CRUCE+.28,FIRMA,t)
      return r.derrapa?planoGanador(r,t,false):
        [5.3,1.63+.48*v,r.z-5.5-v*3,r.x,.81,r.z+1.25,35]
    }
    if(r.podio&&t>=PODIO){
      const a=1-(1-curva(PODIO+.13,PODIO+2.16,t))**2
      const deriva=curva(PODIO,PODIO+5,t)
      return [2.6*(1-a)+.35-.51*deriva,1.27+1.86*a,6.21+9.8*a-.6*deriva,-.12*(1-a),1.03+.43*a,1.19-1.69*a,28+4.4*a]
    }
    const v=curva(FIRMA,FIRMA+3.84,t)
    return [.75-v,3.21+.62*v,6.62-.58*v,0,4.13,-4.85,40-v*2]
  }
  if(enPista(e,t,config)){
    const v=curva(e.duracion-anticipacion,e.duracion-.98,t),z=avanceSalida(e,t)
    const x=jugadorX(e,config)
    return [x*.62,14.6+1.4*v,z-10.1-v,x*.61,.45,z+5.33,45.6+1.7*v]
  }
  if(e.id==='fantasma'&&!config.marca&&t>=2.55&&t<5.35)return [2-u,1.09,4.77+u,0,2.49,-4,45]
  if(!config.final&&['libre','sector','intervalos'].includes(e.id)){
    const inicio=e.id==='intervalos'?2.1:0
    if(t>=inicio&&t<inicio+(e.id==='intervalos'?2.6:1.73))return [1.73,1.6,8.78,0,2.47,-1,38]
  }
  switch(s.plano){
    case 'led':return [.94-.78*u,3.27+u*.36,5.7-u*.54,0,4.56,-4.85,39-1.3*u]
    case 'montaje':{
      const z=accion.zFantasma,x=-1.68
      const mirar=curva(2.55,3.33,t)
      return [x+6.5-u*2.28,1.76-u*.83,z+2.28+u*1.74,x,.29+mirar*.41,z+1.75*(1-u),41-7*u]
    }
    case 'llegada':return [5.85-u*2.3,1.04+u*.68,4.84+2.09*u,.05,.74+u*.43,-1.4+.6*u,38]
    case 'pareja':return [1.25-u*1.18,1.16+.66*u,9+u,0,1.81+u*.21,-1,34-2*u]
    case 'lado':return [6.23,.75+.24*u,-2.75+u*5,e.id==='libre'?2.2:e.id==='debut'?1.68:0,.79,e.id==='debut'?0:-1.56+1.16*u,46]
    case 'salida':return [3.8-.92*u,1.44+.36*u,-3.73-u*.42,1,.64,1.5,48]
    case 'vertical':return [.6,12.65-3.38*u,1.35+u*1.5,0,0,0,42]
    case 'rueda':return [2.23-u*.22,.32+.09*u,.55+1.55*u,.77,.36,1.21,32]
    case 'frontal':return [0,.44+.5*u,6.25+2.36*u,0,1.62+u*.51,-1,40-4*u]
    case 'fuga':return [2.32-u*.59,1.24,-1.83,0,1,4+t*8,40-17*u]
    case 'reloj':return [-1.04+u,2.95-u*1.66,4.32+4.12*u,0,3.42-u*1.37,-4.55+u*3,40-5*u]
    case 'rival':return [-4.14+u*.81,.43+u*.35,3.94,-1.68,.65,.36,35-3*u]
    case 'piloto':return [4.14-u*.81,.43+u*.35,4.09,1.68,.65,.36,35-3*u]
    case 'barrido':return [5.65-10.7*u,3.87-u*2.8,4.2+u*2,0,.8,-3+u*2.7,46]
    case 'campo':return [3.1-2.6*u,3.25-1.86*u,9.35-u*.92,0,1.87,-1.61,39-3*u]
    case 'aerea':return [4+u,24-13*u,3+13*u,0,0,e.coches>4?-23+18*u:-4+u*2,62-18*u]
    case 'pasillo':return [0,1.14,-16+16*u,0,1.01,8,68]
    case 'bajo':return [-1.58+1.4*u,.15+.31*u,4.28+.9*u,0,.65,.73,40]
    case 'lateral':return [6.24-u*3.49,.9+.41*u,1.73+6*u,0,.79,0,37+u*2]
    default:throw new Error('Falta el plano '+s.plano)
  }
}

// En vertical el encuadre se decide por plano. La óptica fija la altura en
// pantalla del motivo, con un límite horizontal para teléfonos estrechos.
function retrato(e,t,c,s,u){
  const aspecto=c.aspecto||440/956
  const lente=(vertical,ancho)=>Math.max(vertical,360/Math.PI*Math.atan(Math.tan(ancho*Math.PI/360)/aspecto))
  const tablero=()=>[.13-.24*u,2.27+.56*u,10.3-u*.52,0,3.11,-2.4,lente(69,45.3)]
  if(c.led)return [0,4.62,6,0,4.62,-4.84,lente(64,59.5)]
  if(c.final){
    const r=rodaje(e,c,t)
    if(t<CRUCE+.28){
      return r.foto?[8.6,6.5,6.9,r.x*.16,.9,r.z*.76,lente(71,39)]:
        [-1.67+t*.92,4.9-1.5*u,10.72,r.x,.76,r.z+1.48,lente(56,27)]
    }
    if(t<FIRMA){
      const v=curva(CRUCE+.28,FIRMA,t)
      return r.derrapa?planoGanador(r,t,true,aspecto):
        [3.98,2.68+.78*v,r.z-6.4-v*2.1,r.x,.98,r.z+1.42,lente(57,28)]
    }
    if(r.podio&&t>=PODIO){
      const a=1-(1-curva(PODIO+.16,PODIO+2.45,t))**2
      const d=curva(PODIO+1.95,FIN_GALA,t)
      const distancia=9.8+57.54*a
      const vertical=360/Math.PI*Math.atan((5.98+11.75*a)/distancia)
      return [1.15*(1-a)+.34-.68*d,7.44+10.26*a,8.18+56.82*a-.3*d,
        -.08*(1-a),6.69-7.54*a,-1.42+1.42*a,lente(vertical,vertical*.466)]
    }
    return tablero()
  }
  if(enPista(e,t,c)){
    const v=curva(e.duracion-anticipacion,e.duracion-.98,t),z=avanceSalida(e,t)
    const x=jugadorX(e,c)
    return [x*.43,16.8+.6*v,z-11.9,x*.42,.45,z+5, lensGrid(v)]
  }
  function lensGrid(v){return lente(65+2*v,34)}
  if(['libre','sector','intervalos'].includes(e.id)){
    const inicio=e.id==='intervalos'?2.1:0
    if(t>=inicio&&t<inicio+(e.id==='intervalos'?2.6:1.73))return tablero()
  }
  if(e.id==='fantasma'&&!c.marca&&s.plano==='montaje')return tablero()
  switch(s.plano){
    case 'led':case 'reloj':return tablero()
    case 'montaje':{
      const f=bloqueo(t),z=f.zFantasma
      return [1.55-u*1.3,4.12-u*2, z+5.6+u*.85,-1.68,.82,z+.48*(1-u),lente(65,32)]
    }
    case 'llegada':return [2.87-u*2.22,5.05+u*1.1,9.46+u*1.15,.1,.95,-1.86+1.31*u,lente(72,37)]
    case 'pareja':case 'campo':return [1.05*(1-u),3.55+1.26*u,12.58+.63*u,0,1.63,-1.24,lente(70,40.6)]
    case 'rival':case 'piloto':{
      const lado=s.plano==='rival'?-1:1
      return [lado*(3.34-u*.81),1.21+u*.56,6.72,lado*1.68,1.11,.36,lente(62,32.7)]
    }
    case 'aerea':return [1.36+u,27-12*u,7.1+11*u,0,0,e.coches>4?-18+14*u:-3+u*2,lente(63,33)]
    case 'vertical':return [.32,12.45-2.47*u,1.23+u*2.05,0,0,0,lente(56,24)]
    case 'rueda':return [2.13,.53+.33*u,.21+1.74*u,.82,.55,1.28,lente(54,27)]
    case 'barrido':return [4.48-8.9*u,5.23-u*2.2,9.86+u*1.83,0,1.14,-3+u*2.64,lente(70,36)]
    case 'pasillo':return [0,1.07,-16+14.1*u,0,.31,8,lente(73,46)]
    case 'fuga':return [2.32-u*.59,3.1,-3.4,0,1,4+t*8,lente(61,33)]
    case 'frontal':case 'bajo':return [.52*(1-u),1.08+.67*u,6.9+1.86*u,0,1.14,.4,lente(54,28)]
    case 'lado':case 'lateral':return [5.63-2.22*u,2.6+.97*u,5.87+u*3,e.id==='debut'?1.68:0,.82,0,lente(70,37)]
    case 'salida':return [3.14-.82*u,2.1+.74*u,-5.74-u*.42,0,.9,.78,lente(68,35)]
    default:throw new Error('Falta el plano vertical '+s.plano)
  }
}
