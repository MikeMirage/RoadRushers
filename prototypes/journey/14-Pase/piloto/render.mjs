import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const root=process.env.PRL_DIR||fileURLToPath(new URL('../../../../',import.meta.url));
const {chromium}=createRequire(process.env.PRL_PLAYWRIGHT||import.meta.url)('playwright');
const req=createRequire(path.join(root,'package.json'));
const {rolldown}=await import(pathToFileURL(req.resolve('rolldown')).href);
const input=path.join(root,'src','__piloto__.js');
const bundle=await rolldown({input,plugins:[{name:'PRL virtual',resolveId(id){if(id===input)return input;},load(id){if(id===input)return fs.readFileSync('./escena.mjs','utf8')}}]});
const {output}=await bundle.generate({format:'iife',codeSplitting:false});await bundle.close();
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-background-networking','--enable-unsafe-swiftshader','--enable-webgl']});
try{
 const page=await browser.newPage();
 page.on('pageerror',e=>console.log('error',e.message));
 page.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,1400))});
 await page.route('**/*',r=>r.request().url()==='http://localhost/'?r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8">'}):r.abort());
 await page.goto('http://localhost/');
 await page.addScriptTag({content:output.find(f=>f.type==='chunk').code});
 const {urls,sheet,...qa}=await page.evaluate(()=>window.s15());
 const js='// Silver S15 · Trasera · 32° ortográfico · 21 posiciones, de -60° a +60°\n'+
  'window.prlPiloto=(()=>{const frames='+JSON.stringify(urls)+';return angle=>frames[Math.round((Math.max(-60,Math.min(60,Number(angle)||0))+60)/6)];})();\n';
 await page.addScriptTag({content:js});
 const checks=await page.evaluate(()=>[-90,-60,-59,-54,-3,0,2.9,3.1,54,60,90].map(v=>window.prlPiloto(v)));
 if(checks.some((img,i)=>img!==urls[[0,0,0,1,10,10,10,11,19,20,20][i]]))throw Error('Ángulo incorrecto');
 for(const [i,url] of urls.entries())fs.writeFileSync('s15-'+String(i).padStart(2,'0')+'.webp',Buffer.from(url.split(',')[1],'base64'));
 fs.writeFileSync('muestra.png',Buffer.from(sheet.split(',')[1],'base64'));
 fs.writeFileSync('qa.json',JSON.stringify(qa,null,2)+'\n');
 fs.writeFileSync('piloto.js',js);
 console.log(js.length,qa.car,qa.paint,qa.metrics.length,qa.metrics[0],qa.metrics[10],qa.metrics[20]);
}finally{await browser.close()}
