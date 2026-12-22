// Run from the repository root with Playwright and Chrome installed.
// Bake the print, tangent-space relief and a static fallback from the same artwork.
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--enable-webgl','--ignore-gpu-blocklist']});
try{
 const page=await browser.newPage();
 await page.route('http://localhost/**',route=>{
   const file=new URL(route.request().url()).pathname.slice(1);
   if(file==='')return route.fulfill({contentType:'text/html',body:'<!doctype html><html></html>'});
   if(file==='src/pack-model.js')return route.fulfill({contentType:'text/javascript',
     body:fs.readFileSync(file,'utf8').replace("'three'","'/node_modules/three/build/three.module.js'")});
   if(!/^node_modules\/three\/build\/three\.(core|module)\.js$/.test(file))return route.abort();
   return route.fulfill({path:file,contentType:'text/javascript'});
 });
 await page.goto('http://localhost/');
 const data=(path,mime)=>'data:'+mime+';base64,'+fs.readFileSync('studio/identity/'+path).toString('base64');
 const maps=await page.evaluate(async ({logo,font})=>{
   const T=await import('/node_modules/three/build/three.module.js');
   const brand=new Image();brand.src=logo;await brand.decode();
   const type=new FontFace('Race','url('+font+')');document.fonts.add(await type.load());
   const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
   const result=canvas(5*384,2*512),out=result.getContext('2d');
   const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
   renderer.setSize(768,1024);
   const {packetModel}=await import('/src/pack-model.js');
   const w=400,h=576,print=canvas(5*w,2*h);
   const surface=print.getContext('2d',{willReadFrequently:true});
   const normals=canvas(5*w,2*h),nc=normals.getContext('2d');
   function emboss(left,top){
     // Differentiate the ink height in UV space. Top and bottom carry
     // machined ribs, while the centre has shallow raised lettering.
     const pixels=surface.getImageData(left,top,w,h).data;
     const relief=new Float32Array(w*h);
     for(let y=0;y<h;y++)for(let x=0;x<w;x++){
       const i=y*w+x;
       const lum=(pixels[i*4]*.25+pixels[i*4+1]*.6+pixels[i*4+2]*.15)/255;
       const edge=Math.min(y,h-1-y);
       const pleat=edge<54?.36*Math.sin(x*2*Math.PI/5.5)+.12*Math.sin(y*.75):0;
       const crease=Math.max(0,1-edge/157)*Math.sin(.29*x+.075*y+.53*Math.sin(y*.1));
       relief[i]=.49*lum+pleat+.22*crease;
     }
     const map=nc.createImageData(w,h);
     for(let y=0;y<h;y++)for(let x=0;x<w;x++){
       const i=y*w+x;
       const dx=relief[x?i-1:i]-relief[x<w-1?i+1:i];
       const dy=relief[y<h-1?i+w:i]-relief[y?i-w:i];
       const k=127.5/Math.hypot(dx,dy,1);
       map.data[i*4]=127.5+dx*k;map.data[i*4+1]=127.5+dy*k;
       map.data[i*4+2]=127.5+k;map.data[i*4+3]=255;
     }
     nc.putImageData(map,left,top);
   }
   const ink=canvas(1000,1430),c=ink.getContext('2d');
   const styles=[
    ['ESTÁNDAR','#1b63ec','#83edff'],['PREMIUM','#00bc98','#87ffde'],
    ['ÉLITE','#7222ea','#fc7aff'],['LEGENDARIO','#d11127','#ff913e'],
    ['VIP','#111323','#ffcf57'],
    ['ASPHALT','#252c3d','#dbff22'],['RALLY','#f24713','#fff4ce'],
    ['EXOTIC','#792ee2','#24faff'],['COSMETICS','#eb208d','#8df7ff'],
    ['TUNING','#112454','#18beff']
   ];
   function gradient(x,y,w,h,...colors){
     const g=c.createLinearGradient(x,y,w,h);
     colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
   }
   function poly(color,...xy){
     c.fillStyle=color;c.beginPath();
     for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
     c.closePath();c.fill();
   }
   for(const [i,[name,base,accent]] of styles.entries()){
     c.fillStyle=gradient(0,0,1000,1430,accent,base,'#080c26',base);c.fillRect(0,0,1000,1430);
     const foil=gradient(0,0,1000,220,'#ffffff',accent,base,accent,'#ffffff');
     const gold=gradient(0,0,930,300,'#a65d12','#fff898','#eea32c','#fffdd0','#b57111','#ffdc50');
     const holo=gradient(10,100,900,1230,'#21e8ff','#a78bff','#ff46bc','#ffe58a','#30eaff','#843fff');
     const trim=i===4?gold:i===7||i===8?holo:foil;
     if(i===4){c.fillStyle='#111729';c.fillRect(0,0,1000,1430)}
     c.save();c.translate(500,715);c.rotate(-.38);
     c.globalAlpha=.36;c.strokeStyle=trim;c.lineWidth=7;
     for(let j=-12;j<13;j++)for(let k=-12;k<13;k++){
       const x=83*j,y=83*k;
       if(i===0||i===5){if((j+k)%2===0){c.fillStyle=trim;c.fillRect(x,y,82,82)}}
       if(i===1||i===6)poly(trim,x,y,x+66,y-29,x+66,y-4,x,y+26);
       if(i===2||i===7)poly(trim,x,y,x+80,y,x+(k%2?20:60),y+80);
       if(i===3||i===9)c.strokeRect(x,y,62,17);
       if(i===4){c.beginPath();c.moveTo(x,y);c.lineTo(x+41,y+41);c.lineTo(x+82,y);c.stroke()}
       if(i===8){c.beginPath();c.arc(x,y,22,0,Math.PI*2);c.stroke()}
     }
     c.restore();
     poly(trim,0,120,470,120,0,530);poly('#0b1329',0,120,335,120,0,429);
     poly(trim,1000,670,1000,1320,0,1320);
     poly(i===4||i===5?'#091125':base,1000,780,1000,1200,0,1350,0,1200);
     poly(trim,0,532,1000,320,1000,787,0,998);
     poly('#080d1c',0,546,1000,335,1000,768,0,982);
     c.save();c.translate(500,652);c.rotate(-.105);
     c.drawImage(brand,-404,-175,808,353);c.restore();
     c.textAlign='center';c.font='172px Race';c.fillStyle=i===4?'#ffe578':'#ffffff';
     c.shadowColor='#080d24';c.shadowBlur=18;
     c.fillText(name,500,1140,805);c.shadowBlur=0;
     const n=i<5?i+1:3;
     for(let t=0;t<n;t++){
       const x=500+(t-(n-1)/2)*78;
       poly(trim,x-36,270,x-10,212,x+38,212,x+12,270);
     }
     for(const offset of [0,1295]){
       c.fillStyle=i===4?gold:i===7||i===8?holo:foil;c.fillRect(0,offset,1000,135);
       c.fillStyle='#0609157a';for(let j=0;j<=1000;j+=11)c.fillRect(j,offset,4,135);
       c.fillStyle='#eefcff';c.fillRect(0,offset+10,1000,6);c.fillRect(0,offset+120,1000,5);
     }
     const left=i%5*w,top=Math.floor(i/5)*h;
     surface.drawImage(ink,left,top,w,h);
     emboss(left,top);
   }
   const bag=packetModel(new T.CanvasTexture(print),new T.CanvasTexture(normals));
   for(let i=0;i<styles.length;i++){
     bag.draw(renderer,i);
     out.drawImage(renderer.domElement,i%5*384,Math.floor(i/5)*512,384,512);
   }
   bag.dispose();renderer.dispose();
   return {'card-packs.webp':result.toDataURL('image/webp',.94),
     'foil-print.webp':print.toDataURL('image/webp',.97),
     'foil-normal.webp':normals.toDataURL('image/webp',.99)};
 },{logo:data('PRL-Nieve.svg','image/svg+xml'),font:data('tipos/titular.woff2','font/woff2')});
 for(const [name,dataUrl] of Object.entries(maps)){
   if(!dataUrl.startsWith('data:image/'+name.split('.')[1]+';'))throw Error('Export failed: '+name);
   fs.writeFileSync('src/'+name,Buffer.from(dataUrl.split(',')[1],'base64'));
 }
}finally{await browser.close()}
