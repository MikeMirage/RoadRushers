// One portable file. No requests, external scripts, player saves or server.
import {build} from 'vite'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
const base='studio/arcade/'
const data=async(mime,file)=>'data:'+mime+';base64,'+(await readFile(file)).toString('base64')
const smoke=await data('image/png','public/sprites/smoke.png')
const result=await build({configFile:false,logLevel:'error',plugins:[{
  name:'arcade-offline',enforce:'pre',
  transform(code,id){
    if(id.endsWith('/drift-effects.js'))return code.replace(/\x60\$\{import.meta.env.BASE_URL\}sprites\/smoke\.png\x60/,JSON.stringify(smoke))
  }
}],build:{write:false,target:'es2022',lib:{entry:resolve(base+'main.js'),name:'Lince',formats:['iife']}}})
const chunks=[result].flat().flatMap(z=>z.output).filter(r=>r.type==='chunk')
if(chunks.length!==1)throw Error('La demo debe poder abrirse sin red')
const html=(await readFile(base+'index.html','utf8'))
  .replace('../identity/tipos/lectura.woff2',await data('font/woff2','studio/identity/tipos/lectura.woff2'))
  .replace('../identity/tipos/titular.woff2',await data('font/woff2','studio/identity/tipos/titular.woff2'))
  .replace('../identity/PRL-Nieve.svg',await data('image/svg+xml','studio/identity/PRL-Nieve.svg'))
  .replace('<script type="module" src="./main.js"></script>',()=>'<script>'+chunks[0].code.replace(/<\/script/gi,'<\\/script')+'</script>')
await mkdir('output/arcade',{recursive:true})
await writeFile('output/arcade/index.html',html)
console.log('Demo local · '+Buffer.byteLength(html)+' B')
