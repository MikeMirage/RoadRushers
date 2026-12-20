import * as T from 'three'
import { addRallyCamps } from './rally-camp.js'
import { makeFeatherFlags } from './feather-flags.js'
import { LOOSE_RADIUS, stoneFootprint } from './rally-boulders.js'
import { rallyAnchor, bindRallyPiece } from './rally-anchors.js'

// Track metres throughout. Scenery is batched by material and silhouette.
const tau=2*Math.PI

function build(points,indices,colors,uv){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices);g.computeVertexNormals()
  return g
}

function ring(indices,start,i,n){
  const a=start+i,b=start+(i+1)%n
  indices.push(a-n,a,b,a-n,b,b-n)
}

// Buried foot, battered wall, recessed bed and wind-polished cap. A broken
// buttress and a wider shelf share the same stone, but have different ridges.
const sections=22
function sandstone(pebble,fin=false){
  const profile=pebble?
    [[-.56,.38,0x76363e],[.06,.52,0xa7462c],[.53,.49,0xe46b33],[.87,.38,0xff9c4e],[1,0,0xffba61]]:
    fin?
    [[-.53,.49,0x75323c],[0,.536,0x973132],[.16,.49,0xc95531],[.28,.475,0xe78343],
     [.32,.416,0xa43f2c],[.37,.41,0xb14727],[.67,.39,0xe97735],[.74,.337,0xb9462c],
     [.8,.348,0xe4642d],[.91,.319,0xf98e40],[.96,.275,0xffaa4f],[.994,.177,0xffbe68],[1,0,0xfda851]]:
    [[-.54,.51,0x763044],[.01,.535,0x9a372e],[.19,.499,0xd76030],[.31,.442,0xeb7637],
     [.43,.403,0xb84b2c],[.47,.376,0x99372d],[.53,.421,0xde5b29],[.61,.424,0xee7534],
     [.8,.401,0xed7032],[.9,.37,0xfa8e40],[.959,.324,0xffae55],[.995,.235,0xffbb60],[1,0,0xffb057]]
  const n=pebble?8:sections,positions=[],colors=[],indices=[]
  for(const [j,[v,r,tint]] of profile.entries()){
    const color=new T.Color(tint)
    const lean=fin?-.127:.066, drift=fin?.048:-.063
    if(!r){
      const top=positions.length/3
      positions.push(lean,v,drift);colors.push(color.r,color.g,color.b)
      for(let i=0;i<n;i++)indices.push(top-n+i,top,top-n+(i+1)%n)
      break
    }
    for(let i=0;i<n;i++){
      const a=tau*i/n,x=Math.cos(a),z=Math.sin(a)
      const cut=Math.sin(3*a+.6*v)+.61*Math.cos(5*a-.85)
      const scarp=Math.max(0,Math.cos(a+(fin?.53:2.34)-.5*v))**10
      const rib=Math.sin(3*a+v*.72+(fin?2.3:0))
      const square=1/Math.pow(x**4+z**4,.25)
      const edge=pebble?1+.076*cut+.064*Math.cos(a+v*3):
        1+.057*rib+.037*cut+.72*(square-1)-.128*scarp+.033*Math.sin(a*7+v)
      const radius=r*edge
      const strata=.058*cut+.079*Math.cos(2*a+.2*v)+.073*Math.cos(a+(fin?1.8:0))
      const y=v+r*strata+.025*Math.sin(v*3.8+2*a)*r
      positions.push(radius*x+lean*v,y,radius*z+drift*v)
      const value=1+.06*rib-.19*scarp+.035*cut
      colors.push(color.r*value,color.g*value,color.b*value)
      if(j)ring(indices,n*j,i,n)
    }
  }
  return build(positions,indices,colors)
}

// A wind-cut cap on a narrow neck, a row of iron fins and a pale bed
// fractured along its bedding plane. The first two rings are buried so
// the silhouettes connect cleanly to both faces of a steep shelf.
const crags=[
  {name:'atlas-hoodoo',lean:.04,slope:.03,profile:[
    [-1,.51,0x693046],[.02,.51,0x993441],[.14,.38,0xc44e33],[.24,.31,0xf37136],
    [.31,.26,0x9f3731],[.42,.245,0xbc4230],[.69,.2,0xf58441],[.73,.215,0xaa382e],
    [.751,.33,0x8c2f2e],[.785,.425,0xaf482f],[.84,.447,0xe76934],
    [.956,.425,0xffae57],[.99,.332,0xffc878],[1,0,0xffb55c]]},
  {name:'atlas-fin',lean:.19,slope:.19,profile:[
    [-1.22,.51,0x773041],[.01,.52,0x92303a],[.21,.47,0xe66133],[.27,.375,0xff9047],
    [.29,.37,0xaa3633],[.35,.38,0xd95537],[.72,.32,0xbe4232],[.79,.318,0xff8849],
    [.824,.29,0xbe4632],[.944,.263,0xfb8541],[.982,.232,0xffb750],[1,0,0xff9748]]},
  {name:'atlas-shale',lean:-.027,slope:-.135,profile:[
    [-1.4,.46,0x673042],[.08,.54,0x9a3c45],[.22,.52,0xd36d42],[.26,.463,0xfd9146],
    [.31,.44,0xad452d],[.39,.49,0xca6338],[.55,.478,0xfa994c],[.6,.397,0xbb5533],
    [.72,.406,0x983235],[.749,.471,0xcd653d],[.82,.493,0xea8240],
    [.957,.455,0xffbd75],[.993,.359,0xffd893],[1,0,0xffc172]]}
]

