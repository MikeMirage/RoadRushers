import {specials,raceSheet} from './special-kits.js'
import {mountArt,compactArt,sharkSheet} from './silver-art.js'
import {workshopStorage} from '../../src/test-profile.js';
import * as T from 'three'
import {buildCar,studioCatalog as catalog} from './cars.js'
import {foundersSkin,skins,drawLivery,fittedSkin,priorBody} from './liveries.js'
import {partLabels,installParts} from './parts.js'
import {powerLabels,installPower,allowsPart} from './power.js'

import {fitPlate,mountPlate,plateStyles,registration} from './plate.js'
import {fitVisor,mountVisor,visorSettings,visorEnabled} from './windscreen.js'
import {flanks,inscription,fitLettering,mountLettering} from './sidewall.js'

// Keep experimental Silver bodies dormant, including old saves and direct studio previews.
export const silverArtEnabled=false
export const options={...partLabels,plateStyle:plateStyles,lettering:flanks,...powerLabels}
export const keyFor=id=>'prl.p2.garage.1.'+id
export function findSkin(id,kit){
  const key=fittedSkin(id,kit.skin)
  if(id===foundersSkin.car&&key===foundersSkin.id)return foundersSkin
  return skins[id]?.find(row=>row.id===key)
}
export function validateKit(id,values,slot=id){
  const result={...visorSettings(values),skin:findSkin(id,values||{})?.id||'',label:inscription(values?.label),plate:registration(id,values?.plate)}
  for(const [key,list] of Object.entries(options)){
    const v=values?.[key]??(id==='s15'&&key==='plateStyle'?3:0)
    result[key]=allowsPart(id,key,slot)&&Number.isInteger(v)&&v>0&&v<list.length?v:0
  }
  if(id==='s15')result.art=silverArtEnabled&&[1,2].includes(values?.art)?values.art:0
  if(specials[id])result.aeroPrint=result.bodykit===3&&[1,2].includes(values?.aeroPrint)?values.aeroPrint:0
  return result
}
// P2 selects a chassis, the game saves a progression slot. The first pickup
// predates the slot system, when its display model doubled as the save ID.
const studioSlot=id=>id==='raptor'?'coda':id
export function readKit(id){
  try{
    const key=keyFor(studioSlot(id))
    const data=workshopStorage().getItem(key)
    if(!data&&id==='raptor'){
      const old=JSON.parse(workshopStorage().getItem(keyFor('raptor')))
      if(old&&typeof old==='object'&&!Array.isArray(old)&&old.model!=='stratos'&&
         old.plate!=='HF1975'&&!(typeof old.skin==='string'&&old.skin.startsWith('stratos-'))){
        const kit=validateKit(id,old)
        // Copy before the legacy key can be reused. Keep the original as a
        // backup until the player customizes that separate slot.
        try{workshopStorage().setItem(key,JSON.stringify(kit))}catch{}
        return kit
      }
    }
    return validateKit(id,JSON.parse(data))
  }catch{return validateKit(id)}
}
// Keep ownership and fitment in one write, per garage slot. Older saves
// already own their equipped parts. Factory parts are always available.
export function installation(slot,model,previous,next,preferred){
  const keys=['skin',...Object.keys(options)]
  const valid=new Set()
  for(const k of keys){
    const values=k==='skin'?skins[model].map(s=>s.id):options[k].map((_,i)=>i).slice(1)
    for(const value of values)valid.add(k+'='+value)
  }
  let stored
  try{stored=JSON.parse(workshopStorage()?.getItem(keyFor(slot))||'null')}catch{}
  if(priorBody[model]&&(!stored?.model||stored.model===priorBody[model])&&Array.isArray(stored?.acquired)){
    stored.acquired=stored.acquired.map(k=>typeof k==='string'&&k.startsWith('skin=')?
      'skin='+fittedSkin(model,k.slice(5)):k)
    stored.model=model
  }
  const list=Array.isArray(stored?.acquired)&&(!stored.model||stored.model===model)?stored.acquired:[]
  const owned=new Set(list.filter(k=>valid.has(k)))
  const fresh=[]
  for(const key of keys){
    const old=key+'='+previous[key],part=key+'='+next[key]
    if(valid.has(old))owned.add(old)
    if(!allowsPart(model,key,slot)){
      // Old saves predate the acquisition list. Retain the receipt only.
      const legacy=key+'='+stored?.[key]
      if((!stored?.model||stored.model===model||stored.model===priorBody[model])&&valid.has(legacy))owned.add(legacy)
      continue
    }
    if(!valid.has(part)||owned.has(part))continue
    owned.add(part);fresh.push(key)
  }
  // Inscriptions are made to order. Never archive a player's old text.
  for(const key of ['plate','label'])if(next[key]&&previous[key]!==next[key])fresh.push(key)
  const piece=fresh.includes(preferred)?preferred:fresh[0]
  return {piece,acquired:[...owned]}
}

