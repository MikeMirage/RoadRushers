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
  const totals=new Map();
  for(const item of receipt.cards){
    const key=item.id||'reserve-'+item.reserve;
    const row=totals.get(key);
    if(!row)totals.set(key,{...item});
    else{row.count+=item.count;row.discovered||=item.discovered;}
  }
  const drops=[...totals.values()].map(({id,count,reserve,discovered})=>reserve?
    {target:'[data-journey-nav="garage"]',label:'Cartas en reserva',count,art:emblem('gift',50)}:({
    target:'[data-league-car="'+id+'"]',car:id,count,discovered,label:modelName(id),
    art:'<img alt="" src="'+workshopThumb(id,'meta')+'">'
  }));
  for(const key of receipt.extras||[]){
    drops.push({target:'[data-pack-part="'+key+'"]',label:packExtras[key],count:1,art:customArt(key,1,true)});
  }
  const credits=receipt.bonusCR??receipt.credits,gems=receipt.bonusGems??receipt.gems;
  if(credits>0)drops.push({target:'[data-economy-wallet]',label:'CR',count:credits,art:emblem('coin',50)});
  if(gems>0)drops.push({target:'.pilot-gems',label:'G',count:gems,art:'<i class="lilac-gem"></i>'});
  return drops;
}

function center(el){
  const r=el.getBoundingClientRect();
  return [r.left+r.width/2,r.top+r.height/2];
}
function shoot(stage,drop,from,to,duration){
  const dx=to[0]-from[0],dy=to[1]-from[1];
  const bolt=document.createElement('div');
  bolt.className='pack-bolt';
  bolt.innerHTML=drop.art;
  stage.append(bolt);
  bolt.style.setProperty('--angle',Math.atan2(dy,dx)+'rad');
  const translate=([x,y])=>'translate('+x+'px,'+y+'px) translate(-50%,-50%) ';
  bolt.animate([{transform:translate(from)+'scale(1.1)'},
    {transform:translate([from[0]+dx*.1,from[1]+dy*.1-20])+'scale(1.3)',offset:.32},
    {transform:translate(to)+'scale(.42)'}],{duration,easing:'ease-in',fill:'forwards'});
  return bolt;
}

