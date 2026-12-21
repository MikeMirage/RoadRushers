import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=await import(process.argv[2]?pathToFileURL(resolve(process.argv[2])).href:'playwright');
const t=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--disable-background-networking']});
try{
 const p=await t.newPage({viewport:{width:1220,height:566}});
 const errores=[];
 p.on('pageerror',e=>errores.push(e.message));p.on('console',m=>{if(m.type()==='error')errores.push(m.text().slice(0,150))});
 await p.setContent(await readFile(new URL('index.html',import.meta.url),'utf8'));
 const medidas=await p.evaluate(async()=>{
    const t=[...document.querySelectorAll('svg')];
    const IDs=[...document.querySelectorAll('[id]')].map(x=>x.id);
    const resultados=await Promise.all(t.map(async svg=>{
      const img=new Image(),size=+svg.getAttribute('width');
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));await img.decode();
      const c=document.createElement('canvas');c.width=c.height=size;
      const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
      const data=ctx.getImageData(0,0,size,size).data;
      let op=0;for(let i=3;i<data.length;i+=4)if(data[i]>127)op++;
      return op/(size*size);
    }));
    return {n:t.length,ids:IDs.length,distintos:new Set(IDs).size,min:Math.min(...resultados),max:Math.max(...resultados)};
 });
 console.log(medidas,errores);
 assert.equal(medidas.n,28);assert.equal(medidas.ids,medidas.distintos);assert.ok(medidas.min>.55&&medidas.max<.85);
 assert.deepEqual(errores,[]);
 await p.screenshot({path:'Destinos.png',fullPage:true});
 await p.setViewportSize({width:390,height:780});
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const height=await p.evaluate(()=>Math.ceil(document.querySelector('main').getBoundingClientRect().height));
 await p.screenshot({path:'Destinos-390.png',clip:{x:0,y:0,width:390,height}});
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}finally{await t.close()}
