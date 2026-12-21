// Hipótesis aislada para estudiar partidas futuras verificadas.
// Campaña y Perfil no importan esta calculadora. Nunca recibe un guardado del juego.
const natural=n=>Number.isSafeInteger(n)&&n>=0;
const check=(ok,message)=>{if(!ok)throw Error(message)};
export const ensayoInicial=()=>({rating:1000,sequence:0});
export function resultadoCompetitivoVerificado(ensayo,receipt){
  const {rating,sequence:previous}=ensayo;
  const {mode,opponent,opponentRating,outcome,sequence}=receipt;
  check(natural(rating)&&natural(previous)&&!('campaign' in ensayo)&&!('xp' in ensayo),'Se requiere un ensayo independiente');
  check(mode==='competitive' && ['ai','human'].includes(opponent),'Resultado no competitivo');
  check(['win','loss','draw'].includes(outcome) && natural(opponentRating),'Rival o resultado inválido');
  check(sequence===previous+1&&natural(sequence),'Secuencia competitiva repetida o incompleta');
  const expected=1/(1+10**((opponentRating-rating)/400));
  const delta=outcome==='draw'?0:outcome==='win'?Math.max(1,Math.round(24*(1-expected))):-Math.max(1,Math.round(24*expected));
  const next=Math.max(0,rating+delta);
  check(natural(next),'Resultado inválido');
  return {rating:next,sequence};
}
