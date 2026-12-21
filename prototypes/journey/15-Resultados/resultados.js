/* La presentación consume un recibo. Ningún temporizador, gesto o animación modifica el inventario. */
function crearResultadosPRL(accion,proxima){
 const screen=document.createElement('dialog');
 screen.id='prl-resultado';
 screen.setAttribute('aria-labelledby','prl-resultado-titulo');
 document.body.append(screen);
 let current=null,frame=0;
 const control=(id,contenido,clase='')=>'<button type="button" class="'+clase+'" data-resultado="'+id+'">'+contenido+'</button>';
 const estrella=()=>'<svg class="rr-star" viewBox="0 0 32 32" aria-hidden="true"><path fill="#ffd639" stroke="#fff39b" d="m16 1 4.6 9.5 10.4 1.6-7.5 7.4 1.8 10.4-9.3-5-9.3 5 1.8-10.4L1 12.1l10.4-1.6Z"/></svg>';
 const titulo=(txt,extra='')=>'<h1 id="prl-resultado-titulo" tabindex="-1" class="'+extra+'">'+clipText(txt)+'</h1>';
 const saldo=r=>'<span class="rr-banco">'+icon('coin',22)+'<b data-rr-saldo>'+(r.paso==='resultado'?r.from:r.to)+'</b> CR</span>';
 const fase=r=>r.paso.startsWith('coche-')?'coche':r.paso;
 const fila=(arte,etiqueta,valor,clase='')=>'<div class="rr-fila '+clase+'">'+arte+'<span>'+etiqueta+'</span><b>'+valor+'</b></div>';
 const carThumb=id=>pic(id,'rr-mini');
 const tarjetas=n=>n+(n===1?' carta':' cartas');
 function contenido(r){
   const piezas=[];
   if(r.cr)piezas.push(fila(icon('coin',24),'Créditos','+'+r.cr+' CR','rr-cr'));
   if(r.points)piezas.push(fila(icon('race',24),'Manga','+'+r.points+' pts','rr-pts'));
   if(r.xp)piezas.push(fila(estrella(),'Experiencia','+'+r.xp+' XP','rr-xp'));
   for(const c of r.cards.filter(c=>!c.sobre)){
     piezas.push(fila(c.owned?icon('card',24):carThumb(c.id),clipText(cars[c.id]),c.owned?'+'+tarjetas(c.qty):'Coche nuevo','rr-bonif'));
   }
   if(r.pack)piezas.push(fila(pdFoil(pdOffer(r.pack.type)),'Sobre de tanda',tarjetas(r.pack.count),'rr-bonif'));
   return piezas.join('');
 }
 function objetivo(p){
   const cup=p.kind==='copas',d=p.kind==='diarias',gift=p.gift,n=p.remaining;
   const fin=n===1?(d?'Una prueba para el sobre':cup?'Última manga':'Duelo final'):(n+' '+(cup?'mangas':'pruebas')+' por terminar');
   let kicker=fin,headline='',line='',arte='';
   if(d){
      kicker=n===1?'A una prueba del sobre':n+' pruebas para el sobre';
      headline=tarjetas(p.amount);
      line='Por completar las cinco';
      arte=pdFoil(pdOffer(p.pack));
   }else if(gift){
      const car=cars[gift.id];
      kicker=n===1?'A una manga del':'A '+n+' mangas del';
      if(gift.owned){kicker=n===1?'Última manga':fin;headline=tarjetas(gift.count);line='De '+car+' al completar'}
      else {headline=car;line='Al terminar la copa'}
      arte=pic(gift.id,'rr-regalo');
   }else{
      kicker=!cup&&p.done===0?'Supera el corte':fin;
      headline='+'+(p.canWin?p.prize:p.minimum)+' CR';
      line=p.canWin?(cup?'Si ganas la copa':'Si ganas el torneo'):'Mínimo al completar';
      arte=window.prlPremio?.('cr',3)||icon('coin',58);
   }
   return '<div class="rr-proximo-premio '+(d?'rr-paquete':gift?'rr-auto':'rr-oro')+'"><div><small>'+clipText(kicker)+'</small><h2>'+clipText(headline)+'</h2><span>'+clipText(line)+'</span></div><div class="rr-premio-arte">'+arte+'</div></div>';
 }
 function hitos(p){
   const n=p.marks.length,pct=count=>100*Math.max(0,count-.5)/n;
   const marks=p.marks.map((m,i)=>{
     const status=m.place?m.place+'.º':m.time||'';
     const texto=status|| (m.done?'Completada':m.fail?'Reintentar':'Pendiente');
     const punto=status|| (m.done?icon('check',20):m.fail?icon('close',16):i+1);
     return '<div role="listitem" class="rr-hito'+(m.done?' rr-meta-hecha':'')+(i===p.current?' rr-actual':'')+(m.fail?' rr-fallo':'')+(m.time?' rr-tiempo':'')+'" aria-label="'+clipText(m.label+' · '+names[m.course]+' · '+texto)+'"><b>'+punto+'</b><small>'+clipText(m.label)+'</small></div>';
   }).join('');
   return '<div class="rr-marcha"><div class="rr-hitos" role="list" aria-label="'+p.done+' de '+n+' etapas completadas" style="--pasos:'+n+';--inicio:'+pct(p.done-1)+'%;--fin:'+pct(p.done)+'%"><span class="rr-via" aria-hidden="true"><i></i></span>'+marks+'</div>'+objetivo(p)+'</div>';
 }
 function podio(rows,tie){
   const blocks=[rows[1],rows[0],rows[2]].map(p=>'<div class="rr-podio-'+p.pos+(p.player?' rr-podio-yo':'')+'"><b>'+(p.player?'Tú':clipText(p.name))+'</b><span><strong>'+p.pos+'º</strong> '+p.points+' pts</span>'+(tie?'<time>'+precise(p.seconds)+'</time>':'')+'</div>').join('');
   return '<div class="rr-podio" aria-label="Podio final de la copa">'+blocks+'</div>';
 }
 function resultado(r){
   const insignia=r.crest?pic(r.crest,'rr-crest'):destination(r.course,63)||icon('flag',45);
   const pos=r.rank?'<div class="rr-puesto">'+r.rank+'<sup>º</sup></div>':'';
   const color=(r.win?'rr-gana':'rr-otro')+(r.progress?' rr-en-marcha':r.podium?' rr-completa':'')+(r.tie?' rr-empate':'');
   return '<div class="rr-resumen '+color+'"><div class="rr-portada" '+bg(r.course)+'>'+
    '<div class="rr-identidad">'+insignia+'<div><small>'+clipText(r.phase)+'</small><h2>'+clipText(r.event)+'</h2></div></div>'+
    '<div class="rr-titulo">'+pos+'<div>'+titulo(r.title)+'<p>'+clipText(r.note)+(r.tie?'<b class="rr-motivo">'+clipText(r.tie.reason)+'</b>':'')+'</p></div></div>'+
    '<div class="rr-meta">'+icon('flag',20)+'<b>'+clipText(names[r.course])+'</b>'+(r.stamp?'<time>'+r.stamp+'</time>':'')+'</div></div>'+
    (r.progress?hitos(r.progress):r.podium?podio(r.podium,r.tie):'')+
    '<div class="rr-premiado"><h3>'+(r.podium?'Tu premio':'Premios ganados')+'</h3>'+contenido(r)+'</div>'+
    '<div class="rr-diferencia"><span>'+clipText(r.compare)+'</span><b>'+clipText(r.gap)+'</b></div></div>';
 }
 function premios(r){
   const cr=r.cr?'<div class="rr-dinero"><div class="rr-monedas">'+(window.prlPremio?.('cr',r.cr>=500?3:r.cr>=100?2:1)||icon('coin',104))+'</div><b>+'+r.cr+' CR</b></div>':'';
   const gifts=r.cards.map((c,i)=>{
      const got=r.modelos.includes(c.id);
      const line=got?'Coche desbloqueado':c.owned?c.now+' para mejoras':c.now+' / '+c.required+' cartas';
      const art=got?(window.prlMarca?.(c.id,42)?.svg||icon('gift',36)):carThumb(c.id);
      return '<div class="rr-cartas" style="--orden:'+i+'">'+art+'<div><b>'+clipText(cars[c.id])+'</b><small>'+line+'</small></div><strong>'+icon('card',23)+'+'+c.qty+'</strong></div>';
   }).join('');
   const sobre=r.pack?'<div class="rr-abrir'+(r.pack.guardado?' rr-espera':'')+'">'+pdFoil(pdOffer(r.pack.type))+'<span class="rr-corte">'+pdFoil(pdOffer(r.pack.type))+'</span><span class="rr-fogonazo"></span></div>':'';
   const status=r.pack?.guardado?'Sobre guardado':r.pack?'¡Sobre abierto!':'¡Premios recibidos!';
   return '<div class="rr-interior rr-reparto'+(gifts?' rr-con-cartas':'')+'"><span class="tag">'+clipText(r.event)+'</span>'+titulo(status)+
      '<div class="rr-cofre">'+cr+sobre+'</div>'+gifts+
      (r.pack?.guardado?'<p>Tu sobre sigue disponible en Inicio hasta que haya más modelos compatibles.</p>':'')+
      (!gifts&&!r.pack?'<div class="rr-calculo">'+icon('coin',21)+r.from+' CR '+icon('next',17)+' <b>'+r.to+' CR</b></div>':'')+'</div>';
 }
 function coche(r){
   const n=+r.paso.split('-')[1],id=r.modelos[n],marca=window.prlMarca?.(id,132);
   const logo=marca?.svg.replace(/<path /g,'<path pathLength="1" ')||icon('race',92);
   const estudio=window.prlEstudio?.(id);
   if(typeof estudio==='string'&&estudio.startsWith('data:image/webp')){
     // La placa de prensa conserva la proporción de la foto completa, con luz difusa en el resto del visor.
     const uri=clipText(estudio),brand=clipText(marca?.name||'PRL');
     const tamano=cars[id].length>11?'rr-largo':cars[id].length>9?'rr-medio':'';
     return '<article class="rr-prensa" data-modelo="'+clipText(id)+'">'+
       '<div class="rr-ambiente" aria-hidden="true"><img src="'+uri+'" alt=""></div>'+
       '<div class="rr-sello">'+logo+'<b>'+brand+'</b></div>'+
       '<div class="rr-foto"><img src="'+uri+'" class="rr-estudio" alt="'+clipText(cars[id])+'"></div>'+
       '<div class="rr-firma"><span class="rr-placa">Coche desbloqueado</span>'+titulo(cars[id],tamano)+
       '<p>'+icon('check',21)+' En tu garaje</p></div>'+
       '<div class="rr-trazo" aria-hidden="true">'+logo+'</div><div class="rr-luz" aria-hidden="true"></div></article>';
   }
   const confeti=Array.from({length:32},(_,i)=>'<i style="--x:'+((i*37)%100)+'%;--r:'+i*41+'deg;--d:'+(950+(i*113)%1350)+'ms;--dur:'+(1400+(i*151)%900)+'ms;--a:'+((i*17)%46-23)+'px"></i>').join('');
   return '<div class="rr-interior rr-reveal">'+
     '<div class="rr-halo"></div><div class="rr-logo">'+logo+'</div><span class="rr-brand">'+clipText(marca?.name||'PRL')+'</span>'+
     '<div class="rr-plataforma">'+pic(id,'rr-carro')+'</div><div class="rr-flash"></div>'+
     '<div class="rr-adquirido"><span class="tag">¡Coche desbloqueado!</span>'+titulo(cars[id])+'<p>'+icon('check',21)+' En tu garaje</p></div>'+
     '<div class="rr-confeti" aria-hidden="true">'+confeti+'</div></div>';
 }
 function experiencia(r){
   const {before:b,after:a}=r,sube=a.level>b.level;
   const rest=a.next===null?'Nivel máximo':(a.next-a.xp)+' XP para '+(ranks[a.level]?.title||'el siguiente rango');
   const siguiente=proxima(r);
   const abreCopa=e=>siguiente?.k==='vitrina'&&e.k==='copas'&&e.i===siguiente.i;
   const eventos=r.opens.filter(e=>!abreCopa(e)).map(e=>'<div class="rr-desbloqueo">'+pic(e.crest,'rr-mini')+'<div><small>Nuevo evento</small><b>'+clipText(e.title)+'</b></div>'+icon('check',21)+'</div>').join('');
   const anuncio=siguiente?'<div class="rr-invitacion '+(siguiente.k==='vitrina'?'rr-vitrina':'')+'">'+pic(siguiente.art,'rr-siguiente-imagen')+'<div><small>'+clipText(r.opens.some(abreCopa)?'Nueva copa desbloqueada':siguiente.label)+'</small><b>'+clipText(siguiente.text)+'</b></div></div>':'';
   return '<div class="rr-interior rr-experiencia'+(sube?' rr-subida':'')+(siguiente?' rr-con-siguiente':'')+(eventos?' rr-con-eventos':'')+'">'+
     '<span class="tag">'+(sube?'¡Ascenso de rango!':'Progreso del piloto')+'</span>'+
     '<div class="rr-rango">'+(sube?pic('rank'+b.level,'rr-anterior'):'')+pic('rank'+a.level,'rr-nuevo')+'</div>'+
     titulo(a.title)+'<p class="rr-ganado">+'+r.xp+' XP</p>'+
     '<div class="rr-avance"><div><span>'+b.xp+' XP</span><strong>'+a.xp+' XP</strong></div>'+
     '<div class="rr-barra" role="progressbar" aria-label="Progreso del rango" aria-valuenow="'+a.progress+'" aria-valuemin="0" aria-valuemax="100" style="--desde:'+b.progress+'%;--hasta:'+a.progress+'%"><i></i></div><p>'+clipText(rest)+'</p></div>'+eventos+anuncio+'</div>';
 }
 function volar(r){
   if(!r.cr||fase(r)!=='premios'||reduceMotion())return;
   const objetivo=screen.querySelector('[data-rr-saldo]'),origen=screen.querySelector('.rr-monedas');
   if(!objetivo||!origen||!origen.animate)return;
   const desde=origen.getBoundingClientRect(),hasta=objetivo.getBoundingClientRect(),contexto=screen.getBoundingClientRect();
   const x=desde.left+desde.width*.5-contexto.left-13,y=desde.top+desde.height*.5-contexto.top-13;
   const dx=hasta.left+hasta.width/2-desde.left-desde.width/2,dy=hasta.top+hasta.height/2-desde.top-desde.height/2;
   objetivo.textContent=r.from;
   for(let i=0;i<11;i++){
     const pieza=document.createElement('i');
     pieza.className='rr-vuelo';pieza.innerHTML=icon('coin',26);pieza.style.left=x+'px';pieza.style.top=y+'px';
     screen.append(pieza);
     const desv=(i%2?-1:1)*(i%5*7+26);
     const a=pieza.animate([{transform:'scale(.4)',opacity:.1},{transform:'translate('+desv+'px, 19px) scale(1.21) rotate(55deg)',opacity:1,offset:.20},
      {transform:'translate('+(dx*.46+desv)+'px,'+dy*.62+'px) rotate(184deg)',opacity:1,offset:.68},
      {transform:'translate('+dx+'px,'+dy+'px) scale(.55) rotate(355deg)',opacity:.2}],{duration:590,delay:220+46*i,easing:'ease-in-out',fill:'both'});
     a.onfinish=()=>pieza.remove();
   }
   const t0=performance.now();
   const girar=t=>{
     const p=Math.max(0,Math.min(1,(t-t0-750)/540));
     objetivo.textContent=Math.round(r.from+r.cr*p);
     if(p<1)frame=requestAnimationFrame(girar);
   };
   frame=requestAnimationFrame(girar);
 }
 function ver(r){
   cancelAnimationFrame(frame);
   current=r.id;
   const stage=fase(r),hay=!!(r.cr||r.cards.length||r.pack);
   const nombres=['resultado',...(hay?['premios']:[]),...r.modelos.map((_,i)=>'coche-'+i),'xp'];
   const botones=stage==='resultado'?(hay?'Abrir premios':'Ver progreso'):stage==='premios'?(r.modelos.length?'Descubrir coche':'Ver progreso'):
       stage==='coche'?(+r.paso.split('-')[1]+1<r.modelos.length?'Siguiente coche':'Ver progreso'):
       r.final?'Clasificación final':r.route==='diarias'?'Volver a diarias':r.route==='inicio'?'Volver a Inicio':'Volver al panel';
   const visor={resultado,premios,coche,xp:experiencia}[stage];
   const link=stage==='xp'?proxima(r):null;
   const acciones=link?control('siguiente',clipText(link.cta),'go')+control('continuar',botones,'rr-saltar'):
      control('continuar',botones,'go')+(stage==='xp'?'':control('saltar','Saltar y recoger todo','rr-saltar'));
   screen.dataset.resultStage=stage;
   screen.dataset.receipt=r.id;
   screen.innerHTML='<div class="rr-pagina"><header class="rr-superior">'+control('inicio',icon('inicio',18)+clipText(pages.inicio),'rr-inicio')+
     '<small>Demo</small>'+saldo(r)+'</header><div class="rr-visor">'+visor(r)+'</div>'+
     '<footer class="rr-pie"><p class="rr-error" role="alert"></p><div class="rr-pasos" aria-hidden="true">'+nombres.map((v,i)=>'<i class="'+(i<=nombres.indexOf(r.paso)?'rr-ok':'')+'"></i>').join('')+'</div>'+
     acciones+'</footer></div>';
   if(!screen.open)screen.showModal();
   screen.querySelector('#prl-resultado-titulo').focus({preventScroll:true});
   screen.querySelector('.rr-visor').scrollTop=0;
   volar(r);
 }
 function cerrar(){cancelAnimationFrame(frame);current=null;if(screen.open)screen.close();screen.replaceChildren()}
 function error(){const dest=screen.querySelector('.rr-error');if(dest)dest.textContent='No se pudo guardar. El premio sigue pendiente. Vuelve a intentarlo.'}
 screen.addEventListener('click',e=>{
   const b=e.target.closest('button[data-resultado]');
   if(!b||!current||!screen.contains(b))return;
   accion(current,b.dataset.resultado);
 });
 screen.addEventListener('cancel',e=>{e.preventDefault();if(current)accion(current,'inicio')});
 return {ver,cerrar,error,abierto:()=>screen.open};
}