function cragGeometry({profile,slope,lean}){
  const xyz=[],tri=[],colors=[],shade=new T.Color()
  for(const [j,[v,w,tint]] of profile.entries()){
    shade.setHex(tint)
    if(!w){
      const tip=xyz.length/3
      xyz.push(lean,1,0);colors.push(shade.r,shade.g,shade.b)
      for(let i=0;i<sections;i++)tri.push(tip-sections+i,tip,tip-sections+(i+1)%sections)
      break
    }
    for(let i=0;i<sections;i++){
      const a=tau*i/sections,c=Math.cos(a),s=Math.sin(a)
      const notch=Math.max(0,Math.cos(a+.26*v-.83))**12
      const curl=.068*Math.sin(3*a+v)+.036*Math.cos(6*a-1.3)-.15*notch
      const radius=w*(1+curl)/Math.pow(c**6+s**6,1/6)
      const height=v+w*(slope*s+.081*c+.047*Math.sin(a*3+.6*v))
      xyz.push(c*radius+Math.max(v,0)*lean,height,s*radius)
      const light=1-.27*notch+curl*.67
      colors.push(shade.r*light,shade.g*light,shade.b*light)
      if(j)ring(tri,sections*j,i,sections)
    }
  }
  return build(xyz,tri,colors)
}

// Pick the high side from the actual terrain on each bend. Leave gaps at
// lookouts and break up the cut bank with groups, never a continuous wall.
function dressPass(circuit,ground,props,rand,pivot){
  const length=circuit.length
  function rock(type,m,side,inset,w,h,l,twist=0){
    const t=m/length
    const p=circuit.at(t,side*(circuit.widthAt(t)*.5+inset))
    const {height,d}=ground.at(p.x,p.z)
    const across=w*.68+Math.abs(Math.sin(twist))*l*.61
    if(d<across+.67||height<1||Math.abs(p.y-height)>25)return
    // A shelf on the outside grows from the gorge, just short of the lip.
    const recessed=height<p.y-1.4
    if(recessed)h=Math.min(h,p.y-height+rand()*1.1)
    const rise=h*.065+.09
    pivot.position.set(p.x,height-rise,p.z)
    pivot.rotation.set(0,p.heading+twist+(side===1?Math.PI:0),0)
    pivot.scale.set(w,h,l);pivot.updateMatrix()
    const anchor=rallyAnchor('rock',p.x,height,p.z,.45*Math.min(w,l),h)
    const color=new T.Color(recessed?0xb698ad:type===1?0xfeb79b:0xffeed6)
    color.multiplyScalar(.86+.26*rand())
    props[7+type].push([pivot.matrix.clone(),color,anchor])
    ground.shade(p.x,p.z,.76*w,.32)
  }
  // Bands of distinct geology repeat on opposite faces of the massif.
  for(let m=1242;m<4700;m+=31+rand()*33){
    const t=m/length
    const p=circuit.at(t,circuit.widthAt(t)*.5+5)
    const wall=ground.at(p.x,p.z).height>p.y?1:-1
    const k=m<1580?2:m<2200?1:m<2590?2:m<3080?0:m<3680?2:m<4070?0:1
    const height=4.8+rand()*4.7
    if(k===0){
      rock(0,m,wall,5.7,5.4,height,4.9,.17)
      rock(0,m+4,wall,4.9,3.48,height*.67,3.4,-.29)
      rock(2,m-3,wall,3.43,3.17,1.95,4.42,.07)
    }else if(k===1){
      const skew=.21+rand()*.27
      for(let j=-1;j<=2;j++)rock(1,m+j*3.15,wall,4.7+.42*j,3.45,height*(1-.22*Math.abs(j)),3.2,skew)
    }else{
      const tilt=(rand()-.5)*.18
      rock(2,m-3,wall,5.9,6.4,height*.52,9.3,tilt)
      rock(2,m+3,wall,4.12,4.1,height*.34,7.8,tilt)
      rock(2,m+6,wall,2.67,2.24,1.27,3.9,-.14)
    }
    // Outward-facing clusters leave clear stretches for a fall.
    if(rand()<.7){
      rock(2,m+11,-wall,4,3.94,3.6,5.45,.08)
      rock(1,m+15,-wall,5.1,4.25,6.4,4.46,.18)
      rock(2,m+17,-wall,2.7,2.22,1.43,2.31,-.17)
    }
  }
}

