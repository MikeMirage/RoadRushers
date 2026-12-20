import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

// Workshop equipment only. A borrowed award body must obey its slot's rule.
// Performance, original induction and Club levels are independent of this list.
const factoryEngines=new Set([
  'midori','viper','rosso','enduro','volt',
  'miura','cuneo','testa','vector',
  'woking','stern','jag','nord',
  'tridente','p1','spyder','zen','siete','yang','neyo','cyber','ingol-q','sangue',
  'jade-y','zeta-7x','neyo-el','avatar-11',
  'flecha88','corsa04','kurz17','marano49',
  'prisma74','onix-h','axol','pipo',
  'molsheim','modena','veneno','alsace16','zeta-c','iska','serpe'
])
export const allowsPart=(id,key,slot=id)=>
  (key!=='engine'&&key!=='turbo')||(!factoryEngines.has(id)&&!factoryEngines.has(slot))

export const powerLabels={
  engine:['De serie','Tomas gemelas','Ram Air','V8 expuesto'],
  turbo:['De serie','Turbo simple','Biturbo','Turbo de pista'],
  exhaust:['De serie','Titanio','Doble salida','Cuatro salidas'],
  flame:['Clásico','Azul','Violeta','Fucsia','Lima','Turquesa','Rojo','Arcoíris'],
  neon:['Apagado','Azul hielo','Fucsia','Lima','Ámbar','Violeta','Arcoíris']
}

// sRGB colours for the bright core, visible tongue and outer plume.
// The first profile reproduces the original linear shader constants exactly.
const flameRamps=[
  ['#fffbda','#ff8122','#fc410a'],
  ['#abf6ff','#008aff','#1712f8'],
  ['#e5caff','#a333ff','#4c02ef'],
  ['#ffd3f5','#ff008e','#be0058'],
  ['#f2ffad','#98ff04','#15d900'],
  ['#bdfff6','#00efc9','#008984'],
  ['#ffb4a1','#ff1616','#ba0006'],
]
export const flameSwatches=[
  ...flameRamps.map(([core,hue,tip])=>'linear-gradient(135deg,'+core+','+hue+' 49%,'+tip+')'),
  'linear-gradient(135deg,#ff5a31,#fcc331,#83ff21,#00eebd,#3571ff,#d251ff,#ff2386)'
]

function flamePalette(index){
  if(!index)return {
    base:new T.Color(.11,.5,1),core:new T.Color(1,.97,.65),
    root:new T.Color(.065,.12,1),tip:new T.Color(1,.089,.004),
    lift:new T.Color(1,.21,.008),spill:new T.Color(1,.21,.036),
    ember:new T.Color(1,.91,.21),tail:new T.Color(1,.041,.003)
  }
  const [white,hot,dark]=(flameRamps[index]||flameRamps[0]).map(c=>new T.Color(c))
  return {
    base:hot.clone().lerp(white,.21),core:white,root:dark,tip:hot,
    lift:hot.clone().lerp(dark,.36),spill:hot.clone().lerp(dark,.15),
    ember:white,tail:dark
  }
}