export function confirmInstallation(slot,model,previous,values,preferred){
  const next=validateKit(model,values,slot)
  const {piece,acquired}=installation(slot,model,previous,next,preferred)
  try{
    workshopStorage().setItem(keyFor(slot),JSON.stringify({...next,model,acquired}))
    return {saved:true,piece}
  }catch{return {saved:false}}
}
export function storeKit(id,values){
  return confirmInstallation(studioSlot(id),id,readKit(id),values).saved
}
export {studioSlot}
export function palette(id,kit){
  const {paint,accent,rim}=findSkin(id,kit)||catalog.find(o=>o.id===id)
  return {paint,accent,rim}
}

// Remove only the raised factory vinyl. Sills, painted pillars and the
// high brake light are actual bodywork, even when sharing its materials.
function clearVinyl(car){
  const {materials:m,body,opt}=car,removed=[]
  body.traverse(o=>{
    if(!o.isMesh)return
    if(/^(Pintura |Librea|Retorno|Raya|Franja)/.test(o.name)||
      o.name==='Filete'&&o.material!==m.Esmalte)removed.push(o)
    if((opt.id==='apex'||opt.id==='velo')&&['Toma de aire','Base de toma','Labio','Boca','Filete'].includes(o.name)){
      o.geometry.computeBoundingBox()
      const b=o.geometry.boundingBox
      if(b.min.z>.76&&b.max.z<1.51&&b.max.y<1.2&&!removed.includes(o))removed.push(o)
    }
    if(opt.id==='stratos'&&o.name==='Techo')o.material=m.Esmalte
  })
  for(const o of removed){o.removeFromParent();o.geometry.dispose()}
}

export function customCar(id,kit,{service=true,prepareCabin}={}){
  if((kit.engine||kit.turbo)&&!allowsPart(id,'engine'))kit={...kit,engine:0,turbo:0}
  if(!silverArtEnabled&&kit.art)kit={...kit,art:0}
  const art=id==='s15'&&[1,2].includes(kit.art)?kit.art:0
  const savedKit=kit
  const fitted=art?{...validateKit(id,{}),...visorSettings(kit),bodykit:0,rims:art===1?2:1,tires:2,wing:art===2?2:0,flame:kit.flame}:kit
  const model=buildCar(id,{service,accessory:fitted.accessory,bodykit:art?3:kit.bodykit,solar:visorEnabled(fitted),prepare(car){
    const kit=fitted
    const skin=findSkin(id,kit)
    if(skin||kit.aeroPrint)clearVinyl(car)
    car.skin=specials[id]&&kit.bodykit===3&&[1,2].includes(kit.aeroPrint)?
      {id:id+'-aero-'+kit.aeroPrint,model:id,name:specials[id].prints[kit.aeroPrint],paint:'#f0f8ff',accent:'#aa713b',aeroPrint:kit.aeroPrint}:skin
    car.kit=kit
    car.serviceable=service
    const anchors=installParts(car,kit)
    if(service){
      // Keep the rotor at the hub while the real rim and tyre leave it.
      // Driving LODs can still merge these surfaces into the wheel batch.
      car.wingMount=car.loose.find(o=>['Alerón','Cola de pato','Deflector deportivo','Puente GT','Doble plano'].includes(o.name))
      const fixed=new Set(['Freno','Rotor','Campana central','Pista ventilada','Taladro','Ranura'])
      for(const w of car.wheels){
        const hub=w.hub=new T.Group()
        hub.name='Disco de servicio'
        for(const mesh of [...w.spin.children])if(fixed.has(mesh.name))hub.add(mesh)
        w.spin.add(hub);anchors.push(hub)
      }
    }
    if(art)mountArt(car,art)
    fitVisor(car,!!prepareCabin)
    fitLettering(car)
    fitPlate(car)
    if(art===1){
      car.wingMount=null
      car.plateMount.face.position.x=car.body.getObjectByName('Portamatrícula').position.x=.515
    }
    car.power=installPower(car,kit)
    prepareCabin?.(car)
    return [...anchors,...car.power.anchors,...(car.driverAnchors??[])]
  }})
  if(art){compactArt(model);model.kit=savedKit}
  return model
}

