// Run from the repository root with Playwright and Chrome installed.
import {readFileSync as read} from 'node:fs';
import {chromium} from 'playwright';
const data=(mime,path)=>'data:'+mime+';base64,'+read(path).toString('base64');
const logo=read('studio/identity/PRL-Pocket-Racing-League.svg','utf8');
const mark=logo.split('<g id="PocketRacingLeague"')[0].replace('0 0 1350 906','95 95 1160 560')+'</svg>';
const font=data('font/woff2','studio/identity/tipos/titular.woff2');
const browser=await chromium.launch({channel:'chrome'});
const page=await browser.newPage({viewport:{width:600,height:200},deviceScaleFactor:2});
const sets={
 grid:{cars:['gulf-gt','apex','p1','julia'],angle:9},
 sprint:{cars:['rosso','c992','classic','stratos'],angle:0},
 club:{cars:['raptor','apex','p1','sakura-na'],angle:9,dark:true}
};
for(const [id,{cars,angle,dark}] of Object.entries(sets)){
 // Slots, cars, curbs and timing line share the same local track coordinates.
 const ink=dark?'#8a9eb2':'#869eb4';
 const vehicles=cars.map((model,i)=>{
   const right=i%2,x=right?187:77,y=78+Math.floor(i/2)*78-right*15;
   const url=data('image/webp','src/workshop-thumbs/'+model+'-0-top.webp');
   return `<div class="slot" style="left:${x}px;top:${y}px">
     <svg width="56" height="74"><path d="M5 67V3H51V67" stroke="${ink}" stroke-width="1.35" fill="none"/></svg>
     <b style="${right?'left:64px':'right:64px'};color:${ink}">0${i+(right?0:2)}</b>
     <img width="64" height="64" src="${url}"></div>`;
 }).join('');
 const tile=Array.from({length:32},(_,i)=>`<rect x="${Math.floor(i/2)*16+(i%2)*8}" y="${(i%2)*8}" width="8" height="8"/>`).join('');
 await page.setContent(`<!doctype html><style>
 @font-face{font-family:Race;src:url(${font})}
 body{margin:0;overflow:hidden;background:white}
 .brand{position:absolute;left:44px;top:32px;width:202px;height:100px}
 .brand svg{display:block;width:100%;height:100%}
 strong{position:absolute;top:138px;left:0;width:290px;text-align:center;color:#101721;font:23px Race;letter-spacing:0}
 .track{position:absolute;left:312px;top:0;width:264px;height:200px;transform:rotate(${angle}deg)}
 .slot{position:absolute;width:56px;height:74px;transform:translate(-50%,-50%)}
 .slot b{position:absolute;top:-2px;font:14px Race}
 .slot img{position:absolute;left:-4px;top:6px;object-fit:contain;filter:drop-shadow(2px 3px 1.6px #09243952)}
 </style>
 <div class="brand">${mark}</div>
 <strong>Pocket<span style="color:#e50812">Racing</span><span style="color:#009ee1">League</span>.com</strong>
 <div class="track"><svg width="264" height="200" style="overflow:visible">
 <defs><linearGradient id="tarmac"><stop stop-color="${dark?'#14263b':'#e0ebf4'}"/><stop offset="0.5" stop-color="${dark?'#253c52':'#f3f8fc'}"/><stop offset="1" stop-color="${dark?'#122136':'#e6eef7'}"/></linearGradient></defs>
 <rect x="0" y="-80" width="264" height="380" fill="url(#tarmac)"/>
 <path d="M0 -70v360M264 -70v360" stroke="white" stroke-width="5"/>
 <path d="M-5 -70v360M269 -70v360" stroke="#edf2f7" stroke-width="8"/>
 <path d="M-5 -70v360" stroke="#00A2E2" stroke-width="8" stroke-dasharray="17 17"/>
 <path d="M269 -70v360" stroke="#e50812" stroke-width="8" stroke-dasharray="17 17"/>
 <g transform="translate(4 3)" fill="${dark?'#f0f5ff':'#8ba3b9'}">${tile}</g>
 <path d="M4 21H260" stroke="white" stroke-width="2"/>
 </svg>${vehicles}</div>`);
 await page.evaluate(()=>document.fonts.ready);
 await page.screenshot({path:'public/assets/prl/mail/'+id+'.png'});
}
await browser.close();
