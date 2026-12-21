import fs from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {integrarResultados} from './integrar.mjs';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const {chromium}=createRequire(process.env.PRL_PLAYWRIGHT||import.meta.url)('playwright');
const versionB=process.argv.includes('--b');
let html=fs.readFileSync(versionB?'../11-Carrera/index.html':'../01-Interfaz/index.html','utf8');
if(html.includes('/* PRL-RESULTADOS */')){
 html=html.replace(/\/\* PRL-RESULTADOS \*\/[\s\S]*?(?=function settle\()/,()=> '/* PRL-RESULTADOS */\n'+fs.readFileSync('resultados.js','utf8')+'\n'+fs.readFileSync('adaptador.js','utf8')+'\n');
 html=html.replace(/\/\* Resultados · área independiente[^]*?(?=<\/style>)/,()=>fs.readFileSync('resultados.css','utf8')+'\n');
}
if(!html.includes('window.prlPremio='))html=html.replace('function settle(',()=>fs.readFileSync('../14-Pase/arte/arte.js','utf8')+'\nfunction settle(');
html=integrarResultados(html);
new Function(html.split('<script>')[1].split('</script>')[0]);
if(process.argv.includes('--check'))process.exit(0);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-background-networking','--enable-unsafe-swiftshader']});
const errors=[];
async function check(w,h){
 const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:true,isMobile:true,reducedMotion:w===320?'reduce':'no-preference'});
 page.on('pageerror',err=>errors.push(String(err)));
 page.on('console',m=>{if(m.type()==='error')console.error('Chrome',m.text().slice(0,300))});
 await page.route('**/*',route=>route.fulfill({contentType:'text/html;charset=utf-8',body:html}));
 page.setDefaultTimeout(4000);
 const tap=async sel=>page.locator(sel).first().click();
 const action=id=>tap('button[data-do="'+id+'"]');
 const rr=id=>tap('button[data-resultado="'+id+'"]');
 const state=()=>page.evaluate(()=>JSON.parse(storage().getItem(key)));
 const progress=async expected=>{const actual=await page.evaluate(()=>document.getElementById('prl-resultado')?.dataset.resultStage);assert.equal(actual,expected)};
 const shot=async id=>{await page.waitForTimeout(id==='Manga'&&w===390?1250:175);await page.evaluate(()=>{for(const a of document.querySelector('#prl-resultado').getAnimations({subtree:true}))if(a.effect.getTiming().iterations!==Infinity)a.finish()});
   const sizes=await page.evaluate(()=>[...document.querySelectorAll('#prl-resultado .rr-visor,#prl-resultado .rr-pagina')].map(o=>[o.clientWidth,o.scrollWidth,o.clientHeight,o.scrollHeight]));
   assert(!sizes.some(([w,sw,h,sh])=>sw>w+1||sh>h+1),'Desborde '+id+' '+w+' '+JSON.stringify(sizes));
   await page.waitForTimeout(80);
   if(!versionB)await page.screenshot({path:id+'-'+w+'.png'})};
 const run=async(k,res='')=>{await action('race:'+k);await action('run:'+k+(res&&res!==1?':'+res:''));await progress('resultado')};
 if(process.argv.includes('--vistas')){
   for(const [vista,picio,rank,diff] of [['etapa','Manga',2,0],['podio','DesempateSegundo',2,1197],['victoria','DesempateVictoria',1,1093]]){
     await page.goto('http://localhost/?vista='+vista);
     await progress('resultado');
     const record=(await state()).resultadosPendientes[0];
     assert.equal(record.rank,rank);
     assert.equal(record.tie?.time||0,diff);
     await shot(picio);
     if(vista==='etapa'){
       assert.equal(await page.locator('.rr-premio-arte').evaluate(el=>getComputedStyle(el).opacity),'1');
       await rr('continuar');await shot('Proxima');await rr('siguiente');
       assert.equal(await page.locator('.stage-summary').count(),1);
     }
   }
   await page.close();console.log('Enlaces directos OK',w,versionB?'B':'A');return;
 }
 await page.goto('http://localhost/?vista=paddock#copas');
 for(const [second,last,rank,edge] of [[1,4,2,1197],[4,1,1,1093]]){
    await page.evaluate(()=>{s=seedState();cycle.boot(s);save();go('copas')});
    await run('copas',second);await rr('saltar');await run('copas',last);
    await shot(rank===2?'DesempateSegundo':'DesempateVictoria');
    const res=(await state()).resultadosPendientes[0];
    assert.equal(res.rank,rank);assert.equal(res.tie.time,edge);
    assert.equal(res.tie.points,26);assert.equal(res.tie.opponent,'NOVA.7');
    assert.equal(await page.locator('.rr-podio time').count(),3);
    assert((await page.locator('.rr-motivo').textContent()).includes((edge/1000).toFixed(3).replace('.',',')));
    if(rank===1){
       await rr('continuar');await rr('continuar');await rr('continuar');
       const saved=await state();await rr('siguiente');
       assert.equal((await state()).cr,saved.cr);assert.equal((await state()).copas,null);
       assert.equal(await page.evaluate(()=>idx.copas),1);
    }else await rr('saltar');
 }
 if(process.argv.includes('--solo-podio')){await page.close();console.log('Dos desempates y vista previa de la siguiente copa a '+w+' px OK');return}
 await page.evaluate(()=>{s=seedState();cycle.boot(s);save();go('copas')});
 await run('copas','2');await shot('Manga');
 const base=await state();
 await page.reload();await progress('resultado');assert.deepEqual(await state(),base);
 assert.equal(await page.locator('.rr-hito').count(),3);
 assert.equal(await page.locator('.rr-meta-hecha').count(),2);
 assert.equal(await page.locator('.rr-proximo-premio h2').textContent(),'Borough K');
 await rr('continuar');await progress('xp');await shot('Proxima');
 await rr('siguiente');assert.equal(await page.locator('#modal .stage-summary').count(),1);
 assert.equal((await state()).cr,base.cr);assert.equal((await state()).raced,base.raced);
 await action('close');
 await run('copas','3');await shot('Copa');
 await rr('continuar');await progress('premios');await page.waitForTimeout(w===320?20:1380);await shot('Obtenido');
 await rr('continuar');await progress('coche');
 if(w!==320&&!versionB){await page.waitForTimeout(660);await page.screenshot({path:'Logo-'+w+'.png'})}
 await shot('Coche');
 const final=await state();assert(final.owned.includes('borough'));assert.equal(final.resultadosPendientes[0].modelos[0],'borough');
 await rr('inicio');await page.reload();assert(!(await page.locator('#prl-resultado').isVisible()));
 await tap('.prl-pendiente');await progress('coche');await rr('continuar');await progress('xp');await shot('Progreso');await rr('continuar');
 assert.equal(await page.locator('.event-panel[data-event-state="finished"]').count(),1);
 assert.equal((await state()).cr,final.cr);
 await page.evaluate(()=>go('torneos'));await run('torneos','out');await shot('Eliminado');await rr('saltar');
 await page.evaluate(()=>go('diarias'));
 for(let i=0;i<5;i++){
   await action('daily:'+i);await action('complete:'+i);
   await progress('resultado');
   if(!i){
    await shot('Duelo');await rr('continuar');await rr('continuar');await shot('ProximaDiaria');await rr('siguiente');
    assert.equal(await page.locator('#modal [data-do="complete:1"]').count(),1);
    await action('close');continue;
   }
   if(i===3){await shot('CuartaDiaria');assert.equal(await page.locator('.rr-hito').count(),5)}
   if(i<4){await rr('saltar');continue}
   await shot('Tanda');
   const p=await state();assert.equal(p.envelopes.length,1);assert(!p.envelopes[0].opened);
   await rr('inicio');await page.reload();await tap('.prl-pendiente');await rr('continuar');await progress('premios');
   const q=await state();assert(q.envelopes[0].opened);await page.reload();await progress('premios');
   assert.deepEqual(await state(),q);await page.waitForTimeout(w===320?10:1400);await shot('Sobre');await rr('saltar');
   assert.deepEqual((await state()).cardsByCar,q.cardsByCar);
 }
 await action('renew');await page.evaluate(()=>doAction('free'));
 const receipt=await page.locator('button[data-do="recover"]').getAttribute('data-attempt');
 await action('recover');await progress('resultado');await shot('Libre');await rr('saltar');
 const st=await state();await page.evaluate(token=>doAction('recover',token),receipt);assert.deepEqual(await state(),st);
 await page.evaluate(()=>{go('torneos');doAction('join:torneos:0')});
 await run('torneos','fail');await shot('Corte');
 assert.equal(await page.locator('.rr-fallo').count(),1);
 await rr('continuar');await rr('siguiente');assert.equal(await page.locator('#modal .stage-summary').count(),1);
 await action('close');await run('torneos','pass');await shot('Clasificado');await rr('saltar');
 await run('torneos');await shot('Semifinal');await rr('continuar');await shot('FinalTorneo');await rr('siguiente');
 assert.equal(await page.locator('#modal .stage-summary').count(),1);await action('close');
 await run('torneos');await shot('Victoria');await rr('continuar');await progress('premios');await rr('continuar');await progress('xp');await shot('Ascenso');await rr('continuar');
 assert.equal((await state()).resultadosPendientes.length,0);
 await page.close();
 console.log(w+' × '+h+' · copas, corte, semi, final, diaria, libre, apertura, reintentos y reanudación OK.');
}
async function repetir(){
 const page=await browser.newPage({viewport:{width:440,height:920},reducedMotion:'reduce'});
 page.on('pageerror',e=>errors.push(String(e)));
 await page.route('**/*',route=>route.fulfill({contentType:'text/html;charset=utf-8',body:html}));
 await page.goto('http://localhost/#copas');
 const facts=await page.evaluate(()=>{
  const act=ac=>screenButton(ac).click(),screenButton=ac=>document.querySelector('[data-resultado="'+ac+'"]');
  const all=()=>JSON.stringify(s);
  const receipt=()=>s.resultadosPendientes?.[0];
  const equal=(a,b,label)=>{if(a!==b)throw Error(label+' '+a+' ≠ '+b)};
  const stored=()=>storage().getItem(key);
  const run=()=>doAction('run:copas',panelVM('copas').token);
  const lock=fn=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('Error de cuota simulado')};
    try{fn()}finally{Storage.prototype.setItem=set}};
  const before=all();
  lock(run);
  equal(all(),before,'restaura antes de cobro');hide();
  s.owned.push('borough');s.cardsByCar.borough=3;save();
  run();act('saltar');run();
  equal(receipt().modelos.length,0,'coche ya adquirido');
  equal(cardsFor('borough'),3+models.borough.cards,'cartas preexistentes');
  const primera=cardsFor('borough');
  act('saltar');go('copas');doAction('join:copas:0');
  for(let i=0;i<3;i++){run();act('saltar')}
  equal(cardsFor('borough'),primera,'copa repetida');
  go('diarias');
  s.dones=[0,1,2,3];
  const pack=pdOffer('small'),pool=pdQuote(pack).pool;
  const car=pool.find(id=>!s.owned.includes(id));
  s.cardsByCar[car]=models[car].cards-1;
  const pos=pool.indexOf(car),rand=Math.random;
  Math.random=()=>(pos+.25)/pool.length;
  const a=resultadosPRL.intento(4);
  doAction('complete:4',a);
  const initial=stored();
  lock(()=>act('continuar'));
  equal(stored(),initial,'cupón sin cobrar');
  equal(s.envelopes[0].opened,undefined,'apertura revertida');
  act('saltar');Math.random=rand;
  equal(s.envelopes[0].opened.cars[0],car,'automática y dirigida');
  equal(s.owned.filter(id=>id===car).length,1,'un coche');
  equal(cardsFor(car),pack.each-1,'sobrantes');
  const after=stored();
  doAction('complete:4',a);doAction('pack:'+s.envelopes[0].id);
  equal(stored(),after,'sin cobro duplicado');
  const qty=cardsFor(car);
  doAction('renew');
  doAction('complete:0',resultadosPRL.intento(0));act('inicio');
  doAction('complete:1',resultadosPRL.intento(1));act('inicio');
  equal(s.resultadosPendientes.length,2,'dos pendientes');
  document.querySelector('.prl-pendiente').click();act('saltar');go('inicio');document.querySelector('.prl-pendiente').click();act('saltar');
  equal(s.resultadosPendientes.length,0,'cola vaciada');
  return {car,qty,primera};
 });
 console.log('Prueba adicional a 440 px, dos fallos de cuota simulados, otra victoria, descarte de intentos repetidos, saldo de cartas y cola pendientes.',facts);
 await page.close();
}
try{await Promise.all([check(320,568),check(390,844),repetir()]);assert.deepEqual(errors,[])}finally{if(errors.length)console.log(errors);await browser.close()}
