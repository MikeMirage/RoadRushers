// Sin datos guardados, instrumentación de la escena ni accesos al juego internos.
import assert from 'node:assert/strict';
import {preview} from 'vite';
import {VEHICLES} from '../../src/game-catalog.js';
import {pocketTracks} from '../../src/pocket-gp.js';

const {chromium}=await import(process.env.PRL_PLAYWRIGHT||'playwright-core');
const live=process.argv.includes('--publicado'),base='/RoadRushers/';
const local=live?null:await preview({base,preview:{host:'127.0.0.1',port:53984,strictPort:true}});
const root=(live?'https://mikemirage.github.io':'http://127.0.0.1:53984')+base;
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
const errors=[];
const tracks=pocketTracks();
async function visit(path){
  const page=await browser.newPage({viewport:{width:393,height:852},hasTouch:true,isMobile:true});
  page.setDefaultTimeout(50000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',entry=>{
    if(entry.type()==='error'&&/shader|webgl/i.test(entry.text()))errors.push(entry.text().slice(0,400));
  });
  page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url());});
  const res=await page.goto(root+path,{waitUntil:'domcontentloaded'});
  assert.equal(res.status(),200,res.url());
  return page;
}
async function drive(page,track,launch=true){
  if(launch){
    const start=page.locator('body[data-state="ready"] #start-btn');
    await start.waitFor();
    const url=new URL(page.url());
    assert.equal(url.searchParams.get('track'),track.id);
    assert.equal(url.origin+url.pathname,root);
    assert.equal(await page.locator('#intro-title').textContent(),track.name);
    const v=VEHICLES.find(v=>v.model===url.searchParams.get('coche'));
    assert.equal(await page.locator('#intro-car strong').textContent(),v.name);
    await start.tap();
  }
  const pit=page.locator('body[data-state="running"] #pro-pit');
  const guide=page.getByRole('button',{name:'Omitir guía'});
  await pit.or(guide).first().waitFor();
  if(await guide.isVisible())await guide.tap();
  await pit.waitFor();
  assert.equal(await page.locator('#track-name').textContent(),track.name);
  const gp=new URL(page.url()).searchParams.get('play')==='race';
  assert.equal((await pit.textContent()).includes('0/1'),gp);
  const {x,width}=await pit.boundingBox();
  assert.ok(x>=0&&x+width<=page.viewportSize().width);
  await pit.tap();
  await page.locator('#pro-pit[aria-pressed="true"]').waitFor();
  await pit.tap();
  await page.locator('#pro-pit[aria-pressed="false"]').waitFor();
  console.log(track.name,'· salida y solicitud/cancelación de boxes',page.url());
  await page.close();
}
try{
  const menu=await visit('test/');
  const target=await menu.locator('a.gp-cover').evaluate(a=>a.href);
  assert.equal(target,root+'test/gp/');
  await menu.locator('a.gp-cover').tap();
  await menu.locator('#photo[src]').waitFor();
  assert.equal(await menu.locator('#routes button').count(),tracks.length);
  assert.equal(await menu.locator('#car option').count(),VEHICLES.length);
  assert.equal(await menu.locator('#car').inputValue(),'julia');
  assert.equal(await menu.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await menu.locator('#list').tap();
  const posters=await menu.locator('#routes img').evaluateAll(nodes=>Promise.all(nodes.map(async img=>{
    img.loading='eager';await img.decode();return img.naturalWidth;
  })));
  assert.ok(posters.every(w=>w===1200));
  await menu.locator('#close').tap();
  console.log('Menú táctil ·',posters.length,'pistas y',VEHICLES.length,'coches');
  await menu.locator('#start').tap();
  await drive(menu,tracks[0]);
  const race=await visit('test/gp/');
  await race.locator('#list').tap();
  await race.locator('#routes button').nth(1).tap();
  await race.locator('#car').selectOption('woking');
  await race.locator('input[value="race"]').tap();
  for(const [name,value] of [['ia','7'],['nivel','expert'],['clima','rain']]){
    await race.locator('select[name="'+name+'"]').selectOption(value);
  }
  await race.reload();
  await race.locator('#photo[src]').waitFor();
  assert.equal(await race.locator('#name').textContent(),tracks[1].name);
  assert.ok(await race.locator('input[value="race"]').isChecked());
  assert.match(await race.locator('#pit-rule').textContent(),/Una parada para todos/);
  await race.locator('#start').tap();
  await drive(race,tracks[1]);
  const dev=await visit('?abrir=developer&vista=libre');
  await dev.locator('.dev-pocket .prl-select-trigger').tap();
  await dev.getByRole('option',{name:/Cumbre Bruma/}).tap();
  assert.equal(await dev.locator('#pocket-track').inputValue(),tracks[2].id);
  assert.equal(await dev.locator('#pocket-track option').count(),tracks.length);
  assert.equal(await dev.locator('[data-dev-race="'+tracks[2].id+'"]').count(),2);
  await dev.locator('[data-dev-track="'+tracks[2].id+'"]').tap();
  await drive(dev,tracks[2],false);
  assert.deepEqual(errors,[]);
}finally{
  if(errors.length)console.error(errors.slice(0,8));
  await browser.close();
  await local?.close();
}
