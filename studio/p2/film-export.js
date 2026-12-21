import {composeFrame,filmCardFrame} from './film-card.js'
import {outroSeconds} from './film-outro.js'

// A clean stream from the WebGL beauty pass and the optional nameplate.
// No camera, microphone, page recording or remote service is used.
export function movieFormat(sound=false){
  if(typeof MediaRecorder==='undefined'||!globalThis.HTMLCanvasElement?.prototype.captureStream)return ''
  const types=sound?['video/mp4;codecs=avc1.42E028,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2',
    'video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/mp4','video/webm']
    :['video/mp4;codecs=avc1.42E028','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm']
  return types.find(type=>MediaRecorder.isTypeSupported(type))||''
}

export function exportSize(w,h,video){
  const scale=Math.min(1,(video?1920:4096)/Math.max(w,h),Math.sqrt((video?2073600:8388608)/(w*h)))
  return [w,h].map(n=>Math.max(2,2*Math.floor(n*scale/2)))
}

export function captureFilm({warmup=[],fade,canvas,card,video,audio,outro,signature,seconds,motion=true,complete,progress,error}){
  const ratio=canvas.width/canvas.height
  const out=document.createElement('canvas')
  ;[out.width,out.height]=exportSize(canvas.width,canvas.height,video)
  const duration=seconds+(video&&outro?outroSeconds:0)
  const parts=[]
  let recorder,stream,start,closed=false,finishing=false
  function dispose(){
    if(closed)return
    closed=true
    if(recorder&&recorder.state!=='inactive')recorder.stop()
    for(const track of stream?.getTracks()||[])track.stop()
    outro?.dispose()
    audio?.stop()
    out.width=out.height=1
    parts.length=0
  }
  function fail(message){
    if(closed)return
    dispose()
    error(message)
  }
  function finish(blob){
    if(closed)return
    if(!blob?.size)return fail('El navegador no pudo guardar la toma. Prueba con una foto.')
    dispose()
    complete(blob)
  }
  function begin(){
    const type=movieFormat(true)
    if(!type)throw Error('encoder')
    stream=out.captureStream(30)
    const track=audio?audio.play(0,true):outro.track
    if(!track||track.readyState!=='live')throw Error('audio')
    stream.addTrack(track)
    recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:9000000,audioBitsPerSecond:192000})
    recorder.ondataavailable=e=>{if(!closed&&e.data.size)parts.push(e.data)}
    recorder.onerror=()=>fail('No se ha podido codificar el vídeo. Puedes guardar una foto.')
    recorder.onstop=()=>{
      if(!closed&&finishing)finish(new Blob(parts,{type:type.split(';')[0]}))
      else if(!closed)fail('Se ha interrumpido la grabación.')
    }
    recorder.start()
    audio?.begin()
    start=performance.now()
    outro?.cue(audio,seconds)
  }
  // Tie cuts to the encoder clock even on phones rendering below 20 fps.
  const elapsed=()=>audio?audio.time():(performance.now()-start)/1000
  // Compile the different light rigs before the recorder clock runs.
  // The first recorded image always comes from the actual opening cut.
  let sample=0
  const time=()=>start==null?(warmup[sample]??0):Math.min(seconds-.0001,elapsed())
  function frame(){
    if(closed||finishing)return
    if(Math.abs(canvas.width/canvas.height-ratio)>.022)return fail('El encuadre ha cambiado. Vuelve a guardar la toma.')
    try{
      if(!video){
        composeFrame(out,canvas,card)
        finishing=true
        out.toBlob(finish,'image/jpeg',.96)
        return
      }
      if(sample<warmup.length){sample++;return}
      // Append the existing film to the same recording. Never composite the
      // driver's card over the credits or advance the camera into another lap.
      const t=start==null?0:elapsed()
      if(t<seconds){
        composeFrame(out,canvas,filmCardFrame(card,t,duration,motion),signature)
        const opacity=fade?.(t)
        if(opacity){
          const c=out.getContext('2d')
          c.fillStyle='rgba(0,0,0,'+opacity+')'
          c.fillRect(0,0,out.width,out.height)
        }
      }else outro?.paint(out,fail)
      if(start==null)begin()
      if((outro&&!outro.ready)||stream.getAudioTracks()[0]?.readyState!=='live'||
         (audio&&(!audio.ready||(performance.now()-start)/1000-t>1.5)))
        return fail('Se ha interrumpido la grabación. Vuelve a guardar la toma.')
      progress(Math.min(1,t/duration),!!outro&&t>=seconds)
      if(t>=duration){
        finishing=true
        recorder.stop()
      }
    }catch{fail(video?'El navegador no permite grabar aquí. Prueba con una foto.':'No se ha podido guardar la foto.')}
  }
  return {frame,time,dispose,video,get warming(){return sample<warmup.length}}
}

export function fileName(model,location,mime){
  const ext=mime==='video/mp4'?'mp4':mime==='video/webm'?'webm':'jpg'
  return 'PRL-'+model.name.replace(/\s+/g,'-')+'-'+location+'.'+ext
}
