import * as T from 'three'
import {lightsRoad} from './optics.js'

// The building and resting mechanics form one depth layer. Render the working
// team, car and UI straight to the regular antialiased buffer afterwards. This
// keeps lens bokeh out of the silhouettes, including the anime contour pass.
export function bayFocus(scene,renderer,stage,contact=false){
  const room=new T.Scene()
  const hemi=new T.HemisphereLight('#d9eaff','#a67986',1.68)
  const sun=new T.DirectionalLight('#ffe0ab',1.94)
  const skylight=new T.DirectionalLight('#afdcff',1.02)
  const task=new T.PointLight('#ffb45f',0,3.8,1.55)
  task.position.set(-5.07,2.4,-3.07)
  sun.position.set(-4.65,5.8,-9.8)
  skylight.position.set(5.2,6.7,4)
  room.add(hemi,sun,skylight,task,stage)
  room.environment=scene.environment
  const resolution=new T.Vector2(),inverse=new T.Matrix4()
  const size=new T.Vector2(),last=new T.Matrix4(),origin=new T.Vector3()
  let previousNight,previousPose,previousAssist,buffer
  const lastView=new T.Matrix4(),viewNow=new T.Matrix4(),reproject=new T.Matrix4()
  let lastFilm
  const uniforms={table:{value:false},oldClip:{value:reproject},shutter:{value:0},frame:{value:null},depthMap:{value:null},clipToWorld:{value:inverse},size:{value:size},
    amount:{value:0},centre:{value:origin},
    bodySpace:{value:new T.Matrix4()},axles:{value:new T.Vector3()}}
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,defines:contact?{BAY_CONTACT:1}:{},depthFunc:T.AlwaysDepth,toneMapped:false,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 v;
      uniform sampler2D frame,depthMap;
      uniform mat4 clipToWorld,oldClip;
      uniform bool table;
      uniform float shutter;
      uniform vec2 size;
      uniform float amount;
      uniform vec3 centre;
      #ifdef BAY_CONTACT
        uniform mat4 bodySpace;
        uniform vec3 axles;
      #endif
      void main(){
        float depth=texture2D(depthMap,v).x;
        gl_FragDepth=depth;
        vec4 p=clipToWorld*vec4(vec3(v,depth)*2.-1.,1.);
        vec3 point=p.xyz/p.w-centre;
        if(table&&depth>=1.)discard;
        // A tilted focus region over the service pad, in world units.
        // The first rolloff is for the floor and tools, the second for the vista.
        float distanceToCar=length(point*vec3(1.,.79,1.));
        float blur=(2.55*smoothstep(2.42,7.2,distanceToCar)
                   +2.45*smoothstep(6.,12.,distanceToCar)
                   +4.35*smoothstep(11.,34.,distanceToCar))*amount;
        vec3 c;
        // Reproject only the circuit depth layer. The car, contact shadows,
        // anime outlines, lamp flares and title are composited afterwards.
        vec2 travel=vec2(0.);
        if(shutter>0.){
          vec4 prev=oldClip*vec4(vec3(v,depth)*2.-1.,1.);
          if(prev.w>.001)travel=(prev.xy/prev.w*.5+.5-v)*shutter*size;
        }
        float px=length(travel);
        if(px>1.35){
          float span=min(px,min(size.x,size.y)*.095);
          vec2 stepUV=travel*(span/(px*10.))/size;
          float lod=log2(max(1.,max(blur*.68,span*.059)));
          c=textureLod(frame,v,lod).rgb;
          float weight=1.;
          for(int i=1;i<=5;i++){
            float w=1.-.085*float(i);
            vec2 tap=stepUV*float(i);
            c+=w*(textureLod(frame,v+tap,lod).rgb+textureLod(frame,v-tap,lod).rgb);
            weight+=2.*w;
          }
          c/=weight;
        }else if(blur<.48){
          c=textureLod(frame,v,0.).rgb;
        }else{
          float lod=max(0.,log2(blur*.77));
          vec2 r=max(0.,blur-.44)*.66/size;
          c=textureLod(frame,v,lod).rgb*.2;
          c+=textureLod(frame,v+vec2(.132,.991)*r,lod).rgb*.16;
          c+=textureLod(frame,v+vec2(-.902,.433)*r,lod).rgb*.16;
          c+=textureLod(frame,v+vec2(-.689,-.724)*r,lod).rgb*.16;
          c+=textureLod(frame,v+vec2(.476,-.879)*r,lod).rgb*.16;
          c+=textureLod(frame,v+vec2(.984,.181)*r,lod).rgb*.16;
        }
        #ifdef BAY_CONTACT
          // This camera also serves the transparent collection cards. Add
          // floor contact here so the backdrop stays absent from those cards.
          if(distanceToCar<3.2&&axles.x>0.){
            vec2 q=(bodySpace*vec4(p.xyz/p.w,1.)).xz;
            float wheel=min(abs(q.y-axles.y),abs(q.y-axles.z));
            vec2 footprint=vec2(abs(q.x)-axles.x,wheel)*vec2(3.1,2.75);
            vec2 chassis=vec2(q.x,max(0.,abs(q.y)-.85))*vec2(.67,.71);
            float shade=1.-smoothstep(.32,1.04,length(chassis));
            c*=1.-.69*shade;
            c*=1.-.88*exp(-dot(footprint,footprint)*1.29);
          }
        #endif
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }))
  plane.name='Taller · Enfoque de cámara'
  plane.renderOrder=-100;plane.frustumCulled=false;plane.visible=false;scene.add(plane)
  function clear(){
    buffer?.dispose();buffer=null;uniforms.frame.value=uniforms.depthMap.value=null
  }
  function update(camera,night,car,pose,assist,strength=64,tracking){
    plane.visible=true
    renderer.getDrawingBufferSize(resolution)
    const scale=Math.min(1,Math.sqrt(2100000/(resolution.x*resolution.y)))
    const w=Math.max(1,Math.floor(resolution.x*scale)),h=Math.max(1,Math.floor(resolution.y*scale))
    if(!buffer){
      buffer=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h),
        minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,colorSpace:T.SRGBColorSpace})
      uniforms.frame.value=buffer.texture;uniforms.depthMap.value=buffer.depthTexture
      previousNight=undefined
    }
    camera.updateMatrixWorld()
    inverse.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
    // World-to-clip includes the inverse motion of the circuit under the
    // sprung camera. Retain the vector while paused for an exact A/B.
    if(tracking){
      const {root,shot,time,blur}=tracking
      root.updateMatrixWorld()
      viewNow.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(root.matrixWorld)
      const elapsed=time-lastFilm?.time
      if(!lastFilm||lastFilm.shot!==shot||elapsed<0||elapsed>.13||size.x!==w||size.y!==h){
        lastFilm={shot,time,exposure:0}
      }else if(elapsed>0){
        reproject.copy(viewNow).invert().premultiply(lastView)
        lastFilm.exposure=1/48/Math.max(.003,elapsed)
        lastFilm.time=time
      }
      lastView.copy(viewNow)
      uniforms.shutter.value=blur?lastFilm.exposure:0
    }else{
      lastFilm=null;uniforms.shutter.value=0
    }
    if(car){
      car.root.getWorldPosition(origin)
      if(contact){
        car.body.updateWorldMatrix(true,false)
        uniforms.bodySpace.value.copy(car.body.matrixWorld).invert()
        uniforms.axles.value.set(car.opt.axle,car.opt.front,car.opt.rear)
      }
    }else uniforms.axles.value.setScalar(0)
    uniforms.amount.value=T.MathUtils.clamp(strength*.01,0,1)*Math.min(w,h)/610
    if(night===previousNight&&pose===previousPose&&assist===previousAssist&&
      last.equals(inverse)&&size.x===w&&size.y===h)return
    buffer.setSize(w,h);size.set(w,h)
    room.environmentIntensity=night?.075:.28
    hemi.color.set(night?'#9daaff':'#d9eaff')
    hemi.groundColor.set(night?'#5c497e':'#a67986')
    hemi.intensity=night?.75:1.68;sun.intensity=night?.48:1.94
    sun.color.set(night?'#85b9ff':'#ffe0ab')
    skylight.intensity=night?.36:1.02
    skylight.color.set(night?'#ee72ad':'#afdcff')
    task.intensity=night?3.6:.43
    const current=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate
    const hidden=[]
    uniforms.table.value=!!stage.userData.table
    try{
      if(uniforms.table.value)stage.traverse(o=>{
        if(o.visible&&!o.userData.onTable&&(o.isMesh||o.isSprite||o.isPoints||o.isLine)){
          hidden.push(o);o.visible=false
        }
      })
      renderer.shadowMap.autoUpdate=false
      renderer.setRenderTarget(buffer)
      renderer.render(room,camera)
      previousNight=night;previousPose=pose;previousAssist=assist;last.copy(inverse)
    }finally{
      for(const o of hidden)o.visible=true
      renderer.setRenderTarget(current)
      renderer.shadowMap.autoUpdate=auto
    }
  }
  return {
    update,
    hide(){lastFilm=null;if(plane.visible){plane.visible=false;clear()}},
    dispose(){clear();plane.removeFromParent();plane.material.dispose();plane.geometry.dispose();room.clear()}
  }
}

