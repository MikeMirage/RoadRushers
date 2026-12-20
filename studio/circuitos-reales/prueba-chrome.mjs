// Solo para el servidor local de desarrollo. El perfil del navegador es temporal.
// Los accesores de prueba se añaden a la respuesta de Vite exclusivamente en esta
// página aislada. No se publican comandos de depuración ni se toca una partida real.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {LOMBARDIA_ID} from '../../src/lombardia.js';

const {chromium}=await import(process.env.PRL_PLAYWRIGHT||'playwright-core');
const port=Number(process.env.PRL_PORT||5174);
const url='http://127.0.0.1:'+port+'/?vista=libre';
const output=process.env.PRL_CAPTURES;
if(output)await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
const errors=[];
async function pageFor(mobile){
  const page=await browser.newPage({viewport:mobile?{width:393,height:852}:{width:1280,height:768},hasTouch:mobile});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,240));});
  await page.route('**/src/main.js*',async route=>{
    const response=await route.fetch();
    const access='\nwindow.prlQA={get car(){return drive},get circuit(){return circuit},get race(){return race},'+
      'get league(){return league},get report(){return activeReport},get world(){return world},prepareLeague,showHub};';
    await route.fulfill({response,body:(await response.text())+access});
  });
  return page;
}
const waitState=(page,state)=>page.waitForFunction(s=>document.body.dataset.state===s,state,{timeout:45000});
async function capture(page,name){
  if(!output)return;
  await page.waitForTimeout(450);
  const width=page.viewportSize().width;
  await page.screenshot({path:join(output,name+'-'+width+'.jpg'),quality:92});
}

// Sitúa el coche justo antes del punto de decisión. El daño y la posterior
// parada se resuelven con el mismo motor a 120 Hz que utiliza una salida normal.
async function approach(page,metres){
  await page.evaluate(m=>{
    const {car,circuit,world}=window.prlQA;
    const u=1+(circuit.config.pro.pit.entry-m)/circuit.length;
    car.reset(circuit,u,0);
    world.cameraReady=false;
    const t=circuit.at(u).tangent;
    car.speed=14;car.vx=t.x*14;car.vz=t.z*14;
    car.applyImpact({normalSpeed:16,strength:1,x:car.x+t.x,z:car.z+t.z});
  },metres);
}
async function runUntil(page,phase){
  const reached=await page.evaluate(goal=>{
    const {car,race}=window.prlQA;
    let ticks=0;
    while(car.pit.phase!==goal&&ticks++<9000&&!race.finished)race.step(1/120,{steer:0,brake:false});
    return car.pit.phase;
  },phase);
  assert.equal(reached,phase);
}

async function checkJulia(){
  const page=await pageFor(false);
  await page.goto(url+'&track='+LOMBARDIA_ID+'&play=practice&coche=julia',{waitUntil:'domcontentloaded'});
  await waitState(page,'ready');
  await page.keyboard.press('Enter');
  await waitState(page,'running');
  const result=await page.evaluate(async()=>{
    const {TestPilot}=await import('/src/test-pilot.js');
    const {car,circuit}=window.prlQA;
    const pilot=new TestPilot(circuit);
    let last=0,lap=0;
    for(let i=0;i<120*400;i++){
      const input=pilot.input(1/120,car);
      car.step(1/120,input.steer,'track','clear','normal',input.brake,input.throttle??1);
      const u=car.road.progress;
      if(last>.98&&u<.02)lap++;
      if(lap&&input.brake&&u>.04&&u<.09)break;
      last=u;
    }
    return {model:car.vehicle.model,top:car.proEngine?.powertrain.top,
      peak:Math.round(car.pit.peak*3.6),lap,hits:car.edgeHitId};
  });
  assert.equal(result.model,'julia');
  assert.equal(result.top,307);
  assert.equal(result.lap,1);
  assert.ok(result.peak>=240&&result.peak<250);
  assert.equal(result.hits,0);
  await page.getByText(/^Punta 24[0-9] km.h$/).waitFor({timeout:5000});
  await capture(page,'julia-recta');
  console.log('Práctica de Júlia QV',result);
  await page.close();
}

async function checkService(mobile){
  const page=await pageFor(mobile);
  await page.goto(url+'&track='+LOMBARDIA_ID+'&play=race&ia=3',{waitUntil:'domcontentloaded'});
  await waitState(page,'ready');
  await page.keyboard.press('Enter');
  await waitState(page,'running');
  assert.equal(await page.evaluate(()=>!!window.prlQA.world.proVenue),true);
  await capture(page,'parrilla');
  await approach(page,130);
  await page.getByText('¡Daño crítico!').waitFor({timeout:5000});
  if(mobile)await page.locator('#pro-pit').tap();
  else await page.keyboard.press('b');
  await page.waitForFunction(()=>window.prlQA.car.pit.requested);
  await runUntil(page,'service');
  await page.getByText('Reparando',{exact:true}).waitFor({timeout:5000});
  await capture(page,'boxes');
  await runUntil(page,'exit');
  await runUntil(page,'track');
  assert.deepEqual(await page.evaluate(()=>[window.prlQA.car.wear,window.prlQA.car.pit.stops]),[null,1]);
  await approach(page,3);
  await waitState(page,'finished');
  await page.getByRole('heading',{name:'Eliminado por daños'}).waitFor({timeout:5000});
  await capture(page,'eliminacion');
  await page.locator('[data-result=retry]').click();
  await page.waitForFunction(()=>window.prlQA.car.pit.phase==='track'&&!window.prlQA.car.wear);
  await page.close();
  console.log('Parada, eliminación y reintento correctos con '+(mobile?'pantalla táctil simulada':'teclado'));
}

async function checkSprint(){
  const page=await pageFor(true);
  await page.goto(url+'&track='+LOMBARDIA_ID+'&play=quick&coche=julia',{waitUntil:'domcontentloaded'});
  await waitState(page,'ready');
  const snapshot=()=>page.evaluate(()=>{
    const {league,car,race,circuit}=window.prlQA;
    return {circuit:circuit.config.id,model:car.vehicle.model,count:race.racers.length,laps:race.lapCount,
      credits:league.state.credits,xp:league.state.xp,run:league.state.run,pending:league.state.pending};
  });
  const before=await snapshot();
  assert.equal(before.circuit,LOMBARDIA_ID);
  assert.equal(before.model,'julia');
  assert.equal(before.count,4);
  assert.equal(before.laps,1);
  await page.locator('#start-btn').tap();
  await waitState(page,'running');
  const distance=await page.evaluate(async()=>{
    const {TestPilot}=await import('/src/test-pilot.js');
    const {car,race,circuit}=window.prlQA;
    const pilot=new TestPilot(circuit);
    while(race.elapsed<430&&!race.finished&&race.player.tracker.absolute<.998)
      race.step(1/120,pilot.input(1/120,car,{race}));
    return race.player.tracker.absolute;
  });
  assert.ok(distance>=.998);
  await waitState(page,'finished');
  assert.deepEqual(await snapshot(),before);
  assert.equal(await page.evaluate(()=>window.prlQA.report.lapTimes.length),1);
  await capture(page,'sprint');
  console.log('Sprint · cuatro coches y una vuelta sin modificar la progresión de rally');
  await page.close();
}

try{
  await checkJulia();
  await checkService(false);
  await checkService(true);
  await checkSprint();
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
}