function prepare(hub,drop,league){
  const el=hub.querySelector(drop.target);
  // Reveal the destination for this delivery only. Preserve saved folds.
  const shelf=el?.closest('.pit-grid[hidden]');
  if(shelf){
    shelf.hidden=false;
    shelf.closest('.pit-group')?.querySelector('[data-pit-fold]')?.setAttribute('aria-expanded','true');
  }
  const meter=el?.querySelector('.car-meter'),label=el?.querySelector('[data-card-count]');
  if(!meter||!label||!drop.car)return {el};
  const before=Math.max(0,league.state.cards[drop.car]-drop.count);
  const max=meter.querySelector('progress').max,final=label.textContent;
  meter.style.setProperty('--from',Math.min(1,before/max));
  const ready=el.classList.contains('is-ready');
  el.classList.remove('is-ready');
  el.classList.add('awaiting-drop');
  label.textContent=before+'/'+max;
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

// Pack spectacle belongs to the pack, never to the odds or the receipt.
export function packTier(id){
  return ({small:1,medium:2,big:3,super:4,vip:5,asphalt:2,rally:3,exotic:4,cosmetics:3,tuning:2})[id]??1;
}

function spotlight(drops,offer,title){
  return `<div class="pack-parade" aria-hidden="true">
    <div class="pack-edition">${title}</div>
    <div class="pack-stack">${drops.map((d,i)=>`
      <div class="prize-shell" style="z-index:${drops.length-i}">
        <div class="prize-turn">
          <div class="prize-back"><i></i><span>${offer.name}</span></div>
          <div class="prize-face">
            <div class="prize-brand">${d.discovered?'<em>¡Descubierto!</em>':'<i></i>'}<span>${String(i+1).padStart(2,'0')} / ${String(drops.length).padStart(2,'0')}</span></div>
            <div class="prize-subject">${d.art}</div>
            <strong>${d.label}</strong><b>+${d.count}${d.car?'<small> CARTAS</small>':''}</b>
          </div>
        </div>
      </div>`).join('')}</div>
  </div>`;
}

// Clear the top card as the next one turns. Only the recap shows the full set.
async function revealHand(stage,tier,fx,sound,wait,skipped){
  const show=stage.querySelector('.pack-parade'),stack=show.querySelector('.pack-stack');
  const cards=[...stack.children];
  const wind=275+tier*48;
  const fan=(index)=>'translate3d('+Math.min(index,3)*3+'%,'+(-Math.min(index,3)*2.4)+'%,'+(-index*7)+'px) rotateZ('+Math.min(index,3)*4+'deg)';
  show.classList.add('playing');
  fx.form(stack,wind+100,tier);
  for(const [i,el] of cards.entries()){
    el.style.transform=fan(i);
    el.animate([{opacity:0,transform:'scale(.54) rotateZ(-19deg)'},{opacity:1,transform:fan(i)}],
      {duration:wind*.42,delay:wind*.54,easing:'ease-out',fill:'backwards'});
  }
  await wait(wind);
  for(const [i,el] of cards.entries()){
    if(skipped())return;
    const finale=tier===5&&i===cards.length-1;
    if(finale){
      show.classList.add('finale');
      sound('charge');
      await wait(245);
      if(skipped())return;
    }
    const flip=finale?485:265+tier*13;
    const side=i%2?1:-1;
    const turn=el.querySelector('.prize-turn');
    turn.animate([{transform:'rotateY(180deg)'},{transform:'rotateY(90deg) rotateZ('+side*7+'deg) scale(.86)',offset:.41},
      {transform:'rotateY(-12deg) scale(1.08)',offset:.76},{transform:'rotateY(0)'}],
      {duration:flip,easing:'ease-in-out',fill:'forwards'});
    sound('deal',i);
    await wait(flip*.44);
    if(skipped())return;
    el.classList.add('face-up');
    fx.strike(stack,tier,finale);
    sound(finale?'crown':'card',i);
    await wait(flip*.56+(finale?785:cards.length===1?850:425));
    if(skipped())return;
    if(i===cards.length-1)break;
    el.animate([{transform:'none',opacity:1},
      {transform:'translateX('+side*39+'%) rotateZ('+side*9+'deg) scale(.95)',opacity:1,offset:.55},
      {transform:'translateX('+side*95+'%) rotateZ('+side*16+'deg) scale(.85)',opacity:0}],
      {duration:165,easing:'ease-in',fill:'forwards'}).onfinish=()=>{el.hidden=true;};
    for(let j=i+1;j<cards.length;j++)cards[j].style.transform=fan(j-i-1);
    await wait(95);
  }
  show.remove();
}

export async function playOpening(receipt,id,league,{hub,audio,holdFoilRenderer,showGarage}){
  const offer=cardPacks.find(p=>p.id===id);
  const drops=deliveries(receipt);
  const tier=packTier(id);
  const garage=receipt.cards.length||receipt.extras?.length;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.dataset.clubMotion==='off';
  const stage=document.createElement('dialog');
  stage.dataset.tier=tier;
  stage.className='pack-cinema '+id+(reduced?' still':'');
  stage.setAttribute('aria-label',receipt.pack||'Pack diario');
  stage.innerHTML=`<div class="pack-show">
    <div class="pack-thanks" role="status">¡GRACIAS DE PARTE DE PRL,<strong>ERES PARTE DEL JUEGO!</strong></div>
    <div class="pack-hero">${packArt(offer)}</div>
    ${reduced?'':spotlight(drops,offer,receipt.pack||'Pack diario')}
    <section class="pack-wins ${drops.length>6?'many-drops':''}" aria-live="polite" hidden>
      <small>${receipt.pack||'Pack diario'}</small><h2>¡Todo tuyo!</h2>
      <div class="pack-deal">${drops.map(d=>`<div class="pack-loot">
        <span>${d.art}</span><strong>${d.discovered?'<em>Nuevo</em> ':''}${d.label}</strong><b>+${d.count}</b></div>`).join('')}</div>
    </section></div>
    <button type="button" class="pack-skip">Omitir »</button>`;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let skip=false,interrupt;
  const impacts=[];
  const onMotion=()=>{if(motion.matches)stop();};
  const stop=()=>{skip=true;interrupt?.();};
  const wait=ms=>skip?Promise.resolve():new Promise(resolve=>{
    const timer=setTimeout(()=>{interrupt=null;resolve();},ms);
    interrupt=()=>{clearTimeout(timer);resolve();};
  });
  stage.querySelector('button').onclick=stop;
  stage.oncancel=e=>{e.preventDefault();stop();};
  const wins=stage.querySelector('.pack-wins'),hero=stage.querySelector('.pack-hero');
  const cards=[...wins.querySelectorAll('.pack-loot')];
  let pending=[],wave,fx;
  const sound=packSound(audio,tier);
  document.body.append(stage);
  try{
    stage.showModal();
    motion.addEventListener('change',onMotion);
    stage.onclose=stop;
    if(!reduced)fx=packEffects(stage);
    sound('buy');
    // Keep the 360 ms tear in sync with the foil shader.
    if(!reduced){
      const hold=480+70*tier;
      hero.style.setProperty('--windup',(hold+360)+'ms');
      await wait(hold);
    }
    if(!skip&&!reduced){
      sound('tear');
      hero.querySelector('prl-foil').tearAt=performance.now();
      await wait(360);
    }
    if(!skip&&!reduced){
      hero.classList.add('burst');
      sound('burst');
      fx.explode(tier);
      await wait(220);
    }
    if(!skip&&!reduced)wave=holdFoilRenderer();
    hero.remove();
    stage.querySelector('.pack-thanks').remove();
    if(!skip&&!reduced)await revealHand(stage,tier,fx,sound,wait,()=>skip);
    if(!reduced)cards.forEach((card,i)=>card.style.setProperty('--deal-delay',Math.min(i,7)*37+'ms'));
    wins.hidden=false;
    if(!skip)sound('reveal');
    await wait(reduced?2100:900+50*drops.length);
    if(garage)showGarage();
    if(skip||reduced)return;
    pending=drops.map(d=>prepare(hub,d,league));
    const origin=cards.map(center);
    stage.classList.add('delivering');
    wins.hidden=true;
    // Sweep the visible garage in reading order. Keep the receipt index for
    // each flight, and never scroll while a bolt is still in the air.
    const targets=pending.map(({el,finish},i)=>({el,finish,i,box:el?.getBoundingClientRect()}))
      .filter(d=>d.box).sort((a,b)=>a.box.top-b.box.top||a.box.left-b.box.left);
    const flight=targets.length>3?145:targets.length>1?175:260;
    for(const [j,{el,finish,i}] of targets.entries()){
      if(skip)break;
      if(!el.isConnected)continue;
      const {top,bottom}=el.getBoundingClientRect();
      if(garage&&!el.closest('.pilot-balances')&&(top<72||bottom>innerHeight-70)){
        el.scrollIntoView({block:'center',behavior:'instant'});
        await wait(40);
      }
      if(skip)break;
      const dest=center(el);
      sound('launch',j);
      const bolt=shoot(stage,drops[i],origin[i],dest,flight);
      await wait(flight);
      bolt.remove();
      finish?.();
      if(skip)break;
      const color=el.hasAttribute('data-charge-full')?'#ffd34e':'#acff35';
      sound(j===targets.length-1?'final':'hit',j);
      fx.edge(el,color);
      wave?.impact(el,color);
      el.classList.add('pack-struck');
      el.style.setProperty('--impact',color);
      // The foil impact shader supplies light. Keep the physical kick composited.
      impacts.push(el.animate([{transform:'scale(.96)'},{transform:'scale(1.025)',offset:.28},{transform:'scale(1)'}],{duration:380,easing:'ease-out'}));
    }
    await wait(540);
  }finally{
    motion.removeEventListener('change',onMotion);
    stage.onclose=null;
    for(const animation of impacts)animation.cancel();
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
