// Genera el muestrario sin fuentes, imágenes o datos remotos.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';

const file=path=>new URL(path,import.meta.url);
const save=(name,data)=>writeFile(file(name),data+'\n');
const {modelos}=JSON.parse(await readFile(file('../03-Campaña/catalogo.json'),'utf8'));
const window={};
runInNewContext(await readFile(file('marcas.js'),'utf8'),{window});
const {prlMarca}=window;
const rows=Object.entries(modelos).map(([id,{name,model}])=>{
  const fabricante=prlMarca(id);
  assert.ok(fabricante,'Falta asignar '+id);
  return {id,name,model,fabricante:fabricante.id};
});
const primero=prlMarca('fairwind').id;
const ids=[...new Set([primero,...rows.map(x=>x.fabricante).sort()])];
const marcas=ids.map(id=>{
  const members=rows.filter(c=>c.fabricante===id);
  const modelos=members.map(x=>x.id);
  const {name,svg,firma}=prlMarca(modelos[0],128);
  return {id,name,modelos,svg,firma};
});
const fabricantes=marcas.map(({svg,firma,...m})=>m);
const encodeCsv=s=>'"'+String(s).replaceAll('"','""')+'"';
const csv=[['id_guardado','nombre_modelo','modelo_3d','id_fabricante','fabricante'],...rows.map(x=>[x.id,x.name,x.model,x.fabricante,prlMarca(x.id).name])].map(r=>r.map(encodeCsv).join(';')).join('\r\n');
await mkdir(file('simbolos'),{recursive:true});
await mkdir(file('firmas'),{recursive:true});
for(const {id,svg,firma} of marcas){
  await save('simbolos/'+id+'.svg',svg);
  await save('firmas/'+id+'.svg',firma);
}
await save('fabricantes.json',JSON.stringify({provisional:true,alias:{s15:'fairwind'},fabricantes,coches:rows},null,2));
await save('asignaciones.csv','\uFEFF'+csv+'\r');

