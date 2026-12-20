// Run from the root of a local integration copy. Default mode is read-only.
import {readFile,mkdir,copyFile,constants,lstat} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve,dirname} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const args=process.argv.slice(2)
assert.ok(args.every(a=>['--aplicar','--comprobar','--con-contrato'].includes(a)),'Opción desconocida')
const apply=args.includes('--aplicar'),verify=args.includes('--comprobar'),mobile=args.includes('--con-contrato')
assert.ok(!(apply&&verify),'Elige una operación')
const home=fileURLToPath(new URL('./',import.meta.url))
const packageFile=f=>resolve(home,f)
const items=JSON.parse(await readFile(packageFile('manifest.json'),'utf8'))
  .filter(row=>mobile||row.grupo!=='contrato-movil')
const patches=['vehiculo',...(mobile?['contrato-movil']:[])].map(f=>packageFile(f+'.patch'))
const digest=async file=>createHash('sha256').update(await readFile(file)).digest('hex')
const additions=items.filter(row=>row.grupo==='nuevo')
const review=async installed=>{
  const mismatches=[]
  for(const {ruta,antes,despues} of items){
    assert.match(ruta,/^(src|tests|studio|scripts)\/[a-zA-Z0-9_.\/-]+$/)
    assert.ok(!ruta.includes('..'))
    const expected=installed?despues:antes
    let actual=null
    try{
      if(!(await lstat(ruta)).isFile())throw Error('Se esperaba un archivo en '+ruta)
      actual=await digest(ruta)
    }catch(e){if(e.code!=='ENOENT')throw e}
    if(actual!==expected)mismatches.push(ruta)
    if(!antes)assert.equal(await digest(packageFile('nuevos/'+ruta)),despues,ruta)
  }
  assert.equal(mismatches.length,0,'Versiones distintas en '+mismatches.join(', '))
  console.log(installed?'Integración verificada':'Base compatible',items.length,'rutas')
}
await review(verify)
if(!verify){
  const run=(...args)=>execFileSync('git',['apply',...args,...patches],{stdio:'inherit'})
  run('--check','--whitespace=error')
  if(apply){
    run('--whitespace=error')
    for(const {ruta} of additions){
      await mkdir(dirname(ruta),{recursive:true})
      await copyFile(packageFile('nuevos/'+ruta),ruta,constants.COPYFILE_EXCL)
    }
    await review(true)
  }
}
