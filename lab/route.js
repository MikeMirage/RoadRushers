import {race} from '../studio/arcade/race.js'
export function test(id){
  const div=document.createElement('div')
  document.body.style.margin='0';document.body.append(div)
  div.style.cssText='width:100vw;height:100vh'
  const r=race(div,id)
  for(let i=0;i<64;i++)r.session.advance(.05)
  const p=r.step(.016)
  console.log('GO',p.speed,p.progress,p.steer,r.world.renderer.info.render.calls)
  window.R=r
}
