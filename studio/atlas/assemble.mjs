import {execFileSync} from 'node:child_process'
import {readFile,writeFile,copyFile,mkdir,readdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const base=resolve(root,'artifacts/production-week'),d=resolve(base,'iteration-22-rally')
const src=resolve(root,'studio/atlas'),shots=resolve(root,'studio/tramos')
const file=name=>readFile(resolve(src,name),'utf8')
const bundle=(page,out)=>execFileSync(process.execPath,[resolve(src,'bundle.mjs'),page,out],{cwd:root,stdio:'inherit'})
const cars=resolve(base,'iteration-22-coches'),viewer=resolve(cars,'index.html')
await mkdir(resolve(d,'motor'),{recursive:true})
await mkdir(resolve(d,'detalle'),{recursive:true})
for(const name of ['sahara-b','reunion-a','woodland-a']){
  await copyFile(resolve(shots,'anterior',name+'.jpg'),resolve(d,'detalle',name+'-antes.jpg'))
}
await mkdir(resolve(d,'tipos'),{recursive:true})
bundle('coches',viewer)
bundle('rally',resolve(d,'conducir.html'))
await copyFile(viewer,resolve(d,'coches.html'))
await copyFile(resolve(d,'conducir.html'),resolve(cars,'conducir.html'))
await mkdir(resolve(cars,'tipos'),{recursive:true})
for(const [from,to] of [['barlow-condensed/files/barlow-condensed-latin-800-italic','titular'],['dm-sans/files/dm-sans-latin-500-normal','lectura']]){
 await copyFile(resolve(root,'node_modules/@fontsource/'+from+'.woff2'),resolve(d,'tipos/'+to+'.woff2'))
 await copyFile(resolve(d,'tipos/'+to+'.woff2'),resolve(cars,'tipos/'+to+'.woff2'))
}
const inline=(await file('pistas.js')).replaceAll('export const ','const ')+(await file('atlas.js'))
const gallery=(await file('index.html')).replace('<script src="./atlas.js"></script>',()=>'<script>'+inline+'</script>')
await writeFile(resolve(d,'index.html'),gallery)
await copyFile(resolve(src,'overpaint.html'),resolve(d,'overpaint.html'))
for(const f of await readdir(shots))if(/-[abc]\.jpg$/.test(f))await copyFile(resolve(shots,f),resolve(d,'motor',f))

