import * as T from 'three'

// One set of procedural maps per damaged player, independent of livery UVs.
// Reuse the same fracture pattern when the second hit breaks the centre.
function maps(){
 let seed=873
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 function texture(W,H,paint){
   const el=document.createElement('canvas');el.width=W;el.height=H
   const ctx=el.getContext?.('2d')
   if(!ctx?.createRadialGradient)return null
   // Transparent gutters prevent clamped UVs streaking across adjacent panels.
   ctx.beginPath();ctx.rect(5,5,W-10,H-10);ctx.clip()
   paint(ctx,W,H)
   const tex=new T.CanvasTexture(el);tex.flipY=false;tex.anisotropy=4;return tex
 }
 function scratches(ctx,W,H){
   ctx.translate(256,128);ctx.rotate(-.16)
   for(let i=0;i<82;i++){
    let x=(rand()-.5)*161,y=(rand()+rand()-1)*80,len=12+rand()**2*118,h=1+rand()**4*8
    ctx.beginPath();ctx.moveTo(x-len,y)
    for(let k=0;k<=9;k++)ctx.lineTo(x-len+len*k*.15,y-h*(.12+rand()*.84))
    for(let k=9;k>=0;k--)ctx.lineTo(x-len+len*k*.15,y+h*rand()*.4)
    ctx.closePath();ctx.fillStyle=['#151c2d','#718096','#344052','#bcc3ca','#252831'][i%5];ctx.fill()
    ctx.strokeStyle='#e7e9efaa';ctx.lineWidth=.94;ctx.stroke()
   }
   for(let i=0;i<440;i++){
     let r=rand()**3*5+.6;ctx.fillStyle=i%3?'#1e2b38':'#eeeeef'
     ctx.fillRect((rand()+rand()-1)*214,(rand()+rand()-1)*110,r*1.6,r)
   }
 }
 function pane(ctx,W,H,broken){
   ctx.translate(512,192)
   const rays=[]
   function stroke(x,y,a,b,w){
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle='#09182bfa';ctx.lineWidth=w*3.25;ctx.stroke()
     ctx.strokeStyle='#dbfaff';ctx.lineWidth=w*1.72;ctx.stroke()
   }
   for(let k=0;k<14;k++){
     const a=(k+.35*rand())*Math.PI/7,d=(k%3?206:527)*(rand()*.6+.56),pts=[[0,0]]
     let x=0,y=0
     for(let i=1;i<=13;i++){
       let r=d*i/13,A=a+(rand()-.5)*.136,X=Math.cos(A)*r,Y=Math.sin(A)*r*.77
       stroke(x,y,X,Y,(1-i/18)*(k%3?2.45:3.8))
       if(rand()>.74)stroke(X,Y,X+25*Math.cos(A+.71),Y+18*Math.sin(A+.71),1.3)
       pts.push([X,Y]);x=X;y=Y
     }
     rays.push(pts)
   }
   for(let k=0;k<14;k++)for(let r=1;r<9;r++)if(rand()<.53)
     stroke(...rays[k][r],...rays[(k+1)%14][r],1.45)
   if(broken){
    ctx.beginPath()
    for(let k=0;k<31;k++){const a=k*Math.PI*2/31,r=62+rand()*71;ctx.lineTo(Math.cos(a)*r*1.26,Math.sin(a)*r*.91+13)}
    ctx.closePath();ctx.fillStyle='#0a111f';ctx.fill();ctx.strokeStyle='#b9daef';ctx.lineWidth=6;ctx.stroke()
    ctx.clip();ctx.beginPath();ctx.moveTo(-145,66);ctx.lineTo(22,-6);ctx.lineTo(115,43);ctx.lineTo(120,186);ctx.lineTo(-170,186);ctx.fillStyle='#19283c';ctx.fill()
    ctx.fillStyle='#263a4d';ctx.fillRect(-104,-18,100,64)
    ctx.fillStyle='#0a1322';ctx.fillRect(-101,-14,96,59)
    ctx.strokeStyle='#718fa1';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-145,73);ctx.lineTo(114,-47);ctx.stroke()
   }
 }

 const paint=texture(512,256,scratches),start=seed
 const first=texture(1024,384,pane)
 seed=start
 const broken=texture(1024,384,(g,w,h)=>pane(g,w,h,true))
 const mist=texture(128,128,(g)=>{
   for(let i=0;i<67;i++){
    const a=rand()*6.28,d=rand()*41,r=7+rand()*17,x=64+Math.sin(a)*d,y=64+Math.cos(a)*d
    const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'rgba(255,255,255,.44)');grad.addColorStop(1,'rgba(255,255,255,0)')
    g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r)
   }
 })
 if(!mist)return
 const cloud=Array.from({length:14},(_,i)=>{
   const obj=new T.Sprite(new T.SpriteMaterial({map:mist,color:i%3===0?0x998e88:0xe0d7cd,depthWrite:false,transparent:true,toneMapped:false}))
   obj.name="Polvo de impacto";obj.visible=false;return {obj,dx:(rand()-.38)*3.2,dz:(rand()-.59)*2.2,dy:rand()*1.7,r:rand()*1.3+.95,spin:rand()*4}
 })

 return {paint,first,broken,mist,cloud}
}

