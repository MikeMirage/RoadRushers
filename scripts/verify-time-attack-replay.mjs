#!/usr/bin/env node
import { open } from 'node:fs/promises';
import { verifyTimeAttackReplay } from '../server/time-attack-verifier.mjs';
import { TIME_ATTACK_REPLAY_MAX_BYTES } from '../src/time-attack-replay.js';

const args = process.argv.slice(2);
if (args.length !== 1 || args[0] === '--help') {
  console.log('Usage: node scripts/verify-time-attack-replay.mjs replay.json');
  console.log('Verifies one local input replay. Does not publish results or contact a service.');
  process.exitCode = args[0] === '--help' ? 0 : 2;
} else {
  let handle;
  try {
    handle = await open(args[0], 'r');
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > TIME_ATTACK_REPLAY_MAX_BYTES) throw new Error('Replay must be a regular file of at most 512 KiB.');
    // Bounded read also prevents a growing file from bypassing the stat limit.
    const bytes = Buffer.alloc(TIME_ATTACK_REPLAY_MAX_BYTES + 1);
    let total = 0;
    while (total < bytes.length) {
      const { bytesRead } = await handle.read(bytes, total, bytes.length - total, total);
      if (!bytesRead) break;
      total += bytesRead;
    }
    if (total > TIME_ATTACK_REPLAY_MAX_BYTES) throw new Error('Replay exceeds 512 KiB.');
    const { ghost, ...result } = verifyTimeAttackReplay(bytes.subarray(0, total).toString('utf8'));
    console.log(JSON.stringify({ ...result, ghostFrames: ghost.frames.length }, null, 2));
  } catch (error) {
    console.error(JSON.stringify({ status: 'rejected', code: error.code || 'file', reason: error.message }));
    process.exitCode = 1;
  } finally { await handle?.close(); }
}