function rockMaterial(){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  // Receiver top faces must not sample their own sunlit depth (striping).
  mat.shadowSide=T.BackSide
  mat.customProgramCacheKey=()=> 'weathered-copper'
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec4 stone;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       stone=vec4(position, dot(instanceMatrix[3].xz,vec2(.61,.17))); `)
    shader.fragmentShader='varying vec4 stone;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float curl=sin(7.6*stone.x+stone.w+2.7*stone.y)+.44*sin(12.6*stone.z+6.2*stone.y);
        float bed=stone.y+.021*curl+.022*sin(8.*stone.x+6.5*stone.z+stone.w);
        float edge=abs(fract(3.4*bed+.24*sin(stone.w))-.36);
        float wear=1.-smoothstep(.82,1.,stone.y);
        float band=1.-smoothstep(.01,.091,edge);
        float aa=max(fwidth(bed)*3.4,.004);
        float lip=1.-smoothstep(.002,.016+aa,abs(edge-.088));
        float joint=sin(8.*stone.x+3.6*stone.z+stone.w+.19*curl+.2*bed);
        float fissure=(1.-smoothstep(.012,.064+fwidth(joint),abs(joint)))*
          smoothstep(.08,.94,sin(6.*bed+stone.w));
        float grit=sin(dot(stone.xyz,vec3(96.,84.,62.)))*sin(dot(stone.xyz,vec3(128.,51.,103.)));
        float cap=smoothstep(.87,.993,bed+.016*grit);
        diffuseColor.rgb*=1.+.019*grit+.043*curl+wear*(-.24*band+.15*lip)-.23*fissure;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.57,.18),.28*cap);
        diffuseColor.rgb*=mix(vec3(.72,.59,.75),vec3(1.),smoothstep(-.09,.31,stone.y));
      `)
      .replace('#include <opaque_fragment>',`
        float shade=1.-smoothstep(.042,.76,reflectedLight.directDiffuse.r/max(diffuseColor.r,.001));
        outgoingLight=outgoingLight*mix(vec3(1.),vec3(.85,.72,.96),shade)+shade*vec3(.033,.013,.024);
        #include <opaque_fragment>`)
  }
  return mat
}

// The arms bend away from the trunk before turning upwards. Lower inner
// rings are compressed around the crook and the exposed ribs catch the sun.
function cactus(){
  const points=[],indices=[],colors=[]
  function stem(side,y,height,n){
    const base=points.length/3
    const profile=side?
      [[.065,0,.085,1.1,0x11504a],[.22,.04,.09,.76,0x284e39],[.257,.26,.087,.12,0x39733a],
       [.28,.87,.078,.05,0x679840],[.281,.978,.056,0,0x9dbc51],[.281,1,0,0,0xd1d960]]:
      [[0,-.22,.121,0,0x124335],[0,.12,.145,0,0x135741],[0,.68,.151,0,0x387539],
       [0,.9,.141,0,0x5c9848],[0,.975,.094,0,0xa9c955],[0,1,0,0,0xdbdd62]]
    for(const [j,[d,h,r,b,tint]] of profile.entries()){
      const color=new T.Color(tint)
      for(let i=0;i<n;i++){
        const a=tau*i/n,rib=i%2?1.05:.93,c=Math.cos(a),val=i%2?1.22:.72
        points.push(side*d+c*r*rib*Math.cos(b),y+h*height-side*c*r*Math.sin(b),r*rib*Math.sin(a))
        colors.push(color.r*val,color.g*val,color.b*val)
        if(j)ring(indices,base+j*n,i,n)
      }
    }
  }
  stem(0,0,1,12);stem(-1,.31,.43,8);stem(1,.5,.36,8)
  return build(points,indices,colors)
}

// Strong folded spines and deep green heart, flaring towards olive tips.
function yucca(){
  const positions=[],colors=[],indices=[]
  for(let i=0;i<12;i++){
    const a=i*2.399963,c=Math.cos(a),s=Math.sin(a),t=i/12
    const z=.76-.59*t,tip=.21+.87*t+.13*Math.cos(a*5)
    const row=positions.length/3
    const v=(d,w,h,tint)=>{
      positions.push(c*d-s*w,h,s*d+c*w)
      const color=new T.Color(tint);colors.push(color.r,color.g,color.b)
    }
    v(.02,-.078,-.14,0x163e3e);v(.02,.078,-.14,0x0f503d)
    v(.38*z,-.116,tip*.63,0x14694d);v(.34*z,0,tip*.77,0x78b548);v(.4*z,.116,tip*.64,0x259163)
    v(z,0,tip,i%3?0xb6d74e:0x6bd384)
    indices.push(row,row+2,row+3,row,row+3,row+1,row+1,row+3,row+4,row+2,row+5,row+3,row+3,row+5,row+4)
  }
  return build(positions,indices,colors)
}

