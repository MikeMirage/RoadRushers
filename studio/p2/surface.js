import {celLayer,dustLayer} from './anime.js'
import {setStopPower} from './cars.js'
import {garageLighting} from './hangar.js'
import {prepareWorkshopShine} from '../../src/workshop-shine.js'
import * as T from 'three'
import {coatPane,lightsRoad} from './optics.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const clamp=T.MathUtils.clamp
const rad=T.MathUtils.degToRad
const vector=new T.Vector3()
export const schemes={
  photo:{label:'Referencia',floor:'#7b606f',key:'#ffe1c2',sun:245,power:83,sky:45,rim:34,edge:'#ffe1d5',reflections:14},
  white:{label:'Estudio',floor:'#c6c6c4',key:'#fff7ee',sun:153,power:92,sky:89,rim:58,edge:'#ecf4ff',reflections:50},
  dusk:{label:'Ocaso',floor:'#765356',key:'#ffb478',sun:222,power:126,sky:38,rim:82,edge:'#ff8f59',reflections:32},
  dark:{label:'Noche',floor:'#161e33',key:'#8db7ff',sun:265,power:33,sky:12,rim:96,edge:'#57caff',reflections:6}
}

function canvasMap(width,height,draw){
  const c=document.createElement('canvas');c.width=width;c.height=height
  draw(c.getContext('2d'),width,height)
  return new T.CanvasTexture(c)
}

function haloMap(){
  return canvasMap(128,128,ctx=>{
    const g=ctx.createRadialGradient(64,64,0,64,64,64)
    for(const [offset,alpha] of [[0,.92],[.16,.58],[.33,.23],[.6,.067],[.85,.011],[1,0]])
      g.addColorStop(offset,'rgba(255,255,255,'+alpha+')')
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  })
}

// A unique network for each pane. Branches and concentric stress fractures
// appear progressively by distance from the impact, in the pane's own UVs.
function brokenPane(seed){
  const origin=new T.Vector2()
  const map=canvasMap(1024,768,(ctx,w,h)=>{
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    ctx.lineCap='round';ctx.lineJoin='round'
    const offsets=Array.from({length:19},(_,i)=>i*(Math.PI*2/19)+random()*.27)
    function point(x,y,a,d){return [x+Math.cos(a)*d,y+Math.sin(a)*d]}
    const x=(.32+random()*.36)*w,y=(.3+random()*.33)*h
    origin.set(x/w,1-y/h)
    function stroke(start,end,size,alpha){
      const dx=end[0]-start[0],dy=end[1]-start[1]
      const cut=.28+random()*.44
      ctx.strokeStyle='rgba(255,255,255,'+alpha+')'
      ctx.lineWidth=size
      ctx.beginPath();ctx.moveTo(...start)
      ctx.lineTo(start[0]+dx*cut+dy*(random()-.5)*.23,start[1]+dy*cut-dx*(random()-.5)*.23)
      ctx.lineTo(...end);ctx.stroke()
    }
    let ring=offsets.map(()=>[x,y])
    for(let n=1;n<14;n++){
      const r=13*n**1.58
      const next=offsets.map(a=>point(x,y,a+.09*(random()-.5),r*(.89+.21*random())))
      next.forEach((p,i)=>{
        const q=ring[i],thickness=clamp(3-n*.13,.85,3)
        stroke(q,p,thickness,.7+random()*.3)
        if(random()>.18+n*.045)stroke(p,next[(i+1)%ring.length],1.4,.38+random()*.45)
        if(random()>.53)stroke(q,point(...q,offsets[i]+random()-.5,12+n*5),1.1,.6)
      });ring=next
    }
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fill()
    const mask=ctx.createRadialGradient(x,y,0,x,y,810)
    mask.addColorStop(0,'#000');mask.addColorStop(.95,'rgba(0,0,0,.23)');mask.addColorStop(1,'transparent')
    ctx.globalCompositeOperation='destination-in';ctx.fillStyle=mask;ctx.fillRect(0,0,w,h)
  })
  return {map,origin}
}

