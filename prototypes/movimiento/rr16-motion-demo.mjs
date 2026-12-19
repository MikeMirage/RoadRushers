import {emblem,animateReward} from '../../src/club-motion.js';
import {CanvasGarage} from '../../src/club-canvas-garage.js';
const $=x=>document.querySelector(x), garage=new CanvasGarage(()=>{});
const shots=[
 ['cup','Victoria','Copa giratoria, cartas y créditos','Evento completado','¡Victoria!',240,6,'cup','Borough Cooper','Faltan 4 cartas','6 / 10','Incluye +100 CR de la invitación.','Correr gratis'],
 ['gift','Regalo diario','Apertura y abono del regalo','Día 1 de 7','¡Premio recogido!',60,0,'gift','Mañana · 2 cartas','Si te saltas un día, conservas tu progreso.','','Siguiente paso · Gana tu primer coche','Ver siguiente paso'],
 ['invite','Invitación','Sobre y llamada a correr','Invitación · Solo hoy','Desafío del bosque',0,0,'invite','Lazos del Aserradero','1 vuelta · 3 rivales IA','','Termina y gana 100 CR extra.','Aceptar · Gratis'],
 ['garage','Nuevo coche','Entrega del coche en el garaje','Premio de colección','¡Nuevo coche!',0,0,'car','Borough Cooper','Ya está en tu garaje','','Siguiente paso · Liga Club','Ver siguiente paso'],
 ['crown','Ascenso','Trofeo de Club y acceso a Bosque','Dominio completo','¡Liga Bosque abierta!',0,0,'league','Käfer 63','Ya está en tu garaje','','Siguiente paso · Liga Bosque','Ver siguiente paso']
];
const icons=[['gift','Regalo'],['coin','Crédito'],['card','Carta'],['invite','Invitación'],['cup','Victoria'],['crown','Ascenso'],['flag','Meta'],['garage','Garaje'],['bolt','Acción'],['star','Hito'],['lock','Requisito'],['check','Logro']];
$('#icons').innerHTML=icons.map(([key,text])=>'<div>'+emblem(key,36)+'<small>'+text+'</small></div>').join('');
$('#tabs').innerHTML=shots.map(([key,title,desc],i)=>'<button data-key="'+i+'">'+emblem(key,34)+'<span><b>'+title+'</b><small>'+desc+'</small></span></button>').join('');
let index=0,stop,frame=0,seq=0;
const reduced=$('#reduce'), media=matchMedia('(prefers-reduced-motion:reduce)');
function player(i){
 const run=++seq;
 index=i;stop?.();cancelAnimationFrame(frame);
 const reducedNow=reduced.checked||media.matches;
 document.body.dataset.clubMotion=reducedNow?'off':'on';
 const [key,title,desc,tag,name,credits,cards,kind,model,caption,units,next,cta]=shots[i];
 const slot=$('#slot');
 for(const b of document.querySelectorAll('[data-key]'))b.setAttribute('aria-pressed',Number(b.dataset.key)===i);
 let extra='';
 if(kind==='cup')extra='<div class="pit-prize-stats"><strong class="celebration-net">+240 CR</strong><b>+60 XP</b></div><section class="pit-award" data-prize-cards><div><b>'+model+'</b><strong class="celebration-card-count">+6 cartas</strong></div><progress aria-label="Cartas" max="10" value="6"></progress><div><span>'+caption+'</span><b>'+units+'</b></div></section>';
 else extra='<div class="demo-item">'+(kind==='league'?'<img alt="" id="k"/>':'')+'<div>'+(credits?'<strong class="cash">+'+credits+' CR</strong>':'')+'<b>'+model+'</b><p>'+caption+'</p></div></div>';
 slot.innerHTML='<div class="pilot-dialog" open><header><span>PRL · MUESTRA</span><strong data-prize-wallet>600 CR</strong><button id="repeat" aria-label="Repetir animación">↻</button></header><div class="pilot-scroll"><div class="pilot-opening"><span class="pilot-kicker">'+tag+'</span><h2>'+name+'</h2><div data-prize-art class="'+(kind==='car'?'pilot-car-art':'')+'">'+(kind==='car'?'<span class="pilot-mini"><img alt="" id="k"></span>':'')+'</div>'+extra+'<p class="pilot-upnext">'+next+'</p><button class="pilot-launch" type="button" id="next">'+cta+'<span>→</span></button></div></div></div>';
 const d=slot.firstElementChild,wallet=d.querySelector('[data-prize-wallet]');
 const thumb=$('#k');
 if(thumb)garage.thumbnail(kind==='car'?'borough':'kafer').then(src=>{if(run===seq)thumb.src=src});
 $('#next').onclick=()=>player((i+1)%shots.length);
 $('#repeat').onclick=()=>player(i);
 stop=animateReward(d,{kind,credits,cards,reduced:reducedNow});
 const now=performance.now();
 function count(t){const a=reducedNow?1:Math.min(1,Math.max(0,(t-now-450)/600));wallet.textContent=(600+Math.round(credits*a))+' CR';if(a<1&&credits)frame=requestAnimationFrame(count)}
 count(now);
}
$('#tabs').onclick=e=>{const key=e.target.closest('button')?.dataset.key;if(key!=null)player(Number(key))};
reduced.addEventListener('change',()=>player(index));
function sync(){reduced.disabled=media.matches;if(media.matches)reduced.checked=true;player(index)}
media.addEventListener?.('change',sync);sync();