import {composeFrame} from './film-card.js'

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

export function captureFilm({canvas,card,video,audio,seconds,complete,progress,error}){
  const ratio=canvas.width/canvas.height
  const out=document.createElement('canvas')
  ;[out.width,out.height]=exportSize(canvas.width,canvas.height,video)
  const parts=[]
  let recorder,stream,start,closed=false,finishing=false
  function dispose(){
    if(closed)return
    closed=true
    if(recorder&&recorder.state!=='inactive')recorder.stop()
    for(const track of stream?.getTracks()||[])track.stop()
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
    const type=movieFormat(!!audio)
    if(!type)throw Error('encoder')
    stream=out.captureStream(30)
    if(audio){
      const track=audio.play(0,true)
      if(!track||track.readyState!=='live')throw Error('audio')
      stream.addTrack(track)
    }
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
  }
  // Tie cuts to the encoder clock even on phones rendering below 20 fps.
  const elapsed=()=>audio?audio.time():(performance.now()-start)/1000
  const time=()=>start==null?0:Math.min(seconds-.0001,elapsed())
  function frame(){
    if(closed||finishing)return
    if(Math.abs(canvas.width/canvas.height-ratio)>.022)return fail('El encuadre ha cambiado. Vuelve a guardar la toma.')
    try{
      composeFrame(out,canvas,card)
      if(!video){
        finishing=true
        out.toBlob(finish,'image/jpeg',.96)
        return
      }
      if(start==null)begin()
      const t=elapsed()
      if(audio&&(!audio.ready||stream.getAudioTracks()[0]?.readyState!=='live'||(performance.now()-start)/1000-t>1.5))
        return fail('Se ha interrumpido el audio. Vuelve a grabar la vuelta.')
      progress(t/seconds)
      if(t>=seconds){
        finishing=true
        recorder.stop()
      }
    }catch{fail(video?'El navegador no permite grabar aquí. Prueba con una foto.':'No se ha podido guardar la foto.')}
  }
  return {frame,time,dispose,video}
}

export function fileName(model,location,mime){
  const ext=mime==='video/mp4'?'mp4':mime==='video/webm'?'webm':'jpg'
  return 'PRL-'+model.name.replace(/\s+/g,'-')+'-'+location+'.'+ext
}
