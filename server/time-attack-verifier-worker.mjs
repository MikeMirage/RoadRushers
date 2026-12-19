import { parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { assertTimeAttackRuleset } from '../scripts/time-attack-ruleset-contract.mjs';

if (!parentPort) throw new Error('The verifier worker requires a parent port.');

const root = fileURLToPath(new URL('../', import.meta.url));
const assertParentRuleset = async () => {
  const ruleset = await assertTimeAttackRuleset(root);
  if (ruleset.contractSha256 !== workerData?.rulesetContractSha256) {
    throw new Error('The verifier worker ruleset differs from its parent.');
  }
};

// Workers are created lazily and replaced after cancellation or failure. Check
// before loading simulation code, then again before accepting any queued job.
// The pool exposes startup failures only through its fixed worker-error message.
await assertParentRuleset();
const [{ verifyTimeAttackReplay }, { ReplayValidationError }] = await Promise.all([
  import('./time-attack-verifier.mjs'), import('../src/time-attack-replay.js'),
]);
await assertParentRuleset();

parentPort.on('message', message => {
  const id = message?.id;
  if (!Number.isSafeInteger(id) || id < 1) return;
  try {
    if (!message || Object.keys(message).length !== 2 || typeof message.serialized !== 'string') {
      parentPort.postMessage({ id, ok: false, error: { code: 'schema' } }); return;
    }
    const result = verifyTimeAttackReplay(message.serialized);
    parentPort.postMessage({ id, ok: true, result });
  } catch (error) {
    // Never transfer stack traces, arbitrary error messages or the submitted payload.
    parentPort.postMessage({ id, ok: false, error: { code: error instanceof ReplayValidationError ? error.code : 'worker-error' } });
  }
});
