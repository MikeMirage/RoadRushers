// Test the two locally built, self-contained HTML files in an isolated profile.
import {readFile,mkdir} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {studioSeries as series} from '../series.js'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const dir=resolve(root,'artifacts/parrilla')
const {chromium}=createRequire(resolve(process.argv[2]||resolve(root,'prototypes/rally-nocturno/preview'),'package.json'))('playwright')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
const errors=[]
try{
  const p=await browser.newPage({offline:true,viewport:{width:1360,height:850}})
  p.setDefaultTimeout(11000)
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,260));errors.push(m.text().slice(0,260))}})
  const html=await readFile(resolve(dir,'coches.html'))
  const drive=await readFile(resolve(dir,'conducir.html'))
  const host='https://taller.test/'
  await p.route('**/*',route=>{
    const url=new URL(route.request().url())
    if(url.origin+'/'!==host||!['/coches.html','/conducir.html'].includes(url.pathname))return route.abort()
    return route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:url.pathname==='/coches.html'?html:drive})
  })
  await p.addInitScript(()=>{
    localStorage.setItem('prl.league.v2',JSON.stringify({xp:6050,name:'Álex'}))
    localStorage.setItem('prl.driver.livery.v1',JSON.stringify({name:'Bruma',symbol:'Águila',primary:'#1165d1',secondary:'#ffd530'}))
  })
  const open=async(id,extra='')=>{
    await p.goto(host+'coches.html?car='+id+'&estilo=anime&'+extra,{waitUntil:'load'})
    await p.locator('#scene canvas').waitFor()
    await p.evaluate(()=>document.fonts.ready)
    await p.waitForTimeout(340)
    assert.deepEqual(errors,[])
  }
  const shot=async(file,el=p)=>el.screenshot({path:resolve(dir,file+'.jpg'),quality:94,type:'jpeg',timeout:8000})
  const cine=async(id,path,visor=false)=>{
    await open(id,'panel=skins&vista=cine&ambiente=noche&ubicacion=garaje&ampliar=1'+(visor?'&visorMode=3':'&visorMode=0'))
    await p.locator('.film-name').waitFor({state:'visible'})
    await p.locator('.film-ui').evaluate(node=>node.classList.add('is-clean'))
    await p.waitForTimeout(1250)
    assert.match(await p.locator('.film-name').getAttribute('aria-label'),/Álex .*Oro 1 .*Nivel 22/)
    await shot(path)
    console.log(id,path)
  }
  if(process.argv.includes('--cine')){
    await mkdir(resolve(dir,'cine'),{recursive:true})
    await p.setViewportSize({width:1200,height:750})
    const ids=process.argv.slice(3).filter(k=>!k.startsWith('--'))
    for(const {id} of series)if(!ids.length||ids.includes(id))await cine(id,'cine/'+id)
  }else{
    await mkdir(resolve(dir,'parasol'),{recursive:true})
    const pane='panel=tune&pieza=visorMode'
    const pilot=p.locator('[data-visor=visorPilot]'),team=p.locator('[data-visor=visorTeam]')
    await open('julia',pane+'&ambiente=dia')
    assert.equal(await pilot.count(),0)
    for(const i of [1,2,3]){
      await p.locator('[data-fix="'+i+'"]').click()
      assert.equal(await pilot.count(),i&1)
      assert.equal(await team.count(),i>>1)
    }
    assert.equal(await pilot.getAttribute('placeholder'),'ÁLEX')
    assert.equal(await team.getAttribute('placeholder'),'BRUMA')
    await pilot.fill('Miquel')
    await team.fill('Bruma')
    await team.press('Enter')
    await p.waitForTimeout(450)
    await shot('parasol/taller')
    await shot('parasol/julia',p.locator('#scene canvas'))
    await p.locator('#applyKit').click()
    await open('julia',pane+'&ambiente=noche')
    assert.equal(await pilot.inputValue(),'Miquel')
    assert.equal(await team.inputValue(),'Bruma')
    await shot('parasol/noche',p.locator('#scene canvas'))
    await p.locator('#trackKit').click()
    await p.waitForURL('**/conducir.html?*')
    await p.waitForTimeout(800)
    const carried=JSON.parse(new URL(p.url()).searchParams.get('taller'))
    assert.equal(carried.visorMode,3)
    assert.equal(carried.visorTeam,'Bruma')
    assert.equal(carried.visorPilot,'Miquel')
    await shot('parasol/pista')
    await p.locator('#back').click()
    await pilot.waitFor()
    assert.equal(await pilot.inputValue(),'Miquel')
    await p.locator('[data-fix="0"]').click()
    await p.locator('#applyKit').click()
    await open('julia',pane+'&ambiente=dia')
    assert.equal(await pilot.count(),0)
    await shot('parasol/serie',p.locator('#scene canvas'))
    await p.setViewportSize({width:390,height:844})
    await open('s15',pane+'&visorMode=3&ambiente=dia')
    const teamRect=await team.boundingBox(),pitRect=await p.locator('#pit').boundingBox()
    assert.ok(teamRect.y+teamRect.height<=pitRect.y)
    await shot('parasol/movil')
    await team.fill('Escudería del Mont')
    await pilot.fill('Sebastián Rodríguez')
    await team.blur()
    await p.waitForTimeout(320)
    await shot('parasol/largo')
    await p.setViewportSize({width:1200,height:750})
    for(const id of ['c992','velo','titan','buggy','midori','s15']){
      await open(id,pane+'&visorMode=3&ambiente=dia')
      await shot('parasol/'+id,p.locator('#scene canvas'))
    }
    await cine('midori','parasol/cine',true)
    await p.setViewportSize({width:390,height:844})
    await cine('midori','parasol/cine-movil',true)
  }
  assert.deepEqual(errors,[])
  console.log('OK')
}finally{await browser.close()}
