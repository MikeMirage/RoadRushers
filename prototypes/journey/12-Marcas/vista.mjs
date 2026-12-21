import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=await import(process.argv[2]?pathToFileURL(resolve(process.argv[2])).href:'playwright');
const t=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--disable-background-networking']});
try{
 const p=await t.newPage({viewport:{width:1140,height:900}});
 const errores=[];
 p.on('pageerror',e=>errores.push(e.message));p.on('console',m=>{if(m.type()==='error')errores.push(m.text().slice(0,130))});
 await p.setContent(await readFile(new URL('index.html',import.meta.url),'utf8'));

 await p.emulateMedia({reducedMotion:'reduce'});
 await p.locator('#pequenas').click();
 const marcas=await p.evaluate(async()=>{
   const imgs=[...document.querySelectorAll('.opcion .sizes svg,.opcion .chica>.prl-firma')];
   const cajas=imgs.map(x=>{const {x:left,y,width,height}=x.getBBox();return [x.dataset.fabricante,left,y,left+width,y+height,x.viewBox.baseVal.width,x.viewBox.baseVal.height]});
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
 console.log(marcas.n,marcas.min,marcas.max,errores);
 assert.equal(marcas.n,54);
 assert.ok(marcas.min>.09&&marcas.max<.9);
 for(const [marca,a,b,c,d,w,h] of marcas.cajas)assert.ok(a>=0&&b>=0&&c<=w&&d<=h,'Fuera de caja: '+marca);

 await p.locator('#grandes').click();
 for(const [width,name] of [[1140,'Marcas'],[390,'Marcas-390'],[320,null],[641,null],[925,null],[926,null],[1040,null],[1540,null]]){
  await p.setViewportSize({width,height:1400});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const captura=async(nombre)=>{
    const alto=await p.evaluate(()=>Math.ceil(document.body.getBoundingClientRect().height));
    await p.screenshot({path:nombre+'.png',clip:{x:0,y:0,width,height:alto}});
  };
  if(name)await captura(name);
  for(const mini of [false,true]){
   await p.evaluate(mini=>document.querySelector(mini?'#pequenas':'#grandes').click(),mini);
   const fallos=await p.evaluate(mini=>{
    const res=[];
    if(document.documentElement.scrollWidth>innerWidth)res.push('desbordamiento');
    for(const b of document.querySelectorAll('.opcion')){
      if(b.scrollWidth>b.clientWidth+1)res.push('caja '+b.dataset.id);
      if(mini){
        for(const s of b.querySelectorAll('.chica svg'))if(s.getBoundingClientRect().width!==Number(s.getAttribute('width')))res.push('tamaño '+b.dataset.id);
      }
      b.click();
      if(document.querySelector('#firma svg').dataset.fabricante!==b.dataset.id)res.push(b.dataset.id);
      if(document.querySelectorAll('#coches li').length!==datos.find(m=>m.id===b.dataset.id).nombres.length)res.push('coches '+b.dataset.id);
      if(getComputedStyle(b).backgroundColor==='rgba(0, 0, 0, 0)')res.push('tono '+b.dataset.id);
    }
    document.querySelector('.opcion').click();
    return res;
   },mini);
   assert.deepEqual(fallos,[],width+' px');
  }
  if(name){
    await p.evaluate(()=>{document.querySelector('#fondo').click();document.querySelector('button[data-id="boreal"]').click()});
    await captura('Juego-'+width);
    await p.evaluate(()=>{document.querySelector('#fondo').click();document.querySelector('.opcion').click()});
  }
  await p.evaluate(()=>document.querySelector('#grandes').click());
 }
 for(const [width,height] of [[320,568],[390,730],[1140,780]]){
   await p.setViewportSize({width,height});
   await p.locator('.opcion').last().click();
   assert.equal(await p.locator('#firma svg').getAttribute('data-fabricante'),'woking');
   const visible=await p.evaluate(()=>{
     const r=document.querySelector('.ficha').getBoundingClientRect();
     return r.top>=0&&r.bottom<=innerHeight;
   });
   assert.ok(visible,'Detalle oculto en '+width);
   await p.evaluate(()=>scrollTo(0,0));
 }
 assert.deepEqual(errores,[]);
}finally{await t.close()}
