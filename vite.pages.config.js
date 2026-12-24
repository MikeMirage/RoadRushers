// Keep preview-only entries out of the verified racing and mobile builds.
import web from './vite.config.js';
import {editionPage} from './web/edition-pages.mjs';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {compartirHTML} from './studio/qr/generar.mjs';
import {VEHICLES} from './src/game-catalog.js';
import {normalizePath} from 'vite';
import {fuentesWeb} from './studio/circuitos-reales/fuentes-web.mjs';
const shareFile='prl-circuit-24dec-v1.jpg';
const shareImage='https://pocketracingleague.com/'+shareFile;
const shareAlt='Pocket Racing League · Dos coches en miniatura recorren la pista roja y azul de PRL';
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
    writeBundle({dir},bundle){
      if(!dir||!bundle['index.html'])return;
      const html=readFileSync(dir+'/index.html','utf8');
      const base=JSON.parse(readFileSync(new URL('./public/prl.webmanifest',import.meta.url),'utf8'));
      for(const path of ['alpha','demo']){
        mkdirSync(dir+'/'+path,{recursive:true});
        const {page,manifest}=editionPage(html,base,path);
        writeFileSync(dir+'/'+path+'/index.html',page);
        writeFileSync(dir+'/'+path+'/prl.webmanifest',JSON.stringify(manifest));
      }
    },
    enforce:'pre',
    transform(code,id){
      if(!id.endsWith('/src/game-entry.js'))return;
      const start="import('./main.js')";
      if(!code.includes(start))throw Error('Entrada de PRL incompatible');
      // Consume recovery fragments once in the top window, before desktop framing.
      const frame='if(framedGame(';
      if(!code.includes(frame))throw Error('Marco de PRL incompatible');
      return "import {launchWeb,failedLaunch} from '../web/launcher.js';import {takeRecovery} from '../web/beta/password.js';const demo=/\\/demo(?:\\/index\\.html|\\/)?$/.test(location.pathname);const recovery=!demo&&takeRecovery(location,history);\n"+
        code.replace(frame,'if(!recovery&&framedGame(').replace(start,"launchWeb(demo,recovery).then(()=>import('./main.js')).catch(failedLaunch)");
    }
  },{
    name:'prl-compartir-qr',
    transformIndexHtml(html,ctx){
      if(ctx.path!=='/index.html')return html;
      return [
        {tag:'style',children:readFileSync(new URL('./web/loading.css',import.meta.url),'utf8')},
        {tag:'div',injectTo:'body-prepend',attrs:{id:'prl-boot',class:'prl-wait',role:'status'},
          children:`<img alt="Pocket Racing League" width="270" height="128" src="data:image/svg+xml;base64,${readFileSync(new URL('./studio/identity/PRL-Nieve.svg',import.meta.url)).toString('base64')}"><i></i><span>Cargando</span><a href="">Recargar</a>`},
        ...Object.entries({
          'og:type':'website','og:title':'Pocket Racing League',
          'og:description':'Compite en duelos y copas, mejora tus coches y sube de rango.',
          'og:image':shareImage,'og:image:type':'image/jpeg','og:image:width':'1200','og:image:height':'630',
          'og:image:alt':shareAlt
        }).map(([property,content])=>({tag:'meta',attrs:{property,content}})),
        {tag:'meta',attrs:{name:'twitter:image',content:shareImage}},
        {tag:'meta',attrs:{name:'twitter:image:alt',content:shareAlt}},
        {tag:'meta',attrs:{name:'twitter:card',content:'summary_large_image'}}
      ];
    },
    generateBundle(){
      for(const fileName of [shareFile,'prl-share.jpg'])this.emitFile({type:'asset',fileName,
        source:readFileSync(new URL('./web/beta/prl-share.jpg',import.meta.url))});
      this.emitFile({type:'asset',fileName:'compartir/index.html',
        source:compartirHTML().replace('<title>','<meta property="og:image" content="'+shareImage+'"><meta property="og:image:alt" content="'+shareAlt+'"><title>').replace('<title>','<link rel="icon" href="../favicon.svg?v=2"><link rel="apple-touch-icon" href="../apple-touch-icon.png"><title>')});
    }
  }],
  worker:{plugins:()=>[circuitos()]},
  build: {...web.build, rollupOptions: {...rollup, input: [...rollup.input, 'economy.html', 'test/index.html', 'test/gp/index.html', 'studio/p2/index.html']}}
};