const PI=Math.PI,TAU=PI*2,sides=[-1,1]
const {clamp,lerp,smoothstep}=T.MathUtils
const number=n=>Number.isFinite(n)?n:0
const level=(kit,key)=>clamp(Math.round(number(kit?.[key])),0,powerLabels[key].length-1)
const colors=[0,0x00caff,0xff158b,0x93ff06,0xff6702,0x9741ff,0x00ffdd]
// Three small depth-tested quads in one transparent pass. Bind each to
// an actual lens vertex, so the glow follows suspension and collision dents.
// The rival fleet uses just the emissive geometry in its existing instances.
function withStopLamps(car,power){
  const {body,materials,stops}=car
  let corners,repeater
  body.traverse(o=>{
    if(o.material===materials.Pilotos)corners=o.geometry.attributes.position
    if(o.material===materials.FrenoAlto)repeater=o.geometry.attributes.position
  })
  if(!corners||!repeater||!stops?.length)return power
  // Keep real, non-degenerate quads for mesh inspection and deformation.
  // The shader pivots each one around its optical centre to face the camera.
  const half=.03
  const position=new T.BufferAttribute(new Float32Array(stops.length*12),3)
  const uv=[],indices=[],nearby=[],v=new T.Vector3()
  for(const [i,location] of stops.entries()){
    const target=new T.Vector3(...location)
    const glass=i===2?repeater:corners
    let best=Infinity,index=0
    for(let j=0;j<glass.count;j++){
      const d=v.fromBufferAttribute(glass,j).distanceToSquared(target)
      if(d<best){index=j;best=d}
    }
    nearby.push({glass,index,delta:target.sub(v.fromBufferAttribute(glass,index))})
    const k=i*4
    uv.push(-1,-1,1,-1,1,1,-1,1)
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',position)
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  const level={value:0}
  const mat=new T.ShaderMaterial({
    transparent:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    uniforms:{level},
    vertexShader:`
      varying vec2 lens;
      varying float face;
      void main(){
        vec4 p=modelViewMatrix*vec4(position-vec3(uv*${half},0.),1.);
        float scale=length(modelViewMatrix[0].xyz);
        vec3 eye=isOrthographic?vec3(0.,0.,1.):normalize(-p.xyz);
        float facing=dot(eye,-modelViewMatrix[2].xyz)/scale;
        float upper=max(0.,dot(eye,modelViewMatrix[1].xyz)/scale);
        face=smoothstep(-.16,.48,facing+upper*.47);
        bool central=abs(position.x)<.25;
        vec2 radius=central?vec2(.48,.19):vec2(.51,.4);
        p.xy+=uv*radius*scale;
        p.z+=.042*scale;
        gl_Position=projectionMatrix*p;
        lens=uv;
      }`,
    fragmentShader:`
      uniform float level;
      varying vec2 lens;
      varying float face;
      void main(){
        float r2=dot(lens,lens);
        float bloom=exp(-5.8*r2);
        float core=exp(-23.*r2);
        float line=exp(-3.8*lens.x*lens.x-95.*lens.y*lens.y);
        vec3 color=vec3(1.,.047,.032)*bloom+vec3(.63,.18,.095)*(core+.37*line);
        gl_FragColor=vec4(color,level*face*(1.-smoothstep(.7,1.,r2)));
      }`
  })
  const glow=new T.Mesh(geometry,mat)
  glow.name='Halo de frenada';glow.visible=false;glow.renderOrder=5;glow.frustumCulled=false
  body.add(glow)
  let cornerVersion=-1,repeaterVersion=-1
  function track(){
    if(cornerVersion===corners.version&&repeaterVersion===repeater.version)return
    cornerVersion=corners.version
    repeaterVersion=repeater.version
    for(const [i,{glass,index,delta}] of nearby.entries()){
      v.fromBufferAttribute(glass,index).add(delta)
      for(let j=0;j<4;j++){
        const k=i*4+j
        position.setXYZ(k,v.x+uv[k*2]*half,v.y+uv[k*2+1]*half,v.z)
      }
    }
    position.needsUpdate=true
  }
  track()
  geometry.computeVertexNormals()
  glow.onBeforeRender=()=>{level.value=Math.min(.81,materials.Pilotos.emissiveIntensity*.294)}
  return {
    update(state={}){
      glow.visible=!!state.brake
      if(glow.visible)track()
      return power.update(state)
    },
    dispose(){
      glow.removeFromParent();geometry.dispose();mat.dispose();power.dispose()
    }
  }
}


// Static components live in the same deformation frame and share the same
// paint, metal and stripe materials as the original body. Only mechanical
// pivots survive the body batch. Translucent effects are attached afterwards.
export function installPower(car,kit={}){
  const engine=allowsPart(car.opt.id,'engine')?level(kit,'engine'):0
  const turbo=allowsPart(car.opt.id,'turbo')?level(kit,'turbo'):0
  const exhaust=level(kit,'exhaust'),neon=level(kit,'neon'),flame=level(kit,'flame')

  const {body,root,opt,materials:m,loose}=car
  const anchors=[],outlets=[],fans=[],valves=[]
  const truck=opt.id==='raptor',road=opt.id==='velo',hf=opt.id==='stratos'
  const front=opt.shell?opt.nose:opt.id==='c992'?2.242:truck?2.29:road?1.946:hf?2.05:2.04
  const rear=opt.shell?opt.back:opt.id==='c992'?-2.218:truck?-2.305:road?-1.895:-2
  const paint=m.Esmalte,trim=m.Franjas,alloy=m.Aluminio,gunmetal=m.Discos
  const dark=m.Grafito,black=m.Interior,red=m.Bermellon

  function frame(parent,name,x,y,z,move=false){
    const g=new T.Group()
    g.name=name;g.position.set(x,y,z);parent.add(g)
    if(move)anchors.push(g)
    return g
  }
  function mesh(p,name,m,g,x=0,y=0,z=0){
    // The rigid-body merger expects indexed position, normal and UV data.
    const obj=new T.Mesh(g.index?g:mergeVertices(g),m)
    if(g!==obj.geometry)g.dispose()
    obj.name=name;obj.position.set(x,y,z);obj.castShadow=obj.receiveShadow=true
    p.add(obj);return obj
  }
  function box(p,name,m,x,y,z,w,h,d,r=0){
    const g=r>0?new RoundedBoxGeometry(w,h,d,1,Math.min(.48*Math.min(w,h,d),r)):
      new T.BoxGeometry(w,h,d)
    return mesh(p,name,m,g,x,y,z)
  }
  function disc(p,name,m,x,y,z,r,d,n=24){
    const g=new T.CylinderGeometry(r,r,d,n)
    g.rotateX(PI/2)
    return mesh(p,name,m,g,x,y,z)
  }
  function ring(p,name,m,x,y,z,r,t,segments=28){
    return mesh(p,name,m,new T.TorusGeometry(r,t,8,segments),x,y,z)
  }
  function tube(p,name,m,path,r){
    const curve=new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v)))
    return mesh(p,name,m,new T.TubeGeometry(curve,Math.max(8,path.length*3),r,10,false))
  }
  function remove(node){
    node.removeFromParent()
    node.traverse(o=>o.geometry?.dispose())
    const i=loose.indexOf(node)
    if(i!==-1)loose.splice(i,1)
  }
  function led(name,color){
    const mat=new T.MeshStandardMaterial({color:0x242337,emissive:color,roughness:.4,metalness:.22})
    mat.name=name;m[name]=mat
    return mat
  }
  const pressure=turbo?led('Presión',0x38c9ff):null
  const rails=neon?led('Neón',colors[neon]):null
  if(engine)bonnet()
  if(turbo)compressors()
  if(engine&&opt.id==='charger')for(const o of [...body.children]){
    if(['Compresor original','Admisión original','Boca original','Mariposa original'].includes(o.name))remove(o)
  }
  if(exhaust)tailpipes()
  else {
    // Capture stock outlets before material batching. The truck's muffler
    // sits below the bumper, the roadster vents on both sides.
    if(truck){
      disc(body,'Embellecedor',alloy,.68,.245,rear-.049,.076,.277,16)
      disc(body,'Cola de escape',black,.68,.245,rear-.19,.059,.008,16)
    }
    body.updateWorldMatrix(true,true)
    const inv=body.matrixWorld.clone().invert()
    body.traverse(o=>{
      if(!o.isMesh||o.name!==(road?'Salida':'Cola de escape'))return
      const matrix=inv.clone().multiply(o.matrixWorld)
      o.geometry.computeBoundingBox()
      const position=o.geometry.boundingBox.getCenter(new T.Vector3()).applyMatrix4(matrix)
      const direction=opt.id==='spyder'?new T.Vector3(0,.896,-.444).normalize():new T.Vector3(road?.62*Math.sign(position.x):0,0,-1).normalize()
      outlets.push({position:position.addScaledVector(direction,road?.014:.005),direction,r:road?.051:.063})
    })
  }
  if(neon)underbody()
  const mount=()=>withStopLamps(car,powerEffects({root,body,opt,engine,turbo,exhaust,neon,flame,pressure,rails,fans,valves,outlets,front,rear}))
  return {anchors,mount,outlets,rails}

  function bonnet(){
    // Sample only the bare fitted bonnet. Roof scoops, open lamps and decals
    // should never lift a mount or be removed alongside the factory hood scoop.
    if(road||opt.id==='apex'){
      const labels=['Toma de aire','Base de toma','Labio','Boca','Filete']
      for(const o of [...body.children]){
        if(!o.isMesh||!labels.includes(o.name))continue
        o.geometry.computeBoundingBox()
        const b=o.geometry.boundingBox
        if(b.min.z>.76&&b.max.z<1.5&&b.max.y<1.2)remove(o)
      }
    }
    root.updateMatrixWorld(true)
    const decks=body.children.filter(o=>o.name==='Cubierta'&&o.isMesh)
    const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
    if(opt.tricycle){
      // The single seat opens onto the rear engine. Carry bolt-on intakes
      // on a fixed shelf below the back window and above the licence plate.
      for(const o of [...body.children])if(o.name==='Lama de motor')remove(o)
      box(body,'Bandeja de motor',gunmetal,0,.658,rear-.071,.467,.043,.264,.017)
      for(const s of sides)box(body,'Escuadra de motor',alloy,s*.193,.694,rear-.014,.044,.105,.115,.012)
    }
    const z=opt.pram?.956:opt.shell?opt.front:truck?1.54:road?1.06:hf?1.064:1.30
    const height=(x,z)=>{
      ray.ray.origin.set(x,3,z)
      return ray.intersectObjects(decks,false)[0]?.point.y??(truck?1.11:road?.79:hf?.78:.93)
    }
    const fit=(x,z,len)=>{
      if(opt.tricycle){
        const f=frame(body,'Bancada',x*.54,.679,rear-.104)
        f.rotation.y=PI;f.scale.setScalar(.53)
        return f
      }
      if(opt.pram){
        // Leave the folding glass and the pilot's sightline clear.
        const f=frame(body,'Bancada',x*.582,height(x*.582,z)-.003,z)
        f.scale.setScalar(.582)
        return f
      }
      const a=height(x,z-len*.5),b=height(x,z+len*.5)
      const f=frame(body,'Bancada',x,Math.max((a+b)*.5,height(x,z)),z)
      f.rotation.x=Math.atan2(a-b,len)
      return f
    }
    if(engine===1){
      for(const s of sides){
        const x=(hf?.594:truck?.413:road?.4:.144)*s
        const f=fit(x,z,.526)
        f.rotation.order='YXZ';f.rotation.y=s*(hf?-.13:.063)
        const w=truck?.249:.211
        box(f,'Cerco de toma',dark,0,.003,0,w+.037,.053,.546,.022)
        box(f,'Toma doble',paint,0,.038,-.006,w,.103,.542,.04).rotation.x=-.145
        box(f,'Entrada',black,0,.068,.267,w-.031,.084,.021,.01)
        for(const y of [.053,.083])box(f,'Lama',gunmetal,0,y,.281,w-.053,.009,.011)
        box(f,'Labio superior',trim,0,.12,.24,w-.038,.014,.069,.006)
      }
    }else if(engine===2){
      const f=fit(0,z,.605),w=hf?.435:truck?.73:.566
      box(f,'Pie de carbono',dark,0,.018,-.02,w+.049,.091,.621,.04)
      box(f,'Cúpula',paint,0,.058,-.02,w,.175,.638,.064).rotation.x=-.164
      box(f,'Boca de admisión',black,0,.102,.303,w*.932,.137,.036,.017)
      for(let i=-4;i<=4;i++)box(f,'Rejilla',gunmetal,w*.093*i,.101,.322,.011,.112,.012)
      box(f,'Divisor',trim,0,.104,.321,.049,.151,.045,.012)
      box(f,'Espina',trim,0,.153,-.003,w*(road||truck?.68:.16),.012,.56,.006).rotation.x=-.164
      if(road)box(f,'Filete central',paint,0,.161,-.003,.037,.012,.56,.004).rotation.x=-.164
      for(const s of sides)for(let i=0;i<3;i++){
        box(f,'Aleta',dark,s*(w*.5+.002),.075,.194-.071*i,.025,.056,.029,.009).rotation.x=-.44
      }
    }else{
      const f=fit(0,z,.529)
      if(hf)f.scale.set(.861,.91,.82)
      box(f,'Junta de goma',dark,0,.008,0,.591,.097,.609,.046)
      box(f,'Bloque de admisión',gunmetal,0,.125,-.012,.389,.201,.466,.038)
      for(const s of sides){
        for(let j=0;j<4;j++){
          const dz=j*.115-.172
          tube(f,'Colector de admisión',alloy,[[s*.298,.029,dz],[s*.277,.15,dz],[s*.184,.203,dz],[s*.149,.212,dz]],.041)
        }
        box(f,'Tapa de balancines',red,s*.224,.181,-.002,.089,.091,.491,.032)
        box(f,'Inserto de aluminio',alloy,s*.225,.228,0,.035,.009,.397)
      }
      box(f,'Junta superior',dark,0,.236,0,.466,.044,.438,.012)
      box(f,'Plénum',alloy,0,.326,.007,.593,.184,.394,.069)
      box(f,'Placa frontal',gunmetal,0,.322,.206,.551,.146,.048,.021)
      for(const s of sides){
        box(f,'Carril',gunmetal,s*.245,.413,.013,.036,.018,.271,.007)
        for(const z of [-.074,.098])disc(f,'Tornillo',dark,s*.245,.423,z,.013,.014,6).rotation.x=PI/2
      }
      for(let j=0;j<5;j++)box(f,'Costilla',alloy,0,.416,(j-2)*.058,.351,.019,.027,.009)
      for(const x of [-.179,0,.179]){
        disc(f,'Mariposa',black,x,.325,.242,.081,.044)
        ring(f,'Trompeta pulida',alloy,x,.325,.265,.082,.014)
        const pivot=frame(f,'Eje de mariposa',x,.325,.268,true)
        valves.push(pivot)
        disc(pivot,'Disco de mariposa',red,0,0,0,.064,.009)
        box(f,'Pasador',alloy,x,.325,.278,.139,.009,.01)
      }
      for(const y of [.064,.173]){
        disc(f,'Polea',dark,0,y,.245,.068,.048)
        ring(f,'Rodamiento',alloy,0,y,.272,.04,.009)
        disc(f,'Tuerca',alloy,0,y,.275,.017,.014,6)
      }
      for(const s of sides)box(f,'Correa',black,.063*s,.113,.249,.013,.11,.031)
    }
  }

  function compressors(){
    const y=opt.shell?opt.base+.14:opt.id==='c992'?.29:truck?.704:road?.435:hf?.342:.529
    const h=opt.shell?.17:opt.id==='c992'?.201:truck?.287:hf?.149:road?.203:.241
    const w=car.panels?.682:road?.692:.831
    const f=frame(body,'Intercooler',0,opt.tricycle?.791:y,front+.011)
    if(opt.tricycle){
      for(const o of [...body.children])if(o.name==='Moldura frontal')remove(o)
      f.scale.set(.274,.663,.689)
    }
    if(opt.pram){
      for(const o of [...body.children])if(o.name==='Lama de radiador')remove(o)
      f.position.set(0,.834,front+.052)
      f.scale.set(.529,.873,.691)
    }
    box(f,'Carcasa',dark,0,0,-.019,w+.012,h+.01,.085,.031)
    box(f,'Fondo de rejilla',black,0,0,.018,w-.031,h-.014,.027,.012)
    const rows=hf?5:7
    for(let i=1;i<rows;i++){
      box(f,'Aleta de refrigeración',gunmetal,0,(i/rows-.5)*h,.035,w-.052,.011,.012)
    }
    for(const s of sides){
      box(f,'Depósito lateral',alloy,s*(w*.5-.043),0,.024,.056,h*.919,.055,.018)
      for(const sign of sides){
        disc(f,'Tornillo',dark,s*(w*.5-.043),sign*h*.322,.054,.011,.009,6)
      }
    }
    // The compressor wheel turns independently inside a stationary shroud.
    // Induction rings heat up with boost pressure and fade on overrun.
    const radius=h*(turbo===3?.59:.453)
    const centers=turbo===2?[-w*.211,w*.211]:turbo===3?[0]:[-w*.219]
    for(const x of centers){
      disc(f,'Voluta',gunmetal,x,0,.041,radius,.027,28)
      ring(f,'Caracola',alloy,x,0,.048,radius*.84,radius*.176)
      ring(f,'Aro de presión',pressure,x,0,.062,radius*.69,radius*.048)
      disc(f,'Entrada de compresor',black,x,0,.056,radius*.661,.009)
      const fan=frame(f,'Rotor',x,0,.068,true)
      fan.userData.radius=radius
      fans.push(fan)
      for(let i=0;i<9;i++){
        const a=i*TAU/9
        const blade=box(fan,'Álabe',alloy,.369*radius*Math.cos(a),.369*radius*Math.sin(a),0,
          .488*radius,.116*radius,.006)
        blade.rotation.order='ZXY';blade.rotation.z=a+.347;blade.rotation.x=-.484
      }
      disc(f,'Eje',trim,x,0,.071,radius*.15,.02,8)
    }
    const pipeSides=turbo===1?[1]:sides
    for(const s of pipeSides){
      const x0=turbo===2?.186*w:turbo===1?-.218*w:0
      tube(f,'Conducto de sobrealimentación',turbo===3?red:trim,[
        [x0*s,h*.376,.042],[s*.287*w,h*.411,.041],[s*.399*w,h*.325,.037],[s*.407*w,-.04,-.008]
      ],hf?.012:.022)
      if(turbo!==2)for(let j=0;j<3;j++){
        box(f,'Indicador de carga',pressure,s*(.243+j*.045),-.068*h,.044,.023,h*(.216+j*.115),.012).rotation.z=-s*.2
      }
    }
  }

  function tailpipes(){
    for(const o of [...body.children]){
      if(['Escape lateral','Cola de escape','Embellecedor'].includes(o.name))remove(o)
    }
    function outlet(parent,x,y,z,angle,r,rake=0){
      // Local -Z always exits the nozzle, including the roadster's splayed tips.
      const g=frame(parent,'Salida de escape',x,y,z,car.serviceable)
      if(car.serviceable)(car.exhaustMounts??=[]).push(g)
      g.rotation.x=rake;g.rotation.y=angle
      disc(g,'Silenciador',gunmetal,0,0,.204,r*.95,.267)
      for(const dz of [.211,.289])ring(g,'Abrazadera',alloy,0,0,dz,r*.954,.011)
      const shell=new T.CylinderGeometry(r*.87,r,.124,28,1,true)
      shell.rotateX(PI/2)
      mesh(g,'Camisa de titanio',exhaust===3?dark:alloy,shell,0,0,.062)
      ring(g,'Soldadura',gunmetal,0,0,.103,r*.942,.008)
      disc(g,'Cámara negra',black,0,0,.052,r*.961,.034)
      ring(g,'Labio templado',exhaust===1?m.Contraste:exhaust===3?trim:gunmetal,0,0,.016,r*.973,.013)
      ring(g,'Bisel',alloy,0,0,.004,r,.007)
      // Store in the body frame before flattening the static assembly.
      g.updateWorldMatrix(true,false)
      const matrix=body.matrixWorld.clone().invert().multiply(g.matrixWorld)
      outlets.push({r,mount:car.serviceable?g:null,position:new T.Vector3().setFromMatrixPosition(matrix),
        direction:new T.Vector3(0,0,-1).transformDirection(matrix)})
    }
    if(road){
      // Preserve the open roadster's side pipes. Separate twin tips stack
      // vertically, so they clear the tyre envelope at every ride height.
      for(const s of sides){
        const groups=exhaust===3?[.173,.329]:[.219]
        for(const y of groups){
          const r=exhaust===1?.068:exhaust===2?.091:.065
          tube(body,'Colector lateral',exhaust===1?alloy:gunmetal,[
            [s*.81,y+.096,.613],[s*.968,y+.033,.542],[s*1.016,y,.411],[s*1.016,y,-.319],[s*1.096,y,-.428]
          ],r*.741)
          disc(body,'Silencioso',exhaust===2?alloy:gunmetal,s*1.018,y,.074,r*.927,.626,20)
          for(const z of [.31,-.142])ring(body,'Soporte',alloy,s*1.018,y,z,r*.91,.011)
          outlet(body,s*1.183,y,-.561,-s*.586,r)
        }
      }
    }else if(opt.id==='spyder'){
      for(const s of exhaust===1?[1]:sides)for(const dx of exhaust===3?[-.069,.069]:[0]){
        outlet(body,s*(.402+dx),1.042,-1.403,0,exhaust===3?.057:.097,1.111)
      }
    }else if(car.panels){
      const y=opt.outletY??.274
      const offset=opt.outletX??.467
      const tips=opt.id==='p1'||opt.id==='zen'||((opt.record||opt.street)&&offset<.1)?(exhaust===3?[.066,.197]:[exhaust===1?0:.099]):opt.id==='woking'?(exhaust===3?[.059,.177]:[exhaust===1?0:.096]):
        exhaust===3?[offset-.061,offset+.095]:[offset]
      for(const s of exhaust===1?[1]:sides)for(const x of tips){
        const r=opt.tricycle?(exhaust===3?.043:.051):exhaust===3?.06:.077
        const z=car.panels.rearPt(s*x,y,.071)[2]
        outlet(body,s*x,y,z,-s*(opt.id==='c992'?.214:.095),r)
      }
    }else if(opt.id==='c7-sport'){
      const tips=exhaust===3?[-.258,-.086,.086,.258]:exhaust===2?[-.114,.114]:[0]
      for(const x of tips)outlet(body,x,.234,rear-.154,0,exhaust===3?.073:.097)
    }else{
      const multiple=exhaust===3
      const radius=multiple?.073:exhaust===2?.097:.079
      const y=truck?.251:.239
      const spread=truck?.692:hf?.493:.557
      for(const s of exhaust===1?[1]:sides){
        const pair=multiple?[-.095,.095]:[0]
        const z=rear-(truck?.263:.183)
        if(truck){
          box(body,'Soporte inferior',dark,spread*s,.341,rear-.061,multiple?.396:.238,.063,.221,.012)
          tube(body,'Retorno',gunmetal,[[spread*s,.25,rear-.009],[spread*s,.283,rear+.24],
            [spread*s*.54,.372,rear+.36]],.057)
        }
        for(const k of pair)outlet(body,s*(spread+k),y,z+Math.max(0,k)*.315,0,radius)
      }
    }
  }
  function underbody(){
    const y=opt.base-.017
    if(opt.tricycle){
      for(const s of sides){
        box(body,'Perfil inferior',dark,s*.564,y+.021,-.034,.054,.047,.934,.011)
        box(body,'Tubo de neón',rails,s*.564,y,-.034,.033,.026,.886,.01)
        box(body,'Neón transversal',rails,0,y,-.034+s*.434,1.116,.024,.03,.01)
      }
      return
    }
    if(opt.rideOn){
      for(const s of sides){
        const rail=Array.from({length:15},(_,i)=>{
          const z=(i-7)*.094
          return [s*(car.panels.width(z)-.047),y,z]
        })
        tube(body,'Tubo de neón',rails,rail,.014)
        tube(body,'Perfil inferior',dark,rail.map(([x,t,z])=>[x,t+.021,z]),.022)
      }
      return
    }
    if(opt.orb){
      for(const s of sides){
        const arc=Array.from({length:23},(_,i)=>{
          const a=(i/22-.5)*2.88
          return [s*1.121*Math.cos(a),y,1.121*Math.sin(a)]
        })
        tube(body,'Tubo de neón',rails,arc,.015)
        tube(body,'Perfil inferior',dark,arc.map(([x,t,z])=>[x,t+.026,z]),.022)
      }
      return
    }
    if(opt.pram){
      for(const s of sides){
        box(body,'Perfil inferior',dark,s*.562,y+.026,.009,.072,.041,1.621,.012)
        box(body,'Tubo de neón',rails,s*.571,y,.009,.035,.026,1.582,.01)
        box(body,'Neón transversal',rails,0,y,.009+s*.789,1.125,.024,.03,.01)
      }
      return
    }
    const side=car.panels?car.panels.width(0)-.042:truck?.917:road?.818:hf?.883:.93
    for(const s of sides){
      const z=(s>0?front:rear)-s*(truck?.11:.103),length=(opt.front-opt.rear)-2*opt.arch-.098
      box(body,'Perfil inferior',dark,s*(side-.022),y+.021,.012,.089,.036,length+.042,.011)
      box(body,'Soporte transversal',dark,0,y+.021,z,1.242,.037,.076,.013)
      box(body,'Tubo de neón',rails,s*side,y,.012,.031,.027,length,.011)
      box(body,'Neón transversal',rails,0,y,z,1.19,.024,.033,.01)
    }
  }
}

