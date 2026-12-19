import { SURFACES, WEATHER, PACES } from './config.js';
import { resultContext, fingerprint, centiseconds, validTime } from './results.js';
import { FIXED_STEP } from './timing.js';
import { validSplitReference } from './time-attack-splits.js';
import { TIME_ATTACK_EVENTS, timeAttackEvent, createTimeAttackSettings } from './time-attack-catalog.js';
export { TIME_ATTACK_EVENTS, timeAttackEvent, createTimeAttackSettings } from './time-attack-catalog.js';

export const TIME_ATTACK_KEY = 'roadrushers.time-attack.v1';
export const TIME_ATTACK_RULES_VERSION = 'standing-stock-q1024-2';
export const TIME_ATTACK_MEDALS = ['Sin medalla', 'Bronce', 'Plata', 'Oro'];
export const TIME_ATTACK_MAX_RECORDS = 64;
export const TIME_ATTACK_MAX_STORAGE_CHARS = 128 * 1024;
const MAX_TIME = 3600;
const MAX_COMPLETIONS = 1000000;
const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
const ordered = value => Array.isArray(value) ? value.map(ordered)
  : value && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).sort().filter(key => value[key] !== undefined).map(key => [key, ordered(value[key])]))
    : value;
const signatureOf = value => JSON.stringify(ordered(value));
const eventFor = value => {
  const event = timeAttackEvent(typeof value === 'string' ? value : value?.id);
  if (!event) throw new Error('Prueba de contrarreloj desconocida.');
  return event;
};
const validAttemptTime = time => validTime(time) && time <= MAX_TIME;

export function medalForTimeAttack(time, eventOrId) {
  const { medals } = eventFor(eventOrId);
  if (!validAttemptTime(time)) return 0;
  const score = centiseconds(time);
  return score <= centiseconds(medals.gold) ? 3 : score <= centiseconds(medals.silver) ? 2 : score <= centiseconds(medals.bronze) ? 1 : 0;
}

export function nextTimeAttackMedal(time, eventOrId) {
  const event = eventFor(eventOrId), medal = medalForTimeAttack(time, event);
  if (medal === 3) return null;
  const target = event.medals[['bronze', 'silver', 'gold'][medal]];
  return { medal: medal + 1, name: TIME_ATTACK_MEDALS[medal + 1], target,
    remaining: validAttemptTime(time) ? Math.max(0, (centiseconds(time) - centiseconds(target)) / 100) : null };
}

function competitionRules(event, settings) {
  const context = resultContext(settings, { length: 1 });
  return {
    ...context.category,
    timeAttack: { eventId: event.id, revision: event.revision, version: TIME_ATTACK_RULES_VERSION,
      start: 'standing', laps: 1, recovery: 'invalid', fixedStep: FIXED_STEP, input: 'q1024-rle-v1' },
    // Include physical coefficients as well as their names; art/camera/customization is not part of the rules.
    surfacePhysics: Object.fromEntries(Object.entries(SURFACES).map(([id, surface]) => [id, { grip: surface.grip, speed: surface.speed }])),
    weatherGrip: WEATHER[settings.weather]?.grip,
    paceSpeed: PACES[settings.pace]?.speed,
  };
}

/** Isolated from rolling practice laps; compatible with existing GhostRecords/ResultRecords. */
export function timeAttackContext(eventId, settings, circuit) {
  const event = eventFor(eventId), canonical = createTimeAttackSettings(event.id);
  if (!circuit?.config || !Number.isFinite(circuit.length) || circuit.length <= 1 || circuit.length > 20000 || circuit.closed === false) {
    throw new Error('El contrarreloj necesita un circuito cerrado válido.');
  }
  if (settings?.timeAttackEventId !== event.id || settings.mode !== 'practice') {
    throw new Error('El intento requiere la configuración de contrarreloj.');
  }
  const category = competitionRules(event, settings), signature = signatureOf(category);
  if (signature !== signatureOf(competitionRules(event, canonical)) ||
      signature !== signatureOf(competitionRules(event, { ...settings, track: circuit.config }))) {
    throw new Error('El intento requiere coche de serie, trazado y condiciones oficiales.');
  }
  const base = resultContext(settings, circuit), key = `ta-${TIME_ATTACK_RULES_VERSION}-${event.id}-${fingerprint(signature)}`;
  return { ...base, key, category, timeAttack: { eventId: event.id, signature, start: 'standing', laps: 1 } };
}

function checkedContext(eventId, context) {
  const event = eventFor(eventId), settings = createTimeAttackSettings(event.id);
  const expected = timeAttackContext(event.id, settings, { length: context?.length, config: settings.track, closed: true });
  if (context?.key !== expected.key || context.timeAttack?.signature !== expected.timeAttack.signature ||
      signatureOf(context.category) !== signatureOf(expected.category) ||
      signatureOf(competitionRules(event, context)) !== signatureOf(expected.category)) {
    throw new Error('El resultado pertenece a otro reglamento de contrarreloj.');
  }
  return { event, expected };
}

function minimumOfficialTime(context) {
  return context.length * .5 / (Math.max(...Object.values(SURFACES).map(surface => surface.speed)) * context.vehicle.speed * PACES.normal.speed * 1.08);
}

