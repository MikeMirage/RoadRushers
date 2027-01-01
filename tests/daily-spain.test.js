import test from 'node:test';
import assert from 'node:assert/strict';
import {spainAt} from '../web/daily/spain.js';
import data from '../web/daily/spain.json' with {type:'json'};

const at = (longitude, latitude, accuracy = 5) => spainAt({longitude,latitude,accuracy});

test('El Port y Pollença tienen distinto núcleo dentro del mismo municipio balear', () => {
  assert.deepEqual(at(3.0821476,39.9055154), {
    zones:{continent:'EU',eu:'EU',country:'ES',region:'R348981',city:'R347644',town:'N142778723'},
    labels:{continent:'Europa',eu:'Unión Europea',country:'España',region:'Illes Balears',
      city:'Pollença',town:'Port de Pollença'}
  });
  const centre = at(3.0157098,39.8792073);
  assert.equal(centre.zones.city,'R347644');
  assert.equal(centre.zones.town,'N30417672');
});

test('Capitales y núcleos de las cuatro islas principales', () => {
  for (const [x,y,city,town] of [
    [2.6500745,39.5695818,'R341321','N289643197'],
    [4.2662071,39.8894922,'R1809102','N272592937'],
    [1.430454,38.910072,'R347249','N308207026'],
    [1.428441,38.705403,'R2181768','N283457932']
  ]) {
    const {zones} = at(x,y);
    assert.equal(zones.city,city);
    assert.equal(zones.town,town);
  }
});

test('Sin municipio en la frontera entre Alcúdia y Pollença y sin núcleo con precisión insuficiente', () => {
  const edge = at(3.051748367,39.8487036);
  assert.equal(edge.zones.region,'R348981');
  assert.ok(!edge.zones.city && !edge.labels.town);
  const coarse = at(3.0157098,39.8792073,130);
  assert.equal(coarse.zones.city,'R347644');
  assert.ok(!coarse.zones.town);
});

test('El piloto se abstiene en el mar, fuera de Baleares y con lecturas inválidas', () => {
  for (const point of [[3.091,39.899],[-3.7038,40.4168],[NaN,39],[3.0157,39.879,0],[3,39,-5],[3,39,Infinity]]) {
    assert.deepEqual(at(...point),{zones:{}, labels:{}});
  }
});

test('Los puntos de población no cambian de municipio tras simplificar los límites', () => {
  assert.equal(new Set(data.municipalities.map(row=>row[0])).size,67);
  let hits = 0, count = 0;
  for (const [city,,,towns] of data.municipalities) {
    for (const [id,,x,y] of towns) {
      count++;
      const {zones} = at(x / 1e5,y / 1e5);
      if (zones.city) {
        assert.equal(zones.city,city);
        assert.equal(zones.town,id);
        hits++;
      } else assert.ok(!zones.town);
    }
  }
  assert.equal(count,384);
  assert.ok(hits >= 379);
});
