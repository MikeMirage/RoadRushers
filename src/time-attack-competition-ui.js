/** Optional competition surface. Receives only the controller's public snapshot.
 * No network, storage, credentials, replay payloads or game state are read here.
 * Root owns view/run/practice; all other emitted actions match controller methods.
 */
const views = new WeakMap();
const bindings = new WeakMap();
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));
const phases = Object.freeze({
  connecting: 'Buscando los retos…',
  'creating-pilot': 'Creando tu piloto…',
  'renewing-identity': 'Renovando tu piloto…',
  'loading-challenge': 'Preparando el reto…',
  'loading-leaderboard': 'Actualizando la clasificación…',
  'loading-ghost': 'Preparando el fantasma…',
  submitting: 'Enviando la vuelta…',
  'deleting-profile': 'Comprobando el borrado de tu piloto…',
});
const errors = Object.freeze({
  configuration: 'La competición no está disponible en esta versión. Puedes seguir en tus pistas.',
  network: 'No se pudo conectar. Puedes seguir practicando y volver a intentarlo.',
  timeout: 'No se pudo confirmar la respuesta. Comprueba el envío antes de enviar otra vuelta.',
  cancelled: 'La petición se ha detenido. Un envío anterior podría seguir pendiente.',
  identity: 'No se pudo acceder a este piloto. Revisa su estado en Tu piloto.',
  'identity-exists': 'Ya tienes un piloto. Puedes renovarlo o borrarlo desde Tu piloto.',
  'identity-expired': 'Este piloto ha caducado. Puedes borrar su perfil online desde Tu piloto.',
  'event-closed': 'El reto ha terminado. Tu vuelta local se conserva.',
  'challenge-closed': 'El reto ha terminado. Tu vuelta local se conserva.',
  event: 'Este reto ya no está disponible. Puedes elegir otro o seguir practicando.',
  challenge: 'Este reto ya no está disponible. Puedes elegir otro o seguir practicando.',
  rules: 'Este reto necesita otra versión del juego. Puedes practicar el trazado local.',
  version: 'Este reto necesita otra versión del juego. Puedes practicar el trazado local.',
  incompatible: 'Este reto necesita otra versión del juego. Puedes practicar el trazado local.',
  result: 'No se pudo validar esta vuelta. Puedes volver a intentarlo.',
  capture: 'No hay una vuelta válida de este intento preparada para enviar. Puedes reintentar.',
  pending: 'Hay otra vuelta pendiente. Comprueba o descarta ese envío antes de enviar esta.',
  confirmation: 'Confirma esta acción en el panel antes de continuar.',
  protocol: 'No se pudo confirmar la respuesta. Si hay un envío pendiente, compruébalo antes de enviar otra vuelta.',
  'response-limit': 'No se pudo confirmar la respuesta. Si hay un envío pendiente, compruébalo antes de enviar otra vuelta.',
  'ghost-unavailable': 'Este fantasma ya no está disponible. Puedes elegir otro en la clasificación.',
  'submission-pending': 'La vuelta sigue pendiente. Comprueba su envío antes de enviar otra.',
  'idempotency-conflict': 'No se pudo confirmar este envío. Conserva la vuelta pendiente y vuelve a comprobarla.',
  'rate-limit': 'Hay muchos envíos en este momento. Prueba de nuevo en un rato.',
  'queue-full': 'Hay muchos envíos en este momento. Prueba de nuevo en un rato.',
  'service-unavailable': 'La competición no está disponible ahora. Tus pistas siguen disponibles.',
  'request-timeout': 'No se pudo confirmar la respuesta. Comprueba el envío antes de enviar otra vuelta.',
  recovery: 'Esta vuelta tuvo una recuperación y no puede publicarse. Puedes reintentar.',
  checkpoints: 'Esta vuelta no completó el recorrido del reto. Puedes reintentar.',
  incomplete: 'Completa una vuelta válida del reto para enviarla.',
  limit: 'Esta vuelta no puede enviarse al reto. Puedes volver a intentarlo.',
  'body-too-large': 'Esta vuelta no puede enviarse al reto. Puedes volver a intentarlo.',
  storage: 'No se pudo guardar el acceso o el envío en este dispositivo.',
  'storage-unavailable': 'No se pudo guardar el acceso o el envío en este dispositivo.',
});
const fallbackError = 'No se pudo completar la operación. Tus pistas siguen disponibles.';
const allowedActions = new Set(['view', 'run', 'practice', 'connect', 'createPilot', 'renewIdentity',
  'selectChallenge', 'refreshLeaderboard', 'selectGhost', 'retryPending', 'discardPending',
  'submitLatest', 'createAndSubmit', 'deleteProfile', 'cancel']);