const fuente=await readFile(file('marcas.js'),'utf8');
const ficha=JSON.stringify(fabricantes.map(({id,name,modelos:lista})=>({id,name,coche:lista[0],nombres:lista.map(k=>modelos[k].name)}))).replaceAll('<','\\u003c');
const pagina=`<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#101416">
<title>Fabricantes · Pocket Racing League</title>
<style>
*{box-sizing:border-box}
html{background:#111417;color:white}
body{margin:0;font:16px/1.2 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased}
:root{--tinta:#101416;--papel:#f1f3ef;--acento:#ff532f;--color:#101416;--linea:#1518151f;--caja:#d6dbd5}
body.oscuro{--papel:#12161b;--color:#f3f5ee;--linea:#eef8ff2b;--caja:#535c62}
main{max-width:1540px;margin:0 auto}
h1,p,ul{padding:0;margin:0}
button{cursor:pointer;touch-action:manipulation;background:none;color:inherit;font:inherit;border:0;padding:0;display:flex;align-items:center;justify-content:center;gap:8px}
button:focus-visible{outline:3px solid var(--acento);outline-offset:-3px;z-index:10}
svg{display:block;flex:none}
header{height:68px;display:flex;align-items:center;padding:0 30px;gap:19px;position:relative}
header>svg{width:79px;height:auto;color:var(--acento)}
h1{font-size:25px;letter-spacing:-.05em;font-weight:690}
.totales{font-size:14px;color:#afb7bd;margin-left:auto}
#fondo{height:35px;width:35px;margin-left:3px;border:1px solid #5a5e65;border-radius:50%}
#fondo:hover{border-color:currentColor}
.pista{display:grid;grid-template-columns:minmax(318px,34%) minmax(0,1fr)}
#fabricante{display:flex;flex-direction:column;position:relative;background:var(--acento);color:var(--tinta);isolation:isolate;overflow:hidden}
.cartel{position:absolute;inset:0;overflow:hidden;z-index:-2;pointer-events:none}
.cartel:before{content:'';position:absolute;width:130%;height:90%;background:linear-gradient(132deg,transparent 37%,#fff3 37% 41%,transparent 41% 43%,#fff3 43% 44%,transparent 44% 64%,#1113 64% 84%,transparent 84%);transform:translate(-8%,0)}
.cartel:after{content:'';position:absolute;inset:0;background-image:radial-gradient(#16171b36 .8px,transparent 1px);background-size:4px 4px;mask-image:linear-gradient(125deg,#000,transparent 50%,#000)}
.poster{position:relative;display:grid;place-items:center;min-height:296px;flex:1}
.poster .prl-marca{position:absolute;width:100%;height:96%;left:0;top:-.6%;transform:rotate(-10deg) scale(.93)}
.esquinas{position:absolute;color:var(--tinta);top:21px;left:22px;right:22px;display:flex;align-items:center;justify-content:space-between}
.indice{font-size:15px;letter-spacing:-.08em;font-weight:830;font-style:italic;font-variant-numeric:tabular-nums;background:var(--acento);padding:3px 9px 4px;clip-path:polygon(9% 0,100% 0,91% 100%,0% 100%)}
.registro{display:block;width:44px;height:12px;transform:skewX(-20deg);background:repeating-linear-gradient(90deg,currentColor 0 7px,var(--acento) 7px 10px);box-shadow:0 0 0 3px var(--acento)}
.ficha{background:var(--tinta);color:white;min-height:280px;padding:22px 29px 26px;display:flex;flex-direction:column;position:relative}
.ficha:before{content:'';background:var(--tinta);position:absolute;left:0;right:-1px;bottom:99.65%;height:48px;clip-path:polygon(0 95%,100% 0,100% 100%,0 100%)}
#firma .prl-firma{width:min(100%,325px);height:auto}
.unidades{margin-top:22px;display:flex;gap:14px;align-items:center}
.unidades p{font-size:14px;font-weight:650;color:var(--acento)}
.unidades:after{content:'';height:1px;flex:1;background:#414747}
ul{font-size:15px;letter-spacing:-.018em;display:grid;grid-template-columns:1fr 1fr;gap:8px 18px;list-style:none;margin-top:13px}
li{overflow-wrap:anywhere}
#muestrario{background:var(--papel);color:var(--color);padding:0 27px 24px}
.acciones{display:flex;align-items:center;gap:22px;height:61px;color:inherit}
.acciones button{height:100%;font-size:15px;letter-spacing:-.016em;font-weight:630;position:relative;opacity:.63}
.acciones button[aria-pressed=true]{opacity:1}
.acciones button[aria-pressed=true]:after{content:'';position:absolute;bottom:0;height:3px;left:0;right:0;background:currentColor}
.acciones p{font-size:13px;opacity:.78;margin-left:auto}
#lista{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--linea);border-left:1px solid var(--linea)}
.opcion{height:clamp(92px,8.3vw,124px);position:relative;gap:0;border-right:1px solid var(--linea);border-bottom:1px solid var(--linea);overflow:hidden}
.opcion .grande{display:grid;place-items:center;width:100%;height:100%}
.opcion .grande .prl-firma{width:79%;height:auto}
.opcion[aria-pressed=true]{color:var(--tinta);background:var(--acento)}
.opcion[aria-pressed=true]:after{content:'';position:absolute;bottom:0;right:0;width:16px;height:16px;background:var(--tinta);clip-path:polygon(100% 0,100% 100%,0 100%)}
.opcion:focus-visible{outline-color:currentColor}
.opcion:not([aria-pressed=true]):hover{background:var(--linea)}
.chica{display:none;gap:8px;align-items:center}
.sizes{display:flex;gap:6px}
.sizes span{display:grid;place-items:center;width:32px;height:32px}
.sizes span:first-child{color:white;background:#080b10}
.sizes span:last-child{color:#080b10;background:#fff}
.mini .opcion .chica{display:flex}
.mini .opcion .grande{display:none}
@media(min-width:651px){.totales span+span{padding-left:12px;margin-left:7px;border-left:1px solid #51606c}}
@media(min-width:1440px){
header{height:78px}
.ficha{min-height:320px;padding-left:45px}
}
@media(max-width:1080px){
#muestrario{padding:0 18px 18px}.acciones{height:55px;gap:18px}
.ficha{padding:18px 23px}.acciones p{font-size:12px}
.opcion .grande .prl-firma{width:82%}
.chica{flex-direction:column;gap:4px}.opcion{height:88px}
}
@media(max-width:925px){
header{height:58px;padding:0 20px}
.pista{grid-template-columns:1fr}
#fabricante{flex-direction:row-reverse;position:sticky;top:0;z-index:3}
.poster{min-height:193px;max-width:40%}
.poster .prl-marca{transform:rotate(-10deg) scale(1.24);top:2%}
.ficha{width:60%;min-height:193px;padding:22px 25px;background:var(--tinta)}
.ficha:before{bottom:0;top:0;left:99.7%;right:auto;width:70px;height:auto;clip-path:polygon(0 0,100% 0,0 100%)}
#firma .prl-firma{width:min(66%,265px)}
.unidades{margin-top:12px}.unidades p{font-size:13px}
ul{grid-template-columns:repeat(3,1fr);font-size:14px;margin-top:9px;gap:5px 8px}
.esquinas{top:13px;right:14px;left:auto;gap:16px}.registro{display:none}
.acciones{height:51px}
.opcion{height:88px;scroll-margin-top:270px}
@media(min-width:740px){.chica{flex-direction:row;gap:8px}}
}
@media(max-width:650px){
header{height:53px;gap:10px;padding:0 15px}
header>svg{width:56px}h1{font-size:19px}
.totales{font-size:11px;line-height:1.1;text-align:right}.totales span{display:block}
#fondo{width:30px;height:30px}
#lista{grid-template-columns:repeat(2,minmax(0,1fr))}
#muestrario{padding:0 12px 12px}
.ficha{padding:10px 8px 16px 16px;min-height:153px;width:62%}
.ficha:before{width:39px}
#firma .prl-firma{width:min(88%,205px)}
.poster{min-height:153px}.poster .prl-marca{transform:rotate(-10deg) scale(1.42);top:6%;left:8%}
.indice{font-size:13px}
.esquinas{top:9px;right:10px}
.unidades{margin-top:9px;gap:9px}.unidades p{font-size:12px}
ul{grid-template-columns:1fr 1fr;margin-top:6px;font-size:12px;gap:3px 8px}
.acciones{gap:18px;height:45px}
.acciones button{font-size:13px}
.acciones p{font-size:11px}
#lista:not(.mini) .opcion{height:clamp(62px,16vw,85px)}
.opcion{scroll-margin-top:208px}
}
@media(max-width:415px){
.acciones p{display:none}.acciones{justify-content:space-between}
#lista.mini .opcion{height:81px}
}
@media(max-width:353px){
header{gap:8px;padding:0 10px}
header>svg{width:49px}h1{font-size:17px}.totales{font-size:10px}
.ficha{width:65%;padding-left:11px}
ul{font-size:11px}
.opcion .grande .prl-firma{width:86%}
}
@media(max-height:460px){#fabricante{position:relative}}
@media(prefers-reduced-motion:no-preference){
@keyframes salida{from{transform:translateX(7%);opacity:.45}}
#firma svg,.poster>svg{animation:salida .18s ease-out}
}
</style>
</head>
<body>
<main>
<header>
<svg viewBox="0 0 104 31" role="img" aria-label="PRL" fill="currentColor" fill-rule="evenodd"><path d="M8 1H40L44 6L41 17L34 22H15L12 30H0ZM20 8L18 15H30L33 8ZM48 1H77L82 6L79 16L72 20L78 30H64L58 18L56 18L53 30H40ZM58 8L57 13H68L70 8ZM86 1H99L93 22H104L102 30H78Z"/></svg>
<h1>Fabricantes</h1>
<p class="totales"><span>${fabricantes.length} marcas</span> <span>${rows.length} coches</span></p>
<button id="fondo" type="button" aria-label="Fondo oscuro" title="Fondo oscuro" aria-pressed="false">
<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path fill="currentColor" d="M10 2A8 8 0 0 1 10 18Z"/></svg>
</button>
</header>
<div class="pista">
<section id="fabricante" aria-label="Fabricante seleccionado" aria-live="polite">
  <div class="cartel"></div>
  <div class="poster" aria-hidden="true"></div>
  <div class="ficha">
    <div id="firma"></div>
    <div class="unidades"><p id="cuantos"></p></div>
    <ul id="coches"></ul>
  </div>
</section>
<section id="muestrario" aria-label="Catálogo de fabricantes">
  <div class="acciones">
    <button id="grandes" type="button" aria-pressed="true" aria-controls="lista">Firmas completas</button>
    <button id="pequenas" type="button" aria-pressed="false" aria-controls="lista">En juego · 20 y 24 px</button>
    <p id="referencia">Selecciona un fabricante</p>
  </div>
  <div id="lista"></div>
</section>
</div>
</main>
<script>
${fuente}
</script>
<script>
const datos=${ficha};
const tonos={kaze:'#ff592f',boreal:'#68e9e6',crowne:'#e9c483',fiera:'#b3e8a0',hachiro:'#f63d5d',ingol:'#81a7ff',kurz:'#ffda29',levanto:'#82d8ff',marano:'#fa6b57',midori:'#8bdf92',montane:'#d0d7ed',neyo:'#e2f94b',prisma:'#c5a8fa',redmesa:'#ffaa58',stern:'#b6c9da',stinger:'#ffd745',valle:'#81ddbb',woking:'#ff9032'};
const ver=s=>document.querySelector(s);
const lista=ver('#lista');
const selectores=datos.map((dato,i)=>{
  const {id,name,coche}=dato;
  const boton=document.createElement('button');
  boton.className='opcion';
  boton.type='button';
  boton.dataset.id=id;
  boton.setAttribute('aria-label',name+', '+dato.nombres.length+' modelos');
  boton.setAttribute('aria-controls','fabricante');
  boton.innerHTML='<span class="grande" aria-hidden="true">'+prlMarca(coche).firma+
    '</span><span class="chica" aria-hidden="true">'+prlMarca(coche).firma+
    '<span class="sizes"><span>'+prlMarca(coche,20).svg+'</span><span>'+prlMarca(coche,24).svg+'</span></span></span>';
  boton.addEventListener('click',()=>seleccion(i));
  lista.append(boton);
  return boton;
});
function seleccion(i){
  const {id,coche,nombres}=datos[i];
  const {svg,firma}=prlMarca(coche);
  document.documentElement.style.setProperty('--acento',tonos[id]);
  ver('.poster').innerHTML=svg+'<div class="esquinas"><span class="indice">'+
    String(i+1).padStart(2,'0')+' / '+datos.length+'</span><span class="registro"></span></div>';
  ver('#firma').innerHTML=firma;
  ver('#cuantos').textContent=nombres.length+' modelos';
  ver('#coches').replaceChildren(...nombres.map(nombre=>{
    const coche=document.createElement('li');
    coche.textContent=nombre;
    return coche;
  }));
  selectores.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
}
const modo=mini=>{
  lista.classList.toggle('mini',mini);
  ver('#grandes').setAttribute('aria-pressed',String(!mini));
  ver('#pequenas').setAttribute('aria-pressed',String(mini));
  ver('#referencia').textContent=mini?'105 × 30 px / 20 y 24 px':'Selecciona un fabricante';
};
ver('#grandes').onclick=()=>modo(false);
ver('#pequenas').onclick=()=>modo(true);
ver('#fondo').onclick=e=>e.currentTarget.setAttribute('aria-pressed',String(document.body.classList.toggle('oscuro')));
seleccion(0);
</script>
</body>
</html>`;
await save('index.html',pagina);
console.log(marcas.length+' fabricantes, '+rows.length+' coches.');
