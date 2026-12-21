const seasonDemo=globalThis.PRLPase;
function passHeader(gold,thumbnail=false){
 const id=gold?'gold992':'neun',photo=!thumbnail&&window.prlEstudio?.(id);
 return photo?'<img alt="" class="pass-model press-shot" src="'+photo+'">':pic(id,'pass-model');
}
function passState(){
 const p=pdCurrent();seasonDemo.state(s,p.season);
 const available=pdShop.rewards.flatMap((r,i)=>p.n>=r.races&&s.turboPreview&&!s.passPlus.includes(i)?[i]:[]);
 const waiting=[...p.ready,...available].sort((a,b)=>a-b);
 return {...p,waiting,n:Math.min(30,p.n),steps:pdShop.rewards.map(seasonDemo.display)};
}
function passBanner(){
 const {n,waiting,next}=passState(),nxt=next?next.races-n:0;
 const msg=waiting.length?waiting.length+(waiting.length===1?' premio disponible':' premios disponibles'):next?'Karrera 992 · '+n+' / 30 carreras':'Temporada completada';
 return btn('nav:pase','<span class="preview-pass">'+passHeader(s.turboPreview,true)+'</span><span class="grow"><b>Pase de temporada</b><small>'+msg+'</small><progress aria-label="Carreras del pase" value="'+n+'" max="30"></progress></span>'+(waiting.length?'<span class="pd-claim">Recoger</span>':'<i class="mini-promo">Turbo</i>')+arrow(),'row pd-pass slot-banner'+(waiting.length?' ready':''));
}
const slotTrack={
 h:1416,spot:i=>1298-168*i,
 x:y=>200-73*Math.asin(.966*Math.sin((y-118)*Math.PI/84))/Math.asin(.966),
 yaw(y){const dx=(this.x(y+.3)-this.x(y-.3))/.6;return Math.atan(-dx*.53)*180/Math.PI},
 at(n){
   let prev=0,y=1370;
   for(const [i,row] of pdShop.rewards.entries()){
     if(n<=row.races)return y+(this.spot(i)-y)*(n-prev)/(row.races-prev);
     y=this.spot(i);prev=row.races;
   }
   return y;
 }
};
function slotRoad(){
 const t=slotTrack;
 const line=Array.from({length:(t.h-118)/2+1},(_,i)=>(i?'L':'M')+t.x(t.h-i*2).toFixed(1)+' '+(t.h-i*2)).join(' ');
 const band=(tone,w,extra='')=>'<use href="#race-line" stroke="'+tone+'" stroke-width="'+w+'" '+extra+'/>';
 const forks=pdShop.rewards.map((p,i)=>{
  const y=t.spot(i),ok=p.races<=Math.min(s.paseCarreras,30);
  return '<g transform="translate(200 '+y+')"><path d="M-125 0h250" stroke="'+(ok?'#fdedd6':'#767c86')+'" stroke-width="1.25"/>'+
   [-122,122].map((z,j)=>'<g transform="translate('+z+' 0)"><ellipse rx="43" ry="12" fill="'+(j?'url(#goldlake)':'url(#iris)')+'"/><ellipse rx="37" ry="8.7" fill="none" stroke="'+(j?'#ffeab7':'#c8b5ff')+'" stroke-opacity="'+(ok?'.8':'.45')+'"/></g>').join('')+
   '<ellipse rx="18" ry="10" fill="#18202c" stroke="'+(ok?'#fbf4df':'#96a6b9')+'" stroke-width="1.2"/><ellipse rx="10" ry="5" fill="'+(ok?'#fff8e9':'#556375')+'"/></g>';
 }).join('');
 return '<svg class="slot-svg" viewBox="0 0 400 '+t.h+'" width="400" height="'+t.h+'" aria-hidden="true"><defs>'+
 '<path id="race-line" d="'+line+'"/><clipPath id="reached"><rect id="pass-meter" width="400" height="0"/></clipPath>'+
 '<radialGradient id="goldlake"><stop stop-color="#ffde8d" stop-opacity=".58"/><stop offset="1" stop-color="#e09e3c" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="iris"><stop stop-color="#c9a6ff" stop-opacity=".58"/><stop offset="1" stop-color="#ae6afb" stop-opacity="0"/></radialGradient></defs>'+
 '<g fill="none" stroke-linejoin="round">'+band('#0b0d15',9)+band('#424754',7)+band('#171c24',5)+band('#848b99',1.25)+
 '<g clip-path="url(#reached)">'+band('#fff7c80e',23)+band('#fff0a424',11)+band('#fce5ae59',4.5)+band('#fff5dc',2)+'</g></g>'+forks+'</svg>';
}
function passHeaderChoice(gold){
 const title=gold?'Turbo':'Gratis',paint=gold?'gold':'violet';
 const gems=gold?seasonDemo.totals.turbo:seasonDemo.totals.free;
 return btn('season:info:'+(gold?'turbo':'free'),
  '<span class="pass-badge">'+'<i></i>'+'<strong>'+title+'</strong></span>'+
  passHeader(gold)+'<span class="pass-gems">'+icon('gem',21)+gems+' gemas</span><span class="pass-extras">'+
   (gold?'Motor, turbo y vinilo':'Acabado de serie')+'</span>','pass-choice '+paint);
}
function laneReward(p,i,gold,current){
 const active=gold?s.turboPreview:true,paid=(gold?s.passPlus:s.pass).includes(i),earned=current.n>=p.races,can=active&&earned&&!paid;
 const kind=p.cards&&!gold?'cartas':'combo',level=gold?(i<2?1:i<5?2:3):p.cards?[2,4,6].indexOf(p.cards)+1:i<3?1:i<6?2:3;
 const value=gold?p.turbo+' CR':p.cards?'×'+p.cards+' cartas':p.cr+' CR';
 const gems=gold?p.turboGems:p.gems;
 const img=p.car?passHeader(gold):window.prlPremio(kind,level);
 const label=(gold?'Turbo':'Gratis')+' · '+p.races+(p.races===1?' carrera · ':' carreras · ')+(p.car?'Karrera 992 '+(gold?'con mejoras ':''):'')+value+' y '+gems+' gemas';
 return btn('season:'+(gold?'turbo':'free')+':'+i,'<span class="gift-light">'+img+'</span>'+
 (p.car?'<span class="pass-flag-final">'+(gold?'992 + kit':'Karrera 992')+'</span>':'')+
 '<span class="gift-price"><b>'+value+'</b><span>'+icon('gem',17)+gems+'</span></span>'+
 '<span class="gift-status">'+(paid?icon('check',17)+'Recogido':can?'Recoger':!active?icon('lock',13)+'Turbo':'')+'</span>',
 'slot-gift '+(gold?'jet':'stock')+(paid?' paid':can?' can':'')+(p.car?' with-car':''),'aria-label="'+label+(paid?', recogido':can?', recoger':', ver premio')+'"');
}
function passView(){
 const a=passState(),t=slotTrack;
 const demo=params.get('vista')==='pase';
 const points=a.steps.map((p,i)=>{
    const y=t.spot(i),x=t.x(y),ok=p.races<=a.n;
    return '<div class="checkpoint '+(ok?'past':'')+(p.races===a.n?' current-stop':'')+'" data-stop="'+p.races+'" style="--x:'+x/4+'%;top:'+100*y/t.h+'%;--shift:'+((x-200)/8)+'%;--delay:'+(-i*.35)+'s">'+laneReward(p,i,false,a)+
    '<span class="milestone" aria-label="'+p.races+' carreras">'+p.races+'</span>'+laneReward(p,i,true,a)+'</div>';
 }).join('');
 const head='<div class="pass-control">'+btn('nav:inicio',icon('next',20),'pass-back','aria-label="Volver"')+
 '<span class="pass-control-title"><small>Pase de temporada · '+a.days+(a.days===1?' día':' días')+'</small><strong>Karrera 992</strong></span>'+
 btn('season:locate','<b>'+a.n+' <i>/ 30</i></b><small>Carreras</small>','pass-here','aria-label="Localizar mi coche"')+'</div>'+
 '<div class="pass-compare">'+passHeaderChoice(false)+passHeaderChoice(true)+'</div>';
 const cta='<div class="pass-strip'+(s.turboPreview?' upgraded':'')+'">'+
 btn('season:all',a.waiting.length?'Recoger todo <b>'+a.waiting.length+'</b>':a.n?icon('check',17)+'Todo recogido':icon('gift',17)+'Recoger todo','take-all',a.waiting.length?'':'disabled')+
 btn('season:info:turbo',s.turboPreview?icon('check',17)+'Turbo activo':'<i></i> Mejorar a Turbo',s.turboPreview?'activated':'upgrade-cta')+'</div>';
 const side=demo?'<div class="pass-sandbox"><small>Demo</small>'+btn('season:add','+1 carrera','test-pass',a.n>=30?'disabled':'')+btn('season:goal',a.n>=30?'Ver meta':'Ir al hito 30','test-pass')+'</div>':'';
 return '<section class="pass-page"><div class="pass-fixed">'+head+'</div><div class="slot-scroll" tabindex="0" aria-label="Premios de temporada, la meta está arriba">'+
  '<div class="slot-rally">'+slotRoad()+points+'<span class="slot-driver" aria-label="Silver S15, '+a.n+' carreras">'+pic('s15','')+'</span></div></div>'+cta+side+'</section>';
}
let lastSlot=null,slotAngles;
function pilotFrames(){
 if(!slotAngles)slotAngles=Array.from({length:21},(_,i)=>{const img=new Image();img.src=window.prlPiloto(-60+6*i);return img});
 return slotAngles;
}
function passMove(keep){
 const scroll=main.querySelector('.slot-scroll'),car=scroll.querySelector('.slot-driver'),t=slotTrack;
 const p=passState(),n=p.n,prior=lastSlot?.season===p.season?Math.min(n,lastSlot.n):Math.max(0,n-1);
 const meter=scroll.querySelector('#pass-meter'),model=car.querySelector('img');
 const frames=window.prlPiloto&&pilotFrames();
 if(frames)car.classList.add('modelled');
 let angle=-1;
 const pos=(v)=>{
  const y=t.at(v);
  meter.setAttribute('y',String(y));meter.setAttribute('height',String(t.h-y));
  car.style.left=t.x(y)/4+'%';car.style.top=100*y/t.h+'%';
  const nextAngle=Math.max(0,Math.min(20,Math.round((t.yaw(y)+60)/6)));
  if(frames&&angle!==nextAngle){angle=nextAngle;model.src=frames[angle].src;}
 };
 const center=(v)=>{
    const at=t.at(v),stage=scroll.scrollHeight/t.h,view=scroll.clientHeight;
    const clearance=view/stage>=346?246:Math.min(view/stage*.46,115);
    const mix=Math.min(1,Math.max(0,(v-2)/2));
    return Math.round(at*stage - mix*view*.63 - (1-mix)*(view-clearance*stage));
 };
 const move=prior!==n&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
 const memorized=lastSlot?.scroll;
 const origin=move?prior:n;
 const stopPoint=scroll.querySelector('.current-stop');
 if(move&&stopPoint)stopPoint.classList.add('expected');
 pos(origin);
 scroll.scrollTop=keep&&memorized!=null&&!move?memorized:center(origin);
 lastSlot={n,scroll:scroll.scrollTop,season:p.season};
 scroll.addEventListener('scroll',()=>{if(scroll.isConnected&&lastSlot)lastSlot.scroll=scroll.scrollTop},{passive:true});
 const reveal=()=>{if(!stopPoint)return;stopPoint.classList.remove('expected');stopPoint.classList.add('appear');};
 if(!move){if(!keep)reveal();return}
 const start=performance.now(),duration=Math.min(3150,980+90*Math.abs(prior-n));
 let stop=false;for(const ev of ['pointerdown','wheel','keydown'])scroll.addEventListener(ev,()=>{stop=true},{once:true});
 const frame=now=>{
   if(!scroll.isConnected)return;
   const x=Math.min(1,Math.max(0,(now-start)/duration)),v=prior+(n-prior)*x*x*(3-2*x);
   pos(v);if(!stop)scroll.scrollTop=center(v);if(x<1)requestAnimationFrame(frame);else reveal();
 };requestAnimationFrame(frame);
}
function passFocus(n){
 const scroll=main.querySelector('.slot-scroll');
 if(scroll)scroll.scrollTo({top:slotTrack.at(n)/slotTrack.h*scroll.scrollHeight-scroll.clientHeight*.51,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
}
