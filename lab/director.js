import {race} from '../studio/arcade/race.js'
import {MotorVoice,engineSignature} from '../src/engine-voice.js'
export async function photos(index,id){
 const w=1152,h=720,fps=30,count=fps*10
 const div=document.createElement('div')
 document.body.append(div)
 div.style.cssText='position:fixed;width:1152px;height:720px;inset:0'
 const r=race(div),{world,car,session}=r
 r.paint(car.opt)
 const canvas=world.renderer.domElement
 const keys=[]
  const settings={codec:'avc1.420020',width:w,height:h,bitrate:5800000,framerate:fps,latencyMode:'realtime',avc:{format:'avc'}}
 if(!(await VideoEncoder.isConfigSupported(settings)).supported)throw Error("AVC no disponible")
 const chunks=[]
 let description,problem
 const b64=async blob=>new Promise((ok,fail)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=fail;r.readAsDataURL(blob)})
 const encoder=new VideoEncoder({
   output(chunk,metadata){
     const bytes=new Uint8Array(chunk.byteLength)
     chunk.copyTo(bytes)
     if(metadata?.decoderConfig?.description)description=new Uint8Array(metadata.decoderConfig.description)
     chunks.push({ts:chunk.timestamp,key:chunk.type==='key',bytes})
   },error(e){problem=e}
 })
 encoder.configure(settings)
 let time=0,angle=0,maxError=0
 const {sin,cos,PI}=Math
 const {camera}=world.rallyFilm
 world.rallyFilm.camera=(base,p,aspect)=>{
   const q=camera(base,p,aspect)
   if(time>=7.43)return q
   const launch=time<2.733,trailing=time<5.46&&!launch
   const ya=launch?.383+.256*time:trailing?2.273+.21*(time-2.733):-.826+.132*(time-5.46)
   const yaw=p.heading+ya
   const z=launch?6.44-.26*time:trailing?6.183+.31*(time-2.733):5.78
   const y=launch?1.86+.29*time:trailing?1.83+.28*(time-2.733):2.91-.72*(time-5.46)
   const pitch=p.pitch||0
   q.position.set(p.x+sin(yaw)*z,p.y+y+pitch*z*cos(ya),p.z+cos(yaw)*z)
   q.look.set(p.x,p.y+.834,p.z)
   q.fov=34.4
   return q
 }
 const wheel=car.wheels[1]
 for(let i=0;i<count;i++){
   time=i/fps
   const p=r.step(1/fps)
   const box=p.transmission
   keys.push({speed:p.speed,braking:p.braking,reversing:p.reversing,turn:p.steer,gear:box.gear,
     box:{rpm:box.rpm,limit:box.limit,load:box.load,clutch:box.clutch,up:box.up,shiftAge:box.shiftAge,shiftId:box.shiftId}})
   angle+=p.speed/fps/wheel.radius
   maxError=Math.max(maxError,Math.abs(angle-wheel.spin.rotation.x))
   const frame=new VideoFrame(canvas,{timestamp:Math.round(1e6*i/fps),duration:Math.round(1e6/fps)})
   encoder.encode(frame,{keyFrame:i%fps===0});frame.close()
   if(encoder.encodeQueueSize>3)await new Promise(done=>encoder.addEventListener('dequeue',done,{once:true}))
 }
 await encoder.flush();encoder.close()
 if(problem)throw problem
 const rate=48000,ctx=new OfflineAudioContext(1,rate*count/fps,rate)
 const comp=ctx.createDynamicsCompressor(),volume=ctx.createGain()
 comp.threshold.value=-12
 comp.ratio.value=3.5;comp.connect(ctx.destination)
 volume.gain.setValueAtTime(0,0);volume.gain.linearRampToValueAtTime(.86,.077)
 volume.gain.setValueAtTime(.86,count/fps-.355);volume.gain.linearRampToValueAtTime(0,count/fps-.014)
 volume.connect(comp)
 const voice=new MotorVoice(ctx,volume,engineSignature(session.vehicle.powertrain,{exhaust:1}))
 const actions=keys.map((k,i)=>ctx.suspend(i/fps).then(()=>{
   voice.update(k.box,k.braking,k.reversing)
   return ctx.resume()
 }))
 const finished=ctx.startRendering()
 await Promise.all(actions)
 const samples=(await finished).getChannelData(0)
 const audio=await b64(new Blob([samples.buffer]))
 return {w,h,fps,count,spin:1-maxError,keys,audio,config:Array.from(description),samples:chunks.map(({ts,key,bytes})=>({ts,key,size:bytes.length})),data:await b64(new Blob(chunks.map(c=>c.bytes)))}
}
