import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const {chromium}=createRequire(process.env.PRL_PLAYWRIGHT||import.meta.url)('playwright');
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:390,height:446},deviceScaleFactor:2});
 page.on('pageerror',err=>{throw err});
 await page.route('**/*',route=>route.abort());
 await page.setContent('<style>body{margin:0;background:#1d1238;display:grid;grid-template-columns:repeat(3,1fr);row-gap:6px}section{display:flex;align-items:center;justify-content:center;height:106px}.prl-premio{max-width:80px}</style>');
 await page.addScriptTag({path:'arte.js'});
 const report=await page.evaluate(async()=>{
  for(const k of ['cr','cartas','combo','turbo'])for(const i of [1,2,3])document.body.insertAdjacentHTML('beforeend','<section style="background:'+(k==='turbo'||k==='combo'?'#ed7e18':'#6432ba')+'">'+prlPremio(k,i)+'</section>');
  const els=[...document.querySelectorAll('.prl-premio')];
  const sizes=await Promise.all(els.map(async el=>{const img=new Image();img.src=getComputedStyle(el,'::before').backgroundImage.slice(5,-2);await img.decode();return [img.width,img.height]}));
  return [els.length,new Set(sizes.map(a=>a.join('x'))).size,sizes[0],document.getAnimations().length,document.documentElement.scrollWidth,prlPremio('abc',1)];
 });
 assert.deepEqual(report,[12,1,[2304,256],12,390,'']);
 const photos=[];
 for(const [j,progress] of [0,.5,.999].entries()){
  await page.evaluate(f=>{for(const a of document.getAnimations()){a.pause();let t=a.effect.getTiming();a.currentTime=t.delay+t.duration*f;}},progress);
  await page.waitForTimeout(80);
  photos.push(await page.screenshot({scale:'css'}));
 }
 assert(!photos[0].equals(photos[1])&&!photos[1].equals(photos[2]));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.waitForTimeout(90);
 assert.deepEqual(await page.evaluate(()=>[document.getAnimations().length,getComputedStyle(document.querySelector('.prl-premio'),'::before').backgroundPosition]),[0,'50% 50%']);
 const sheet=await page.evaluate(async(input)=>{const c=document.createElement('canvas');c.width=1170;c.height=446;const ctx=c.getContext('2d');for(let [i,q] of input.entries()){const a=new Image();a.src='data:image/png;base64,'+q;await a.decode();ctx.drawImage(a,390*i,0)}return c.toDataURL()},photos.map(a=>a.toString('base64')));
 fs.writeFileSync('angulos.png',Buffer.from(sheet.split(',')[1],'base64'));
 console.log('12 miniaturas en Chrome móvil, 10 láminas de 2304 × 256, centro y ambos extremos distintos, sin animación con movimiento reducido.');
}finally{await browser.close()}