// All illuminated floor patches share one plane. Analytic distances avoid
// per-car textures and keep the feathering consistent across camera zooms.
function floorProjection(opt,front,rear,outlets,neon,spill){
  const mounts=Array.from({length:4},(_,i)=>{
    const o=outlets[i]
    return o?new T.Vector4(o.position.x,o.position.z,o.direction.x,o.direction.z):
      new T.Vector4(50,50,1,0)
  })
  const uniforms={
    uTint:{value:new T.Color(colors[neon])},uGlow:{value:neon?.84:0},
    uFlame:{value:0},uSpill:{value:spill},uExtent:{value:new T.Vector4(opt.axle+.062,(opt.front-opt.rear)*.5-.314,front-.118,rear+.121)},
    uExits:{value:mounts}
  }
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 vFloor;
      void main(){
        vFloor=vec2(position.x,-position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 vFloor;
      uniform float uGlow,uFlame;
      uniform vec3 uTint,uSpill;
      uniform vec4 uExtent,uExits[4];
      float wash(vec2 q){
        float r=dot(q,q);
        return .50*exp(-r*18.)+.33*exp(-r*3.25)+.29*exp(-r*58.);
      }
      void main(){
        vec2 q=abs(vFloor);
        float s=wash(vec2(q.x-uExtent.x,max(q.y-uExtent.y,0.)));
        float b=wash(vec2(max(q.x-.625,0.),vFloor.y-(vFloor.y>0.?uExtent.z:uExtent.w)));
        float cabin=exp(-q.x*q.x*.92-q.y*q.y*.43);
        float pool=uGlow*(s+.73*b+.23*cabin);
        float jet=0.;
        for(int i=0;i<4;i++){
          vec2 d=vFloor-uExits[i].xy;
          vec2 f=uExits[i].zw;
          float x=dot(d,vec2(-f.y,f.x));
          float z=dot(d,f)-.34*uFlame;
          jet+=uFlame*exp(-12.*x*x-5.2*z*z);
        }
        gl_FragColor=vec4((uTint+.018)*pool+uSpill*jet*.49,1.);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(6.4,8.8),material)
  mesh.name='Luz bajo el chasis';mesh.rotation.x=-PI/2;mesh.position.y=.002
  mesh.renderOrder=-1;mesh.raycast=()=>{}
  return mesh
}

// One draw for the entire exhaust. Rings carry a nozzle origin and a local
// basis. The shader advects each shell along the outlet axis, so it reads
// equally well from the side, the tail and a high chase camera.
function exhaustFlames(outlets,palette){
  const pos=[],data=[],uv=[],index=[]
  const sections=14,circ=12
  for(let k=0;k<outlets.length;k++){
    const {position:p,direction:d,r}=outlets[k]
    // Draw the translucent envelope first, ending with the white-hot core.
    for(let layer=2;layer>=0;layer--){
      for(let j=0;j<=sections;j++)for(let i=0;i<=circ;i++){
        const a=pos.length/3
        pos.push(p.x,p.y,p.z)
        data.push(d.x,d.z,r,layer+k*.1)
        uv.push(i/circ,j/sections)
        if(i&&j)index.push(a-circ-2,a-1,a,a-circ-2,a,a-circ-1)
      }
    }
    // A few incandescent flecks travel on individual ballistic paths. They
    // share the same material and draw as the three concentric flame layers.
    for(let j=0;j<8;j++){
      const a=pos.length/3
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
        pos.push(p.x,p.y,p.z);uv.push(u,v)
        data.push(d.x,d.z,r,3+j+k*.1)
      }
      index.push(a,a+1,a+2,a,a+2,a+3)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('jet',new T.Float32BufferAttribute(data,4))
  g.setIndex(index)
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{
      uHeat:{value:0},uClock:{value:0},uSize:{value:0},uCut:{value:0},
      uBase:{value:palette.base},uCore:{value:palette.core},uRoot:{value:palette.root},
      uTip:{value:palette.tip},uLift:{value:palette.lift},uEmber:{value:palette.ember},
      uTail:{value:palette.tail},uHue:{value:-1}
    },
    vertexShader:`
      attribute vec4 jet;
      uniform float uHeat,uClock,uSize,uCut;
      varying float vT,vLayer,vFlicker;
      void main(){
        float layer=floor(jet.w);
        float phase=fract(jet.w)*29.;
        float t=uv.y;
        float a=uv.x*6.283185;
        vec3 axis=vec3(jet.x,0.,jet.y);
        vec3 side=vec3(-axis.z,0.,axis.x);
        vec3 up=vec3(0.,1.,0.);
        float flicker=uClock*49.+phase;
        float roll=sin(2.*a+7.*t-flicker)+.57*sin(3.*a+11.*t-flicker*1.58);
        float life=.93+.11*sin(flicker)+.04*sin(phase-uClock*73.);
        float amp=(1.-t*t)*(.83+.67*sin(t*3.9))+.013;
        float width=layer<.5?.74:(layer<1.5?1.07:2.03);
        float reach=layer<.5?.78:(layer<1.5?1.:.79);
        float len=t*jet.z*uSize*reach*max(.54,life+t*roll*.096);
        float radius=jet.z*amp*width*(1.+.19*t*roll)*(.56+.44*uHeat);
        vec3 q=position+axis*(.005+len)+(side*cos(a)+up*sin(a))*radius;
        q+=up*(.056+.099*uCut)*len*t+side*len*.047*sin(t*9.-flicker);
        if(layer>2.5){
          float seed=phase+layer*2.4;
          float speed=2.3+1.33*fract(seed*.432);
          float spark=fract(uClock*speed+seed*.156);
          float lap=max(.0,spark-t*.061);
          vec3 velocity=axis*jet.z*(uSize+6.6+sin(seed)*3.4)+side*.32*sin(seed)+up*(.24+.23*cos(seed));
          vec3 widthAxis=side*sin(seed*4.2)+up*cos(seed*4.2);
          q=position+velocity*lap+up*(-.16*lap*lap)+widthAxis*(uv.x-.5)*.016*(1.-t*.93);
          roll=(1.-smoothstep(.51,1.,spark))*smoothstep(.12,.42,spark);
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
        vT=t;vLayer=layer;vFlicker=roll;
      }`,
    fragmentShader:`
      varying float vT,vLayer,vFlicker;
      uniform float uHeat,uCut,uHue;
      uniform vec3 uBase,uCore,uRoot,uTip,uLift,uEmber,uTail;
      vec3 spectrum(float hue){
        vec3 ring=abs(fract(hue+vec3(0.,.666667,.333333))*6.-3.);
        vec3 c=clamp(ring-1.,0.,1.);
        return c*c;
      }
      void main(){
        float t=vT;
        vec3 hot=mix(uBase,uCore,smoothstep(.0,.46,t));
        vec3 flame=mix(uRoot,uTip,smoothstep(.065,.51,t));
        flame=mix(flame,uLift,uCut*.54);
        if(uHue>=0.){
          flame=spectrum(uHue+t*.92);
          hot=mix(spectrum(uHue+t*.68),vec3(1.),.34);
        }
        vec3 col=vLayer<.5?hot:flame;
        float a=vLayer<.5?.94:(vLayer<1.5?.64:.077);
        a*=.95+.21*vFlicker;
        a*=smoothstep(.0,.16,uHeat)*(1.-smoothstep(.46,1.,t));
        if(vLayer>2.5){
          col=mix(uEmber,uTail,t);
          if(uHue>=0.)col=mix(spectrum(uHue+vLayer*.143),vec3(1.),.31*(1.-t));
          a=vFlicker*(1.-t)*smoothstep(.39,.84,uHeat);
        }
        gl_FragColor=vec4(col,a);
        #include <colorspace_fragment>
      }`
  })
  material.forceSinglePass=true
  const mesh=new T.Mesh(g,material)
  mesh.name='Llamaradas';mesh.visible=false;mesh.frustumCulled=false
  mesh.renderOrder=4;mesh.raycast=()=>{}
  return mesh
}

// A thin optical halo around the spinning compressor wheels. It vanishes as
// the blades spool down. No lighting pass or full-scene bloom is required.
function inductionGlow(fans){
  const first=fans[0],left=first.position.x
  const geom=new T.PlaneGeometry(1.19,.92)
  const mat=new T.ShaderMaterial({
    uniforms:{uTint:{value:new T.Color()},uOffset:{value:new T.Vector2(left,fans[1]?.position.x??4)},
      uRadius:{value:first.userData.radius},uBoost:{value:0}},
    depthWrite:false,toneMapped:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 vPos;
      void main(){
        vPos=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 vPos;
      uniform vec2 uOffset;
      uniform vec3 uTint;
      uniform float uRadius,uBoost;
      void main(){
        float r=min(length(vPos-vec2(uOffset.x,0.)),length(vPos-vec2(uOffset.y,0.)))/uRadius;
        float halo=.42*exp(-1.46*r*r)+.26*exp(-.39*r*r)+.33*exp(-8.*abs(r-.68));
        gl_FragColor=vec4(uTint,halo*uBoost);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geom,mat)
  mesh.name='Halo del turbo'
  mesh.position.set(0,first.position.y,first.position.z+.018)
  mesh.renderOrder=4;mesh.raycast=()=>{}
  return mesh
}

function powerEffects({root,body,opt,engine,turbo,exhaust,neon,flame,pressure,rails,fans,valves,outlets,front,rear}){
  const palette=outlets.length?flamePalette(flame):null
  // Stock turntables and parked cars need no emitter mesh. Allocate the
  // two transient draws once, on the first live pulse.
  let floor=neon?floorProjection(opt,front,rear,outlets,neon,palette?.spill??new T.Color(0)):null
  let fire=null
  const intake=turbo?inductionGlow(fans):null
  if(intake)body.add(intake)
  if(floor)root.add(floor)
  let boost=0,wasGas=0,peak=0,cutAge=1,cutStrength=0,clock=0,disposed=false
  const cool=new T.Color(0x27bcff),hot=new T.Color(0xff4c15)
  function update(state={}){
    if(disposed)return false
    const dt=clamp(number(state.dt),0,.12)
    clock=(Number.isFinite(state.time)?state.time:clock+dt)%600
    const speed=clamp(Math.abs(number(state.speed))/175,0,1)
    const box=state.transmission
    const gas=clamp(Math.max(number(state.rev),state.brake?0:number(box?.load??state.throttle)),0,1)
    const drop=wasGas-gas
    // A smoothed pedal can take several frames to close. Latch one pop per
    // release even when no individual frame crosses the abrupt lift threshold.
    if(box){cutAge=1;peak=0}
    else if(gas>wasGas)peak=Math.max(peak,gas)
    if(peak>.36&&(drop>.185||gas<peak*.51)){
      cutAge=0;cutStrength=clamp(.44+.59*peak+.21*boost,0,1);peak=0
    }else cutAge+=dt
    wasGas=gas
    const target=gas*(.91+.09*speed)
    boost=lerp(boost,target,1-Math.exp(-dt*(target>boost?12:6)))
    if(Math.abs(boost-target)<.0006)boost=target
    if(pressure){
      pressure.emissive.copy(cool).lerp(hot,smoothstep(boost,.43,.88))
      pressure.emissiveIntensity=.218+3.7*boost
      intake.visible=boost>.008
      intake.material.uniforms.uTint.value.copy(pressure.emissive)
      intake.material.uniforms.uBoost.value=boost
      for(let i=0;i<fans.length;i++){
        const fan=fans[i]
        fan.rotation.z=(fan.rotation.z+(i===1?-1:1)*dt*(6+32*boost)*Math.min(1,boost*24))%TAU
      }
    }
    for(const valve of valves)valve.rotation.x=.08+1.4*boost
    const cut=box?box.flash:cutAge<.45?cutStrength*Math.max((1-smoothstep(cutAge,.042,.244)),
      .68*(1-smoothstep(Math.abs(cutAge-.256),.016,.132))):0
    const rpm=(box? .62+box.rpm/12400 : .84)+.072*engine+.079*turbo
    const pulse=.71+.18*Math.sin(clock*34*rpm)+.11*Math.sin(clock*59*rpm)
    const detached=outlets.some(o=>o.mount&&(!o.mount.visible||o.mount.position.distanceToSquared(o.position)>.000001))
    // The garage keeps its held rev preview. At speed only short combustion
    // pulses light the nozzles and the matching patch of reflected light.
    const heat=detached?0:box?cut*(.87+.13*pulse)*(exhaust?1:.83):
      clamp(cut+smoothstep(gas,.28,.92)*pulse*(.71+.19*boost),0,1)
    if(palette&&heat>.017&&!fire){
      fire=exhaustFlames(outlets,palette)
      body.add(fire)
      if(!floor&&!state.lightSpill){
        floor=floorProjection(opt,front,rear,outlets,neon,palette.spill)
        root.add(floor)
      }
    }
    if(fire){
      const u=fire.material.uniforms
      fire.visible=heat>.017
      if(flame===7&&fire.visible){
        const hue=(clock*.65+.46)%1
        u.uHue.value=hue
        palette.spill.setHSL((hue+.32)%1,.99,.52,T.SRGBColorSpace)
      }
      u.uHeat.value=heat;u.uClock.value=clock;u.uCut.value=cut
      u.uSize.value=.62+heat*(6.78+exhaust*1.12+turbo*.67+speed*.89)+cut*(box?5.38:2.05)
    }
    if(rails){
      if(neon===6)rails.emissive.setHSL((clock*.186+.475)%1,.998,.507,T.SRGBColorSpace)
      rails.emissiveIntensity=1.9+.87*boost
    }
    // Race lights consume the same pulse and colour as the exhaust mesh.
    // Keep the planar bounce only on the flat floor of the turntable.
    if(state.lightSpill){
      state.lightSpill.heat=fire&&heat>.017?heat:0
      state.lightSpill.color=palette?.spill
    }
    if(floor){
      const u=floor.material.uniforms
      floor.visible=!state.lightSpill&&(!!neon||heat>.017)
      if(rails)u.uTint.value.copy(rails.emissive)
      u.uGlow.value=neon?(.61+.127*boost)*clamp(1-number(body.position.y)*1.1,.61,1.1):0
      u.uFlame.value=fire?heat:0
    }
    return neon===6||boost>0||gas>0||cutAge<.45||heat>.017
  }
  function dispose(){
    if(disposed)return
    disposed=true
    // Only these layers are owned by mount. The shared car materials and
    // batched hardware follow the viewer's normal model disposal path.
    for(const o of [floor,fire,intake])if(o){
      o.removeFromParent();o.geometry.dispose();o.material.dispose()
    }
  }
  update()
  return {update,dispose}
}