export function competitionTime(timeMs) {
  if (!Number.isSafeInteger(timeMs) || timeMs < 1) return '—';
  const minutes = Math.floor(timeMs / 60000);
  const seconds = Math.floor(timeMs / 1000) % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(timeMs % 1000).padStart(3, '0')}`;
}

function dateLabel(timestamp) {
  if (!Number.isSafeInteger(timestamp) || timestamp < 0) return '';
  try { return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(timestamp); }
  catch { return ''; }
}

function safeLink(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

function optionsFor(options = {}) {
  const placement = options.placement === 'results' ? 'results' : 'hub';
  return {
    ...options, placement, enabled: options.enabled === true,
    view: options.view === 'daily' ? 'daily' : 'local',
    mode: options.mode === 'live' ? 'live' : 'preview',
    idPrefix: /^[A-Za-z][A-Za-z0-9_-]{0,70}$/.test(options.idPrefix || '')
      ? options.idPrefix : `ta-competition-${placement}`,
  };
}

function button(action, label, { key = action, disabled = false, primary = false, danger = false,
  challengeId, courseEventId, submissionId, candidateId, view, confirmed, pressed, labelText } = {}) {
  const data = { challengeId, courseEventId, submissionId, candidateId, view, confirmed };
  const attributes = Object.entries(data).filter(([, value]) => value !== undefined)
    .map(([name, value]) => ` data-${name.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`)}="${escape(value ?? '')}"`).join('');
  return `<button type="button" class="tac-button${primary ? ' tac-button-primary' : ''}${danger ? ' tac-button-danger' : ''}" data-competition-action="${action}" data-competition-focus="${escape(key)}"${attributes}${disabled ? ' disabled' : ''}${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}${labelText ? ` aria-label="${escape(labelText)}"` : ''}>${escape(label)}</button>`;
}

function challengeName(snapshot, challengeId) {
  if (snapshot.selectedChallenge?.challengeId === challengeId) return snapshot.selectedChallenge.name;
  return snapshot.challenges?.find(challenge => challenge.challengeId === challengeId)?.name || 'Reto guardado';
}

function publicLinks(options) {
  const links = [['Privacidad', safeLink(options.privacyUrl)], ['Soporte', safeLink(options.supportUrl)]]
    .filter(([, href]) => href)
    .map(([label, href]) => `<a href="${escape(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`);
  return links.length ? `<nav class="tac-links" aria-label="Información de competición">${links.join('')}</nav>` : '';
}

function confirmation(kind, snapshot, options) {
  const deletion = kind === 'delete';
  const title = deletion ? '¿Borrar tu piloto online?' : '¿Descartar la vuelta pendiente?';
  const text = deletion
    ? 'Se borrarán del servicio tu piloto, sus marcas y sus fantasmas. Tus récords y fantasmas personales de este dispositivo se conservan.'
    : 'Se quitará la copia preparada para enviar. Tus récords locales y las marcas ya publicadas se conservan. Si el envío ya llegó al servicio, descartarlo aquí no lo borra.';
  return `<section class="tac-confirm" role="group" aria-labelledby="${options.idPrefix}-${kind}-title">
    <h3 id="${options.idPrefix}-${kind}-title">${title}</h3><p>${text}</p>
    <div class="tac-actions">${button('cancelConfirmation', 'Volver', { key: `cancel-${kind}` })}
    ${button(deletion ? 'deleteProfile' : 'discardPending', deletion ? 'Borrar piloto online' : 'Descartar esta copia',
      { key: `confirm-${kind}`, danger: true, confirmed: true, disabled: snapshot.busy === true })}</div></section>`;
}

