// Keep preview-only entries out of the verified racing and mobile builds.
import web from './vite.config.js';
const rollup = web.build.rollupOptions;
export default {
  ...web,
  build: {...web.build, rollupOptions: {...rollup, input: [...rollup.input, 'test/index.html', 'studio/p2/index.html']}}
};
