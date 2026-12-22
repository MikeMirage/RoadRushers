import {teamUniform} from './team-liveries.js';
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {createCharacter} from './team-character.js'

const {clamp,lerp,smoothstep}=T.MathUtils
const halfPi=Math.PI/2
const dark='#182138',white='#fcfbec',rubber='#121729',metal='#8d9db6'

// Keep the straight work platform clear of *every* lane. The nearest arc can
// turn back under one end of the platform on wider sections of the circuit.
function fitApron(circuit,garage){
  const {x,z,heading,ground,meters}=garage,c=Math.cos(heading),s=Math.sin(heading)
  if(![x,z,heading,ground,meters].every(Number.isFinite))return null
  const y=Math.max(.015,ground+.052)
  for(const depth of [1,.92,.84,.76,.68]){
    const center=-2.33-1.84*depth
    let clear=true
    for(const dx of [-1.84,0,1.84]){
      for(let i=-8;i<=8;i++){
        const u=center+dx*depth,v=i*.485
        const p=circuit.nearest(x+c*u+s*v,z-s*u+c*v)
        if(p.distance<circuit.widthAt(p.progress)*.5+.79||Math.abs(p.y-y)>.53){
          clear=false;break
        }
      }
      if(!clear)break
    }
    if(clear)return {x:x+c*center,y,z:z-s*center,heading,meters,depth,side:garage.side}
  }
  return null
}

function teamColors(model){
  const m=model.materials||{},skin=model.skin||{},cfg=model.customization||{}
  const hex=(color,fallback)=>color?.isColor?'#'+color.getHexString():
    typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color)?color:fallback
  const paint=hex(m.paint?.color||m.Esmalte?.color||cfg.color||skin.paint||model.vehicle?.color,'#2667d6')
  const accent=hex(m.Franjas?.color||skin.accent||m.secondary?.color||cfg.secondary,'#ffb726')
  const foil=hex(skin.foil||m.rims?.color||m.Llantas?.color,white)
  const number=String(skin.number??'01').replace(/\D/g,'').slice(-2).padStart(2,'0')
  return {paint,accent,foil,number}
}

// Some late verge batches (flowers, spare tyre rows and marker posts) are
// placed after landmark reservation. Trim just the pieces on a service pad.
// Keep the barriers, split gates, grandstands and the garages themselves.
function clearAprons(venue,bays){
  const matrix=new T.Matrix4(),point=new T.Vector3(),tint=new T.Color()
  const regions=bays.map(b=>({...b,c:Math.cos(b.heading),s:Math.sin(b.heading)}))
  for(const mesh of venue.children){
    const plant=mesh.name==='botany-flowers'||mesh.name==='botany-tire'
    if(!plant&&mesh.name!=='venue-box'&&mesh.name!=='venue-light')continue
    let keep=0
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix)
      point.setFromMatrixPosition(matrix)
      const inside=regions.some(b=>{
        const x=point.x-b.x,z=point.z-b.z
        if(Math.abs(x)>6||Math.abs(z)>6)return false
        const out=(b.c*x-b.s*z)/b.depth,along=b.s*x+b.c*z
        if(plant)return Math.abs(out)<2.26&&Math.abs(along)<4.22
        return out> -1.9&&out<-.5&&Math.abs(along)<3.91&&point.y-b.y<1.91
      })
      if(inside)continue
      if(keep!==i){
        mesh.setMatrixAt(keep,matrix)
        mesh.getColorAt(i,tint);mesh.setColorAt(keep,tint)
      }
      keep++
    }
    if(keep===mesh.count)continue
    mesh.count=keep
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
    mesh.computeBoundingSphere()
  }
}

