// Ejecutar desde una copia completa de RoadRushers. Solo se escribe en artifacts.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {buildCar,catalog} from '../cars.js'
import {skins} from '../liveries.js'
import {validateKit} from '../fitment.js'
import {workshopLiveryThumb} from '../../../src/workshop-thumbs.js'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const preview=resolve(process.argv.slice(2).find(a=>!a.startsWith('--'))||resolve(root,'prototypes/rally-nocturno/preview'))
const {chromium}=createRequire(resolve(preview,'package.json'))('playwright')
const rs=process.argv.includes('--992'),s15=process.argv.includes('--s15'),c7=rs||s15||process.argv.includes('--c7')
const model=rs?'c992':s15?'s15':'c7-sport'
const trial=process.argv.includes('--prueba')
const dir=resolve(root,rs?'artifacts/carrera-992':s15?'artifacts/silvia-s15':c7?'artifacts/stingray-gt':'artifacts/taller-vehiculos')
const local=(file,params={})=>pathToFileURL(resolve(dir,file)).href+'?'+new URLSearchParams(params)
const names=catalog.filter(o=>c7?o.id===model:['apex','stratos','velo','raptor'].includes(o.id)).map(({id,name,type,paint,accent,rim})=>{
  const art=skins[id].filter(s=>s.collection!=='racing'),race=skins[id].filter(s=>s.collection==='racing')
  assert.equal(race.length,10,id)
  assert.equal(art.length,10,id)
  assert.equal(new Set(skins[id].map(s=>s.id)).size,20,id)
  return {id,name,type,paint,accent,rim,race:race[0],art:art[0]}
})
const onlyBoard=process.argv.includes('--lamina')
if(!onlyBoard){
  await mkdir(resolve(dir,'vistas'),{recursive:true})
  await mkdir(resolve(dir,'tipos'),{recursive:true})
  for(const [kind,file] of [['coches','coches.html'],['rally','conducir.html']]){
    execFileSync(process.execPath,['studio/atlas/bundle.mjs',kind,resolve(dir,file),...(c7?[model]:[])],{cwd:root,stdio:'inherit'})
  }
  for(const [path,name] of [['barlow-condensed/files/barlow-condensed-latin-800-italic','titular'],['dm-sans/files/dm-sans-latin-500-normal','lectura']]){
    await copyFile(resolve(root,'node_modules/@fontsource/'+path+'.woff2'),resolve(dir,'tipos/'+name+'.woff2'))
  }
}

// Verificar los WebP reales, incluidos los dos recortes de alfa que usa workshopImage.
async function thumbnails(page,id){
  let count=0
  for(const [view,w,h] of [['garage',416,250],['top',96,192],['mask',304,192],['meta',1080,810]]){
    const rows=await Promise.all(Array.from({length:21},async(_,i)=>{
      const url=workshopLiveryThumb(id,i,view)
      return 'data:image/webp;base64,'+(await readFile(new URL(url))).toString('base64')
    }))
    const results=await page.evaluate(async({rows,view,w,h})=>{
      const canvas=document.createElement('canvas')
      canvas.width=w;canvas.height=h
      const ctx=canvas.getContext('2d',{willReadFrequently:true})
      const statuses=[]
      for(const src of rows){
        const image=new Image()
        image.src=src
        await image.decode()
        let ok=image.naturalWidth===w&&image.naturalHeight===h
        if(view==='mask'){
          ctx.clearRect(0,0,w,h)
          ctx.drawImage(image,0,0)
          for(const box of [[0,0,208,125],[208,0,96,192]]){
            const px=ctx.getImageData(...box).data
            ok&&=px.some((v,i)=>i%4===3&&v>0)&&px.some((v,i)=>i%4===3&&v===0)
          }
        }
        statuses.push(ok)
      }
      return statuses
    },{rows,view,w,h})
    results.forEach((ok,i)=>assert.ok(ok,id+' '+i+' '+view))
    count+=results.length
  }
  return count
}

