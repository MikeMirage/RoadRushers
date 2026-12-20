import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {catalog} from '../cars.js'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const {chromium}=createRequire(resolve(process.argv[2]||resolve(root,'prototypes/rally-nocturno/preview'),'package.json'))('playwright')
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--enable-webgl',...(process.platform==='darwin'?['--use-angle=metal']:[])
]})
const errors=[]
try{
  const extra=process.argv.slice(3).map(s=>[390,844,true,...s.split('/')])
  for(const [width,height,touch,folder,start] of (extra.length?extra:[
    [1366,840,false,'stingray-gt','c7-sport'],[390,844,true,'stingray-gt','c7-sport'],
    [320,640,true,'silvia-s15','s15'],[844,390,true,'taller-vehiculos','apex'],
  ])){
    if(process.env.PRLSIZE&&Number(process.env.PRLSIZE)!==width)continue
    const p=await browser.newPage({offline:true,viewport:{width,height},hasTouch:touch,deviceScaleFactor:1})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
    await p.goto(pathToFileURL(resolve(root,'artifacts/'+folder+'/coches.html')).href)
    await p.waitForSelector('#scene canvas')
    await p.evaluate(()=>document.fonts.ready)
    const rail=p.locator('#models'),prev=p.locator('.model-picker>button:first-child'),next=p.locator('.model-picker>button:last-child')
    const state=()=>rail.evaluate(el=>{
      const selected=el.querySelector('[aria-pressed="true"]')
      const b=selected.getBoundingClientRect(),r=el.getBoundingClientRect()
      return {at:el.scrollLeft,max:el.scrollWidth-el.clientWidth,id:selected.dataset.id,
        inView:b.left>=r.left-1&&b.right<=r.right+1,overflow:document.documentElement.scrollWidth>innerWidth}
    })
    const settle=()=>p.waitForTimeout(560)
    await settle()
    assert.deepEqual(await rail.locator('button').evaluateAll(bs=>bs.map(b=>b.dataset.id)),catalog.map(c=>c.id))
    const initial=await state()
    assert.equal(initial.id,start)
    assert.ok(initial.max>0&&initial.inView&&!initial.overflow)
    console.log(width,start,initial)
    await p.screenshot({path:resolve(root,'artifacts/'+folder+'/selector-'+width+'.jpg'),quality:91})
    const back=initial.at>3
    const button=back?prev:next
    await button.click();await settle()
    let post=await state()
    assert.ok(Math.abs(post.at-initial.at)>5&&post.id===start)
    const {x,y,width:w,height:h}=await rail.boundingBox()
    if(!touch){
      await rail.hover()
      await p.mouse.wheel(0,85);await settle()
      const wheel=await state();assert.ok(wheel.at>post.at)
      await p.mouse.move(x+w*.22,y+h/2);await p.mouse.down()
      await p.mouse.move(x+w*.68,y+h/2,{steps:9});await p.mouse.up()
      const drag=await state()
      assert.ok(drag.at<wheel.at&&drag.id===start)
      await rail.locator('button').first().focus()
      await p.keyboard.press('End');await p.keyboard.press('Enter');await settle()
      assert.equal((await state()).id,catalog.at(-1).id)
    }else{
      const client=await p.context().newCDPSession(p)
      const swipe=async(dir)=>{
        for(let i=0;i<=10;i++){
          const point={x:x+w*(dir>0?.85-i*.069:.15+i*.069),y:y+h*.5}
          await p.waitForTimeout(26)
          await client.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[point]})
        }
        await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        await settle()
      }
      await swipe(post.at>post.max/2?-1:1)
      const dragged=await state()
      console.log('touch',width,post.at,dragged.at,dragged.id)
      assert.ok(Math.abs(dragged.at-post.at)>3&&dragged.id===start)
      for(let n=0;n<catalog.length&&!(await next.isDisabled());n++){await next.tap();await settle()}
      assert.ok(await next.isDisabled())
    }
    await rail.locator('[data-id="s15"]').click()
    await settle()
    post=await state()
    assert.ok(post.id==='s15'&&post.inView&&!post.overflow)
    assert.equal(await p.locator('#name').textContent(),'Silver S15')
    await p.close()
  }
  assert.deepEqual(errors,[])
  console.log('Selector comprobado en escritorio y móvil')
}finally{await browser.close()}
