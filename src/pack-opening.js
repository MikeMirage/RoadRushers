import {packSound} from './pack-sound.js';
import {packEffects} from './pack-effects.js';
import {packArt} from './paddock-ui.js';
import {cardPacks,packExtras} from './season.js';
import {modelName} from './driver-journey.js';
import {workshopThumb} from './workshop-thumbs.js';
import {customArt} from './garage-card-art.js';
import {emblem} from './club-motion.js';

// Only present settled items. Skipping, scrolling or closing never replays a transaction.
export function deliveries(receipt){
  const drops=receipt.cards.map(({id,count})=>({
    target:'[data-league-car="'+id+'"]',car:id,count,label:modelName(id),
    art:'<img alt="" src="'+workshopThumb(id,'meta')+'">'
  }));
  for(const key of receipt.extras||[]){
    drops.push({target:'[data-pack-part="'+key+'"]',label:packExtras[key],count:1,art:customArt(key,1,true)});
  }
  if(receipt.credits>0)drops.push({target:'[data-economy-wallet]',label:'CR',count:receipt.credits,art:emblem('coin',50)});
  if(receipt.gems>0)drops.push({target:'.pilot-gems',label:'G',count:receipt.gems,art:'<i class="lilac-gem"></i>'});
  return drops;
}

function center(el){
  const r=el.getBoundingClientRect();
  return [r.left+r.width/2,r.top+r.height/2];
}
function shoot(stage,drop,from,to){
  const dx=to[0]-from[0],dy=to[1]-from[1];
  const bolt=document.createElement('div');
  bolt.className='pack-bolt';
  bolt.innerHTML=drop.art;
  stage.append(bolt);
  bolt.style.setProperty('--angle',Math.atan2(dy,dx)+'rad');
  const translate=([x,y])=>'translate('+x+'px,'+y+'px) translate(-50%,-50%) ';
  bolt.animate([{transform:translate(from)+'scale(1.1)'},
    {transform:translate([from[0]+dx*.1,from[1]+dy*.1-20])+'scale(1.3)',offset:.32},
    {transform:translate(to)+'scale(.42)'}],{duration:350,easing:'ease-in',fill:'forwards'});
  return bolt;
}

function prepare(hub,drop,league){
  const el=hub.querySelector(drop.target);
  const meter=el?.querySelector('.car-meter'),label=el?.querySelector('[data-card-count]');
  if(!meter||!label||!drop.car)return {el};
  const before=Math.max(0,league.state.cards[drop.car]-drop.count);
  const max=meter.querySelector('progress').max,final=label.textContent;
  meter.style.setProperty('--from',Math.min(1,before/max));
  const ready=el.classList.contains('is-ready');
  el.classList.remove('is-ready');
  el.classList.add('awaiting-drop');
  label.textContent=before+' / '+max+' cartas';
  return {el,finish(){
    if(ready&&el.classList.contains('awaiting-drop')){
      el.classList.add('charging');
      setTimeout(()=>el.classList.remove('charging'),710);
    }
    el.classList.toggle('is-ready',ready);
    el.classList.remove('awaiting-drop');
    label.textContent=final;
  }};
}

