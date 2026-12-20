import * as T from 'three'

// The footprint is projected from the wheel pivots, not the bounds of a
// livery, spoiler or exhaust. +Z is the car's nose and the canvas bottom.
export function footprint(car,out,points){
  const tri=car?.opt?.tricycle
  if(!car?.wheels||car.wheels.length!==(tri?3:4))return false
  for(const {pivot,s,front} of car.wheels){
    if(tri&&front)pivot.getWorldPosition(points[0])
    else pivot.getWorldPosition(points[(front?0:2)+(s>0?1:0)])
  }
  const [fl,fr,rl,rr]=points
  if(tri)fr.copy(fl)
  const dx=(fl.x+fr.x-rl.x-rr.x)*.5,dz=(fl.z+fr.z-rl.z-rr.z)*.5
  const base=Math.hypot(dx,dz)
  const rear=Math.hypot(rl.x-rr.x,rl.z-rr.z)
  const track=tri?rear:(Math.hypot(fl.x-fr.x,fl.z-fr.z)+rear)*.5
  if(!(track>.01&&base>.01))return false
  out.position.set((fl.x+fr.x+rl.x+rr.x)*.25,-.023,(fl.z+fr.z+rl.z+rr.z)*.25)
  out.rotation.y=Math.atan2(dx,dz)
  out.scale.set(track*2.65,1,base*2.42)
  return true
}

function deposit(canvas,key,winter,tri){
  let seed=113
  for(const ch of key)seed=Math.imul(seed,31)+ch.charCodeAt(0)
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const c=canvas.getContext('2d')
  c.clearRect(0,0,512,512)
  c.save();c.translate(256,256)
  function stain(x,z,w,h,opacity){
    c.save();c.translate(x,z);c.scale(w,h)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,winter?'#385270':'#48250e')
    g.addColorStop(.53,winter?'#82accc9c':'#77421ba0')
    g.addColorStop(1,winter?'#acdcff00':'#a7632600')
    c.globalAlpha=opacity;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  function drop(x,z,r){
    c.save();c.translate(x,z);c.rotate(random()*Math.PI)
    c.scale(r,r*(.45+.69*random()))
    c.globalAlpha=.42+.57*random()
    c.fillStyle=(winter?['#afc6df','#dcefff','#f5ffff','#759cc7']:['#331c0f','#6b391c','#4f2c15','#a16e38'])[Math.floor(random()*4)]
    c.beginPath()
    for(let i=0;i<9;i++){
      const a=i*.698132,size=.56+random()*.66
      c.lineTo(Math.sin(a)*size,Math.cos(a)*size)
    }
    c.closePath();c.fill();c.restore()
  }
  stain(0,0,165,196,.42)
  const marks=tri?[[-1,-1],[1,-1],[0,1]]:[[-1,-1],[-1,1],[1,-1],[1,1]]
  for(const [side,axle] of marks){
    const x=side*256/2.65,z=axle*256/2.42
    stain(x,z,68,93,.73)
    // Incomplete tread impressions in the drips behind each contact.
    for(let n=0;n<13;n++)for(const half of [-1,1]){
      if(random()<.21)continue
      c.save()
      c.translate(x+half*5,z+13-n*6)
      c.rotate(-half*.36)
      c.globalAlpha=(.22+random()*.45)*(1-n/16);c.fillStyle=winter?'#c8e1fa':'#452612'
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

// The runoff travels past the tyres and clears the decal from the centre
// out. The 512px mud map stays resident for the complete animation.
const runoff=`
  if(uRinse>0.){
    vec2 p=vMapUv*2.-1.;
    float t=uRinse;
    float ripples=sin(p.x*37.+sin(p.y*13.)+t*4.)*cos(p.y*34.-t*3.);
    float edge=.048*ripples+.063*sin(p.x*16.+p.y*7.+t*2.)+.029*cos(56.*p.x+13.*p.y);
    vec2 tyres=abs(p)-vec2(.38,.41);
    if(uFork&&p.y<0.)tyres.x=p.x;
    float d=.42*length(p)+.73*length(tyres*vec2(1.,.81))+edge;
    float front=1.29*smoothstep(1.38,4.47,t);
    float behind=front-d;
    float border=1.-smoothstep(.81,.98,max(abs(p.x),abs(p.y)));
    float pool=smoothstep(-.21,.05,behind)*border*(1.-smoothstep(3.5,4.42,t));
    float crest=(1.-smoothstep(.028,.135,abs(behind)))*border*smoothstep(1.62,2.1,t);
    float removal=smoothstep(-.04,.13,behind);
    float film=pool*(.29+.13*ripples)+crest*(.43+.28*ripples);
    vec3 foam=mix(vec3(.054,.13,.17),vec3(1.,1.02,1.07),crest*.86);
    float mud=diffuseColor.a*(1.-removal)*(1.-film);
    diffuseColor=vec4((diffuseColor.rgb*mud+foam*film)/max(.001,mud+film),mud+film);
  }
`

// One reusable transparent floor decal. It belongs to the hall depth pass
// and never reaches the cars, the shadow map or an on-track shot.
export function floorDirt(stage){
  let mesh,canvas,texture,lastKey,lastValue,lastNight
  const rinse={value:0},fork={value:false}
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
      material.onBeforeCompile=shader=>{
        shader.uniforms.uRinse=rinse;shader.uniforms.uFork=fork
        shader.fragmentShader='uniform float uRinse; uniform bool uFork;\n'+shader.fragmentShader.replace(
          '#include <map_fragment>','#include <map_fragment>'+runoff)
      }
      mesh=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),material)
      mesh.name='Barro del coche en el suelo';mesh.renderOrder=-3;mesh.visible=false
      stage.add(mesh)
    }
    if(!footprint(car,mesh,points))return hide()
    mesh.updateMatrix()
    // Keep the meltwater colour through the rinse, while the body clears first.
    const id=car.root.userData.vehicleId||car.opt.id
    const time=car.washTime?.value||0
    const winter=time>0?lastKey===id+'-snow':car.powder?.value>amount*.5
    const key=winter?id+'-snow':id
    const t=time>1.38?Math.round(time*30)/30:0
    const changed=rinse.value!==t||!mesh.visible||key!==lastKey||amount!==lastValue||night!==lastNight||!mesh.matrix.equals(last)
    if(!changed)return false
    if(key!==lastKey){
      fork.value=!!car.opt.tricycle
      deposit(canvas,key,winter,fork.value);texture.needsUpdate=true;lastKey=key
    }
    rinse.value=t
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
