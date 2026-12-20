import {copyFile,mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
const local=new URL('./',import.meta.url)
const dir=new URL('../../artifacts/production-week/iteration-22-rally/identidad/',local)
await mkdir(dir,{recursive:true})
for(const name of await readdir(local)){
 if(name.startsWith('toma-'))continue
 if(['index.html','sprint_01.html','reveal_02.html','anteriores.html','trazadas.html'].includes(name)){
   const html=await readFile(new URL(name,local),'utf8')
   await writeFile(new URL(name,dir),html.replaceAll('url(tipos','url(../tipos'))
 }else if(['PRL-Sprint.zip','PRL-Intros_02.zip'].includes(name)||name!=='Referencia.png'&&/\.(?:wav|mp4|jpg|svg|png|txt)$/.test(name)){
   await copyFile(new URL(name,local),new URL(name,dir))
 }
}
