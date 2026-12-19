import test from 'node:test';
import assert from 'node:assert/strict';
import { ForegroundLaunchGuard } from '../src/session-lifecycle.js';

test('a load that crossed a background interruption needs a fresh launch even after returning', async () => {
  let hidden = false, release;
  const lifecycle = new ForegroundLaunchGuard(() => hidden);
  const ticket = lifecycle.capture();
  const assets = new Promise(resolve => { release = resolve; });
  const preparation = assets.then(() => lifecycle.mayStart(ticket) ? 'countdown' : 'ready');
  hidden = true; lifecycle.interrupt();
  hidden = false; release();
  assert.equal(await preparation, 'ready');
  assert.equal(lifecycle.mayStart(lifecycle.capture()), true);
});

test('hidden or unfocused launch requests cannot become automatic starts later', () => {
  let hidden = false;
  const lifecycle = new ForegroundLaunchGuard(() => hidden);
  const beforeBlur = lifecycle.capture();
  lifecycle.interrupt(); // Window blur can happen while document.hidden is false.
  assert.equal(lifecycle.mayStart(beforeBlur), false);
  hidden = true;
  const backgroundRequest = lifecycle.capture();
  hidden = false;
  assert.equal(lifecycle.mayStart(backgroundRequest), false);
  const visibleRequest = lifecycle.capture();
  hidden = true;
  assert.equal(lifecycle.mayStart(visibleRequest), false);
});

test('foreground preparation is allowed and malformed tickets never authorize a start', () => {
  const lifecycle = new ForegroundLaunchGuard(() => false);
  assert.equal(lifecycle.mayStart(lifecycle.capture()), true);
  for (const ticket of [null, undefined, {}, {revision:0}, {revision:0,visible:1}]) {
    assert.equal(lifecycle.mayStart(ticket), false);
  }
});
