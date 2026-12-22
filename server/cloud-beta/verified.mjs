import {verifyTimeAttackReplay} from '../time-attack-verifier.mjs';
import {createTimeAttackSettings} from '../../src/time-attack.js';

// Worker only. accountId must come from the server-validated Auth session.
// Do not forward client-supplied result fields or caller-defined board IDs.
export function verifiedParameters(accountId, serialized, keepGhost=false) {
  const result=verifyTimeAttackReplay(serialized);
  const model=createTimeAttackSettings(result.eventId).vehicle.id;
  return {
    uid:accountId,
    context_id:JSON.stringify([result.eventId,result.contextKey,result.rulesSignature]),
    micros:Math.round(result.time*1e6), model,
    trajectory:keepGhost?result.ghost:null
  };
}
