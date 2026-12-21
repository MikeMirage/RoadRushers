// Presentación posterior al guardado. La tarjeta solo anima una entrega confirmada.
const premioPRL=(()=>{
 const root=document.createElement('dialog');
 root.id='prl-claim';
 root.setAttribute('aria-labelledby','rc-title');
 root.setAttribute('aria-describedby','rc-help');
 document.body.append(root);
 const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 let timer=0,readyTimer=0,current=null;
 const labels={cr:'CR',gems:'gemas',xp:'XP'};
 const target=kind=>document.querySelector(({cr:'.wallet .cash:first-child',gems:'.wallet .cash:last-child',xp:'#profile .driver .meter',pack:'#nav [data-do="nav:inicio"]'})[kind]||'#nav [data-do="nav:garaje"]');
 function unit(key,size){
   if(key==='xp')return '<b class="rc-xp">XP</b>';
   if(key==='car')return icon('flag',size);
   return icon(({cr:'coin',gems:'gem',pack:'gift'})[key]||'card',size);
 }
 function show({label,title,cr=0,gems=0,xp=0,gold=false,car=null,kit=false,pack=null,cards=[],opened=false,after=null}){
   if(root.open)return;
   const brand=car&&window.prlMarca(car,96);
   const id=car==='neun'&&kit?'gold992':car;
   const photo=id&&window.prlEstudio?.(id);
   const model=car?(cars[car]||models[car]?.name||'Karrera 992'):'';
   const carArt=car?'<div class="rc-car'+(photo?' studio':'')+'" data-fly="car">'+
      '<img class="rc-photo" src="'+(photo||art[id]||art[car])+'" alt="'+clipText(model)+'">'+
      '<span class="rc-crest">'+(brand?.svg.replace(/<path /g,'<path pathLength="1" ')||'')+'</span></div>':'';
   const creditArt=prlPremio(gems&&cr?'combo':cr?'cr':'cartas',cr>=500||cards.length>1?3:cr>=100?2:1);
   const foil=pack?pdFoil(pdOffer(pack)):'';
   const deck='<span class="rc-deck">'+cards.map((c,i)=>'<span style="--card:'+i+';--turn:'+((i-(cards.length-1)/2)*14)+'deg">'+(window.prlMarca(c.id,21)?.svg||'')+pic(art['cam-'+c.id+'-vertice']?'cam-'+c.id+'-vertice':c.id,'')+'<b>'+clipText(cars[c.id])+'</b></span>').join('')+'</span>';
   const scene=carArt||'<div class="rc-art '+(opened?'unwrapped':pack?'foil':cards.length?'cards':'funds')+'">'+
     (opened?'<span class="rc-split">'+foil+'</span>':'')+
     (pack&&!opened?'<span class="rc-wrapper" data-fly="pack">'+foil+'</span>':(cards.length?deck:creditArt))+
     '</div>';
   const name=car?'<div class="rc-model">'+(brand?.firma||'')+'<strong>'+clipText(model)+'</strong></div>':'';
   const details=kit?'<div class="rc-kit" data-fly="kit">'+prlPremio('turbo',1)+' Motor I · Turbo I · Vektor Sprint</div>':'';
   const values=Object.entries({cr,gems,xp}).filter(([,v])=>v).map(([k,v])=>'<strong data-fly="'+k+'" aria-label="+'+v+' '+labels[k]+'">'+unit(k,26)+'+'+v+(k==='cr'?' CR':'')+'</strong>').join('');
   const rows=cards.map(c=>'<div class="rc-line" data-fly="cards">'+(art[c.id]?pic(c.id,''):icon('card',26))+'<span><b>'+clipText(cars[c.id]||c.id)+'</b><small>'+
     (c.got?'Coche nuevo'+(c.left?' · '+c.left+' para mejoras':''):s.owned.includes(c.id)?c.left+' para mejoras':c.left+' / '+models[c.id].cards+' cartas')+
     '</small></span><strong>'+icon('card',18)+' +'+c.n+'</strong></div>').join('');
   const received=pack&&!opened?'<span class="rc-extra" '+(car?'data-fly="pack"':'')+'>'+(car?foil:'')+(pack==='big'?'Sobre premium':'Sobre diario')+'</span>':'';
   const presentation=car?1280:opened?850:720;
   const ms=reduced()?0:presentation;
   current={after,ms};
   root.dataset.stage='reveal';
   root.innerHTML='<section class="rc-ticket '+(gold?'sun':'iris')+(car?' vehicle':'')+'"><header><small>'+clipText(label)+'</small><h2 id="rc-title">'+clipText(title)+'</h2></header>'+
     scene+name+details+received+(values?'<div class="rc-values">'+values+'</div>':'')+rows+
     '<span id="rc-help">Toca en cualquier parte para recoger</span><div class="rc-timer"></div></section>';
   hide();root.showModal();
   const ready=()=>{
     if(!root.open||root.dataset.stage!=='reveal')return;
     root.dataset.stage='ready';
     timer=window.setTimeout(finish,5000);
   };
   readyTimer=window.setTimeout(ready,ms);
 }
 function travel(k,from,to,i,src){
    const node=document.createElement('span');
    node.className='rc-mote '+k;
    node.innerHTML=k==='car'?'<img src="'+src.querySelector('img').src+'" alt="">':k==='pack'?src.querySelector('.pd-foil')?.outerHTML||unit(k,29):k==='kit'?prlPremio('turbo',1):unit(k,k==='cards'?35:26);
    const x=from.left+from.width/2,y=from.top+from.height/2;
    const dx=to.left+to.width/2-x,dy=to.top+to.height/2-y;
    const direction=i%2?1:-1;
    const spread=direction*(14+i*7);
    const key=(mx,my,turn,scale=1,opacity=1)=>({transform:'translate(-50%,-50%) translate('+mx+'px,'+my+'px) '+turn+' scale('+scale+')',opacity});
    let frames=[key(0,0,'rotate(0deg)'),key(spread,-25,'rotate(-12deg)',1.2),key(dx,dy,'rotate(0deg)',.44)];
    let delay=i*41,ms=515;
    if(k==='cr'){
      frames=Array.from({length:10},(_,j)=>{const t=j/9;
       return key(dx*t+spread*Math.sin(Math.PI*t),dy*t-42*Math.sin(t*Math.PI),'rotateY('+t*720+'deg)',1.14-t*.53);
      });
    }else if(k==='gems'){
      frames=[key(0,0,'rotate(0deg)'),key(spread,-18,'rotate(35deg)',1.26),key(dx*.6,dy*.52,'rotate(-19deg)',1.02),key(dx,dy,'rotate(0deg)',.48)];
      delay=65+i*56;
    }else if(k==='cards'){
      frames=[key(0,0,'rotateY(86deg)'),key(spread*1.3,-35,'rotate('+spread+'deg) rotateY(0deg)',1.2),key(dx,dy,'rotate(0deg) rotateY(360deg)',.45)];
    }else if(k==='car'){
      frames=[key(0,0,'rotate(0deg)',1.3),key(-8,6,'rotate(0deg)',1.48),key(dx,dy,'rotate(-4deg)',.22)];ms=624;
    }else if(k==='xp'){
      frames=[key(0,0,'rotate(0deg)'),key(dx*.4,dy*.17,'rotate(-14deg)',1.5),key(dx,dy,'rotate(0deg)',.5)];
    }
    Object.assign(node.style,{left:x+'px',top:y+'px'});root.append(node);
    return node.animate(frames,{duration:ms,delay,easing:'cubic-bezier(.28,.07,.64,1)',fill:'both'}).finished.catch(()=>{});
 }
 async function finish(){
   if(!current||!root.open||root.dataset.stage!=='ready')return;
   root.dataset.stage='collect';
   clearTimeout(readyTimer);clearTimeout(timer);
   const jobs=[],markers=new Set();
   if(!reduced()){
     for(const src of root.querySelectorAll('[data-fly]')){
       const kind=src.dataset.fly,goal=target(kind);
       if(!goal)continue;
       const start=src.getBoundingClientRect(),end=goal.getBoundingClientRect();
       markers.add(kind);
       for(let i=0;i<({cr:6,gems:4,cards:3}[kind]||1);i++)jobs.push(travel(kind,start,end,i,src));
     }
     jobs.push(root.querySelector('.rc-ticket').animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.92)'}],{duration:340,fill:'forwards'}).finished.catch(()=>{}));
     await Promise.allSettled(jobs);
   }
   const {after}=current;current=null;
   root.close();root.replaceChildren();render(true);
   if(!reduced())for(const kind of markers)target(kind)?.animate([{filter:'brightness(1)',scale:'1'},{filter:'brightness(1.7)',scale:'1.13'},{filter:'brightness(1)',scale:'1'}],{duration:350});
   after?.();
 }
 root.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();finish()});
 root.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)finish()}});
 root.addEventListener('cancel',e=>{e.preventDefault();finish()});
 return {show,active:()=>root.open};
})();
