import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {catalog} from '../cars.js'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const {chromium}=createRequire(resolve(process.argv[2]||resolve(root,'prototypes/rally-nocturno/preview'),'package.json'))('playwright')
const browser=process.env.GALLERY_ONLY?null:await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
const out=resolve(root,'artifacts/taller-vehiculos/rally')
const src=resolve(out,'..')
const local=(file,args)=>pathToFileURL(resolve(src,file)).href+'?'+new URLSearchParams(args)
const errors=[]
const press=(p,sel)=>p.locator(sel).evaluate(el=>el.click())
const frames=p=>p.evaluate(async()=>{for(let i=0;i<5;i++)await new Promise(requestAnimationFrame)})
await mkdir(out,{recursive:true})
async function photo(id,before=false){
  const p=await browser.newPage({offline:true,viewport:{width:752,height:530},deviceScaleFactor:1})
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  await p.goto(local(before?resolve(process.argv[3]):'coches.html',{car:id,ambiente:'dia',estilo:'anime',bodykit:2,ampliar:1}))
  await p.waitForSelector('#scene canvas')
  await p.evaluate(()=>document.fonts.ready)
  await p.addStyleTag({content:'#stage > :not(#scene){visibility:hidden}'})
  await p.selectOption('#camera','front',{force:true})
  const snap=async key=>{
    await frames(p)
    await p.locator('#scene canvas').screenshot({path:resolve(out,id+'-'+key+'.jpg'),quality:95,timeout:12000})
    assert.deepEqual(errors,[])
  }
  if(!before)await snap('dia')
  await press(p,'#bayLight')
  if(before)await snap('antes')
  else{
    await snap('noche')
    await press(p,'[data-key=lights]')
    await snap('apagado')
  }
  await p.close()
}
async function track(id){
  const p=await browser.newPage({offline:true,viewport:{width:390,height:844},hasTouch:true})
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  await p.goto(local('conducir.html',{coche:id,tipo:'tokyo',v:'a',estilo:'anime',regreso:'coches',taller:JSON.stringify({bodykit:2})}))
  await p.waitForFunction(()=>document.querySelector('#speed b').textContent!=='000')
  await press(p,'#pause')
  assert.equal(await p.locator('#car').inputValue(),id)
  await p.screenshot({path:resolve(out,id+'-pista.jpg'),quality:89})
  assert.deepEqual(errors,[])
  await p.close()
}
try{
 if(!process.env.GALLERY_ONLY)for(const {id} of catalog){
   if(process.env.CAR&&process.env.CAR!==id)continue
   if(process.argv[3])await photo(id,true)
   await photo(id)
   await track(id)
   console.log(id,'día, noche, apagado y pista OK')
 }
}finally{await browser?.close()}
const tiles=catalog.map(({id,name})=>{
  const garage='../coches.html?'+new URLSearchParams({car:id,bodykit:2,ambiente:'noche',estilo:'anime',panel:'tune',vista:'frente'})
  const race='../conducir.html?'+new URLSearchParams({coche:id,tipo:'tokyo',v:'a',estilo:'anime',regreso:'coches',taller:JSON.stringify({bodykit:2})})
  const shots=[['antes','Antes'],['noche','Ahora'],['dia','De día'],['apagado','Apagados']]
  const photos=shots.filter(([key])=>key!=='antes'||process.argv[3]).map(([key,title])=>
    '<a class="foto" href="'+id+'-'+key+'.jpg"><img src="'+id+'-'+key+'.jpg" alt="'+name+' · '+title+'"><span>'+title+'</span></a>').join('')
  return '<section><header><h2>'+name+'</h2><a href="'+garage+'">Garaje 3D</a><a href="'+race+'">Tokio</a></header><div>'+photos+'</div></section>'
}).join('')
await writeFile(resolve(out,'index.html'),`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kit rally · Pocket Racing League</title>
<style>
@font-face{font-family:PRL;src:url(../tipos/titular.woff2)}@font-face{font-family:DM;src:url(../tipos/lectura.woff2)}
body{background:#121219;margin:2vw auto;color:#faf6ea;font:16px DM,sans-serif;padding:0 4vw;max-width:1540px}
h1,h2{font:italic 36px PRL,sans-serif;text-transform:uppercase;margin:0}h1{font-size:clamp(35px,5vw,68px);color:#ffca51}
header,div{display:flex;gap:8px;align-items:center}header{margin:24px 0 10px}h2{margin-right:auto;font-size:clamp(21px,3vw,33px)}
header a{color:#ffca51;text-decoration:none;border:1px solid #55545c;padding:8px 11px;border-radius:8px;font-size:14px}
header a:hover{color:#111;background:#ffca51}a{display:block;position:relative}img{width:100%;display:block;border-radius:6px}span{position:absolute;inset:auto auto 7px 7px;color:white;background:#11121cd9;padding:3px 8px;border-radius:4px;font-size:12px}
@media(max-width:800px){div{display:grid;grid-template-columns:1fr 1fr}span{font-size:11px;bottom:3px;left:3px}header a{font-size:12px}}
</style><h1>Kit rally · Faros bajos</h1>${tiles}</html>`)