function pilot(snapshot, options, confirm) {
  const identity = snapshot.identity;
  let content;
  if (confirm === 'delete' && identity) content = confirmation('delete', snapshot, options);
  else if (!identity) content = `<p>Corre sin crear un piloto. Para publicar una vuelta, crea uno con un nombre asignado.</p>
    ${button('createPilot', 'Crear piloto', { key: 'pilot-create', disabled: snapshot.busy === true || !snapshot.connected })}`;
  else {
    const expiry = dateLabel(identity.expiresAt);
    content = `<p class="tac-pilot-name">${escape(identity.displayName)}</p>`;
    if (identity.deletionPending) content += `<p class="tac-notice">El borrado sigue pendiente de confirmar. No se enviarán nuevas vueltas con este piloto.</p>
      ${button('deleteProfile', 'Comprobar borrado', { key: 'pilot-delete-check', confirmed: true, disabled: snapshot.busy === true })}`;
    else content += `<p>${identity.expired ? 'El acceso a este piloto ha caducado.' : expiry ? `Acceso hasta ${escape(expiry)}, en tu hora local.` : 'Piloto guardado en este dispositivo.'}</p>
      <div class="tac-actions">${identity.expired ? '' : button('renewIdentity', 'Renovar piloto', { key: 'pilot-renew', disabled: snapshot.busy === true || !snapshot.connected })}
      ${button('requestDelete', 'Borrar piloto online', { key: 'pilot-delete', danger: true, disabled: snapshot.busy === true })}</div>`;
    content += '<p class="tac-muted">Si borras los datos de la app, podrías perder acceso a este piloto.</p>';
  }
  return `<details class="tac-pilot" data-competition-details="pilot"${confirm === 'delete' ? ' open' : ''}>
    <summary data-competition-focus="pilot-details">Tu piloto${identity ? ` · ${escape(identity.displayName)}` : ''}</summary>
    <div class="tac-pilot-body">${content}${publicLinks(options)}</div></details>`;
}

function challengePanel(snapshot, options) {
  const selected = snapshot.selectedChallenge;
  const rows = Array.isArray(snapshot.challenges) ? snapshot.challenges : [];
  let result = rows.length ? `<div class="tac-challenges" role="group" aria-label="Retos disponibles">${rows.map(challenge =>
    button('selectChallenge', challenge.name, { key: `challenge-${challenge.challengeId}`, challengeId: challenge.challengeId,
      pressed: challenge.challengeId === snapshot.selectedChallengeId, disabled: snapshot.busy === true })).join('')}</div>` : '';
  if (!selected) {
    if (snapshot.phase === 'connecting' || snapshot.phase === 'loading-challenge') return result;
    if (!snapshot.connected) return result;
    if (rows.length) return result + '<p>Elige un reto para ver sus reglas y salir a pista.</p>';
    return result + `<p>No hay retos disponibles ahora. Puedes seguir en tus pistas.</p>
      ${button('connect', 'Actualizar retos', { key: 'connect', disabled: snapshot.busy === true })}`;
  }
  const closed = selected.open !== true, incompatible = selected.compatible !== true;
  const closes = dateLabel(selected.closesAt);
  const note = selected.compatible === false ? 'Este reto necesita otra versión del juego. Puedes practicar su trazado local.'
    : incompatible ? 'Comprobando las reglas del reto antes de participar. Puedes practicar su trazado local.'
    : closed ? 'Este reto no está abierto. Puedes practicar o comprobar un envío pendiente.'
      : closes ? `Envía tu vuelta antes del ${closes}, en tu hora local.` : 'El servidor confirma qué vueltas entran en el reto.';
  result += `<article class="tac-challenge"><h3>${escape(selected.name)}</h3>
    <p class="tac-muted">Una vuelta desde parado · Coche de serie · Mismas reglas</p><p${closed || incompatible ? ' class="tac-notice"' : ''}>${escape(note)}</p>
    <div class="tac-actions">${button('run', options.launching === true ? 'Preparando salida…' : 'Correr reto', { key: 'run', primary: true, challengeId: selected.challengeId,
      courseEventId: selected.courseEventId, disabled: options.launching === true || !snapshot.canRun || closed || incompatible })}
    ${button('practice', 'Practicar trazado', { key: 'practice', courseEventId: selected.courseEventId, disabled: options.launching === true || !selected.courseEventId })}</div></article>`;
  return result;
}

