import {readFile,writeFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const local=k=>new URL(k,import.meta.url);
const js=await readFile(local('destinos.js'),'utf8');
const window={};
runInNewContext(js,{window});
const {prlDestino}=window;
const pistas=['world-sahara','world-norway','sweden-skog','fuji-pass','brasil-lama','iceland-lava','mallorca-palma'];
const fichas=[];
for(const pista of pistas){
  const svg=prlDestino(pista,256);
  const id=svg.match(/data-destino="([a-z]+)"/)[1];
  const nombre=svg.match(/aria-label="([^"]+)"/)[1];
  await writeFile(local(id+'.svg'),svg+'\n');
  fichas.push({id,nombre,pista});
}
const html=`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>PRL · Destinos de rally</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#e7f5ff;background:radial-gradient(100% 100% at 53% 0%,#123058,#071325);font:600 15px -apple-system,BlinkMacSystemFont,system-ui,sans-serif;min-height:100vh}
main{max-width:1260px;margin:auto;padding:36px 38px 44px}
header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #32608975;padding-bottom:24px}
h1{font:900 italic 34px/1 -apple-system,system-ui;letter-spacing:-.04em;margin:0;text-transform:uppercase}
b{font-weight:850;color:#86e5ff;font-size:13px;letter-spacing:.11em}
.grid{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;padding:42px 0 32px}
article{display:grid;justify-items:center;gap:18px;font-size:17px}
article svg{max-width:94%;height:auto;filter:drop-shadow(0 8px 6px #02081782)}
.row{display:grid;align-items:center;grid-template-columns:90px repeat(7,1fr);justify-items:center;background:#0e2543;margin-top:8px;padding:14px 0;border-radius:10px;font-size:15px}
.row.contraste{background:#ecf4fb;color:#0c2242}
@media(max-width:780px){main{padding:18px 14px}header{padding:18px 0}h1{font-size:22px}b{font-size:10px}.grid{display:flex;flex-wrap:wrap;justify-content:center;gap:24px 4px;padding:32px 0}article{width:calc(25% - 4px);font-size:13px;gap:10px}.row{grid-template-columns:repeat(7,1fr);font-size:12px;padding:10px 0;row-gap:8px}.row span{grid-column:1/-1}.row svg{max-width:100%;height:auto}}
</style><main><header><h1>Destinos de rally</h1><b>PRL · DIARIAS</b></header>
<div class="grid">${fichas.map(f=>'<article>'+prlDestino(f.pista,134)+f.nombre+'</article>').join('')}</div>
${[42,38,32].map(n=>'<div class="row '+(n===38?'contraste':'')+'"><span>'+n+' px</span>'+pistas.map(p=>prlDestino(p,n)).join('')+'</div>').join('')}
</main></html>`;
await writeFile(local('index.html'),html);
console.log(fichas.map(f=>f.nombre).join(' · '));
