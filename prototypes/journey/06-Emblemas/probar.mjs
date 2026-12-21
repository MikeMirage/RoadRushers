import {readFile} from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const {chromium}=await import(process.argv[3]?pathToFileURL(resolve(process.argv[3])).href:'playwright');
import assert from 'node:assert/strict';
const g=resolve(process.argv[2]);
const t=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--disable-background-networking','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
const p=await t.newPage({viewport:{width:1152,height:816},reducedMotion:'reduce'});
const errores=[];
p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.type(),m.text().slice(0,290))});
p.on('pageerror',e=>{errores.push(e.message);console.log('error',e.message.slice(0,280))});
const temas=['club','forest','mediterranean','desert','winter','pyrenees','reunion','tokyo','bund','mediterranean','pyrenees','bund'];
const nombres=['Club','Bosque','Lagos','Desierto','Invierno','Montaña','Brasil','Japón','Mundial','Club Open','Internacional','Rally Mundial'];
const gl=await readFile(new URL('emblema.js',import.meta.url),'utf8');
const imagenes=await Promise.all(temas.map(async(id,i)=>'data:image/webp;base64,'+(await readFile(join(g,'public/assets/prl/crests/'+(i<9?'league-':'tournament-')+id+'.webp'))).toString('base64')));
const html=`<!doctype html><html lang=es><meta charset=utf-8><style>
*{box-sizing:border-box}body{margin:0;background:#071526;color:white;font:600 14px system-ui}
main{display:grid;grid-template-columns:repeat(4,1fr);gap:2px;}
figure{margin:0;display:grid;justify-items:center;align-content:center;background:radial-gradient(ellipse at 50% 38%, #1a4373,#091932 74%);height:270px;position:relative}
figure:before{content:"";position:absolute;inset:auto 29% 43px;height:15px;background:radial-gradient(ellipse,#030715d8,transparent 72%);filter:blur(3px)}
canvas{position:relative;width:222px;height:222px;filter:drop-shadow(0px 5px 6px #0005)}
figcaption{font-size:14px;text-transform:uppercase;letter-spacing:.08em;color:#e9f9ff}
</style><main></main><script>${gl}</script>`;
await p.setContent(html);
await p.evaluate(async({temas,nombres,imagenes})=>{
  window.suelta=[];window.imgs=[];
  for(const [i,id] of temas.entries()){
    const img=new Image();img.src=imagenes[i];await img.decode();imgs.push(img);
    const figura=document.createElement('figure'),canvas=document.createElement('canvas');
    const nombre=document.createElement('figcaption');nombre.textContent=nombres[i];
    figura.append(canvas,nombre);document.querySelector('main').append(figura);
    suelta.push(prlEmblema(canvas,img,{tipo:i<9?'copa':'torneo',id}));
  }
},{temas,nombres,imagenes});
await p.waitForFunction(()=>document.querySelectorAll('canvas[data-emblema]').length===12,null,{timeout:16000});
const met=await p.evaluate(()=>Array.from(document.querySelectorAll('canvas')).map(c=>{
  const {width:w,height:h}=c,px=c.getContext('2d').getImageData(0,0,w,h).data;
  let top=h,bot=0,left=w,right=0;
  for(let i=0;i<w*h;i++)if(px[i*4+3]>140){const x=i%w,y=Math.floor(i/w);top=Math.min(top,y);bot=Math.max(bot,y);left=Math.min(left,x);right=Math.max(right,x);}
  return [c.dataset.emblema,w,top,h-bot,left,w-right];
}));
console.log('cobertura',met);
await p.screenshot({path:'Coleccion.png'});
assert.ok(met.every(([m,w,...l])=>m==='webgl'&&l.every(x=>x>1&&x<w*.32)));
await p.evaluate(()=>{for(const s of suelta)s();document.querySelector('main').replaceChildren()});
await p.setViewportSize({width:430,height:430});
await p.evaluate(()=>{
  const c=document.createElement('canvas');
  c.style.cssText='width:404px;height:404px;margin:13px';
  document.body.append(c);window.el=c;
  window.fin=prlEmblema(c,imgs[6],{tipo:'copa',id:'reunion'});
});
await p.waitForFunction(()=>el.dataset.emblema==='webgl');
await p.screenshot({path:'Brasil.png'});
const hash=()=>p.evaluate(()=>{
  const px=el.getContext('2d').getImageData(0,0,el.width,el.height).data;
  let h=0;for(let i=0;i<px.length;i+=43)h=(31*h+px[i])|0;
  return h;
});
const a=await hash();await p.waitForTimeout(200);assert.equal(await hash(),a);
await p.emulateMedia({reducedMotion:'no-preference'});
await p.waitForTimeout(720);
await p.screenshot({path:'Brasil-giro.png'});
assert.notEqual(await hash(),a);
await p.evaluate(()=>{fin();fin();el.remove()});
await p.waitForTimeout(140);
assert.equal(await p.evaluate(()=>el.dataset.emblema),undefined);
const p2=await t.newPage({reducedMotion:'reduce'});
p2.on('pageerror',e=>errores.push(e.message));
await p2.setContent(html);
await p2.evaluate(async src=>{
 const real=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(type,...a){return type==='webgl2'?null:real.call(this,type,...a)};
 const img=new Image();img.src=src;await img.decode();
 const c=document.body.appendChild(document.createElement('canvas'));
 window.apagar=prlEmblema(c,img,{id:'club'});
},imagenes[0]);
await p2.waitForSelector('[data-emblema=estatico]');
await p2.evaluate(()=>apagar());
await p2.close();
assert.deepEqual(errores,[]);
console.log('OK. Perfiles, transparencia, movimiento reducido y limpieza.');
}finally{await t.close()}