// Optional prints travel with the wide kit. The normal livery stays saved
// underneath. Reuse its projected UVs so dents and the wheel returns match.
export const silverPrints=specials.s15.prints
function silverSheet(ctx,index,face,engine){
  const sun=index===1,side=face==='side'
  const w=side?400:100,h=side?100:200
  ctx.setTransform(ctx.canvas.width/w,0,0,ctx.canvas.height/h,0,0)
  const ink='#100d26',ice='#fff6df',red='#ff183b',gold='#ffbb32'
  const blue='#2840db',foam='#8affff',aqua='#00d7f0',pink='#ff2181'
  function path(color,d,stroke,width=1){
    const p=new Path2D(d)
    ctx.fillStyle=color;ctx.fill(p)
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p)}
  }
  function disc(color,x,y,r){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()
  }
  function mirror(draw){
    for(const s of [-1,1]){ctx.save();ctx.scale(s,1);draw();ctx.restore()}
  }
  function at(x,y,size,draw){
    ctx.save();ctx.translate(x,y);ctx.scale(size,size);draw();ctx.restore()
  }
  function fox(){
    // A lacquered fox mask. Leave enough separation at the eyes for chase LOD.
    disc(gold,0,0,37);disc(ink,0,0,34)
    mirror(()=>{
      path(ice,'M-1 -22 Q9 -22 14 -19 L31 -38 Q36 -14 28 -4 L35 0 L29 6 L34 8 L19 18 L7 31 L-1 33Z',ink,2.4)
      path(red,'M17 -15 L29 -31 L25 -7 L21 -16Z M0 -22 L12 -20 L6 -15 L0 -3Z')
      path(gold,'M0 -19 L4 -16 L0 -9Z')
      path(ink,'M4 5 Q16 -8 26 -6 Q22 7 4 5 M10 -8 L15 -14 L19 -10Z')
      path(gold,'M10 3 L21 -3 L17 2Z')
      path(red,'M7 8 L29 1 L19 9 L11 10 L21 11 L9 17 L15 12Z M6 18 L17 14 L6 24Z')
    })
    path(ice,'M-3 -5 H3 V29 H-3Z')
    path(ink,'M-7 17 Q0 14 7 17 L0 23Z M0 21 L7 26 L0 24 L-7 26Z')
  }
  function jaws(){
    path(ink,'M0 -35 Q25 -32 42 -6 L33 -5 L38 6 L26 2 Q24 29 0 36 Q-24 29 -26 2 L-38 6 L-33 -5 L-42 -6 Q-25 -32 0 -35Z',foam,2)
    mirror(()=>{
      path(aqua,'M0 -33 Q19 -32 37 -9 L22 -15 L30 -3 L18 -6 L23 1 L0 -9Z')
      path(blue,'M0 -30 L14 -24 L6 -23 L16 -16 L0 -20Z')
      path(ink,'M2 -9 L24 -21 L19 -10 L9 -6Z')
      path('#ffed42','M8 -10 L19 -16 L16 -11Z')
    })
    path(pink,'M-25 -1 Q0 -11 25 -1 Q20 25 0 32 Q-20 25 -25 -1')
    path(ink,'M-22 0 Q0 -7 22 0 Q17 22 0 28 Q-17 22 -22 0')
    for(let i=-3;i<=3;i++){
      const x=i*6,y=i*i*.37-3,b=26-i*i*1.35
      path(ice,`M${x-3} ${y}h6l-3 10Z M${x-2.7} ${b}l2.7 -8l2.7 8Z`)
    }
  }
  ctx.fillStyle=sun?red:blue;ctx.fillRect(0,0,w,h)
  if(side){
    at(200,43,1,()=>{
      mirror(()=>{
        if(sun){
          path(ink,'M0 -43 H212 V57 H0Z')
          path(red,'M0 50 L0 -15 L130 -49 L84 -20 L196 -42 L138 -13 L213 -5 L213 17 L104 8 L74 22 L165 38 L70 34 L80 47Z')
          path(gold,'M20 -21 L100 -43 L70 -27 L103 -32 L42 -15 L60 -28Z M13 32 L107 4 L66 24 L115 20 L47 36 L59 27Z')
          path(ice,'M23 1 L109 -25 L89 -13 L168 -28 L49 3 L69 -9Z M36 9 L78 1 L47 12Z')
          for(let i=0;i<9;i++)disc(gold,43+9*i,-37+(i*17)%27,1+i%3)
          path(red,'M0 44 L64 38 L55 49 L145 22 L97 57 H0Z')
        }else{
          path(ink,'M0 -46 H210 V-9 Q121 -38 52 -7 L19 -2Z')
          path(aqua,'M0 54 Q23 -7 110 -16 Q74 -10 78 8 Q112 -12 208 -3 V60Z')
          path(foam,'M0 52 Q31 -22 83 -18 Q102 -16 97 -6 Q87 -13 79 -5 L87 -6 Q69 0 66 8 Q66 -3 73 -8 Q51 -5 33 32 Q55 12 97 14 Q69 18 42 57Z')
          path(ink,'M0 55 Q25 25 66 22 L47 35 L130 9 L104 59Z')
          path(pink,'M0 53 L48 35 L39 46 L103 17 L57 53Z M81 -28 L160 -43 L98 -26Z')
          for(let i=0;i<22;i++)disc(foam,34+(i*23)%125,-36+(i*31)%35,.65+i%4*.52)
        }
      })
      if(sun)fox()
      else jaws()
    })
    return
  }
  // The bonnet is read from the front. Roof graphics face the chase camera.
  at(50,0,1,()=>mirror(()=>{
    path(ink,'M1 0 H52 V200 H23 L37 156 L15 89 L35 68Z')
    path(sun?gold:aqua,'M7 0 H22 L35 53 L21 39 L45 99 L24 66 L48 178 L36 163 L43 200 H26 L11 110 L32 135 L10 50 L24 64Z')
    path(sun?red:pink,'M26 0 H35 L48 67 L29 30 L43 40Z M14 151 L38 200 H22Z')
    path('#f0f8ff','M34 0 L46 33 L37 26Z M29 95 L46 141 L33 124Z')
  }))
  at(50,31,-1,()=>{
    if(sun){
      disc(gold,0,0,22);disc(red,0,0,19)
      path(ink,'M-43 28 L-15 9 L-11 13 L0 -6 L13 9 L17 6 L43 28Z')
      path(ice,'M-9 10 L0 -6 L10 7 L3 4 L0 8 L-2 2Z')
      for(let i=0;i<3;i++)path(gold,`M-28 ${14+i*4} h56 l-19 1.6Z`)
    }else if(engine<2)at(0,0,.79,jaws)
    else mirror(()=>path(ice,'M13 1 L40 -16 L31 2 L35 0 L23 10Z',ink,2))
  })
  at(50,107,.59,sun?fox:jaws)
  at(50,180,1,()=>{
    disc(ink,0,0,15);disc(sun?gold:foam,0,0,13);disc(ink,0,0,11)
    ctx.scale(-1,1) // The chase camera looks down +Z, so screen right is -X.
    ctx.fillStyle=ice;ctx.textAlign='center';ctx.font='italic 900 14px sans-serif';ctx.fillText('15',-.5,5)
  })
}

