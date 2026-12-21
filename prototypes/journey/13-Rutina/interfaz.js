const cycle=globalThis.PRLRutina;
function dailyClock(){
 if(document.hidden||modal.open||$('prl-claim')?.open)return;
 if(cycle.boot(s)){save();render();toast('Se han renovado las diarias');}
}
function streakTitle(v){
 return v.day+(v.day===1?' día seguido':' días seguidos');
}
function bonus(){
 const v=cycle.view(s);
 const dots=v.cells.slice(v.start===1&&v.day>7?7:v.start>1&&v.day>=v.start+7?7:0,v.start===1&&v.day>7?15:v.start>1&&v.day>=v.start+7?14:7).map(c=>'<i class="'+c.state+'">'+(c.state==='cobrado'?'✓':'')+'</i>').join('');
 const top='<span class="grow"><b>Bono diario</b><span class="streak-track" aria-hidden="true">'+dots+'</span></span>';
 return '<section class="streak-row '+(v.paid?'cobrado':'')+'">'+
 btn('calendar',(v.car?pic('kaze240','streak-car'):v.pack?pdFoil(pdOffer(v.pack)):icon('gift',32))+top+'<span class="streak-amount">'+(v.paid?'<small>Mañana</small>':'')+cash('+'+(v.paid?v.tomorrow:v.cr))+'</span>','open-calendar','aria-label="Calendario del bono diario · '+streakTitle(v)+'"')+
 (v.paid?btn('calendar',icon('check',20)+'Ver','streak-done','aria-label="Bono recogido. Ver calendario"'):btn('bonus:'+s.day,'Recoger','claim'))+'</section>';
}
function calendar(recent=0){
 const v=cycle.view(s);
 const title=v.paid?'Bono recogido':'Bono diario';
 const past=v.carAwarded&&s.dailyLog.carDay!==s.day-v.day+15;
 const cells=v.cells.map(c=>{
   const paid=c.state==='cobrado',today=c.pos===v.day,done=c.state==='pasado',big=c.pack==='big';
   const prize=c.pack?pdFoil(pdOffer(c.pack)):icon('coin',24),mark=c.pack?(big?'Premium':'Sobre'):'CR';
   const d='Día '+c.pos,desc=d+', '+c.cr+' CR'+(c.pack?', '+mark:'')+(c.car?', Kaze 240':'')+', '+(paid?'recogido':done?'sin recoger':today?'hoy':'próximo');
   return '<div class="calendar-day '+c.state+(big?' premium':'')+'" '+(today?'aria-current="date"':'')+' aria-label="'+desc+'">'+
    '<small>'+(today?'Hoy · '+c.pos:d)+'</small><span class="calendar-coin">'+prize+'</span><b>'+c.cr+' CR</b>'+
    (paid?'<span class="calendar-check">✓</span>':'')+(c.car?'<em>+ Coche</em>':big?'<em>Premium</em>':'')+'</div>';
 }).join('');
 const subtitle=v.carAwarded?'En tu garaje':s.owned.includes('kaze240')?'Día 15 · +20 cartas':'Día 15 · Coche gratis';
 const hero='<div class="calendar-top" '+bg('airJapan')+'><div>'+tag(subtitle)+'<h3>Kaze 240</h3><small>'+(past?'Premio conseguido':v.day===15&&!v.paid?'¡Hoy es el día!':v.day<15?(15-v.day===1?'Falta un día':'Faltan '+(15-v.day)+' días'):'Premio de racha')+'</small></div>'+pic('cam-kaze240-ataque','prize-240')+'</div>';
 const pack=cycle.pending(s).find(x=>x.id==='login-'+s.day);
 const hint=v.day<7?'Desde el día 7, un sobre y gemas cada día.':v.day<15?'Desde el 15, dos gemas al día. Sobres premium el 15, 21 y 28.':'Un sobre al día. Premium cada siete días desde el 21.';
 const line='<div class="daily-totals"><small>'+(v.paid?'Recogido':'Hoy')+'</small>'+cash('+'+v.cr)+'<span>+'+v.xp+' XP</span>'+(v.gems?cash('+'+v.gems,'gem'):'')+'</div>';
 const primary=v.paid?pack?rewardPack(pack):btn('close','Listo','go'):btn('bonus:'+s.day,'Recoger todo','go');
 show(title,'<section class="calendar-sheet calendar-fifteen">'+hero+line+'<div class="calendar-days">'+cells+'</div><p>'+hint+'</p></section>'+primary+
  '<div class="clock-demo"><span>Demo</span>'+btn('nextday:calendar','Avanzar un día','plain')+btn('skipday:calendar','Saltar un día','plain')+'</div>','Racha · '+streakTitle(v));
}
function collectBonus(number){
 if(cycle.boot(s)){save();render();calendar();return}
 const v=cycle.view(s),owned=s.owned.includes('kaze240'),copy=structuredClone(s);
 const amt=cycle.collect(s,number);
 if(amt){
   try{storage().setItem(key,JSON.stringify(s))}catch{ s=copy;toast('No se pudo guardar el premio. Vuelve a intentarlo.');return; }
   const calendarOpen=modal.open&&!!modal.querySelector('.calendar-sheet');
   const notes=v.car&&owned?[{id:'kaze240',n:20,left:cardsFor('kaze240')}]:[];
   premioPRL.show({label:'Bono diario · Día '+v.day,title:v.car&&!owned?'Coche desbloqueado':v.pack?'Premio de racha':'Bono diario',
     cr:amt,gems:v.gems,xp:v.xp,car:v.car&&!owned?'kaze240':null,pack:v.pack,cards:notes,gold:v.pack==='big',after:calendarOpen?()=>calendar():null});
   return;
 }
 calendar(amt);
}
function rewardPack(specific=null){
 const items=specific?[specific]:cycle.pending(s).sort((a,b)=>Number(b.type==='big')-Number(a.type==='big'));
 if(!items.length)return '';
 const e=items[0],p=pdOffer(e.type||'small'),type=e.type==='big'?'Sobre premium':e.streak?'Sobre diario':'Sobre de tanda';
 const label=items.length===1?type:items.length+' sobres pendientes';
 return btn('pack:'+e.id,pdFoil(p)+'<span class="grow"><b>'+label+'</b><small>'+(e.streak?'Racha · Día '+e.streak:'Día '+e.day+' · Tanda '+e.round)+' · '+p.models*p.each+' cartas</small></span><span class="pack-tap">Abrir</span>','earned-pack'+(e.type==='big'?' premium':''));
}
function openDaily(id){
 const item=cycle.pending(s).find(x=>x.id===id);
 if(!item)return;
 const pack=pdOffer(item.type||'small'),pool=pdQuote(pack).pool;
 if(pool.length<pack.models){
   show('Sobre guardado','<p>Necesitas más modelos compatibles para repartir todas las cartas. El sobre se queda contigo.</p>'+btn('close','Volver','go'),'Diarias');return;
 }
 const before=structuredClone(s);
 try{
   const result=cycle.open(s,id,pool,pack.each);
   if(!result)return;
   const cards=result.cars.map(car=>{
     pdCards(car,result.qty);
     return {id:car,n:result.qty,got:!before.owned.includes(car)&&s.owned.includes(car),left:cardsFor(car)};
   });
   storage().setItem(key,JSON.stringify(s));
   const calendarOpen=modal.open&&!!modal.querySelector('.calendar-sheet');
   const car=cards.find(c=>c.got)?.id;
   premioPRL.show({label:(item.streak?'Racha':'Diarias')+' · '+pack.each*pack.models+' cartas',title:car?'Coche desbloqueado':'Sobre abierto',
     car,cards,pack:pack.id,gold:pack.id==='big',opened:true,after:calendarOpen?()=>calendar():null});
 }catch(err){s=before;show('Sobre pendiente','<p>No se ha podido guardar. El sobre sigue disponible.</p>'+btn('close','Volver','go'),'Diarias');}
}
function dailyView(){
 const done=count()===5;
 const label=dailyDone()?'¡Día completo!':done?'¡Tanda completa!':'Reto diario';
 const goal='<span class="pack-goal">'+pdFoil(pdOffer('small'))+'<b>'+(done?'5/5':count()+'/5')+'</b></span>';
 const intro='<div class="title tanda-progress"><div class="subhead"><div><span class="kicker">Tanda '+s.batch+' de 3</span><h1>'+label+'</h1></div><b class="sky">'+(5*(s.batch-1)+count())+' / 15 hoy</b></div>'+progress(count(),5)+'<p>'+(dailyDone()?'Mañana tendrás nuevas pruebas.':done?'Puedes renovar la tanda.':'Termina las cinco y gana un sobre.')+'</p>'+goal+'</div>';
 const choices=done?(dailyDone()?btn('free','Correr gratis · +'+freePayout()+' CR','go'):btn('renew','Renovar · Tanda '+(s.batch+1),'go')):'';
 return '<div class="stack daily-board">'+intro+rewardPack()+choices+'<div class="daily">'+[0,1,2,3,4].map(dayCard).join('')+'</div>'+bonus()+'</div>';
}
