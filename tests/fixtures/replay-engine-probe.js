import { runTimeAttackCapture } from './time-attack-capture.js';
import { TIME_ATTACK_EVENTS } from '../../src/time-attack.js';
import { verifyTimeAttackReplay } from '../../server/time-attack-verifier.mjs';
import { parseTimeAttackReplay } from '../../src/time-attack-replay.js';

// Synthetic compatibility diagnostic. Never a human attempt or ranking submission.
export const REQUIRED_EVENTS = Object.freeze([
  'ta-oval-v1', 'ta-esses-v1', 'ta-hairpin-v1',
  'ta-puerto-v1', 'ta-aserradero-v1', 'ta-faro-v1',
]);
const errorRecord = error => ({ name: String(error?.name || 'Error'), code: String(error?.code || 'probe'), message: String(error?.message || error) });
const exact = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function rejected(serialized, expected) {
  try { verifyTimeAttackReplay(serialized); return { expected, rejected: false, code: null, passed: false }; }
  catch (error) { return { expected, rejected: true, code: error.code || null, passed: error.code === expected }; }
}

/** The verifier determines the first finish. These controls must not become accepted records. */
function negativeChecks(serialized) {
  const shorter = JSON.parse(serialized), longer = JSON.parse(serialized), forged = JSON.parse(serialized);
  shorter.totalTicks--; shorter.runs.at(-1)[1]--;
  if (!shorter.runs.at(-1)[1]) shorter.runs.pop();
  longer.totalTicks++; longer.runs.at(-1)[1]++;
  forged.time = 0.001;
  return {
    oneTickShort: rejected(JSON.stringify(shorter), 'incomplete'),
    oneTickExtra: rejected(JSON.stringify(longer), 'trailing-ticks'),
    claimedClientTime: rejected(JSON.stringify(forged), 'schema'),
  };
}

function checkedVerification(eventId, serialized) {
  const result = verifyTimeAttackReplay(serialized);
  if (result.eventId !== eventId || result.status !== 'verified-offline' || result.authority !== 'resimulated-inputs') {
    throw new Error('The verifier returned another event or authority.');
  }
  return { ...result, timeMs: Math.round(result.time * 1000) };
}

export function run(requestJSON) {
  const request = JSON.parse(requestJSON);
  const eventIds = TIME_ATTACK_EVENTS.map(event => event.id);
  if (!exact(eventIds, REQUIRED_EVENTS)) throw new Error('The diagnostic must cover exactly the six reviewed official events; update it explicitly if the catalogue changes.');
  if (!['generate', 'verify'].includes(request.mode)) throw new Error('Unsupported engine-probe mode.');
  const utf8Bytes = Array.from(new TextEncoder().encode('Aé🚗\ud800Z'));
  if (!exact(utf8Bytes, [65, 195, 169, 240, 159, 154, 151, 239, 191, 189, 90])) throw new Error('The host UTF-8 adapter does not match TextEncoder.');
  if (request.mode === 'verify' && (!Array.isArray(request.attempts) ||
      !exact(request.attempts.map(attempt => attempt.eventId), REQUIRED_EVENTS))) {
    throw new Error('Missing, duplicate, reordered or unexpected events in cross-engine verification.');
  }
  const attempts = REQUIRED_EVENTS.map((eventId, index) => {
    try {
      let serialized, capture = null;
      if (request.mode === 'generate') {
        const generated = runTimeAttackCapture(eventId, { frameRate: 60, pauseFrames: 120 });
        serialized = generated.serialized;
        if (!serialized) throw new Error('The capture lifecycle did not retain an eligible replay.');
        const replay = parseTimeAttackReplay(serialized);
        capture = { source: generated.source, frameRate: generated.frameRate, frame: generated.frame,
          pausedFrames: generated.pausedFrames, time: generated.time, timeMs: Math.round(generated.time * 1000),
          ticks: replay.totalTicks, splits: generated.splits, status: generated.status };
      } else serialized = request.attempts[index].serialized;
      const verified = checkedVerification(eventId, serialized);
      return { eventId, ok: true, ...(capture ? { capture, serialized } : {}), verified,
        negativeChecks: negativeChecks(serialized) };
    } catch (error) { return { eventId, ok: false, error: errorRecord(error) }; }
  });
  return JSON.stringify({ version: 1, source: 'synthetic-engine-diagnostic-not-for-ranking',
    mode: request.mode, eventIds, host: globalThis.__replayEngineHost || null,
    utf8AdapterSelfTest: true, attempts });
}
