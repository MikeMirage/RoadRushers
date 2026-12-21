import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800-italic.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import '../../src/club-hub.css';
import '../../src/meta-leagues.css';
import '../../src/car-shots.css';
import './preview.css';
import '../../src/crest-3d.js';
import {VEHICLES} from '../../src/game-catalog.js';
import {League,eventById} from '../../src/league.js';
import {renderLeague} from '../../src/league-ui.js';
import {eventArt,eventAngle} from '../../src/car-shots.js';
import {competitionCrest} from '../../src/league-art.js';

// Art direction only. The menu is rendered with in-memory progress. Changing
// the photo here has no effect on entry conditions, loaners or the real save.
const league=new League({getItem:()=>null,setItem:()=>{}});
const template=document.createElement('template');
template.innerHTML=['events','chrono'].map(page=>renderLeague({league,page})).join('');
const sample=[
  ['club','fairwind'],['club-open','borough'],['sport','kaze240'],['sport-open','delta'],
  ['pro','neun'],['masters-open','woking'],['crono-oasis','coda'],['crono-fiordo','stratos']
];
const names={portada:'Portada',ataque:'Ataque',horquilla:'Horquilla',salida:'Salida',fuga:'Fuga',pole:'Pole',recta:'Recta',vertice:'Vértice'};
const select=document.querySelector('select'),grid=document.querySelector('.pit-events');
const dialog=document.querySelector('dialog'),hero=document.querySelector('#hero');
const cars=[...VEHICLES].sort((a,b)=>a.name.localeCompare(b.name,'es'));
select.add(new Option('Selección PRL',''));
for(const car of cars)select.add(new Option(car.name,car.id));
document.querySelector('footer span:last-child').textContent='Vista previa · '+cars.length+' coches';
const url=new URL(location.href);
select.value=url.searchParams.get('coche')||'';
if(select.selectedIndex<0)select.selectedIndex=0;
function refresh(){
  const rows=sample.map(([key,example])=>{
    const e=eventById(key),id=select.value||example,model=cars.find(c=>c.id===id).name;
    const button=template.content.querySelector('[data-league-event="'+key+'"]').cloneNode(true);
    button.querySelector('.event-art').outerHTML=eventArt(e,id,{stock:true});
    button.setAttribute('aria-label',e.name+' · '+model+' · '+names[eventAngle(e)]);
    button.setAttribute('aria-haspopup','dialog');
    button.addEventListener('click',()=>{
      document.querySelector('.compose').dataset.livery=key;
      hero.innerHTML='<div class="event-cover">'+eventArt(e,id,{stock:true})+competitionCrest(e)+'</div>';
      document.querySelector('#title').textContent=model;
      document.querySelector('#angle').textContent=names[eventAngle(e)];
      dialog.showModal();
    });
    return button;
  });
  grid.replaceChildren(...rows);
  if(select.value)url.searchParams.set('coche',select.value);
  else url.searchParams.delete('coche');
  history.replaceState(null,'',url);
}
function move(step){
  const n=select.options.length;
  select.selectedIndex=(select.selectedIndex+step+n)%n;
  refresh();
}
select.addEventListener('change',refresh);
for(const b of document.querySelectorAll('[data-move]'))b.onclick=()=>move(+b.dataset.move);
dialog.onclick=()=>dialog.close();
document.addEventListener('keydown',event=>{
  if(dialog.open||event.target===select||event.altKey||event.metaKey||event.ctrlKey)return;
  if(event.key==='ArrowLeft'||event.key==='ArrowRight')move(event.key==='ArrowRight'?1:-1);
});
refresh();
