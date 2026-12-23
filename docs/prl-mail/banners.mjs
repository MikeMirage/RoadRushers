// Run from the repository root with Playwright and Chrome installed.
import {readFileSync as read} from 'node:fs';
import {chromium} from 'playwright';
const data=(mime,path)=>'data:'+mime+';base64,'+read(path).toString('base64');
const logo=read('studio/identity/PRL-Pocket-Racing-League.svg','utf8');
const mark=logo.split('<g id="PocketRacingLeague"')[0].replace('0 0 1350 906','95 95 1160 560')+'</svg>';
const font=data('font/woff2','studio/identity/tipos/titular.woff2');
const browser=await chromium.launch({channel:'chrome'});
const page=await browser.newPage({viewport:{width:600,height:200},deviceScaleFactor:2});
const base=`<!DOCTYPE html><meta charset="utf-8"><style>
 @font-face{font-family:Race;src:url(${font})}*{box-sizing:border-box}body{margin:0;overflow:hidden;background:white}
 .brand{position:absolute;left:35px;top:31px;width:194px;height:100px}
 .brand svg{display:block;width:100%;height:100%}
 strong{position:absolute;top:136px;left:0;width:264px;text-align:center;color:#101721;font:23px Race}
 </style><div class="brand">${mark}</div>
 <strong>Pocket<span style="color:#e50812">Racing</span><span style="color:#009ee1">League</span>.com</strong>`;
const face=name=>data('image/webp','docs/prl-mail/cars/'+name+'-side.webp');
const pack=(model,num,label,tint,accent,rot,x,y)=>`<section style="--tint:${tint};--accent:${accent};left:${x}px;top:${y}px;transform:rotate(${rot}deg)">
<article><div class="hanger"></div><div class="stamp">${mark}</div>
<div class="slashes"></div><div class="series">POCKET SERIES</div>
<div class="no">${num}</div>
<div class="lid"><div class="well"><div class="shade"></div><img class="toy" src="${face(model)}"><div class="seal"></div></div></div>
<div class="name">${label}</div><div class="scale"></div>
</article></section>`;
await page.setContent(base+`<style>
body{background:radial-gradient(ellipse at 82% 55%,#e0e6f0,white 46%)}
section{position:absolute;width:143px;height:165px;filter:drop-shadow(.6px 1.4px .3px #778293) drop-shadow(2px 3px 1.6px #00143555) drop-shadow(5px 9px 5px #14244133);font:13px Race;color:white}
article{position:absolute;inset:0;border-radius:9px 9px 6px 6px;overflow:hidden;background:linear-gradient(120deg,#fff 10%,#f0f5ff 34%,#fff 50%,#d1dce9 100%);clip-path:path(evenodd,"M8 0H135Q143 0 143 8V159Q143 165 137 165H6Q0 165 0 159V8Q0 0 8 0Z M53 9H66Q71 -1 77 9H90A2.5 2.5 0 0 1 90 14H53A2.5 2.5 0 0 1 53 9Z")}
.hanger{position:absolute;top:8px;left:50px;width:43px;height:7px;border-radius:6px;box-shadow:0 1px 0 white,inset 0 1px 1px #3a4155}
.stamp{position:absolute;left:8px;top:20px}.stamp svg{width:72px;height:35px}
.slashes{position:absolute;inset:0;background:linear-gradient(129deg,transparent 0 35%,var(--accent) 35% 36.2%,white 36.2% 37.4%,var(--tint) 37.4% 40%,transparent 40%),linear-gradient(139deg,transparent 37%,#214370 37%,#051224 66%,#16294e);clip-path:polygon(73% 0,100% 0,100% 100%,0 100%,0 43%,50% 34%)}
.slashes:before{content:'';position:absolute;inset:0;background:repeating-conic-gradient(#ffffff25 0 25%,transparent 0 50%) 0 0/19px 19px;transform:skew(-22deg) translateX(30px);mask-image:linear-gradient(#000,transparent 63%)}
.slashes:after{content:'';position:absolute;inset:0;background:linear-gradient(167deg,transparent 34%,var(--accent) 34% 35%,white 35% 36%,var(--tint) 36% 67%,#082147 67% 71%,var(--accent) 71% 75%,transparent 75%)}
.no{position:absolute;right:9px;top:3px;font-size:28px;letter-spacing:-.8px;text-shadow:0 2px 3px #05234566}
.series{position:absolute;top:54px;left:7px;font-size:7.8px;letter-spacing:.6px;color:#0b2850;background:white;clip-path:polygon(0 0,100% 0,92% 100%,0 100%);padding:0 9px 2px 3px}
.lid{position:absolute;left:4px;right:4px;top:68px;height:75px;border-radius:13px;background:linear-gradient(155deg,#ffffffda,#ffffff33 27%,#081d4b52 58%,#ffffff66);border:1px solid #fff9;box-shadow:inset 0 0 2px #fff,0 1px 1px #001435ad}
.well{position:absolute;inset:3px 4px 5px 3px;border-radius:15px 19px 12px 12px;background:linear-gradient(170deg,#fffe,#f9fdff 44%,#d5e0e8 65%,#8d9cad 93%,#fff);box-shadow:1px 3px 3px #021524ab,inset 1px 0 2px #fff,inset 0 4px 5px #37507e9c}
.shade{position:absolute;bottom:6px;left:11px;width:103px;height:8px;border-radius:60%;background:#10244495;filter:blur(1.7px)}
.toy{position:absolute;left:1px;top:4px;width:123px;height:61px;object-fit:contain;filter:drop-shadow(1px 2px 1.35px #0e233b91)}
section:last-child .toy{top:6px}
.seal{position:absolute;inset:0;border-radius:inherit;background:linear-gradient(114deg,transparent 7%,#ffffffe6 9%,#fff2 12%,transparent 15% 50%,#ffffff09 51%,#ffffff5e 60%,#fff1 61%,transparent 63% 86%,#fffa 92%,#fff1 96%),linear-gradient(175deg,#fff7 0%,transparent 26% 76%,#ffffff40 88%,#fff9 92%,#fff1 97%);box-shadow:inset 2px 1px 1px white,inset -2px -1px 1px #fff,inset 0 -5px 2px #17375166,inset -4px 0 2px #33475b33}
.seal:before{content:'';position:absolute;inset:3px 5px 5px 4px;border-radius:12px;border-top:2px solid #ffffffe8;border-left:1px solid #fff;border-bottom:1px solid #fff9}
.name{position:absolute;left:10px;bottom:3px;text-transform:uppercase;letter-spacing:.35px}
.scale{position:absolute;right:10px;bottom:6px;width:21px;height:7px;background:repeating-conic-gradient(#ffffffab 0 25%,transparent 0 50%) 0 0/7px 7px;transform:skewX(-20deg)}
</style>`+pack('raptor','01','Badlands R','#039ae3','#ffbb00',-10,278,15)+pack('rosso','02','Rosso 40','#ec1027','#00aeee',8,422,13));
await page.evaluate(()=>document.fonts.ready);
await page.screenshot({path:'public/assets/prl/mail/pocket-series.png'});
await browser.close();
