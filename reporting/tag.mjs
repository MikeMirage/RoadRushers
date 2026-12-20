import {execFileSync} from 'node:child_process'
const cmd=(bin,...args)=>execFileSync(bin,args,{encoding:'utf8'}).trim()
const git=(...args)=>cmd('git',...args)
git('fetch','origin','main','--tags')
const sha=git('rev-parse','origin/main')
const version=JSON.parse(git('show',sha+':package.json')).version
if(!/^\d+\.\d+\.\d+$/.test(version))throw Error('Revisar la versión base')
const prefix='v'+version+'-dev.'
const tags=git('tag','--list',prefix+'*').split('\n').filter(Boolean)
const current=tags.find(t=>git('rev-list','-1',t)===sha)
if(current){console.log('Ya etiquetado',current);process.exit()}
if(git('tag','--list','v'+version))throw Error('Versión estable ya cerrada')
const run=JSON.parse(cmd('gh','api','repos/MikeMirage/RoadRushers/actions/workflows/pages.yml/runs?event=push&branch=main&head_sha='+sha)).workflow_runs[0]
if(run?.head_sha!==sha || run.conclusion!=='success')throw Error('Pages pendiente o fallido')
const name=prefix+(1+Math.max(0,...tags.map(t=>Number(t.slice(prefix.length))).filter(Number.isSafeInteger)))
if(process.argv[2]==='--crear')git('tag','-a',name,sha,'-m','Desarrollo · '+git('show','-s','--format=%s',sha)+'\n\n'+run.html_url)
console.log(name,sha,run.html_url)
