import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {VEHICLES} from '../src/game-catalog.js';
import {useWorkshopStorage} from '../src/test-profile.js';
import {workshopLiveryThumb} from '../src/workshop-thumbs.js';
import {carPhoto,dailyAngle,eventAngle,factoryShot,gridMask,heroModels,poses} from '../src/car-shots.js';
import {EVENTS,League,raceSeed} from '../src/league.js';
import {gridPilots} from '../src/race-grid.js';
import {resolvePlayground} from '../src/playground.js';
import {renderLeague} from '../src/league-ui.js';
import {gridBanners} from '../src/grid-banners.js';

const file=path=>new URL('../public'+path,import.meta.url);
function checkPhoto(src,w=328,h=198){
  const bytes=readFileSync(file(src));
  assert.equal(bytes.toString('ascii',8,16),'WEBPVP8X',src);
  assert.ok(bytes[20]&16,'transparent '+src);
  assert.equal(bytes.readUIntLE(24,3)+1,w,src);
  assert.equal(bytes.readUIntLE(27,3)+1,h,src);
}

test('each chassis has eight transparent shots, six matching paint masks and the required hero images',()=>{
  assert.equal(Object.keys(poses).length,8);
  const photos=new Set();
  for(const {id,model} of VEHICLES){
    for(const angle of Object.keys(poses)){
      const src=factoryShot(id,angle);
      assert.ok(src.endsWith('/'+model+'/'+angle+'.webp'));
      assert.ok(!photos.has(src));photos.add(src);
      checkPhoto(src);
      if(heroModels.includes(id))checkPhoto(src.replace('.webp','-hd.webp'),902,545);
    }
    for(const angle of ['portada','ataque'])checkPhoto(gridMask(id,angle));
    for(const angle of ['horquilla','fuga','salida','pole'])checkPhoto(gridMask(id,angle),164,99);
  }
  assert.equal(photos.size,VEHICLES.length*8);
  assert.equal(factoryShot('parisienne'),factoryShot('borough'));
  assert.throws(()=>gridMask('borough','recta'),RangeError);
});

test('events keep the angle on detail and use local scenery, including the shared desert panorama',()=>{
  const league=new League({getItem(){return null;},setItem(){}});
  const before=JSON.stringify(league.state);
  const angles=new Set();
  for(const e of EVENTS.filter(e=>e.kind!=='duel')){
    const page=e.kind==='challenge'?'chrono':'events';
    const row=renderLeague({league,page}).split('data-league-event="'+e.id+'"')[1].split('</button>')[0];
    const detail=renderLeague({league,page,selection:e.id});
    const angle=eventAngle(e);angles.add(angle);
    for(const view of [row,detail]){
      assert.match(view,new RegExp('data-angle="'+angle+'"'));
      const expected=e.kind==='cup'?2:e.kind==='tournament'?3:1;
      assert.ok(view.includes('data-cars="'+expected+'"'),e.id);
      assert.equal((view.match(/class="event-rival /g)||[]).length,expected-1,e.id);
      const src=view.match(/class="event-machine" src="([^"]+)"/)?.[1];
      assert.ok(src?.endsWith('/'+angle+'.webp'),e.id);
      assert.ok(existsSync(file(src)));
      const background=view.match(/class="event-scenery" src="([^"]+)"/)?.[1];
      assert.ok(background&&existsSync(file(background)),e.id);
      if(e.loaner)assert.equal(src,factoryShot(e.loaner,angle));
    }
  }
  assert.equal(angles.size,8);
  assert.equal(dailyAngle('fuji-train'),'recta');
  assert.equal(JSON.stringify(league.state),before);
});

test('a saved entry uses the actual car and stage for the row and the expanded banner',()=>{
  const league=new League({getItem:()=>null,setItem(){}});
  league.state.run={eventId:'club',vehicleId:'borough',stage:1,paid:true,qualifying:false};
  for(const selection of [null,'club']){
    const view=renderLeague({league,page:'events',selection});
    assert.ok(view.includes('/shots/borough/portada.webp'));
    assert.ok(view.includes('/courses/sweden-mill.webp'));
  }
});

test('cup companions use the actual grid chassis and driver colour without entering the race',()=>{
  const league=new League({getItem:()=>null,setItem(){}});
  const s=league.state,e=league.event('club');
  for(const run of [null,{eventId:e.id,vehicleId:'coda',stage:1,seed:484,paid:true}]){
    s.run=run;
    const before=JSON.stringify(s);
    const preview=renderLeague({league,page:'events',selection:e.id});
    const prepared=resolvePlayground({mode:'race',vehicleId:'coda',trackId:e.tracks[run?.stage||0],carCategory:e.category,count:4},undefined,s);
    const grid=gridPilots(prepared,s,{seed:raceSeed(s,e,run)});
    const rival=grid.find(r=>!r.isPlayer&&r.id!=='coda')||grid.find(r=>!r.isPlayer);
    assert.ok(preview.includes('--team-paint:'+rival.paint+";--team-mask:url('"+gridMask(rival.id,'portada')+"')"));
    assert.ok(preview.includes(factoryShot(rival.id,'portada')));
    assert.equal(JSON.stringify(s),before);
  }
});

test('solo qualifying, a tournament grid and the parked one-make Open each show their own field',()=>{
  const league=new League({getItem:()=>null,setItem(){}});
  const s=league.state;
  const show=()=>renderLeague({league,page:'events',selection:'club-open'});
  s.run={eventId:'club-open',vehicleId:'coda',stage:0,qualifying:true,paid:true};
  assert.match(show(),/data-cars="1"/);
  assert.doesNotMatch(show(),/event-rival/);
  s.run.qualifying=false;
  assert.match(show(),/data-cars="3"/);
  s.run=null;
  s.welcome={paid:true,step:'open2',starter:'fairwind',parked:true};
  const card=renderLeague({league,page:'events'}).split('class="event-art"')[1].split('</i>')[0];
  assert.ok(card.includes('/courses/fuji-train.webp'));
  assert.equal(card.split(factoryShot('fairwind','ataque')).length-1,3);
  assert.equal(new Set(card.match(/--team-paint:#[a-f0-9]+/g)).size,2);
});

test('personal liveries remain a fallback, loans and opponents never inherit the save',t=>{
  useWorkshopStorage({getItem:key=>key==='prl.p2.garage.1.neun'?JSON.stringify({model:'c992',skin:'c992-racing-vektor'}):null});
  t.after(()=>useWorkshopStorage(null));
  const owner=carPhoto('neun','fuga');
  assert.match(owner,/data-studio-car="neun" data-studio-angle="fuga"/);
  assert.ok(!owner.includes(workshopLiveryThumb('c992',0,'meta')));
  assert.equal(carPhoto('neun','fuga',true),'src="'+factoryShot('neun','fuga')+'"');
  const rivals=[{id:'neun',slot:1,score:300,paint:'#ff2255'},{id:'neun',slot:2,score:300,isPlayer:true,borrowed:true}];
  for(const versus of [true,false]){
    const html=gridBanners(rivals,{versus});
    const angle=versus?'ataque':'portada';
    assert.ok(html.includes(gridMask('neun',angle)));
    assert.equal(html.split(factoryShot('neun',angle)).length-1,2);
    assert.doesNotMatch(html,/data-studio-car|workshop-thumbs/);
  }
});
