import test from 'node:test';
import assert from 'node:assert/strict';
import {
  competitionTime, renderTimeAttackCompetition, paintTimeAttackCompetition, bindTimeAttackCompetition,
} from '../src/time-attack-competition-ui.js';

const opts = { enabled: true, view: 'daily', mode: 'preview', idPrefix: 'test-competition' };
const challenge = { challengeId: 'daily-1', courseEventId: 'ta-oval-v1', name: 'Óvalo del día',
  opensAt: 1806537600000, closesAt: 1806624000000, open: true, compatible: true };
const identity = { playerId: 'pilot-1', displayName: 'Piloto 1042', expiresAt: 1809216000000, expired: false };
const candidate = { id: 'attempt-1', challengeId: 'daily-1', courseEventId: 'ta-oval-v1', blocked: false };
const receipt = { submissionId: 'posted-1', challengeId: 'daily-1', courseEventId: 'ta-oval-v1',
  playerId: 'pilot-1', time: 23.417, timeMs: 23417, improved: true, receivedAt: 1806540000000 };
const base = overrides => ({ phase: 'ready', busy: false, connected: true, storage: { available: true },
  identity: null, challenges: [challenge], selectedChallengeId: challenge.challengeId, selectedChallenge: challenge,
  leaderboard: null, selectedGhost: null, ghostReady: false, pending: null, candidate: null, receipt: null,
  latest: null, error: null, canRun: true, canSubmit: false, ...overrides });