// The floor markings, pit board, roller cabinet and tyres are a single
// vertex-coloured batch. A matrix per garage keeps distant pits populated
// without allocating an animation rig for each stop.
function serviceArea(bays,{paint,accent,foil,number}){
  const parts=[],unit=new T.Object3D(),col=new T.Color()
  const box=new T.BoxGeometry()
  const tyre=new T.CylinderGeometry(.41,.41,.23,14)
  const hub=new T.CylinderGeometry(.256,.256,.03,14)
  function part(source,color,x,y,z,w=1,h=1,d=1,yaw=0,pitch=0,roll=0){
    unit.position.set(x,y,z);unit.scale.set(w,h,d)
    unit.rotation.set(pitch,yaw,roll,'YXZ');unit.updateMatrix()
    const g=source.clone().applyMatrix4(unit.matrix)
    const n=g.attributes.position.count,c=new Float32Array(n*3)
    col.set(color)
    for(let i=0;i<n;i++)col.toArray(c,i*3)
    g.setAttribute('color',new T.BufferAttribute(c,3));parts.push(g)
  }
  const block=(...args)=>part(box,...args)
  block('#424d63',0,-.12,0,3.68,.24,7.76)
  block('#596177',0,.003,0,3.49,.009,7.6)
  block(paint,-1.58,.014,0,.49,.017,7.65)
  block(white,-1.3,.018,0,.052,.012,7.66)
  for(const side of [-1,1]){
    block(accent,.17,.012,side*3.62,2.83,.013,.189)
    block(white,.34,.014,side*1.7,2.22,.016,.064)
    for(let j=0;j<4;j++)block(accent,-1.61,.03,side*(.43+.87*j),.31,.01,.165,.32*side)
  }
  // Team pit board tilted towards high chase cameras. Seven-segment race
  // numbers stay readable on the miniature without an atlas or texture load.
  const ox=-1.05,oz=-2.94
  block(dark,ox,.614,oz,.092,1.22,.089)
  block(rubber,ox,.09,oz,.7,.16,.79)
  const sign=new T.Object3D(),p=new T.Vector3()
  sign.position.set(ox,1.36,oz);sign.rotation.set(-.68,-halfPi,0,'YXZ');sign.updateMatrix()
  function plate(color,x,y,d,w,h,t){
    p.set(x,y,d).applyMatrix4(sign.matrix)
    block(color,p.x,p.y,p.z,w,h,t,-halfPi,-.68)
  }
  plate(paint,0,0,0,1.31,.91,.098)
  plate(dark,0,0,.054,1.18,.804,.022)
  plate(accent,0,.366,.069,1.13,.066,.014)
  const masks=[63,6,91,79,102,109,125,7,127,111]
  for(let i=0;i<2;i++){
    const mid=(i-.5)*.513,segments=masks[Number(number[i])]
    const points=[[0,1],[1,1],[1,-1],[0,-1],[-1,-1],[-1,1],[0,0]]
    for(let k=0;k<points.length;k++){
      if(!(segments&(1<<k)))continue
      const [x,y]=points[k]
      plate(white,mid+.151*x,(x?.136:.272)*y-.022,.074,x?.078:.296,x?.222:.075,.017)
    }
  }
  // Service trolley, drawer pulls, tool tray and four wheels.
  block(paint,1.03,.558,-.71,.791,.856,1.57)
  block(dark,1.03,1.016,-.71,.869,.097,1.65)
  for(let i=0;i<3;i++){
    block(dark,.623,.329+i*.223,-.71,.032,.18,1.36)
    block(foil,.597,.378+i*.223,-.71,.033,.034,.82)
  }
  for(const s of [-1,1])for(const e of [-1,1])
    block(rubber,1.03+s*.279,.119,-.71+e*.584,.163,.21,.184)
  block(accent,.93,1.124,-.98,.36,.129,.64)
  block(metal,1.06,1.105,-.35,.48,.066,.112,.24)
  for(const [x,z,n] of [[1.05,2.69,3],[.84,-2.71,2]]){
    for(let i=0;i<n;i++){
      part(tyre,rubber,x,.146+i*.247,z)
      part(tyre,i===n-1?accent:'#313b54',x,.197+i*.247,z,1.014,.164,1.014)
    }
    part(hub,metal,x,.033+n*.247,z)
    part(hub,dark,x,.058+n*.247,z,.73,1,.73)
  }
  for(const g of [box,tyre,hub])g.dispose()
  const geometry=mergeGeometries(parts,false)
  for(const g of parts)g.dispose()
  const material=new T.MeshLambertMaterial({vertexColors:true})
  const pads=new T.InstancedMesh(geometry,material,bays.length)
  pads.name='pit-service-areas'
  bays.forEach((bay,i)=>{
    unit.position.set(bay.x,bay.y,bay.z)
    unit.rotation.set(0,bay.heading,0)
    unit.scale.set(bay.depth,1,1);unit.updateMatrix()
    pads.setMatrixAt(i,unit.matrix)
  })
  pads.computeBoundingSphere()
  pads.castShadow=pads.receiveShadow=true
  return pads
}

