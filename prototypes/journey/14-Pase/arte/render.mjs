import fs from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const {chromium}=createRequire(process.env.PRL_PLAYWRIGHT||import.meta.url)('playwright');
const root=process.env.PRL_DIR||fileURLToPath(new URL('../../../../',import.meta.url));
const frames=process.argv.includes('--preview')?1:9;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-background-networking','--enable-unsafe-swiftshader','--enable-webgl']});
try{
 const page=await browser.newPage();
 page.on('pageerror',err=>console.error(err));
 page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,2000))});
 await page.route('**/*',route=>{const path=new URL(route.request().url()).pathname;if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><script type="importmap">{"imports":{"three":"/three.module.js"}}</script>'});if(path==='/premios.js')return route.fulfill({contentType:'text/javascript',body:fs.readFileSync('premios.js','utf8')});if(['/three.module.js','/three.core.js'].includes(path))return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(root+'/node_modules/three/build'+path,'utf8')});return route.abort()});
 await page.goto('http://localhost/');
 const result=await page.evaluate(async arg=> (await import('/premios.js')).render(arg),{car:'data:image/webp;base64,'+fs.readFileSync(root+'/src/workshop-thumbs/raptor-0.webp').toString('base64'),frames});
 const save=(name,url)=>fs.writeFileSync(name,Buffer.from(url.split(',')[1],'base64'));
 for(const [k,v]of Object.entries(result.still))save(k+'.webp',v);
 save('muestra.png',result.sheet);
 const js=fs.readFileSync('plantilla.js','utf8').replace('__COUNT__',frames).replace('__PREMIOS__',()=>JSON.stringify(result.sprites));
 fs.writeFileSync('arte.js.tmp',js);
 fs.renameSync('arte.js.tmp','arte.js');
 console.log('Actualizado arte.js',frames,'poses por pieza,',js.length,'bytes');
}finally{await browser.close()}
