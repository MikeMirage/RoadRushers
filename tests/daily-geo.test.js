import test from 'node:test';
import assert from 'node:assert/strict';
import port from '../web/daily/zones.json' with {type:'json'};

// Public points on mapped roads. No actual player position is used.
const point = {longitude:3.0821476, latitude:39.9055154, accuracy:5};
const empty = {zones:{}, labels:{}};
function browser(t, request, isActive = true) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {configurable:true, value:{
    userActivation:{isActive}, geolocation:{getCurrentPosition:request}
  }});
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'navigator', descriptor);
    else delete globalThis.navigator;
  });
  t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected network request'));
}

test('Import is passive and a tap returns only matched zone IDs and labels', async t => {
  let calls = 0;
  browser(t, (ok, fail, options) => {
    calls++;
    assert.deepEqual(options, {enableHighAccuracy:true, maximumAge:0, timeout:12000});
    ok({coords:point});
  });
  const {locate} = await import('../web/daily/geo.js');
  assert.equal(calls, 0);
  assert.deepEqual(await locate(), {
    zones:{continent:'EU',eu:'EU',country:'ES',region:'R348981',town:'N142778723',street:'W50894046'},
    labels:{continent:'Europa',eu:'Unión Europea',country:'España',region:'Illes Balears',
      town:'Port de Pollença',street:'Passeig Saralegui'}
  });
  assert.equal(calls, 1);
});

test('Do not request the position outside a gesture', async t => {
  browser(t, () => assert.fail('Unexpected permission prompt'), false);
  const {locate} = await import('../web/daily/geo.js');
  await assert.rejects(locate(), /Toca/);
});

test('Browser errors do not leak the original message or coordinates', async t => {
  let code = 1;
  browser(t, (_, fail) => fail({code, message:JSON.stringify(point)}));
  const {locate} = await import('../web/daily/geo.js');
  await assert.rejects(locate(), {message:'Permiso de ubicación denegado.'});
  code = 3;
  await assert.rejects(locate(), {message:'Se agotó el tiempo para localizarte.'});
});

test('Precision, distance and competing streets narrow the options', async t => {
  let coords = {...point, accuracy:11};
  browser(t, ok => ok({coords}));
  const {locate} = await import('../web/daily/geo.js');
  assert.deepEqual(Object.keys((await locate()).zones), ['continent','eu','country','region','town']);
  coords = {...point, accuracy:100};
  assert.deepEqual(Object.keys((await locate()).zones), ['continent','eu','country','region']);
  // Intersection with carrer de Jafudà Cresques.
  coords = {longitude:3.0804936, latitude:39.9031824, accuracy:1};
  const {zones,labels} = await locate();
  assert.equal(zones.town, 'N142778723');
  assert.ok(!('street' in zones) && !('street' in labels));
  // Another OSM way of the same promenade.
  coords = {longitude:3.08209, latitude:39.9055281, accuracy:5};
  assert.equal((await locate()).zones.street, 'W50894046');
  coords = {longitude:3.095, latitude:39.899, accuracy:2};
  assert.ok(!('town' in (await locate()).zones));
});

test('No fallback for invalid readings, outside the extract or uncertainty crossing its edge', async t => {
  let coords;
  browser(t, ok => ok({coords}));
  const {locate} = await import('../web/daily/geo.js');
  for (const change of [{accuracy:0},{accuracy:-1},{accuracy:NaN},{longitude:Infinity},
    {longitude:2.65},{longitude:3.06504},{accuracy:5000}]) {
    coords = {...point, ...change};
    assert.deepEqual(await locate(), empty);
  }
});

test('Extract has unique named way identifiers and explicit ODbL attribution', () => {
  const ids = port.streets.map(s => s.id).filter(Boolean);
  assert.equal(ids.length, new Set(ids).size);
  assert.ok(ids.length > 100 && ids.every(id => /^W[1-9]\d{0,11}$/.test(id)));
  assert.match(port.attribution, /OpenStreetMap/);
  assert.match(port.license, /odbl/);
});
