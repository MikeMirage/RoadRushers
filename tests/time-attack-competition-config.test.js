import test from 'node:test';
import assert from 'node:assert/strict';
import { TIME_ATTACK_COMPETITION_BUILD, resolveTimeAttackCompetitionConfig as resolve } from '../src/time-attack-competition-config.js';

test('the distributed build is disabled and ignores stale endpoint fields while off', () => {
  assert.equal(TIME_ATTACK_COMPETITION_BUILD.mode, 'off');
  assert.deepEqual(resolve(), {enabled:false, mode:'off', baseURL:'', privacyUrl:'', supportUrl:''});
  assert.deepEqual(resolve({mode:'off', baseURL:'https://unreviewed.invalid/'}), resolve());
  assert.ok(Object.isFrozen(resolve()));
});

test('preview is explicitly local and cannot redirect a credential to a remote service', () => {
  for (const baseURL of ['http://localhost:5191', 'http://127.0.0.1:5191/v2/', 'http://[::1]:5191/v2']) {
    const config = resolve({mode:'preview', baseURL});
    assert.equal(config.enabled, true); assert.equal(config.mode, 'preview');
    assert.equal(config.baseURL, `${new URL(baseURL).origin}/v2/`);
  }
  for (const baseURL of ['http://example.com', 'https://example.com', 'http://localhost.evil.invalid', 'http://127.0.0.1@evil.invalid', 'file:///tmp/api']) {
    assert.throws(() => resolve({mode:'preview', baseURL}), /Invalid competition/);
  }
});

test('live builds need HTTPS service, privacy and support destinations', () => {
  const good = {mode:'live',baseURL:'https://competition.example/v2',privacyUrl:'https://game.example/privacy',supportUrl:'https://game.example/support'};
  assert.equal(resolve(good).baseURL, 'https://competition.example/v2/');
  for (const change of [{baseURL:'http://competition.example'}, {baseURL:'https://localhost'}, {privacyUrl:''}, {supportUrl:'javascript:alert(1)'}, {privacyUrl:'http://game.example/privacy'}, {supportUrl:'https://127.0.0.1/help'}]) {
    assert.throws(() => resolve({...good,...change}), /Invalid competition/);
  }
});

test('unknown modes, userinfo, query, fragment and arbitrary service routes are rejected', () => {
  for (const input of [null,{}, {mode:'on'}, ...['http://user:secret@localhost:5191', 'http://localhost:5191/?url=evil', 'http://localhost:5191/#remote', 'http://localhost:5191/other'].map(baseURL=>({mode:'preview',baseURL}))]) {
    assert.throws(() => resolve(input), /Invalid competition/);
  }
});
