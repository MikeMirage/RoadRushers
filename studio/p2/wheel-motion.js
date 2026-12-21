import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const TAU=Math.PI*2
const saturate=n=>Math.max(0,Math.min(n,1))
const finite=x=>Number.isFinite(x)?x:0

// Speed arrives in km/h in both the driving bench and the live race.
// Model a 1/40 s shutter, brake work and the finite time it takes the
// rubbing surface to heat up and shed energy into the surrounding air.
export function wheelDynamics(radius){
  let previous=0,energy=0,spin=0
  const state={exposure:0,front:0,rear:0}
  return {
    state,
    step(input){
      const dt=Math.min(.12,Math.max(0,finite(input.dt)))
      const speed=Math.abs(finite(input.speed))/3.6
      const brake=input.brake===true?1:saturate(finite(input.brake))
      // The stationary P2 rig stops its wheels when the brake is held,
      // while its speed slider retains the value to resume afterwards.
      const rolling=input.benchStop?0:speed
      spin+=(rolling/radius-spin)*(1-Math.exp(-dt*(input.benchStop?11:18)))
      state.exposure=Math.min(2.58,spin/40)
      if(state.exposure<.006)state.exposure=0
      if(!dt)return state
      const drop=Math.max(0,previous*previous-rolling*rolling)
      const work=brake*(rolling*dt/24+Math.min(1.15,drop/1120))
      previous=rolling
      const cooling=.47+rolling*.007
      energy=saturate(energy*Math.exp(-cooling*dt)+work)
      const response=1-Math.exp(-dt*9)
      state.front+=(energy-state.front)*response
      state.rear+=(energy*.66-state.rear)*response
      if(state.front<.002&&energy<.002)state.front=state.rear=energy=0
      return state
    }
  }
}

// Integrate the linear light of each strip once, then evaluate any angular
// exposure with two endpoints and a seam correction. This avoids ghost
// copies of individual letters at speed and preserves the width of bands.
// A single 513 × 32 RGBA16F atlas is shared by the four printed wheels.
function integratedStrip(image){
  const w=512,h=32
  const strip=document.createElement('canvas')
  strip.width=w;strip.height=h
  const ctx=strip.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(image,0,0,w,h)
  const pixels=ctx.getImageData(0,0,w,h).data
  const linear=Float32Array.from({length:256},(_,i)=>{
    const s=i/255
    return (s<=.04045?s/12.92:Math.pow((s+.055)/1.055,2.4))/w
  })
  const area=new Uint16Array((w+1)*h*4)
  const half=T.DataUtils.toHalfFloat
  for(let y=0;y<h;y++){
    let r=0,g=0,b=0
    for(let x=0;x<w;x++){
      const p=(y*w+x)*4,i=p+4*(y+1)
      r+=linear[pixels[p]]
      g+=linear[pixels[p+1]]
      b+=linear[pixels[p+2]]
      area[i]=half(r);area[i+1]=half(g);area[i+2]=half(b)
    }
  }
  const texture=new T.DataTexture(area,w+1,h,T.RGBAFormat,T.HalfFloatType)
  texture.name='Integral de rotulación'
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

function movingInk(source,shutter){
  const mat=source.clone()
  const area=integratedStrip(source.map.image)
  mat.addEventListener('dispose',()=>area.dispose())
  mat.name='Flanco en movimiento'
  mat.customProgramCacheKey=()=>source.customProgramCacheKey()+'-wheel-exposure'
  mat.onBeforeCompile=(shader,renderer)=>{
    source.onBeforeCompile.call(source,shader,renderer)
    shader.uniforms.uTurns=shutter
    shader.uniforms.uArea={value:area}
    shader.fragmentShader=`
      uniform float uTurns;
      uniform sampler2D uArea;
      vec3 areaAt(float x,float y){
        return texture2D(uArea,vec2((x*512.+.5)/513.,y)).rgb;
      }
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      #ifdef USE_MAP
        vec4 ink=texture2D(map,vMapUv);
        if(uTurns>.002){
          float a=fract(vMapUv.x-uTurns*.5);
          float b=a+uTurns;
          vec3 total=areaAt(fract(b),vMapUv.y)-areaAt(a,vMapUv.y)+floor(b)*areaAt(1.,vMapUv.y);
          ink.rgb=mix(ink.rgb,clamp(total/uTurns,0.,1.),smoothstep(.002,.022,uTurns));
        }
        diffuseColor*=ink;
      #endif`)
  }
  return mat
}

