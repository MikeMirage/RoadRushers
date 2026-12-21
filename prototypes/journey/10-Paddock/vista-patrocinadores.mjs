import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=await import(process.argv[2]?pathToFileURL(resolve(process.argv[2])).href:'playwright');
const t=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--disable-background-networking']});
try{
 const p=await t.newPage({viewport:{width:946,height:706}});
 const errores=[];
 p.on('pageerror',e=>errores.push(e.message));p.on('console',m=>{if(m.type()==='error')errores.push(m.text().slice(0,130))});
 await p.setContent(await readFile(new URL('Patrocinadores.html',import.meta.url),'utf8'));
 const marcas=await p.evaluate(async()=>{
   const imgs=[...document.querySelectorAll('article svg')];
   const cajas=imgs.filter((_,i)=>i%4===0).map(x=>{const {x:left,y,width,height}=x.getBBox();return [x.dataset.marca,left,y,left+width,y+height]});
   const cobertura=await Promise.all(imgs.map(async svg=>{
     const img=new Image();
     img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
     await img.decode();
     const c=document.createElement('canvas');
     c.width=img.naturalWidth;c.height=img.naturalHeight;
     const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
     const data=ctx.getImageData(0,0,c.width,c.height).data;
     let op=0;for(let i=3;i<data.length;i+=4)if(data[i]>127)op++;
     return op/(c.width*c.height);
   }));
   return {n:imgs.length,cajas,min:Math.min(...cobertura),max:Math.max(...cobertura)};
 });
 console.log(marcas,errores);
 await p.screenshot({path:'Patrocinadores.png',fullPage:true});
 await p.setViewportSize({width:390,height:880});
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const alto=await p.evaluate(()=>Math.ceil(document.body.getBoundingClientRect().height));
 await p.screenshot({path:'Patrocinadores-390.png',clip:{x:0,y:0,width:390,height:alto}});
 assert.equal(marcas.n,20);
 assert.ok(marcas.min>.2&&marcas.max<.7);
 assert.deepEqual(errores,[]);
 for(const [marca,a,b,c,d] of marcas.cajas)assert.ok(a>=0&&b>=0&&c<=200&&d<=44,'Fuera de caja: '+marca);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}finally{await t.close()}
