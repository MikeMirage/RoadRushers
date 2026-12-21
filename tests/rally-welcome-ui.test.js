import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {renderRallyWelcome} from '../src/rally-welcome-ui.js';

const render=(step,overrides={})=>renderRallyWelcome(Object.freeze({
  step,carId:'fairwind',carName:'Silver S15',choices:['fairwind','borough'],rivalId:'borough',poleTime:26,trackId:'fuji-lake',trackName:'Japón · Lago espejo',
  credits:700,cards:12,level:1,place:1,points:8,grid:3,ready:true,...overrides
}));
const buttons=html=>[...html.matchAll(/<button type="button" data-welcome="(\w+)"[^>]*>/g)];
const actions=html=>buttons(html).map(([,key])=>key);
const enabled=(html,key)=>buttons(html).some(([tag,id])=>id===key&&!tag.includes('disabled'));

test('Welcome owns a single labelled surface and only declares the permitted actions',()=>{
  const play=['duel','grid','gift','cup1','cup2','open1','open2','open3','done'];
  for(const step of [...play,'upgrade','invite']){
    const html=render(step);
    assert.match(html,/^<section id="playground-form" class="rally-welcome .*aria-labelledby="rw-title">/);
    assert.match(html,/<h1 id="rw-title">/);
    assert.doesNotMatch(html,/<nav|<select|href=|onclick=|data-(?!welcome=)/);
    assert.deepEqual(actions(html),step==='duel'?['fairwind','borough','play']:step==='gift'?['reveal','play']:play.includes(step)?['play']:step==='upgrade'?['upgrade']:['enter','qualify','challenge']);
    assert.equal(buttons(html).length,html.match(/<button /g).length);
    assert.ok(buttons(render(step,{ready:false,canLeave:true})).every(([tag])=>tag.includes('disabled')));
    for(const [,src] of html.matchAll(/<img [^>]*src="([^"]+)"/g)){
      assert.ok(existsSync(src.startsWith('/')?'public'+src:new URL(src)),src);
    }
  }
});

test('the invitation groups NOVA.7, home league and rival car in a single grid button above the chosen loan',()=>{
  for(const [carId,carName,rivalId,rivalName,rivalScore,label] of [
    ['fairwind','Silver S15','borough','Borough K',248,'C 248'],
    ['borough','Borough K','fairwind','Silver S15',286,'B 286']
  ]){
    const vm={carId,carName,rivalId,rivalName,rivalScore,gridKey:'duel'};
    const html=render('duel',vm);
    assert.equal(html.match(/data-open-grid=/g)?.length,1);
    const card=html.match(/<button [^>]*data-open-grid="duel"[^]*?<\/button>/)?.[0];
    assert.match(card,/aria-haspopup="dialog"[^]*Ver parrilla[^]*prl-team[^]*>NOVA\.7<[^]*>Liga Club<[^]*rw-specs[^]*rw-rival[^]*grid-paint/);
    assert.ok(card.includes('>'+rivalName+'<')&&card.includes('>'+label+'<'));
    assert.doesNotMatch(card,/disabled|rw-car|prl-rank-icon/);
    assert.ok(html.indexOf('class="rw-car"')>html.indexOf(card)+card.length);
    assert.ok(html.includes('alt="'+carName+'"'));
    assert.deepEqual(actions(html),['fairwind','borough','play']);
    assert.match(render('duel',{...vm,ready:false}),/data-open-grid="duel"[^>]*disabled/);
  }
});

test('the duel previews both models and carries the choice through the gift, cup and workshop',()=>{
  for(const [carId,carName,rivalId,model,rival] of [
    ['fairwind','Silver S15','borough','s15','borough'],
    ['borough','Borough K','fairwind','borough','s15']
  ]){
    const loan={carId,carName,rivalId};
    const duel=render('duel',loan);
    assert.match(duel,new RegExp('rw-rival"[^]*?--body-mask:url\\([^)]*/'+rival+'/ataque-mask.webp'));
    assert.match(duel,new RegExp('grid-paint"[^]*?<img src="[^"]*/'+rival+'/ataque.webp'));
    assert.match(duel,new RegExp('rw-car" src="[^"]*/'+model+'/ataque-hd.webp'));
    assert.match(duel,new RegExp('hidden alt="" src="[^"]*/'+rival+'/ataque-hd.webp" decoding="async" fetchpriority="low"'));
    assert.equal(duel.match(/fetchpriority="high"/g)?.length,1);
    assert.doesNotMatch(render('grid',loan),/fetchpriority="low"/);
    assert.ok(duel.includes('data-welcome="'+carId+'" aria-pressed="true"'));
    assert.ok(duel.includes('data-welcome="'+rivalId+'" aria-pressed="false"'));
    assert.ok(duel.includes('Correr con '+carName));
    assert.match(duel,/P3 si ganas y en P6 si pierdes/);
    assert.doesNotMatch(duel,/Toca|pulsa|pantalla/);
    for(const [place,grid] of [[1,3],[2,6]]){
      const html=render('grid',{...loan,place,grid});
      assert.ok(html.includes('Sales en P'+grid));assert.match(html,/8 coches/);
      assert.ok(html.includes('cualquier posición para llevarte el '+carName));
    }
    for(const [step,angle] of Object.entries({cup1:'portada',cup2:'horquilla',upgrade:'recta',invite:'fuga',
      open1:'ataque',open2:'vertice',open3:'pole',done:'portada'})){
      const html=render(step,loan);
      assert.ok(html.includes(model+'/'+angle+'-hd.webp')&&html.includes(carName),step);
      assert.doesNotMatch(html,/kafer|Käffa/);
    }
    assert.doesNotMatch(render('gift',loan),/rw-confetti|rw-car|¡Coche desbloqueado!/);
    assert.ok(render('gift',loan).includes(carName));
    assert.match(render('gift',loan),/Ver mi coche/);
    assert.match(render('gift',loan),/Ir a la copa · Gratis/);
  }
});