function matchingSplits(splits, contextKey, time) {
  return validSplitReference(splits, contextKey) && Math.abs(splits.duration - time) <= 1e-7 ? clone(splits) : null;
}

function cleanSavedEntry(key, value) {
  if (!value || typeof value !== 'object' || !timeAttackEvent(value.eventId) ||
      typeof key !== 'string' || !key.startsWith('ta-') || key.length > 180 ||
      typeof value.signature !== 'string' || value.signature.length > 16000 ||
      !validAttemptTime(value.bestTime)) return null;
  return {
    eventId: value.eventId, signature: value.signature, bestTime: value.bestTime,
    completions: Number.isSafeInteger(value.completions) ? Math.max(1, Math.min(MAX_COMPLETIONS, value.completions)) : 1,
    lastCompletedAt: Number.isFinite(value.lastCompletedAt) ? Math.max(0, value.lastCompletedAt) : 0,
    splits: matchingSplits(value.splits, key, value.bestTime),
  };
}

/** Local progress only. This class never touches League, wallets, unlocks or remote rankings. */
export class TimeAttackProgress {
  constructor(storage) {
    this.storage = storage; this.entries = new Map(); this.saveAvailable = Boolean(storage);
    this.readStatus = storage ? 'empty' : 'unavailable'; this.readOnly = false;
    try {
      const raw = storage?.getItem(TIME_ATTACK_KEY);
      if (raw != null) {
        if (typeof raw !== 'string' || raw.length > TIME_ATTACK_MAX_STORAGE_CHARS) {
          this.readStatus = 'oversize'; this.readOnly = true; this.saveAvailable = false; return;
        }
        const data = JSON.parse(raw);
        if (data?.version !== 1) {
          this.readStatus = 'unsupported'; this.readOnly = true; this.saveAvailable = false; return;
        }
        if (!data.entries || Array.isArray(data.entries) || typeof data.entries !== 'object') throw new Error('Invalid progress');
        const entries = Object.entries(data.entries).map(([key, entry]) => [key, cleanSavedEntry(key, entry)])
          .filter(([, entry]) => entry).sort((a, b) => a[1].lastCompletedAt - b[1].lastCompletedAt).slice(-TIME_ATTACK_MAX_RECORDS);
        this.entries = new Map(entries); this.readStatus = 'loaded';
      }
    } catch { this.readStatus = 'corrupt-or-unavailable'; this.saveAvailable = false; }
  }

  get(eventId, context) {
    const { event, expected } = checkedContext(eventId, context), entry = this.entries.get(expected.key);
    // Full signature comparison also prevents an accidental short fingerprint collision merging progress.
    const matched = entry?.eventId === event.id && entry.signature === expected.timeAttack.signature && entry.bestTime >= minimumOfficialTime(expected) ? entry : null;
    const bestTime = matched?.bestTime ?? null;
    return { bestTime, medal: medalForTimeAttack(bestTime, event), completions: matched?.completions || 0,
      lastCompletedAt: matched?.lastCompletedAt || null, splits: clone(matched?.splits || null) };
  }

  record(eventId, context, { time, complete = false, lapCount = 0, recoveries = 0, splits = null } = {}) {
    const { event, expected } = checkedContext(eventId, context);
    // Conservative hygiene for these flat original circuits. Not a replay validator or server anticheat.
    const minimumTime = minimumOfficialTime(expected);
    if (complete !== true || lapCount !== 1 || recoveries !== 0 || !validAttemptTime(time) || time < minimumTime) {
      throw new Error('Solo cuenta una vuelta completa y válida desde parado, sin recuperación.');
    }
    const before = this.get(event.id, expected), improved = before.bestTime == null || time < before.bestTime;
    const bestTime = improved ? time : before.bestTime;
    this.entries.delete(expected.key);
    this.entries.set(expected.key, { eventId: event.id, signature: expected.timeAttack.signature, bestTime,
      completions: Math.min(MAX_COMPLETIONS, before.completions + 1), lastCompletedAt: Date.now(),
      splits: improved ? matchingSplits(splits, expected.key, time) : before.splits });
    this.save();
    const after = this.get(event.id, expected);
    return { time, medal: medalForTimeAttack(time, event), bestTime, bestMedal: after.medal,
      previousBest: before.bestTime, newRecord: improved, improvedMedal: after.medal > before.medal,
      saved: this.saveAvailable, nextMedal: nextTimeAttackMedal(bestTime, event), splits: after.splits };
  }

  save() {
    // Recently completed entries are last. Keep a fixed bound even if future versions add many events.
    while (this.entries.size > TIME_ATTACK_MAX_RECORDS) this.entries.delete(this.entries.keys().next().value);
    let data = JSON.stringify({ version: 1, entries: Object.fromEntries(this.entries) });
    while (data.length > TIME_ATTACK_MAX_STORAGE_CHARS && this.entries.size > 1) {
      this.entries.delete(this.entries.keys().next().value);
      data = JSON.stringify({ version: 1, entries: Object.fromEntries(this.entries) });
    }
    if (this.readOnly || !this.storage || data.length > TIME_ATTACK_MAX_STORAGE_CHARS) { this.saveAvailable = false; return; }
    try { this.storage.setItem(TIME_ATTACK_KEY, data); this.saveAvailable = true; }
    catch { this.saveAvailable = false; }
  }
}
