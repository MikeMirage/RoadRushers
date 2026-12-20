// The orange truck is already present in each approved background. These three
// orthographic miniatures share scale, contact, direction and light per shot.
import * as T from 'three'
import {buildCar} from '../p2/cars.js'
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.setSize(780,1688)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,390/844,10,4000)
camera.position.set(0,1262,-458)
camera.up.set(0,0,1)
camera.lookAt(0,0,0);camera.updateMatrixWorld()
const ray=new T.Raycaster(),bed=new T.Plane(new T.Vector3(0,1,0),0)
const place=(x,y)=>{
 ray.setFromCamera(new T.Vector2(x/195-1,1-y/422),camera)
 return ray.ray.intersectPlane(bed,new T.Vector3())
}
const key=new T.DirectionalLight(0xffe4ca,3.6)
key.castShadow=true
Object.assign(key.shadow.camera,{top:426,bottom:-426,right:426,left:-426,near:5,far:3500})
key.shadow.camera.updateProjectionMatrix()
key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00018;key.shadow.normalBias=.58
const env=new T.HemisphereLight(0xfff9f5,0xad8a92,1.88)
const plane=new T.Mesh(new T.PlaneGeometry(1200,1200),new T.ShadowMaterial({color:0x231634,opacity:.55}))
plane.rotation.x=-Math.PI/2
plane.receiveShadow=true
scene.add(key,plane,env)
const cars=['stratos','velo','apex'].map(id=>{
 const {root,materials}=buildCar(id)
 root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})
 for(const m of [materials.Esmalte,materials.Franjas]){m.emissive.copy(m.color);m.emissiveIntensity=.26}
 scene.add(root)
 return root
})
const radial=document.createElement('canvas')
radial.width=radial.height=128
const ctx=radial.getContext('2d'),r=ctx.createRadialGradient(64,64,0,64,64,64)
r.addColorStop(0,'white');r.addColorStop(.38,'rgba(255,255,255,.86)');r.addColorStop(1,'rgba(255,255,255,0)')
ctx.fillStyle=r;ctx.fillRect(0,0,128,128)
const soft=new T.CanvasTexture(radial)
const pads=cars.map(()=>{
 const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:soft,transparent:true,opacity:.72,color:0x140e26,depthWrite:false}))
 mesh.rotation.x=-Math.PI/2;scene.add(mesh);return mesh
})
const mist=Array.from({length:72},()=>{
 const sprite=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,depthWrite:false}))
 scene.add(sprite);return sprite
})
// screen positions in the 390 x 844 play area; yaws in degrees.
const turns={
 sahara:  [74,1, [[305,249,34],[189,338,13],[246,398,-5]], [[186,338,12],[257,556,-5],[149,648,-4]]],
 norway:  [59,1, [[303,266,34],[206,329,24],[218,402,2]], [[187,375,12],[252,573,-8],[173,649,-13]]],
 reunion: [61,1, [[305,264,44],[212,346,16],[146,430,3]], [[192,360,17],[261,560,0],[149,651,-9]]],
 woodland:[66,-1,[[216,216,-16],[145,307,11],[214,412,-8]],[[174,348,0],[248,554,2],[154,636,9]]],
 grandprix:[62,-1,[[310,277,44],[197,354,24],[222,409,-5]],[[196,358,26],[257,555,-9],[161,632,-8]]],
 amalfi:  [60,-1,[[303,222,35],[187,318,20],[229,418,-1]],[[178,370,14],[244,559,-8],[154,629,-6]]],
 tokyo:   [60,-1,[[317,268,39],[194,336,17],[228,410,-5]],[[180,354,9],[265,554,-8],[152,630,-9]]],
 bund:    [75,-1,[[305,268,46],[197,338,25],[230,400,1]],[[191,363,16],[260,559,0],[142,650,0]]],
 pyrenees:[62,1, [[314,265,43],[192,353,18],[220,409,-7]],[[191,361,15],[258,563,-4],[158,639,-5]]]
}
window.paintGrid=(id,role)=>{
 const [height,dir,a,b]=turns[id],night=id==='tokyo'||id==='bund',snow=id==='norway'
 const sun={
 sahara:[622,907,791],norway:[687,1243,399],reunion:[542,1127,565],woodland:[-601,855,816],
 grandprix:[-708,980,540],amalfi:[-522,1140,505],tokyo:[-362,1160,446],bund:[-363,1060,504],pyrenees:[570,920,407]}
 key.position.fromArray(sun[id])
 key.color.setHex(night?0xf9bafe:snow?0xfff4da:0xffe4b6)
 env.color.setHex(night?0x9deaff:0xe5ecff)
 key.intensity=night?2.53:3.84;env.intensity=night?1.95:2.06
 plane.material.opacity=night?.36:snow?.41:id==='sahara'?.82:id==='reunion'?.64:.68
 const dust=id==='sahara'||snow||id==='reunion'
 mist.forEach(s=>s.visible=false)
 ;(role===1?a:b).forEach(([x,y,deg],i)=>{
 const o=cars[i],s=height/4.18,point=place(x,y)
 const ang=-deg*Math.PI/180
 o.scale.setScalar(s)
 o.position.set(point.x,.45,point.z-.245*s)
 o.rotation.y=ang-Math.atan2(point.x,1520)*.23
 const sh=pads[i]
 sh.position.set(o.position.x,.15,o.position.z);sh.rotation.set(-Math.PI/2,ang,0,'YXZ')
 sh.scale.set(s*3.34,s*5.46,1)
 if(dust||night)for(let j=0;j<24;j++){
  const item=mist[i*24+j],w=j/24,side=j%2===0?1:-1
  const d=(night?1:-1)*s*(1.85+w*(night?3:4))
  const t=s*(side*.61+Math.cos(j*17+i*7)*w*.74)
  item.position.set(o.position.x+Math.sin(ang)*d+Math.cos(ang)*t,1.8,o.position.z+Math.cos(ang)*d-Math.sin(ang)*t)
  item.material.color.setHex(night?0xffda97:snow?0xd2e8ff:id==='reunion'?0x783d23:0xffc36c)
  item.material.opacity=(1-w*w)*(night?.087:snow?.32:id==='reunion'?.45:.38)
  item.visible=true
  const size=s*(night?1.8+w*2:id==='reunion'?.11+.28*Math.sin(i+j)**2:.83+1.7*w)
  item.scale.set(size,size,1)
 }
 })
 renderer.render(scene,camera)
 return renderer.domElement.toDataURL()
}

