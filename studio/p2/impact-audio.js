import {CrashPlayer} from '../../src/crash-audio.js'
import {studioPowertrains as powertrains} from '../../src/powertrain.js'
import {loadPreferences} from '../../src/preferences.js'

// Only explicit impact gestures arm the selected parts. Loading a damaged
// preset, dragging the sliders or opening a comparison must stay silent.
export class WorkshopCrash {
  generation=0
  reset(){
    this.generation++
    this.player?.reset()
  }
  hit(id,strength,pan,glass=false){
    let storage
    try{storage=window.localStorage}catch{}
    const prefs=loadPreferences(storage)
    const volume=prefs.masterVolume*prefs.effectsVolume
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio||!prefs.soundEnabled||!volume||document.hidden){this.reset();return}
    try{
      if(!this.ctx){
        const ctx=new Audio()
        this.bus=ctx.createGain()
        this.bus.connect(ctx.destination)
        this.player=new CrashPlayer(ctx,this.bus)
        this.ctx=ctx
      }
      const ctx=this.ctx
      this.bus.gain.value=volume
      const resume=ctx.state==='running'?null:ctx.resume()
      if(!this.bank){
        const url=import.meta.env.BASE_URL+'audio/magnific-v2/accident-foley.wav'
        this.bank=fetch(url).then(r=>{
          if(!r.ok)throw new Error('Impact audio unavailable')
          return r.arrayBuffer()
        }).then(data=>ctx.decodeAudioData(data)).catch(()=>{this.bank=null;return null})
      }
      const generation=this.generation,mass=powertrains[id]?.mass
      const ready=Promise.all([this.bank,resume]).then(([bank])=>bank,()=>null)
      const emit=event=>{
        if(generation!==this.generation)return
        const at=performance.now()
        ready.then(bank=>{
          if(bank&&generation===this.generation&&!document.hidden&&performance.now()-at<450)
            this.player.play(bank,event,mass)
        })
      }
      emit({kind:'car',strength,pan})
      if(glass)emit({kind:'detach',part:'lens',strength,pan})
      return emit
    }catch{this.reset()}
  }
}
