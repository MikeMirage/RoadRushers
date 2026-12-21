import {runInNewContext} from 'node:vm';
import {readFile,writeFile} from 'node:fs/promises';
const local=k=>new URL(k,import.meta.url);
const window={};
runInNewContext(await readFile(local('patrocinadores.js'),'utf8'),{window});
const logos=[
  ['cup-club','Neumáticos','#e4e9bc','Club · Montaña · Rally Mundial'],
  ['cup-forest','Motor','#95ddc0','Bosque · Japón'],
  ['cup-mediterranean','Llantas','#a9cbe5','Lagos · Mundial'],
  ['cup-desert','Transmisión','#ffa59e','Desierto · Brasil · Club Open'],
  ['cup-winter','Frenos','#e8d54c','Invierno · Rally Internacional']
];
const html=`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>PRL · Patrocinadores de campaña</title><style>
*{box-sizing:border-box}body{margin:0;padding:26px;background:#071325;color:#e7f5ff;font:600 14px/1.3 system-ui}main{max-width:900px;margin:auto}
header{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:12px 0 24px}
h1{font:900 italic 26px/1 system-ui;letter-spacing:-.04em;text-transform:uppercase;margin:0}
b{font-size:11px;font-weight:850;letter-spacing:.08em;color:#9be7ff}
section{display:grid;grid-template-columns:minmax(275px,1fr) 168px 168px 168px;align-items:center;gap:0;padding-bottom:8px}
article{height:112px;background:#102747;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:8px}
section>:first-child{border-radius:9px 0 0 9px;padding-inline:18px;color:var(--brand);align-items:start}
section>:last-child{border-radius:0 9px 9px 0}
section>:first-child svg{height:auto;width:198px}
section>:nth-child(2){background:#162e53;color:#fff}section>:nth-child(3){background:#f5f8fc;color:#102342}
section>:nth-child(4){background:#0a1a30;color:var(--brand)}
p{margin:0;font-size:12px;color:#a3bbda;font-weight:500}small{font:500 11px system-ui;opacity:.79}
@media(max-width:790px){body{padding:15px}header{gap:8px}h1{font-size:19px}b{font-size:9px}
section{grid-template-columns:repeat(3,1fr);padding-bottom:11px}
article{height:62px;gap:5px}
article svg{width:var(--size,100px);max-width:94%;height:auto}
section>:first-child{grid-column:1/-1;height:auto;padding:14px 12px;gap:4px;border-radius:9px 9px 0 0}
section>:first-child svg{width:138px}section>:nth-child(2){border-radius:0 0 0 9px}section>:last-child{border-radius:0 0 9px 0}p{font-size:11px}}
</style><main><header><h1>Patrocinadores</h1><b>PRL · CAMPAÑA</b></header>`;
let h=html;
for(const [id,categoria,color,eventos] of logos){
 const svg=window.prlPatrocinador(id);
 const nombre=svg.match(/data-marca="([a-z]+)"/)[1];
 await writeFile(local('patrocinador-'+nombre+'.svg'),svg+'\n');
 h+='<section style="--brand:'+color+'"><article>'+svg+'<p>'+categoria+' · '+eventos+'</p></article>';
 for(const w of [90,100,110]){
  const alto=Math.round(w*.22);
  h+='<article style="--size:'+w+'px">'+svg.replace('width="100" height="22"','width="'+w+'" height="'+alto+'"')+'<small>'+w+' × '+alto+' px</small></article>';
 }
 h+='</section>';
}
await writeFile(local('Patrocinadores.html'),h+'</main></html>');
