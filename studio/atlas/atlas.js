const names={sahara:'Sáhara',norway:'Noruega',reunion:'Reunión',woodland:'Bosque',grandprix:'Gran Premio',amalfi:'Amalfi',tokyo:'Tokio',bund:'Shanghái',pyrenees:'Pirineos'}
const types=['Arena','Nieve','Barro','Bosque','Velocidad','Costa','Ciudad','Ciudad','Montaña']
const ids=Object.keys(names),letters=['a','b','c']
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s))
const entry=new URLSearchParams(location.search)
let id=ids.includes(location.hash.slice(1))?location.hash.slice(1):'sahara',mode=entry.get('ver')==='concept'?'concept':'motor',current=0,picks={"sahara":"b","norway":"a","reunion":"a","woodland":"a","grandprix":"a","amalfi":"b","tokyo":"a","bund":"c","pyrenees":"b"}
const storageKey='prl-arte-pistas-22-elegidas'
try{let v=JSON.parse(localStorage.getItem(storageKey));if(v&&typeof v==='object'){picks={};for(let s of ids)if(letters.includes(v[s]))picks[s]=v[s]}}catch{}
current=Math.max(0,letters.indexOf(picks[id]))
const rally=()=>ids.indexOf(id)<3
const check='<svg viewBox="0 0 24 24"><path d="m4 12 5 5L20 6"/></svg>'
const run='<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8Z" fill="currentColor"/></svg>'
const zoom='<svg viewBox="0 0 24 24"><path d="M14 4h6v6M4 14v6h6m10-16-6 6M4 20l6-6"/></svg>'
const hud='<div class="hud" aria-hidden="true"><div class="timer">0:06.10<small>Primera vuelta</small></div><div class="pause">Ⅱ</div><div class="cam">3ª ↑</div><div class="map"><i></i></div><div class="go left">❮</div><div class="go right">❯</div><div class="speed">086 <small>KM/H<br>AUTO</small></div></div>'
const shot=(i)=>'motor/'+id+'-'+letters[i]+'.jpg'
function media(i){
  const isArt=rally()&&mode==='concept'
  const image=isArt?'arte/'+id+'.png':shot(i)
  return '<img draggable="false" src="'+image+'" class="'+(isArt?'concept':'')+'" style="--i:'+i+'" alt="'+names[id]+' · '+variants[id][i].name+'">'+hud
}
const list=(label,items)=>'<label>'+label+'</label>'+items.map(v=>'<button data-track="'+v+'" class="'+(id===v?'active':'')+'"><img src="motor/'+v+'-'+(picks[v]||'a')+'.jpg" alt="">'+names[v]+'<span class="tag"></span></button>').join('')
$('#mobilePick').innerHTML=ids.map((s,i)=>(i===0?'<optgroup label="Rally">':i===3?'</optgroup><optgroup label="Circuitos">':'')+'<option value="'+s+'">'+names[s]+'</option>').join('')+'</optgroup>'
$('#mobilePick').onchange=e=>switchVenue(e.target.value)
function choose(s,v){
  if(picks[s]===v)delete picks[s];else picks[s]=v
  try{localStorage.setItem(storageKey,JSON.stringify(picks))}catch{}
  refresh()
}
function refresh(){
  $('#counter').textContent=Object.keys(picks).length+'/9'
  $$('[data-track]').forEach(o=>{
    const x=picks[o.dataset.track],mark=o.querySelector('.tag')
    mark.classList.toggle('picked',!!x);mark.innerHTML=x?x.toUpperCase():id===o.dataset.track?'→':''
  })
  $$('article').forEach((o,i)=>{
    const active=picks[id]===letters[i]
    o.classList.toggle('chosen',active)
    const el=o.querySelector('.choice')
    el.setAttribute('aria-pressed',active)
    el.innerHTML=active?check+'Elegida':'Elegir '+letters[i].toUpperCase()
  })
  if($('#saved').open)summary()
}
function focusCard(i){
  current=i;const c=$('#cards'),a=c.children[i]
  c.scrollLeft=a.offsetLeft-c.offsetLeft-(c.clientWidth-a.clientWidth)/2
  mark()
}
function mark(){$$('#pager button').forEach((b,i)=>b.classList.toggle('on',i===current))}
$('#cards').onscroll=()=>{
  if(!matchMedia('(max-width:680px)').matches)return
  const dist=$$('article').map(x=>Math.abs(x.getBoundingClientRect().left+x.clientWidth/2-innerWidth/2))
  current=dist.indexOf(Math.min(...dist));mark()
}
function switchVenue(next){
  id=next;location.hash=id;current=Math.max(0,letters.indexOf(picks[id]));render()
}
addEventListener('hashchange',()=>{const s=location.hash.slice(1);if(names[s]&&s!==id)switchVenue(s)})
function render(){
  $('#paintLink').href='./overpaint.html#'+id
  const index=ids.indexOf(id),art=rally()&&mode==='concept'
  $('#nav').innerHTML=list('Rally',ids.slice(0,3))+list('Circuitos',ids.slice(3))
  $$('[data-track]').forEach(b=>b.onclick=()=>switchVenue(b.dataset.track))
  $('#mobilePick').value=id;$('#title').textContent=names[id]
  $('#sport').textContent=(rally()?'Rally':'Circuito')+'  /  '+types[index]+'  /  0'+(index+1)
  $('#view').hidden=!rally()
  $('#view').innerHTML='<button aria-pressed="'+art+'">Concepto</button><button aria-pressed="'+!art+'">Motor 3D</button>'
  $$('#view button').forEach((b,i)=>b.onclick=()=>{mode=i?'motor':'concept';render()})
  $('#cards').innerHTML=variants[id].map(({name,description},i)=>'<article><button class="photo" aria-label="Ampliar '+name+'">'+media(i)+'<span class="expand">'+zoom+'</span></button><div class="line"><b class="letter">'+letters[i].toUpperCase()+'</b><h3>'+name+'</h3></div><div class="desc">'+description+'</div><div class="row"><button class="choice"></button><a class="act" href="conducir.html?tipo='+id+'&v='+letters[i]+'&ver='+mode+'">'+run+'Probar</a></div></article>').join('')
  $$('.photo').forEach((b,i)=>b.onclick=()=>openZoom(i))
  $$('.choice').forEach((b,i)=>b.onclick=()=>choose(id,letters[i]))
  $('#pager').innerHTML=letters.map(x=>'<button>'+x.toUpperCase()+'</button>').join('')
  $$('#pager button').forEach((b,i)=>b.onclick=()=>focusCard(i))
  $('#source').innerHTML=(art?'Concepto de arte · Nano Banana Pro · El encuadre es aproximado.':'Captura de juego · Misma cámara y posición en las tres tomas.')+'<span class="sources">'+(art?'<a href="'+originals[index]+'">Original en Magnific ↗</a>'+(id==='sahara'?' · <a href="'+originals[3]+'">Estudio de anchura ↗</a>':''):'<a href="arte/camara.png">Captura de partida ↗</a>')+'</span>'
  refresh();requestAnimationFrame(()=>focusCard(current))
}
$('#hud').onclick=()=>$('#hud').setAttribute('aria-pressed',document.body.classList.toggle('withhud'))
function openZoom(i){
  current=(i+3)%3;const dlg=$('#zoom')
  dlg.querySelector('.preview').innerHTML=media(current)
  dlg.querySelector('strong').textContent=letters[current].toUpperCase()+' · '+variants[id][current].name
  if(!dlg.open)dlg.showModal()
}
$('#prev').onclick=()=>openZoom(current-1);$('#next').onclick=()=>openZoom(current+1)
$('#closeZoom').onclick=()=>$('#zoom').close()
$('#zoom').onclose=()=>focusCard(current)
function summary(){
  $('#picks').innerHTML=ids.map(s=>'<div class="listrow"><label>'+names[s]+'</label><span class="muted">'+(picks[s]?variants[s][letters.indexOf(picks[s])].name:'Pendiente')+'</span>'+letters.map(v=>'<button aria-label="'+names[s]+' '+v+'" class="'+(picks[s]===v?'picked':'')+'" data-s="'+s+'" data-v="'+v+'">'+v.toUpperCase()+'</button>').join('')+'</div>').join('')
  $$('#picks button').forEach(b=>b.onclick=()=>choose(b.dataset.s,b.dataset.v))
  $('#message').textContent='Puedes cambiar cada opción aquí. Descarga el JSON para conservar tus elecciones en otro dispositivo.'
  if(!$('#saved').open)$('#saved').showModal()
}
$('#summary').onclick=summary;$('#saved .close').onclick=()=>$('#saved').close()
const selected=()=>ids.filter(s=>picks[s])
$('#copy').onclick=async()=>{
  const txt=selected().map(s=>names[s]+' '+picks[s].toUpperCase()+' · '+variants[s][letters.indexOf(picks[s])].name).join(' / ')
  if(!txt){$('#message').textContent='Elige tu primera opción.';return}
  try{await navigator.clipboard.writeText(txt);$('#message').textContent='Selección copiada.'}catch{$('#message').textContent=txt;getSelection().selectAllChildren($('#message'))}
}
$('#export').onclick=()=>{
  if(!selected().length){$('#message').textContent='Elige tu primera opción.';return}
  const file=new Blob([JSON.stringify({version:1,tracks:Object.fromEntries(selected().map(s=>['world-'+s,{variant:picks[s],name:variants[s][letters.indexOf(picks[s])].name}]))},null,2)],{type:'application/json'})
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='PRL-pistas.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
addEventListener('keydown',e=>{
  if($('#saved').open||e.target.tagName==='SELECT')return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    const i=e.key==='ArrowLeft'?-1:1
    if($('#zoom').open)openZoom(current+i);else switchVenue(ids[(ids.indexOf(id)+9+i)%9])
    e.preventDefault()
  }
})
render()

