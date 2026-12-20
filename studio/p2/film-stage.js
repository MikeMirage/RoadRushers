import * as T from 'three'
import {length,coursePoint,gantries,isLampPost,isBoard} from './film-lap.js'

// Curled boughs, not a solid cone. Each bough has a different falloff
// from the shaded collar to the sunlit tips. One mesh for the whole grove.
function firGeometry(rand){
  const xyz=[],tint=[]
  const top=new T.Color('#b0cf69'),face=new T.Color('#41845b'),shade=new T.Color('#173d51')
  function vertex([x,y,z,c]){xyz.push(x,y,z);tint.push(c.r,c.g,c.b)}
  for(let layer=0;layer<6;layer++){
    const h=.11+layer*.143
    const radius=.39-layer*.044
    const center=[0,h+.268,0,top]
    const count=(16-layer)*2
    const ring=[]
    for(let j=0;j<count;j++){
      const angle=j*2*Math.PI/count+layer*1.775
      const tip=j%2,extent=tip?.8+rand()*.35:.53+rand()*.26
      const r=radius*extent
      const col=tip?face.clone().lerp(top,.08+layer*.077):shade.clone().lerp(face,rand()*.63)
      ring.push([Math.sin(angle)*r,h+(1-tip)*.054+rand()*.052,Math.cos(angle)*r,col])
    }
    for(let j=0;j<count;j++){
      vertex(ring[j]);vertex(ring[(j+1)%count]);vertex(center)
    }
  }
  const tree=new T.BufferGeometry()
  tree.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  tree.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  tree.computeVertexNormals()
  return tree
}

