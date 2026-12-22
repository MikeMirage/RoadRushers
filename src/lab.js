import './lab.css';
import baseline from './lab-baseline.json';
import profiles from './lab-profiles.json';
import {prices} from './dplus-catalog.js';
import {VEHICLES} from './game-catalog.js';
import {defaults} from './dplus-settings.js';
import {odds,types,rollPack,supply,discoveries,dailyOffers} from './dplus.js';
import {RANKS,driverRank} from './driver-rank.js';
import {discoveryWindow,carStatus,freeRacePrizes} from './economy-config.js';
import {canEnterEvent} from './pilot-license.js';

const $=id=>document.getElementById(id);
const fmt=n=>Math.round(n).toLocaleString('es-ES',{useGrouping:'always'});
const compact=n=>n>=1e6?+(n/1e6).toFixed(2)+' M':n>=1000?+(n/1000).toFixed(1)+'k':fmt(n);
const pct=x=>Math.round(100*x)+'%';
const signed=x=>(x>0?'+':'')+fmt(x);
const colour=['#c0fa46','#6bd9ff','#ffbf5b','#a791fa','#f77796','#718ba8'];
const byId=new Map(VEHICLES.map(v=>[v.id,v]));
const models=prices.slice().sort((a,b)=>a.cards-b.cards);
const labels={price:'Precio de adquisición · CR',unlockCards:'Cartas de adquisición',workshop:'Taller · CR',yieldCR:'Premios de carrera gratis',quantity:'Cartas por línea de sobre',discovery:'Frecuencia de descubrimiento',ownedBias:'Prioridad de coches propios'};
const sections={balance:'Balance',curvas:'Precios',perfiles:'20 perfiles',sobres:'Sobres',partida:'Partida',informe:'Informe'};
const metrics={owned:'Garaje',max:'Al máximo',cr:'Saldo CR',ready:'Listos',gems:'Gemas',boxes:'Sobres',xp:'XP'};
const expenses={fees:'Entradas',cars:'Coches',tune:'Taller',market:'Mercado',packs:'Sobres'};
const categories=['Estándar','Deportivos','Todoterreno','Superdeportivos'];
const option=(v,t,chosen)=>`<option value="${v}" ${chosen?'selected':''}>${t}</option>`;
const list=(o,current)=>Object.entries(o).map(([v,t])=>option(v,t,v===current)).join('');
const table=(cols,rows)=>`<div class="scroll"><table><thead><tr>${cols.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr class="${r.selected?'selected':''}">${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const kpis=items=>`<div class="metrics">${items.map(([t,v,d])=>`<div><label>${t}</label><b>${v}</b><span>${d}</span></div>`).join('')}</div>`;
const legends=t=>`<div class="legends">${t.map((v,i)=>`<span class="swatch" style="--line:${colour[i]}">${v}</span>`).join('')}</div>`;
const bar=values=>`<div class="bar">${values.map((n,i)=>`<span style="background:${colour[i]};width:${100*n/Math.max(1,values.reduce((a,b)=>a+b))}%"></span>`).join('')}</div>`;
const download=(file,str)=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([str],{type:file.endsWith('csv')?'text/csv':'application/json'}));a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};
const read=(storage,key)=>{try{return JSON.parse(window[storage].getItem(key));}catch{return null;}};
const settings={...defaults};
const original=baseline.results;
let data=original.slice(),index=15,pass=0,day=365,metric='owned',priceKey='cr',category=-1,selected='fairwind',worker,step=0,opening=null;
const current=()=>index*2+pass;
const at=(r,d=day)=>r.samples.find(v=>v.day===d);
const profile=()=>profiles[index];
const section=()=>Object.hasOwn(sections,location.hash.slice(1))?location.hash.slice(1):'balance';
const signature=()=>JSON.stringify(settings);
const preset=()=>({...settings,seed:seed()});
const seed=()=>Number($('seed').value)||baseline.seed;
const changed=()=>signature()!==JSON.stringify(defaults)||seed()!==baseline.seed;
const message=(t,active=false)=>{$('notice').textContent=t;$('notice').className=active?'busy':'';};
function chart(x,series,axis='D',highlight=-1){
 const w=matchMedia('(max-width:590px)').matches?350:680,h=w<400?217:240;
 const l=48,r=w-21,b=h-27,max=Math.max(1,...series.flatMap(s=>s.values));
 const X=n=>l+(r-l)*(n-x[0])/(x.at(-1)-x[0]||1),Y=n=>b-(b-16)*n/max;
 const ticks=Array.from({length:5},(_,i)=>i/4);
 const ticksX=[...new Set(ticks.map(n=>x.reduce((a,v)=>Math.abs(v-x.at(-1)*n)<Math.abs(a-x.at(-1)*n)?v:a)))];
 return legends(series.map(s=>s.name))+`<svg role="img" aria-label="${series.map(s=>s.name).join(' y ')}" class="graph" viewBox="0 0 ${w} ${h}" fill="none" font-size="11">
 ${ticks.map(t=>`<path stroke="#28394d" d="M${l} ${Y(max*t)}H${r}"/><text fill="#aabbd0" x="${l-7}" y="${Y(max*t)+4}" text-anchor="end">${compact(max*t)}</text>`).join('')}
 ${ticksX.map(n=>`<text fill="#aabbd0" x="${X(n)}" y="${h-5}" text-anchor="middle">${axis}${n}</text>`).join('')}
 ${highlight>=0?`<path stroke="#63788f" stroke-dasharray="3 4" d="M${X(highlight)} 10V${b}"/>`:''}
 ${series.map(({values},i)=>`<g stroke="${colour[i]}"><polyline stroke-width="2.4" points="${values.map((v,j)=>X(x[j])+','+Y(v)).join(' ')}" stroke-linejoin="round" ${i===2?'stroke-dasharray="4 5"':''}/>${values.map((v,j)=>`<circle cx="${X(x[j])}" cy="${Y(v)}" r="${x[j]===highlight?4:values.length<40?2:1}" fill="${colour[i]}"><title>${axis}${x[j]} · ${fmt(v)}</title></circle>`).join('')}</g>`).join('')}</svg>`;
}
function balance(){
 const r=data[current()],other=data[current()^1],x=at(r),p=profile(),base=at(original[current()]);
 const flow=Object.values(expenses).map((_,i)=>x[Object.keys(expenses)[i]]);
 const left=x.inflow?x.cr/x.inflow:0,ratio=x.races?pct(x.loans/x.races):'—';
 const lines=[r,other].map(row=>({name:row.pass?'PocketPass*':'Gratis',values:row.samples.map(y=>y[metric])}));
 if(r!==original[current()])lines.push({name:'Base publicada',values:original[current()].samples.map(y=>y[metric])});
 const pilot=r.garage.find(v=>v.max)||r.garage[0];
 return kpis([['Garaje',x.owned+'/100',signed(x.owned-base.owned)+' vs. base'],['Al máximo',x.max,x.mid+' al 50–99%'],['Saldo CR',compact(x.cr),fmt(x.gems)+' gemas'],['Sobres',fmt(x.boxes),fmt(x.races)+' salidas']])+
 `<article><div class="headline"><h2>Progreso hasta D365</h2><select aria-label="Métrica" id="metric">${list(metrics,metric)}</select></div>
 ${chart(r.samples.map(y=>y.day),lines,'D',day)}
 <p class="hint">${p.name} · ${p.mode} · ${p.days.length} días previstos por semana · ${p.slots} × ${p.minutes} min. En D${day} tiene licencia ${x.rank} y ha usado préstamos en el ${ratio} de sus salidas.</p></article>
 <article><div class="headline"><h2>Flujo de créditos · D${day}</h2><small>${pct(left)} en caja</small></div>
 ${bar([...flow,x.cr])}${legends([...Object.values(expenses),'Saldo'])}
 ${table(['Concepto','CR','% ingreso'],[['Ingreso bruto',fmt(x.inflow),'—'],...Object.entries(expenses).map(([k,t])=>[t,'−'+fmt(x[k]),pct(x[k]/(x.inflow||1))]),['Saldo final',fmt(x.cr),pct(left)]])}
 <p class="hint">${left>.3&&day>=30?'Saldo alto. Revisa las salidas de CR y el ritmo de obtención de cartas.':x.ready&&left<.05?'Hay modelos listos y poca liquidez. Revisa los precios de adquisición.':'Los ingresos incluyen los premios de bienvenida y los extras de sobres.'}</p></article>
 <article><h2>Desglose por licencia</h2><p class="hint">Desde el ascenso hasta el siguiente o el corte seleccionado.</p>
 ${table(['Licencia','Día','Entrada CR','Gasto CR','Neto CR'],r.tiers.filter(t=>t.day<=day).map((t,i)=>{
 const next=r.tiers[i+1]?.day<=day?r.tiers[i+1]:x,inc=next.inflow-t.inflow,delta=next.cr-t.cr;
 return [t.rank,t.day,fmt(inc),fmt(inc-delta),signed(delta)];}))}</article>
 ${pilot?`<article class="feature"><img src="./assets/prl/shots/${byId.get(pilot.id).model}/ataque.webp" alt=""><div><small>Garaje final · D365</small><h2>${byId.get(pilot.id).name}</h2><p>${pct(pilot.progress)} de mejora · ${r.final.max} MAX en total</p></div></article>`:''}
 <article><details><summary>Ver garaje al año · ${r.final.owned}</summary>${table(['Modelo','Taller','Estado'],r.garage.map(g=>[byId.get(g.id).name,pct(g.progress),g.max?'MAX':g.progress?'Mejorado':'Serie']))}</details></article>`;
}
const preview=v=>({...v,cr:Math.round(v.cr*settings.price),cards:Math.round(v.cards*settings.unlockCards),up:Math.round(v.up*settings.workshop)});
function curves(){
 const rows=models.filter(v=>category<0||v.c===category);
 if(!rows.some(v=>v.id===selected))selected=rows[0].id;
 const v=preview(rows.find(v=>v.id===selected)),m=byId.get(v.id);
 const keys={cr:'Adquisición · CR',cards:'Adquisición · cartas',up:'Taller · CR',uc:'Taller · cartas'};
 return `<article><div class="headline"><h2>Curva de costes</h2><select aria-label="Tipo de coste" id="priceKey">${list(keys,priceKey)}</select></div>
 <select aria-label="Categoría" id="category">${option(-1,'Todo el catálogo',category<0)}${categories.map((n,i)=>option(i,n,i===category)).join('')}</select>
 ${chart(rows.map((_,i)=>i+1),[{name:'Propuesta',values:rows.map(v=>preview(v)[priceKey])},{name:'Base',values:rows.map(v=>v[priceKey])}],'#',rows.findIndex(v=>v.id===selected)+1)}
 <p>Ordenados por cartas de adquisición. Toca un nombre en la tabla para localizarlo. Los totales de taller son estimaciones al modificar el multiplicador, por redondeo de cada grado.</p></article>
 <article class="feature"><img src="./assets/prl/shots/${m.model}/ataque.webp" alt=""><div><small>${categories[v.c]} · ${v.score} pts</small><h2>${m.name}</h2><p>Adquirir · ${fmt(v.cards)} cartas y ${fmt(v.cr)} CR</p><p>Taller · ${fmt(v.uc)} cartas y ${fmt(v.up)} CR</p></div></article>
 <article><div class="headline"><h2>${rows.length} modelos</h2><button id="pricesCsv">Precios CSV ↓</button></div>
 ${table(['Modelo','Cartas','CR','Taller CR','Cartas taller'],rows.map(base=>{
 const a=preview(base),row=[`<button data-car="${a.id}">${byId.get(a.id).name}</button>`,fmt(a.cards),fmt(a.cr),fmt(a.up),fmt(a.uc)];
 row.selected=a.id===selected;return row;}))}</article>
 <article><h2>Desbloqueos por licencia</h2><p class="hint">Los modelos elegibles aún no aparecen en el garaje. Una colección completa de cartas libera su plaza de descubrimiento.</p>
 ${table(['Familia','XP','Elegibles','En curso','Gratis 1.º CR'],RANKS.filter((v,i)=>v.tier!==RANKS[i-1]?.tier).map(r=>{
 const s={xp:r.xp,opened:['club']};
 for(const id of ['forest','mediterranean','desert','winter','pyrenees','reunion','tokyo','bund'])if(canEnterEvent(s,{id:'duel-'+id,league:id}))s.opened.push(id);
 const w=discoveryWindow(s);return [r.title,fmt(r.xp),w.ids.length,w.limit,fmt(freeRacePrizes(s)[0]*settings.yieldCR)];}))}</article>`;
}
function cohort(){
 const full=data.filter((_,i)=>i%2===pass).map(r=>at(r));
 return kpis([['Con 2 o más',full.filter(x=>x.owned>=2).length+'/20','En D'+day],['Garaje medio',(full.reduce((n,x)=>n+x.owned,0)/20).toFixed(1),'coches'],['Saldo alto',full.filter(x=>x.inflow&&x.cr/x.inflow>.3).length,'>30% del ingreso'],['Saldo bajo',full.filter(x=>x.ready&&x.cr/x.inflow<.05).length,'<5% y listos']])+
 `<article><h2>20 pilotos · D${day}</h2><p class="hint">Toca un piloto para ver su curva. Desliza la tabla para comparar. Δ mide el cambio de garaje frente al mismo perfil gratuito.</p>
 ${table(['Piloto','Coches','MAX','Δ','Día 2.º coche','CR','Listos','Sobres','Préstamos','Salidas','Licencia'],full.map((x,i)=>{
 const row=[`<button data-index="${i}">${profiles[i].name}</button>`,x.owned,x.max,signed(x.owned-at(data[i*2]).owned),x.first||'—',fmt(x.cr),x.ready,x.boxes,x.loans,fmt(x.races),x.rank];row.selected=i===index;return row;
 }))}</article><article><h2>Actividad y preferencias</h2>${table(['Piloto','Interés','Días/sem','Sesiones','Min/sesión','Asistencia','Habilidad'],profiles.map(p=>[p.name,p.mode,p.days.length,p.slots,p.minutes,pct(p.presence),pct(p.skill)]))}</article>`;
}
import {configure} from './dplus-settings.js';
let tier=0,grade=0,offset=0;
const copy=read('sessionStorage','prl.lab.snapshot');
let sandbox;
const history=[];
function resetBank(){
 sandbox=section()==='partida'&&copy?structuredClone(copy):{
  levels:{fairwind:2},owned:['fairwind'],cards:{fairwind:24,borough:6},credits:1000,gems:15,opened:['club'],
  xp:RANKS.find(r=>r.tier===tier).xp,validFinishes:3,welcome:{step:'complete'}};
 history.length=0;offset=0;opening=null;
}
function draw(count){
 configure(settings);
 let state=seed()+offset++,cr=0,gems=0,lines=0,empty=0;
 const r=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const awards=new Map();
 for(let i=0;i<count;i++){
  const result=rollPack(sandbox,grade,r);
  cr+=result.bonusCR;gems+=result.bonusGems;lines+=result.cards.length;
  if(!result.cards.length)empty++;
  for(const a of result.cards)awards.set(a.id,(awards.get(a.id)||0)+a.count);
 }
 opening={count,cr,gems,awards,lines,empty};
 history.unshift([count+' × '+types[grade],signed(cr),signed(gems)]);
 configure();
 render();
}
function packs(){
 if(!sandbox)resetBank();
 const bank=sandbox,w=supply(bank),items=models.filter(v=>bank.owned.includes(v.id)||bank.cards[v.id]);
 const names={owned:'Propio',ready:'Listo',discovered:'Descubierto',maxed:'MAX'};
 return `<article><h2>Apertura de prueba</h2><p class="hint">Partida de ensayo con Silver y cartas de su rival. Los sobres se abren en secuencia sin comprar coches entre ellos. Se aplican cantidad, descubrimiento y prioridad. Los precios son los publicados.</p>
 <div class="cols"><select id="tier" aria-label="Licencia">${RANKS.filter((v,i)=>v.tier!==RANKS[i-1]?.tier).map(r=>option(r.tier,r.title,r.tier===tier)).join('')}</select><select id="grade" aria-label="Sobre">${types.map((n,i)=>option(i,n,i===grade)).join('')}</select></div>
 <div class="actions">${[1,10,100,1000].map(n=>`<button data-draw="${n}" class="${n===10?'lime':''}">×${n}</button>`).join('')}<button id="restart">Reiniciar</button></div></article>
 <article>${kpis([['Propios',bank.owned.length,'En propiedad'],['Activos',w.active.length+'/'+w.limit,'Con cartas'],['Listos',items.filter(v=>carStatus(bank,v.id)==='ready').length,'Cartas completas'],['Elegibles',discoveryWindow(bank).ids.length,'Por licencia']])}
 ${opening?`<h3>${opening.count} sobres · ${opening.lines} líneas útiles</h3><p>+${fmt(opening.cr)} CR · +${fmt(opening.gems)} gemas · ${opening.empty} sobres sin cartas útiles compensados con una gema adicional.</p>`:''}
 ${table(['Modelo','Último lote','Cartas','Estado'],items.map(v=>[byId.get(v.id).name,'+'+(opening?.awards.get(v.id)||0),fmt(bank.cards[v.id]||0)+(bank.owned.includes(v.id)?'':' / '+fmt(v.cards)),names[carStatus(bank,v.id)]]))}</article>
 <article><h2>Probabilidades por línea</h2><p class="hint">Clase inicial en %. Si no hay candidatos, se busca otra clase compatible. La primera línea de Legendario apunta a S o SS. El primer descubrimiento favorece coches económicos.</p>
 ${table(['Sobre','E','D','C','B','A','S','SS','Descubrir'],odds.map((row,i)=>[types[i],...row,(discoveries[i]*100*settings.discovery).toFixed(2)+'%']))}
 <p class="hint">La última columna es una oportunidad por sobre, condicionada al espacio y a los modelos disponibles. Los dos descubrimientos iniciales y el rescate sin cartas útiles tienen prioridad.</p></article>`;
}
function account(){
 if(!copy)return '<article><h2>Copia de tu garaje</h2><p class="hint">Desde el juego entra en Developer y pulsa Economy Lab. Se abrirá una copia local de tus saldos, modelos y últimos movimientos en una pestaña independiente. Si tu navegador bloquea esa pestaña, permite abrirla desde el juego.</p></article>';
 if(!sandbox)resetBank();
 const s=sandbox;
 return kpis([['CR',compact(s.credits),'Saldo'],['Gemas',fmt(s.gems),'En cartera'],['Garaje',s.owned.length,'Coches'],['XP',compact(s.xp),driverRank(s.xp).rank.title]])+
 `<article><h2>Ensayo con copia local</h2><div class="actions"><button data-draw="10">+10 estándar</button><button data-draw="100">+100 estándar</button><button id="reroll">Día siguiente</button><button id="restart">Restaurar</button></div>
 <h3>Mercado · día +${step}</h3>${table(['Modelo','Cartas','CR'],dailyOffers(s,Math.floor(Date.now()/86400000)+step).map(o=>[byId.get(o.id).name,o.count,o.cost]))}
 <h3>Movimientos · CR</h3>${table(['Origen','Cambio','Saldo CR'],[...history.map(h=>[h[0],h[1],'Ensayo']),...(copy.ledger||[]).slice().reverse().map(v=>[String(v.type||'Carrera').replace(/[^a-z0-9_]/gi,''),signed(v.credits||0),fmt(v.balanceAfter||0)])])}</article>`;
}
function report(){
 const group=original.filter(x=>!x.pass),paid=original.filter(x=>x.pass);
 const top=group.reduce((a,b)=>a.final.races>b.final.races?a:b);
 const alerts=group.filter(r=>r.final.cr>.3*r.final.inflow);
 const slow=group.filter(r=>at(r,7).owned<2);
 return `<article><div class="headline"><h2>Informe de validación</h2><button id="print">Imprimir / PDF</button></div><small>Versión publicada · semilla ${baseline.seed}</small>
 <h3>Primera semana</h3><p>${20-slow.length} de 20 pilotos gratuitos consiguen al menos dos coches en D7. Se quedan por debajo ${slow.map(r=>r.name).join(', ')}. Conviene distinguir las sesiones demasiado cortas de la escasez de cartas.</p>
 <h3>Garaje avanzado</h3><p>${top.name}, el más activo, termina ${fmt(top.final.races)} salidas con ${top.final.owned} coches, ${top.final.max} MAX, ${top.final.mid} al 50–99%, ${top.final.low} con mejoras inferiores al 50% y ${top.final.stock} de serie. Objetivo de referencia 5 / 5 / 10 / 30. El taller cuenta el valor en CR de las piezas y excluye neumáticos.</p>
 <h3>Riesgo de inflación</h3><p>${alerts.length} pilotos conservan más del 30% de sus ingresos al año. Son ${alerts.map(r=>r.name).join(', ')||'ninguno'}. Es una alerta de diseño. Prueba subir los costes del taller y compara el saldo y los MAX antes de endurecer las primeras compras.</p>
 <h3>PocketPass experimental</h3><p>${paid.filter(v=>v.final.max>=15).length} de 20 llegan a 15 MAX con el pase hipotético. El pase aporta sobres y CR. No se simulan vehículos externos al catálogo, kits garantizados, pagos ni anuncios.</p></article>
 <article><h2>Hitos de la colección</h2><p class="hint">Media de coches por piloto, no ponderada por actividad.</p>
 ${table(['Día','Gratis','Pase*','MAX gratis','MAX pase*'],[1,7,30,90,180,365].map(d=>['D'+d,...['owned','max'].flatMap(k=>[group,paid].map(arr=>(arr.reduce((v,r)=>v+at(r,d)[k],0)/20).toFixed(1)))]))}
 </article><article><h2>Método y límites</h2>
 <p class="hint">40 trayectorias sintéticas de 365 días. Se reutilizan las reglas del juego para tutorial, inscripciones, resultados, temporadas gratuitas de 28 días, mercado, sobres, adquisición y precios de taller. Los controles del laboratorio no alteran este informe base.</p>
 <p>Se estiman 120 segundos por salida y 25 de preparación por sesión. La agenda, reservas de créditos, habilidad, afinidad por cada modelo y frecuencia de compra se simulan. Se elige un coche compatible o prestado. Los tiempos se simplifican y la posición se sortea. La preparación suma hasta cinco puntos porcentuales según el límite del evento. Las compras de piezas se modelan por presupuesto, sin simular conducción ni todas las combinaciones de montaje.</p>
 <p>El pase experimental suma premios a los 10, 30, 40, 60, 70, 90, 100 y 150 resultados elegibles por ciclo de 20 días. No atribuyas a ese pase diferencias pequeñas entre trayectorias. No hay telemetría ni intervalos de confianza. Las gemas se acumulan sin gasto cosmético simulado.</p>
 <p>Controles por corte de simulación. Cuadre exacto de CR, recursos no negativos, vehículos únicos y plazas de descubrimiento. El informe no certifica retención ni ingresos reales.</p></article>`;
}
const views={balance,curvas:curves,perfiles:cohort,sobres:packs,partida:account,informe:report};
function render(){
 const view=section();
 $('tabs').innerHTML=Object.entries(sections).map(([k,name])=>`<button data-tab="${k}" class="${view===k?'active':''}">${name}</button>`).join('');
 const active=$('tabs').querySelector('.active');
 if(active)$('tabs').scrollLeft=Math.max(0,active.offsetLeft-$('tabs').clientWidth/2);
 $('body').innerHTML=views[view]();
 document.querySelector('.controls').hidden=!['balance','perfiles'].includes(view);
 document.querySelector('.actions').hidden=!['balance','perfiles'].includes(view);
 if(!worker){
  const n=data.filter((r,i)=>r!==original[i]).length/2;
  message(view==='informe'?'Informe fijo de D+ v0.1 Alpha':changed()?`${n}/20 pilotos con ajustes. El resto muestra la base publicada.${n?'':' Pulsa Simular en Balance.'}`:'Base publicada · 20 perfiles × 2 escenarios · 365 días',changed()&&view!=='informe');
 }
}
function controls(){
 $('knobs').innerHTML=Object.entries(labels).map(([k,t])=>`<div class="knob"><div class="row"><label for="${k}">${t}</label><output id="o-${k}">${pct(settings[k])}</output></div><input id="${k}" data-param="${k}" type="range" min="${k==='ownedBias'?0:25}" max="${k==='ownedBias'?100:300}" step="${k==='ownedBias'?1:5}" value="${Math.round(settings[k]*100)}"></div>`).join('');
}
function stop(){
 worker?.terminate();worker=null;$('run').disabled=false;$('all').textContent='Simular los 20';
}
function invalidate(){
 stop();data=original.slice();opening=null;sandbox=null;render();
}
function run(all){
 if(worker){stop();render();return;}
 if(!changed()){data=original.slice();render();message('Los valores coinciden con la simulación publicada. Cambia un ajuste para comparar.');return;}
 const w=worker=new Worker(new URL('./lab-worker.js',import.meta.url),{type:'module'});
 let count=0,pair;
 const error=e=>{stop();message('No se pudo completar la simulación. '+e,true);};
 w.onerror=e=>error(e.message);
 w.onmessage=({data:r})=>{
  if(r.error){error(r.error);return;}
  if(r.done){stop();render();return;}
  if(r.result.pass){data[r.index*2]=pair;data[r.index*2+1]=r.result;}else pair=r.result;
  message('Calculando '+(++count)+' / '+(all?40:2)+' · '+r.result.name+'…',true);
 };
 $('run').disabled=true;$('all').textContent='Cancelar';
 message('Preparando escenarios…',true);w.postMessage({rules:settings,seed:seed(),all,index});
}
function apply(values){
 try{
  if(!values||Object.keys(defaults).some(k=>!Number.isFinite(values[k])))throw Error();
  configure(values);configure();
  $('seed').value=Number.isSafeInteger(values.seed)?Math.max(1,Math.min(999999,values.seed)):baseline.seed;
  for(const k in defaults)settings[k]=values[k];
  controls();invalidate();
 }catch{message('Ajustes no válidos. Importa un JSON exportado por el Lab.',true);}
}
$('profile').innerHTML=profiles.map((p,i)=>option(i,p.name,index===i)).join('');
$('day').innerHTML=[1,3,7,14,20,30,60,90,180,270,365].map(d=>option(d,'D'+d,d===day)).join('');
if(innerWidth<=900)$('config').open=false;
$('run').onclick=()=>run(false);$('all').onclick=()=>run(true);
$('seed').onchange=()=>{$('seed').value=Math.max(1,Math.min(999999,Math.round(seed())));invalidate();};
$('reset').onclick=()=>{$('seed').value=baseline.seed;apply(defaults);};
$('save').onclick=()=>{try{localStorage.setItem('prl.lab.draft',JSON.stringify(preset()));message('Ajuste guardado en este dispositivo.');}catch{message('Usa Exportar JSON para guardar este ajuste.');}};
$('download').onclick=()=>download('Dplus-ajustes.json',JSON.stringify(preset(),null,2));
$('load').onclick=()=>$('file').click();
$('file').onchange=async e=>{try{apply(JSON.parse(await e.target.files[0].text()));}catch{message('No se pudo importar ese archivo.');}e.target.value='';};
$('csv').onclick=()=>{
 const keys=Object.keys(original[0].final);
 download('Dplus-perfiles.csv',['piloto;pase;origen;'+keys.join(';'),...data.flatMap((r,i)=>r.samples.map(x=>[r.name,+r.pass,r===original[i]?'base':'ajuste',...keys.map(k=>x[k])].join(';')))].join('\n'));
};
document.addEventListener('input',e=>{
 const k=e.target.dataset.param;
 if(k){settings[k]=+e.target.value/100;$('o-'+k).value=pct(settings[k]);invalidate();}
});
document.addEventListener('change',e=>{
 const n=+e.target.value;
 switch(e.target.id){
 case 'profile':index=n;break;
 case 'pass':pass=n;break;
 case 'day':day=n;break;
 case 'metric':metric=e.target.value;break;
 case 'priceKey':priceKey=e.target.value;break;
 case 'category':category=n;break;
 case 'tier':tier=n;resetBank();break;
 case 'grade':grade=n;opening=null;break;
 default:return;
 }
 render();
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.tab)location.hash=d.tab;
 if(d.car){selected=d.car;render();document.querySelector('.feature').scrollIntoView({block:'center'});}
 if(d.index!=null){index=+d.index;$('profile').value=index;location.hash='balance';}
 if(d.draw)draw(+d.draw);
 if(b.id==='restart'){step=0;resetBank();render();}
 if(b.id==='reroll'){step++;render();}
 if(b.id==='print')print();
 if(b.id==='pricesCsv')download('Dplus-precios.csv',['modelo;id;cartas;CR;taller_CR;taller_cartas',...models.map(preview).map(v=>[byId.get(v.id).name,v.id,v.cards,v.cr,v.up,v.uc].join(';'))].join('\n'));
});
window.onhashchange=()=>{sandbox=null;grade=0;step=0;render();window.scrollTo(0,0);};
const saved=read('localStorage','prl.lab.draft');
if(saved)apply(saved);else{controls();render();}