const render = (snapshot = base(), options = {}) => renderTimeAttackCompetition(snapshot, { ...opts, ...options });
const decode = text => text.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function attributes(source) {
  const result = {};
  for (const match of source.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) result[match[1]] = match[2] === undefined ? '' : decode(match[2]);
  return result;
}
function buttons(html, action) {
  return [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map(match => ({ ...attributes(match[1]), text: decode(match[2]) }))
    .filter(button => !action || button['data-competition-action'] === action);
}
const enabled = button => button && !Object.hasOwn(button, 'disabled');

test('configuration off renders nothing and local view has only the mode entry', () => {
  assert.equal(renderTimeAttackCompetition(base()), '');
  assert.equal(renderTimeAttackCompetition(base(), { ...opts, enabled: false }), '');
  const html = render(base(), { view: 'local' });
  assert.deepEqual(buttons(html).map(button => [button['data-competition-action'], button['data-view']]), [['view', 'local'], ['view', 'daily']]);
  assert.doesNotMatch(html, /Crear piloto|Enviar esta vuelta|Clasificación del reto/);
});

test('preview is visibly a test service and live mode never claims a world ranking', () => {
  assert.match(render(), /Competición de prueba/);
  assert.match(render(), /no forman parte de una competición pública/);
  const live = render(base(), { mode: 'live' });
  assert.match(live, />Reto diario<\/h2>/);
  assert.doesNotMatch(live, /Competición de prueba|ranking mundial|jugadores conectados/);
});

test('initial connection is neutral and only a failed attempt offers reconnect', () => {
  const initial = render(base({ connected: false, phase: 'idle' }));
  assert.equal(buttons(initial, 'connect')[0].text, 'Conectar');
  assert.doesNotMatch(initial, /No se ha podido conectar|No se pudo conectar/);
  const connecting = render(base({ connected: false, busy: true, phase: 'connecting' }));
  assert.match(connecting, /Buscando los retos/);
  assert.equal(enabled(buttons(connecting, 'connect')[0]), false);
  const failed = render(base({ connected: false, error: { code: 'network' } }));
  assert.equal(buttons(failed, 'connect')[0].text, 'Volver a conectar');
  assert.match(failed, /No se pudo conectar/);
});

test('known controller failures give a concrete action without exposing transport details', () => {
  for (const [code, expected] of [['ghost-unavailable', /Puedes elegir otro en la clasificación/],
    ['protocol', /compruébalo antes de enviar otra vuelta/], ['response-limit', /compruébalo antes de enviar otra vuelta/],
    ['capture', /No hay una vuelta válida de este intento/], ['pending', /Comprueba o descarta ese envío/]]) {
    const html = render(base({ error: { code, message: 'PRIVATE_TRANSPORT_DETAIL' } }));
    assert.match(html, expected); assert.doesNotMatch(html, /PRIVATE_TRANSPORT_DETAIL/);
  }
});

test('anonymous driving stays enabled during an upload and does not create a pilot', () => {
  const html = render(base({ busy: true, phase: 'submitting', canRun: true }));
  const run = buttons(html, 'run')[0];
  assert.ok(enabled(run)); assert.equal(run['data-challenge-id'], 'daily-1');
  assert.equal(run['data-course-event-id'], 'ta-oval-v1');
  assert.ok(buttons(html, 'createPilot').every(button => !enabled(button)));
});

test('preparing a race blocks duplicate run and practice without locking navigation', () => {
  const html = render(base(), { launching: true });
  assert.equal(enabled(buttons(html, 'run')[0]), false);
  assert.equal(buttons(html, 'run')[0].text, 'Preparando salida…');
  assert.equal(enabled(buttons(html, 'practice')[0]), false);
  assert.ok(buttons(html, 'view').every(enabled));
  assert.ok(enabled(buttons(html, 'selectChallenge')[0]));
  assert.ok(enabled(buttons(html, 'refreshLeaderboard')[0]));
  assert.ok(enabled(buttons(render(base(), { launching: false }), 'run')[0]));
});

test('closed or incompatible challenges block participation but keep practice and pending recovery', () => {
  for (const changed of [{ open: false }, { compatible: false }, { compatible: null }]) {
    const html = render(base({ identity, selectedChallenge: { ...challenge, ...changed }, canRun: true,
      pending: { challengeId: 'daily-1', candidateId: 'old-attempt', persisted: true, status: 'uncertain' } }));
    assert.equal(enabled(buttons(html, 'run')[0]), false);
    assert.ok(enabled(buttons(html, 'practice')[0]));
    assert.ok(enabled(buttons(html, 'retryPending')[0]));
    assert.ok(enabled(buttons(html, 'selectChallenge')[0]));
  }
});

test('unverified rules and unopened challenges do not claim incompatibility or expiry', () => {
  const checking = render(base({ selectedChallenge: { ...challenge, compatible: null } }));
  assert.match(checking, /Comprobando las reglas del reto/);
  assert.doesNotMatch(checking, /necesita otra versión/);
  const future = render(base({ selectedChallenge: { ...challenge, open: false } }));
  assert.match(future, /Este reto no está abierto/);
  assert.doesNotMatch(future, /Este reto ha terminado/);
});

test('a nonempty catalogue without selection invites choosing instead of claiming no challenges', () => {
  const html = render(base({ selectedChallenge: null, selectedChallengeId: null }));
  assert.match(html, /Elige un reto/);
  assert.doesNotMatch(html, /No hay retos disponibles/);
  assert.ok(enabled(buttons(html, 'selectChallenge')[0]));
  assert.equal(buttons(html, 'refreshLeaderboard').length, 0);
  assert.match(render(base({ challenges: [], selectedChallenge: null, selectedChallengeId: null })), /No hay retos disponibles/);
});

test('selected challenge offers one ranking refresh in hub and matching results before or after loading', () => {
  const latest = { id: candidate.id, challengeId: challenge.challengeId, status: 'confirmed', receipt };
  for (const leaderboard of [null, { challengeId: challenge.challengeId, entries: [], self: null }]) {
    for (const options of [{}, { placement: 'results', resultId: candidate.id }]) {
      const html = render(base({ identity, latest, leaderboard }), options);
      const refresh = buttons(html, 'refreshLeaderboard');
      assert.equal(refresh.length, 1); assert.ok(enabled(refresh[0]));
      assert.equal(refresh[0].text, 'Actualizar clasificación');
      if (!leaderboard) assert.doesNotMatch(html, /Todavía no hay marcas publicadas/);
    }
  }
  for (const state of [{ busy: true }, { connected: false }]) {
    assert.equal(enabled(buttons(render(base({ ...state, latest }), { placement: 'results', resultId: candidate.id }), 'refreshLeaderboard')[0]), false);
  }
});

test('results cannot offer ranking refresh for another attempt or selected challenge', () => {
  const latest = { id: candidate.id, challengeId: challenge.challengeId, status: 'confirmed', receipt };
  assert.equal(buttons(render(base({ latest }), { placement: 'results', resultId: 'other-attempt' }), 'refreshLeaderboard').length, 0);
  assert.equal(buttons(render(base({ latest, selectedChallenge: { ...challenge, challengeId: 'other-day' } }),
    { placement: 'results', resultId: candidate.id }), 'refreshLeaderboard').length, 0);
});

test('a closed candidate does not offer to create a pilot and send a new result', () => {
  const html = render(base({ candidate, selectedChallenge: { ...challenge, open: false } }));
  assert.equal(buttons(html, 'createAndSubmit').length, 0);
  assert.equal(buttons(html, 'submitLatest').length, 0);
  assert.match(html, /El reto de esta vuelta ha terminado/);
});

test('ranking preserves server ties, limits the visible list to ten and shows self outside', () => {
  const entries = Array.from({ length: 12 }, (_, i) => ({ rank: i < 2 ? 1 : i + 1, playerId: `other-${i}`,
    displayName: `Rival ${i}`, timeMs: 23000 + i, submissionId: `lap-${i}`, ghostAvailable: i !== 2 }));
  const self = { rank: 22, playerId: identity.playerId, displayName: identity.displayName,
    timeMs: 29999, submissionId: 'own-lap', ghostAvailable: true };
  const html = render(base({ identity, leaderboard: { challengeId: 'daily-1', entries, self } }));
  assert.equal((html.match(/aria-label="Puesto 1"/g) || []).length, 2);
  assert.equal((html.match(/class="tac-ranking-row/g) || []).length, 11);
  assert.doesNotMatch(html, /Rival 10|Rival 11/);
  assert.match(html, /Puesto 22/); assert.match(html, /0:29.999/);
  assert.match(html, /Esta marca no tiene fantasma/);
  assert.equal(buttons(html, 'selectGhost')[0]['data-submission-id'], 'lap-0');
});

test('self already in the visible list is not duplicated and a different challenge board is hidden', () => {
  const self = { rank: 1, playerId: identity.playerId, displayName: identity.displayName, timeMs: 23417, submissionId: 's', ghostAvailable: true };
  const html = render(base({ identity, leaderboard: { challengeId: 'daily-1', entries: [self], self } }));
  assert.equal((html.match(/class="tac-ranking-row/g) || []).length, 1);
  assert.doesNotMatch(html, /fuera de esta lista/);
  assert.doesNotMatch(render(base({ leaderboard: { challengeId: 'another-day', entries: [self], self } })), /tac-ranking-row/);
});

test('ghost selection is by submission identity and readiness never overwrites the personal reference', () => {
  const selectedGhost = { submissionId: 'ghost-1', playerId: 'other', displayName: 'Piloto 7', timeMs: 21003 };
  assert.doesNotMatch(render(base({ selectedGhost, ghostReady: false })), /Fantasma preparado/);
  const html = render(base({ selectedGhost, ghostReady: true }));
  assert.match(html, /0:21.003/); assert.match(html, /Tu fantasma personal se conserva/);
  assert.equal(buttons(html, 'selectGhost')[0]['data-submission-id'], '');
});

test('public text and attributes escape untrusted names and never expose private snapshot fields', () => {
  const evil = '\"><img src=x onerror=alert(1)>';
  const html = render(base({ identity: { ...identity, displayName: evil, token: 'SECRET_TOKEN' },
    selectedChallenge: { ...challenge, name: evil, rulesSignature: 'SECRET_RULES' },
    challenges: [{ ...challenge, name: evil, challengeId: evil }],
    service: { baseURL: 'https://private.example', token: 'SECRET_TOKEN' },
    candidate: { ...candidate, replay: 'SECRET_REPLAY', idempotencyKey: 'SECRET_KEY' },
    error: { code: 'unknown', message: 'https://private.example SECRET_ERROR' } }),
  { privacyUrl: 'javascript:alert(1)', supportUrl: 'https://support.example/path?a=1&b=2' });
  assert.doesNotMatch(html, /<img|SECRET_|private\.example|javascript:/);
  assert.match(html, /&lt;img/); assert.match(html, /https:\/\/support.example\/path\?a=1&amp;b=2/);
});

test('result identity filters global receipts and candidates from other attempts', () => {
  const html = render(base({ identity, candidate: { ...candidate, id: 'another-attempt' }, receipt,
    pending: { challengeId: 'daily-1', candidateId: 'older-attempt', status: 'uncertain', persisted: true },
    latest: { id: 'attempt-1', challengeId: 'daily-1', status: 'ineligible', receipt: null } }),
  { placement: 'results', resultId: 'attempt-1' });
  assert.equal(buttons(html, 'submitLatest').length, 0);
  assert.doesNotMatch(html, /Último envío confirmado|0:23.417/);
  assert.match(html, /Envío de un intento anterior/);
  assert.match(html, /Esta vuelta no se puede enviar al reto/);
  assert.equal(buttons(render(base({ identity, candidate, receipt }), { placement: 'results' }), 'submitLatest').length, 0);
});

test('discarded result copy belongs only to the expected attempt', () => {
  const snapshot = base({ latest: { id: 'attempt-1', challengeId: 'daily-1', status: 'discarded', receipt: null } });
  assert.match(render(snapshot, { placement: 'results', resultId: 'attempt-1' }), /Se ha descartado la copia/);
  assert.doesNotMatch(render(snapshot, { placement: 'results', resultId: 'another-attempt' }), /Se ha descartado la copia/);
});

test('matching result uses only its own receipt and binds the expected candidate id for submission', () => {
  const latest = { id: 'attempt-1', challengeId: 'daily-1', status: 'candidate', receipt: null };
  const html = render(base({ identity, candidate, latest, canSubmit: true }), { placement: 'results', resultId: 'attempt-1' });
  assert.equal(buttons(html, 'submitLatest')[0]['data-candidate-id'], 'attempt-1');
  assert.ok(enabled(buttons(html, 'submitLatest')[0]));
  const confirmed = render(base({ identity, receipt: { ...receipt, timeMs: 99999 },
    latest: { ...latest, status: 'confirmed', receipt } }), { placement: 'results', resultId: 'attempt-1' });
  assert.match(confirmed, /0:23.417/); assert.doesNotMatch(confirmed, /1:39.999/);
});

test('creating a pilot for a candidate is explicit and carries its identity without auto creation', () => {
  const html = render(base({ candidate, latest: { id: candidate.id, challengeId: 'daily-1' } }), { placement: 'results', resultId: candidate.id });
  const create = buttons(html, 'createAndSubmit')[0];
  assert.equal(create.text, 'Crear piloto y enviar'); assert.equal(create['data-candidate-id'], candidate.id);
  assert.match(html, /tiempo y fantasma quedarán visibles/);
});

test('pending candidate, prior receipt and deletion uncertainty are distinct and block new sends', () => {
  const html = render(base({ identity: { ...identity, deletionPending: true }, candidate, receipt,
    pending: { challengeId: 'daily-1', status: 'uncertain', persisted: false } }));
  assert.match(html, /Esta vuelta aún no se ha enviado/); assert.match(html, /Vuelta pendiente de confirmar/);
  assert.match(html, /Último envío confirmado/); assert.match(html, /solo está disponible durante esta sesión/);
  assert.equal(buttons(html, 'submitLatest').length, 0);
  assert.equal(enabled(buttons(html, 'retryPending')[0]), false);
  assert.equal(buttons(html, 'deleteProfile')[0].text, 'Comprobar borrado');
});

test('expired pilots can request deletion but cannot renew or send', () => {
  const html = render(base({ identity: { ...identity, expired: true }, candidate }));
  assert.equal(buttons(html, 'renewIdentity').length, 0); assert.equal(buttons(html, 'submitLatest').length, 0);
  assert.ok(enabled(buttons(html, 'requestDelete')[0]));
  assert.match(html, /caducado/);
});

test('time formatting preserves milliseconds and rejects malformed values', () => {
  assert.equal(competitionTime(1), '0:00.001'); assert.equal(competitionTime(60100), '1:00.100');
  for (const value of [0, -1, Infinity, NaN, 12.5, '23417', null]) assert.equal(competitionTime(value), '—');
});

// DOM contract double: exercises actual paint/delegation/focus APIs, not a browser
// layout or accessibility-tree simulation. No source extraction or snapshot files.
function domRig() {
  const listeners = new Map(), doc = { activeElement: null };
  const parent = { scrollTop: 90, scrollLeft: 4, parentElement: null };
  const container = { ownerDocument: doc, parentElement: parent, scrollTop: 25, scrollLeft: 2, hidden: false,
    nodes: [], details: [], html: '', updates: 0, shell: null, content: null, live: null,
    addEventListener(type, fn) { listeners.set(type, fn); },
    removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type); },
    contains(node) { return node === this || node?.owner === this && node.connected; },
    querySelector(selector) {
      return selector === '[data-competition-shell]' ? this.shell : selector === '[data-competition-content]' ? this.content
        : selector === '[data-competition-live]' ? this.live : selector === '[data-competition-heading]' ? this.heading : null;
    },
    querySelectorAll(selector) {
      if (selector === '[data-competition-focus]') return this.nodes.filter(node => node.dataset.competitionFocus);
      if (selector === '[data-competition-details][open]') return this.details.filter(node => node.open);
      if (selector === '[data-competition-details]') return this.details;
      return [];
    },
  };
  function node(attrs) {
    const dataset = Object.fromEntries(Object.entries(attrs).filter(([key]) => key.startsWith('data-'))
      .map(([key, value]) => [key.slice(5).replace(/-([a-z])/g, (_, char) => char.toUpperCase()), value]));
    return { owner: container, connected: true, dataset, disabled: Object.hasOwn(attrs, 'disabled'), focusCount: 0,
      getAttribute(key) { return attrs[key] ?? null; },
      closest(selector) { return selector === '[data-competition-action]' && dataset.competitionAction
        || selector === '[data-competition-focus]' && dataset.competitionFocus ? this : null; },
      focus(options) { this.focusCount++; this.focusOptions = options; doc.activeElement = this; },
    };
  }
  function body(value) {
    for (const item of container.nodes) item.connected = false;
    if (container.heading) container.heading.connected = false;
    container.nodes = buttons(value).map(item => node(item));
    const summary = value.match(/<summary\b([^>]*)>/);
    if (summary) container.nodes.push(node(attributes(summary[1])));
    const heading = value.match(/<h2\b([^>]*data-competition-heading[^>]*)>/);
    container.heading = heading ? node(attributes(heading[1])) : null;
    container.details = [...value.matchAll(/<details\b([^>]*)>/g)].map(match => ({ ...node(attributes(match[1])), open: Object.hasOwn(attributes(match[1]), 'open') }));
    container.updates++; container.scrollTop = 0; parent.scrollTop = 0;
  }
  Object.defineProperty(container, 'innerHTML', {
    get() { return container.html; },
    set(value) {
      container.html = value;
      if (!value) { body(''); container.shell = container.content = container.live = null; return; }
      const match = value.match(/<div data-competition-content>([\s\S]*)<\/div>\s*<p class="tac-live"/);
      const shellAttrs = attributes(value.match(/<section\b([^>]*)>/)[1]);
      container.shell = node(shellAttrs);
      let text = match[1];
      container.content = {};
      Object.defineProperty(container.content, 'innerHTML', { get() { return text; }, set(v) { text = v; body(v); } });
      container.live = { textContent: decode(value.match(/aria-atomic="true">([\s\S]*)<\/p><\/section>/)[1]) };
      body(text);
    },
  });
  const find = key => container.nodes.find(item => item.dataset.competitionFocus === key);
  const click = key => { const target = find(key); assert.ok(target, `Missing control: ${key}`); listeners.get('click')?.({ target }); };
  return { container, parent, doc, find, click };
}

test('painting preserves focused action, open details, live region and ancestor scroll', () => {
  const r = domRig(), snapshot = base({ identity });
  paintTimeAttackCompetition(r.container, snapshot, opts);
  const live = r.container.live;
  r.find('ranking-refresh').focus(); r.container.details[0].open = true;
  r.container.scrollTop = 43; r.parent.scrollTop = 156;
  paintTimeAttackCompetition(r.container, { ...snapshot, error: { code: 'network' } }, opts);
  assert.equal(r.doc.activeElement.dataset.competitionFocus, 'ranking-refresh');
  assert.deepEqual(r.doc.activeElement.focusOptions, { preventScroll: true });
  assert.equal(r.container.details[0].open, true);
  assert.equal(r.container.scrollTop, 43); assert.equal(r.parent.scrollTop, 156);
  assert.equal(r.container.live, live); assert.match(live.textContent, /No se pudo conectar/);
});

test('painting never steals outside focus and identical content is not rebuilt', () => {
  const r = domRig(), snapshot = base();
  paintTimeAttackCompetition(r.container, snapshot, opts);
  const outside = { button: 'retry-driving' }; r.doc.activeElement = outside;
  const updates = r.container.updates;
  paintTimeAttackCompetition(r.container, snapshot, opts);
  assert.equal(r.container.updates, updates); assert.equal(r.doc.activeElement, outside);
  paintTimeAttackCompetition(r.container, { ...snapshot, error: { code: 'network' } }, opts);
  assert.equal(r.doc.activeElement, outside);
});

test('a removed focused action falls back to the local heading rather than taking page focus', () => {
  const r = domRig(), snapshot = base({ identity, candidate, canSubmit: true });
  paintTimeAttackCompetition(r.container, snapshot, opts); r.find('candidate-submit').focus();
  paintTimeAttackCompetition(r.container, base({ identity, receipt }), opts);
  assert.equal(r.doc.activeElement, r.container.heading);
});

test('deletion confirmation and cancellation remain local; only explicit confirmation reaches controller', () => {
  const r = domRig(), calls = [];
  paintTimeAttackCompetition(r.container, base({ identity }), opts);
  bindTimeAttackCompetition(r.container, (action, payload) => calls.push([action, payload]));
  r.click('pilot-delete'); assert.deepEqual(calls, []);
  assert.equal(r.doc.activeElement.dataset.competitionFocus, 'cancel-delete');
  assert.match(r.container.content.innerHTML, /récords y fantasmas personales de este dispositivo se conservan/);
  r.click('cancel-delete'); assert.deepEqual(calls, []);
  assert.equal(r.doc.activeElement.dataset.competitionFocus, 'pilot-delete');
  r.click('pilot-delete'); r.click('confirm-delete');
  assert.deepEqual(calls, [['deleteProfile', { confirmed: true }]]);
});

test('discard explains its local scope and deletion uncertainty can be checked without a new destructive prompt', () => {
  const r = domRig(), calls = [];
  paintTimeAttackCompetition(r.container, base({ identity, pending: { challengeId: 'daily-1', status: 'uncertain', persisted: true } }), opts);
  bindTimeAttackCompetition(r.container, (action, payload) => calls.push([action, payload]));
  r.click('pending-discard'); assert.match(r.container.content.innerHTML, /descartarlo aquí no lo borra/);
  assert.deepEqual(calls, []); r.click('confirm-discard');
  assert.deepEqual(calls, [['discardPending', { confirmed: true }]]);
  paintTimeAttackCompetition(r.container, base({ identity: { ...identity, deletionPending: true } }), opts);
  r.click('pilot-delete-check');
  assert.deepEqual(calls.at(-1), ['deleteProfile', { confirmed: true }]);
});

test('a handler failing before a snapshot leaves a usable confirmation flow', () => {
  const r = domRig(); let calls = 0;
  paintTimeAttackCompetition(r.container, base({ identity }), opts);
  bindTimeAttackCompetition(r.container, () => { calls++; throw new Error('Operation did not start'); });
  r.click('pilot-delete'); r.click('confirm-delete');
  assert.equal(calls, 1);
  assert.equal(r.find('confirm-delete'), undefined);
  assert.ok(r.find('pilot-delete'));
  r.click('pilot-delete'); r.click('confirm-delete');
  assert.equal(calls, 2);
});

test('delegation forwards only public action arguments and can be safely rebound or disposed', () => {
  const r = domRig(), calls = [];
  paintTimeAttackCompetition(r.container, base({ identity, candidate, canSubmit: true }), opts);
  bindTimeAttackCompetition(r.container, () => assert.fail('Previous listener must be removed'));
  const dispose = bindTimeAttackCompetition(r.container, (action, payload) => calls.push([action, payload]));
  r.find('candidate-submit').dataset.token = 'secret'; r.click('candidate-submit');
  assert.deepEqual(calls, [['submitLatest', { candidateId: 'attempt-1' }]]);
  r.click('view-local'); assert.deepEqual(calls.at(-1), ['view', { view: 'local' }]);
  dispose(); r.click('run'); assert.equal(calls.length, 2);
});
