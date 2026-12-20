import { chromium } from 'playwright-core'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'

export async function record(scenes, output) {
  const temp = mkdtempSync(tmpdir()+'/prl-')
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  const run = (...args)=>execFileSync(ffmpeg.path,['-loglevel','error','-y',...args],{cwd:temp})
  try {
    const page = await browser.newPage({viewport:{width:414,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1.5})
    await page.goto('https://mikemirage.github.io/RoadRushers/?abrir=garaje',{waitUntil:'domcontentloaded'})
    await page.getByText('Mis coches',{exact:false}).first().waitFor({state:'visible'})
    await page.waitForTimeout(1500)
    const clips=[]
    for(const [i,[title,voice,clicks=[],expected]] of scenes.entries()){
      console.log(title)
      execFileSync('say',['-v','Mónica','-r','162','-o',temp+'/voice.aiff','--',voice])
      const seconds=Number(execFileSync('afinfo',[temp+'/voice.aiff']).toString().match(/estimated duration: ([\d.]+)/)[1])+.6
      const frames=[], actions=[...clicks]
      const start=performance.now()
      while(true){
        const time=(performance.now()-start)/1000
        if(actions.length && time>=actions[0][0]){
          const [,x,y]=actions.shift()
          await page.mouse.click(x,y)
        }
        const name=frames.length+'.jpg'
        await page.screenshot({path:temp+'/'+name,quality:85,timeout:10000})
        frames.push({time,name})
        if(time>=seconds)break
        await page.waitForTimeout(Math.max(0,80-(performance.now()-start-time*1000)))
      }
      const body=await page.locator('body').innerText()
      console.log(body.slice(0,145))
      if(expected && !body.toLowerCase().includes(expected.toLowerCase()))throw Error('No se encontró '+expected)
      writeFileSync(temp+'/frames.txt',frames.map(({time,name},k)=>'file '+name+'\nduration '+((frames[k+1]?.time??time+.1)-time)).join('\n'))
      run('-f','concat','-i','frames.txt','-i','voice.aiff','-vf','fps=24,scale=620:1200,setsar=1','-af','apad','-t',String(seconds),'-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-crf','20','-c:a','aac','-ar','44100',i+'.mp4')
      clips.push('file '+i+'.mp4')
    }
    writeFileSync(temp+'/clips.txt',clips.join('\n'))
    run('-f','concat','-i','clips.txt','-c','copy','-movflags','+faststart',output)
  } finally {await browser.close();rmSync(temp,{recursive:true,force:true})}
}
