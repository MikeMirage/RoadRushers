import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {chromium}=createRequire(resolve(process.env.PLAYWRIGHT_ROOT,'package.json'))('playwright')
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--use-angle=metal']})
try{
for(const mobile of [false,true]){
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1250,height:770},deviceScaleFactor:mobile?1.5:1,hasTouch:mobile,isMobile:mobile,offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,352))})
 p.on('request',r=>{if(/^http/.test(r.url()))errors.push('net '+r.url())})
 const CHECK=()=>{if(errors.length)throw Error(errors.join('\n'))}
 const click=id=>mobile?p.tap('#'+id):p.click('#'+id)
 const shot=id=>p.screenshot({path:'output/'+(mobile?'m':'d')+'-'+id+'.jpg',quality:93})
 await p.goto(pathToFileURL(resolve('output/arcade/index.html')).href)
 CHECK()
 await p.waitForFunction(()=>document.querySelector('#loading').hidden)
 await click('rotate')
 await shot('studio')
 await click('camera')
 await click('night')
 await p.click('.paint button:nth-child(3)')
 await shot('night')
 await p.click('.paint button:first-child')
 CHECK()
 await click('start')
 await p.waitForTimeout(1950)
 CHECK()
 await p.waitForFunction(()=>document.querySelector('#kph').textContent>31)
 await shot('race')
 await click('audio')
 await click('angle')
 await p.waitForTimeout(750)
 await shot('front')
 CHECK()
 await click('pause')
 const v=await p.textContent('#kph')
 await p.waitForTimeout(350)
 assert.equal(await p.textContent('#kph'),v)
 await click('go')
 if(mobile)await click('left')
 else{await p.keyboard.down('ArrowLeft');await p.waitForTimeout(180);await p.keyboard.up('ArrowLeft')}
 assert.equal(await p.textContent('#auto'),'Manual')
 await click('brake')
 await click('auto')
 assert.equal(await p.textContent('#auto'),'Auto')
 await click('audio')
 await click('restart')
 await click('back')
 await p.waitForTimeout(280)
 await shot('return')
 assert.equal(await p.evaluate(()=>localStorage.length),0)
 CHECK()
 console.log(mobile?'mobile':'desktop','OK',v)
 await p.close()
}
}finally{await b.close()}
