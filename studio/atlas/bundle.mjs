// Offline review version. Keep the game runtime separate from both art tools.
import {studioSeries as series} from '../p2/series.js'
import { build } from 'vite'
import fs from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=resolve(fileURLToPath(new URL('../../',import.meta.url)))
const b64=async file=>(await fs.readFile(resolve(root,file))).toString('base64')
async function standalone(page,input,dest,cars=false){
 const smoke='data:image/png;base64,'+await b64('public/sprites/smoke.png')
 const samples=cars?await Promise.all(['v8-steady','tire-scrub-r4'].map(async name=>'data:audio/mpeg;base64,'+await b64('public/audio/magnific-v2/'+name+'.mp3'))):[]
 if(cars)samples.push('data:audio/wav;base64,'+await b64('public/audio/magnific-v2/road-foley.wav'))
 const impacts=cars?'data:audio/wav;base64,'+await b64('public/audio/magnific-v2/accident-foley.wav'):''
 const track=cars?'data:audio/mpeg;base64,'+await b64('public/audio/suno/ready/suno-golden-apex-a.mp3'):''
 // Standalone cinema also needs the driver's badge when opened from a file.
 const ranks={},flags={}
 if(cars){
   const flagFolder='public/assets/prl/countries'
   for(const name of await fs.readdir(resolve(root,flagFolder))){
     if(name.endsWith('.svg'))flags[name.slice(0,-4)]='data:image/svg+xml;base64,'+await b64(flagFolder+'/'+name)
   }
   const folder='public/assets/prl/ranks'
   for(const name of await fs.readdir(resolve(root,folder))){
     if(name.endsWith('.webp'))ranks[name]='data:image/webp;base64,'+await b64(folder+'/'+name)
   }
 }
 const voiceBank='data:audio/mpeg;base64,'+await b64('src/race-announcer.mp3')
 const ink=cars?'data:image/svg+xml;base64,'+await b64('studio/identity/PRL-Tinta.svg'):''
 const snow=cars?'data:image/svg+xml;base64,'+await b64('studio/identity/PRL-Nieve.svg'):''
 const closure=cars?'data:video/mp4;base64,'+await b64('studio/identity/PRL-Cierre.mp4'):''
 const signature=cars?'data:audio/mp4;base64,'+await b64('studio/identity/PRL-Cierre.m4a'):''
 const carIds=['apex','velo','stratos','raptor','c7-sport','s15','c992']
 // Inline before Vite expands dynamic URL keys. In an IIFE import.meta.url
 // cannot resolve a relative JPG after the paths have become data URIs.
 const photos=cars?Object.fromEntries(await Promise.all(carIds.map(async id=>[id,
   'data:image/jpeg;base64,'+await b64('studio/p2/'+id+'.jpg')]))):{}
 const modelIds=carIds.concat(series.map(c=>c.id))
 const thumbData=cars?Object.fromEntries(await Promise.all(modelIds.map(async id=>[id,
   'data:image/webp;base64,'+await b64('src/workshop-thumbs/'+id+'-0.webp')]))):{}
 const compiled=await build({root,configFile:false,logLevel:'error',plugins:[{name:'inline-particle',enforce:'pre',transform(code,id){
   // In the standalone IIFE there is no module URL. The voice bank is already a data URL.
   if(id.endsWith('/race-calls.js'))return code.replace("new URL('./race-announcer.mp3',import.meta.url)",()=>JSON.stringify(voiceBank))
   if(cars&&id.endsWith('/p2/viewer.js'))code=code.replace(
     "const factoryThumb=id=>new URL(`../../src/workshop-thumbs/${id}-0.webp`,import.meta.url).href",
     ()=> 'const factoryThumb=id=>('+JSON.stringify(thumbData)+')[id]')
     .replace(/^const photos=Object.fromEntries.*$/m,()=> 'const photos='+JSON.stringify(photos))
   // Optional offline entry point. The default game and P2 selection never change.
   const model=process.argv[4]
   if(cars&&model==='impactos'&&id.endsWith('/p2/viewer.js'))return code.replace('const launch=new URLSearchParams(location.search)',
     "const launch=new URLSearchParams(location.search||'?car=apex&panel=hit&estilo=anime')")
   if(series.some(c=>c.id===model)||model==='c7-sport'||model==='s15'||model==='c992'){
     if(cars&&id.endsWith('/p2/viewer.js'))return code.replace('const launch=new URLSearchParams(location.search)',
       "const launch=new URLSearchParams(location.search||'?car="+model+"&panel=skins&estilo=anime')")
     if(!cars&&id.endsWith('/atlas/run.js'))return code.replace('const params=new URLSearchParams(location.search)',
       "const params=new URLSearchParams(location.search||'?coche="+model+(model==='s15'?'&tipo=tokyo':model==='c992'?'&tipo=amalfi':'')+"&taller={}&regreso=coches&estilo=anime')")
   }
   if(cars&&id.endsWith('/p2/viewer.js'))return code
   if(cars&&id.endsWith('/flag-countries.js'))return code.replace("(import.meta.env?.BASE_URL??'/')+'assets/prl/countries/'+code+'.svg'",()=>JSON.stringify(flags)+'[code]')
   if(cars&&id.endsWith('/player-banner.js'))return code.replace("(import.meta.env?.BASE_URL??'/')+'assets/prl/ranks/'+rank.file",()=>JSON.stringify(ranks)+'[rank.file]')
   if(cars&&id.endsWith('/film-card.js'))return code
     .replace("new URL('../identity/PRL-Tinta.svg',import.meta.url).href",()=>JSON.stringify(ink))
     .replace("new URL('../identity/PRL-Nieve.svg',import.meta.url).href",()=>JSON.stringify(snow))
   if(cars&&id.endsWith('/film-outro.js'))return code
     .replace("new URL('../identity/PRL-Cierre.mp4',import.meta.url)",()=>JSON.stringify(closure))
     .replace("new URL('../identity/PRL-Cierre.m4a',import.meta.url)",()=>JSON.stringify(signature))
   if(cars&&id.endsWith('/impact-audio.js'))return code.replace("import.meta.env.BASE_URL+'audio/magnific-v2/accident-foley.wav'",()=>JSON.stringify(impacts))
   if(cars&&id.endsWith('/film-audio.js'))return code.replace('const samples=filmSamples()',()=> 'const samples='+JSON.stringify(samples)).replace('const url=import.meta.env.BASE_URL+theme.file.slice(2)',()=> 'const url='+JSON.stringify(track))
   if(id.endsWith('/drift-effects.js'))return code.replace(/\x60\$\{import.meta.env.BASE_URL\}sprites\/smoke\.png\x60/,JSON.stringify(smoke))
 }}],build:{target:'es2022',write:false,lib:{entry:resolve(root,input),name:'PRL',formats:['iife']}}})
 let code=(Array.isArray(compiled)?compiled:[compiled]).flatMap(b=>b.output).find(x=>x.type==='chunk').code
 let html=await fs.readFile(resolve(root,page),'utf8')
 if(!cars)for(const font of ['lectura','titular']){
   const path='tipos/'+font+'.woff2'
   html=html.replace('../identity/'+path,'data:font/woff2;base64,'+await b64('studio/identity/'+path))
 }
 if(cars){
   let css=await fs.readFile(resolve(root,'studio/p2/studio.css'),'utf8')
   css=css.replace("@import './cinema.css';",await fs.readFile(resolve(root,'studio/p2/cinema.css'),'utf8'))
   for(const hit of css.matchAll(/url\(['"]?(\.\.\/\.\.\/node_modules\/[^)'"]+\.woff2)['"]?\)/g)){
     css=css.replace(hit[1],'data:font/woff2;base64,'+await b64('studio/p2/'+hit[1]))
   }
   html=html.replace(/<link rel="stylesheet" href="\.\/studio.css">/,()=>'<style>'+css+'</style>')
   for(const id of carIds)html=html.replaceAll('./'+id+'.jpg',()=>photos[id])
 }
 html=html.replace(/<script type="module" src=".*?"><\/script>/,()=>'<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>')
 await fs.mkdir(resolve(root,dest,'..'),{recursive:true})
 await fs.writeFile(resolve(root,dest),html)
 console.log(dest,html.length,code.includes('sprites/smoke.png'))
}
if(process.argv[2]==='coches')await standalone('studio/p2/index.html','studio/p2/viewer.js',process.argv[3],true)
else await standalone('studio/atlas/conducir.html','studio/atlas/run.js',process.argv[3])