// Packed one-channel silhouettes keep each visible blade in the shadow map
// without building individual leaflets. The left strip is solid for bark.
function foliageMaterial(){
  const w=128,h=256,pixels=new Uint8Array(w*h*4)
  const blades=Array.from({length:14},(_,k)=>({
    tilt:Math.sin(117.53*k),length:.48+.25*(Math.sin(39.54*k)+1),
    curve:.1*Math.cos(k*27),tone:.89+.16*Math.sin(k*38.32)
  }))
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const p=(j*w+i)*4,t=j/h,grass=i>=80
    let light=1,visible=true
    if(grass){
      const x=(i-104)/23
      let best=0
      for(const blade of blades){
        const d=t/blade.length
        if(d>1)continue
        const u=x-blade.tilt*(.16+.77*d*d)-blade.curve*d
        if(Math.abs(u)<.064*(1.18-d))best=Math.max(best,blade.tone)
      }
      light=best||.94;visible=best>0
    }else if(i>=8){
      const u=(i-44)/34,r=Math.abs(u),line=t*15.-1.71*r+.29*Math.cos(t*11.)+.084*Math.sin(46*t)+Math.sign(u)*.22
      const rib=line-Math.floor(line),gap=Math.abs(rib-.5)
      const slit=r>.47+.26*Math.sin(t*67.)&&gap>.51-.16*r*r
      visible=r<.93+.043*Math.sin(t*58.)&&!slit
      light=.8+.19*Math.sin(6.28*rib)-.11*r+.24*t+(r<.05?.33:0)
    }
    pixels[p]=pixels[p+1]=pixels[p+2]=Math.min(255,light*255)
    pixels[p+3]=visible?255:0
  }
  const map=new T.DataTexture(pixels,w,h,T.RGBAFormat)
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
  const mat=new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide,alphaTest:.31})
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float stalk=smoothstep(.61,.65,vMapUv.x);
      outgoingLight+=diffuseColor.rgb*mix(vec3(.075,.17,.21),vec3(.23,.17,.14),stalk);
      #include <opaque_fragment>`)
  }
  mat.addEventListener('dispose',()=>map.dispose())
  return mat
}

function datePalm(){
  const points=[],indices=[],colors=[],uv=[]
  for(let row=0;row<=5;row++)for(let i=0;i<7;i++){
    const t=row/5,a=tau*i/7,r=.178+.129*(1-t)**2
    points.push(Math.cos(a)*r+.44*t*t,-.27+4.17*t,Math.sin(a)*r+.14*t)
    const color=new T.Color([0x58302c,0x94452a,0x924219,0x7e421c,0x653420,0x472f23][row])
    colors.push(color.r,color.g,color.b)
    uv.push(.02,.5)
    if(row)ring(indices,row*7,i,7)
  }
  for(let k=0;k<15;k++){
    const a=k*2.399963,c=Math.cos(a),s=Math.sin(a),t=k/15
    const wide=.49+.104*Math.cos(11.4*k),r=2.69-.53*t+.24*Math.cos(k*4.8)
    const arch=.59+.24*Math.sin(a*5.13),sink=1.58-2.03*t
    const color=new T.Color(k<6?0x0e613d:k<12?0x328133:0x8db034)
    for(let j=0;j<=4;j++){
      const f=j/4,u=Math.sin(Math.PI*f),width=wide*(.14+.84*u),d=r*f
      const y=3.84+arch*u-sink*f*f,offset=.48*u*Math.sin(a*3.)
      const start=points.length/3
      for(let side=-1;side<=1;side++){
        const x=side*width+offset
        points.push(.44+d*c-x*s,y-.44*Math.abs(side*width),.14+d*s+x*c)
        uv.push((44+side*34)/128,.003+.994*f)
        const light=(1-.125*side)*(.76+.36*u+.11*f)
        colors.push(color.r*light,color.g*light,color.b*light)
      }
      if(j)for(let i=start;i<start+2;i++)indices.push(i-3,i-2,i,i,i-2,i+1)
    }
  }
  return build(points,indices,colors,uv)
}

function grass(){
  const points=[],indices=[],colors=[],uv=[]
  for(let n=0;n<8;n++){
    const a=n*2.399963,c=Math.cos(a),s=Math.sin(a),h=.63+.52*n/8,d=.69-.47*n/8
    for(let i=0;i<=2;i++){
      const t=i/2,y=h*t-.14,r=.07+d*t*t
      const color=new T.Color([0x843318,0xd67627,0xffda7d][i])
      const start=points.length/3
      for(const side of [-1,1]){
        const w=side*(.28+.14*t)
        points.push(c*r-s*w,y,s*r+c*w);uv.push((104+side*23)/128,.003+.994*t)
        colors.push(color.r,color.g,color.b)
      }
      if(i)indices.push(start-2,start-1,start,start,start-1,start+1)
    }
  }
  return build(points,indices,colors,uv)
}

