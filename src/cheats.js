import {VEHICLES} from './game-catalog.js';
import {LEAGUES} from './economy-config.js';
import {driverRank} from './driver-rank.js';
import {parts} from './car-progression.js';

const balance=1000000;
export function applyCheat(s,action){
  if(action==='all'||action==='cars'){
    s.owned=VEHICLES.map(v=>v.id);
    for(const id of s.owned)s.levels[id]??=1;
    if(action==='cars')return;
    s.opened=LEAGUES.map(l=>l.id);
    s.testAccess=true;
    s.components??={};
    for(const id of s.owned){
      s.levels[id]=5;
      s.components[id]=Object.fromEntries(parts.map(({key})=>[key,{owned:3,grade:3}]));
    }
    return;
  }
  if(action==='level'){s.xp=driverRank(s.xp).next?.xp??s.xp;return;}
  if(action==='cards'){
    for(const v of VEHICLES)s.cards[v.id]=(s.cards[v.id]||0)+150;
    return;
  }
  if(action==='funds'){
    if(s.testBalance==null){s.testBalance=s.credits;s.credits=balance;}
    else {s.credits=s.testBalance;delete s.testBalance;}
    return;
  }
  if(action==='cash'){if(s.testBalance==null)s.credits+=10000;return;}
  throw Error('Acción desconocida');
}
export function renderCheats(s,active){
  const {rank,next}=driverRank(s.xp),unlimited=active&&s.testBalance!=null;
  const unlocked=active&&s.testAccess;
  const row=(key,title,note,badge,disabled=false)=>`<button type="button" data-cheat="${key}" ${disabled?'disabled':''}>
    <span><b>${title}</b><small>${note}</small></span><strong>${badge}</strong></button>`;
  return `<section class="cheat-sheet">
    <div class="cheat-status"><b>CHEATS</b><span>${active?'PRUEBA ACTIVA':'SOLO LOCAL'}</span></div>
    <p>${active?'Usas una copia de esta pestaña. Puedes volver a tu partida en cualquier momento.':'El primer truco abre una copia temporal de tu partida. Las pruebas quedan fuera de la clasificación online.'}</p>
    ${row('all','Desbloquear todo','Coches, ligas, piezas y pinturas','✓',unlocked)}
    ${row('cars','Solo coches','Toda la colección de serie',s.owned.length+' / '+VEHICLES.length,s.owned.length===VEHICLES.length)}
    ${row('level','Subir de nivel',rank.title+' · '+s.xp+' XP',next?'NV. '+next.level:'MÁX.',!next)}
    ${row('funds','Créditos ilimitados',unlimited?'Pulsa para recuperar el saldo anterior':'El saldo se repone tras cada compra',unlimited?'ON ∞':'OFF')}
    ${row('cash','Añadir créditos',unlimited?'Saldo ilimitado':s.credits+' CR','+10 000',unlimited)}
    ${row('cards','Añadir cartas','Para cada modelo','+150')}
    ${active?row('leave','Volver a mi partida','Descarta la copia de prueba','↩'):''}
  </section>`;
}
