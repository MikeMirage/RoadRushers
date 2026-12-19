import test from 'node:test';
import assert from 'node:assert/strict';
import { EngineAudio } from '../src/audio.js';

// Real EngineAudio methods; only the platform AudioContext/media boundary is fake.
// These checks do not establish actual device interruption or audible playback.
function contextAt(state) {
  return {
    state, currentTime: 7, resumes: 0,
    resume() { this.resumes++; return Promise.resolve(); },
  };
}

test('audio recovery gesture requests resume for an existing suspended context', () => {
  const audio = new EngineAudio();
  audio.context = contextAt('suspended');
  assert.equal(audio.unlock(), true);
  assert.equal(audio.context.resumes, 1);
});

test('audio recovery gesture also requests resume for an interrupted context', () => {
  const audio = new EngineAudio();
  audio.context = contextAt('interrupted');
  audio.unlock();
  assert.equal(audio.context.resumes, 1);
});

test('running contexts are reused and closed contexts are not resumed', () => {
  for (const state of ['running', 'closed']) {
    const audio = new EngineAudio();
    const context = audio.context = contextAt(state);
    assert.equal(audio.unlock(), state === 'running');
    assert.equal(context.resumes, 0);
    assert.equal(audio.context, context);
  }
});

test('user mute prevents recovery from resuming an existing context', () => {
  for (const state of ['suspended', 'interrupted']) {
    const audio = new EngineAudio();
    audio.enabled = false;
    audio.context = contextAt(state);
    assert.equal(audio.unlock(), false);
    assert.equal(audio.context.resumes, 0);
  }
});

test('hidden app does not resume or retry media playback on a recovery gesture', () => {
  for (const state of ['running', 'suspended', 'interrupted', 'closed']) {
    const audio = new EngineAudio();
    audio.context = contextAt(state);
    audio.hidden = true;
    const track = { blocked: true };
    audio.music.set('pending-track', track);
    assert.equal(audio.unlock(), false);
    assert.equal(audio.context.resumes, 0);
    assert.equal(track.blocked, true);
  }
  const fresh = new EngineAudio();
  fresh.hidden = true;
  assert.equal(fresh.unlock(), false);
  assert.equal(fresh.context, undefined, 'hidden gestures must not construct an AudioContext');
});

test('rejected platform recovery is handled and a later explicit gesture can retry', async () => {
  for (const state of ['suspended', 'interrupted']) {
    const audio = new EngineAudio();
    let requests = 0;
    audio.context = {
      state,
      resume() {
        requests++;
        return requests === 1 ? Promise.reject(new Error('Platform interruption persists')) : Promise.resolve();
      },
    };
    assert.equal(audio.unlock(), true);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(requests, 1);
    assert.equal(audio.context.state, state, 'requesting recovery does not establish actual playback');
    audio.unlock();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(requests, 2);
  }
});

test('backgrounding pauses each music element without losing its playback position or preferences', () => {
  const audio = new EngineAudio();
  audio.context = contextAt('running');
  for (const name of ['master', 'engineBus', 'fxBus', 'ambientBus', 'uiBus']) {
    audio[name] = { gain: { value: 0, setTargetAtTime(value) { this.value = value; } } };
  }
  audio.setOptions({ masterVolume: .63, musicVolume: .27 });
  const elements = [12, 41].map(currentTime => ({ currentTime, paused: false, pause() { this.paused = true; } }));
  elements.forEach((element, i) => audio.music.set(`track-${i}`, { element }));
  const options = { ...audio.options };
  audio.setHidden(true);
  assert.ok(elements.every(element => element.paused));
  assert.equal(audio.master.gain.value, 0);
  audio.setHidden(false);
  assert.deepEqual(elements.map(element => element.currentTime), [12, 41]);
  assert.deepEqual(audio.options, options);
  assert.equal(audio.master.gain.value, .63);
});
