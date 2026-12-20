import * as T from 'three'
import { rallyAnchor, bindRallyPiece } from './rally-anchors.js'

// All of the desert, including the foliage cutouts and the weathered arches,
// fits in six instanced batches. All dimensions are in track metres.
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

// A tilted, eroded shelf, undercut on one face and slumping outwards on
// the other. Unequal radii at every elevation break the stacked-disc shape.
function sandstone(pebble){
  const profile=pebble?
    [[-.56,.38,0x783443],[.04,.52,0xb84a29],[.52,.49,0xeb7334],[.9,.31,0xffa553],[1,0,0xffc06b]]:
    [[-.55,.49,0x7a3740],[-.01,.56,0xa43731],[.1,.56,0xc34b30],[.29,.47,0xec7334],
     [.35,.41,0xc55030],[.41,.385,0xa03735],[.45,.406,0xd85127],
     [.54,.422,0xe26d30],[.66,.392,0xe76c2e],[.77,.31,0xea7234],
     [.91,.317,0xf48038],[.981,.26,0xffaa55],[1,0,0xffb95c]]
  const n=pebble?10:19,positions=[],colors=[],indices=[]
  for(const [j,[v,r,tint]] of profile.entries()){
    const color=new T.Color(tint)
    if(r===0){
      // A common summit produces a continuous highlight across the crown.
      const top=positions.length/3
      positions.push(.096*v,v,-.15*v);colors.push(color.r,color.g,color.b)
      for(let i=0;i<n;i++)indices.push(top-n+i,top,top-n+(i+1)%n)
      break
    }
    for(let i=0;i<n;i++){
      const a=tau*i/n,cut=Math.sin(3*a+.6*v)+.61*Math.cos(5*a-.85)
      const erosion=.13*cut+.074*Math.sin(2*a+v*2.7)+.09*Math.cos(a+v*4)
      const wall=.5+.5*Math.sin(a-.84)
      const radius=r*(1+erosion+(pebble?0:.26*(.51-wall)*Math.sin(v*12)))
      const y=v+r*(.082*cut+.105*Math.cos(2*a+.18*v)+.06*Math.cos(a))+.095*r*Math.sin(3*a+v*5.)
      positions.push(radius*Math.cos(a)+.096*v,y,radius*Math.sin(a)-.15*v)
      const value=.97+.095*Math.cos(a*2+v*2)+.043*cut
      colors.push(color.r*value,color.g*value,color.b*value)
      if(j)ring(indices,n*j,i,n)
    }
  }
  return build(positions,indices,colors)
}

function rockMaterial(){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mat.customProgramCacheKey=()=> 'weathered-copper'
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec4 stone;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       stone=vec4(position, dot(instanceMatrix[3].xz,vec2(.61,.17))); `)
    shader.fragmentShader='varying vec4 stone;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float curl=sin(7.6*stone.x+stone.w+2.7*stone.y)+.44*sin(12.6*stone.z+6.2*stone.y);
        float bed=stone.y+.034*curl+.019*sin(14.2*stone.x+6.5*stone.z);
        float section=fract(4.5*bed+.57*sin(stone.w));
        float hair=abs(fract(section*3.+.41*curl)-.47);
        float erosion=1.-smoothstep(.73,1.,stone.y);
        float band=smoothstep(.02,.14,section)*(1.-smoothstep(.28,.53,section));
        float line=1.-smoothstep(.02,.14+fwidth(bed)*7.,hair);
        float split=sin(8.3*stone.x+5.*stone.z+stone.w+.2*curl+.35*bed);
        float crack=(1.-smoothstep(.0,.088,abs(split)))*smoothstep(-.34,.66,sin(7.*bed+stone.w));
        float grain=sin(dot(stone.xyz,vec3(34.,54.,32.)))*sin(dot(stone.xyz,vec3(24.,19.,36.)));
        diffuseColor.rgb*=1.+.027*grain+.054*curl+erosion*(.03-.17*band-.13*line-.26*crack);
        diffuseColor.g*=1.-.15*erosion*band;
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
  const props=[[],[],[],[],[],[]],limit=[55,232,31,80,106,42],pivot=new T.Object3D()
  // Keep the authored rock arch layout and clearing. Wind-polish its
  // components in the same batches as outcrops and irregular boulders.
  landmarks?.((p,yaw)=>{
    const c=Math.cos(yaw),s=Math.sin(yaw)
    return (x,y,z,w,h,l,_color,_shape,tilt=0)=>{
      pivot.position.set(p.x+x*c+z*s,p.height+y-h*.25,p.z+z*c-x*s)
      pivot.rotation.set(tilt,yaw,0,'YXZ');pivot.scale.set(w,h*.86,l);pivot.updateMatrix()
      props[1].push([pivot.matrix.clone(),.82+.06*y])
    }
  })
  const palms=[]
  function palm(m,side,offset,size){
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
  ])palm(m,side,d,s)
  function place(kind,m,side,d,w,h,l,angle=rand()*tau,across=Math.max(w,l)){
    if(props[kind].length>=limit[kind])return
    const t=((m/circuit.length)%1+1)%1
    const q=circuit.at(t,side*(circuit.widthAt(t)*.5+d))
    const {height,d:dist}=ground.at(q.x,q.z)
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
  for(let m=7;m<circuit.length;m+=10+rand()*10){
    if(m>136&&m<216)continue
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
  const shape=[sandstone(false),sandstone(true),cactus(),yucca(),grass(),datePalm()]
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      `outgoingLight+=diffuseColor.rgb*vec3(.14,.15,.16);
       #include <opaque_fragment>`)
  }
  const rock=rockMaterial(),leaves=foliageMaterial()
  props.forEach((items,i)=>{
    if(!items.length){shape[i].dispose();return}
    const mesh=new T.InstancedMesh(shape[i],i<2?rock:i<4?mat:leaves,items.length)
    const c=new T.Color()
    items.forEach(([matrix,value,anchor],n)=>{
      mesh.setMatrixAt(n,matrix);mesh.setColorAt(n,value.isColor?value:c.setRGB(value,value,value))
      bindRallyPiece(mesh,n,anchor)
    })
    mesh.name=['sandstone','cobbles','saguaro','yucca','grass','venue-leaf'][i]
    mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere()
    root.add(mesh)
  })
}
