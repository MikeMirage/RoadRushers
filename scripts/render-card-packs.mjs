// Run from the repository root with Playwright and Chrome installed.
// The store samples one transparent atlas instead of spinning up ten WebGL scenes.
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--enable-webgl','--ignore-gpu-blocklist']});
try{
 const page=await browser.newPage();
 await page.route('http://localhost/**',route=>{
   const file=new URL(route.request().url()).pathname.slice(1);
   if(file==='')return route.fulfill({contentType:'text/html',body:'<!doctype html><html></html>'});
   if(!/^node_modules\/three\/build\/three\.(core|module)\.js$/.test(file))return route.abort();
   return route.fulfill({path:file,contentType:'text/javascript'});
 });
 await page.goto('http://localhost/');
 const data=(path,mime)=>'data:'+mime+';base64,'+fs.readFileSync('studio/identity/'+path).toString('base64');
 const atlas=await page.evaluate(async ({logo,font})=>{
   const T=await import('/node_modules/three/build/three.module.js');
   const brand=new Image();brand.src=logo;await brand.decode();
   const type=new FontFace('Race','url('+font+')');document.fonts.add(await type.load());
   const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
   const result=canvas(5*384,2*512),out=result.getContext('2d');
   const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
   renderer.setSize(768,1024);
   const camera=new T.PerspectiveCamera(26,.75,.1,20);
   camera.position.z=7.95;
   const scene=new T.Scene();
   // A curved packet of foil, narrowing to crimped, serrated heat seals.
   const geometry=new T.PlaneGeometry(2,2.86,180,128);
   const positions=geometry.attributes.position;
   for(let i=0;i<positions.count;i++){
     const x=positions.getX(i),y=positions.getY(i),a=Math.abs(y),b=Math.abs(x);
     const seal=T.MathUtils.smoothstep(a,1.13,1.28);
     const bulge=Math.pow(1-x*x,.29)*(.205-.045*y*y);
     const folds=.015*Math.sin(32*x+5*y)*Math.pow(b,5)+
       .032*Math.sin(49*x+7*y)*Math.pow(a/1.43,9)+.013*Math.sin(20*x+15*y)*b*b;
     const z=(bulge+folds)*(1-seal)+seal*(.015+.009*Math.cos(90*Math.PI*x));
     positions.setXYZ(i,x*(.965+.035*seal),y*(a>1.42?1-.008*(i%181%2):1),z);
   }
   geometry.computeVertexNormals();
   // Procedural studio reflection cards for the metallic laminate.
   const env=canvas(1024,512),ec=env.getContext('2d');
   ec.fillStyle='#24324b';ec.fillRect(0,0,1024,512);
   for(const [x,y,w,h] of [[0,25,1024,70],[120,100,120,260],[360,120,32,340],[510,0,170,320],[800,80,34,350],[900,50,58,230],[0,430,1024,70]]){
     ec.fillStyle='white';ec.fillRect(x,y,w,h);
   }
   scene.environment=new T.CanvasTexture(env);
   scene.environment.mapping=T.EquirectangularReflectionMapping;
   const light=new T.DirectionalLight(0xfff5ee,2.1);light.position.set(-3,5,4);scene.add(light);
   const rim=new T.DirectionalLight(0xa0ddff,3);rim.position.set(4,1,1);scene.add(rim);
   const ink=canvas(1000,1430),c=ink.getContext('2d');
   const styles=[
    ['SMALL','#1b63ec','#83edff',.32,.32],['MEDIUM','#00bc98','#87ffde',.42,.28],
    ['BIG','#7222ea','#fc7aff',.48,.26],['SUPER','#d11127','#ff913e',.55,.22],
    ['VIP','#111323','#ffcf57',.72,.18],
    ['ASPHALT','#252c3d','#dbff22',.45,.34],['RALLY','#f24713','#fff4ce',.32,.38],
    ['EXOTIC','#792ee2','#24faff',.64,.18],['COSMETICS','#eb208d','#8df7ff',.45,.22],
    ['TUNING','#112454','#18beff',.6,.26]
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
   for(const [i,[name,base,accent,metalness,roughness]] of styles.entries()){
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
     c.fillStyle=gradient(0,0,1000,0,'#010511b0','#ffffff60','#FFFFFF00','#03062620','#ffffff00','#ffffff75','#00030a9a');
     c.fillRect(0,0,1000,1430);
     const map=new T.CanvasTexture(ink);map.colorSpace=T.SRGBColorSpace;
     const mat=new T.MeshPhysicalMaterial({map,metalness,roughness,clearcoat:.35,clearcoatRoughness:.31,envMapIntensity:.81});
     const bag=new T.Mesh(geometry,mat);
     bag.rotation.set(-.1,.29,-.12);scene.add(bag);
     renderer.render(scene,camera);
     out.drawImage(renderer.domElement,i%5*384,Math.floor(i/5)*512,384,512);
     scene.remove(bag);mat.dispose();map.dispose();
   }
   renderer.dispose();
   return result.toDataURL('image/webp',.94);
 },{logo:data('PRL-Nieve.svg','image/svg+xml'),font:data('tipos/titular.woff2','font/woff2')});
 if(!atlas.startsWith('data:image/webp;'))throw Error('WebP export unavailable');
 fs.writeFileSync('src/card-packs.webp',Buffer.from(atlas.split(',')[1],'base64'));
}finally{await browser.close()}
