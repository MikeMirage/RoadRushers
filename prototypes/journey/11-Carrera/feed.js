// Prueba B. La propuesta de Carrera comparte reglas con la demo A y usa su propia partida local.
function nextRun() {
 const k=running()[0],run=s[k];
 if(run){
   const e=event(k,run.i),vm=panelVM(k),row=vm.rows.find(p=>p.isPlayer);
   const stats=k==='copas' ? (run.leg ? row.position+'.º · '+row.points+' pts' : 'En parrilla') : run.leg===0 ? 'Corte '+clock(e.cut) : run.leg===1?'Pasan 2 de 4':'Duelo final';
   return {label:k==='copas'?'Manga '+(run.leg+1)+' de '+e.tracks.length:status(k,run.leg),title:e.title,stat:stats,track:eventTrack(e),action:'ficha:'+k,cta:'Ver etapa',k};
 }
 if(count()<5){
   const i=[0,1,2,3,4].find(n=>!s.dones.includes(n)),d=daily(i);
   return {label:'Diaria · '+(count()+1)+' de 5',title:names[d.course],detail:d.title+' · '+regions[d.course],stat:'+'+d.cr+' CR',track:d.course,action:'daily:'+i,cta:'Correr gratis',k:'diarias'};
 }
 if(s.batch<3){
   return {label:'Tanda '+s.batch+' de 3',title:'¡Cinco de cinco!',stat:'Completada',track:'iceland-aurora',detail:'Hay otra tanda disponible',action:'renew',cta:'Ver nuevas pruebas',k:'diarias'};
 }
 const allowed=sample.map((_,i)=>event('copas',i)).filter(e=>!blocked(e)&&s.cr>=e.fee);
 if(allowed.length){
   const e=allowed.find(e=>!completed(e.k,e.i))||allowed.at(-1);
   return {label:'Diarias completas',title:e.title,detail:e.tracks.length+' mangas · '+e.fee+' CR de entrada',stat:'+'+e.cr+' CR al ganar',track:e.tracks[0],action:'explorar:'+e.i,cta:'Ver copa',k:'copas'};
 }
 return {label:'Siempre disponible',stat:'+'+freePayout()+' CR',title:'Carrera libre',detail:'Vuelta al oasis · Sáhara',track:'world-sahara',action:'free',cta:'Recuperar CR',k:'libre'};
}
function runHero(p){
 const label=names[p.track]+' · '+regions[p.track];
 return '<section class="hero carrera-hero" data-recomienda="'+p.k+'" '+bg(p.track)+'><div class="sponsor">'+tag(p.label)+'<small>'+p.stat+'</small></div><div class="bottom">'+
   '<div class="headline"><span class="carrera-marca">'+destination(p.track,62)+'</span><div><h1 class="'+(p.title.length>16?'long':'')+'">'+p.title+'</h1><p>'+(p.detail||label)+'</p></div></div>'+
   btn(p.action,p.cta,'go')+'</div></section>';
}
function modeButtons(){
 return '<nav class="carrera-modos" aria-label="Pruebas de Carrera">'+Object.entries(tabs).map(([k,title])=>{
   const isDay=k==='diarias',entry=s[k],e=isDay?null:event(k,entry?.i??0);
   const note=isDay?(dailyDone()?'Completadas':count()===5?'Otra tanda':count()+'/5 · Tanda '+s.batch):entry?(k==='copas'?'Etapa '+(entry.leg+1)+'/'+e.tracks.length:status(k,entry.leg)):'Explorar';
   const marker=isDay?pic('chrono','modo-arte'):pic(e.crest,'modo-arte');
   const bar=isDay?progress(count(),5):entry?progress(entry.leg,e.tracks.length):'<span class="libre">'+icon('next',13)+'</span>';
   return btn('tab:'+k,marker+'<b>'+title+'</b><span class="nota">'+note+'</span>'+bar,'carrera-modo '+k+(entry?' en-curso':''),'aria-label="'+title+' · '+note+'"');
 }).join('')+'</nav>';
}
function careerNav() {
 const four = s.conCompetitivo??(params.get('nav')!=='hoy');
 const dest=page==='campana'||page==='pase'?'inicio':page;
 const items=four?[['competitivo','Competitivo','duel'],['inicio','Carrera','campana'],['garaje','Garaje','garaje'],['tienda','Tienda','tienda']]:[['garaje','Garaje','garaje'],['inicio','Carrera','campana'],['tienda','Tienda','tienda']];
 $('nav').style.gridTemplateColumns='repeat('+items.length+',minmax(0,1fr))';
 $('nav').innerHTML=items.map(([id,label,mark])=>
   btn(id==='competitivo'?'future':'nav:'+id,icon(mark,24)+'<span>'+label+'</span>'+
    (id==='competitivo'?'<span class="en-diseno">'+icon('lock',12)+'</span>':id==='garaje'&&ready().length?'<sup>'+ready().length+'</sup>':''),
    id==='competitivo'?'por-abrir':'',dest===id?'aria-current="page"':id==='competitivo'?'aria-label="Competitivo, en diseño"':'')).join('');
}

