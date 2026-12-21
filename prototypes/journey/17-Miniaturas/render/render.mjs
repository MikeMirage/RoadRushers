import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const root=process.env.PRL_DIR||fileURLToPath(new URL('../../../../',import.meta.url));
const {chromium}=createRequire(process.env.PRL_PLAYWRIGHT||import.meta.url)('playwright');
const req=createRequire(path.join(root,'package.json'));
const {rolldown}=await import(pathToFileURL(req.resolve('rolldown')).href);
const input=path.join(root,'src','__prlminiaturas__.js');
const bundle=await rolldown({input,transform:{define:{'import.meta':'{}'}},plugins:[{name:'PRL virtual',resolveId(id){if(id===input)return input;},load(id){if(id===input)return fs.readFileSync('./escena.mjs','utf8')}}]});
const {output}=await bundle.generate({format:'iife',codeSplitting:false});await bundle.close();
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-background-networking','--enable-unsafe-swiftshader','--enable-webgl']});
const selected=process.argv.slice(2),starter=['fairwind','neun','kaze240','borough'],extra=['fairwind-r0','fairwind-r1','fairwind-r2','gold992'];
const failed=[],preview=[],index={},qa=[];
try{
 const page=await browser.newPage();
 page.on('pageerror',e=>console.log('error',e.message));
 page.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,1400))});
 await page.route('**/*',r=>r.request().url()==='http://localhost/'?r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8">'}):r.abort());
 await page.goto('http://localhost/');
 await page.addScriptTag({content:output.find(f=>f.type==='chunk').code});

 const catalog=await page.evaluate(()=>window.catalogoPRL);
 const all=[...starter,...extra,...catalog.filter(id=>!starter.includes(id))];
 if(catalog.length!==100||new Set(all).size!==104)throw Error('Catálogo inesperado');
 const ids=selected.length?selected:all;
 if(ids.some(id=>!all.includes(id)))throw Error('ID no válido');
 const start=Date.now();
 for(const id of ids){
   try{
   const folder=path.resolve(id);fs.mkdirSync(folder,{recursive:true});
   const saved=path.join(folder,'qa.json');
   let data;
   if(!selected.length&&fs.existsSync(saved)){
     data=JSON.parse(fs.readFileSync(saved,'utf8'));
     for(const f of data.frames)f.url='data:image/webp;base64,'+fs.readFileSync(path.join(folder,f.pose+'.webp')).toString('base64');
   }else data=await page.evaluate(id=>window.miniaturas(id),id);
   if(data.frames.length!==8)throw Error('Faltan tomas de '+id);
   const row={...data,frames:[]};
   for(const {url,...m} of data.frames){
     if(!url.startsWith('data:image/webp;base64,'))throw Error('Formato no válido');
     const bin=Buffer.from(url.split(',')[1],'base64');
     fs.writeFileSync(path.join(folder,m.pose+'.webp'),bin);row.frames.push({...m,bytes:bin.byteLength});
   }
   fs.writeFileSync(saved,JSON.stringify(row,null,2)+'\n');qa.push(row);
   if(starter.includes(id)||extra.includes(id))preview.push(data);
   if(!selected.length)index[id]=data.frames[catalog.indexOf(id)%8]||data.frames[0];
   console.log(qa.length+'/'+ids.length,id,data.paint,Math.min(...data.frames.map(f=>f.border)),Math.floor((Date.now()-start)/1000)+'s');
   }catch(error){failed.push(id);console.log('FALLO',id,error.message)}
 }
 if(!selected.length){
   const hdpage=await browser.newPage();
   await hdpage.route('**/*',r=>r.request().url()==='http://localhost/'?r.fulfill({contentType:'text/html',body:'<!doctype html>'}):r.abort());
   await hdpage.goto('http://localhost/');
   await hdpage.evaluate(()=>window.HD=true);
   await hdpage.addScriptTag({content:output.find(f=>f.type==='chunk').code});
   for(const id of [...starter,'gold992']){
    try{
     const folder=path.resolve('hd',id);fs.mkdirSync(folder,{recursive:true});
     const data=await hdpage.evaluate(id=>window.miniaturas(id),id);
     const row={...data,frames:[]};
     for(const {url,...m} of data.frames){
       const bin=Buffer.from(url.split(',')[1],'base64');
       fs.writeFileSync(path.join(folder,m.pose+'.webp'),bin);row.frames.push({...m,bytes:bin.byteLength});
     }
     fs.writeFileSync(path.join(folder,'qa.json'),JSON.stringify(row,null,2)+'\n');
     console.log('HD',id,Math.floor((Date.now()-start)/1000)+'s');
    }catch(error){failed.push('hd/'+id);console.log('FALLO HD',id,error.message)}
   }
   await hdpage.close();
 }
 console.log('errores',JSON.stringify(failed));
 const sheet=await page.evaluate(async rows=>{
   if(!rows.length)return null;
   const cols=8,tw=224,th=136,gap=4,top=32,left=104;
   const sheet=Object.assign(document.createElement('canvas'),{width:left+cols*(tw+gap)+gap,height:top+rows.length*(th+gap)+gap});
   const g=sheet.getContext('2d');g.fillStyle='#0a0d1b';g.fillRect(0,0,sheet.width,sheet.height);
   g.textAlign='center';g.font='bold 13px system-ui';g.fillStyle='#c9d7ff';
   rows[0].frames.forEach((f,c)=>g.fillText(f.pose.toUpperCase(),left+(tw+gap)*c+tw/2,22));
   for(const [r,{id,frames}] of rows.entries()){
     const y=top+r*(th+gap);g.fillStyle='#ffffff';g.fillText(id,left/2,y+th/2);
     for(const [c,{url}] of frames.entries()){
       const x=left+c*(tw+gap),grad=g.createLinearGradient(x,y,x+20,y+th);
       grad.addColorStop(0,'#171b33');grad.addColorStop(.62,'#555d80');grad.addColorStop(1,'#111523');
       g.fillStyle=grad;g.fillRect(x,y,tw,th);
       const p=new Image();p.src=url;await p.decode();g.drawImage(p,x,y,tw,th);
     }
   }
   return sheet.toDataURL('image/png');
 },preview);
 if(sheet)fs.writeFileSync(selected.length?'muestra.png':'variantes.png',Buffer.from(sheet.split(',')[1],'base64'));
 if(!selected.length){
   fs.writeFileSync('qa.json',JSON.stringify(qa,null,1)+'\n');
   const result=await page.evaluate(async items=>{
     const cv=Object.assign(document.createElement('canvas'),{width:1650,height:1140});
     const g=cv.getContext('2d');g.fillStyle='#171c31';g.fillRect(0,0,cv.width,cv.height);
     g.textAlign='center';g.font='12px system-ui';g.fillStyle='#c9daf5';
     for(const [i,[id,f]] of items.entries()){
       const p=new Image();p.src=f.url;await p.decode();
       const x=(i%10)*165,y=Math.floor(i/10)*114;g.drawImage(p,x,y,164,99);g.fillText(id,x+82,y+110);
     }
     return cv.toDataURL('image/png');
   },catalog.filter(id=>index[id]).map(id=>[id,index[id]]));
   fs.writeFileSync('catalogo.png',Buffer.from(result.split(',')[1],'base64'));
 }
}finally{await browser.close()}
