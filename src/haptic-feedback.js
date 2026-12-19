const BRAKE_ON = .20;
const BRAKE_OFF = .10;
const CONTACT_MIN = .18;
const CONTACT_MEDIUM = .50;
const IMPACT_COOLDOWN_MS = 120;
const SUCCESS_COOLDOWN_MS = 600;

const unit = value => Number.isFinite(value) && value >= 0 && value <= 1;
// Touch/keyboard driving uses booleans; gamepad and recorded attempts use 0..1.
const brakeValue = value => typeof value === 'boolean' ? Number(value) : value;
const eventId = value => Number.isSafeInteger(value) && value >= 0;
const defaultNow = () => globalThis.performance?.now?.() ?? Date.now();

/**
 * Inject bridge.impact('LIGHT'|'MEDIUM'), bridge.success(), and a millisecond clock.
 * No timers, listeners, physical forces, or pending feedback: every event is consumed
 * even while disabled/inactive or cooling down. Call reset at each new attempt and
 * update({active:false,...currentInputAndContact}) before pausing or hiding the app.
 *
 * Brake uses hysteresis; contact uses the physical hit ID, not its decaying envelope.
 * An edge intensity of .18 represents ~1.73 m/s closing speed in edge-contact.js.
 * Finish requires the last update to be active. It can supersede a recent impact,
 * but successes have their own 600 ms guard. Both guards survive reset/restart.
 * Boolean returns mean a bridge call was attempted, not that a device vibrated.
 */
export function createHapticFeedback({bridge = null, now = defaultNow} = {}) {
  let enabled = true, active = false, closed = false, braking = false, lastEdgeId = 0;
  let lastSample = null, lastPulse = -Infinity, lastSuccess = -Infinity;

  function clock() {
    let time;
    try { time = now(); } catch { return null; }
    if (!Number.isFinite(time) || time < 0) return null;
    if (lastSample !== null && time < lastSample) {
      // Reject this event, then preserve remaining cooldown in the new clock epoch.
      // A clock correction must not mute feedback until the old timestamp returns.
      if (Number.isFinite(lastPulse)) lastPulse = time - Math.min(IMPACT_COOLDOWN_MS, lastSample - lastPulse);
      if (Number.isFinite(lastSuccess)) lastSuccess = time - Math.min(SUCCESS_COOLDOWN_MS, lastSample - lastSuccess);
      lastSample = time;
      return null;
    }
    lastSample = time;
    return time;
  }

  function send(method, style) {
    try {
      const fn = bridge?.[method];
      if (typeof fn !== 'function') return false;
      try {
        const result = method === 'impact' ? fn.call(bridge, style) : fn.call(bridge);
        Promise.resolve(result).catch(() => {});
      } catch { /* Native feedback is optional; failure never interrupts a tick. */ }
      return true;
    } catch { return false; }
  }

  return {
    setEnabled(value) { enabled = value === true; },

    reset(sample = {}) {
      const brake = brakeValue(sample?.brake);
      braking = unit(brake) && brake > BRAKE_ON;
      lastEdgeId = eventId(sample?.edgeHitId) ? sample.edgeHitId : 0;
      active = false;
      closed = false;
    },

    update(sample = {}) {
      active = sample?.active === true;
      let brakeOnset = false, contactOnset = false;
      const brake = brakeValue(sample?.brake);
      if (unit(brake)) {
        brakeOnset = !braking && brake > BRAKE_ON;
        if (brakeOnset) braking = true;
        else if (brake <= BRAKE_OFF) braking = false;
      }
      if (eventId(sample?.edgeHitId) && sample.edgeHitId > lastEdgeId) {
        lastEdgeId = sample.edgeHitId;
        contactOnset = unit(sample.edgeImpact) && sample.edgeImpact >= CONTACT_MIN;
      }
      if (!enabled || !active || closed || (!brakeOnset && !contactOnset)) return false;
      const time = clock();
      if (time === null || time - lastPulse < IMPACT_COOLDOWN_MS) return false;
      lastPulse = time;
      return send('impact', contactOnset && sample.edgeImpact >= CONTACT_MEDIUM ? 'MEDIUM' : 'LIGHT');
    },

    finish(valid = true) {
      if (closed) return false;
      closed = true;
      if (valid !== true || !enabled || !active) return false;
      const time = clock();
      if (time === null || time - lastSuccess < SUCCESS_COOLDOWN_MS) return false;
      lastSuccess = lastPulse = time;
      return send('success');
    },
  };
}
