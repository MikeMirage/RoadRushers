// Keep preview-only entries out of the verified racing and mobile builds.
import web from './vite.config.js';
import {normalizePath} from 'vite';
import {fuentesWeb} from './studio/circuitos-reales/fuentes-web.mjs';
const rollup = web.build.rollupOptions;
const pro=new Map(Array.from(fuentesWeb(),([name,code])=>[normalizePath(name),code]));
const circuitos=()=>({
  name:'prl-lombardia-pages',
  enforce:'pre',
  load(id){return pro.get(id);}
});
export default {
  ...web,
  plugins:[...web.plugins,circuitos()],
  worker:{plugins:()=>[circuitos()]},
  build: {...web.build, rollupOptions: {...rollup, input: [...rollup.input, 'test/index.html', 'test/gp/index.html', 'studio/p2/index.html']}}
};