// One additive batch for all lens coronas. Two feathered beam cards and one
// cloud of points use the same socket positions, including retractable lights.
export function headlightAir(scene){
  const root=new T.Group()
  root.name='Taller · Luz suspendida';root.visible=false;scene.add(root)
  const optical={transparent:true,depthTest:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}
  const clock={value:0},strength={value:0},colour={value:new T.Color()},size={value:1}
  const left=new T.Vector3(),right=new T.Vector3(),ahead=new T.Vector3(),up=new T.Vector3(),across=new T.Vector3()
  const uniforms={clock,strength,colour,size,left:{value:left},right:{value:right},
    ahead:{value:ahead},up:{value:up},across:{value:across},
    spread:{value:0},air:{value:0},pixel:{value:1}}
  // Up to six front emitters, six roof lamps and four rally pods on the Titan.
  const n=12+12+4,centres=new T.BufferAttribute(new Float32Array(n*12),3).setUsage(T.DynamicDrawUsage)
  const glare=new T.BufferGeometry(),uv=[],indices=[],factors=[]
  for(let i=0;i<n;i++){
    const k=i*4
    uv.push(-1,-1,1,-1,1,1,-1,1)
    indices.push(k,k+1,k+2,k,k+2,k+3)
    for(let j=0;j<4;j++)factors.push(i<2?1:.44)
  }
  glare.setAttribute('position',centres)
  glare.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  glare.setAttribute('weight',new T.Float32BufferAttribute(factors,1))
  glare.setIndex(indices)
  const flares=new T.Mesh(glare,new T.ShaderMaterial({...optical,uniforms,
    vertexShader:`
      varying vec2 v;varying float gain;
      attribute float weight;
      uniform float size,spread;
      void main(){
        vec4 p=viewMatrix*vec4(position,1.);
        p.z+=.108*size;
        p.xy+=uv*vec2(1.48,1.)*size*spread*(.38+.62*weight);
        v=uv*vec2(1.48,1.);gain=weight;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform vec3 colour;uniform float strength;
      varying vec2 v;varying float gain;
      void main(){
        float d2=dot(v,v);
        float core=exp(-86.*d2),bloom=.66*exp(-19.*d2)+.28*exp(-4.1*d2);
        float streak=.19*exp(-v.x*v.x*3.45-v.y*v.y*640.);
        float energy=(core*.9+bloom+streak)*gain*strength*(1.-smoothstep(.74,1.,abs(v.y)));
        gl_FragColor=vec4(mix(colour,vec3(1.),core*.30),energy);
        #include <colorspace_fragment>
      }`
  }))
  flares.renderOrder=6;flares.frustumCulled=false;root.add(flares)
  const card=new T.PlaneGeometry(1,1)
  const beams=new T.Mesh(new T.InstancedBufferGeometry().copy(card),new T.ShaderMaterial({...optical,side:T.DoubleSide,uniforms,
    vertexShader:`
      uniform vec3 left,right,ahead,up,across;
      uniform float size;
      varying vec2 v;
      void main(){
        float side=float(gl_InstanceID)*2.-1.;
        vec3 start=gl_InstanceID==0?left:right;
        vec3 axis=normalize(ahead+side*across*.074-up*.119);
        vec3 transverse=cross(axis,cameraPosition-start);
        transverse=normalize(transverse+up*.0001);
        vec3 p=start+size*(axis*(.06+uv.y*3.47)+transverse*(uv.x-.5)*2.);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        v=vec2(uv.x*2.-1.,uv.y);
      }`,
    fragmentShader:`
      varying vec2 v;uniform float air;uniform vec3 colour;
      void main(){
        float r=v.x/(.116+.64*v.y);
        float a=exp(-r*r*2.75)*pow(1.-v.y,1.8)*smoothstep(.0,.085,v.y);
        gl_FragColor=vec4(colour,a*air*.34);
        #include <colorspace_fragment>
      }`
  }))
  beams.material.forceSinglePass=true
  card.dispose()
  beams.geometry.instanceCount=2
  beams.renderOrder=3;beams.frustumCulled=false;root.add(beams)
  let seed=445
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const seeds=new Float32Array(228*3)
  for(let i=0;i<seeds.length;i++)seeds[i]=rand()
  const dustGeo=new T.BufferGeometry()
  dustGeo.setAttribute('position',new T.BufferAttribute(seeds,3))
  const dust=new T.Points(dustGeo,new T.ShaderMaterial({...optical,uniforms,
    vertexShader:`
      uniform vec3 left,right,ahead,up,across;
      uniform float clock,pixel,air,size;
      varying float power;
      void main(){
        float k=position.x;
        float side=mod(float(gl_VertexID),2.)*2.-1.;
        vec3 start=side<0.?left:right;
        float t=clock*(.24+.23*k)+position.y*54.;
        float z=.19+position.z*3.16+.092*sin(t*.8);
        float x=(k-.5)*1.83*(.16+.164*z)+sin(t)*.096;
        float y=(position.y-.45)*1.83*(.16+.171*z)+cos(t*.74)*.102;
        float r=.17+z*.208;
        vec3 p=start+size*(ahead*z+across*(x+side*z*.074)+up*(y-z*.119));
        float fade=exp(-dot(vec2(x,y),vec2(x,y))/(r*r)*1.65);
        power=air*fade*(.56+.4*sin(t*.91))*(1.-smoothstep(1.45,3.4,z))*smoothstep(.025,.16,p.y);
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_PointSize=clamp(pixel*(.84+1.61*fract(k*59.8))*6.5/max(2.2,-mv.z),1.,9.);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform vec3 colour;varying float power;
      void main(){
        vec2 v=gl_PointCoord-.5;
        gl_FragColor=vec4(mix(colour,vec3(1.),.5),power*(1.-smoothstep(.01,.24,dot(v,v))));
        #include <colorspace_fragment>
      }`
  }))
  dust.renderOrder=4;dust.frustumCulled=false;root.add(dust)
  const v=new T.Vector3(),eye=new T.Vector3(),white=new T.Color(0xffffff)
  function update(camera,car,time,night,glow=58,particles=68,pixel=1){
    const lamps=car?.materials.Faros
    const power=lamps?.emissiveIntensity
    root.visible=!!power&&glow>0
    if(!root.visible)return
    car.body.updateWorldMatrix(true,false)
    const matrix=car.body.matrixWorld
    size.value=across.setFromMatrixColumn(matrix,0).length()
    across.normalize();up.setFromMatrixColumn(matrix,1).normalize();ahead.setFromMatrixColumn(matrix,2).normalize()
    colour.value.copy(lamps.emissive)
    colour.value.lerp(white,.036)
    const lowered=car.opt?.poster&&car.flaps[0]?.rotation.x>.31
    const sidelights=lowered&&car.opt.id==='cuneo'&&!car.beamModes.value.y
    const covered=car.opt?.covers&&car.flaps[0].rotation.x>-.51
    let aux=sidelights||covered?0:2
    for(const {o,s,amplitude} of car.lights){
      if(lowered&&car.flaps.includes(o.parent)||!lightsRoad(car,o))continue
      o.updateWorldMatrix(true,false)
      if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
      v.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld)
      const dipped=lowered&&o.userData.dipped
      const k=amplitude===1||dipped?(s<0?0:1):aux++
      if(k<2)(k===0?left:right).copy(v)
      for(let i=k*4;i<k*4+4;i++)centres.setXYZ(i,v.x,v.y,v.z)
    }
    glare.setDrawRange(0,aux*6);centres.needsUpdate=true
    if(!aux){root.visible=false;return}
    eye.lerpVectors(left,right,.5).sub(camera.position).normalize()
    const facing=-eye.dot(ahead)
    const amount=glow*.01724*Math.min(1.68,Math.pow(power,.78))
    strength.value=amount*(night?.765:.425)*T.MathUtils.smoothstep(facing,-.055,.83)
    uniforms.spread.value=.67+glow*.0075+(night?.19:0)
    clock.value=time
    uniforms.pixel.value=pixel*Math.min(1,size.value*1.14)
    uniforms.air.value=amount*(night?1.28:.36)
    flares.visible=strength.value>.001
    beams.visible=!sidelights&&!covered&&facing<.996
    dust.visible=!sidelights&&!covered&&particles>0
    dustGeo.setDrawRange(0,2*Math.round(particles*1.14))
  }
  return {update,hide(){root.visible=false},dispose(){
    root.removeFromParent()
    for(const o of root.children){o.geometry.dispose();o.material.dispose()}
  }}
}