function leaderboard(snapshot, options) {
  const board = snapshot.leaderboard, selected = snapshot.selectedChallenge;
  if (!selected) return '';
  let content = `<section class="tac-ranking" aria-labelledby="${options.idPrefix}-ranking-title"><h3 id="${options.idPrefix}-ranking-title">${options.mode === 'preview' ? 'Clasificación de prueba' : 'Clasificación del reto'}</h3>
    ${button('refreshLeaderboard', 'Actualizar clasificación', { key: 'ranking-refresh', disabled: snapshot.busy === true || !snapshot.connected })}`;
  if (!board || board.challengeId !== selected.challengeId || !Array.isArray(board.entries)) {
    return content + '<p>Consulta la clasificación para ver las marcas de este reto.</p></section>';
  }
  const entries = board.entries.slice(0, 10);
  const self = board.self && !entries.some(entry => entry.playerId === board.self.playerId) ? board.self : null;
  const canGhost = selected.compatible === true && selected.open === true && snapshot.connected && !snapshot.busy;
  const row = (entry, own = false) => `<li class="tac-ranking-row${own ? ' tac-ranking-self' : ''}">
    <span class="tac-rank" aria-label="Puesto ${escape(entry.rank)}">${escape(entry.rank)}</span>
    <span class="tac-ranking-name"><span title="${escape(entry.displayName)}">${escape(entry.displayName)}</span>${own ? '<small>Tu marca</small>' : ''}</span>
    <span class="tac-ranking-time">${competitionTime(entry.timeMs)}</span>
    ${entry.ghostAvailable && entry.submissionId ? button('selectGhost', 'Elegir fantasma', { key: `ghost-${entry.submissionId}`,
      submissionId: entry.submissionId, disabled: !canGhost, pressed: snapshot.selectedGhost?.submissionId === entry.submissionId,
      labelText: `Elegir fantasma de ${entry.displayName}` }) : '<span class="tac-no-ghost">Esta marca no tiene fantasma.</span>'}</li>`;
  content += entries.length ? `<p class="tac-muted">Primeras ${entries.length} marcas · Empates según el servidor</p><ol class="tac-ranking-list">${entries.map(entry => row(entry, entry.playerId === snapshot.identity?.playerId)).join('')}</ol>`
    : '<p>Todavía no hay marcas publicadas para este reto.</p>';
  if (self) content += `<p class="tac-muted">Tu marca fuera de esta lista</p><ol class="tac-ranking-list tac-self-list">${row(self, true)}</ol>`;
  else if (!entries.some(entry => entry.playerId === snapshot.identity?.playerId)) content += '<p class="tac-muted">Aún no aparece una marca tuya en esta clasificación.</p>';
  return content + '</section>';
}

function ghost(snapshot) {
  if (!snapshot.selectedGhost || !snapshot.ghostReady) return '';
  const selected = snapshot.selectedGhost;
  return `<aside class="tac-ghost"><p>Fantasma preparado: <strong>${escape(selected.displayName)}</strong> · ${competitionTime(selected.timeMs)}</p>
    <p class="tac-muted">Se usará en tu próxima salida al reto. Tu fantasma personal se conserva.</p>
    ${button('selectGhost', 'Usar mi fantasma', { key: 'ghost-clear', submissionId: null, disabled: snapshot.busy === true })}</aside>`;
}

