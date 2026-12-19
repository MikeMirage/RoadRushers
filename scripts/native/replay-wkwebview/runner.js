/* Owned diagnostic page, not injected into the game or another browser. */
'use strict';
const config = globalThis.REPLAY_PROBE_REQUESTS;
const status = document.querySelector('#status');
const send = (kind, payload) => window.webkit.messageHandlers.replayProbe.postMessage({ nonce: config.nonce, kind, payload });
const nextFrame = () => new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
(async () => {
  try {
    if (typeof TextEncoder !== 'function' || !Function.prototype.toString.call(TextEncoder).includes('[native code]')) {
      throw new Error('Native WebKit TextEncoder is required; no adapter is permitted.');
    }
    globalThis.__replayEngineHost = { engine: 'JavaScriptCore/WebKit', embedding: 'WKWebView iOS Simulator diagnostic',
      userAgent: navigator.userAgent, platform: navigator.platform, textEncoder: 'native WebKit',
      origin: location.protocol, nonce: config.nonce, bundleSha256: config.bundleSha256 };
    status.textContent = 'Generating six synthetic captures…';
    await nextFrame();
    send('generated', ReplayEngineProbe.run(JSON.stringify(config.generate)));
    status.textContent = 'Checking six V8 input replays…';
    await nextFrame();
    send('verified', ReplayEngineProbe.run(JSON.stringify(config.verify)));
    status.textContent = 'Both JSON outputs exported.\nNode will compare ticks, milliseconds, eight checkpoints and ghost poses.';
  } catch (error) {
    status.textContent = 'Failed: ' + String(error.message || error);
    send('error', String(error.stack || error).slice(0, 2048));
  }
})();