const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--enable-webgl',...(process.platform==='darwin'?['--use-angle=metal']:[])
]})
const errors=[]
async function openPage(mobile=false){
  const p=await browser.newPage({offline:true,viewport:mobile?{width:390,height:844}:{width:920,height:640},
    deviceScaleFactor:mobile?2:1.5,hasTouch:mobile,reducedMotion:'no-preference'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  return p
}
const frames=(p,n=3)=>p.evaluate(async n=>{while(n--)await new Promise(requestAnimationFrame)},n)
const press=(p,selector)=>p.locator(selector).evaluate(b=>b.click())
async function studio(p,car,extra={}){
  await p.goto(local('coches.html',{car,ambiente:'dia',estilo:'anime',panel:'skins',ampliar:1,...extra}))
  await p.waitForSelector('#scene canvas')
  await p.evaluate(()=>document.fonts.ready)
  assert.equal(await p.locator('#models [aria-pressed=true]').getAttribute('data-id'),car)
  // Conservar el tamaño, la óptica y la luz del visor. Ocultar solo los controles HTML.
  await p.addStyleTag({content:'#stage > :not(#scene){visibility:hidden}'})
}
async function photo(p,id,key,canvas='#scene canvas'){
  await frames(p)
  const path=resolve(dir,'vistas',id+'-'+key+'.jpg')
  if(key==='movil'||key==='sahara')await p.screenshot({path,quality:94})
  else await p.locator(canvas).screenshot({path,quality:94,timeout:15000})
  assert.deepEqual(errors,[])
}
async function capture(item){
  const {id}=item,p=await openPage()
  const camera=async(view,zoom=0)=>{
    await p.selectOption('#camera',view,{force:true})
    for(let i=0;i<Math.abs(zoom);i++)await press(p,zoom>0?'#in':'#out')
  }
  const snap=key=>photo(p,id,key)
  await studio(p,id)
  await camera('hero',1)
  await snap('dia')
  await camera('front')
  await snap('frente')
  if(rs){
    const r=await p.locator('#scene canvas').boundingBox()
    const x=r.x+r.width/2,y=r.y+r.height/2
    await p.mouse.move(x,y);await p.mouse.down()
    await p.mouse.move(x-39*r.height/(360*.85),y-5*r.height/(360*.85))
    await p.mouse.up();await snap('morro')
  }
  if(s15||rs){
    await camera('rear');await snap('pilotos-dia')
    await camera('rear',-1)
    const rect=await p.locator('#scene canvas').boundingBox()
    const x=rect.x+rect.width/2,y=rect.y+rect.height/2
    await p.mouse.move(x,y);await p.mouse.down()
    await p.mouse.move(x+43*rect.height/(360*.85),y+9*rect.height/(360*.85))
    await p.mouse.up();await snap('zaga')
    await camera('rear')
    await p.mouse.move(x,y);await p.mouse.down()
    await p.mouse.move(x-43*rect.height/(360*.85),y-4*rect.height/(360*.85))
    await p.mouse.up();await snap('angulo')
    await camera('wheel');await snap(rs?'llanta':'bronce')
  }
  await press(p,'#hangar')
  await camera('side')
  await snap('perfil')
  await camera('top')
  await snap('cenital')
  await camera('under')
  // Giro de 12° a 90° para ver el bastidor entero con el morro a la izquierda.
  const box=await p.locator('#scene canvas').boundingBox()
  const x=box.x+box.width/2,y=box.y+box.height/2
  await p.mouse.move(x,y);await p.mouse.down()
  await p.mouse.move(x-78*box.height/(360*.85),y-10*box.height/(360*.85))
  await p.mouse.up()
  await snap('bajos')
  await camera('spring')
  await snap('muelle')
  await press(p,'#hangar')
  await press(p,'#bayLight')
  await camera('hero',1)
  await snap('noche')
  await camera('rear')
  await snap('trasera')
  await press(p,'#brakePreview')
  await snap('freno')
  await press(p,'#bayLight')
  if(rs){
    await press(p,'[data-pane=studio]');await press(p,'[data-tab=ride]')
    const slider=(id,value)=>p.locator('#set-'+id).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},value)
    await slider('height',-5);await slider('steer',29);await frames(p,33)
    await camera('low');await snap('giro')
    await slider('steer',-29);await frames(p,33);await snap('giro-opuesto')
    await slider('height',0);await slider('steer',0);await frames(p,32)
    await press(p,'[data-pane=skins]')
  }
  await camera('hero',1)
  for(const key of ['race','art']){
    await press(p,'[data-collection="'+key.replace('race','racing')+'"]')
    await press(p,'[data-skin="'+item[key].id+'"]')
    await snap(key)
  }
  if(s15){
    await press(p,'[data-skin="s15-golden-buddha"]')
    await camera('hero',1);await snap('buddha')
    await camera('side');await snap('buddha-perfil')
    await press(p,'#hangar');await camera('top');await snap('buddha-techo')
    await press(p,'#hangar');await press(p,'#bayLight')
    await camera('hero',1);await snap('buddha-noche')
    await press(p,'#bayLight')
  }
  await press(p,'[data-skin=""]')
  await press(p,'#cinema')
  await press(p,'.film-pause')
  await press(p,'.film-dia')
  await snap('cine')
  await press(p,'.film-noche')
  for(let i=0;i<3;i++)await press(p,'.film-next')
  await snap('cine-noche')
  await studio(p,id,{tires:2,rims:1,brakes:2,lettering:1,label:'PRL'})
  await press(p,'[data-pane=studio]')
  await press(p,'[data-tab=ride]')
  await camera('wheel')
  await snap('rueda')
  await p.locator('#set-speed').evaluate(s=>{s.value=170;s.dispatchEvent(new Event('input',{bubbles:true}))})
  await frames(p,7)
  await press(p,'[data-do=brake]')
  await frames(p,13)
  await snap('disco')
  if(c7){
    await studio(p,id,{panel:'team',act:'rims',rims:2,tires:2,brakes:3,lettering:1,label:'PRL'})
    await p.locator('.teamTime input').evaluate(s=>{s.value=1.86;s.dispatchEvent(new Event('input',{bubbles:true}))})
    await snap('equipo')
    await studio(p,id,{bodykit:3,wing:3,engine:2,exhaust:3,brakes:3,rims:2,tires:2,lettering:1,label:'PRL',plate:'PRL007'})
    await camera('hero',1);await snap('circuito')
    await camera('rear');await snap('escape')
    if(rs)for(const k of [1,2,3]){
      await studio(p,id,{bodykit:k,wing:k,exhaust:k})
      await camera('hero',1);await snap('kit'+k)
      await press(p,'#hangar')
      for(const v of ['side','rear','under']){await camera(v);await snap('kit'+k+'-'+v)}
    }
    await studio(p,id)
    await press(p,'#hangar');await camera('hero')
    await snap('estudio')
  }
  if(!trial)console.log(item.name,await thumbnails(p,id),'WebP')
  await p.close()
}
async function road(tokyo=false){
  const p=await openPage(true)
  await p.goto(local('conducir.html',{tipo:tokyo?'tokyo':'sahara',v:tokyo?'a':'b',estilo:'anime',ver:'motor',
    coche:names[0].id,taller:JSON.stringify(validateKit(names[0].id)),regreso:'coches'}))
  await p.waitForFunction(()=>document.querySelector('#speed b').textContent!=='000')
  await press(p,'#pause')
  await p.addStyleTag({content:'#panel > :not(#canvas){visibility:hidden}'})
  for(const {id} of names){
    // La nueva selección reinicia el tramo en el punto de Atlas para esa pista.
    await p.selectOption('#car',id,{force:true})
    assert.equal(await p.locator('#car').inputValue(),id)
    await photo(p,id,(s15||rs)&&!tokyo?'sahara':'movil','#canvas canvas')
    await press(p,'#pause')
    await p.touchscreen.tap(80,400);await frames(p,4)
    assert.match(await p.locator('#speed i').textContent(),/MAN/)
    await press(p,'#pause')
  }
  await p.close()
}
try{
  if(!onlyBoard){
    for(const item of names)await capture(item)
    await road()
    if(s15||rs)await road(true)
  }
  if(trial){console.log('Vistas preparadas')}
  else if(c7){
    assert.equal(names.length,1)
    const sheet=await openPage()
    const finishes=[{name:rs?'Azul de serie':s15?'Blanco perla':'Amarillo de serie',paint:names[0].paint,accent:names[0].accent},...skins[model]]
      .map(({name,paint,accent},index)=>({name,paint,accent,index}))
    await mkdir(resolve(dir,'acabados'),{recursive:true})
    if(s15){
      const direct='coches.html?car=s15&panel=skins&estilo=anime&skin=s15-golden-buddha&ambiente=dia'
      const href=direct.replaceAll('&','&amp;')
      await writeFile(resolve(dir,'golden-buddha.html'),
        '<!doctype html><html lang="es"><meta charset="utf-8"><title>The Golden Buddha · S15</title>'+
        '<meta http-equiv="refresh" content="0;url='+href+'"><a href="'+href+'">Abrir The Golden Buddha en 3D</a></html>')
      for(const file of ['antes.jpg','referencia.png'])await copyFile(
        new URL('silvia/'+file,import.meta.url),resolve(dir,'vistas/s15-'+file))
    }
    if(rs)for(const label of ['antes','ruedas-antes','perfil-antes','planta-antes'])
      await copyFile(new URL('carrera/'+label+'.jpg',import.meta.url),resolve(dir,'vistas/c992-'+label+'.jpg'))
    if(!s15&&!rs)await copyFile(resolve(root,'studio/p2/c7-sport.jpg'),resolve(dir,'concepto.jpg'))
    if(!s15&&!rs)for(const view of ['frente','trasera'])await copyFile(
      new URL('antes/c7-sport-'+view+'.jpg',import.meta.url),resolve(dir,'vistas/c7-sport-antes-'+view+'.jpg'))
    for(const {index} of finishes)
      await copyFile(new URL(workshopLiveryThumb(model,index)),resolve(dir,'acabados/'+index+'.webp'))
    const template=await readFile(new URL(rs?'carrera.html':s15?'silvia.html':'stingray.html',import.meta.url),'utf8')
    await writeFile(resolve(dir,'index.html'),template.replace('/*acabados*/[]',()=>JSON.stringify(finishes)))
    const decode=async()=>sheet.evaluate(async()=>{
      await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))
      return document.documentElement.scrollWidth<=innerWidth
    })
    if(rs){
      const {puntos,cotas}=await import('./perfil-992.mjs')
      const prior=JSON.parse(await readFile(new URL('./carrera/perfil-previo.json',import.meta.url),'utf8'))
      const datos=[prior,cotas(buildCar(model,{batch:false}))].map(({medidas,desviacionMedia})=>({medidas,desviacionMedia}))
      const view=await readFile(new URL('silueta.html',import.meta.url),'utf8')
      await writeFile(resolve(dir,'silueta.html'),view.replace('/*medidas*/{}',JSON.stringify({puntos,datos})))
      await sheet.setViewportSize({width:1080,height:940})
      await sheet.goto(local('silueta.html'))
      for(const [i,label] of ['silueta','anchura'].entries()){
        await sheet.locator('button').nth(i).click()
        assert.ok(await decode())
        await sheet.locator('main').screenshot({path:resolve(dir,label+'.jpg'),quality:92})
      }
    }
    for(const width of [1280,390]){
      await sheet.setViewportSize({width,height:880})
      for(const hoja of ['portada','opticas',...(s15?['buddha']:[]),...(rs?['proporciones','kits']:[]),'arte','luz','taller','pista','libreas']){
        await sheet.goto(local('index.html',{hoja,...(width>400?{lamina:1}:{})}))
        assert.ok(await decode(),hoja)
        if(width>400)await sheet.locator('main').screenshot({path:resolve(dir,hoja+'.jpg'),quality:94})
      }
    }
    assert.equal(await sheet.locator('.swatches a').count(),21)
    if(s15){
      await sheet.locator('.swatches a').filter({hasText:'The Golden Buddha'}).click()
      await sheet.waitForSelector('#scene canvas')
      assert.equal(new URL(sheet.url()).searchParams.get('skin'),'10')
      assert.equal(await sheet.locator('.rackTitle h3').textContent(),'The Golden Buddha')
      const preview=await openPage(true)
      await preview.goto(pathToFileURL(resolve(dir,'golden-buddha.html')).href)
      await preview.waitForSelector('[data-skin="s15-golden-buddha"][aria-pressed=true]')
      // Independent, disposable Chrome profile, never the user's saved garage.
      await press(preview,'#applyKit')
      await preview.waitForSelector('#skipService:not([hidden])')
      await press(preview,'#skipService')
      assert.equal(await preview.locator('#applyKit').textContent(),'Equipado')
      await press(preview,'#trackKit')
      await preview.waitForURL(url=>url.pathname.endsWith('/conducir.html'))
      await preview.waitForFunction(()=>document.querySelector('#speed b').textContent!=='000')
      const spec=new URL(preview.url()).searchParams
      assert.equal(spec.get('coche'),'s15')
      assert.equal(JSON.parse(spec.get('taller')).skin,'s15-golden-buddha')
      await press(preview,'#pause')
      await preview.addStyleTag({content:'#panel > :not(#canvas){visibility:hidden}'})
      await frames(preview)
      await preview.screenshot({path:resolve(dir,'vistas/s15-buddha-movil.jpg'),quality:94})
      await press(preview,'#back')
      await preview.waitForSelector('[data-skin="s15-golden-buddha"][aria-pressed=true]')
      await preview.close()
      assert.equal(await sheet.locator('#models [aria-pressed=true]').getAttribute('data-id'),model)
      await sheet.goto(local('index.html',{hoja:'libreas'}))
    }
    await sheet.locator('.swatches a').nth(1).click()
    await sheet.waitForSelector('#scene canvas')
    assert.equal(await sheet.locator('#models [aria-pressed=true]').getAttribute('data-id'),model)
    assert.ok(await sheet.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await sheet.goto(pathToFileURL(resolve(dir,'coches.html')).href)
    await sheet.waitForSelector('#scene canvas')
    assert.equal(await sheet.locator('#models [aria-pressed=true]').getAttribute('data-id'),model)
    await sheet.goto(pathToFileURL(resolve(dir,'conducir.html')).href)
    await sheet.waitForFunction(()=>document.querySelector('#speed b').textContent!=='000')
    assert.equal(await sheet.locator('#car').inputValue(),model)
    assert.deepEqual(errors,[])
    await sheet.close()
    console.log('Galería, taller y pista verificados')
  }else{
  const refs=resolve(root,'artifacts/production-week/iteration-21-northstar/coches')
  const designs=[
    ['borough','Borough Cooper','Compacto de rally'],['kafer','Käfer 63','Clásico alemán'],
    ['coda','Truck Classic','Pickup clásica'],['hachiro','Hachiro 86','Cupé de derrape'],
    ...names.slice(0,4).map(({id,name,type})=>[id,name,type]),
    ['rosso','Rosso 40','Superdeportivo'],['enduro','Enduro 40','Resistencia'],
    ['c7-sport','Stingrai GT','Gran turismo'],['volt','Volt N','Hipereléctrico']
  ]
  const art=[]
  await mkdir(resolve(dir,'conceptos'),{recursive:true})
  for(const row of designs){
    const file=row[0]+'.jpg'
    try{await copyFile(resolve(refs,file),resolve(dir,'conceptos',file))}
    catch(e){
      if(e.code!=='ENOENT')throw e
      console.warn('Sin archivo completo de Nano Banana. Se conserva la comparativa 3D.')
      art.length=0;break
    }
    art.push(row)
  }
  const template=await readFile(new URL('comparar.html',import.meta.url),'utf8')
  await writeFile(resolve(dir,'index.html'),template.replace('/*catalogo*/[]',()=>JSON.stringify(names)).replace('/*conceptos*/[]',()=>JSON.stringify(art)))
  const sheet=await openPage()
  await sheet.setViewportSize({width:1280,height:1024})
  await sheet.goto(local('index.html',{lamina:1}))
  await sheet.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
  await sheet.locator('main').screenshot({path:resolve(dir,'referencia.jpg'),quality:95})
  for(const view of await sheet.locator('#view option').evaluateAll(options=>options.map(o=>o.value))){
    await sheet.selectOption('#view',view,{force:true})
    await sheet.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
    if(view==='movil')assert.ok(await sheet.evaluate(()=>[...document.images].every(i=>i.naturalWidth===780&&i.naturalHeight===1688)))
  }
  if(art.length){
    await sheet.goto(local('index.html',{conceptos:1}))
    await sheet.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
    await sheet.locator('main').screenshot({path:resolve(dir,'coleccion.jpg'),quality:92})
  }
  await sheet.setViewportSize({width:390,height:844})
  for(const params of [{},{vista:'movil'},...(art.length?[{conceptos:1}]:[])]){
    await sheet.goto(local('index.html',params))
    assert.ok(await sheet.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  assert.deepEqual(errors,[])
  }
}finally{await browser.close()}