function nextGoal() {
 const r=s.copas, k=running()[0];
 const e=r && event('copas',r.i), gift=e && cupGift(e);
 if(gift&&!gift.owned){
   const left=e.tracks.length-r.leg;
   return tile('tab:copas',pic('premio-'+gift.id,'smallCar'),cars[gift.id],left===1?'Una manga para conseguirlo':'Lo ganas al completar '+left+' mangas','','carrera-premio');
 }
 if(k&&s.tyres) return tireRow(k);
 if(s.finishes[0]?.day===s.day) return archiveTile(s.finishes[0]);
 if(ready()[0]) return upgrade(ready()[0]);
 return '';
}
function home(){
 const p=nextRun(),goal=nextGoal();
 const showFree=p.k!=='libre',empty=s.cr<sample[0][3]&&!enrolled();
 const reward=passState().waiting.length>0, giftDay=bonus(), pass=passBanner();
 const depot=goal?'<div class="cr-objective">'+goal+'</div>':'';
 const footer=showFree&&!empty?btn('free',icon('flag',20)+'Carrera libre · Gratis'+icon('next',14),'cr-free'):'';
 return runHero(p)+'<div class="carrera-feed">'+modeButtons()+
   (empty&&showFree?free():'')+rewardPack()+(reward?pass:'')+(!s.bonus?giftDay:'')+depot+(!reward?pass:'')+(s.bonus?giftDay:'')+footer+'</div>';
}
function beforeStage(k){
 if(!s[k]||!s.tyres)return;
 const e=event(k,s[k].i),course=eventTrack(e);
 const opts=[['auto','Automático · '+tireLabel(k,'auto')],['road','Serie'],['loose','Offroad']];
 show('Neumáticos',pic(course,'preview-img')+'<h3>'+names[course]+'</h3><p>Cambio gratuito para esta etapa.</p>'+opts.map(([id,t])=>btn('ajustar:'+k+':'+id,(tireMode(k)===id?'✓ ':'')+t,'outline','aria-pressed="'+(tireMode(k)===id)+'"')).join('')+btn('race:'+k,'Volver a la salida','plain'),'Silver S15');
}
function futurePage(){
 show('Competitivo','<div class="row">'+icon('duel',38)+'<div><b>Rivales y clasificación</b><p>Espacio reservado para los enfrentamientos competitivos.</p></div></div><p>Tu rango actual sigue ligado a la XP. Correr en Carrera conserva esa progresión.</p>'+
 btn('nav:inicio','Ir a Carrera','go')+btn('navOption','Ver barra sin Competitivo','outline')+btn('close','Volver','plain'),'Propuesta de navegación · Aún sin carreras');
}
function navOption(){
 const show=!(s.conCompetitivo??(params.get('nav')!=='hoy'));
 s.conCompetitivo=show;commit(show?'Con Competitivo en diseño':'Solo modos jugables');
}