// One lighting rig for all cars. PMREM is generated once, not per material.
export function createStudio(renderer,scene){
  const pmrem=new T.PMREMGenerator(renderer), room=new RoomEnvironment()
  const env=pmrem.fromScene(room,.06)
  scene.environment=env.texture;scene.background=new T.Color()
  room.dispose();pmrem.dispose()
  const key=new T.DirectionalLight()
  key.castShadow=true;key.shadow.mapSize.set(2048,2048)
  const cam=key.shadow.camera
  Object.assign(cam,{near:1,far:28,left:-4.1,right:4.1,top:4.1,bottom:-4.1})
  cam.updateProjectionMatrix()
  key.shadow.bias=-.00021;key.shadow.normalBias=.013;key.shadow.radius=5.6
  const sky=new T.HemisphereLight(0xfff7ff,0x786cc7,1)
  const fill=new T.DirectionalLight(0x97b8ff,.9)
  fill.position.set(-3,3,5)
  const edge=new T.DirectionalLight()
  edge.position.set(4,2,-6)
  scene.add(sky,key,fill,edge)
  const plane=new T.PlaneGeometry(80,80)
  const floor=new T.Mesh(plane,new T.ShadowMaterial({color:'#1c214d',opacity:.93,toneMapped:false}))
  floor.receiveShadow=true;floor.rotation.x=-Math.PI/2;floor.position.y=-.014;floor.renderOrder=-3
  scene.add(floor)
  const halo=haloMap()
  const contact=canvasMap(128,128,ctx=>{
    const g=ctx.createRadialGradient(64,64,0,64,64,64)
    for(const [p,a] of [[0,1],[.6,.85],[.83,.4],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')')
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  })
  const beam=canvasMap(128,256,(ctx,w,h)=>{
    // Wider, softer pool as the beam moves further away from its lens.
    for(let j=0;j<h;j++){
      const t=j/h, spread=6+57*t
      const strip=ctx.createLinearGradient(w/2-spread,0,w/2+spread,0)
      strip.addColorStop(0,'transparent');strip.addColorStop(.5,'#fff');strip.addColorStop(1,'transparent')
      ctx.fillStyle=strip;ctx.globalAlpha=(1-Math.exp(-17*t))*Math.pow(1-t,1.3)
      ctx.fillRect(0,j,w,1)
    }
  })
  const ao=[]
  for(let i=0;i<5;i++){
    const m=new T.MeshBasicMaterial({map:contact,color:'#130f2b',transparent:true,depthWrite:false,toneMapped:false})
    const patch=new T.Mesh(new T.PlaneGeometry(1,1),m)
    patch.rotation.x=-Math.PI/2;patch.renderOrder=-2;patch.position.y=-.007
    ao.push(patch);scene.add(patch)
  }
  return {
    halo,beam,night:garageLighting(scene,[sky,key,fill,edge],floor.material),
    carShadow(visible){for(const patch of ao)patch.visible=visible&&patch.userData.used!==false},
    bind({wheels,opt}){
      ao[0].scale.set(opt.axle*3.35,(opt.front-opt.rear)*1.94,1)
      ao.forEach((patch,i)=>{patch.visible=patch.userData.used=i<=wheels.length})
      wheels.forEach(({pivot,width,radius},i)=>{
        const patch=ao[i+1]
        patch.position.x=pivot.position.x;patch.position.z=pivot.position.z
        patch.scale.set((width??opt.width)*2.35,(radius??opt.radius)*2.32,1);patch.material.opacity=.79
      })
    },
    apply(s){
      this.night(false)
      scene.background.set(s.floor);key.color.set(s.key);edge.color.set(s.edge)
      const t=rad(s.sun)
      key.position.set(-Math.sin(t)*6,9,Math.cos(t)*6)
      key.intensity=s.power*.026;sky.intensity=s.sky*.024
      fill.intensity=s.sky*.0078;edge.intensity=s.rimPower*.009
      scene.environmentIntensity=s.reflections*.01
      scene.environmentRotation.y=rad(s.sun-230)
      floor.material.color.set('#1c214d').multiplyScalar(clamp(s.sky*.025,.12,1))
      floor.material.opacity=.96*clamp(s.shadow*.01,0,1)*clamp(s.power*.022,0,1)
      ao[0].material.opacity=.65*clamp((1-s.height*.02),.3,1)
    },
    dispose(){
      env.dispose();halo.dispose();contact.dispose();beam.dispose()
      for(const o of [...ao,floor]){o.geometry.dispose();o.material.dispose()}
      key.shadow.dispose()
    }
  }
}

function surfaceShader(material,uniforms,isGlass){
  material.customProgramCacheKey=()=>isGlass?'prl-pane-1':'prl-paint-1'
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    const fields='varying vec3 vCar; varying vec2 vPane;\n'
    shader.vertexShader=fields+'uniform mat4 uBody;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vCar=(uBody*modelMatrix*vec4(position,1.)).xyz;
      vPane=uv;`)
    shader.fragmentShader=fields+`
      uniform vec3 uCel; uniform float uBodyH;\n      uniform vec3 uEdge, uImpact;
      uniform float uRim, uDust, uDamage, uCrack, uGleam, uShift, uFlake, uFalloff;
      uniform sampler2D uBroken;
      uniform vec2 uCrackOffset;
      float grain(vec2 uv) {
        vec3 f=fract(vec3(uv.xyx)*.1031); f+=dot(f,f.yzx+33.33); return fract((f.x+f.y)*f.z);
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 nShop = inverseTransformDirection(normal, viewMatrix);
      float catching = smoothstep(-.4,.97,dot(nShop,normalize(vec3(.86,.87,-.25))));
      float contour = pow(1.-clamp(abs(normal.z),0.,1.),2.65);
      outgoingLight += uEdge * uRim * contour * (.09+.74*catching);
      ${isGlass?`
        vec3 lookup = reflect(vec3(0.,0.,-1.),normal);
        float band = fract(.36 + lookup.x*.32 + lookup.z*.26 + vCar.x*.14 - vCar.y*.11 - uShift);
        float window = smoothstep(.07,.36,band)*(1.-smoothstep(.36,.68,band));
        float edgeLine = smoothstep(.53,.58,band)*(1.-smoothstep(.59,.62,band));
        float skyline = smoothstep(-.23,.35,lookup.y);
        outgoingLight=mix(outgoingLight,vec3(.064,.117,.226),.22);
        outgoingLight+=uGleam*(window*.21+edgeLine*.047+skyline*.09)*vec3(.75,.83,1.);
        vec2 sampleUV=vPane+uCrackOffset;
        float fracture=texture2D(uBroken,sampleUV).a;
        if(any(lessThan(sampleUV,vec2(0.)))||any(greaterThan(sampleUV,vec2(1.))))fracture=0.;
        float splinter = smoothstep(.13-uCrack*.127,.44-uCrack*.34,fracture)*min(1.,uCrack*3.);
        outgoingLight=mix(outgoingLight,vec3(.86,.96,1.),splinter*.96);
        diffuseColor.a=max(diffuseColor.a,splinter);
      `:`
        // Cool bounce near the sill and a warm lift on the shoulder.
        float lift = smoothstep(.15,.97,vCar.y);
        outgoingLight *= mix(vec3(.56,.68,.87),vec3(.95,.99,1.04),lift);
        outgoingLight += vec3(.002,.004,.022)*(1.-lift);
        if(uDamage+uFlake>0.){
          vec2 field=vec2(vCar.x+vCar.z*.62,vCar.y+vCar.z*.43);
          float speck=grain(floor(field*211.));
          float nearHit = 1.-smoothstep(.02,uFalloff,length(uImpact-vCar));
          float scratch = sin(dot(vCar,vec3(7.,149.,-19.))+1.48*sin(vCar.z*31.+vCar.x*11.)+.6*sin(vCar.y*46.));
          float gouge = sin(vCar.x*27.+vCar.y*37.+vCar.z*24.) * cos(vCar.y*31.-vCar.x*11.);
          float edgeWear = smoothstep(.78,1.19,scratch+.68*(speck-.52)+gouge*.71);
          vec3 bare=vec3(.52,.49,.44)*(.54+.65*speck);
          outgoingLight=mix(outgoingLight,bare,clamp(edgeWear*uDamage*nearHit*2.,0.,1.));
          outgoingLight+=uFlake*vec3(.12,.11,.18)*pow(speck,10.)*(.2+catching);
        }
      `}
      ${celLayer(isGlass)}
      ${isGlass?'':dustLayer}
      #include <opaque_fragment>`)
  }
}

const coated=new Set(['Esmalte','Franjas','Marfil','Bermellon','Contraste'])
export function finishCar(car,studio){
  const {body,materials:m}=car
  const maps=[brokenPane(712),brokenPane(1559),brokenPane(2207)]
  const u={
    uCel:{value:new T.Vector3()},uBodyH:{value:car.opt.h},
    uBody:{value:new T.Matrix4()},uEdge:{value:new T.Color()},uRim:{value:0},
    uDust:{value:0},uDamage:{value:0},uImpact:{value:new T.Vector3()},uFalloff:{value:1},
    uGleam:{value:0},uShift:{value:0},uFlake:{value:0}
  }
  // Assign true clear coat only to painted parts, leaving rubber and trim matte.
  const replacements=new Map()
  for(const mat of Object.values(m)){
    if(!coated.has(mat.name))continue
    const coat=new T.MeshPhysicalMaterial()
    T.MeshStandardMaterial.prototype.copy.call(coat,mat);coat.defines.PHYSICAL=""
    replacements.set(mat,coat);m[mat.name]=coat
    surfaceShader(coat,u,false)
  }
  const glass=[]
  // The fork and the rotating fairings carry paint outside the sprung body.
  const panels=car.opt.tricycle||car.orb?car.root:body
  panels.traverse(o=>{
    if(!o.isMesh)return
    if(replacements.has(o.material))o.material=replacements.get(o.material)
    if(o.material===m.Cristal && !o.name.includes('Espejo')){
      const pane=m.Cristal.clone()
      pane.transparent=true;pane.forceSinglePass=true;pane.depthWrite=true
      const index=glass.length,{map,origin}=maps[index%maps.length]
      const crack={value:0},offset={value:new T.Vector2()}
      surfaceShader(pane,{...u,uBroken:{value:map},uCrack:crack,uCrackOffset:offset},true)
      coatPane(pane,car,true)
      o.userData.pane=index
      glass.push({pane,index,crack,offset,origin});o.material=pane
    }
  })
  for(const old of replacements.keys())old.dispose()
  prepareWorkshopShine(car)

  const blooms=car.lights.map(({o,s:side,amplitude})=>{
    const material=new T.SpriteMaterial({map:studio.halo,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,toneMapped:false})
    const sprite=new T.Sprite(material)
    sprite.renderOrder=6;car.root.add(sprite)
    const pool=new T.Mesh(new T.PlaneGeometry(1.9,2.5),new T.MeshBasicMaterial({
      map:studio.beam,depthWrite:false,toneMapped:false,transparent:true,blending:T.AdditiveBlending
    }))
    pool.rotation.order='YXZ';pool.rotation.x=-Math.PI/2
    pool.rotation.y=side*.083;pool.renderOrder=-1;car.root.add(pool)
    return {sprite,o,side,amplitude,pool}
  })
  const headColor=new T.Color(),cameraDirection=new T.Vector3()
  return {
    apply(s,point){
      m.Esmalte.color.set(s.paint);m.Franjas.color.set(s.accent);m.Llantas.color.set(s.rim)
      m.Llantas.metalness=s.alloy/100;m.Llantas.roughness=.63-.31*s.alloy/100
      for(const coat of replacements.values()){
        coat.metalness=s.metal/100;coat.roughness=s.roughness/100
        coat.clearcoat=s.coat/100;coat.clearcoatRoughness=.085+coat.roughness*.46
      }
      for(const {pane,index,crack,offset,origin} of glass){
        const targeted=s.zone==='point'&&s.hitPane>=0&&s.hitPane<glass.length
        const struck=targeted&&s.hitPane===index
        crack.value=targeted&&!struck?0:s.crack/100
        offset.value.set(struck?origin.x-s.hitU:0,struck?origin.y-s.hitV:0)
        pane.opacity=s.tint/100;pane.roughness=.37-.27*s.gleam/100
        pane.color.set(s.glass)
      }
      u.uCel.value.set(s.cel?s.celStrength*.01:0,s.vertical*.01,s.bands)
      u.uDust.value=s.dust/100;u.uEdge.value.set(s.edge);u.uRim.value=s.limb/100
      u.uImpact.value.copy(point);u.uDamage.value=s.damage/100;u.uFalloff.value=s.area/100
      u.uGleam.value=s.gleam/100;u.uFlake.value=s.flakes/100
      headColor.set(s.beam);m.Faros.emissive.copy(headColor)
      m.Faros.color.set(s.lights?'#372f1d':'#686875')
      setStopPower(m.Pilotos,s.brakes?2.8:.055)
    },
    update(s,camera,t,open,night=false,bay=false){
      const ambient=night?s.sky*.22:s.sky
      u.uBody.value.copy(body.matrixWorld).invert()
      setStopPower(m.Pilotos,s.brakes?2.8:night?.19:.055)
      u.uShift.value=s.sweep?(t*.145)%1:0
      // Fixed lights remain available when the main pods are down.
      const intensity=s.lights?s.intensity/100*(car.opt.poster?1:open):0
      if(car.beamModes)car.beamModes.value.set(s.highBeam?1:0,s.fogLamps?1:0,open)
      m.Faros.emissiveIntensity=intensity*.96
      m.Intermitente.emissiveIntensity=s.blink?(Math.sin(t*8)>0?3.2:.08):.12
      camera.getWorldDirection(cameraDirection).negate()
      const front=clamp((cameraDirection.z+.1)*1.5,0,1)
      for(const {sprite,o,side,amplitude,pool} of blooms){
        if(!lightsRoad(car,o)||car.beamModes&&car.flaps.includes(o.parent)&&open<.6){
          sprite.visible=pool.visible=false
          continue
        }
        sprite.visible=!bay && intensity>0 && front>0 && s.glow>0
        const dipped=open<.6&&o.userData.dipped
        pool.visible=(amplitude===1||dipped) && intensity>0 && ambient<45 && s.glow>0
        if(!sprite.visible&&!pool.visible)continue
        if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
        vector.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld)
        if(pool.visible){
          pool.position.set(vector.x+side*.103,0,vector.z+1.24)
          pool.material.color.copy(headColor)
          pool.material.opacity=clamp((45-ambient)*.00017*s.glow*intensity,0,.9)
        }
        if(!sprite.visible)continue
        sprite.position.copy(vector).addScaledVector(cameraDirection,.095)
        sprite.material.opacity=clamp(s.glow*.011*intensity*front*amplitude,0,1)
        sprite.material.color.copy(headColor);sprite.material.color.b*=.48
        sprite.scale.setScalar((.5+s.glow*.009)*(.7+amplitude*.36))
      }
    },
    dispose(){for(const {map} of maps)map.dispose()}
  }
}

