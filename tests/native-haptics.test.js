import test from 'node:test';
import assert from 'node:assert/strict';
import { createNativeHaptics } from '../src/native-haptics.js';

function fixture(platform = 'ios') {
  const calls = [];
  const plugin = {
    impact(options) { assert.equal(this, plugin); calls.push(['impact', options]); return Promise.resolve(); },
    notification(options) { assert.equal(this, plugin); calls.push(['notification', options]); return Promise.resolve(); },
  };
  const cap = { isNativePlatform: () => true, getPlatform: () => platform,
    isPluginAvailable: name => name === 'Haptics', Plugins: { Haptics: plugin } };
  return { calls, cap, plugin };
}

test('dispatches the native plugin contract on iOS and Android without heavy/long vibration', () => {
  for (const platform of ['ios', 'android']) {
    const { calls, cap } = fixture(platform);
    const bridge = createNativeHaptics({ getCapacitor: () => cap, isVisible: () => true });
    bridge.impact('LIGHT'); bridge.impact('MEDIUM'); bridge.success();
    bridge.impact('HEAVY'); bridge.impact(null);
    assert.deepEqual(calls, [['impact', {style:'LIGHT'}], ['impact', {style:'MEDIUM'}], ['notification', {type:'SUCCESS'}]]);
  }
});

test('web, missing native plugin and hidden app remain silent with no deferred playback', () => {
  const { calls, cap } = fixture();
  let current, visible = true;
  const bridge = createNativeHaptics({ getCapacitor: () => current, isVisible: () => visible });
  bridge.impact('LIGHT'); bridge.success();
  current = {...cap, isNativePlatform: () => false}; bridge.success();
  current = {...cap, getPlatform: () => 'web'}; bridge.success();
  current = {...cap, isPluginAvailable: () => false}; bridge.success();
  current = {...cap, Plugins: {}}; bridge.success();
  current = cap; visible = false; bridge.impact('MEDIUM'); bridge.success();
  visible = true; assert.equal(calls.length, 0);
  bridge.success(); assert.equal(calls.length, 1);
});

test('synchronous native failures and rejected promises cannot escape into gameplay', async () => {
  const { cap, plugin } = fixture();
  const bridge = createNativeHaptics({ getCapacitor: () => cap, isVisible: () => true });
  plugin.impact = () => { throw new Error('bridge missing'); };
  plugin.notification = () => Promise.reject(new Error('unsupported device'));
  assert.doesNotThrow(() => { bridge.impact('LIGHT'); bridge.success(); });
  createNativeHaptics({ getCapacitor: () => { throw new Error('unavailable'); }, isVisible: () => true }).success();
  await new Promise(resolve => setImmediate(resolve));
});