export function createPitLane(circuit,venue){
  const bays=(venue.userData.pitBays||[]).map(g=>fitApron(circuit,g)).filter(Boolean)
  if(!bays.length)return null
  clearAprons(venue,bays)

  const root=new T.Group(),squad=new T.Group()
  root.name='pit-lane';squad.name='pit-crew';squad.visible=false
  root.add(squad)
  const actors=[]
  let hardware=null,vehicle=null,identity='',active=null
  let clock=0,sincePose=0,checkPaint=0,near=false

  function release(){
    for(const actor of actors){
      actor.root.removeFromParent()
      actor.dispose()
    }
    actors.length=0
    if(hardware){
      hardware.removeFromParent()
      hardware.geometry.dispose();hardware.material.dispose();hardware.dispose()
      hardware=null
    }
    active=null;squad.visible=false
  }
  function dress(model){
    vehicle=model
    const colors=teamColors(model)
    const suit=model.driverRig?.uniform
    const key=colors.paint+colors.accent+colors.foil+colors.number+(suit?suit.paint+suit.accent+suit.foil:'')
    if(key===identity)return
    release()
    hardware=serviceArea(bays,colors)
    root.add(hardware)
    const uniform=suit??teamUniform()
    for(let i=0;i<4;i++){
      const actor=createCharacter({...uniform,mechanic:true,simple:true})
      actor.root.name='pit-mechanic-'+i
      actor.root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
      squad.add(actor.root)
      actors.push(actor)
    }
    identity=key
  }
  function update(dt,drive,running,model,reduced=false){
    if(!model){root.visible=false;return}
    root.visible=true
    const step=Math.max(0,Math.min(.1,dt||0))
    checkPaint-=step
    if(vehicle!==model||checkPaint<=0){
      dress(model);checkPaint=.38
    }
    const motion=running&&!reduced
    if(motion){clock+=step;sincePose+=step}
    const meters=(drive.progress??drive.road?.progress??0)*circuit.length
    let nearest=null,ahead=Infinity
    // The camera shows more road ahead of the car than behind it. Select
    // by distance along the course, including the seam at the start line.
    for(const bay of bays){
      let delta=bay.meters-meters
      if(circuit.closed)delta-=Math.round(delta/circuit.length)*circuit.length
      if(delta>=-24&&delta<=49&&Math.abs(delta-12)<Math.abs(ahead-12)){
        ahead=delta;nearest=bay
      }
    }
    if(!nearest){
      active=null;squad.visible=false;return
    }
    const greet=ahead<19&&ahead>-13
    const changed=nearest!==active||near!==greet
    if(!changed&&(!motion||sincePose<1/24))return
    sincePose=0;near=greet;active=nearest
    squad.visible=true
    squad.position.set(active.x,active.y+.025,active.z)
    squad.rotation.y=active.heading
    const face=-halfPi-active.side*clamp(ahead*.082,-1,1)
    const crossing=reduced?1:1-smoothstep(ahead,9,24)
    const runner=crossing>0&&crossing<1
    const send=(i,x,z,yaw,action)=>{
      const actor=actors[i]
      actor.root.position.set(x*active.depth,0,z)
      actor.root.rotation.y=yaw
      actor.pose(action,clock+i*.413)
    }
    send(0,-1.134,-1.61,face,greet?'wave':'idle')
    send(1,-.185,-.58,halfPi,'tool')
    send(2,lerp(.96,-1.19,crossing),1.03,runner?-halfPi:face,runner?'run':greet?'wave':'idle')
    send(3,-.14,2.56,1.37,'tool')
  }
  return {root,update,dispose(){release();root.removeFromParent();vehicle=null;identity=''}}
}

