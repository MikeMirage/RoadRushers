import {RANKS,rankIcon} from './driver-rank.js';
import {flagUrl} from './flag-countries.js';
import {currentTeam} from './team-liveries.js';
import './driver-showcase.css';

import {opponentTeam} from './duel-flags.js';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
class Showcase extends HTMLElement {
  async connectedCallback(){
    const token=this.token={};
    try{
      const {renderShowcase}=await import('./podium-3d.js');
      const art=this.querySelector('img.prl-rank-icon');
      const team=this.hasAttribute('data-opponent')?opponentTeam(this.dataset.opponent):currentTeam();
      let country;
      if(!art&&team.country){
        country=new Image(1024,768);
        country.src=flagUrl(team.country);
        await country.decode();
      }
      if(art)await art.decode();
      else await document.fonts.load('italic 800 32px "Barlow Condensed"');
      if(!this.isConnected||this.token!==token)return;
      this.dispose=renderShowcase(this,art,team,reduced,country);
    }catch{ /* Keep the approved artwork if WebGL or font loading fails. */ }
  }
  disconnectedCallback(){
    this.token=null;
    this.dispose?.();
    this.dispose=null;
  }
}
customElements.define('prl-showcase',Showcase);

function present(source,automatic){
  const rank=RANKS[Number(source.dataset.rank)-1];
  if(!rank||!source.isConnected)return;
  const host=source.closest('dialog')||document.querySelector('#playground-hub');
  if(!host||host.querySelector('.rank-reveal'))return;
  const card=document.createElement('button');
  card.type='button';
  card.className='rank-reveal';
  card.style.setProperty('--metal',rank.tint);
  card.innerHTML=`<small>${automatic?'¡Ascenso de piloto!':'Rango de piloto'}</small>
    <prl-showcase ${source.hasAttribute('data-shine')?'':'data-still'}>${rankIcon(rank)}</prl-showcase>
    <strong>${rank.title}</strong><span>Nivel ${rank.level} de ${RANKS.length}</span>
    <em>${automatic?'Toca para continuar':'Cerrar'}</em>`;
  const previous=document.activeElement;
  const close=()=>{
    if(!card.isConnected)return;
    card.remove();
    if(previous?.isConnected)previous.focus({preventScroll:true});
  };
  card.onclick=close;
  card.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}
  };
  card.addEventListener('focusout',()=>queueMicrotask(()=>card.remove()));
  host.append(card);
  card.focus({preventScroll:true});
  if(automatic)setTimeout(close,3000);
}
customElements.define('prl-rank-up',class extends HTMLElement {
  connectedCallback(){
    if(!this.hasAttribute('data-shine')||reduced.matches)return;
    this.timer=setTimeout(()=>{
      if(!reduced.matches&&this.closest('dialog[open]'))present(this,true);
    },2450);
  }
  disconnectedCallback(){clearTimeout(this.timer);}
});
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-view-rank]');
  if(button)present(button.closest('.prl-rank-card'),false);
});

customElements.define('prl-victory-cup',class extends HTMLElement {
  async connectedCallback(){
    const token=this.token={};
    try{
      const art=new Image();
      art.src=(import.meta.env?.BASE_URL??'/')+'assets/prl/crests/'+this.dataset.design+'.webp';
      const [{mountCup}]=await Promise.all([import('./victory-cup.js'),art.decode()]);
      if(this.isConnected&&token===this.token)this.dispose=mountCup(this,art,Number(this.dataset.tier),reduced);
    }catch{ /* Keep the original canvas cup on low-memory devices. */ }
  }
  disconnectedCallback(){this.token=null;this.dispose?.();this.dispose=null;}
});
