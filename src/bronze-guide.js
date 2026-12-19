import { BRONZE_LINES } from './bronze-lines.js';
import { timeAttackEvent } from './time-attack-catalog.js';
import { TIME_ATTACK_GATES } from './time-attack-splits.js';

/** A visual pace car for a first attempt. Never a player record or a competitive replay. */
export function bronzeGuide(event, circuit, contextKey) {
  const official = timeAttackEvent(event?.id);
  const line = official && BRONZE_LINES[official.id];
  if (!line || contextKey !== line.key || official.revision !== event.revision ||
      official.trackId !== event.trackId || circuit?.config?.id !== official.trackId) return null;

  const duration = official.medals.bronze;
  const finish = line.rows.at(-1)[0] / 1000;
  if (!Number.isFinite(duration) || duration < finish) return null;

  // Ease the simulated lap down to bronze pace. The clock starts at 1× to
  // preserve standing-start acceleration. Divide speed by its time derivative.
  const ease = 2, stretch = (duration - finish) * (finish + ease) / (finish * finish);
  const frames = line.rows.map(([ms, x, z, heading, steer, speed, distance], i) => {
    const t = ms / 1000;
    const elapsed = i === line.rows.length - 1 ? duration : t + stretch * t * t / (t + ease);
    const rate = 1 + stretch * (1 - (ease / (t + ease)) ** 2);
    return [elapsed, x / 100, 0, z / 100, heading / 1000, 0, 0, steer / 100, speed / 10 / rate, distance / 100];
  });
  const times = line.gates.map(index => frames[index][0]);
  return {
    ghost: { version: 1, duration, frames },
    splits: { version: 1, contextKey, duration, gates: [...TIME_ATTACK_GATES], times },
  };
}
