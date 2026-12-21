import {pocketTracks} from '../../src/pocket-gp.js';
import cars from 'virtual:prl-gp-cars';

const el=id=>document.getElementById(id);
const tracks=pocketTracks(),url=new URL(location.href),form=el('grid');
const photos=slug=>import.meta.env.BASE_URL+'assets/prl/pocket/'+slug+'.webp';
const fmt=n=>String(n).padStart(2,'0');
const length=t=>(t.pro.pocket.length/1000).toFixed(2).replace('.',',')+' km';
const selector=el('choose');
let cursor=Math.max(0,tracks.findIndex(t=>t.pro.pocket.slug===location.hash.slice(1)));

function trace(t){
  const points=t.points;
  const xs=points.map(a=>a[0]),zs=points.map(a=>a[1]);
  const xmin=Math.min(...xs),zmin=Math.min(...zs),zmax=Math.max(...zs);
  const scale=Math.min(156/(Math.max(...xs)-xmin),104/(zmax-zmin));
  const dx=(180-scale*(Math.max(...xs)-xmin))*.5,dy=(124-scale*(zmax-zmin))*.5;
  const line=points.map(([x,z])=>[(dx+(x-xmin)*scale).toFixed(1),(dy+(zmax-z)*scale).toFixed(1)].join(',')).join(' ');
  return `<svg viewBox="0 0 180 124" fill="none" aria-hidden="true">
    <polyline points="${line} ${line.split(' ')[0]}" stroke="#08172c" stroke-width="10" stroke-linejoin="round"/>
    <polyline points="${line} ${line.split(' ')[0]}" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="${dx-xmin*scale}" cy="${dy+zmax*scale}" r="7" stroke="#132845" stroke-width="2.5" fill="#ffca32"/>
    </svg>`;
}

function show(index){
  cursor=(index+tracks.length)%tracks.length;
  const t=tracks[cursor],p=t.pro.pocket;
  el('photo').src=photos(p.slug);
  el('photo').alt=t.name+' en Pocket Racing League';
  el('name').textContent=t.name;
  el('name').classList.toggle('long',t.name.length>13);
  el('region').innerHTML=`<b>${fmt(cursor+1)} / ${tracks.length}</b> ${p.region}`;
  el('distance').textContent=length(t)+' · '+p.turns.length+' curvas · '+p.relief+' m de desnivel';
  el('note').textContent=p.note;
  el('track').value=t.id;
  el('map').innerHTML=trace(t);
  el('routes').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-current',i===cursor?'true':'false'));
  save();
  const preview=new Image();preview.src=photos(tracks[(cursor+1)%tracks.length].pro.pocket.slug);
}
function save(){
  const practice=form.elements.play.value==='practice';
  el('pit-rule').textContent=form.elements.play.value==='race'?
    'Una parada para todos. Pídela en la primera vuelta o entrarás al final de la segunda. Incluye reparación y lavado.':
    'Parada opcional con reparación y lavado.';
  for(const key of ['ia','nivel']){
    const input=form.elements[key];input.disabled=practice;
    input.closest('label').classList.toggle('inactive',practice);
  }
  url.hash=tracks[cursor].pro.pocket.slug;
  for(const key of ['play','nivel','ia','clima','coche'])url.searchParams.set(key,form.elements[key].value);
  history.replaceState(null,'',url);
}
for(const [model,name] of Object.entries(cars))el('car').add(new Option(name,model,false,model==='julia'));
for(const key of ['play','nivel','ia','clima','coche']){
  const value=url.searchParams.get(key);
  if(value&&[...form.querySelectorAll('select[name="'+key+'"] option,input[name="'+key+'"]')].some(item=>item.value===value))form.elements[key].value=value;
}
tracks.forEach((t,i)=>{
  const p=t.pro.pocket,b=document.createElement('button');
  b.type='button';
  b.innerHTML=`<img src="${photos(p.slug)}" alt="" loading="lazy"><span><small>${p.region} · ${length(t)}</small>${t.name}</span>`;
  b.addEventListener('click',()=>{show(i);selector.close();});
  el('routes').appendChild(b);
});

el('list').onclick=()=>{
  selector.showModal();
  el('routes').children[cursor].focus();
};
el('close').onclick=()=>selector.close();
selector.addEventListener('click',e=>{
  if(e.target===selector&&e.clientX<selector.getBoundingClientRect().left)selector.close();
});
el('prev').onclick=()=>show(cursor-1);
el('next').onclick=()=>show(cursor+1);
document.addEventListener('keydown',e=>{
  if(selector.open||['SELECT','INPUT'].includes(e.target.tagName))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();show(cursor+(e.key==='ArrowRight'?1:-1));
  }
});
let swipe;
const scene=document.querySelector('.scene');
scene.addEventListener('pointerdown',e=>{
  if(e.target.closest('a,button'))return;
  swipe={x:e.clientX,y:e.clientY,id:e.pointerId};
});
scene.addEventListener('pointerup',e=>{
  if(!swipe||swipe.id!==e.pointerId)return;
  const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
  if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.5)show(cursor-Math.sign(dx));
  swipe=null;
});
scene.addEventListener('pointercancel',()=>{swipe=null;});
form.addEventListener('change',save);
form.addEventListener('submit',save);
show(cursor);
