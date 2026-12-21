// Keep preview-only entries out of the verified racing and mobile builds.
import web from './vite.config.js';
import {VEHICLES} from './src/game-catalog.js';
import {normalizePath} from 'vite';
import {fuentesWeb} from './studio/circuitos-reales/fuentes-web.mjs';
const rollup = web.build.rollupOptions;
const pro=new Map(Array.from(fuentesWeb(),([name,code])=>[normalizePath(name),code]));
// Send just the live list of names to the GP picker, leaving Three.js for the race.
const cars=Object.fromEntries(VEHICLES.map(v=>[v.model,v.name]));
const circuitos=()=>({
  name:'prl-lombardia-pages',
  enforce:'pre',
  resolveId(id){if(id==='virtual:prl-gp-cars')return '\0'+id;},
  load(id){
    if(id==='\0virtual:prl-gp-cars')return 'export default '+JSON.stringify(cars)+';';
    return pro.get(id);
  }
});
export default {
  ...web,
  plugins:[...web.plugins,circuitos()],
  worker:{plugins:()=>[circuitos()]},
  build: {...web.build, rollupOptions: {...rollup, input: [...rollup.input, 'test/index.html', 'test/gp/index.html', 'studio/p2/index.html', 'studio/ar/index.html']}}
};
