'use strict';
const {config,models}=window.CAMARAS;
const $=id=>document.getElementById(id);
const q=new URLSearchParams(location.search),name=q.get('coche');
let car=Math.max(0,models.findIndex(m=>m.id===(name==='s15'?'fairwind':name))),view=Math.max(0,config.findIndex(c=>c[0]===q.get('tiro'))),light='azul';
const number=n=>('0'+n).slice(-2);
const file=(id,pose,hd=false)=>'render/'+(hd?'hd/':'')+id+'/'+pose+'.webp';
// Cargar con un máximo de tres solicitudes sin dejar que una foto vieja sustituya a la nueva.
const photos=new Map(),line=[];
let fetching=0;
function pump(){
 while(fetching<3&&line.length){
  const [url,ok,fail]=line.shift();
  fetching++;
  (async()=>{
    let last;
    for(let i=0;i<3;i++){
      try{
        const r=await fetch(url);if(!r.ok)throw Error(r.status);
        const object=URL.createObjectURL(await r.blob());ok(object);return;
      }catch(e){last=e;if(i<2)await new Promise(r=>setTimeout(r,120*(i+1)))}
    }
    photos.delete(url);fail(last);
  })().finally(()=>{fetching--;pump()});
 }
}
function source(el,url){
 if(el.dataset.src===url)return;
 el.dataset.src=url;
 if(location.protocol==='file:'){el.src=url;return}
 el.dataset.wait='yes';
 if(!photos.has(url))photos.set(url,new Promise((ok,fail)=>{line.push([url,ok,fail]);pump()}));
 const mount=uri=>{if(el.dataset.src!==url)return;el.src=uri;delete el.dataset.wait};
 photos.get(url).then(mount,()=>mount(url));
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const tone=key=>{
  light=key;document.body.dataset.light=key;
  for (const el of document.querySelectorAll('[data-light][aria-pressed]'))el.setAttribute('aria-pressed',el.dataset.light===light);
};
const pad=(n,size)=>((n%size)+size)%size;
function ground(){
 const el=$('hero').getBoundingClientRect();
 const height=Math.min(el.height,el.width*198/328);
 const separation=models[car].base[view]*height;
 $('reflection').style.top=separation+'px';
 document.querySelector('.ground').style.top=(el.y-$('set').getBoundingClientRect().y+(el.height+separation)*.5-25)+'px';
}
window.addEventListener('resize',ground);
function choose(index){
 view=pad(index,config.length);
 const m=models[car],[pose,label,desc,where]=config[view];
 const small=file(m.id,pose),full=file(m.id,pose,m.hd);
 for(const el of document.querySelectorAll('.angle')){
   el.setAttribute('aria-pressed',Number(el.dataset.idx)===view);
 }
 for(const el of document.querySelectorAll('[data-usage]'))source(el,small);
 $('position').textContent=label;
 $('caption').textContent=desc;
 $('counter').textContent=number(view+1)+' / 08';
 $('foot').textContent='Uso propuesto · '+where;
 ground();$('hero').alt=m.name+' · '+label;
 source($('hero'),full);source($('reflection'),full);
 if(!reduced.matches){
   document.querySelector('.shot').animate([{opacity:.5,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:205,easing:'ease-out'});
 }
 if(location.protocol!=='file:')history.replaceState(null,'','?coche='+encodeURIComponent(m.id)+'&tiro='+pose);
}
function switchCar(index){
 car=pad(index,models.length);const item=models[car];$('models').value=item.id;
 const vehicle=item.id==='gold992'?'neun':item.id;
 const logo=window.prlMarca(vehicle,42);
 $('model').textContent=item.name.split(' · ')[0];$('short').textContent=$('model').textContent;
 $('word').innerHTML=logo?.firma||'';
 $('angles').replaceChildren(...config.map(([code,label],i)=>{
    const b=document.createElement('button');b.className='angle';b.dataset.idx=i;b.setAttribute('aria-label',label);
    const img=new Image();img.alt='';source(img,file(item.id,code));
    const t=document.createElement('span');t.textContent=label;
    b.append(img,t);b.addEventListener('click',()=>choose(i));return b;
 }));
 choose(view);
}
for(const c of models)$('models').add(new Option(c.id==='gold992'?'992 · Vektor Sprint':c.name,c.id));
$('models').onchange=()=>switchCar($('models').selectedIndex);
$('prevCar').onclick=()=>switchCar(car-1);$('nextCar').onclick=()=>switchCar(car+1);
$('prev').onclick=()=>choose(view-1);$('next').onclick=()=>choose(view+1);
$('lights').onclick=e=>{const b=e.target.closest('button');if(b)tone(b.dataset.light)};
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='SELECT'||e.ctrlKey||e.altKey||e.metaKey)return;
 if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();choose(view+(e.key==='ArrowRight'?1:-1));}
});
let from=null;
$('set').addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;from={x:e.clientX,y:e.clientY};});
$('set').addEventListener('pointercancel',()=>from=null);
$('set').addEventListener('pointerup',e=>{
 if(!from)return;
 const dx=e.clientX-from.x,dy=e.clientY-from.y;
 if(Math.abs(dx)>32&&Math.abs(dx)>Math.abs(dy)*1.22)choose(view+(dx<0?1:-1));
 from=null;
});
tone('azul');switchCar(car);
