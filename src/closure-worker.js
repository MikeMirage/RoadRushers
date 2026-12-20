import { closeTrackLayout } from './track-closure.js'
import { compileLayout } from './track-pieces.js'

self.onmessage=({data:{pieces,startHeight}})=>{
  try{
    const result=closeTrackLayout(pieces,startHeight)
    const layout=compileLayout(result,10,startHeight)
    if(!layout.closed||layout.errors.length)throw Error(layout.errors[0]||'No hay cierre seguro.')
    const extra=result.length-pieces.length
    const from=extra?layout.sections[pieces.length].from:0
    const elevated=extra>0&&layout.crossings.some(c=>Math.max(c.upperProgress,c.lowerProgress)*layout.length>=from)
    const changes=pieces.flatMap((p,i)=>JSON.stringify(p)===JSON.stringify(result[i])?[]:[i+1])
    self.postMessage({result,extra,changes,metres:Math.round(layout.length-from),elevated})
  }catch(error){self.postMessage({error:error.message})}
}
