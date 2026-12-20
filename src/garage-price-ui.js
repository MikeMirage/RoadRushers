import {garageIcon} from './garage-icons.js';

// The visual amount and its spoken equivalent always come from the same quote.
export function modelCards(n){
  return n+(n===1?' carta':' cartas');
}
export function amount(kind,n,size=18){
  const name=kind==='card'?modelCards(n):n+(n===1?' crédito':' créditos');
  return `<span class="prl-amount" role="img" aria-label="${name}" title="${name}">${garageIcon(kind,size)}${n}</span>`;
}
export function partPrice(cards,price,size=18){
  return `<span class="bay-price">${cards?amount('card',cards,size):''}${price?amount('coin',price,size):''}</span>`;
}
export function partState(kind){
  const name={installed:'Instalado',owned:'En propiedad',lock:'Bloqueado',upgrade:'Mejora disponible'}[kind];
  return `<span class="part-state" role="img" aria-label="${name}" title="${name}">${garageIcon(kind,18)}</span>`;
}
export function cardChange(balance,cards,creditGap){
  const gap=cards-balance;
  if(gap>0||creditGap>0){
    return '<strong class="bay-short">'+garageIcon('lock',15)+'Falta'+(Math.max(0,gap)+Math.max(0,creditGap)>1?'n ':' ')+
      partPrice(Math.max(0,gap),Math.max(0,creditGap),16)+'</strong>';
  }
  const left=balance-cards;
  return `<strong class="bay-after" role="img" aria-label="Tienes ${modelCards(balance)}. Quedarán ${modelCards(left)}">${garageIcon('card',17)}${balance}${garageIcon('arrow',15)}${left}</strong>`;
}
