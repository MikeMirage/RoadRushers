import * as T from 'three'
import {tramuntanaKit} from '../../src/tramuntana-kit.js'
import {albercutx} from './film-albercutx.js'
import {crossing} from './film-crossing.js'
import {port} from '../../src/formentor-port.js'
import {plants} from '../../src/formentor-fauna.js'
import {promenade} from '../../src/mallorca-promenade.js'
import {mediterranean} from '../../src/mallorca-coast.js'

// Only build the two strips seen by the camera. The editor keeps the car
// at the origin, so water and asphalt need their own stable local UVs.
export function createPollenca(parent){
  const root=new T.Group()
  root.name='Port de Pollença · Formentor'
  const coast=new T.Group(),mountain=new T.Group()
  root.add(coast,mountain)
  coast.userData.rallyAt={contactHeight:(x,z)=>z>205?Math.min(0,(x+7)*.065):0}
  const length=370
  const c={length,config:{mallorca:'formentor',markers:{salida:0,creueta:1,colomer:1,ramal:1,
    albercutx:1,baixada:1,platja:1,fumat:1,far:1,meta:1}},layout:{sections:[{from:0},{from:620}]},
    at:(t,x=0)=>({x,y:0,z:t*length,heading:0}),widthAt:()=>12,surfaceAt:()=>'asphalt',
    samples:[new T.Vector3(),new T.Vector3(0,0,length)]}
  const u={skogTime:{value:0},isWind:{value:new T.Vector2(2,1)},nightMix:{value:0},cloud:{value:0},
    bolt:{value:0},sunset:{value:.08},sunDir:{value:new T.Vector3(-.8,.39,.44).normalize()},
    horizon:{value:new T.Color(0xffead2)}}
  const kit=tramuntanaKit(c,coast,'formentor'),plant=plants(kit,u)
  port(kit,{platja:220},plant,u)
  const people=promenade(kit,p=>Math.abs(p.z-48)>p.span*.5+1.9)
  const kayakers=crossing(coast)
  // Underexpose just the reverse angle in the scenery pass. The car and
  // its lens flares are drawn afterwards, leaving the lamps at full power.
  const iris=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}`,
    fragmentShader:`varying vec2 p;
      void main(){
        float r=length((p+vec2(0.,.17))*vec2(1.,1.35));
        gl_FragColor=vec4(.001,.002,.009,.82+.165*smoothstep(.06,1.05,r));
      }`
  }))
  iris.name='Cine · Contrallum'
  iris.frustumCulled=false
  iris.renderOrder=1000
  coast.add(iris)
  mediterranean(c,root,u)
  const sea=root.getObjectByName('mallorca-mediterranean')
  u.coastView={value:new T.Matrix3()}
  u.skySun={value:u.sunDir.value.clone()}
  const skyMesh=root.getObjectByName('mallorca-horizon')
  // Preserve the open sea under the setting sun between the two capes.
  skyMesh.material.onBeforeCompile=s=>{
    s.uniforms.coastView=u.coastView
    s.vertexShader='uniform mat3 coastView;\n'+s.vertexShader.replace('*mat3(viewMatrix);','*mat3(viewMatrix)*coastView;')
    s.fragmentShader=s.fragmentShader.replace('float highFog=',`
      float gap=sunset*smoothstep(.79,.965,dot(heading,normalize(sunDir.xz)));
      farH*=1.-gap;nearH*=1.-gap;
      float highFog=`).replace('gl_FragColor=vec4(mix(ocean',`
        sky*=mix(vec3(1.),vec3(.16,.24,.52),nightMix);
        gl_FragColor=vec4(mix(ocean`)
    s.uniforms={...s.uniforms,sunDir:u.skySun}
  }
  sea.position.z=length/2
  sea.material.onBeforeCompile=s=>{
    s.uniforms.filmOffset=u.filmOffset
    s.fragmentShader='uniform vec3 filmOffset;\n'+s.fragmentShader
      .replaceAll('world.xz','((world.xz-filmOffset.xy)/filmOffset.z)')
      .replace('float coastal=', 'if(world.y<-20.)bay=vec2(0.);float coastal=')
  }
  u.filmOffset={value:new T.Vector3()}
  let seed=827
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  function texture(data){
    const map=new T.DataTexture(data,128,128,T.RedFormat)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=true;map.needsUpdate=true
    return map
  }
  const grain=texture(Uint8Array.from({length:16384},()=>255*random()))
  const sky=new Float32Array(16384)
  for(let n=4,g=.55;n<=64;n*=2,g*=.48){
    const grid=Float32Array.from({length:n*n},random)
    const at=(i,j)=>grid[(j%n)*n+i%n],mix=T.MathUtils.lerp
    for(let j=0;j<128;j++)for(let i=0;i<128;i++){
      const x=i*n/128,z=j*n/128,a=Math.floor(x),b=Math.floor(z)
      sky[j*128+i]+=g*mix(mix(at(a,b),at(a+1,b),x-a),mix(at(a,b+1),at(a+1,b+1),x-a),z-b)
    }
  }
  u.field.value=texture(Uint8Array.from(sky,f=>f*245))
  const b=kit.batch('pinar')
  const ground=b.frame(282)
  ground.box(7,-1.63,0,32,3.1,164,0xad9566)
  // Ochre sand slopes into the water below the llaüts at Formentor.
  ground.box(-16,-1.18,0,21,1.1,163,0xf2ce95,.065)
  for(let i=0;i<25;i++){
    const f=b.frame(205+i*6.4,-21.7)
    f.box(.3*Math.cos(i*1.7),-.994,0,.52,.018,6.65,0xffefcd)
  }
  for(let i=0;i<61;i++){
    const z=202+i*2.7
    b.frame(z).rock(17+random()*4,1,0,14,6+random()*11,9,0xc9ae91,.34,.2,z)
    plant(b,'scrub',c.at(z/length,6.8+random()),1+random(),0xc0cf76,z,false)
    if(i%3===0){
      plant(b,'pine',c.at(z/length,8+random()*3),1.4+random()*.8,0xfff4c5,z,false)
      if(i%12===0)plant(b,'pine',c.at(z/length,-7.6),1.2+random()*.51,0xfffbc8,z,false)
    }
    if(i%2===0)b.frame(z).rod(-6.67,.35,0,.27,.87,.27,0xffefd4)
  }
  // Continue the promenade inland beyond the last zebra crossing.
  const exit=b.frame(-55)
  for(const sign of [-1,1]){
    exit.box(sign*10,-.59,0,8,1.35,162,0xa69b85)
    exit.box(sign*10.6,.42,0,.5,.86,162,0xb1a492)
    for(let i=0;i<12;i++){
      const z=21-i*12.9+sign*2.8
      const f=b.frame(z,sign*7.9)
      f.rod(0,2.34,0,.14,4.7,.14,0x294352)
      f.glow(0,4.59,0,.47,.42,.47,0xffcd80)
      plant(b,'pine',f.point(sign*1.64,0,4),1.19+.37*Math.sin(i),0xe7d798,z,false)
      if(sign>0){
        f.box(8,3,0,8,8+2*Math.cos(i),12.7,0xb99576)
        for(let j=0;j<4;j++)f.glow(3.95,3.8,3*j-4,.08,1,1.1,0xf9ac5d)
      }
    }
  }
  for(let i=0;i<8;i++)exit.rock(15*i-40,0,-78,36,29+8*Math.cos(i),60,0x26344a,0,.3,i)
  const ridges=kit.batch('caps')
  // Distant headlands enclose the mouth of the bay.
  for(let i=0;i<80;i++){
    const z=i*8-140,h=3+17*(.5+.5*Math.cos(i*.21))+random()*11
    ridges.frame(0).rock(-253+random()*42,-6,z,92,h*2,74,0x92a9b5,.14,.22,i)
  }
  b.done();ridges.done()
  const road=new T.Mesh(new T.PlaneGeometry(12.55,length).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms:{grain:{value:grain},nightMix:u.nightMix,twilight:u.sunset,mountain:{value:0}},
    vertexShader:`varying vec2 p,local;
    void main(){p=position.xz;local=(modelMatrix*vec4(position,1.)).xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p,local;
    uniform float nightMix,twilight,mountain;
    uniform sampler2D grain;
    void main(){
      float x=abs(p.x);
      float grit=texture2D(grain,p*.27).r-.5;
      float mottle=texture2D(grain,p*.013).r-.5;
      float rubber=exp(-8.*pow(abs(abs(x-2.4)-.93),2.));
      vec3 c=vec3(.145,.143,.16)*(1.+.65*grit+.24*mottle-.14*rubber);
      float w=max(.008,fwidth(x));
      float dash=1.-smoothstep(.06-w,.06+w,x);
      dash*=1.-smoothstep(1.3,1.36,abs(mod(p.y,7.)-3.5));
      float rim=1.-smoothstep(.068-w,.068+w,abs(x-mix(5.68,4.75,mountain)));
      c=mix(c,vec3(.79,.753,.69),max(dash,rim)*(.92+grit*.34));
      c*=1.-.38*smoothstep(4.8,6.25,x);
      // Soft shade across the shoulder from the pine canopy.
      float z=p.y+185.;
      float leaves=texture2D(grain,p*.032).r;
      vec2 q=vec2(p.x+4.4,mod(z-210.1+3.7,24.3)-3.7);
      float crown=min(length(q),length(q-vec2(.2,8.1)));
      float shade=1.-smoothstep(2.1,4.9,crown+leaves+grit*.41);
      c*=1.-vec3(.48,.42,.31)*shade*smoothstep(202.,210.,z);
      c*=mix(vec3(1.),vec3(1.15,.75,.68),twilight);
      float reach=smoothstep(1.,3.,local.y)*(1.-smoothstep(6.,20.,local.y));
      float beam=1.-smoothstep(1.,2.8,abs(local.x)/(1.+.16*max(0.,local.y)));
      float lamp=exp(-.046*pow(abs(mod(z+3.1,14.23)-7.115),2.))*smoothstep(0.,6.,x);
      vec3 light=vec3(.082,.11,.23)+vec3(1.,.58,.21)*lamp*(1.-mountain)+vec3(1.6,1.63,1.45)*reach*beam;
      c*=mix(vec3(1.),light,nightMix);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }))
  road.position.set(0,-.029,length/2)
  const extension=road.clone()
  extension.position.z=-length/2
  coast.add(road,extension)
  const passRoad=road.material.clone()
  passRoad.uniforms={...road.material.uniforms,mountain:{value:1}}
  passRoad.vertexShader=passRoad.vertexShader.replace('p=position.xz','p=uv')
  const town=albercutx(mountain,plant,kit.types,passRoad,random)
  const nightLights=new T.Group()
  coast.add(nightLights)
  for(const z of [52.8,68.3,77,85.3]){
    const lamp=new T.PointLight(0xffab53,24,10,1.7)
    lamp.position.set(7,3.9,z)
    nightLights.add(lamp)
  }
  const crossingLamp=new T.PointLight(0xffdcac,0,14,1.65)
  crossingLamp.position.set(1,4.6,51)
  coast.add(crossingLamp)
  const dawn=new T.Color(0xffead2),dusk=new T.Color(0xff9b60),blue=new T.Color(0x293054)
  const daySun=u.sunDir.value.clone()
  const pivot=new T.Vector3()
  const caps=coast.children.filter(o=>o.name.includes('-caps-'))
  parent.add(root)
  return {root,drive(state){
    const {origin,scale,x,z,time,yaw,height=0,slope=0,shot}=state
    const high=state.pass||state.peak,night=shot>=10
    coast.visible=!high;mountain.visible=high
    town.visible=night
    // Keep the same number of lights in the port for both visits, so
    // switching to night does not recompile the promenade mid-travelling.
    for(const lamp of nightLights.children)lamp.intensity=shot===14?4:night?24:0
    for(const o of caps)o.visible=shot<8||night
    root.rotation.set(slope,-yaw,0,'XYZ')
    root.scale.setScalar(scale)
    pivot.set(x,height,z).applyQuaternion(root.quaternion).multiplyScalar(scale)
    root.position.set(origin.x,0,origin.z).sub(pivot)
    u.filmOffset.value.set(root.position.x,root.position.z,scale)
    u.skogTime.value=time
    u.windTravel.value=time*.004
    u.nightMix.value=night?1:0
    const sunset=night?0:.08+.92*T.MathUtils.smoothstep(time,12,40)
    u.sunset.value=sunset
    u.horizon.value.copy(dawn).lerp(dusk,sunset)
    if(night)u.horizon.value.copy(blue)
    if(shot<4)u.skySun.value.copy(daySun)
    else u.skySun.value.set(-1,.31-.31*T.MathUtils.smoothstep(time,13,47),.23).normalize()
    u.sunDir.value.copy(u.skySun.value).applyQuaternion(root.quaternion)
    root.updateMatrix()
    u.coastView.value.setFromMatrix4(root.matrix).multiplyScalar(1/scale)
    sea.position.y=high?-84:-1.02
    sea.position.z=high?0:length/2
    iris.visible=shot===14
    crossingLamp.intensity=shot===14?0:night?52:0
    if(!high){
      people(state,time,true)
      kayakers(time)
    }
  },dispose(){
    root.removeFromParent()
    const resources=new Set([grain,u.field.value])
    root.traverse(o=>{
      if(o.isInstancedMesh)resources.add(o)
      for(const a of [o.geometry,o.material,o.material?.map,o.customDepthMaterial])if(a)resources.add(a)
    })
    for(const r of resources)r.dispose()
  }}
}
