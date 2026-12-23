// Keep preview-only entries out of the verified racing and mobile builds.
import web from './vite.config.js';
import {compartirHTML} from './studio/qr/generar.mjs';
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
  define:{...web.define,"import.meta.env.PRL_LAB":"true"},
  plugins:[...web.plugins,circuitos(),{
    name:'prl-beta-web',
    enforce:'pre',
    transform(code,id){
      if(!id.endsWith('/src/game-entry.js'))return;
      const start="import('./main.js')";
      if(!code.includes(start))throw Error('Entrada de PRL incompatible');
      // Consume recovery fragments once in the top window, before desktop framing.
      const frame='if(framedGame(';
      if(!code.includes(frame))throw Error('Marco de PRL incompatible');
      return "import {takeRecovery} from '../web/beta/password.js';const recovery=takeRecovery(location,history);\n"+
        code.replace(frame,'if(!recovery&&framedGame(').replace(start,"import('../web/beta/index.js').then(m=>m.prepare(recovery)).then(()=>import('./main.js'))");
    }
  },{
    name:'prl-compartir-qr',
    generateBundle(){
      this.emitFile({type:'asset',fileName:'compartir/index.html',
        source:compartirHTML().replace('<title>','<link rel="icon" href="../favicon.svg"><title>')});
    }
  }],
  worker:{plugins:()=>[circuitos()]},
  build: {...web.build, rollupOptions: {...rollup, input: [...rollup.input, 'economy.html', 'test/index.html', 'test/gp/index.html', 'studio/p2/index.html']}}
};
