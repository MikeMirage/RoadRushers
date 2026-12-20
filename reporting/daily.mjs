import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,existsSync,renameSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {record} from './record.mjs'

const cmd=(bin,...args)=>execFileSync(bin,args,{encoding:'utf8'}).trim()
const git=(...args)=>cmd('git',...args)
const read=file=>JSON.parse(readFileSync(file,'utf8'))
const dir=resolve('artifacts/diario')
mkdirSync(dir,{recursive:true})
const date=new Date().toLocaleDateString('sv-SE')
const reports=()=>readdirSync(dir).filter(f=>/^\d{4}-\d\d-\d\d.*\.json$/.test(f)).map(f=>read(dir+'/'+f)).sort((a,b)=>b.time.localeCompare(a.time))
function dashboard(){
  const data=JSON.stringify(reports()).replaceAll('<','\\u003c')
  const html=readFileSync('reporting/dashboard.html','utf8').replace('/*DATA*/',()=>data)
  writeFileSync(dir+'/index.html',html)
}
if(process.argv[2]==='--panel'){dashboard();process.exit()}
git('fetch','origin','main','--tags')
const sha=git('rev-parse','origin/main')
const previous=reports()[0]
const id=date+'-'+sha.slice(0,8)
const file=dir+'/'+id
if(existsSync(file+'.json')){dashboard();console.log('Ya registrado',id);process.exit()}
const api='repos/MikeMirage/RoadRushers/actions/workflows/pages.yml/runs?branch=main&event=push&per_page=50'
function deployed(){
  const runs=JSON.parse(cmd('gh','api',api)).workflow_runs
  const live=runs.find(r=>r.conclusion==='success')
  if(live?.head_sha!==sha)throw Error('Pages no coincide con main. Reintentar tras el despliegue.')
  return live.html_url
}
const checks=deployed()
const range=previous ? [previous.sha+'..'+sha] : ['--since='+date+'T00:00:00',sha]
if(previous)git('merge-base','--is-ancestor',previous.sha,sha)
const log=git('log','--format=%H%x1f%an%x1f%s',...range)
const commits=log?log.split('\n').map(row=>row.split('\x1f')):[]
const script=process.argv[2]?read(process.argv[2]):null
if(script && (!/^[a-f0-9]{7,40}$/.test(script.revision)||!sha.startsWith(script.revision)))throw Error('Guion de otra revisión')
const title=script?.title || (commits.length?'Actividad en main':'Sin cambios en main')
const scenes=script?.scenes || [['Garaje',commits.length?
  'Hoy registramos '+commits.length+' cambios en la rama principal. Las pruebas y la compilación de la web han pasado. El panel incluye el detalle de cada cambio.':
  'Desde el último informe no hay cambios en la rama principal. Esta grabación muestra el garaje de la misma versión publicada.',[[2,96,293]],'Velocidad']]
const tags=git('tag','--merged',sha,'--sort=-creatordate','--format=%(refname:short) %(objectname:short) %(*objectname:short)').split('\n').filter(Boolean).map(line=>{const [name,obj,commit]=line.split(' ');return [name,commit||obj]})
const report={date,id,sha,checks,title,commits,tags,previous:previous?.sha,scenes,next:script?.next||'Revisar la experiencia en dispositivo físico.',time:new Date().toISOString()}
await record(scenes,file+'.tmp.mp4')
if(deployed()!==checks)throw Error('Despliegue cambiado durante la grabación')
renameSync(file+'.tmp.mp4',file+'.mp4')
writeFileSync(file+'.json',JSON.stringify(report,null,2))
dashboard()
console.log(file+'.mp4')
