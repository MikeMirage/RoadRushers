// Run with Node, Playwright and its Chromium installed. Optional arguments are save IDs.
// The working page and its assets stay local, no running dev server is required.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {rolldown} from 'rolldown';
import {VEHICLES} from '../../src/game-catalog.js';
import {poses,heroModels,paintedAngles} from '../../src/car-shots.js';

const {chromium}=createRequire(process.env.PRL_PLAYWRIGHT||import.meta.url)('playwright');
const onlyMasks=process.argv.includes('--masks');
const ids=process.argv.slice(2).filter(arg=>arg!=='--masks');
if(ids.some(id=>!VEHICLES.some(v=>v.id===id)))throw Error('Unknown vehicle');
const input=fileURLToPath(new URL('../../src/car-shot-studio.js',import.meta.url));
const bundle=await rolldown({input,transform:{define:{'import.meta':'{}'}}});
const {output}=await bundle.generate({format:'iife',name:'prlStudio',codeSplitting:false});
await bundle.close();
const browser=await chromium.launch({
  executablePath:process.env.CHROME_BIN||undefined,
  args:['--disable-background-networking','--enable-unsafe-swiftshader','--enable-webgl']
});
try{
  const page=await browser.newPage();
  page.on('pageerror',console.error);
  await page.route('**/*',r=>r.request().url()==='http://localhost/'?r.fulfill({contentType:'text/html',body:'<!doctype html>'}):r.abort());
  await page.goto('http://localhost/');
  await page.addScriptTag({content:output.find(f=>f.type==='chunk').code});
  for(const hd of onlyMasks?[false]:[false,true]){
    await page.evaluate(hd=>{window.studio=window.prlStudio.createStudio({hd});},hd);
    for(const {model,id} of VEHICLES){
      if(hd&&!heroModels.includes(id))continue;
      if(ids.length&&!ids.includes(id))continue;
      const dir=new URL('../../public/assets/prl/shots/'+model+'/',import.meta.url);
      const frames=await page.evaluate(([car,angles,hd])=>window.studio.photograph(car,angles,{factory:true,masks:!hd}),[id,onlyMasks?paintedAngles:Object.keys(poses),hd]);
      await mkdir(dir,{recursive:true});
      for(const {pose,url,mask} of frames){
        for(const [name,data] of [[pose,url],[pose+'-mask',mask]]){
          if(!data||onlyMasks&&name===pose)continue;
          if(!data.startsWith('data:image/webp;base64,'))throw Error('WebP unavailable');
          await writeFile(new URL(name+(hd?'-hd':'')+'.webp',dir),Buffer.from(data.split(',')[1],'base64'));
        }
      }
      console.log(id,model,frames.length,hd?'HD':'');
    }
    await page.evaluate(()=>window.studio.dispose());
  }
}finally{
  await browser.close();
}
