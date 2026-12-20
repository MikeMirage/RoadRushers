import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const {chromium}=createRequire(resolve(process.argv[2]||'prototypes/rally-nocturno/preview','package.json'))('playwright')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--use-angle=metal']})

import {mkdir} from 'node:fs/promises'
import {studioSeries as series} from '../series.js'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const folder=fileURLToPath(new URL('../../../artifacts/parrilla/',import.meta.url))
const errors=[]
const url=(file,args)=>pathToFileURL(resolve(folder,file+'.html')).href+'?'+new URLSearchParams(args)
const frames=(p,n=4)=>p.evaluate(async n=>{while(n--)await new Promise(requestAnimationFrame)},n)
const press=(p,selector)=>p.locator(selector).evaluate(b=>b.click())
const path=(id,k)=>resolve(folder,'vistas/'+id+'-'+k+'.jpg')
const targets=process.argv.slice(3).filter(t=>!t.startsWith('--'))
const rows=targets.length?series.filter(c=>targets.includes(c.id)):series
const setup=async (mobile=false)=>{
 const p=await browser.newPage({offline:true,viewport:mobile?{width:390,height:844}:{width:920,height:640},deviceScaleFactor:mobile?1:1.17,hasTouch:mobile})
 p.setDefaultTimeout(12000)
 p.on('requestfailed',r=>console.error('No se pudo abrir',r.url().slice(0,150)))
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,160));errors.push(m.text().slice(0,160))}})
 return p
}
try{
 await mkdir(resolve(folder,'vistas'),{recursive:true})
 if(!process.argv.includes('--road')){
 const p=await setup(),camera=async v=>p.selectOption('#camera',v,{force:true})
 const shoot=async (id,k)=>{
   await frames(p);assert.deepEqual(errors,[])
   await p.locator('#scene canvas').screenshot({path:path(id,k),quality:89})
 }
 for(const {id,raid} of rows){
  await p.goto(url('coches',{car:id,ambiente:'dia',estilo:'anime',panel:'skins',ampliar:1}))
  await p.waitForSelector('#scene canvas')
  await p.evaluate(()=>document.fonts.ready)
  assert.equal(await p.locator('#models [aria-pressed=true]').getAttribute('data-id'),id)
  await p.addStyleTag({content:'#stage > :not(#scene){visibility:hidden}'})
  await camera('hero')
  if(id!=='titan')await press(p,'#in')
  await shoot(id,'dia')
  await press(p,'#hangar')
  await camera('rear')
  const r=await p.locator('#scene canvas').boundingBox()
  const x=r.x+r.width/2,y=r.y+r.height/2
  await p.mouse.move(x,y);await p.mouse.down()
  await p.mouse.move(x+43*r.height/(360*.85),y+7*r.height/(360*.85))
  await p.mouse.up()
  await shoot(id,'zaga')
  for(const [v,k] of [['side','perfil'],['front','frente'],['top','cenital'],['under','bajos'],['rear','trasera']]){
    await camera(v);await shoot(id,k)
  }
  if(!process.argv.includes('--rapido')){
   await p.goto(url('coches',{car:id,ambiente:'noche',estilo:'anime',panel:'skins',ampliar:1,bodykit:2,wing:2,skin:12,exhaust:3}))
   await p.waitForSelector('#scene canvas')
   await p.addStyleTag({content:'#stage > :not(#scene){visibility:hidden}'})
   await camera('hero');await shoot(id,'noche')
   await press(p,'#cinema');await press(p,'.film-pause');await shoot(id,'cine')
   await p.goto(url('coches',{car:id,estilo:'anime',panel:'team',act:'rims',rims:2,tires:2,brakes:3,lettering:1,label:'PRL',skin:1,ampliar:1}))
   await p.locator('.teamTime input').evaluate(s=>{s.value=1.86;s.dispatchEvent(new Event('input',{bubbles:true}))})
   await shoot(id,'equipo')
  }
  if(id==='cuneo'||id==='testa'||id==='jag'){
   await p.goto(url('coches',{car:id,ambiente:'dia',estilo:'anime',panel:'skins',ampliar:1,faros:id==='testa'?1:0}))
   await p.waitForSelector('#scene canvas')
   await p.addStyleTag({content:'#stage > :not(#scene){visibility:hidden}'})
   await camera('hero');await press(p,'#in')
   // Let the mechanical hinge settle independently of capture frame rate.
   await p.waitForTimeout(1150)
   await shoot(id,'faros')
  }
  console.log('P2',id)
 }
 await p.close()
 }
 if(!process.argv.includes('--rapido')){
 const p=await setup(true)
 await p.goto(url('conducir',{tipo:'sahara',v:'b',estilo:'anime',ver:'motor',coche:rows[0].id,taller:'{}',regreso:'coches'}))
 await p.waitForFunction(()=>document.querySelector('#speed b')?.textContent!=='000')
 await press(p,'#pause')
 await p.addStyleTag({content:'#panel > :not(#canvas){visibility:hidden}'})
 for(const {id} of rows){
    await p.selectOption('#car',id,{force:true})
    assert.equal(await p.locator('#car').inputValue(),id)
    await frames(p,5)
    await p.locator('#canvas canvas').screenshot({path:path(id,'movil'),quality:88})
    await press(p,'#pause');await p.touchscreen.tap(80,400);await frames(p,5)
    assert.match(await p.locator('#speed i').textContent(),/MAN/)
    await press(p,'#pause');assert.deepEqual(errors,[])
    console.log('Atlas',id)
 }
 await p.close()
 }
}finally{await browser.close()}
