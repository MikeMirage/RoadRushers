import { parentPort, threadId } from 'node:worker_threads';
import { performance } from 'node:perf_hooks';

// Controlled failure modes for lifecycle tests; never selected by production data.
parentPort.on('message', ({ id, serialized }) => {
  const input = JSON.parse(serialized);
  if (input.mode === 'crash') throw new Error('secret-worker-stack-and-payload');
  if (input.mode === 'exit') process.exit(17);
  if (input.mode === 'never') { for (;;) {} }
  if (input.mode === 'bad-protocol') { parentPort.postMessage({ id: id + 1, ok: true, result: {} }); return; }
  if (input.mode === 'fake-error') {
    parentPort.postMessage({ id, ok: false, error: { code: 'secret-worker-code', message: 'secret-worker-message', stack: 'secret-stack' } }); return;
  }
  const until = performance.now() + (input.busyMs || 0);
  while (performance.now() < until) {}
  parentPort.postMessage({ id, ok: true, result: { marker: input.marker || null, threadId } });
});