export async function playOpening(receipt,id,league,{hub,audio,holdFoilRenderer,showGarage}){
  const offer=cardPacks.find(p=>p.id===id);
  const drops=deliveries(receipt);
  const garage=receipt.cards.length||receipt.extras?.length;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.dataset.clubMotion==='off';
  const stage=document.createElement('dialog');
  stage.className='pack-cinema '+id+(reduced?' still':'');
  stage.setAttribute('aria-label',receipt.pack||'Pack diario');
  stage.innerHTML=`<div class="pack-show">
    <div class="pack-thanks" role="status">¡GRACIAS DE PARTE DE PRL,<strong>ERES PARTE DEL JUEGO!</strong></div>
    <div class="pack-hero">${packArt(offer)}</div>
    <section class="pack-wins" aria-live="polite" hidden>
      <small>${receipt.pack||'Pack diario'}</small><h2>¡Todo tuyo!</h2>
      <div class="pack-deal">${drops.map((d,i)=>`<div class="pack-loot" style="--deal:${i*100}ms">
        <span>${d.art}</span><strong>${d.label}</strong><b>+${d.count}</b></div>`).join('')}</div>
    </section></div>
    <button type="button" class="pack-skip">Omitir »</button>`;
  let skip=false,interrupt;
  const stop=()=>{skip=true;interrupt?.();};
  const wait=ms=>skip?Promise.resolve():new Promise(resolve=>{
    const timer=setTimeout(resolve,ms);
    interrupt=()=>{clearTimeout(timer);resolve();};
  });
  stage.querySelector('button').onclick=stop;
  stage.oncancel=e=>{e.preventDefault();stop();};
  const wins=stage.querySelector('.pack-wins'),hero=stage.querySelector('.pack-hero');
  const cards=[...wins.querySelectorAll('.pack-loot')];
  let pending=[],wave,fx;
  const sound=packSound(audio);
  document.body.append(stage);
  try{
    stage.showModal();
    if(!reduced)fx=packEffects(stage);
    sound('buy');
    await wait(reduced?1450:980);
    if(!skip&&!reduced){
      sound('tear');
      hero.querySelector('prl-foil').tearAt=performance.now();
      await wait(360);
    }
    if(!skip&&!reduced){
      hero.classList.add('burst');
      sound('burst');
      fx.explode();
      await wait(220);
    }
    if(!skip&&!reduced)wave=holdFoilRenderer();
    hero.remove();
    stage.querySelector('.pack-thanks').remove();
    wins.hidden=false;
    if(!skip&&!reduced){
      fx.form(cards);
      await wait(990);
    }
    if(!skip)sound('reveal');
    await wait(1650+100*drops.length);
    if(garage)showGarage();
    if(skip||reduced)return;
    pending=drops.map(d=>prepare(hub,d,league));
    const origin=cards.map(center);
    stage.classList.add('delivering');
    wins.hidden=true;
    // Keep a small hand of the outstanding prizes while the collection scrolls.
    const hand=document.createElement('div');
    hand.className='pack-hand';
    stage.append(hand);
    for(const [i,d] of drops.entries()){
      const chip=document.createElement('span');
      chip.innerHTML=d.art+'<b>+'+d.count+'</b>';
      hand.append(chip);
    }
    for(const [i,chip] of [...hand.children].entries()){
      const [x,y]=center(chip);
      chip.animate([{transform:'translate('+(origin[i][0]-x)+'px,'+(origin[i][1]-y)+'px) scale(1.6)'},{transform:'none'}],{duration:340,easing:'ease-in-out'});
    }
    await wait(370);
    for(const [i,{el,finish}] of pending.entries()){
      if(skip)break;
      const chip=hand.children[i];
      if(!el?.isConnected){chip.hidden=true;continue;}
      const {top,bottom}=el.getBoundingClientRect();
      if(garage&&(top<155||bottom>innerHeight-70)){
        el.scrollIntoView({block:'center',behavior:'instant'});
        await wait(90);
      }
      if(skip)break;
      const dest=center(el);
      sound('launch');
      const bolt=shoot(stage,drops[i],center(chip),dest);
      chip.style.visibility='hidden';
      await wait(350);
      bolt.remove();
      finish?.();
      if(skip)break;
      const color=el.hasAttribute('data-charge-full')?'#ffd34e':'#acff35';
      sound(i===pending.length-1?'final':'hit',i);
      fx.edge(el,color);
      wave?.impact(el,color);
      el.classList.add('pack-struck');
      el.style.setProperty('--impact',color);
      const halo='0 0 0 3px '+color+',0 0 32px '+color;
      el.animate([{transform:'scale(.94)',boxShadow:halo},{transform:'scale(1.035)',boxShadow:halo,offset:.25},{transform:'scale(1)'}],{duration:610,easing:'ease-out'});
      await wait(340);
    }
    await wait(420);
  }finally{
    sound(skip?'skip':'close');
    fx?.stop();
    wave?.release();
    for(const d of pending){
      d.finish?.();
      d.el?.classList.remove('pack-struck');
      d.el?.style.removeProperty('--impact');
    }
    stage.close();
    stage.remove();
  }
}