export function copperCanyon(root,circuit,ground,landmarks){
  let seed=6577
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  const route=circuit.config.saharaRoute
  const mountain=route==='cumbre'
  const long=route==='macizo'||mountain
  const limit=mountain?[515,930,173,372,570,185]:long?[230,490,82,208,320,110]:route?[153,350,45,159,240,86]:[55,232,31,80,106,42]
  const props=[[],[],[],[],[],[]],pivot=new T.Object3D()
  // Keep the authored rock arch layout and clearing. Wind-polish its
  // components in the same batches as outcrops and irregular boulders.
  landmarks?.((p,yaw)=>{
    const c=Math.cos(yaw),s=Math.sin(yaw)
    return (x,y,z,w,h,l,_color,_shape,tilt=0)=>{
      pivot.position.set(p.x+x*c+z*s,p.height+y-h*.25,p.z+z*c-x*s)
      pivot.rotation.set(tilt,yaw,0,'YXZ');pivot.scale.set(w,h*.86,l);pivot.updateMatrix()
      // Only the two grounded abutments are solid. The lintel stays clear.
      const pos=pivot.position
      const pillar=y<1?rallyAnchor('rock',pos.x,p.height,pos.z,.46*Math.min(w,l),h):null
      props[1].push([pivot.matrix.clone(),.82+.06*y,pillar])
    }
  })
  const palms=[]
  function palm(m,side,offset,size){
    if(route)offset=Math.max(offset,size*2.95);
    const u=m/circuit.length,q=circuit.at(u,side*(circuit.widthAt(u)*.5+offset))
    const {height,d}=ground.at(q.x,q.z)
    if(d<Math.max(size*2.37,1.87)||height<-.42||ground.isWet?.(q.x,q.z)||props[5].length>=limit[5])return
    const scale=size*(.91+.13*Math.cos(m*1.47))
    pivot.position.set(q.x,height,q.z)
    pivot.rotation.set(0,m*2.39,0);pivot.scale.set(size,scale,size);pivot.updateMatrix()
    const anchor=rallyAnchor('palm',q.x,height,q.z,size*.28,scale*4.62)
    props[5].push([pivot.matrix.clone(),.9+.11*Math.sin(m),anchor])
    ground.shade(q.x,q.z,1.35*size,.46)
    palms.push(q)
  }
  for(const [m,side,d,s] of [
    [8,-1,2.63,.92],[12,-1,4.1,1.24],[26,1,2.55,.94],[31,1,3.68,1.06],
    [37,-1,3.47,1.22],[40,-1,2.52,.78],[54,1,2.73,.9],[58,1,4.2,1.23],[61,1,3.2,.74],
    [118,1,3.32,1.04],[122,1,4.5,1.23],
    [143,1,2.67,1.02],[146,1,4.63,1.32],[148,1,2.52,.76],[152,-1,3.96,1.22],
    [155,-1,2.32,.84],[163,1,2.66,1.13],[166.5,1,3.45,1.17],[167.9,1,2.49,.81],
    [171,-1,3.03,.93],[177,-1,4.25,1.23],[213,-1,3.31,1.09],
    [276,1,3.37,1.21],[283,1,2.38,.75],[328,1,2.75,.81],[332,1,3.91,1.15],
    [338,-1,4.26,1.35],[342,-1,2.7,.94],[379,-1,3.98,1.21],[383,-1,2.63,.88],
    [451,-1,3.49,1.08],[465,1,2.58,.94],[470,1,3.21,1.28],
    [478,-1,3.12,1.1],[481,-1,4.98,1.36],[513,1,3.52,1.16],
    [568,1,4.16,.91],[576,1,2.69,.74],[588,1,3.82,1.34],[596,1,2.68,.81],
    [626,-1,2.54,.92],[630,-1,4.13,1.23]
  ])if(!long||m>=136&&m<=178||m>280&&m<335)palm(m,side,d,s)
  function place(kind,m,side,d,w,h,l,angle=rand()*tau,across=Math.max(w,l)){
    if(props[kind].length>=limit[kind])return
    const t=((m/circuit.length)%1+1)%1
    const q=circuit.at(t,side*(circuit.widthAt(t)*.5+d))
    const {height,d:dist}=ground.at(q.x,q.z)
    if(ground.crossing&&ground.isWet(q.x,q.z))return
    if(mountain&&Math.abs(height-q.y)>(kind===0?4:1.65))return
    if(height<-.38||dist<Math.max(.39,across*(kind<2?.62:.28)))return
    if((kind===0||kind===2)&&palms.some(p=>(p.x-q.x)**2+(p.z-q.z)**2<(.41*w+.55)**2))return
    pivot.position.set(q.x,height-.045,q.z)
    pivot.rotation.set(kind===1?(rand()-.5)*.36:0,angle,kind===1?(rand()-.5)*.22:0)
    pivot.scale.set(w,h,l);pivot.updateMatrix()
    const radius=(kind===0?.43:kind===1?.46:kind===2?.18:.33)*Math.min(w,l)
    const anchor=rallyAnchor(kind<2?'rock':'plant',q.x,height,q.z,radius,h)
    const tint=.79+.38*rand()
    if(kind>1&&ground.isWet?.(q.x,q.z))return
    props[kind].push([pivot.matrix.clone(),tint,anchor])
    ground.shade(q.x,q.z,Math.max(1.32,w*.85),kind<2?.38:.26)
  }
  function clump(m,side,big){
    const d=1.09+rand()*1.41,k=.6+.88*rand()
    place(1,m+.77,side,d+.28,k,k*.61,k*.88)
    place(1,m+.21,side,d,k*.51,k*.33,k*.61)
    place(1,m+.69,side,d-.42,k*.3,k*.19,k*.34)
    place(4,m-.31,side,d-.1,k,k,k)
    place(4,m-.54,side,d+.23,k*.72,k*.72,k*.72)
    if(big){
      const w=1.02+rand()*.88
      place(2,m-1.43,side,d+.87,w,1.42+rand()*1.55,w)
      place(3,m-1.38,side,d,1.24,1.32,1.27)
    }else place(3,m+1.34,side,d+.22,.77,.88,.85)
  }
  // Sand caught around small outcrops produces broken shelves, lit from
  // above and casting their own shadow. Share the pebble batch and keep
  // the inner edge completely open for recovery.
  function shelf(m,side,lift,len,depth){
    const d=depth*.57+.37
    const p=circuit.at(m/circuit.length),n=props[1].length
    place(1,m,side,d,depth,lift,len,p.heading,depth+.14)
    if(props[1].length>n){
      const [matrix]=props[1][n]
      matrix.elements[13]-=lift*.48
      props[1][n][1]=new T.Color(1.03,1.29,1.38)
      props[1][n][2]=null // attached to the bank
    }
  }
  for(const side of [-1,1]){
    for(const [m,len,h,w] of [[141,3.1,.34,1.43],[148,1.04,.41,.7],[166,1.89,.52,1.11],[166.96,1.18,.23,.69]]){
      shelf(side===1?m:m+3.36,side,h,len,w)
    }
  }
  // First bend, mid-distance shelf and the two groups framing the chase shot.
  for(const [m,side,d,w,h] of [[158,1,6.7,7.6,3.62],[164,1,8.4,8.74,2.23],[170.2,1,7.1,7.29,2.62],[175,1,7.6,9.19,4.18],[182,1,7.13,9.92,7.37],[144,-1,6.81,8.17,4.83]]){
    place(0,m,side,d,w,h,w*.94)
  }
  for(const [m,s,b] of [[8,1,1],[15,-1,0],[168,1,0],[156,1,0],[163,-1,0],[145,-1,1],[159,1,1],[149,1,0],[152,-1,0],[175,1,1]])clump(m,s,b)
  for(const [m,side,d] of [[138,1,1.28],[148,1,1.8],[154.4,1,1.22],[159,1,1.59],[172,1,2.07],[164,-1,1.09],[151,-1,1.34],[143,-1,2.1]]){
    place(4,m,side,d,1.27,1.38,1.19)
    place(4,m+.56,side,d+.09,.88,.79,.96)
  }
  // A lower shelf and two distant outcrops lead into the sweep.
  for(const [m,d,w,h] of [[185,6.2,6.5,2.71],[204,7.25,9.22,6.11],[210,4.32,5.17,1.97]]){
    place(0,m,1,d,w,h,w*.93)
  }
  for(const [m,d,h] of [[181.2,2.7,1.28],[187.1,1.77,2.07],[201.7,2.86,2.34],[214.2,1.57,1.66]]){
    place(2,m,1,d,1.32,h,1.32,circuit.at(m/circuit.length).heading+.12)
    place(3,m-.31,1,d-.54,.83,.87,.85)
    place(4,m+.44,1,d+.19,1.02,1.12,.97)
  }
  if(route){
    // Alternate open sand, clustered date palms and sculpted slot canyons.
    // The stepped buttresses stand back from the timed line. Each tower
    // uses the same lower hull as its smaller, driveable neighbours.
    const ridges=long?
      [[25,1],[31,-1],[93,-1],[223,1],[285,-1],[370,1],[473,-1],[565,1],[623,-1],
       [704,1],[842,-1],[895,1],[1008,-1],[1120,-1],[1228,1],[1294,-1],[1406,1],[1557,-1]]:
      [[63,1],[151,-1],[226,1],[323,-1],[391,1],[519,-1],[588,-1],[695,1],[791,-1],[934,1]]
    if(mountain){
      // Alternate dense sandstone stacks and open views across the valley.
      for(let m=1720;m<circuit.length-100;m+=115+rand()*62){
        const normal=circuit.at(m/circuit.length).normal.x
        ridges.push([m,Math.sign(normal)*(m<.52*circuit.length?-1:1)||1])
      }
    }
    for(const [m,side] of ridges){
      const h=(long?17:13)+rand()*6
      for(const [delta,inset,w,l,scale] of [
        [-14,14,13,17,.47],[-5,16,15,18,.72],[4,15,14,19,1],
        [13,17,12,16,.8],[21,12,10,15,.45],[-8,8,8,10,.31],[6,9,9,11,.38]
      ]){
        const yaw=circuit.at((m+delta)/circuit.length).heading
        place(0,m+delta,side,inset,w,h*scale,l,yaw+.26*(rand()-.5),w)
      }
    }
    // Narrow red spires throw moving ribbons of shade across the race line.
    // Keep the silhouette staggered so both exits are clear in the chase cam.
    const spires=long?[[28,1],[53,1],[136,1],[242,1],[338,-1],[481,-1],[785,-1],[1116,-1],[1296,-1],[1587,-1]]:[[214,1],[484,-1],[737,-1],[934,1]]
    for(const [m,side] of spires){
      const yaw=circuit.at(m/circuit.length).heading
      const h=long?24:20
      place(0,m,side,7.9,9.6,h,10.45,yaw)
      place(0,m+5,side,8,8.4,h*.7,9.2,yaw+.14)
      place(0,m-3,side,5.1,6,h*.25,6.9,yaw-.13)
    }
    // Embed rock terraces down the steep abutments. These are below the
    // deck, outside the playable shoulder, and carry no floating colliders.
    const bridge=ground.crossing
    for(const sign of [-1,1])for(const side of [-1,1])for(let i=0;i<9;i++){
      const along=sign*(bridge.half-3.75-1.68*Math.sin(i*2.8))
      const u=bridge.edge+2.36+i*2.47
      const x=bridge.p.x+along*bridge.p.tangent.x+side*u*bridge.p.normal.x
      const z=bridge.p.z+along*bridge.p.tangent.z+side*u*bridge.p.normal.z
      const h=1.72+(.5+.5*Math.sin(i*5.13+side))*(bridge.height-1.6)
      pivot.position.set(x,-1.32,z);pivot.scale.set(4.3+rand(),h,4.12+rand()*2)
      pivot.rotation.set(.13*sign,i*.81,.065*side);pivot.updateMatrix()
      props[0].push([pivot.matrix.clone(),.79+.21*rand(),null])
    }
    const groves=long?[116,329,549,747,829,906,998,1123,1367,1482,1601]:[67,134,246,362,440,573,731,816,895]
    if(mountain)groves.push(1784,2063,2540,3168,3639,4180,4693,4894,5008,5221,5426,5498)
    for(const [i,m] of groves.entries()){
      const side=i%2?-1:1
      for(const [n,d,s] of [[-8,3.2,1.14],[-5,5,1.53],[-1,2.6,.88],[6,3.6,1.35],[9,5.6,1.17]]){
        palm(m+n,side,d,s)
        place(3,m+n-1.4,side,d-.82,1.55,1.49,1.6)
        place(4,m+n+.8,side,d-1.03,1.3,1.3,1.4)
      }
      palm(m+5,-side,4.1,1.42);palm(m+9,-side,3.2,1.05)
    }
  }
  for(let m=7;m<circuit.length;m+=10+rand()*10){
    if(m>136&&m<216)continue
    if(route&&ground.crossing&&m>ground.crossing.span.from-4&&m<ground.crossing.span.to+4)continue
    const side=rand()<.48?-1:1,w=4.68+rand()*6.54
    const h=1.56+rand()*5.27
    place(0,m,side,.7*w+.69+rand()*2.1,w,h,w*(.79+.34*rand()))
    if(w>7.32)place(0,m+4.74,side,w*.43+1.82,w*.61,h*.42,w*.63)
    clump(m+1.6,side,rand()>.29)
    place(3,m+6,-side,1+rand()*2.12,.87,.92,.86)
    place(4,m+5,-side,1.27,.73,.82,.79)
  }
  for(let m=1;m<circuit.length;m+=17+rand()*13){
    if(m>132&&m<185)continue
    shelf(m,rand()>.5?1:-1,.25+rand()*.4,1.8+rand()*1.81,1.15+rand()*.51)
  }
  // Scree uses the loose-stone impulse path. Keep its seed after the older
  // placements so neither the palm positions nor the fixed obstacles move.
  limit[1]=props[1].length+Math.ceil(circuit.length*.108)
  for(let m=12;m<circuit.length-6;m+=18+rand()*16){
    const side=rand()<.5?-1:1,d=.9+rand()*2.45
    for(let j=0;j<3;j++){
      const w=(.6+.34*rand())*(1-j*.27)
      place(1,m+j*(.76+rand()*.56),side,d+rand()*.85,w,w*.62,w*.83)
    }
  }
  const outcrops=props[0]
  props[0]=outcrops.filter((_,i)=>i%3!==1)
  props.push(outcrops.filter((_,i)=>i%3===1))
  const shape=[sandstone(false),sandstone(true),cactus(),yucca(),grass(),datePalm(),sandstone(false,true)]
  const names=['sandstone','cobbles','saguaro','yucca','grass','venue-leaf','sandstone-buttress']
  if(mountain){
    for(const type of crags){
      props.push([]);shape.push(cragGeometry(type));names.push(type.name)
    }
    dressPass(circuit,ground,props,rand,pivot)
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      `outgoingLight+=diffuseColor.rgb*vec3(.14,.15,.16);
       #include <opaque_fragment>`)
  }
  const rock=rockMaterial(),leaves=foliageMaterial()
  function batch(items,i){
    const mesh=new T.InstancedMesh(shape[i],i<2||i>=6?rock:i<4?mat:leaves,items.length)
    const c=new T.Color()
    items.forEach(([matrix,value,anchor],n)=>{
      mesh.setMatrixAt(n,matrix);mesh.setColorAt(n,value.isColor?value:c.setRGB(value,value,value))
      if(anchor?.kind==='rock'&&anchor.radius>=LOOSE_RADIUS)
        anchor.hull=stoneFootprint(shape[i],matrix,i===1?8:sections,anchor.y,anchor)
      bindRallyPiece(mesh,n,anchor)
    })
    mesh.name=names[i]
    mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere()
    root.add(mesh)
  }
  props.forEach((items,i)=>{
    if(!items.length){shape[i].dispose();return}
    if(!mountain)return batch(items,i)
    // The stage spans whole valleys. Cull each small area separately
    // while sharing the sculpted geometry and materials across sectors.
    const cells=new Map()
    for(const item of items){
      const e=item[0].elements,key=Math.floor(e[12]/108)*65536+Math.floor(e[14]/108)
      if(!cells.has(key))cells.set(key,[])
      cells.get(key).push(item)
    }
    for(const group of cells.values())batch(group,i)
  })
  dressCanyon(root,circuit,ground)
  addRallyCamps(root,circuit,ground,props)
}

