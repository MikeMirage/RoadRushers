function seasonCollect(prior,award,label,qty=1){
 const list=[];
 if(award.cards)list.push({id:'coda',n:award.cards,got:!prior.owned.includes('coda')&&s.owned.includes('coda'),left:cardsFor('coda')});
 if(award.repeated)list.push({id:'neun',n:10,left:cardsFor('neun')});
 const car=award.car||award.kit?'neun':list.find(v=>v.got)?.id;
 const title=award.kit?'Karrera preparado':car?'Coche desbloqueado':qty>1?qty+' premios':'Tu recompensa';
 premioPRL.show({label,title,cr:award.cr,gems:award.gems,cards:list,car,kit:award.kit,gold:!!award.kit||award.rows?.some(r=>r.lane==='turbo')||label.includes('Turbo')});
}
function passReceipt(data){
 const prior=structuredClone(s);
 let award;
 try{
   award=seasonDemo.batch(s,data.steps,data.n,data.season);
   if(!award)return;
   if(award.cards)pdCards('coda',award.cards);
   storage().setItem(key,JSON.stringify(s));
 }catch{
   s=prior;toast('Premios sin guardar. Inténtalo de nuevo.');return;
 }
 seasonCollect(prior,award,'Pase de temporada · '+data.n+' / 30',award.rows.length);
}
function turboPanel(data){
 const available=seasonDemo.pending(s,data.steps,data.n,true);
 const now=available.rows.length;
 const on=s.turboPreview;
 const hero='<div class="pass-package jet turbo-hero">'+passHeader(true)+'<strong>Karrera 992</strong><small>Motor I · Turbo I · Vinilo Vektor Sprint</small></div>';
 const all=seasonDemo.totals;
 const value='<div class="turbo-total"><b>'+icon('gem',26)+all.turbo+' gemas en total</b><small>'+all.free+' del pase gratis + '+(all.turbo-all.free)+' de Turbo</small></div>';
 const panel=now?'<div class="turbo-now"><span>'+(on?'Pendiente en Turbo':'Al mejorar ahora')+'</span><div>'+cash('+'+available.cr)+cash('+'+available.gems,'gem')+'</div><small>'+now+(now===1?' hito alcanzado':' hitos alcanzados')+(available.car?' · Kit incluido':'')+'</small></div>':'';
 const claim=on?(data.waiting.length?btn('season:all','Recoger todo · '+data.waiting.length,'upgrade-cta'):''):btn('season:on','<i></i> Probar Turbo','upgrade-cta');
 const note='<small class="turbo-fine">'+(data.n<30?'Coche y mejoras en la carrera 30. ':'')+'Un solo Karrera 992 entre ambas rutas. Simulación sin pagos.</small>';
 show(on?'Turbo activo':'Pase Turbo',hero+value+panel+note+claim+btn('close','Volver al pase','plain'),'Pase de temporada · '+data.n+' / 30');
}
function passAction(a,b){
 const data=passState(),i=Number(b),p=data.steps[i],gold=a==='turbo',demo=params.get('vista')==='pase';
 if(a==='all')return passReceipt(data);
 if(a==='locate')return passFocus(data.n);
 if(a==='pending')return passFocus(data.steps[data.waiting[0]]?.races||data.n);
 if(a==='add'&&demo&&data.n<30){s.paseCarreras++;commit('',true);return}
 if(a==='goal'&&demo){s.paseCarreras=Math.max(30,data.n);commit('',true);return}
 if(a==='on'&&!s.turboPreview){
   s.turboPreview=true;
   try{storage().setItem(key,JSON.stringify(s))}catch{s.turboPreview=false;toast('No se pudo guardar. Prueba de nuevo.');return}
   hide();render(true);return;
 }
 if(a==='info'){
   if(b==='turbo')return turboPanel(data);
   show('Pase gratuito','<div class="pass-package stock">'+passHeader(false)+'<strong>Karrera 992</strong>'+cash(seasonDemo.totals.free,'gem')+'</div><p>Recoge 60 gemas a lo largo de 8 hitos. En la carrera 30 ganas el Karrera 992 de serie, con 376 puntos.</p>'+
    btn('close','Volver al pase','season-back'),'Temporada · '+seasonDemo.totals.free+' gemas en total');
   return;
 }
  if(!p||!['free','turbo'].includes(a))return;
 const earned=(gold?s.passPlus:s.pass).includes(i),price=gold?p.turbo:p.cr,gems=gold?p.turboGems:p.gems;
 const available=(!gold||s.turboPreview)&&data.n>=p.races&&!earned;
 const cars=p.car?(gold?'Karrera 992 · Motor I, turbo I y Vektor Sprint':'Karrera 992 · Serie'):'';
 const result=(price?price+' CR':p.cards+' cartas de Badlands R')+' · '+gems+' gemas';
 const label=gold?'Turbo':'Gratis';
 if(!available){
   const desc=earned?'Ya recogiste este premio.':gold&&!s.turboPreview?'Vista previa de Turbo.':p.races-data.n===1?'Te falta una carrera.':'Te faltan '+(p.races-data.n)+' carreras.';
   show(label+' · '+p.races+(p.races===1?' carrera':' carreras'),(p.car?'<div class="pass-package '+(gold?'jet':'stock')+'">'+passHeader(gold)+'<strong>'+cars+'</strong></div>':'')+'<p>'+result+'</p><p>'+desc+'</p>'+(gold&&!s.turboPreview?btn('season:info:turbo','Mejorar a Turbo','upgrade-cta'):'')+btn('close','Volver al pase','outline'),'Premio de temporada');
   return;
 }
 const copy=structuredClone(s);
 const receipt=seasonDemo.award(s,p,i,a,data.n,data.season);
 if(!receipt)return;
 if(receipt.cards)pdCards('coda',receipt.cards);
 try{storage().setItem(key,JSON.stringify(s));}catch{s=copy;toast('No se pudo guardar el premio. Vuelve a intentarlo.');return}
 seasonCollect(copy,receipt,'Pase '+(gold?'Turbo':'gratis')+' · Hito '+p.races);
}
