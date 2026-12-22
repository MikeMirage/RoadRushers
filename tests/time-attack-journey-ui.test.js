import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { TIME_ATTACK_EVENTS } from '../src/time-attack-catalog.js';
import { deriveTimeAttackJourney } from '../src/time-attack-journey.js';
import { renderJourneyHub, renderJourneyNavigation } from '../src/time-attack-journey-ui.js';

const events = TIME_ATTACK_EVENTS;
const recordsAt = (offset = 1, medal = 'bronze') => Object.fromEntries(events.map(event => [event.id, {bestTime: event.medals[medal] + offset}]));
function render(records = {}, options = {}) {
  const journey = deriveTimeAttackJourney({events, records});
  return renderJourneyHub({events, records, journey, ...options});
}
const launchIds = html => [...html.matchAll(/data-time-attack-launch="([^"]+)"/g)].map(match => match[1]);

test('career has one recommended launch independent of the freely selected course', () => {
  const html = render({}, {selectedId: events.at(-1).id});
  assert.deepEqual(launchIds(html), [events[0].id]);
  assert.match(html, /Termina una vuelta válida/);
  assert.match(html, /Gana la pintura Coral/);
  assert.equal((html.match(/data-time-attack-select=/g)||[]).length,6);
  assert.equal((html.match(/data-racing-paint=/g)||[]).length,7);
  assert.match(html, /Debutante/);
  assert.match(html, /Progreso hacia Escuela" value="0" max="3"/);
  assert.ok(html.indexOf('Gana la pintura Coral') < html.indexOf('data-time-attack-launch='));
  assert.ok(html.indexOf('data-time-attack-launch=') < html.indexOf('journey-route-title'));
  assert.doesNotMatch(html, /data-journey-navigation|data-league-page|\bCR\b|desbloquea.*coche/i);
});

test('the prize shows remaining tracks and the rank shows records already achieved', () => {
  const records = {[events[0].id]: {bestTime: 93.49}};
  const html = render(records);
  assert.match(html, /2 pistas para ganar Turquesa/);
  assert.match(html, /Progreso hacia Escuela" value="1" max="3"/);
  records[events[2].id] = {bestTime: 60};
  assert.match(render(records), /1 pista para ganar Turquesa/);
  records[events[1].id] = {bestTime: 50};
  assert.match(render(records), /3 pistas para ganar Lima/);
});

test('valid existing progress selects the next chapter without requesting old achievements again', () => {
  const records = Object.fromEntries(events.slice(0, 3).map(event => [event.id, {bestTime: event.medals.bronze + 5}]));
  const html = render(records);
  assert.deepEqual(launchIds(html), [events[3].id]);
  assert.match(html, /Costa · 1 VUELTA/);
  assert.match(html, /Progreso hacia Explorador" value="3" max="6"/);
  assert.match(html, /is-earned[\s\S]*Escuela/);
  assert.match(html, /Termina una vuelta válida/);
});

test('medal and completed-career targets describe real rewards and existing tracks', () => {
  const bronze = render(recordsAt());
  assert.match(bronze, /Consigue bronce/);
  assert.match(bronze, /0:42.00 o menos/);
  assert.match(bronze, /6 medallas para ganar Violeta/);
  assert.doesNotMatch(bronze, /Tu primera marca/);
  const complete = render(recordsAt(-1, 'gold'));
  assert.match(complete, /Ruta de oro completada/);
  assert.match(complete, /RETO OPCIONAL/);
  assert.match(complete, /Supera tu mejor marca/);
  assert.match(complete, /Tu referencia: 0:22.00/);
  assert.deepEqual(launchIds(complete), [events[0].id]);
  assert.doesNotMatch(complete, /Progreso hacia|desbloque|capítulo 3/i);
});

test('track selection keeps every course actionable and shows the selected course objective', () => {
  const html = render({}, {view: 'tracks', selectedId: events.at(-1).id});
  assert.deepEqual(launchIds(html), [events.at(-1).id]);
  const selectors = [...html.matchAll(/<button[^>]*data-time-attack-select="([^"]+)"[^>]*>/g)];
  assert.deepEqual(selectors.map(match => match[1]), events.map(event => event.id));
  assert.equal(selectors.filter(match => match[0].includes('aria-pressed="true"')).length, 1);
  assert.equal(selectors.filter(match => match[0].includes('disabled')).length, 0);
  assert.match(html, /ELECCIÓN LIBRE/);
  assert.match(html, /0:41.00/);
  assert.match(html, /0:55.00/);
  assert.match(html, /1:22.00/);
  const detail = html.match(/<details class="journey-track-details">([\s\S]*?)<\/details>/)?.[1];
  assert.ok(detail, 'track records and medals are an initially closed native disclosure');
  assert.match(detail, /<summary>Ver récord y medallas<\/summary>/);
  assert.match(detail, /Tu récord/);
  assert.match(detail, /data-medal="gold"/);
  assert.doesNotMatch(detail, /data-time-attack-launch|data-time-attack-select/);
  assert.equal((html.match(/class="journey-outline"/g) || []).length, 7);
  assert.doesNotMatch(html, /undefined|NaN/);
});

test('renderer uses the checked journey projection instead of untrusted raw record badges', () => {
  const records = {[events[0].id]: {medal: 3, completions: 9, bestTime: NaN}};
  const html = render(records, {view: 'tracks', selectedId: events[0].id});
  assert.match(html, /0 \/ 6 PISTAS COMPLETADAS/);
  assert.match(html, /Primera vuelta pendiente/);
  assert.doesNotMatch(html, /✓ Oro|✓ Plata|✓ Bronce/);
  const valid = render({[events[0].id]: {bestTime: 24, medal: 0}}, {view: 'tracks', selectedId: events[0].id});
  assert.match(valid, /✓ Plata/);
  assert.doesNotMatch(valid, /✓ Oro/);
});

test('loading blocks the launch but leaves settings and navigation available', () => {
  for (const view of ['career', 'tracks']) {
    const html = render({}, {view, ready: false});
    assert.match(html, /<button[^>]*data-time-attack-launch="[^"]+" disabled>/);
    assert.match(html, /Preparando pista…/);
    assert.match(html, /<button[^>]*data-play-action="preferences" aria-label="Abrir ajustes">/);
    assert.match(html, /data-journey-content/);
  }
  for (const active of ['profile','free','career','garage','store']) {
    const nav = renderJourneyNavigation({active});
    assert.equal((nav.match(/data-journey-nav=/g) || []).length, 5);
    assert.equal((nav.match(/aria-current="page"/g) || []).length, 1);
    assert.match(nav, new RegExp(`data-journey-nav="${active}" aria-current="page"`));
    assert.match(nav, /data-journey-navigation/);
    assert.doesNotMatch(nav, /disabled|Events|Career|Rankings/);
  }
});

test('modes links use existing handlers and keep IA progression separate', () => {
  const html = render({}, {view: 'modes'});
  assert.match(html,/data-journey-nav="trials"[^]*Crono/);
  assert.doesNotMatch(renderJourneyNavigation(),/Crono|Modos/);
  for (const page of ['home', 'events', 'license', 'rankings']) assert.match(html, new RegExp(`data-league-page="${page}"`));
  for (const action of ['data-league-quick', 'data-league-practice', 'data-custom-race', 'data-play-action="kit"']) assert.ok(html.includes(action));
  assert.match(html, /Licencia de piloto/);
  assert.match(html, /Rivales del juego/);
  assert.doesNotMatch(html, /data-test-quick|data-time-attack-launch|próximamente|ranking mundial/i);
});

test('unavailable persistence is disclosed without claiming a durable saved career', () => {
  for (const view of ['career', 'tracks']) {
    const html = render({}, {view, saveAvailable: false});
    assert.match(html, /journey-save-warning" role="status">Solo esta sesión/);
    assert.match(html, /No se ha podido guardar en este dispositivo/);
    assert.doesNotMatch(html, /Progreso en este dispositivo|se guardan en este dispositivo/);
    assert.ok(html.indexOf('data-time-attack-launch=') < html.indexOf('journey-save-warning'));
  }
});

test('dynamic names, goals and labels cannot introduce markup or executable attributes', () => {
  const hostile = `Prueba <img src=x onerror="bad()"> & 'hola'`;
  const altered = events.map((event, i) => i ? event : {...event, name: hostile, focus: hostile});
  const journey = deriveTimeAttackJourney({events: altered});
  journey.rank.name = hostile;
  journey.nextMilestone.name = hostile;
  journey.milestones[0].description = hostile;
  for (const view of ['career', 'tracks']) {
    const html = renderJourneyHub({events: altered, journey, view});
    assert.ok(html.includes('&lt;img src=x onerror=&quot;bad()&quot;&gt;'));
    assert.doesNotMatch(html, /<img src=x|onerror="bad\(\)"/);
  }
});

test('rendering is read-only, handles an empty catalogue, and adapts the real touch help', () => {
  const records = recordsAt(), journey = deriveTimeAttackJourney({events, records});
  const before = JSON.stringify({events, records, journey});
  for (const view of ['career', 'tracks', 'modes']) renderJourneyHub({events, records, journey, view});
  assert.equal(JSON.stringify({events, records, journey}), before);
  const empty = renderJourneyHub({events: [], journey: deriveTimeAttackJourney()});
  assert.equal(launchIds(empty).length, 0);
  assert.match(empty, /No hay pistas disponibles/);
  assert.match(render({}, {touchMode: 'trackpad'}), /Un segundo dedo frena/);
  assert.match(render({}, {touchMode: 'buttons'}), /Toca ambas zonas para frenar/);
});

test('all illustration and shared icon paths emitted by the three views exist locally', async () => {
  const html = ['career', 'tracks', 'modes'].map(view => render({}, {view})).join('') + renderJourneyNavigation();
  const artworks=html+render(recordsAt())+render(Object.fromEntries(events.slice(0,3).map(e=>[e.id,{bestTime:40}])));
  const paths = new Set([...artworks.matchAll(/<img[^>]*src="([^"]+)"/g)].map(match => match[1]));
  for(const art of ['club/coastal-paddock.webp','meta/home-suzuka.jpg']) assert.ok(paths.has('/assets/prl/'+art));
  assert.doesNotMatch(html,/studio-backdrop|TU RANGO/);
  assert.match(html,/journey-hero-art[^]*?journey-outline[^]*?PROGRESO DE CRONO/);
  for (const path of paths) {
    assert.ok(path.startsWith('/assets/'));
    await access(new URL(`../public${path}`, import.meta.url));
  }
});
