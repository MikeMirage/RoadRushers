import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {withWheelMotion} from '../p2/wheel-motion.js'
import {coatPane} from '../p2/optics.js'
import {fitPlate,mountPlate} from '../p2/plate.js'
import {fitLettering,mountLettering} from '../p2/sidewall.js'
import {buildCar,setStopPower} from '../p2/cars.js'
import {applyCarStyle} from '../p2/anime.js'

function makeRoutes(){
 // Control points in the orthogonal logo plane. Sample the two splines by
 // distance so adjacent points on the hairpins never produce speed jumps.
 const data=[
 [[-180,96],[474,96,594,96,565,258,394,258],[266,258,209,258,182,272,160,331],[126,422,58,604,423,616,493,429],[584,186,598,150,623,153,654,153],[773,153,856,153,853,225,765,254],[727,266,731,285,773,303],[816,322,815,351,871,351],[893,351,924,341,945,285],[1022,79,1071,-55,1190,-545,1490,-1540]],
 [[-180,153],[448,153,578,153,492,313,372,313],[251,313,217,313,213,326,201,358],[185,400,125,560,496,589,561,421],[641,208,668,136,647,96,742,96],[811,96,981,96,902,248,800,285],[746,305,829,407,858,407],[928,407,974,375,999,308],[1082,86,1136,-59,1390,-522,1610,-1450]]
 ]
 return data.map((segments,id)=>{
   const points=[segments[0]], stops=[]
   let s=0
   const add=(x,z)=>{const a=points.at(-1);s+=Math.hypot(x-a[0],z-a[1]);points.push([x,z,s])}
   points[0][2]=0
   for(const b of segments.slice(1)){
     if(b.length===8)add(...b.splice(0,2))
     const [x,z]=points.at(-1)
     for(let i=1;i<=160;i++){const u=i/160,v=1-u
       const p=(a,j)=>v*v*v*a+3*u*v*v*b[j]+3*u*u*v*b[j+2]+u*u*u*b[j+4]
       add(p(x,0),p(z,1))
     }
     stops.push(Math.round(s))
   }
   const at=s=>{
    let a=0,b=points.length-1
    while(a+1<b){const i=(a+b)>>1;if(points[i][2]<=s)a=i;else b=i}
    const [x,z,d]=points[a],[xx,zz,dd]=points[b]
    const u=(s-d)/(dd-d)
    return {x:x+(xx-x)*u,z:z+(zz-z)*u,h:Math.atan2(xx-x,zz-z)}
   }
   return {at,stops}
 })
}
export function createRace(){
 const paths=makeRoutes()
 // Same clock for the wheel rigs, the cameras, the voxel emitter and audio.
 const beats=[[0,465,365],[.45,701,545],[.97,957,737],[1.49,1240,1010],[1.97,1520,1376],[2.41,1816,1667],[2.87,2070,1954],[3.31,2330,2193],[3.8,2568,2346],[4.3,2810,2591],[4.75,3137,2924],[5.37,3920,3806],[6.4,5410,5294]]
 const distance=(t,n)=>{
  t=Math.min(6.4,t)
  const i=1+n
  const j=Math.max(1,beats.findIndex(b=>b[0]>=t))
  const l=beats[j-1],r=beats[j],p=beats[j-2]||l,q=beats[j+1]||r
  const h=r[0]-l[0],u=(t-l[0])/h,k=1-u
  return l[i]+(r[i]-l[i])*u*u*(3-2*u)+h*u*k*(k*(r[i]-p[i])/(r[0]-p[0])-u*(q[i]-l[i])/(q[0]-l[0]))
 }
 return (t,i)=>{const s=distance(t,i),p=paths[i].at(s)
  const before=paths[i].at(s-26),after=paths[i].at(s+26)
  const h=Math.atan2(after.x-before.x,after.z-before.z)
  return {...p,h,s,curve:Math.sin(after.h-before.h),speed:(distance(t+.001,i)-distance(t-.001,i))*500}
 }
}
const {sin,cos,min,max,abs,PI}=Math
const clamp=x=>min(1,max(0,x))
const mix=(a,b,x)=>a+(b-a)*x
const ease=t=>clamp(t)**2*(3-2*clamp(t))
const ramp=(t,a,b)=>ease((t-a)/(b-a))
const race=createRace()
const W=1350,H=638
const color=[0x008df0,0xf01832]
const V=(x,y,z)=>new T.Vector3(x,y,z)

