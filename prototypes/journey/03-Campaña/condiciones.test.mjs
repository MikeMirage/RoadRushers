import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import datos from './catalogo.json' with {type:'json'};
import map from './condiciones.json' with {type:'json'};

test('Los 23 rallies cubren el calendario. Distancia y firme provienen de Superficies.csv',()=>{
  const file=new URL('../04-Conducción/Superficies.csv',import.meta.url);
  const rows=readFileSync(file,'utf8').replaceAll('"','').trim().split(/\r?\n/).slice(1);
  assert.equal(rows.length,23);
  assert.deepEqual(Object.keys(map).sort(),Object.keys(datos.rallies).sort());
  for(const line of rows){
    const [id,,,,length,,surface,,...parts]=line.split(';');
    assert.equal(map[id].meters,Number(length));
    const count=parts.filter(p=>Number(p.replace(',','.'))>0).length;
    assert.equal(map[id].ground,count>1?'Mixta':surface);
    assert.ok(['Tramo','Circuito'].includes(map[id].route));
    assert.ok(['Despejado','Nieve','Lluvia','Niebla','Variable','Tormenta'].includes(map[id].weather));
    assert.ok(['Día','Tarde','Amanecer','Ocaso','Noche','Hora azul','Cambio'].includes(map[id].light));
    assert.match(map[id].note,/^(?:[^.]+\.)?$/);
  }
  assert.equal(Object.values(map).filter(t=>t.route==='Tramo').length,12);
  assert.equal(Object.values(map).filter(t=>t.ground==='Mixta').length,9);
  assert.equal(map['world-norway'].ground,'Asfalto');
  assert.equal(map['world-norway'].weather,'Nieve');
  assert.equal(map['sweden-skog'].route,'Circuito');
});

test('El momento de la escena y las transiciones locales prevalecen sobre el tiempo inicial',()=>{
  const entries={
    'norway-cascade':['Nieve','Cambio'],'norway-sunrise':['Despejado','Amanecer'],
    'fuji-lake':['Despejado','Amanecer'],'fuji-train':['Despejado','Hora azul'],'fuji-pass':['Lluvia','Día'],
    'sweden-skog':['Variable','Cambio'],'sweden-mill':['Variable','Ocaso'],
    'brasil-costa':['Variable','Cambio'],'brasil-quedas':['Lluvia','Día'],'brasil-lama':['Despejado','Día'],
    'iceland-aurora':['Despejado','Noche'],'iceland-valle':['Niebla','Día'],
    'mallorca-palma':['Variable','Día'],'mallorca-tramuntana':['Despejado','Tarde'],
    'mallorca-formentor':['Tormenta','Noche']
  };
  for(const [id,pair] of Object.entries(entries)){
    const {weather,light,note}=map[id];
    assert.deepEqual([weather,light],pair,id);
    if(light==='Cambio'||weather==='Variable'||weather==='Tormenta')assert.ok(note.length>0);
  }
});