function submissions(snapshot, options, confirm) {
  const { candidate, pending, receipt, identity } = snapshot;
  let result = '';
  if (candidate) {
    const currentChallenge = snapshot.selectedChallenge?.challengeId === candidate.challengeId ? snapshot.selectedChallenge : null;
    let action, note = 'Al enviar, tu nombre de piloto, tiempo y fantasma quedarán visibles en la clasificación.';
    if (candidate.blocked || pending) action = '<p class="tac-notice">Hay otra vuelta pendiente. Comprueba o descarta ese envío antes de enviar esta.</p>';
    else if (!currentChallenge) action = `<p class="tac-notice">Selecciona el reto de esta vuelta antes de enviarla.</p>${button('selectChallenge', 'Volver al reto de esta vuelta', { key: 'candidate-challenge', challengeId: candidate.challengeId, disabled: snapshot.busy === true })}`;
    else if (currentChallenge.open !== true) action = '<p class="tac-notice">El reto de esta vuelta ha terminado. Puedes seguir practicando.</p>';
    else if (currentChallenge.compatible !== true) action = '<p class="tac-notice">No se puede enviar esta vuelta con las reglas disponibles en esta versión.</p>';
    else if (identity?.deletionPending) action = '<p class="tac-notice">Primero confirma el borrado pendiente de tu piloto.</p>';
    else if (!identity) {
      note = 'Se te asignará un nombre de piloto y se enviará esta vuelta. Su tiempo y fantasma quedarán visibles en la clasificación.';
      action = button('createAndSubmit', 'Crear piloto y enviar', { key: 'candidate-create', candidateId: candidate.id,
        disabled: snapshot.busy === true || !snapshot.connected || !candidate.id });
    } else if (identity.expired) action = '<p class="tac-notice">Este piloto ha caducado. Revisa Tu piloto antes de enviar.</p>';
    else action = button('submitLatest', 'Enviar esta vuelta', { key: 'candidate-submit', candidateId: candidate.id, disabled: !snapshot.canSubmit || !candidate.id });
    result += `<section class="tac-submission tac-candidate"><h3>Esta vuelta aún no se ha enviado</h3><p>${escape(challengeName(snapshot, candidate.challengeId))}</p><p class="tac-muted">${note}</p>${action}</section>`;
  } else if (options.placement === 'results' && !receipt) {
    const note = snapshot.latest?.status === 'ineligible' ? 'Esta vuelta no se puede enviar al reto. Puedes reintentar desde los resultados.'
      : snapshot.latest?.status === 'discarded' ? 'Se ha descartado la copia para enviar de esta vuelta. Tus récords locales se conservan.'
        : !pending ? 'No hay una vuelta del reto preparada para enviar. Puedes seguir reintentando desde los resultados.' : '';
    if (note) result += `<p class="tac-notice">${note}</p>`;
  }
  if (pending) {
    const terminal = pending.status === 'terminal';
    const label = pending.status === 'ready' ? 'Enviar vuelta pendiente' : 'Comprobar envío';
    const note = terminal ? 'El servicio no aceptó este envío. Puedes descartar su copia preparada; tu récord local se conserva.'
      : pending.status === 'submitting' ? 'El envío está en curso. Puedes seguir conduciendo mientras se confirma.'
        : 'Esta copia se conserva separada de tus nuevos intentos. Comprobarla no envía otra vuelta distinta.';
    result += `<section class="tac-submission tac-pending"><h3>${snapshot.pendingIsPrevious ? 'Envío de un intento anterior' : terminal ? 'Envío no aceptado' : 'Vuelta pendiente de confirmar'}</h3>
      <p>${escape(challengeName(snapshot, pending.challengeId))}</p><p>${note}</p>
      ${pending.persisted === false ? '<p class="tac-notice">La copia solo está disponible durante esta sesión. No se pudo guardar en el dispositivo.</p>' : ''}
      ${confirm === 'discard' ? confirmation('discard', snapshot, options) : `<div class="tac-actions">${terminal ? '' : button('retryPending', label,
        { key: 'pending-retry', disabled: snapshot.busy === true || identity?.deletionPending === true || !identity || identity.expired === true })}
        ${button('requestDiscard', 'Descartar copia pendiente', { key: 'pending-discard', disabled: snapshot.busy === true })}</div>`}</section>`;
  }
  if (receipt) result += `<section class="tac-submission tac-receipt"><h3>Último envío confirmado</h3>
    <p>${escape(challengeName(snapshot, receipt.challengeId))}</p><p class="tac-confirmed-time">${competitionTime(receipt.timeMs)}</p>
    <p>${receipt.improved ? 'Nueva mejor marca publicada en ese reto.' : 'Vuelta comprobada. Se conserva tu mejor marca publicada.'}</p></section>`;
  return result;
}