test('Cup prize, engine price and deferral are distinct; both resources are required',()=>{
  for(const step of ['cup1','cup2']){
    const html=render(step);
    assert.match(html,step==='cup1'?/700 CR y 12 cartas/:/350 CR y 6 cartas/);
    assert.match(html,/cup-club.webp/);
    assert.ok(html.includes(step.at(-1)+'/2'));
  }
  const offer=render('upgrade');
  assert.match(offer,/Ir al taller<i class="coach-tap"/);
  assert.match(offer,/Motor Sport/);
  assert.match(offer,/primer motor es gratis/);
  assert.ok(enabled(offer,'upgrade'));
  for(const low of [{cards:11},{credits:199}]){
    const guided=render('upgrade',{...low,showProfile:true,canLeave:true});
    assert.ok(enabled(guided,'upgrade'));
    assert.equal(guided.match(/<button /g).length,1);
  }
});

test('Club Open has a single entry cost, optional events retire independently and rejoining is free',()=>{
  const invite=render('invite',{credits:300});
  assert.match(invite,/3 mangas.*4 coches/);
  assert.match(invite,/Inscribirme · 300 CR/);
  assert.match(invite,/tournament-mediterranean.webp/);
  assert.match(invite,/woking\/pole\.webp/);
  assert.ok(enabled(invite,'enter'));
  assert.ok(!enabled(render('invite',{credits:299}),'enter'));
  assert.deepEqual(actions(render('invite',{qualified:true})),['enter','challenge']);
  assert.deepEqual(actions(render('invite',{challengeDone:true})),['enter','qualify']);
  const paid=render('invite',{credits:0,qualified:true,challengeDone:true,paid:true,canLeave:true});
  assert.ok(enabled(paid,'enter'));
  assert.doesNotMatch(paid,/300 CR/);
  assert.deepEqual(actions(paid),['enter','home']);
  for(const step of ['open1','open2','open3']){
    const html=render(step,{credits:0,paid:true});
    assert.match(html,/8 puntos/);
    assert.match(html,step==='open1'?/Reanudar/:/Correr/);
    assert.doesNotMatch(html,/300 CR/);
    assert.ok(html.includes(step.at(-1)+'/3'));
  }
});

test('every paid Club Open heat can pause with a single secondary action and no new fee',()=>{
  for(const step of ['open1','open2','open3']){
    const open={paid:true,canLeave:true,credits:0,debut:28,points:step==='open1'?0:8};
    const html=render(step,open);
    assert.deepEqual(actions(html),['play','home']);
    assert.ok(enabled(html,'home'));
    assert.match(html,/data-welcome="home" class="rw-secondary rw-pause"/);
    assert.match(html,/Pausar el torneo/);
    assert.match(html,/Conservas la inscripción y los puntos/);
    assert.doesNotMatch(html,/300 CR|Explorar mi ruta|Dejarlo para más tarde/);
    assert.deepEqual(actions(render(step,{...open,canLeave:false})),['play']);
    assert.deepEqual(actions(render(step,{...open,paid:false})),['play']);
    assert.ok(!enabled(render(step,{...open,ready:false}),'home'));
  }
  assert.match(render('invite',{canLeave:true,debut:28}),/Explorar mi ruta/);
  assert.match(render('invite',{canLeave:true}),/Dejarlo para más tarde/);
  assert.doesNotMatch(render('done',{paid:true,canLeave:true}),/data-welcome="home"/);
});

test('owning the other starter retires unlock hints even with a stale target',()=>{
  const rival={rivalName:'Borough K',target:{id:'borough',need:10,count:8,finishes:1},targetFocused:true};
  assert.match(render('invite',rival),/cartas de Borough K por manga/);
  assert.match(render('open2',rival),/Cartas de Borough K/);
  assert.match(render('done',rival),/puedes completar sus cartas/);
  for(const step of ['invite','open1','open2','open3','done']){
    const html=render(step,{...rival,rivalOwned:true,paid:step!=='invite',canLeave:true});
    assert.doesNotMatch(html,/rw-target|rw-per-heat|<progress|puedes completar sus cartas|desbloquear/i);
    if(step.startsWith('open'))assert.deepEqual(actions(html),['play','home']);
  }
});

test('The real rally image is selected from local assets and text fields cannot inject actions',()=>{
  const input='<button data-welcome="upgrade">x</button>';
  const html=render('duel',{carName:input,message:input,trackName:input});
  assert.deepEqual(actions(html),['fairwind','borough','play']);
  assert.equal(html.match(/<button/g).length,3);
  assert.match(html,/role="status">&lt;button/);
  assert.match(html,/courses\/fuji-lake.webp/);
  assert.match(render('grid',{trackId:'sahara-cumbre'}),/courses\/world-sahara.webp/);
  assert.match(render('grid',{trackId:'sweden-skog'}),/courses\/sweden-skog.webp/);
  assert.doesNotMatch(render('duel',{trackId:'../unknown',trackName:'unknown'}),/courses\/|unknown/);
});
