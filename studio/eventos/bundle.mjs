// Edición de revisión autónoma. No cambia vite.config ni el paquete móvil.
import {build} from 'vite'
import {fileURLToPath} from 'node:url'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {resolve,dirname} from 'node:path'
const dir=fileURLToPath(new URL('./',import.meta.url))
const root=resolve(dir,'../..')
const ruta=resolve(root,process.argv[2]||'artifacts/direccion-eventos/PRL-Eventos.html')
const salida=await build({root,configFile:false,publicDir:false,build:{
  target:'es2022',write:false,lib:{entry:resolve(dir,'visor.js'),name:'PRLEventos',formats:['iife']}
}})
let js=[salida].flat().flatMap(x=>x.output).find(x=>x.type==='chunk').code
for(const url of new Set(js.match(/\/assets\/prl\/ranks\/[\w-]+\.webp/g)||[])){
  const img=await readFile(resolve(root,'public'+url))
  js=js.replaceAll(url,'data:image/webp;base64,'+img.toString('base64'))
}
let css=await readFile(resolve(dir,'estudio.css'),'utf8')
for(const fuente of ['titular','lectura']){
  const url='../identity/tipos/'+fuente+'.woff2'
  css=css.replace(url,'data:font/woff2;base64,'+(await readFile(resolve(dir,url))).toString('base64'))
}
const html=(await readFile(resolve(dir,'index.html'),'utf8'))
  .replace('<link rel="stylesheet" href="./estudio.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="./visor.js"></script>',()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
await mkdir(dirname(ruta),{recursive:true})
await writeFile(ruta,html)
console.log(ruta)
