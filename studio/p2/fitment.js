import {workshopStorage} from '../../src/test-profile.js';
import * as T from 'three'
import {buildCar,studioCatalog as catalog} from './cars.js'
import {skins,drawLivery,fittedSkin,priorBody} from './liveries.js'
import {partLabels,installParts} from './parts.js'
import {powerLabels,installPower,allowsPart} from './power.js'

import {fitPlate,mountPlate,plateStyles,registration} from './plate.js'
import {fitVisor,mountVisor,visorSettings} from './windscreen.js'
import {flanks,inscription,fitLettering,mountLettering} from './sidewall.js'

export const options={...partLabels,plateStyle:plateStyles,lettering:flanks,...powerLabels}
export const keyFor=id=>'prl.p2.garage.1.'+id
export function findSkin(id,kit){
  const key=fittedSkin(id,kit.skin)
  return skins[id]?.find(row=>row.id===key)
}
export function validateKit(id,values,slot=id){
  const result={...visorSettings(values),skin:findSkin(id,values||{})?.id||'',label:inscription(values?.label),plate:registration(id,values?.plate)}
  for(const [key,list] of Object.entries(options)){
    const v=values?.[key]??(id==='s15'&&key==='plateStyle'?3:0)
    result[key]=allowsPart(id,key,slot)&&Number.isInteger(v)&&v>0&&v<list.length?v:0
  }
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

export function customCar(id,kit,{service=true}={}){
  if((kit.engine||kit.turbo)&&!allowsPart(id,'engine'))kit={...kit,engine:0,turbo:0}
  return buildCar(id,{service,solar:!!kit.visorMode,prepare(car){
    const skin=findSkin(id,kit)
    if(skin)clearVinyl(car)
    car.skin=skin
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
    fitVisor(car)
    fitLettering(car)
    fitPlate(car)
    car.power=installPower(car,kit)
    return [...anchors,...car.power.anchors]
  }})
}

function wrapTexture(skin,face,scale,engine){
  const c=document.createElement('canvas')
  c.width=(face==='top'?1024:2048)*scale
  c.height=(face==='top'?2048:512)*scale
  drawLivery(c.getContext('2d'),skin,face,engine)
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
    'c7-sport':[2.04,2,1,.14,.887],s15:[2.04,2,.955,.143,.928],c992:[2.2595,2.2595,.926,.137,.884]
  }[opt.id]??opt.wrap
  const top=wrapTexture(skin,'top',scale,car.kit.engine),side=wrapTexture(skin,'side',scale)
  const panels=opt.tricycle||opt.orb?car.root:body
  panels.updateWorldMatrix(true,true)
  const inverse=body.matrixWorld.clone().invert(),p=new T.Vector3(),n=new T.Vector3()
  panels.traverse(o=>{
    if(o.material!==m.Esmalte)return
    const matrix=new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)
    const {position,normal}=o.geometry.attributes
    const uv=new T.BufferAttribute(new Float32Array(position.count*4),4)
    const weight=new T.BufferAttribute(new Float32Array(position.count),1)
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(matrix)
      n.fromBufferAttribute(normal,i).transformDirection(matrix)
      if(opt.orb&&o.parent===car.orb){
        // Project a circular flank graphic around each X spindle in local
        // space so it rotates with the fairing, even if repainted in motion.
        const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
        uv.setXYZW(i,0,0,.5-Math.sign(x)*z*.223,.5-y*.709)
        weight.setX(i,-1)
        continue
      }
      const along=(front-p.z)/(front+rear)
      const sideY=(belt-p.y)/(belt-belly)
      uv.setXYZW(i,.5+p.x/(2*width),along,p.x<0?1-along:along,sideY)
      // Clip the design at the beltline and the end caps.
      const up=T.MathUtils.smoothstep(n.y,.32,.72)
      const wall=T.MathUtils.smoothstep(Math.abs(n.x),.43,.78)
      weight.setX(i,p.y>belt+.045?up:up-(1-up)*wall)
    }
    o.geometry.setAttribute('wrapUV',uv)
    o.geometry.setAttribute('wrapBlend',weight)
  })
  const mat=m.Esmalte,compile=mat.onBeforeCompile,cache=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>cache+'-race-print'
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
      diffuseColor.rgb=mix(diffuseColor.rgb,ink,smoothstep(.04,.54,abs(vPlane)));`)
  }
  mat.needsUpdate=true
  return ()=>{top.dispose();side.dispose();releaseDetails()}
}
