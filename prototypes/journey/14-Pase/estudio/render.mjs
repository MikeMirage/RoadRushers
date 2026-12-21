import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const root=process.env.PRL_DIR||fileURLToPath(new URL('../../../../',import.meta.url));
const {chromium}=createRequire(process.env.PRL_PLAYWRIGHT||import.meta.url)('playwright');
const req=createRequire(path.join(root,'package.json'));
const {rolldown}=await import(pathToFileURL(req.resolve('rolldown')).href);
const input=path.join(root,'src','__prlestudio__.js');
const bundle=await rolldown({input,transform:{define:{'import.meta':'{}'}},plugins:[{name:'PRL virtual',resolveId(id){if(id===input)return input;},load(id){if(id===input)return fs.readFileSync('./escena.mjs','utf8')}}]});
const {output}=await bundle.generate({format:'iife',codeSplitting:false});await bundle.close();
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-background-networking','--enable-unsafe-swiftshader','--enable-webgl']});
const urls={},metrics=[];
const ids=process.argv.slice(2);
const series=['neun','gold992','borough','kaze240','apex','sovereign','mustang','delta','stratos','viper','hakone','woking','coda','fairwind'];
try{
 const page=await browser.newPage();
 page.on('pageerror',e=>console.log('error',e.message));
 page.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,1400))});
 await page.route('**/*',r=>r.request().url()==='http://localhost/'?r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8">'}):r.abort());
 await page.goto('http://localhost/');
 await page.addScriptTag({content:output.find(f=>f.type==='chunk').code});
 for(const id of ids.length?ids:series){
  const result=await page.evaluate(id=>window.renderStudio(id),id);
  const {url,...m}=result;
  if(!url.startsWith('data:image/webp;base64,'))throw Error('WebP no disponible');
  fs.writeFileSync(id+'.webp',Buffer.from(url.split(',')[1],'base64'));
  urls[id]=url;metrics.push(m);
  const js='window.prlEstudio=(()=>{const catalogo='+JSON.stringify(urls)+';return id=>{if(id==="s15")id="fairwind";return Object.hasOwn(catalogo,id)?catalogo[id]:null};})();\n';
  if(!ids.length&&metrics.length===series.length){fs.writeFileSync('estudio.js.tmp',js);fs.renameSync('estudio.js.tmp','estudio.js');}
  console.log(id,m.name,m.skin,m.paint,m.box,js.length);
 }
 if(!ids.length)fs.writeFileSync('qa.json',JSON.stringify(metrics,null,2)+'\n');
 const sheet=await page.evaluate(async frames=>{
  const cols=frames.length<5?2:3,tile=430,h=254,pad=5;
  const cv=Object.assign(document.createElement('canvas'),{width:cols*(tile+pad)+pad,height:Math.ceil(frames.length/cols)*(h+pad)+pad});
  const g=cv.getContext('2d');g.fillStyle='#06080e';g.fillRect(0,0,cv.width,cv.height);
  for(const [i,url] of frames.entries()){
   const p=new Image();p.src=url;await p.decode();g.drawImage(p,pad+(i%cols)*(tile+pad),pad+Math.floor(i/cols)*(h+pad),tile,h);
  }
  return cv.toDataURL('image/png');
 },Object.values(urls));
 fs.writeFileSync(ids.length?'previa.png':'muestra.png',Buffer.from(sheet.split(',')[1],'base64'));
}finally{await browser.close()}
