import * as T from 'three'

// The footprint is projected from the wheel pivots, not the bounds of a
// livery, spoiler or exhaust. +Z is the car's nose and the canvas bottom.
export function footprint(car,out,points){
  if(!car?.wheels||car.wheels.length!==4)return false
  for(const {pivot,s,front} of car.wheels){
    pivot.getWorldPosition(points[(front?0:2)+(s>0?1:0)])
  }
  const [fl,fr,rl,rr]=points
  const dx=(fl.x+fr.x-rl.x-rr.x)*.5,dz=(fl.z+fr.z-rl.z-rr.z)*.5
  const base=Math.hypot(dx,dz)
  const track=(Math.hypot(fl.x-fr.x,fl.z-fr.z)+Math.hypot(rl.x-rr.x,rl.z-rr.z))*.5
  if(!(track>.01&&base>.01))return false
  out.position.set((fl.x+fr.x+rl.x+rr.x)*.25,-.023,(fl.z+fr.z+rl.z+rr.z)*.25)
  out.rotation.y=Math.atan2(dx,dz)
  out.scale.set(track*2.65,1,base*2.42)
  return true
}

function deposit(canvas,key){
  let seed=113
  for(const ch of key)seed=Math.imul(seed,31)+ch.charCodeAt(0)
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const c=canvas.getContext('2d')
  c.clearRect(0,0,512,512)
  c.save();c.translate(256,256)
  function stain(x,z,w,h,opacity){
    c.save();c.translate(x,z);c.scale(w,h)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,'#48250e');g.addColorStop(.53,'#77421ba0');g.addColorStop(1,'#a7632600')
    c.globalAlpha=opacity;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  function drop(x,z,r){
    c.save();c.translate(x,z);c.rotate(random()*Math.PI)
    c.scale(r,r*(.45+.69*random()))
    c.globalAlpha=.42+.57*random()
    c.fillStyle=['#331c0f','#6b391c','#4f2c15','#a16e38'][Math.floor(random()*4)]
    c.beginPath()
    for(let i=0;i<9;i++){
      const a=i*.698132,size=.56+random()*.66
      c.lineTo(Math.sin(a)*size,Math.cos(a)*size)
    }
    c.closePath();c.fill();c.restore()
  }
  stain(0,0,165,196,.42)
  for(const side of [-1,1])for(const axle of [-1,1]){
    const x=side*256/2.65,z=axle*256/2.42
    stain(x,z,68,93,.73)
    // Incomplete tread impressions in the drips behind each contact.
    for(let n=0;n<13;n++)for(const half of [-1,1]){
      if(random()<.21)continue
      c.save()
      c.translate(x+half*5,z+13-n*6)
      c.rotate(-half*.36)
      c.globalAlpha=(.22+random()*.45)*(1-n/16);c.fillStyle='#452612'
      c.fillRect(-4.3,-1.55,8.6,3.1);c.restore()
    }
    for(let i=0;i<13;i++){
      const a=random()*Math.PI*2,d=14+random()*69
      const px=x+Math.cos(a)*d+side*10,pz=z+Math.sin(a)*d*1.13-8
      const r=2+random()*7
      stain(px,pz,r*2.6,r*1.8,.36);drop(px,pz,r)
      for(let j=0;j<12;j++){
        const b=random()*6.2832,k=random()**2*32+4
        drop(px+k*Math.cos(b),pz+k*Math.sin(b),.7+random()**2*2.9)
      }
    }
    for(let i=0;i<88;i++){
      const a=random()*6.2832,d=22+random()*102
      drop(x+Math.cos(a)*d,z+Math.sin(a)*d,.62+random()**3*2.46)
    }
  }
  c.restore()
}

// One reusable transparent floor decal. It belongs to the hall depth pass
// and never reaches the cars, the shadow map or an on-track shot.
export function floorDirt(stage){
  let mesh,canvas,texture,lastKey,lastValue,lastNight
  const points=Array.from({length:4},()=>new T.Vector3())
  const last=new T.Matrix4()
  function hide(){
    if(!mesh?.visible)return false
    mesh.visible=false
    return true
  }
  function update(car,amount,night){
    if(!car||!(amount>0))return hide()
    if(!mesh){
      canvas=document.createElement('canvas');canvas.width=canvas.height=512
      texture=new T.CanvasTexture(canvas)
      texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
      const material=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,
        polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
      mesh=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),material)
      mesh.name='Barro del coche en el suelo';mesh.renderOrder=-3;mesh.visible=false
      stage.add(mesh)
    }
    if(!footprint(car,mesh,points))return hide()
    mesh.updateMatrix()
    const key=car.root.userData.vehicleId||car.opt.id
    const changed=!mesh.visible||key!==lastKey||amount!==lastValue||night!==lastNight||!mesh.matrix.equals(last)
    if(!changed)return false
    if(key!==lastKey){
      deposit(canvas,key);texture.needsUpdate=true;lastKey=key
    }
    mesh.visible=true;last.copy(mesh.matrix);lastValue=amount;lastNight=night
    mesh.material.opacity=.94*Math.sqrt(Math.min(1,amount))
    mesh.material.color.set(night?0x8e92bc:0xffffff)
    return true
  }
  function dispose(){
    mesh?.removeFromParent();mesh?.geometry.dispose();mesh?.material.dispose();texture?.dispose()
  }
  return {update,dispose}
}
