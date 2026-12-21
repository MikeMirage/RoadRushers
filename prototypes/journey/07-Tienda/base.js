const pdShop=__CATALOG__;
const pdCurrent=()=>{
 const season=Math.floor((s.day-1)/28);
 if(s.seasonDemo==null)s.seasonDemo=season;
 if(s.seasonDemo!==season){s.seasonDemo=season;s.pass=[];s.paseCarreras=0;}
 const n=s.paseCarreras??0;
 return {n,season,days:28-(s.day-1)%28,ready:pdShop.rewards.flatMap((p,i)=>n>=p.races&&!s.pass.includes(i)?[i]:[]),next:pdShop.rewards.find(p=>n<p.races)};
};
function pdPrize(p){
 return (p.cr?cash('+'+p.cr):p.cards?'+'+p.cards+' cartas':'')+(p.gems?' '+cash('+'+p.gems,'gem'):'');
}
function passBanner(){
 const {n,ready,next}=pdCurrent(),claim=ready.length>0;
 const msg=claim?ready.length+' '+(ready.length===1?'premio disponible':'premios disponibles'):next?(next.races-n===1?'Falta 1 carrera':'Faltan '+(next.races-n)+' carreras')+' para el premio':'Temporada completada';
 return btn('nav:pase',icon('pase',31)+'<span class="grow"><b>Pase de temporada</b><small>'+msg+'</small><progress aria-label="Carreras del pase" value="'+Math.min(30,n)+'" max="30"></progress></span>'+(claim?'<span class="pd-claim">Recoger</span>':'<b class="sky">'+Math.min(n,30)+'/30</b>')+arrow(),'row pd-pass'+(claim?' ready':''));
}
function passView(){
 const {n,ready,next,days}=pdCurrent();
 return '<div class="stack pd-page"><div class="flank pd-back">'+btn('nav:inicio','‹ Inicio','outline')+'<span class="sky">'+days+(days===1?' día restante':' días restantes')+'</span></div><div class="subhead"><h2>Pase de temporada</h2><b>'+Math.min(30,n)+' / 30</b></div><progress aria-label="Carreras para el pase" max="30" value="'+Math.min(n,30)+'"></progress><small>Carreras con premio · '+(next?'Próximo premio · '+next.races+(next.races===1?' carrera':' carreras'):'Ruta completada')+'</small>'+
 '<div class="pd-path pd-titles"><b class="lime">Gratis</b><b>Carreras</b><b>Turbo · Próximamente</b></div>'+
 pdShop.rewards.map((p,i)=>'<div class="pd-path '+(ready.includes(i)?'ready':'')+'">'+btn('shop:pass:'+i,pdPrize(p)+(p.cards?'<small>Badlands R</small>':'')+'<small>'+(s.pass.includes(i)?'Recogido':ready.includes(i)?'Recoger':'Bloqueado')+'</small>','pd-free',ready.includes(i)?'':'disabled')+'<strong>'+p.races+'</strong><span class="pd-future">'+icon('lock',16)+cash(p.turbo)+'</span></div>').join('')+
 btn('nav:inicio','Volver a Inicio','outline')+'</div>';
}
function pdCards(id,qty){
 const v=pdShop.catalog[id];let remaining=(id==='s15'?s.cards:(s.cardsByCar?.[id]||0))+qty;
 const got=!s.owned.includes(id)&&remaining>=v.cards;
 if(got){s.owned.push(id);remaining-=v.cards;}
 if(id==='s15')s.cards=remaining;else(s.cardsByCar??={})[id]=remaining;
 return '<div class="row">'+(art[id]?pic(id,'smallCar'):icon('card',29))+'<span class="grow"><b>'+v.name+'</b><small>'+(got?'Coche desbloqueado':s.owned.includes(id)?remaining+' para mejoras':remaining+' / '+v.cards+' cartas')+'</small></span><b class="lime">+'+qty+'</b></div>';
}
const pdColors=['#1199fa','#09ecc9','#994dff','#fe432a','#ffbc3e','#beff24','#ff6828','#9b52ff','#ff468d','#19beff'];
const pdDaily={...pdShop.pack,name:'Pack diario · Badlands R',id:'daily',each:pdShop.pack.cards,models:1,pool:['coda']};
const pdId=v=>v==='fairwind'?'s15':v;
function pdOffer(k){return k==='daily'?pdDaily:pdShop.offers.find(p=>p.id===k);}
function pdQuote(p){
 const gem=p.currency==='gems',saldo=gem?s.gems:s.cr,unidad=gem?'gemas':'CR';
 const pool=p.pool.map(pdId).filter(id=>{
  const car=pdShop.catalog[id];if(!car||!models[id])return false;
  const area=pdShop.areas.indexOf(car.league),garage=s.owned.includes(id);
  if(p.id==='tuning'&&!garage)return false;
  if(!garage&&area>0&&blocked(event('copas',area)))return false;
  const owned=(id==='s15'?s.cards:s.cardsByCar?.[id])||0;
  return (garage?0:car.cards)+(car.turbo?60:48)-owned>=p.each;
 });
 const extras=p.id==='tuning'?['Alerón']:p.id==='cosmetics'?['Neón','Llamarada']:[];
 const reason=p.id==='daily'&&s.storeDay===s.day?'Comprado hoy':extras.some(x=>s.pdItems?.includes(x))?'Ya tienes estas piezas en el inventario':pool.length<p.models?'Faltan modelos compatibles':p.cost>saldo?'Faltan '+(p.cost-saldo)+' '+unidad:'';
 return {pool,reason,extras,saldo,unit:gem?'gem':'coin',currency:gem?'gems':'cr',unidad};
}
function pdFoil(p){
 return p.id==='daily'?(art.coda?pic('coda','smallCar'):icon('card',54)):'<span class="pd-foil" aria-hidden="true" style="background-position:'+(p.i%5*25)+'% '+(p.i<5?0:100)+'%"></span>';
}
function pdContent(p,q){return (p.models?p.each*p.models+' cartas':'')+(q.extras.length?(p.models?' + ':'')+q.extras.join(' y '):'');}
function shop(){
 const group=cards=>'<div class="pd-packs">'+cards.map(p=>{
   const q=pdQuote(p);return '<button class="pd-pack" type="button" data-do="shop:see:'+p.id+'" aria-label="'+p.name+' · '+pdContent(p,q)+' · '+p.cost+' '+q.unidad+'" style="--color:'+pdColors[p.i]+'">'+pdFoil(p)+'<b>'+pdContent(p,q)+'</b><span class="pd-price">'+cash(p.cost,q.unit)+'</span></button>'
 }).join('')+'</div>';
 const q=pdQuote(pdDaily),ref=location.origin==='http://127.0.0.1:47682';
 return '<div class="stack pd-page"><div class="subhead"><h2>Sobres</h2><small>Demo · Sin pagos reales</small></div>'+group(pdShop.offers.slice(0,5))+'<div class="subhead"><h2>Por categoría</h2></div>'+group(pdShop.offers.slice(5))+
 '<div class="subhead"><h2>Oferta diaria</h2></div>'+tile('shop:see:daily',pdFoil(pdDaily),'Badlands R · +4 cartas',q.reason||'Una vez al día',cash(pdDaily.cost))+
 '<div class="subhead"><h2>Taller</h2></div>'+tile('nav:garaje',icon('garaje',28),'Piezas','Rendimiento · Mis coches')+
 (ref?'<a class="row pd-link" target="_blank" rel="noopener" href="http://127.0.0.1:47683/?abrir=garaje">'+icon('card',27)+'<span class="grow">Skins y vinilos<small>Taller completo · Partida independiente</small></span>'+arrow()+'</a>':tile('shop:style',icon('card',30),'Skins y vinilos','Taller de estilo'))+
 (s.pdItems?.length?'<div class="row">'+icon('gift',31)+'<span class="grow">Inventario de prueba<small>'+s.pdItems.join(' · ')+'</small></span></div>':'')+
 '<div class="subhead"><h2>Próximamente</h2></div><div class="row">'+icon('lock',24)+'Créditos y Turbo Pass</div>'+
 (ref?'<a class="garage-link outline" href="http://127.0.0.1:47683/?abrir=tienda" target="_blank" rel="noopener">Ver Tienda original · partida independiente</a>':'')+'</div>';
}
let pdRevision=0,pdPending=null;
function shopAction(op,id,nonce){
 if(op==='style')return show('Estilo','<p>Los vinilos se conservan en el Garaje del juego.</p>'+btn('nav:garaje','Ir al garaje','go'));
 if(op==='pass'){
  const i=Number(id);if(!pdCurrent().ready.includes(i))return;
  const p=pdShop.rewards[i];s.pass.push(i);s.cr+=p.cr||0;s.gems+=p.gems||0;
  const msg=p.cards?pdCards('coda',p.cards):'<h3>'+pdPrize(p)+'</h3>';
  commit('',true);show('Premio recogido',msg+btn('close','Continuar','go'),'Pase gratuito · Demo');return;
 }
 const p=pdOffer(id);if(!p)return;
 const q=pdQuote(p);
 if(op==='see'){
   const ref=++pdRevision;pdPending={ref,id};
   const desc=(p.models?p.models+(p.models>1?' modelos distintos':' modelo')+' × '+p.each+' cartas':'')+(p.id==='tuning'?' · Propuesta de taller. Incluye alerón. El turbo requiere créditos y cartas.':p.theme?' · '+p.theme:'');
   return show(p.name,'<div class="pd-hero" style="--color:'+(pdColors[p.i]||'#25c1ff')+'">'+pdFoil(p)+'</div><h3>'+pdContent(p,q)+'</h3>'+(desc?'<p>'+desc.replace(/^ · /,'')+'</p>':'')+
     '<div class="flank"><small>Precio</small>'+cash(p.cost,q.unit)+'</div>'+
     (q.reason?'<p>'+q.reason+'</p>':'<div class="flank"><small>Saldo después</small>'+cash(q.saldo-p.cost,q.unit)+'</div>'+btn('shop:open:'+id+':'+ref,'Comprar y abrir','go'))+btn('close','Volver'),'Tienda · Simulación');
 }
 if(op!=='open'||q.reason||pdPending?.id!==id||pdPending?.ref!==+nonce)return;
 pdPending=null;
 const drops=[];for(let k=0;k<p.models;k++){
  const car=q.pool.splice(Math.floor(Math.random()*q.pool.length),1)[0];
  drops.push(pdCards(car,p.each));
 }
 if(id==='daily')s.storeDay=s.day;
 if(q.extras.length)(s.pdItems??=[]).push(...q.extras);
 s[q.currency]-=p.cost;
 commit('',true);
 show('¡Todo tuyo!',drops.join('')+q.extras.map(name=>'<div class="row">'+icon('gift',28)+name+'</div>').join('')+btn('close','Continuar','go'),p.name+' · Demo');
}
