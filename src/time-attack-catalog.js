import { TRACKS, ORIGINAL_VEHICLES } from './config.js';
import { TIME_ATTACK_TRAINING_TRACKS, TIME_ATTACK_TRAINING_EVENTS } from './time-attack-training-tracks.js';

const clone = value => JSON.parse(JSON.stringify(value));
const freeze = value => {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
};

/** Candidate targets, not human-calibrated author times. All players borrow the same stock car. */
export const TIME_ATTACK_EVENTS = freeze([
  ...TIME_ATTACK_TRAINING_EVENTS,
  { id: 'ta-puerto-v1', name: 'La primera trazada', trackId: 'puerto', vehicleId: 'coda', revision: 1,
    focus: 'Frena antes de la chicane y abre la dirección al salir.',
    medals: { gold: 31, silver: 41, bronze: 62 }, medalsStatus: 'provisional' },
  { id: 'ta-aserradero-v1', name: 'Cambio de apoyo', trackId: 'aserradero', vehicleId: 'coda', revision: 1,
    focus: 'Prepara el cambio de terreno y recupera el agarre con suavidad.',
    medals: { gold: 36, silver: 47, bronze: 72 }, medalsStatus: 'provisional' },
  { id: 'ta-faro-v1', name: 'La salida perfecta', trackId: 'faro', vehicleId: 'coda', revision: 1,
    focus: 'Sacrifica la entrada de la horquilla para acelerar antes a la salida.',
    medals: { gold: 41, silver: 55, bronze: 82 }, medalsStatus: 'provisional' },
]);

// Capture factory data once. Session edits, the garage and League upgrades cannot mutate this baseline.
const sourceTracks = [...TIME_ATTACK_TRAINING_TRACKS, ...TRACKS];
const factoryTracks = new Map(TIME_ATTACK_EVENTS.map(event => [event.trackId,
  freeze(clone(sourceTracks.find(track => track.id === event.trackId)))]));
const factoryVehicles = new Map(TIME_ATTACK_EVENTS.map(event => [event.vehicleId,
  freeze(clone(ORIGINAL_VEHICLES.find(vehicle => vehicle.id === event.vehicleId)))]));

export function timeAttackEvent(eventId) {
  return TIME_ATTACK_EVENTS.find(event => event.id === eventId) || null;
}

/** Read-only circuit geometry for course previews; session settings receive clones. */
export function timeAttackTrack(trackId) { return factoryTracks.get(trackId) || null; }

/** A fresh, mutable session config; no ownership check, fee, upgrades or saved playground options. */
export function createTimeAttackSettings(eventId, { camera = 'topdown' } = {}) {
  const event = timeAttackEvent(eventId);
  if (!event) throw new Error('Prueba de contrarreloj desconocida.');
  return {
    mode: 'practice', timeAttackEventId: event.id,
    track: clone(factoryTracks.get(event.trackId)), vehicle: clone(factoryVehicles.get(event.vehicleId)),
    surface: 'track', weather: 'clear', pace: 'normal', camera,
    raceRules: { count: 1, laps: 1, interaction: 'ghost', difficulty: 'club', fieldLevels: 'uniform', carCategory: 'any' },
  };
}