// The brake track and the camera exposure share a single draw per wheel.
// The hot ring sits behind the spokes and in front of the existing rotor.
// A stock raid wheel has pressed steel with six recessed ventilation holes.
function wheelSurface(opt,kit,disc,pressed){
  const r=opt.radius,f=opt.width*.5,alloy=r*((opt.raid||opt.id === 'raptor')?.546:opt.id==='velo'?.654:.692)
  const layers=[]
  function band(g,index){
    const uv=g.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setY(i,index)
    layers.push(g)
  }
  function ring(a,b,x,index){
    band(new T.RingGeometry(alloy*a,alloy*b,40,1).rotateY(Math.PI/2).translate(f*x,0,0),index)
  }
  ring(.36,disc+.016,pressed?.841:kit.brakes?.4575:.449,0)
  ring(.18,.938,1.075,1)
  if(kit.tires===3||!kit.tires&&(opt.raid||opt.id === 'raptor')){
    band(new T.CylinderGeometry(r,r,opt.width*.99,32,1,true).rotateZ(Math.PI/2),2)
  }
  const geometry=mergeGeometries(layers)
  layers.forEach(g=>g.dispose())
  return geometry
}

function wheelFilm(opt,kit,m,axle,shutter,disc,pressed,powder){
  const stock={apex:10,velo:8,stratos:5,raptor:6,'c7-sport':8,s15:6,c992:10}[opt.id]??opt.spokes
  const spokes=[stock,6,7,9][kit.rims]
  const width=[(opt.raid||opt.id === 'raptor')?.77:opt.id==='stratos'?.48:.5,.5,.38,.59][kit.rims]
  const wheel=new T.ShaderMaterial({
    name:'Rodadura · '+(axle?'delantera':'trasera'),
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{
      uTurns:shutter,uHeat:{value:0},uSnow:powder??{value:0},uRim:{value:!kit.rims&&opt.id==='velo'?m.Grafito.color:m.Llantas.color},
      uSpecs:{value:new T.Vector4(opt.radius*((opt.raid||opt.id === 'raptor')?.546:opt.id==='velo'?.654:.692),disc,spokes,width)},
      uStyle:{value:new T.Vector3(pressed?1:0,kit.rims===3?.51:kit.rims===1?.09:0,kit.brakes)}
    },
    vertexShader:`
      varying vec2 plane;
      varying float layer;
      varying float shine;
      void main(){
        layer=uv.y;
        plane=position.yz;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        vec3 eye=normalize(-mv.xyz);
        shine=abs(dot(normalize(normalMatrix*normal),eye));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec2 plane;
      varying float layer;
      varying float shine;
      uniform float uTurns,uHeat,uSnow;
      uniform vec3 uRim,uStyle;
      uniform vec4 uSpecs;
      const float tau=6.2831853;
      void main(){
        vec2 q=plane/uSpecs.x;
        float r=length(q),a=atan(q.y,q.x);
        float travel=uTurns*uSpecs.z;
        float blur=smoothstep(.045,1.08,travel);
        float warm=smoothstep(.035,.96,uHeat);
        float track=smoothstep(.375,.47,r)*(1.-smoothstep(uSpecs.y-.043,uSpecs.y+.012,r));
        float hot=clamp(uHeat*1.25+(.12*sin(r*49.)+.08*sin(r*102.))*warm,0.,1.);
        vec3 glow=vec3(2.12*hot,.009*hot+.16*pow(hot,5.),.007*pow(hot,8.));
        vec4 paint;
        if(layer<.5){
          // Cold steel disappears completely. The underlying drilled or
          // slotted rotor and the stationary caliper remain real geometry.
          float vents=1.;
          if(uStyle.x>.5){
            float p=fract(a*6./tau+.5)-.5;
            vents=1.-smoothstep(.096,.117,length(vec2(p*.69,r-.656)));
          }
          float grooves=.9+.075*sin(r*128.)+.025*cos(r*212.);
          paint=vec4(glow*grooves,track*vents*smoothstep(.01,.42,uHeat));
        }else if(layer<1.5){
          // Integrate the blade pattern over one exposure. The last trace
          // of each spoke disappears after one full spoke interval.
          float phase=(a-r*uStyle.y)*uSpecs.z;
          float trail=(.5+.5*cos(phase))*(1.-smoothstep(.15,1.18,travel));
          float polished=.034+.043*(1.-shine)+.01*sin(105.*r);
          float density=clamp(uSpecs.w+trail*.23+.11*(1.-r),.16,.92);
          vec3 metal=uRim*(1.23-.46*r)+vec3(polished);
          vec3 rotor=vec3(.027,.025,.034)+glow*track*warm;
          vec3 mixColor=mix(rotor,metal,density)+.12*warm*glow*track;
          float rim=smoothstep(.23,.38,r)*(1.-smoothstep(.83,.935,r));
          paint=vec4(mixColor,rim*.96*blur*smoothstep(.08,.39,shine));
        }else{
          // Integrate tread blocks only on knobbly casings.
          float tread=smoothstep(.016,.085,uTurns);
          float groove=.65+.35*(.5+.5*cos(a*20.))*(1.-tread);
          // Keep the underlying compacted snow visible through the motion film.
          paint=vec4(vec3(.022,.021,.037)*groove,.89*tread*exp(-12.*uSnow));
        }
        if(paint.a<.002)discard;
        gl_FragColor=paint;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  wheel.forceSinglePass=true
  return wheel
}

export function withWheelMotion(car,power,scale=1){
  const {opt,materials,wheels}=car
  let inertia=0
  const spinners=wheels.filter(w=>w.spinner)
  const dynamics=wheelDynamics(opt.radius*scale)
  const shutter={value:0}
  let graphics=null,disposed=false
  function mount(){
    const kit=car.kit||{rims:0,tires:0,brakes:0}
    const disc=[.762,.727,.784,.823][kit.brakes]
    const pressed=(opt.raid||opt.id === 'raptor')&&!kit.rims&&!kit.brakes
    const geometry=wheelSurface(opt,kit,disc,pressed)
    const front=wheelFilm(opt,kit,materials,true,shutter,disc,pressed,car.powder)
    const rear=wheelFilm(opt,kit,materials,false,shutter,disc,pressed,car.powder)
    const ink=materials.Rotulo?.map?movingInk(materials.Rotulo,shutter):null
    const films=[],lettered=[]
    for(const wheel of wheels){
      const {spin,s}=wheel
      if(ink)spin.traverse(o=>{
        if(o.material===materials.Rotulo){o.material=ink;lettered.push(o)}
      })
      const layer=new T.Mesh(geometry,wheel.front?front:rear)
      if(opt.rearRadius&&!wheel.front){
        const k=wheel.radius/opt.radius
        layer.scale.set(wheel.width/opt.width,k,k)
      }
      layer.name='Exposición de rueda'
      layer.rotation.y=s<0?Math.PI:0
      layer.renderOrder=1
      layer.raycast=()=>{}
      spin.add(layer)
      films.push(layer)
    }
    return {front,rear,films,dispose(){
      for(const item of lettered)item.material=materials.Rotulo
      for(const item of films)item.removeFromParent()
      geometry.dispose();front.dispose();rear.dispose();ink?.dispose()
    }}
  }
  function reset(){
    graphics?.dispose()
    graphics=null
  }
  return {
    state:dynamics.state,
    resetWheels:reset,
    update(input={}){
      if(disposed)return false
      const engine=power?.update(input)
      if(spinners.length){
        const dt=Math.min(.12,Math.max(0,finite(input.dt)))
        inertia+=((input.benchStop?0:finite(input.speed)/3.6)-inertia)*(1-Math.exp(-dt*1.7))
        for(const w of spinners)w.spinner.rotation.x=(w.spinner.rotation.x+dt*inertia*.42/(w.radius*scale))%TAU
      }
      const {front,rear,exposure}=dynamics.step(input)
      const active=front>.01||exposure>.006
      if(active&&!graphics)graphics=mount()
      if(graphics){
        shutter.value=exposure/TAU
        graphics.front.uniforms.uHeat.value=front
        graphics.rear.uniforms.uHeat.value=rear
        for(const layer of graphics.films)layer.visible=active
      }
      return !!engine||active
    },
    dispose(){
      if(disposed)return
      disposed=true
      reset()
      power?.dispose()
    }
  }
}