function wrapTexture(skin,face,scale,engine){
  const c=document.createElement('canvas')
  c.width=(face==='top'?1024:2048)*scale
  c.height=(face==='top'?2048:512)*scale
  if(skin.shark)sharkSheet(c.getContext('2d'),face)
  else if(skin.aeroPrint&&skin.model!=='s15')raceSheet(c.getContext('2d'),skin,face)
  else if(skin.aeroPrint)silverSheet(c.getContext('2d'),skin.aeroPrint,face,engine)
  else drawLivery(c.getContext('2d'),skin,face,engine)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  map.flipY=false
  map.name=skin.id+'-'+face
  return map
}

// Vehicle metres in the rest pose. Store the projection before the damage
// solver deforms the panels, so a dent carries the print along with it.
export function wrapCar(car,scale=1){
  const releaseInk=mountLettering(car,scale)
  const releasePlate=mountPlate(car,scale)
  const releaseVisor=mountVisor(car,scale)
  const releaseDetails=()=>{releaseVisor?.();releasePlate?.();releaseInk?.()}
  if(!car.skin)return releaseDetails
  const {body,opt,materials:m,skin}=car
  const [front,rear,width,belly,belt]={
    apex:[2.04,2,.96,.14,1.015],velo:[1.946,1.895,.98,.175,.815],
    stratos:[2.05,2,.98,.14,.91],raptor:[2.29,2.305,1.04,.36,1.112],
    'c7-sport':[2.04,2,1,.14,.887],s15:skin.shark?[1.72,1.68,1.22,.143,.928]:[2.04,2,.955,.143,.928],c992:[2.2595,2.2595,.926,.137,.884]
  }[opt.id]??opt.wrap
  const top=wrapTexture(skin,'top',scale,car.kit.engine),side=wrapTexture(skin,'side',scale)
  body.updateWorldMatrix(true,true)
  const inverse=body.matrixWorld.clone().invert(),p=new T.Vector3(),n=new T.Vector3()
  body.traverse(o=>{
    if(o.material!==m.Esmalte && !car.driverPaint?.includes(o.material))return
    const matrix=new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)
    const {position,normal}=o.geometry.attributes
    const uv=new T.BufferAttribute(new Float32Array(position.count*4),4)
    const weight=new T.BufferAttribute(new Float32Array(position.count),1)
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(matrix)
      n.fromBufferAttribute(normal,i).transformDirection(matrix)
      const along=(front-p.z)/(front+rear)
      const sideY=(belt-p.y)/(belt-belly)
      uv.setXYZW(i,.5+p.x/(2*width),along,p.x<0?1-along:along,sideY)
      // Clip the design at the beltline and the end caps.
      const up=T.MathUtils.smoothstep(n.y,.32,.72)
      // Keep ink around the wide arch returns, including near-vertical ends.
      const wall=(skin.shark||skin.aeroPrint)&&Math.abs(p.x)>.79?1:T.MathUtils.smoothstep(Math.abs(n.x),.43,.78)
      weight.setX(i,p.y>belt+.045?up:up-(1-up)*wall)
    }
    o.geometry.setAttribute('wrapUV',uv)
    o.geometry.setAttribute('wrapBlend',weight)
  })
  const mat=m.Esmalte,compile=mat.onBeforeCompile,cache=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>cache+(skin.aeroPrint?'-silver-print':'-race-print')
  mat.onBeforeCompile=(shader,renderer)=>{
    compile.call(mat,shader,renderer)
    Object.assign(shader.uniforms,{
      topSheet:{value:top},sideSheet:{value:side},factoryBase:{value:new T.Color(skin.paint)},
      factoryTrim:{value:new T.Color(skin.accent)},trim:{value:m.Franjas.color}
    })
    const vars='varying vec4 vPrint; varying float vPlane;\n'
    shader.vertexShader=vars+'attribute vec4 wrapUV; attribute float wrapBlend;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vPrint=wrapUV; vPlane=wrapBlend;`)
    shader.fragmentShader=vars+`
      uniform sampler2D topSheet,sideSheet;
      uniform vec3 factoryBase,factoryTrim,trim;
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 topInk=texture2D(topSheet,vPrint.xy).rgb;
      vec3 sideInk=texture2D(sideSheet,vPrint.zw).rgb;
      vec3 ink=mix(sideInk,topInk,step(0.,vPlane));
      ink=mix(ink,trim,1.-smoothstep(.01,.085,distance(ink,factoryTrim)));
      ink=mix(ink,diffuseColor.rgb,1.-smoothstep(.01,.085,distance(ink,factoryBase)));
      diffuseColor.rgb=mix(${skin.aeroPrint?'vec3(.006,.004,.019)':'diffuseColor.rgb'},ink,smoothstep(.04,.54,abs(vPlane)));`)
  }
  mat.needsUpdate=true
  return ()=>{top.dispose();side.dispose();releaseDetails()}
}