function viewModel(snapshot = {}, rawOptions = {}, confirm = null) {
  const options = optionsFor(rawOptions);
  if (!options.enabled) return { options, body: '', announcement: '' };
  snapshot = snapshot && typeof snapshot === 'object' ? snapshot : {};
  if (options.placement === 'results') {
    const current = typeof options.resultId === 'string' && snapshot.latest?.id === options.resultId;
    snapshot = { ...snapshot,
      latest: current ? snapshot.latest : null,
      candidate: current && snapshot.candidate?.id === options.resultId ? snapshot.candidate : null,
      receipt: current ? snapshot.latest.receipt : null,
      pendingIsPrevious: Boolean(snapshot.pending && (!current || snapshot.pending.candidateId !== options.resultId)),
      leaderboard: current && snapshot.selectedChallenge?.challengeId === snapshot.latest.challengeId ? snapshot.leaderboard : null,
      selectedChallenge: current && snapshot.selectedChallenge?.challengeId === snapshot.latest.challengeId ? snapshot.selectedChallenge : null,
      selectedGhost: null,
    };
  }
  const title = options.mode === 'preview' ? 'Competición de prueba' : 'Reto diario';
  const navigation = options.placement === 'hub' ? `<nav class="tac-view-switch" aria-label="Modo de contrarreloj">
    ${button('view', 'Tus pistas', { key: 'view-local', view: 'local', pressed: options.view === 'local' })}
    ${button('view', 'Reto diario', { key: 'view-daily', view: 'daily', pressed: options.view === 'daily' })}</nav>` : '';
  if (options.placement === 'hub' && options.view === 'local') return { options, body: navigation, announcement: '' };
  const heading = `<header class="tac-heading"><h2 id="${options.idPrefix}-title" tabindex="-1" data-competition-heading>${title}</h2>
    <p>${options.mode === 'preview' ? 'Reto diario del servicio de pruebas. Estas marcas no forman parte de una competición pública.' : 'Publica una vuelta del reto y persigue un fantasma verificado.'}</p></header>`;
  const error = snapshot.error ? errors[snapshot.error.code] || fallbackError : '';
  const progress = phases[snapshot.phase] || '';
  const announcement = progress || error || (receiptAnnouncement(snapshot));
  const connection = !snapshot.connected ? `<div class="tac-notice"><p>Conecta para consultar los retos. Tus pistas y récords locales siguen disponibles.</p>
    ${button('connect', snapshot.error ? 'Volver a conectar' : 'Conectar', { key: 'reconnect', disabled: snapshot.busy === true })}</div>` : '';
  const storage = snapshot.storage?.available === false ? '<p class="tac-notice">El acceso o los envíos podrían conservarse solo durante esta sesión.</p>' : '';
  const cancel = snapshot.busy === true ? button('cancel', 'Detener espera', { key: 'cancel-operation' }) : '';
  const body = navigation + heading + connection + storage + (error ? `<p class="tac-error">${escape(error)}</p>` : '')
    + (options.placement === 'hub' ? challengePanel(snapshot, options) : '') + submissions(snapshot, options, confirm)
    + ghost(snapshot) + leaderboard(snapshot, options) + pilot(snapshot, options, confirm) + cancel;
  return { options, body, announcement };
}

function receiptAnnouncement(snapshot) {
  if (snapshot.receipt) return `Envío confirmado: ${competitionTime(snapshot.receipt.timeMs)}.`;
  if (snapshot.identity?.deletionPending) return 'El borrado del piloto sigue pendiente de confirmar.';
  return '';
}

function shell(view) {
  if (!view.options.enabled) return '';
  const { options, body, announcement } = view;
  return `<section class="ta-competition tac-${options.placement}" data-competition-shell="${options.idPrefix}" aria-label="Competición de contrarreloj">
    <div data-competition-content>${body}</div>
    <p class="tac-live" data-competition-live role="status" aria-live="polite" aria-atomic="true">${escape(announcement)}</p></section>`;
}

export function renderTimeAttackCompetition(snapshot, options) { return shell(viewModel(snapshot, options)); }

function findFocus(container, key) {
  return [...container.querySelectorAll('[data-competition-focus]')].find(node => node.dataset.competitionFocus === key);
}

/** Replace only the online content. Keep the live-region node, keyboard focus,
 * open pilot details and parent scroll positions across asynchronous replies.
 * No focus is taken when the player has moved outside this block.
 */
