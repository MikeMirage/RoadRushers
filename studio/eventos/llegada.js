import {curva} from './fantasma.js'

// Reloj del pase. Todos los coches usan la misma línea y la misma escala
// temporal. Cambiar de cámara no reinicia su recorrido ni los cañones.
export const CRUCE=1.28,FIRMA=4.48,RESULTADO=5.61,PODIO=8.4
export const FIN_GALA=PODIO+6.55, FOTO_GALA=PODIO+4.68
export const conPodio=e=>e.id==='final'||e.id==='parrilla'
export const conRival=(e,c)=>e.coches>1||e.id==='fantasma'&&!!c.marca
export const jugadorX=(e,c)=>conRival(e,c)?1.68:0
export const anticipacion=1.58
export const enPista=(e,t,c)=>!c.final&&!c.led&&t>=e.duracion-anticipacion
export const avanceSalida=(e,t)=>8*Math.max(0,t-e.duracion)**2

// Orden de paso y clasificación general son datos distintos. Los valores
// de ensayo sirven únicamente para el visor y no escriben ninguna partida.
export function lectura(e,c){
  const puesto=c.puesto??({
    final:c.otro||c.doblete?1:2,parrilla:c.otro?8:1,manga:c.otro?3:1,sprint:c.otro?3:1
  }[e.id]??(c.otro&&e.coches>1?2:1))
  const anterior=e.coches>1?puesto>1:!!c.otro
  const juntos=conRival(e,c)&&c.paso==='cerca'
  const margen=c.margen??(juntos?(anterior?-.12:.18):(anterior?-3.24:3.24))
  const gapPrimero=c.gapPrimero??(puesto===1?0:puesto===2?Math.max(0,-margen):3.78+(puesto-3)*1.1)
  const podio=conPodio(e)&&c.confirmado!==false
  const orden=e.id==='final'?
    (c.otro?['rival','yo','tercero']:['yo','rival','tercero']):
    (puesto===1?['yo','rival','tercero']:puesto===2?['rival','yo','tercero']:
     puesto===3?['rival','tercero','yo']:['rival','tercero','cuarto'])
  const derrapa=c.maniobra?c.maniobra==='freno':
    (e.id==='crono'||e.id==='corte'||(e.coches>1&&puesto===1))
  return {puesto,primero:puesto===1,gapPrimero,margen,derrapa,podio,orden,
    foto:conRival(e,c)&&Math.abs(margen)<.5,
    rival:conRival(e,c)&&Math.abs(margen)<1.45,
    fiesta:e.coches>1||e.id==='fantasma'&&!!c.marca&&!c.otro||e.id==='crono'}
}

export function rodaje(e,c,t){
  const r=lectura(e,c),dt=t-CRUCE
  // Se frena una vez pasada la célula. El morro vuelve hacia el
  // objetivo mientras el eje trasero aún se desplaza hacia el exterior.
  const v=16.4,x=jugadorX(e,c),d=1.62
  const frena=r.derrapa?Math.max(0,dt-.24):0
  const u=Math.min(1,frena/d)
  const z=.27+v*(frena>0?.24+d*u*(1-.5*u):dt)
  const giro=curva(.18,.92,u),apoyo=curva(0,.26,u)
  const lateral=curva(0,.71,u),vuelta=curva(.73,1,u)
  const lado=x+(3.15-x)*lateral-.125*vuelta
  const yaw=.19*apoyo-.995*giro+.1*vuelta
  const rebote=frena>d?Math.sin((frena-d)*16)*Math.exp(-6*(frena-d)):0
  const freno=curva(0,.26,u)*(1-curva(.74,1,u))-.51*rebote
  const balanceo=.041*Math.sin(u*Math.PI*2.41)*freno+.032*rebote
  const direccion=-.38*curva(.04,.31,u)+.8*curva(.29,.7,u)-.23*vuelta
  return {...r,x:lado,z,yaw,freno,balanceo,direccion,deslizamiento:u,
    zRival:.27+v*(dt-r.margen),edad:dt+r.gapPrimero}
}
export function estados(e,c){
  const r=lectura(e,c)
  return [
    {inicio:0,nombre:r.foto?'Foto de meta':'Paso por meta',accion:r.foto?'La diferencia es inferior a medio segundo. El objetivo recoge ambos morros en la línea.':'La cámara sigue tu coche. Los rivales que ya terminaron dejan libre la llegada.'},
    {inicio:CRUCE,nombre:r.derrapa?'Frenada':'Vuelta de honor',accion:r.derrapa?'El peso cae sobre el tren delantero, la trasera se abre y el piloto contravolantea. El coche se asienta en tres cuartos frente a la cámara.':'El coche sigue rodando más allá de la célula. Una cámara baja acompaña su paso.'},
    {inicio:FIRMA,nombre:'Firma PRL',accion:'El azul y el rojo se cruzan en la pantalla. El brillo diagonal abre paso al resultado.'},
    {inicio:RESULTADO,nombre:'Resultado',accion:e.meta.texto},
    ...(r.podio?[{inicio:PODIO,nombre:'Podio',accion:e.id==='final'?'La clasificación general decide el podio. Una espiral dorada reúne los vóxeles de la copa sobre los tres coches.':'Los coches de los tres primeros se reúnen alrededor del ganador. Los vóxeles del fondo se unen para formar la copa del Gran Premio.'}]:[])
  ]
}
