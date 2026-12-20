import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {createCharacter} from '../../src/team-character.js'

// Bake the procedural performance as local FK channels at 30 Hz so the
// GLB and Blender armature can be edited without the game runtime.
export async function exportCharacter(options){
  const actor=createCharacter(options)
  const {root,skeleton,cup}=actor
  const poses=options.mechanic?['idle','run','tool','paint','wash','lights','wave']:['idle','wave','win']
  const scale=root.scale.x
  const animations=poses.map(action=>{
    const fps=30,count=action==='run'?55:action==='win'?108:120
    const times=[],tracks=[],rotations=skeleton.bones.map(()=>[]),positions=[]
    for(let frame=0;frame<=count;frame++){
      const t=frame/fps
      times.push(t)
      actor.pose(action,t)
      skeleton.bones.forEach((b,i)=>rotations[i].push(...b.quaternion.toArray()))
      positions.push(...actor.joints.Hips.position.toArray().map(x=>x*scale))
    }
    for(const [i,b] of skeleton.bones.entries())tracks.push(new T.QuaternionKeyframeTrack(b.name+'.quaternion',times,rotations[i]))
    tracks.push(new T.VectorKeyframeTrack('Hips.position',times,positions))
    if(cup)tracks.push(new T.VectorKeyframeTrack('Trophy.scale',[0,count/fps],Array(6).fill(action==='win'?1:.00001)))
    return new T.AnimationClip(action,-1,tracks)
  })
  if(cup)cup.visible=true
  const skins=root.children.filter(o=>o.isSkinnedMesh)
  const geometry=mergeGeometries(skins.map(o=>o.geometry),true)
  const mesh=new T.SkinnedMesh(geometry,skins.map(o=>o.material))
  mesh.name=options.mechanic?'Mechanic':'Pilot'
  for(const item of skins)item.removeFromParent()
  root.add(mesh)
  root.scale.setScalar(1);geometry.scale(scale,scale,scale)
  for(const bone of skeleton.bones){
    const pos=new T.Vector3(...bone.userData.rest)
    if(bone.parent.isBone)pos.sub(new T.Vector3(...bone.parent.userData.rest))
    bone.position.copy(pos).multiplyScalar(scale)
    bone.quaternion.identity()
  }
  root.updateMatrixWorld(true)
  skeleton.calculateInverses()
  mesh.bind(skeleton)
  const buffer=await new GLTFExporter().parseAsync(root,{binary:true,animations,onlyVisible:false,trs:true})
  const parsed=await new GLTFLoader().parseAsync(buffer,'')
  let parts=0
  parsed.scene.traverse(o=>{
    if(!o.isSkinnedMesh)return
    if(o.skeleton.bones.length!==51)throw Error('Rig incompleto')
    parts++
  })
  if(!parts||parsed.animations.length!==poses.length)throw Error('Faltan mallas o acciones')
  geometry.dispose();actor.dispose()
  return buffer
}
