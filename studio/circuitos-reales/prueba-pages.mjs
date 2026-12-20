// Contra dist por defecto. --publicado usa solo las pantallas públicas de Pages.
import assert from 'node:assert/strict';
import {preview} from 'vite';
import {LOMBARDIA_ID as id,lombardia} from '../../src/lombardia.js';

const {chromium}=await import(process.env.PRL_PLAYWRIGHT||'playwright-core');
const live=process.argv.includes('--publicado');
const base='/RoadRushers/';
const local=live?null:await preview({base,preview:{host:'127.0.0.1',port:53985,strictPort:true}});
const root=(live?'https://mikemirage.github.io':'http://127.0.0.1:53985')+base;
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
const errors=[];
async function visit(path,touch=false){
  const page=await browser.newPage(touch?{viewport:{width:393,height:852},hasTouch:true,isMobile:true}:{});
  page.setDefaultTimeout(60000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url());});
  const res=await page.goto(root+path,{waitUntil:'domcontentloaded'});
  assert.equal(res.status(),200);
  return page;
}
const desktop=page=>page.frameLocator('iframe[title^="Pocket Racing League"]');
async function checkRunning(page,game=page){
  const running=game.locator('body[data-state="running"] #pro-pit');
  const guide=game.getByRole('button',{name:'Omitir guía'});
  await running.or(guide).first().waitFor();
  if(await guide.isVisible())await guide.click();
  await running.waitFor();
  assert.equal(await game.locator('#track-name').textContent(),lombardia.name);
  assert.match(await game.locator('#pro-pit span').textContent(),/^Punta [0-9]+ km.h$/);
  if(new URL(page.url()).searchParams.get('coche')==='julia'){
    // Salida normal, sin girar ni activar el piloto automático.
    await game.locator('#pro-pit span').filter({hasText:/^Punta 2[0-9]{2} km.h$/}).waitFor();
    assert.equal(await game.locator('#pro-pit strong').textContent(),'Daño 0 %');
    console.log('Salida desde parado ·',await game.locator('#pro-pit span').textContent());
  }
  const button=game.locator('#pro-pit');
  if(page.viewportSize().width===393)await button.tap();
  else await button.click();
  await game.locator('#pro-pit[aria-pressed="true"]').waitFor();
  await page.close();
}
try{
  const portal=await visit('test/');
  const links=await portal.locator('.pro-routes a').evaluateAll(nodes=>nodes.map(a=>a.href));
  assert.equal(links.length,4);
  for(const [i,mode] of ['practice','race','qualifying','quick'].entries()){
    const link=new URL(links[i]);
    assert.equal(link.searchParams.get('track'),id);
    assert.equal(link.searchParams.get('play'),mode);
    assert.equal(link.origin+link.pathname,root);
  }
  await portal.close();
  const quick=await visit(new URL(links[3]).search,true);
  await quick.locator('.race-photo .pro-brief').waitFor({state:'attached'});
  const picker=quick.locator('#club-setup.choosing-car [data-race-car]').first();
  if(await picker.isVisible())await picker.tap();
  await quick.locator('.race-photo .pro-brief').waitFor();
  assert.equal(await quick.locator('.race-photo h2').textContent(),lombardia.name);
  await quick.locator('[data-setup-next]:visible').tap();
  await checkRunning(quick);
  console.log('Juego principal · carrera rápida con confirmación y boxes');
  const dev=await visit('?abrir=developer');
  const card=desktop(dev).locator('[data-dev-track="'+id+'"]');
  await card.waitFor();
  assert.equal(await desktop(dev).locator('[data-dev-race="'+id+'"]').count(),2);
  await card.click();
  await checkRunning(dev,desktop(dev));
  console.log('Developer · acceso a práctica, carrera y clasificación');
  for(const link of [...links.slice(0,3),links[0]+'&coche=julia']){
    const page=await visit(new URL(link).search);
    const game=desktop(page);
    const start=game.locator('body[data-state="ready"] #start-btn');
    await start.waitFor();
    assert.equal(await game.locator('#intro-title').textContent(),lombardia.name);
    if(link.includes('coche=julia'))assert.equal(await game.locator('#intro-car strong').textContent(),'Júlia QV');
    await start.click();
    await checkRunning(page,game);
    console.log(link);
  }
  const mobile=await visit(new URL(links[0]).search+'&coche=julia',true);
  await mobile.locator('body[data-state="ready"] #start-btn').waitFor();
  assert.equal(await mobile.locator('#intro-car strong').textContent(),'Júlia QV');
  await mobile.locator('#start-btn').tap();
  await checkRunning(mobile);
  console.log('Júlia QV · móvil 393 × 852 con boxes');
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
  await local?.close();
}