// The grid is built on demand, in the same metric space as the service bay.
// Bake most of the colour into one instanced batch. Floodlights, the asphalt
// and the far sky each have a different response at night.
export function createFilmStage(parent) {
  const {sin,cos}=Math
  const root=new T.Group()
  root.name='Autódromo · Parrilla de salida'
  parent.add(root)
  const dusk={value:0},colour=new T.Color()
  let seed=927
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const parts=[],rig=new T.Object3D()
  function box(x,y,z,w,h,l,day,night,roll=0,pitch=0){
    rig.position.set(x,y,z)
    rig.rotation.set(pitch,0,roll)
    rig.scale.set(w,h,l)
    rig.updateMatrix()
    parts.push([rig.matrix.clone(),day,night])
  }
  const slab=(x,y,z,w,h,l)=>box(x,y,z,w,h,l,'#ede1cb','#6572a3')
  const steel=(x,y,z,w,h,l)=>box(x,y,z,w,h,l,'#48455d','#1b2143')
  const strip=(x,y,z,w,h,l)=>box(x,y,z,w,h,l,'#fff6d6','#9ffbff')
  // Grandstand, safety rails and roof trusses down the outside of turn one.
  for(let i=0;i<11;i++){
    const x=8.5+i*.51,y=.36+i*.33
    box(x,y,0,.52,.62,62,'#595e78','#19214e')
    for(let z=-30;z<30;z+=.56){
      if(rand()<.22)continue
      const k=Math.floor(rand()*5)
      box(x,y+.38,z,.31,.4,.43,['#e34a33','#2f5675','#efb351','#f5ece2','#4c6b92'][k],
        ['#ee546d','#2855a4','#f4b552','#6e7ec8','#484a8b'][k])
    }
  }
  for(let z=-30;z<=30;z+=5){
    steel(14,4,z,.24,8,.24)
    box(10.9,7.01,z,7.6,.19,.18,'#e4ccd1','#704591',.19)
    strip(8.1,6.24,z,.22,.09,3.5)
  }
  box(11,7.28,0,7.92,.32,63,'#3c4761','#161b42',.19)
  box(7.11,6.56,0,.12,.59,63,'#f44238','#fa3069')
  // Two-storey pit building with glass skyboxes and illuminated garage bays.
  steel(-12.7,3.45,0,5.8,7.2,66)
  for(let i=-8;i<=8;i++){
    const z=3.8*i
    slab(-9.65,2.28,z,.41,4.56,.32)
    box(-9.72,1.66,z+1.9,.25,3.29,3.42,'#38374b','#070b28')
    box(-9.51,3.75,z+1.9,.42,.81,3.76,i%3?'#e64e3a':'#0d6990',i%3?'#b32762':'#0c68ae')
    strip(-9.39,3.23,z+1.9,.34,.115,3.29)
    for(let j=0;j<2;j++){
      const c=rand()
      box(-9.6,5.63,z+.95+1.9*j,.47,1.91,1.84,c>.5?'#6684a4':'#647699',c>.74?'#e9c29e':c>.25?'#375cb0':'#1f356f')
    }
    for(let j=1;j<10;j++)steel(-9.55,j*.31,z+1.9,.112,.022,3.36)
    box(-9.01,4.32,z+1.9,1.95,.18,3.81,'#fcf3e9','#6475bb')
  }
  slab(-9.58,6.99,0,3.53,.44,66)
  strip(-7.79,6.82,0,.12,.114,66)
  for(const s of [-1,1]){
    const x=s<0?-4.54:6.74
    slab(x,.41,0,.38,.92,75)
    steel(x,.98,0,.42,.1,75)
    box(x-s*.21,.76,0,.02,.144,75,'#f44b35',s<0?'#fc2871':'#2ee5ff')
    for(let j=-12;j<=12;j++){
      const z=3*j
      steel(x,1.51,z,.065,1.66,.065)
      if(j%3===0){
        box(x-s*.21,.39,z,.034,.53,2.95,'#243a60','#162558')
        for(let k=-1;k<=1;k++)box(x-s*.235,.39,z+k*.42,.032,.395,.21,'#fbf4de','#a2c8ff',0,.54)
      }
    }
    steel(x,2.31,0,.06,.055,75)
    // A run of narrow fabric flags, kept clear of even the lowest lens.
    for(let i=-4;i<=4;i++){
      const z=7*i+2
      steel(x+s*.91,2.1,z,.045,4.32,.045)
      box(x+s*1.15,3.26,z,.51,2.3,.13,i%2?'#ed3836':'#1585a5',i%2?'#e42b76':'#1788d7',-.056)
      for(let j=0;j<3;j++)box(x+s*1.12,3.2+j*.26,z,.488,.088,.145,'#fff3de','#87bbfa',.36)
    }
  }
  // Start gantry, the five pairs of lamps, and checker boards.
  for(const z of gantries){
    for(const x of [-4.86,7.21]){
      steel(x,2.95,z,.36,6,.42)
      steel(x,4.9,z,.21,3.2,.29,x<0?-.78:.78)
    }
    box(1.18,5.91,z,12.69,1.61,.69,'#173257','#0c1d51')
    box(1.18,6.75,z,12.7,.084,.7,'#ff514a','#fc2573')
    strip(1.17,5.08,z,12.66,.088,.68)
    for(let i=0;i<7;i++)for(let j=0;j<3;j++)if((i+j)%2===0){
      for(const s of [-1,1])box(1.18+s*(3.15+i*.416),5.5+j*.42,z,.414,.414,.72,'#fffbe7','#9ceaff')
    }
    for(let i=-2;i<=2;i++){
      steel(1.18+i*.63,4.55,z,.54,.99,.28)
      for(const y of [4.35,4.76])box(1.18+i*.63,y,z,.31,.31,.34,'#fa3432','#ff2955')
    }
  }
  const posts=[]
  for(let i=-3;i<=3;i++)for(const s of [-1,1]){
    const x=s<0?-6.65:7.63,z=10*i+2.6*s
    steel(x,4.15,z,.13,8.33,.13)
    steel(x,8,z,.21,1.17,2.55)
    for(let j=0;j<5;j++)for(let k=0;k<2;k++)strip(x,7.77+k*.51,z+(j-2)*.49,.325,.41,.42)
    posts.push([x-s*.38,8,z])
  }
  // The concrete, ribbons, trees and lights are fixed in course coordinates.
  // Move the entire circuit by the inverse of the car pose so the car can
  // keep its precise editor transforms, including its normal and shadow maps.
  const surface=[],uv=[],indices=[]
  const trees=[],treeColour=new T.Color()
  for(let j=0;j<=length;j++){
    const d=j-128
    for(const offset of [-24,24]){
      const {x,z}=coursePoint(d,offset)
      surface.push(x,0,z);uv.push(offset,d)
    }
    if(j===length)break
    const v=j*2
    indices.push(v,v+2,v+1,v+1,v+2,v+3)
    const pit=Math.abs(d)<38
    if(pit)continue
    for(const side of [-1,1]){
      const a=side<0?-4.54:6.74
      const {x,z,yaw}=coursePoint(d+.5,a)
      function run(offset,y,w,h,l,sun,moon){
        box(x+offset*cos(yaw),y,z-offset*sin(yaw),w,h,l,sun,moon)
        parts.at(-1)[0].makeRotationY(yaw).scale(rig.scale).setPosition(rig.position)
      }
      const blueSide=(j>>3)%2
      run(0,.47,.23,.94,1.22,blueSide?'#2a568b':'#ece3d5',blueSide?'#14275d':'#534980')
      run(0,.98,.24,.063,1.22,'#ece9e2',side<0?'#ff4469':'#5ad8ff')
      if(j%4===0){
        run(0,1.27,.1,2.5,.1,'#495363','#2a3459')
        if(isLampPost(j)){
          run(.87*side,3.9,.14,7.8,.14,'#525574','#161d41')
          run(.87*side,7.45,.42,.94,2.18,'#fff2dc','#e4faff')
          posts.push([x+.56*side*cos(yaw),7.5,z-.56*side*sin(yaw)])
        }
      }
      if(j%4===0)for(const far of [false,true]){
        const b=coursePoint(d+rand()*2,a+side*((far?10:3)+rand()*5))
        const h=3.4+rand()*4.6+(far?2.1:0)
        box(b.x,h*.21,b.z,.24,h*.53,.24,'#593e43','#1a1c39')
        rig.position.set(b.x,.06,b.z)
        rig.scale.set(h*.85,h,h*.85);rig.rotation.set(.025,rand()*6,.038);rig.updateMatrix()
        trees.push([rig.matrix.clone(),(.65+rand()*.48)*(far?.67:1)])
      }
      if(isBoard(j)){
        run(side*.53,1.83,.128,1.13,5.28,'#202b56','#112965')
        run(side*.53,2.38,.135,.06,5.28,'#fe4c36','#41ebff')
        for(let a=-3;a<=3;a++){
          run(side*.44,1.83,.06,.49,.29,a%2?'#f7463a':'#fffbd3',a%2?'#ff4c90':'#63ddff')
          parts.at(-1)[0].compose(rig.position,rig.quaternion.setFromEuler(new T.Euler(.5,yaw,0,'YXZ')),rig.scale)
          parts.at(-1)[0].elements[12]+=a*.61*sin(yaw)
          parts.at(-1)[0].elements[14]+=a*.61*cos(yaw)
        }
      }
    }
  }
  const canopy=new T.InstancedMesh(firGeometry(rand),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),trees.length)
  for(const [i,[transform,shade]] of trees.entries()){
    canopy.setMatrixAt(i,transform)
    canopy.setColorAt(i,treeColour.set('#ffffff').multiplyScalar(shade))
  }
  root.add(canopy)
  const ribbon=new T.BufferGeometry()
  ribbon.setAttribute('position',new T.Float32BufferAttribute(surface,3))
  ribbon.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  ribbon.setIndex(indices)
  const boxes=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({toneMapped:false}),parts.length)
  for(const [i,part] of parts.entries())boxes.setMatrixAt(i,part[0])
  boxes.frustumCulled=false
  root.add(boxes)
  const glow=document.createElement('canvas')
  glow.width=glow.height=128
  const g=glow.getContext('2d')
  const radial=g.createRadialGradient(64,64,0,64,64,64)
  for(const [stop,strength] of [[0,1],[.1,.8],[.27,.27],[.57,.084],[1,0]]){
    radial.addColorStop(stop,'rgba(255,255,255,'+strength+')')
  }
  g.fillStyle=radial;g.fillRect(0,0,128,128)
  const corona=new T.SpriteMaterial({map:new T.CanvasTexture(glow),color:'#84dcff',blending:T.AdditiveBlending,depthWrite:false})
  for(const point of posts){
    const bulb=new T.Sprite(corona)
    bulb.position.set(...point);bulb.scale.set(7.6,5.8,1)
    root.add(bulb)
  }
  // Mipmapped, repeating grain. Derivatives filter the paint at grazing angles.
  const map=new Uint8Array(512*512)
  for(let i=0;i<map.length;i++)map[i]=(rand()+rand()+rand())*85
  const grain=new T.DataTexture(map,512,512,T.RedFormat)
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.generateMipmaps=true
  grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter
  grain.anisotropy=4;grain.needsUpdate=true
  const floor=new T.Mesh(ribbon,
    new T.ShaderMaterial({
      uniforms:{dusk,grain:{value:grain}},
      vertexShader:`varying vec3 point;varying vec3 local;
        void main(){point=vec3(uv.x,0.,uv.y);local=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`
        varying vec3 point;varying vec3 local;
        uniform float dusk;
        uniform sampler2D grain;
        float ink(float d){float a=max(.003,max(fwidth(point.x),fwidth(point.z))*.53);return 1.-smoothstep(-a,a,d);}
        float mark(vec2 a,vec2 b){vec2 d=abs(a)-b;return ink(max(d.x,d.y));}
        float roadNoise(vec2 p){return texture2D(grain,p).r-.5;}
        void main(){
          vec2 p=point.xz;
          vec3 eye=normalize(cameraPosition-local);
          float grit=roadNoise(p*vec2(.25,.072)), slate=roadNoise(p*vec2(.031,.012)), mottle=roadNoise(p*.0037);
          float grainScale=1.+grit*.53+slate*.24+mottle*.44;
          float edge=max(-p.x-2.91,p.x-5.18);
          vec2 q=vec2(p.x,mod(p.y+4.3,9.)-4.3);
          if(p.x>2.)q=vec2(p.x-3.25,mod(p.y+8.8,9.)-4.3);
          vec3 c=vec3(.155,.142,.172);
          float rub=abs(abs(q.x+.082*sin(p.y*.5)+.04)-.89);
          c*=.98-.19*exp(-21.*rub*rub)-.055*exp(-164.*rub*rub);
          c=mix(c,vec3(.11,.43,.37),ink(-edge));
          c=mix(c,mix(vec3(.89,.065,.036),vec3(.98,.86,.71),step(.5,fract(p.y*.36))),mark(vec2(edge-.47,0.),vec2(.32,60.)));
          c=mix(c,mix(vec3(.13,.24,.088),vec3(.07,.09,.134),1.-smoothstep(35.,42.,abs(p.y))),ink(1.31-edge));
          float grid=mark(q-vec2(0.,2.52),vec2(1.415,.064));
          grid=max(grid,mark(vec2(abs(q.x)-1.345,q.y-2.12),vec2(.065,.436)));
          grid=max(grid,mark(vec2(abs(q.x)-1.345,q.y+1.9),vec2(.065,.27)));
          grid=max(grid,mark(vec2(abs(q.x)-1.17,q.y+2.12),vec2(.232,.055)));
          grid*=ink(abs(p.y)-31.);
          grid=max(grid,ink(abs(edge+.068)-.065));
          float check=mark(p-vec2(1.,-3.58),vec2(4.,.397));
          vec2 square=floor((p+vec2(.2,3.98))/.4);
          c=mix(c,mix(vec3(.022,.023,.045),vec3(.93,.86,.79),mod(square.x+square.y,2.)),check);
          c=mix(c,vec3(.96,.87,.75),grid*(.964-max(0.,grit+slate-.24)*.63));
          c=mix(c,vec3(1.,.54,.038),ink(abs(p.y)-31.)*mark(vec2(abs(q.x)-1.35,q.y-.99),vec2(.089,.38)));
          c*=grainScale;
          float shade=1.-.55*smoothstep(1.95,5.8,abs(p.x-.31));
          vec3 day=c*shade*vec3(1.04,.96,.91);
          float fresnel=pow(1.-abs(eye.y),3.);
          float shadow=abs(fract((p.y+.2*p.x)/16.)-.5);
          day*=1.-.18*(1.-smoothstep(.021,.07,shadow));
          day+=vec3(1.,.78,.58)*(.05+.15*fresnel)*smoothstep(-.55,.83,eye.z)*grainScale;
          // Approximate a wet clear layer using the reflected eye and warped,
          // vertically stretched light cards anchored to the pit wall.
          vec3 night=c*vec3(.22,.33,.67)*shade;
          float ripple=slate*.13+mottle*.25+grit*.12;
          vec2 across=normalize(eye.xz+vec2(.0001));
          vec2 mirror=p-across*(1.63+2.3*fresnel+ripple);
          float neon=.12+.88*fresnel;
          float stripe=pow(max(0.,1.-abs(mirror.x+3.71)*.29),3.);
          night+=vec3(.97,.023,.23)*stripe*(.28+.82*neon)*grainScale;
          night+=vec3(.015,.42,.88)*pow(max(0.,1.-abs(mirror.x-4.1)*.26),3.)*(.38+neon)*grainScale;
          for(int i=0;i<2;i++){
            float side=i==0?-1.:1.;
            float pit=1.-smoothstep(35.,42.,abs(p.y));
            float dz=mix(16.,10.,pit);
            vec2 lamp=vec2(side*5.,floor((p.y-2.6*side*pit)/dz+.5)*dz+2.6*side*pit)-p;
            float angle=max(0.,dot(normalize(lamp),-across)+ripple*.22);
            float falloff=1.-smoothstep(dz*.35,dz*.5,abs(lamp.y));
            night+=vec3(.39,.66,.96)*pow(angle,21.)*neon*grainScale*falloff;
          }
          night+=vec3(.05,.11,.22)*smoothstep(.5,3.4,abs(local.z))*fresnel;
          gl_FragColor=vec4(mix(day,night,dusk),1.);
          #include <colorspace_fragment>
        }`
    }))
  floor.position.y=-.028
  const sky=new T.Mesh(new T.SphereGeometry(72,48,24),new T.ShaderMaterial({
    uniforms:{dusk},side:T.BackSide,
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);}`,
    fragmentShader:`
      varying vec3 ray;uniform float dusk;
      void main(){
        vec3 v=normalize(ray);
        float h=smoothstep(.0,.58,v.y);
        float sun=length(v-normalize(vec3(-.55,.26,-1.)));
        vec3 day=mix(vec3(1.,.735,.52),vec3(.105,.455,.95),h);
        day+=vec3(1.,.7,.31)*(.56*exp(-sun*4.)+1.75*exp(-sun*30.));
        vec3 night=mix(vec3(.26,.084,.264),vec3(.009,.019,.117),smoothstep(-.04,.3,v.y));
        night=mix(night,vec3(.001,.002,.026),h);
        float a=atan(v.x,v.z);
        float hill=.079+.05*sin(a*6.)+.033*sin(a*14.)+.009*sin(a*59.);
        vec3 c=mix(day,night,dusk);
        if(v.y<hill)c=mix(vec3(.38,.43,.55),vec3(.05,.04,.107),dusk);
        if(v.y<.056+.048*sin(a*9.)+.009*sin(a*45.))c=mix(vec3(.19,.26,.305),vec3(.019,.025,.065),dusk);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.frustumCulled=false
  root.add(floor,sky)
  let previous
  function setNight(night){
    if(previous===night)return
    previous=night;dusk.value=night?1:0
    corona.opacity=night?.88:.08
    canopy.material.color.set(night?'#5a70b1':'#ffffe8')
    for(const [i,[,sun,moon]] of parts.entries()){
      boxes.setColorAt(i,colour.set(night?moon:sun))
    }
    boxes.instanceColor.needsUpdate=true
  }
  function drive({origin,scale,yaw,x,z}){
    root.rotation.y=-yaw
    root.scale.setScalar(scale)
    root.position.set(x,0,z).applyQuaternion(root.quaternion).multiplyScalar(-scale).add(origin)
    root.position.y=0
  }
  return {root,setNight,drive,dispose(){
    root.removeFromParent()
    for(const mesh of [boxes,canopy,floor,sky]){mesh.geometry.dispose();mesh.material.dispose()}
    boxes.dispose();canopy.dispose();corona.map.dispose();corona.dispose();grain.dispose()
  }}
}