export function paintTimeAttackCompetition(container, snapshot, options = {}) {
  snapshot = snapshot && typeof snapshot === 'object' ? snapshot : {};
  const previous = views.get(container);
  const confirm = previous?.confirm === 'delete' && snapshot.identity ? 'delete'
    : previous?.confirm === 'discard' && snapshot.pending ? 'discard' : null;
  const view = viewModel(snapshot, options, confirm), doc = container.ownerDocument;
  const active = doc?.activeElement, hadFocus = Boolean(active && container.contains(active));
  const focusKey = hadFocus ? active.closest?.('[data-competition-focus]')?.dataset.competitionFocus : null;
  const scroll = [];
  for (let node = container; node; node = node.parentElement) scroll.push([node, node.scrollTop, node.scrollLeft]);
  const opened = [...container.querySelectorAll('[data-competition-details][open]')].map(node => node.dataset.competitionDetails);
  const oldShell = container.querySelector('[data-competition-shell]');
  const content = container.querySelector('[data-competition-content]'), live = container.querySelector('[data-competition-live]');
  container.hidden = !view.options.enabled;
  let replaced = false;
  if (!view.options.enabled) { container.innerHTML = ''; replaced = true; }
  else if (oldShell?.dataset.competitionShell === view.options.idPrefix && content && live) {
    if (previous?.body !== view.body) { content.innerHTML = view.body; replaced = true; }
    if (live.textContent !== view.announcement) live.textContent = view.announcement;
  } else { container.innerHTML = shell(view); replaced = true; }
  for (const node of container.querySelectorAll('[data-competition-details]')) {
    if (opened.includes(node.dataset.competitionDetails) || confirm === 'delete') node.open = true;
  }
  if (hadFocus && replaced && view.options.enabled) {
    const target = focusKey && findFocus(container, focusKey);
    if (target && !target.disabled) target.focus({ preventScroll: true });
    else container.querySelector('[data-competition-heading]')?.focus({ preventScroll: true });
  }
  for (const [node, top, left] of scroll) { node.scrollTop = top; node.scrollLeft = left; }
  views.set(container, { snapshot, options: view.options, body: view.body, confirm });
}

/** Delegate within this block. Destructive confirmation stays local until the
 * explicit second action; opening/cancelling it never invokes the controller.
 */
export function bindTimeAttackCompetition(container, onAction) {
  if (typeof onAction !== 'function') throw new TypeError('A competition action handler is required.');
  bindings.get(container)?.();
  const click = event => {
    const node = event.target?.closest?.('[data-competition-action]');
    if (!node || !container.contains(node) || node.disabled || node.getAttribute('aria-disabled') === 'true') return;
    const action = node.dataset.competitionAction, state = views.get(container);
    if (['requestDelete', 'requestDiscard', 'cancelConfirmation'].includes(action)) {
      if (!state) return;
      const requested = action === 'requestDelete' ? 'delete' : action === 'requestDiscard' ? 'discard' : null;
      if (requested === 'delete' && !state.snapshot.identity || requested === 'discard' && !state.snapshot.pending) return;
      const previous = state.confirm;
      state.confirm = requested;
      paintTimeAttackCompetition(container, state.snapshot, state.options);
      const key = requested ? `cancel-${requested}` : previous === 'delete' ? 'pilot-delete' : 'pending-discard';
      findFocus(container, key)?.focus({ preventScroll: true });
      return;
    }
    if (!allowedActions.has(action)) return;
    const payload = {};
    for (const name of ['challengeId', 'courseEventId', 'candidateId', 'view']) if (node.dataset[name] !== undefined) payload[name] = node.dataset[name];
    if (action === 'selectGhost') payload.submissionId = node.dataset.submissionId || null;
    if (action === 'deleteProfile' || action === 'discardPending') {
      const expected = action === 'deleteProfile' ? 'delete' : 'discard';
      if (node.dataset.confirmed !== 'true' || (state?.confirm !== expected && !(action === 'deleteProfile' && state?.snapshot.identity?.deletionPending))) return;
      payload.confirmed = true;
      if (state) {
        state.confirm = null;
        paintTimeAttackCompetition(container, state.snapshot, state.options);
      }
    }
    try { Promise.resolve(onAction(action, payload)).catch(() => {}); }
    catch { /* Controller snapshots communicate operation failures to the UI. */ }
  };
  container.addEventListener('click', click);
  const dispose = () => { container.removeEventListener('click', click); if (bindings.get(container) === dispose) bindings.delete(container); };
  bindings.set(container, dispose);
  return dispose;
}
