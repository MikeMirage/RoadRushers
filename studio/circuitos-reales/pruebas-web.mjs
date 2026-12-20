// Importar solo desde los ensayos de Node, antes de cargar los módulos de juego.
import {registerHooks} from 'node:module';
import {fileURLToPath} from 'node:url';
import {fuentesWeb} from './fuentes-web.mjs';

const modules=fuentesWeb();
registerHooks({
  load(url,context,next){
    const source=url.startsWith('file:')?modules.get(fileURLToPath(url)):undefined;
    return source===undefined?next(url,context):{source,format:'module',shortCircuit:true};
  }
});
