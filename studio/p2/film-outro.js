// Use the final shot of the approved film, including its stereo soundtrack.
// studio/identity/cierre.mjs cuts both tracks from the same 7.20 s edit point.
export const outroSeconds=2.4

export function outroBox(w,h){
  // Crop only empty white above and below the artwork in a landscape take.
  const width=Math.round(Math.min(w,h*1.4)),height=Math.round(width*16/9)
  return {width,height,x:Math.round((w-width)/2),y:Math.round((h-height)/2)}
}

export async function prepareOutro(sharedContext,signal){
  const ctx=sharedContext||new (window.AudioContext||window.webkitAudioContext)()
  const clip=document.createElement('video')
  clip.muted=true;clip.playsInline=true;clip.preload='auto'
  let source,sink,started=false,closed=false,timer,url
  function dispose(){
    if(closed)return
    closed=true
    clearTimeout(timer)
    signal.removeEventListener('abort',dispose)
    if(source){source.stop();source.disconnect()}
    clip.pause();clip.removeAttribute('src');clip.load()
    if(url)URL.revokeObjectURL(url)
    if(!sharedContext){
      for(const t of sink?.stream.getTracks()||[])t.stop()
      ctx.close().catch(()=>{})
    }
  }
  signal.addEventListener('abort',dispose,{once:true})
  try{
    // Unlock the garage audio before the first await, in the tap handler.
    // A separate AAC track avoids asking WebKit to decode a movie as sound.
    const read=async path=>{
      const r=await fetch(path,{signal})
      if(!r.ok)throw Error('outro asset')
      return r
    }
    const ready=async()=>{
      const r=await read(new URL('../identity/PRL-Cierre.mp4',import.meta.url))
      if(closed)throw Error('aborted')
      const file=await r.blob()
      if(closed)throw Error('aborted')
      clip.src=url=URL.createObjectURL(file)
      // Prime a real decoded frame before starting the 22.8 s take.
      await clip.play()
      clip.pause()
      await new Promise((ok,fail)=>{
        clip.onseeked=ok;clip.onerror=fail
        clip.currentTime=0
      })
      if(Math.abs(clip.duration-outroSeconds)>.03||!clip.videoWidth)throw Error('outro length')
    }
    const sound=async()=>{
      const r=await read(new URL('../identity/PRL-Cierre.m4a',import.meta.url))
      return ctx.decodeAudioData(await r.arrayBuffer())
    }
    const [,buffer]=await Promise.race([
      Promise.all([ctx.resume(),sound(),ready()]),
      new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(Error('outro timeout')),10000)
        signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true})
      })
    ])
    clearTimeout(timer)
    if(closed||ctx.state!=='running'||Math.abs(buffer.duration-outroSeconds)>.04)throw Error('outro audio')
    if(!sharedContext)sink=ctx.createMediaStreamDestination()
    return {
      track:sink?.stream.getAudioTracks()[0],
      get ready(){return !closed&&ctx.state==='running'&&!clip.error},
      cue(audio,seconds){
        source=ctx.createBufferSource()
        source.buffer=buffer
        source.connect(audio?.sink||sink)
        if(audio)source.connect(audio.level)
        source.start((audio?.start??ctx.currentTime)+seconds)
      },
      paint(out,fail){
        if(!started){
          started=true
          clip.play().catch(()=>{if(!closed)fail('No se pudo reproducir el cierre de PRL.')})
        }
        const {width:w,height:h}=out
        const {x,y,width,height}=outroBox(w,h)
        const c=out.getContext('2d',{alpha:false})
        c.fillStyle='#fff';c.fillRect(0,0,w,h)
        c.drawImage(clip,x,y,width,height)
      },
      dispose
    }
  }catch(e){dispose();throw e}
}
