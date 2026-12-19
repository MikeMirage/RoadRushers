// Proposal sandbox only. Never imports game storage or modifies a player profile.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const c=JSON.parse(readFileSync(new URL('./balance.json',import.meta.url),'utf8'));
let seed=20261102;
const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2**32;};
const sum=a=>a.reduce((s,n)=>s+n,0);
const q=(a,p)=>a[Math.floor((a.length-1)*p)];
const runs=10000,duels=100,club=c.leagues[0];
assert(c.leagues.every(l=>l.fee>0&&l.prize===l.fee*2));
assert(c.upgradeCards.length===4);
const rows=[];
for(const winRate of [.35,.5,.65]){
 const wallets=[],recoveries=[];
 for(let player=0;player<runs;player++){
  let wallet=c.startingCredits,recovery=0;
  for(let race=0;race<duels;race++){
   // Conservative policy: restore five-entry bankroll; every free race ends last.
   while(wallet<club.fee*5){wallet+=c.freeRacePrizes.at(-1);recovery++;}
   wallet-=club.fee;
   if(random()<winRate)wallet+=club.prize;
   assert(Number.isInteger(wallet)&&wallet>=0);
  }
  wallets.push(wallet);recoveries.push(recovery);
 }
 wallets.sort((a,b)=>a-b);recoveries.sort((a,b)=>a-b);
 rows.push(`| ${winRate*100}% | ${Math.round(sum(recoveries)/runs*10)/10} | ${q(recoveries,.5)} | ${q(wallets,.1)} | ${q(wallets,.5)} | ${q(wallets,.9)} |`);
}
const first=Math.ceil((c.unlockCards.series-c.firstContractCards)/c.focusCardsPerFinish);
const second=Math.ceil(c.unlockCards.series/c.focusCardsPerFinish);
assert.equal(first,3);assert.equal(second,5);
console.log(`# Comprobación numérica · propuesta v2

Reproducible: \`node docs/economy/simulate.mjs\`. Semilla inicial 20261102.
No toca el juego ni el guardado. 10.000 perfiles por tasa; 100 duelos Club por perfil.
Política: antes de apostar, recuperar hasta cinco entradas con carreras gratuitas en último puesto.
No incluye compras, mejoras, cajas, torneos, licencias ni ascensos. Los percentiles son de este modelo, no de jugadores reales.

| Victoria | Recuperaciones medias | Recuperaciones P50 | Saldo P10 | Saldo P50 | Saldo P90 |
| --- | ---: | ---: | ---: | ---: | ---: |
${rows.join('\n')}

La recuperación es una carrera adicional, no una devolución automática. Una política tan prudente exige demasiadas carreras gratuitas al novato durante 100 duelos: probar reservas sugeridas de 3–5 entradas y dificultad Club antes de cerrar balance. No compensar derrotas ocultamente.

Primer Serie: ${first} finales; siguiente Serie: ${second}; cuarta posesión: ${first+second} finales dirigidos sin cajas. No demuestra acceso a Bosque: falta dominio de duelos.

## Valor esperado y sumideros

${c.leagues.map(l=>`- ${l.id}: entrada ${l.fee}; valor esperado a 35/50/65% = ${[-.3,0,.3].map(m=>Math.round(m*l.fee)).join(' / ')} CR por duelo.`).join('\n')}

${c.tournaments.map(t=>`- ${t.id}: netos ${t.prizes.map(p=>p-t.fee).join(' / ')} CR; expectativa equiprobable ${sum(t.prizes)/4-t.fee} CR por torneo.`).join('\n')}

Mejorar N1–N5 consume ${sum(c.upgradeCards)} cartas y ${Object.entries(c.upgradeCredits).map(([k,v])=>`${k}: ${sum(v)} CR`).join('; ')}.

Antes de producción: simulación completa de todos los modelos, decisiones de gasto, tasas de victoria por circuito, cartas sobrantes, progresión de licencias y distribución del tiempo hasta cada liga.
`);