// Short photo points at the gantry and the canyon lookout. Measure from
// the usable shoulder, not a fixed centre-line offset on wider layouts.
function dressCanyon(root,circuit,ground){
  const sites=[]
  const rows=[
    [-10.8,1,'pulsora'],[-10.8,-1,'gripzen'],
    [-5.2,1,'zumvia'],[-5.2,-1,'frozik'],
    [-.64,1,'prl-blue'],[-.64,-1,'prl-red'],
    [3.85,1,'prl'],[3.85,-1,'prl-night'],
    [192,-1,'zumvia'],[197.3,-1,'prl-blue'],[202.6,-1,'pulsora'],
  ]
  // A matched pair marks take-off from a distance, not the entire edge.
  if(circuit.config.saharaRoute)for(const {from,spec} of circuit.layout.sections){
    if(spec.id==='jump')rows.push([from+2,-1,'prl-red'],[from+2,1,'prl-blue'])
  }
  if(circuit.config.pointToPoint){
    for(const row of rows)if(row[0]<0)row[0]+=circuit.length
    for(const [i,m] of [964,1527,2141,2663,2935,3252,3961,4453,5054,5455].entries()){
      const side=i%2?1:-1
      rows.push([m,side,'prl'],[m+6,side,i%2?'gripzen':'frozik'])
    }
  }
  for(const [m,side,brand] of rows){
    const u=circuit.closed?(1+m/circuit.length)%1:Math.max(0,m/circuit.length),hero=brand.startsWith('prl')
    // The spar sits on the left of the print as seen from the grid.
    const offset=side*(circuit.widthAt(u)*.5+1.44)+.53
    const q=circuit.at(u,offset),{height,d}=ground.at(q.x,q.z)
    if(d<.7||height<-.25||ground.isWet?.(q.x,q.z))continue
    sites.push({x:q.x,y:height-.035,z:q.z,brand,
      heading:q.heading+Math.PI+side*.28,scale:hero?1.08:.95})
    ground.shade(q.x,q.z,.54,.46)
  }
  const flags=makeFeatherFlags(sites,root.userData.clock)
  if(flags)root.add(flags)
}