// Film the same models just before they hit the first check on the logo.
function runIn(t,i){
 const u=3.2+t
 const gap=19-51*ramp(u,.24,1.48)+65*ramp(u,1.51,2.46)+67*ramp(u,2.46,3.2)
 const z=124.5+(i?1:-1)*(19.8+8.7*ramp(u,2.12,3.2))+(1-ramp(u,2,3))*5.4*sin(u*2.58)
 const x=235+463*t+(i?-1:1)*gap*.5
 return {x,z,h:Math.PI/2-.031*cos(u*2.58)*(1-ramp(u,2,3)),s:x+180,curve:.15*sin(4*u),speed:463}
}
function installLens(gl,width,height){
 const depth=new T.DepthTexture(width,height,T.UnsignedIntType)
 const target=new T.WebGLRenderTarget(width,height,{depthTexture:depth,samples:4})
 const quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const reel=new T.Scene()
 const uniforms={col:{value:target.texture},depth:{value:depth},lims:{value:new T.Vector2()},size:{value:new T.Vector2(width,height)},focus:{value:0},blur:{value:0}}
 const lens=new T.ShaderMaterial({uniforms,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 vUv;
    uniform sampler2D col,depth;
    uniform vec2 lims,size;
    uniform float focus,blur;
    float distanceAt(vec2 p){
      float sampleZ=texture2D(depth,p).x;
      return lims.x*lims.y/(lims.y-(lims.y-lims.x)*sampleZ);
    }
    void main(){
      float z=distanceAt(vUv);
      float radius=blur*min(1.,max(0.,abs(1.-focus/z)-.065)*1.65);
      vec3 sum=texture2D(col,vUv).rgb;
      float count=1.;
      if(radius>.15){
        vec2 q=vec2(.707,.707);
        for(int i=0;i<23;i++){
          q=mat2(-.73737,.67549,-.67549,-.73737)*q;
          vec2 p=vUv+q*radius/size*sqrt((float(i)+.5)/23.);
          float weight=smoothstep(.67,1.,distanceAt(p)/min(z,focus));
          sum+=weight*texture2D(col,p).rgb;count+=weight;
        }
      }
      vec3 c=sum/count;
      float edge=dot(vUv-.5,vUv-.5);
      c*=1.-min(1.,blur*.3)*edge*edge*.58;
      // An anamorphic flare only from the overbright projector cores.
      vec3 bloom=vec3(0.);
      for(int i=-7;i<=7;i++){
        vec3 sampleP=texture2D(col,vUv+vec2(float(i)*.007,0.)).rgb;
        float k=smoothstep(.965,1.,min(sampleP.g,sampleP.r))*(1.-smoothstep(.69,1.,sampleP.b));
        bloom+=k*sampleP*(1.-abs(float(i))*.13);
      }
      vec3 steel=vec3(.82,.92,1.);
      float sat = max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b);
      float nearEdge = smoothstep(.065,.52,edge);
      vec2 d = vec2(.0068, .00052)*nearEdge;
      c.r = mix(c.r,texture2D(col,vUv+d).r,.11*nearEdge);
      c.b = mix(c.b,texture2D(col,vUv-d).b,.11*nearEdge);
      c *= 1.-nearEdge*.29;
      c = mix(c, c*(.96+.07*smoothstep(.18,.65,c.g)),.3);
      gl_FragColor=vec4(c+.077*bloom*steel,1.);
      #include <colorspace_fragment>
    }`})
 reel.add(new T.Mesh(new T.PlaneGeometry(2,2),lens))
 return (scene,camera,focus,blur)=>{
   uniforms.lims.value.set(camera.near,camera.far)
   uniforms.focus.value=focus;uniforms.blur.value=blur*width/1080
   gl.setRenderTarget(target);gl.render(scene,camera)
   gl.setRenderTarget(null);gl.render(reel,quadCamera)
 }
}
function closeUp(cam,t,poses){
 const [b,r]=poses,u=t+3.2
 let aim,eye,w,roll,blur
 const f=(s,a,b)=>.4*clamp((s-a)/(b-a))+.6*ramp(s,a,b)
 if(u<.76){
   // Ride the red front wheel. The blue car is pulling up outside.
   const v=f(u,0,.76)
   aim=V(r.x+mix(21,12,v),mix(7.4,6.1,v),r.z+12.4)
   eye=aim.clone().add(V(mix(21,-14,v),mix(6.4,1.2,v),mix(24,35,v)))
   w=mix(14.5,24,v);roll=mix(-.122,.042,v);blur=10
 }else if(u<1.50){
   // Blue projector to red challenger, across the nose.
   const v=f(u,.76,1.50)
   aim=V(b.x+mix(25.8,20,v),mix(8,9.7,v),b.z+mix(8.5,13.8,v))
   eye=aim.clone().add(V(mix(32,86,v),mix(1.35,17,v),mix(8,-12,v)))
   w=mix(13.5,68,v);roll=-.078+.125*v;blur=8-4*v
 }else if(u<2.38){
   // Track behind the red quarter as blue wins the drag.
   const v=f(u,1.5,2.38)
   aim=V(r.x-mix(26,11,v),mix(9.6,11,v),r.z-mix(7,17,v))
   eye=aim.clone().add(V(-mix(37,91,v),mix(6,33,v),mix(-4,4,v)))
   w=mix(16,79,v);roll=.064-.176*v;blur=8-4*v
 }else{
   const v=f(u,2.38,3.2)
   const x=mix(b.x,r.x,.18+.49*v)
   aim=V(x,9-v,mix(b.z+6,124,v))
   eye=aim.clone().add(V(mix(97,229,v),mix(14,182,v),mix(31,326,v)))
   w=mix(70,225,v);roll=mix(.084,-.045,v);blur=4*(1-v)
 }
 cam.position.copy(eye);cam.up.set(0,1,0);cam.lookAt(aim)
 cam.rotateZ(roll)
 const focus=eye.distanceTo(aim)
 cam.near=2;cam.far=4100;cam.fov=360/PI*Math.atan(w/(2*focus*cam.aspect))
 cam.updateProjectionMatrix()
 return {aim,focus,blur}
}

const ART=new URL('./PRL-Azul.svg',import.meta.url).href
export async function prepare(width,height){
 let seed=761812
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(49,width/height,32,8100)
 const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 gl.setSize(width,height,false)
 gl.setClearColor(0xffffff)
 const canvas=gl.domElement
 gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap
 scene.add(new T.HemisphereLight('#fffbf7','#bdcbf6',1.56))
 const key=new T.DirectionalLight(0xfff9f0,2.19)
 scene.add(key,key.target)
 key.castShadow=true
 key.shadow.mapSize.set(2048,2048)
 Object.assign(key.shadow.camera,{near:40,far:3000,left:-535,right:535,top:535,bottom:-535})
 key.shadow.normalBias=.22;key.shadow.bias=-.00008;key.shadow.radius=2.6
 const fill=new T.DirectionalLight(0xb5daff,.91)
 fill.position.set(240,165,340)
 scene.add(fill)
 const ground=new T.Mesh(new T.PlaneGeometry(60000,60000),new T.MeshStandardMaterial({color:0xf9fbff,roughness:.81,emissive:0x2f3240}))
 // A white cyclorama, with a soft rolloff in the macro shots.
 const horizon={value:0}
 ground.onBeforeCompile=shader=>{
   shader.uniforms.whiteField=horizon
   shader.fragmentShader='uniform float whiteField;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     float fade=smoothstep(85.,540.,length(vViewPosition));
     outgoingLight=mix(outgoingLight,vec3(1.),max(fade,whiteField)*smoothstep(.55,.9,outgoingLight.b));
     #include <opaque_fragment>`)
 }
 ground.rotation.x=-PI/2;ground.receiveShadow=true;ground.position.y=-.55;scene.add(ground)
 // A soft, slightly asymmetric contact patch, in addition to the cast shadow.
 const shade=document.createElement('canvas');shade.width=128;shade.height=256
 const ctx=shade.getContext('2d')
 ctx.scale(1,2)
 const g=ctx.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#09172ed9');g.addColorStop(.60,'#0e163998');g.addColorStop(1,'#14274600')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 const contact=new T.CanvasTexture(shade);contact.colorSpace=T.SRGBColorSpace
 const cars=[0,1].map(i=>{
  const car=buildCar('apex',{prepare(c){
     c.kit={plate:i?'PRL002':'PRL001',plateStyle:0,rims:0,brakes:0,tires:0,lettering:1,label:'POCKET RL'}
     fitPlate(c);fitLettering(c);return []
   }})
   mountPlate(car,1);mountLettering(car,1)
  const {root,materials:m}=car
  m.Esmalte.color.setHex(i?0xf3101d:0x008be0)
  m.Franjas.color.setHex(0xffffff);m.Marfil.color.setHex(0xffffff)
  m.Contraste.color.setHex(i?0x8c102b:0x0b3479)
  m.Llantas.color.setHex(0xb7c6de)
  m.Bermellon.color.setHex(i?0xe52821:0x037ecb)
  m.Faros.emissive.setHex(0xfffbdb)
  coatPane(m.Cristal,car)
  applyCarStyle(car)
  car.spinFX=withWheelMotion(car)
  for(let j=0;j<6;j++)car.spinFX.update({dt:1/10,speed:13.8})
  root.scale.setScalar(13.15)
  const contactMat=new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false,opacity:.80})
  const patch=new T.Mesh(new T.PlaneGeometry(3.45,5.95),contactMat)
  patch.rotation.x=-PI/2;patch.position.y=.029;root.add(patch)
  scene.add(root)
  return car
 })
 const renderMacro=installLens(gl,width,height)
 const streaks=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,color:0xffffff,depthWrite:false}),300)
 const mark=new T.Object3D();mark.rotation.x=-PI/2
 for(let j=0;j<300;j++){
   mark.position.set(Math.floor(j/30)*240-960,-.18,((j%30)*71.352)%265)
   mark.scale.set(18+(j%7)*13,.19+(j%5)*.068,1)
   mark.updateMatrix();streaks.setMatrixAt(j,mark.matrix);streaks.setColorAt(j,new T.Color(j%5===1?0x48acfa:j%5===3?0xfa325b:0x86a4c7))
 }
 streaks.renderOrder=-4;scene.add(streaks)
 const picture=new Image()
 picture.src=ART;await picture.decode()
 const art=document.createElement('canvas');art.width=W*2;art.height=H*2
 const paint=art.getContext('2d',{willReadFrequently:true})
 paint.drawImage(picture,0,0,art.width,art.height)
 const pixels=paint.getImageData(0,0,art.width,art.height).data
 // Each matching colour cell is assigned a point on its own car's path.
 // All simulations are independent of preview and delivery frame rates.
 const step=12,cols=Math.ceil(W/step),rows=Math.ceil(H/step),cells=[]
 const dates=new Uint8Array(cols*rows*4).fill(234)
 const samples=cars.map((_,i)=>Array.from({length:687},(_,j)=>{let t=j/125-.56;return {...race(t,i),t}}))
 for(let iz=0;iz<rows;iz++)for(let ix=0;ix<cols;ix++){
  let x=ix*step+step/2,z=iz*step+step/2
  const index=4*(iz*cols+ix)
  if(z>=451)continue
  const counts=[0,0]
  for(let dx=-5;dx<=5;dx+=2)for(let dz=-5;dz<=5;dz+=2){
    const k=4*((z+dz)*2*W*2+(x+dx)*2)
    if(pixels[k+3]>96)counts[pixels[k]>pixels[k+2]?1:0]++
  }
  const i=+(counts[1]>counts[0])
  if(!counts[i])continue
  let best=1e8,hit
  for(const p of samples[i]){
    const d=(p.x-x)**2+(p.z-z)**2
    if(d<best){best=d;hit=p}
  }
  // Both chicane apexes throw the heel of the L out towards the finish.
  let wave=z>321&&x>964&&x>995-(z-322)*.48
  let t=wave?(4.14+i*.18+(x-943)*.00144):hit.t
  if(wave)hit={x:mix(938,x,.57),z:i?365:401,h:PI/2}
  const launch=t+.044+rand()*.027
  dates[index]=Math.round(255*(launch+.168+rand()*.04+1)/7);dates[index+3]=255
  if(counts[i]<11)continue
  const side=(rand()-.5)*23
  const sx=hit.x-24*sin(hit.h)+side*cos(hit.h),sz=hit.z-24*cos(hit.h)-side*sin(hit.h)
  cells.push({x,z,sx,sz,i,launch,jump:10+rand()**2*30,dur:.176+rand()*.068,turn:(rand()-.5)*5.3,tint:.86+rand()*.25})
 }
 // Keep tiny antialiasing slivers with the nearest cell, not at t = 0.
 for(let iz=1;iz<37;iz++)for(let ix=1;ix<cols-1;ix++){
   const k=4*(iz*cols+ix)
   if(dates[k+3]===234){
     const live=[k-4,k+4,k-4*cols,k+4*cols].filter(j=>dates[j+3]===255)
     dates[k]=live.length?Math.max(...live.map(j=>dates[j])):234
   }
 }
 const datesTex=new T.DataTexture(dates,cols,rows)
 datesTex.needsUpdate=true
 const tex=new T.CanvasTexture(art);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex})
 const clock={value:0}
 mat.onBeforeCompile=s=>{
   s.uniforms.uClock=clock;s.uniforms.uDates={value:datesTex}
   s.fragmentShader='uniform sampler2D uDates;uniform float uClock;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 p=vec2(vMapUv.x,1.-vMapUv.y)*vec2(1350.,638.);
    float ready=texture2D(uDates,(floor(p/12.)+.5)/vec2(113.,54.)).r*7.-1.;
    float label=smoothstep(5.00,5.18,uClock-.00016*(p.x-87.));
    diffuseColor.a*=p.y>450.?label:smoothstep(ready-.023,ready+.072,uClock);
   `)
 }
 const plate=new T.Mesh(new T.PlaneGeometry(W,H),mat)
 plate.rotation.x=-PI/2;plate.position.set(W/2,.01,H/2);plate.renderOrder=-3;scene.add(plate)
 const material=new T.MeshStandardMaterial({roughness:.35,metalness:.15})
 const tiles=new T.InstancedMesh(new RoundedBoxGeometry(1,1,1,1,.061),material,cells.length)
 tiles.frustumCulled=false;tiles.castShadow=true;tiles.receiveShadow=true;scene.add(tiles)
 const hues=color.map(n=>new T.Color(n))
 const scratch=new T.Object3D(),tint=new T.Color()
 // Small transient particles accompany the drift in the gaps between letters.
 const sparks=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material,320)
 sparks.frustumCulled=false;sparks.castShadow=true;scene.add(sparks)
 const dust=[]
 for(let j=0;j<1330;j++){
   const t=-.25+j*.00382,i=j%2,p=race(t,i),s=rand()>.5?10:-10
   dust.push({t,i,x:p.x-25*sin(p.h)+s*cos(p.h),z:p.z-25*cos(p.h)-s*sin(p.h),
    vx:65*sin(p.h)+(rand()-.5)*133,vz:65*cos(p.h)+(rand()-.5)*133,
    life:.146+rand()*.2,size:1.8+rand()*4.8,height:4+rand()**2*30,spin:rand()*8-4})
 }
 // Thin twin lines sit beneath the tumbling tiles, following the two rear tyres.
 const strips=cars.flatMap((car,i)=>[-1,1].map(sign=>{
   const shape=new T.PlaneGeometry(1,1,1,27)
   const pos=shape.attributes.position
   const ink=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexColors:true})
   const rgba=new T.BufferAttribute(new Float32Array(4*pos.count),4);shape.setAttribute('color',rgba)
   const ribbon=new T.Mesh(shape,ink)
   ribbon.frustumCulled=false
   scene.add(ribbon)
   return t=>{
    const life=1-ramp(t,3.86,4.28)
    ribbon.visible=t>-.73&&life>0
    if(!ribbon.visible)return
    const alpha=.74*ramp(t,-.73,-.29)*life
    for(let j=0;j<=27;j++){
      const u=j/27,then=t-u*.184,p=then>=0?race(then,i):runIn(then,i)
      const h=p.h+.17*p.curve
      const cx=p.x-23*sin(h),cz=p.z-23*cos(h)
      const c=hues[i]
      for(let l=0;l<=1;l++){
        const k=j*2+l
        const d=sign*10.8+(l-.5)*(1-u)*3
        pos.setXYZ(k,cx+cos(h)*d,.38+.33*(1-u),cz-sin(h)*d)
        rgba.setXYZW(k,c.r,c.g,c.b,alpha*(1-u)**2)
      }
    }
    pos.needsUpdate=rgba.needsUpdate=true
   }
 }))
 function draw(t){
   const close=t<0
   clock.value=t
   horizon.value=ramp(t,3.9,5.1)
   strips.forEach(paint=>paint(t))
   const apexes=[]
   for(const [i,car] of cars.entries()){
     const p=close?runIn(t,i):race(t,i),{root,wheels,body,materials:m,reflection}=car
     apexes.push(p)
     root.position.set(p.x,.05,p.z)
     root.rotation.y=p.h+.17*p.curve
     body.rotation.z=+.044*p.curve
     body.rotation.x=.008*Math.sin(t*35)+.019*abs(p.curve)
     setStopPower(m.Pilotos,.20+.8*abs(p.curve)+.7*ramp(t,-1.76,-1.70)*(1-ramp(t,-1.61,-1.48)))
     reflection.value.set(sin(p.h+t*2)*.49,cos(p.h+t*2)*.44,.03,1)
     for(const w of wheels){w.spin.rotation.x=p.s/(13.15*car.opt.radius);w.pivot.rotation.y=w.front?p.curve*.24:0}
     root.visible=t<5.85
   }
   let n=0
   streaks.visible=close
   if(close){streaks.position.x=240*Math.floor(apexes[0].x/240);streaks.material.opacity=.36*(1-ramp(t,-.79,-.18))}
   for(const v of cells){
     let age=t-v.launch
     if(age<0||age>.99)continue
     let u=clamp(age/v.dur),e=1-(1-u)**2
     let join=ramp(age,.28,.85),size=mix(4,11.45,e)*(1-.16*join)
     let lift=4*v.jump*u*(1-u)+Math.max(0,3*Math.sin(44*(age-v.dur)))*(age>v.dur&&age<v.dur+.072?1:0)
     let dy=(1-ramp(age,.26,.91))*size
     if(dy<.07)continue
     scratch.position.set(mix(v.sx,v.x,e),lift+dy*.5+.02,mix(v.sz,v.z,e))
     scratch.scale.set(size,dy,size)
     scratch.rotation.set((1-e)*v.turn,(1-e)*v.turn*.28,(1-u)*v.turn)
     scratch.updateMatrix();tiles.setMatrixAt(n,scratch.matrix)
     tiles.setColorAt(n++,tint.copy(hues[v.i]).multiplyScalar(v.tint))
   }
   tiles.count=n;tiles.instanceMatrix.needsUpdate=true
   if(tiles.instanceColor)tiles.instanceColor.needsUpdate=true
   n=0
   for(const v of dust){
    const age=t-v.t
    if(age<0||age>=v.life)continue
    const u=age/v.life
    scratch.position.set(v.x+v.vx*age,2.2+4*v.height*u*(1-u),v.z+v.vz*age)
    scratch.scale.setScalar(v.size*(1-u**2))
    scratch.rotation.set(u*4,v.spin*u,v.spin*1.57*u)
    scratch.updateMatrix();sparks.setMatrixAt(n,scratch.matrix);sparks.setColorAt(n++,hues[v.i])
   }
   sparks.count=n;sparks.instanceMatrix.needsUpdate=true
   if(sparks.instanceColor)sparks.instanceColor.needsUpdate=true
   // Crane path follows both axles through the switchback, then levels off.
   let x=0,z=0
   for(let j=-6;j<=6;j++)for(let i=0;i<2;i++){
     const p=race(Math.min(t,4.13)+j*.023-.036,i)
     x+=p.x/26;z+=p.z/26
   }
   const reveal=ramp(t,3.48,5.11)
   const center=V(mix(x,675,reveal),8*(1-reveal),mix(z,319,reveal))
   const az=(.62-1.04*ramp(t,.02,1.6)+.82*ramp(t,1.6,3.78))*(1-reveal)
   const pitch=(.43+.63*ramp(t,.09,1.22)-.48*ramp(t,1.38,2.16)+.41*ramp(t,2.11,3.49))
   const el=mix(pitch,PI*.5,reveal)
   const cw=226+90*ramp(t,.09,.88)-86*ramp(t,1.16,1.93)+99*ramp(t,2.05,3.14)
   const span=mix(cw,1350,reveal),radius=span/(2*cam.aspect*Math.tan(cam.fov*PI/360))
   cam.position.set(center.x+radius*cos(el)*sin(az),center.y+radius*sin(el),center.z+radius*cos(el)*cos(az))
   cam.up.set(-sin(az)*sin(el),cos(el),-cos(az)*sin(el))
   cam.lookAt(center)
   cam.rotateZ((.109*cos(3.2*t)-.022)*(1-reveal))
   const macro=close?closeUp(cam,t,apexes):null
   if(!close){cam.near=32;cam.far=8100;cam.fov=49;cam.updateProjectionMatrix()}
   const nx=Math.round((macro?.aim??center).x),nz=Math.round((macro?.aim??center).z)
   key.target.position.set(nx,0,nz);key.position.set(nx+509,980,nz-613)
   if(close)renderMacro(scene,cam,macro.focus,macro.blur);else gl.render(scene,cam)
   return apexes.map(a=>{const v=V(a.x,9,a.z).project(cam);return [v.x,v.y]})
 }
 return {draw,canvas,voxelCount:cells.length,dispose:()=>gl.dispose()}
}
