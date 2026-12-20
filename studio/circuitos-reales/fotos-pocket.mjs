// Fotos de las escenas reales. El acceso a la cámara existe solo en la página
// temporal de desarrollo. El juego compilado no contiene esta instrumentación.
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {pocketTracks} from '../../src/pocket-gp.js';
const {chromium}=await import(process.env.PRL_PLAYWRIGHT||'playwright-core');
const port=Number(process.env.PRL_PORT||5174);
const dir=process.env.PRL_CAPTURES||'public/assets/prl/pocket';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
let failed=0;
try{
  for(const course of pocketTracks()){
    const {slug}=course.pro.pocket;
    if(process.argv.length>2&&!process.argv.slice(2).includes(slug))continue;
    const page=await browser.newPage({viewport:{width:960,height:654}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,900));});
    await page.route('**/src/main.js*',async route=>{
      const response=await route.fetch();
      const read='\nwindow.photoGP=()=>({world,circuit,drive,race,settings});';
      await route.fulfill({response,body:await response.text()+read});
    });
    try{
      await page.goto('http://127.0.0.1:'+port+'/?vista=libre&play=quick&coche=julia&track='+course.id,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>document.body.dataset.state==='ready'||document.querySelector('#fatal-error:not(.hidden)'),null,{timeout:46000});
      const status=await page.evaluate(()=>({state:document.body.dataset.state,fatal:document.querySelector('#error-message')?.textContent}));
      if(status.state!=='ready')throw Error(status.fatal);
      await page.evaluate(async()=>{
        const {TestPilot}=await import('/src/test-pilot.js');
        const {race,circuit,drive,settings}=window.photoGP();
        const driver=new TestPilot(circuit);
        const target=circuit.config.pro.curves[0][0]-8;
        while(race.elapsed<14&&drive.distance<target){
          const weather=settings.weather;
          race.step(1/120,driver.input(1/120,drive,{race,weather}),'track',weather);
        }
      });
      await page.waitForTimeout(450);
      const result=await page.evaluate(async()=>{
        const {maskVehicle}=await import('/src/gameplay-motion.js');
        const {world:w,circuit:c,settings,race}=window.photoGP();
        const g=c.config.pro.pocket,hero=w.proVenue.backdrop.hero.position;
        const cam=w.camera.clone(),r=w.renderer;
        const front=c.config.pro.curves[0][0];
        maskVehicle(w.body,false);w.maskFleet(false);
        cam.aspect=1.5;cam.fov=50;cam.updateProjectionMatrix();
        const dir=['caleta','bruma','faro'].includes(g.slug)?-1:1;
        cam.position.set(14*dir,16,front-36);
        cam.lookAt((hero.x+17)/2,themeHeight(g.theme),front+16);
        function themeHeight(theme){return ['sakura','fair','rio','dunes'].includes(theme)?11:7;}
        w.scene.fog.near=95;w.scene.fog.far=320;
        const sun=w.sun,shadow=sun.shadow;
        sun.target.position.set(0,0,front+15);
        sun.position.set(-61,75,front-36);sun.target.updateMatrixWorld();
        Object.assign(shadow.camera,{left:-98,right:98,top:98,bottom:-98,near:1,far:300});
        shadow.camera.updateProjectionMatrix();shadow.intensity=.89;
        shadow.mapSize.set(2048,2048);shadow.map?.dispose();shadow.map=null;
        r.shadowMap.enabled=true;r.shadowMap.needsUpdate=true;
        r.setPixelRatio(1);r.setSize(1200,800,false);
        w.scene.traverse(obj=>{
          for(const m of Array.isArray(obj.material)?obj.material:[obj.material])if(m)m.needsUpdate=true;
        });
        w.hemisphere.intensity=1.77;w.sun.intensity=3.28;
        r.toneMappingExposure=1.10;
        r.render(w.scene,cam);
        return {name:settings.track.name,models:race.racers.map(r=>r.drive.vehicle.model),laps:race.lapCount,
          hero:hero.toArray().map(Math.round),calls:r.info.render.calls,faces:r.info.render.triangles,
          data:r.domElement.toDataURL('image/webp',.89)};
      });
      const {data,...rest}=result;
      assert.equal(result.name,course.name);
      assert.equal(result.laps,1);
      assert.ok(result.models.every(m=>m==='julia'));
      assert.ok(data.startsWith('data:image/webp'));
      assert.deepEqual(errors,[]);
      await writeFile(dir+'/'+slug+'.webp',Buffer.from(data.split(',')[1],'base64'));
      console.log(slug,rest.hero.join(','),rest.calls,rest.faces);
    }catch(e){
      failed++;
      console.error(slug,e.message.slice(0,260),errors.slice(0,2));
    }finally{await page.close()}
  }
}finally{await browser.close()}
assert.equal(failed,0);
