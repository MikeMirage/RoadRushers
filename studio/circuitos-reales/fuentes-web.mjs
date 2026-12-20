// La edición Pro de Pages y sus pruebas consumen las mismas fuentes. Generamos
// únicamente las piezas web en un directorio desechable. No se escribe en src,
// en el índice de Git ni en el inventario revisado para el paquete de móvil.
import {execFileSync} from 'node:child_process';
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export function fuentesWeb(){
  const root=fileURLToPath(new URL('../../',import.meta.url));
  const patch=readFileSync(new URL('integracion-web.patch',import.meta.url),'utf8');
  const names=[...patch.matchAll(/^diff --git a\/(src\/[a-z0-9-]+\.js) b\/\1$/gm)].map(m=>m[1]);
  if(!names.length||names.length!==patch.match(/^diff --git /gm)?.length)throw Error('Revisar la integración web de Lombardia');
  const staging=mkdtempSync(join(tmpdir(),'prl-lombardia-'));
  try{
    mkdirSync(join(staging,'src'));
    for(const name of names)copyFileSync(join(root,name),join(staging,name));
    // Sin fusiones automáticas. Si cambia un punto de integración, Git indica
    // el archivo y la línea a revisar y la compilación termina con error.
    execFileSync('git',['apply','--no-index','-'],{cwd:staging,input:patch});
    return new Map(names.map(name=>[resolve(root,name),readFileSync(join(staging,name),'utf8')]));
  }finally{
    rmSync(staging,{recursive:true,force:true});
  }
}
