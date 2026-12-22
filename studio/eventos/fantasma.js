import {VUELTAS_FANTASMA} from './programas.js'
export const saturar=x=>Math.max(0,Math.min(1,x))
export function curva(a,b,x){
  const t=saturar((x-a)/(b-a))
  return t*t*(3-2*t)
}
// La referencia de la tanda se conserva. Una primera vuelta sin récord
// previo permite tener referencia desde la vuelta siguiente.
export function tanda(marca, vueltas){
  const valida=t=>Number.isFinite(t)&&t>0
  const hechas=vueltas.slice(0,VUELTAS_FANTASMA)
  const referencia=valida(marca)?marca:hechas.find(valida)??null
  const tiempos=hechas.filter(valida)
  const mejor=tiempos.length?Math.min(...tiempos):null
  return {referencia,mejor,numero:hechas.length,terminada:hechas.length===VUELTAS_FANTASMA,
    diferencia:referencia&&mejor?mejor-referencia:null,
    nuevaMarca:mejor!==null&&(!valida(marca)||mejor<marca)}
}
export const llegadaFantasma=5.25, entradaPiloto=5.45, llegadaPiloto=7.45
export function bloqueo(t,hayMarca=true){
  const frenar=(inicio,fin)=>-9*(1-curva(inicio,fin,t))**1.15
  return {
    avance:hayMarca?curva(2.6,llegadaFantasma,t):0,
    zFantasma:frenar(2.45,llegadaFantasma),
    zPiloto:frenar(entradaPiloto,llegadaPiloto),
    visible:hayMarca&&t>=2.55,
    piloto:t>=entradaPiloto
  }
}
export const reloj=c=>Math.floor(c/6000)+':'+String(Math.floor(c/100)%60).padStart(2,'0')+'.'+String(c%100).padStart(2,'0')
