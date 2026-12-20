import test from 'node:test';
import assert from 'node:assert/strict';
import {renderWeekRoute} from '../src/week-route-ui.js';

const stage={
  step:3,completed:2,name:'Estreno en Japón',progress:1,total:3,
  subtitle:'Termina 2 carreras con premio',reward:'Después · Duelo en la nieve',
  options:[
    {id:'today',label:'Reto de hoy',icon:'coin',hint:'+100 CR'},
    {id:'shop',label:'Ver motor',icon:'upgrade',hint:'8 cartas · 200 CR'}
  ]
};

test('the seven stage controls are read-only and independent from the race count',()=>{
  for(let step=1;step<=7;step++){
    const html=renderWeekRoute({...stage,step,completed:step-1});
    assert.equal((html.match(/data-week-stage=/g)||[]).length,7);
    assert.equal((html.match(/data-status="complete"/g)||[]).length,step-1);
    assert.equal((html.match(/data-status="current"/g)||[]).length,1);
    assert.ok(html.includes(`data-week-stage="${step}" data-status="current"`));
    assert.ok(html.includes(`Etapa ${step} de 7`));
    assert.match(html,/1 \/ 3/);
    assert.doesNotMatch(html,/data-pilot-go|pilot-launch/);
  }
});

test('at most two optional routes with safe identifiers, visible costs and icons',()=>{
  const extra={id:'sprint',label:'Otra',icon:'race'};
  const html=renderWeekRoute({...stage,options:[...stage.options,extra]});
  assert.equal((html.match(/<button/g)||[]).length,2);
  assert.match(html,/data-week-action="today"[\s\S]*garage-icon-coin[\s\S]*Reto de hoy[\s\S]*\+100 CR/);
  assert.match(html,/data-week-action="shop"[\s\S]*garage-icon-upgrade[\s\S]*Ver motor[\s\S]*8 cartas · 200 CR/);
  assert.doesNotMatch(html,/data-week-action="sprint"/);
  assert.equal(renderWeekRoute(null),'');
  assert.doesNotMatch(renderWeekRoute({...stage,options:[]}),/week-options|<button/);
});

test('the finish keeps the reward and clears the local counter',()=>{
  const html=renderWeekRoute({...stage,step:7,completed:7,done:true,options:[],reward:'Marca personal · 23,79 s'});
  assert.equal((html.match(/data-status="complete"/g)||[]).length,7);
  assert.match(html,/7 etapas completadas/);
  assert.match(html,/Marca personal · 23,79 s/);
  assert.doesNotMatch(html,/data-status="current"|1 \/ 3/);
});

test('names, notes, rewards and optional action data cannot introduce markup',()=>{
  const attack='<script>1</script>';
  const html=renderWeekRoute({...stage,name:attack,subtitle:attack,reward:attack,options:[
    {id:'" onclick="x',label:'Unsafe'},
    {id:'shop',label:attack,hint:attack,icon:attack}
  ]});
  assert.doesNotMatch(html,/onclick|<script>|Unsafe/);
  assert.equal((html.match(/&lt;script&gt;/g)||[]).length,5);
  assert.match(html,/data-week-action="shop"/);
});