// Project onto the real, already dented triangles. Skip faces removed with
// a detachable component. Never edit shared paint, glass or ghost materials.
function project(body,meshes,center,side,radius,map,name){
 const xyz=[],uv=[],p=new T.Vector3(),matrix=new T.Matrix4()
 const inverse=body.matrixWorld.clone().invert()
 const along=side?'z':'x',depth=side?'x':'z'
 for(const mesh of meshes){
   const {index,attributes:{position}}=mesh.geometry
   matrix.multiplyMatrices(inverse,mesh.matrixWorld)
   for(let i=0,n=index?.count??position.count;i<n;i+=3){
     if(index&&index.getX(i)===index.getX(i+1))continue
     const start=xyz.length
     let near=false
     for(let j=i;j<i+3;j++){
       p.fromBufferAttribute(position,index?index.getX(j):j).applyMatrix4(matrix)
       const dz=p[depth]-center[depth],dx=p[along]-center[along],dy=p.y-center.y
       if(Math.abs(dz)<.48&&Math.abs(dx)<radius*.55&&Math.abs(dy)<radius*.34)near=true
       xyz.push(p.x,p.y,p.z)
       uv.push(.5+(dx+dz*.23)/radius,.5-dy/(radius*.48))
     }
     if(!near){xyz.length=start;uv.length-=6}
   }
 }
 if(!xyz.length)return
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const material=new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,
   depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 material.forceSinglePass=true
 const mark=new T.Mesh(geometry,material)
 mark.name=name;mark.renderOrder=6;mark.userData.impactMark=true
 body.add(mark)
 return mark
}

function remove(mark){
 mark.removeFromParent();mark.geometry.dispose();mark.material.dispose()
}

export function impactMarks(scene,model){
 const body=model.bodyRig,materials=model.materials
 const zones=new Map()
 let atlas,age=1,force
 const origin=new T.Vector3(),normal=new T.Vector3()
 function hit(point,inward,power,side,width,length,parked=false){
   if(power<.3)return
   const zone=side?(point.x>0?'right':'left'):(point.z>0?'front':'rear')
   const prior=zones.get(zone)
   const level=Math.min(1,(prior?.level??0)+power*.83)
   const paint=[],windows=[]
   const {h,base}=model.serviceCar.opt
   const target=point.clone()
   target.y=base+(h-base)*.78
   if(side)target.z=T.MathUtils.clamp(point.z,-length*.34,length*.25)
   else {target.x*=.57;target.z=length*(point.z>0?.37:-.55)}
   const inverse=body.matrixWorld.clone().invert(),matrix=new T.Matrix4(),p=new T.Vector3()
   let nearest=.85**2,center
   body.traverse(mesh=>{
     if(!mesh.isMesh||mesh.userData.impactMark)return
     if(mesh.material===materials.Esmalte||mesh.material===materials.paint)paint.push(mesh)
     if(mesh.material!==materials.Cristal&&mesh.material!==model.driverGlass)return
     windows.push(mesh)
     if(power<.45)return
     matrix.multiplyMatrices(inverse,mesh.matrixWorld)
     const pos=mesh.geometry.attributes.position
     for(let i=0;i<pos.count;i++){
       p.fromBufferAttribute(pos,i).applyMatrix4(matrix)
       if(side?Math.sign(point.x)*p.x<.61*width:Math.sign(point.z)*p.z<.12*length||Math.abs(p.x)>.69*width)continue
       const d=p.distanceToSquared(target)
       if(d<nearest){nearest=d;center=p.clone()}
     }
   })
   const broken=prior?.broken||!!(prior?.center&&center&&power>=.6)
   const release=broken&&!prior?.broken
   center=prior?.center??center
   const entry={level,center,broken,marks:[]}
   zones.set(zone,entry)
   if(typeof document!=='undefined'&&document.createElement)atlas??=maps()
   if(atlas){
     prior?.marks.forEach(remove)
     const scratch=project(body,paint,point,side,.82+level*.82,atlas.paint,'Pintura rozada')
     if(scratch)entry.marks.push(scratch)
     if(center){
       const cracks=project(body,windows,center,side,1.56,broken?atlas.broken:atlas.first,broken?'Luna rota':'Luna agrietada')
       if(cracks)entry.marks.push(cracks)
     }
     if(parked)return
     origin.copy(point).applyMatrix4(body.matrixWorld)
     normal.copy(inward).transformDirection(body.matrixWorld)
     age=0;force=power
     for(const {obj} of atlas.cloud)scene.add(obj)
     update(0)
   }
   if(release)return center.clone().applyMatrix4(body.matrixWorld)
 }
 function update(dt){
   if(!atlas||age>=.74)return
   age+=dt
   const f=1-Math.exp(-4*age)
   for(const {obj,dx,dy,dz,r,spin} of atlas.cloud){
     if(age>=.74){obj.removeFromParent();continue}
     obj.visible=true
     obj.position.copy(origin).addScaledVector(normal,-.49*f)
     obj.position.x+=dx*f*.73;obj.position.y+=dy*f*.65;obj.position.z+=dz*f*.75
     obj.scale.setScalar((.28+f*1.51)*r*(.5+.5*force))
     obj.material.opacity=.25*force*Math.pow(1-age/.74,2.12)
     obj.material.rotation=spin*(1+age*.6)
   }
 }
 function reset(){
   for(const entry of zones.values())entry.marks.forEach(remove)
   zones.clear()
   if(!atlas)return
   for(const {obj} of atlas.cloud){obj.removeFromParent();obj.material.dispose()}
   for(const key of ['paint','first','broken','mist'])atlas[key].dispose()
   atlas=null;age=1
 }
 return {hit,update,reset}
}
