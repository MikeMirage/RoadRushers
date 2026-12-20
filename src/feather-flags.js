import * as T from 'three'
import { ADVERTISING_BRANDS } from './advertising-brands.js'
import { rallyAnchor, bindRallyPiece } from './rally-anchors.js'

// Horizontal print plates. UV.x runs up the sail. The reverse is a second
// print, so the crest and lettering remain legible on the way back.
const inks=['#f7f9ff','#0376e9','#e91234','#101e3b']
const sponsors=['zumvia','pulsora','gripzen','frozik'].map(id=>ADVERTISING_BRANDS.find(b=>b.id===id))
export const FEATHER_PRINTS=['prl','prl-blue','prl-red','prl-night',...sponsors.map(b=>b.id)]

// Monogram from studio/identity/PRL-Azul.svg. Retain the overlap order
// of both ribbons. No font, network request or SVG decoder in the race.
const ribbons=[
  ["#008DF0","M-2 0H43V51H-2ZM43 51H62V102H42ZM61 0H282Q343 0 373 29L341 68Q325 47 277 47H61ZM373 360V184L429 128V360ZM630.5 207.5L667 193L694 194L747 240Q765 253 765 232V0H827V245C827 306 747 326 687 267ZM757 360L876 309H1105L1080 360Z"],
  ["#F01832","M-104 0H-53V51H-104ZM-53 51H-2V102H-53ZM61 58H276Q357 58 357 121Q357 166 234 156C259 156 264 150 264 128Q264 102 238 102H61ZM74 338V245Q74 217 105 217H253Q392 216 430 117C427 225 365 264 269 264H140V317ZM441 360V137Q441 117 463 117H506V360ZM340 67Q362 0 440 0H633Q738 0 738 108C738 188 716 217 655.5 233.5L630.5 207.5Q622 199 635 196Q683 184 683 114Q683 47 616 47H439Q379 47 364 99Q355 78 340 67ZM572 228Q537 188 632 184Q598 198 620 217L674 273C740 344 839 322 839 246V0H901V257H1130L1109 298H891Q854 360 758 360C680 360 651 321 572 228Z"],
  ["#008DF0","M0 360V127H140V156H242C313 156 352 148 356 112C362 167 325 205 251 205H95Q62 205 62 246V341ZM242 217C341 214 361 166 368 106Q378 58 441 58H611Q672 58 672 109Q672 174 626 186Q552 196 575 231L559 215Q508 158 577 156Q602 154 602 128Q602 102 578 102H461Q439 102 429 127C413 191 366 220 242 217Z"],
]
export function paintPRL(ctx,cx,cy,width,mono){
  ctx.save()
  ctx.translate(cx,cy);ctx.scale(width/1234,width/1234)
  ctx.transform(1,0,-.375,1,-445.5,-180)
  for(const [color,outline] of ribbons){
    ctx.fillStyle=mono||color
    ctx.fill(new Path2D(outline))
  }
  ctx.restore()
}

const symbols={
  burst:['M0-77 20-29 66-46 43-5 78 25 27 29 17 78-13 40-57 65-40 15-79-5-31-24-37-72-6-44Z',0],
  wave:['M-70 0Q-52-72-35 0T0 0T35 0T70 0',15],
  tread:['M-60-70-15-35-60 0-15 35-60 70M10-70 55-35 10 0 55 35 10 70',18],
  ice:['M0-75 65-37 65 38 0 75-65 38-65-37ZM0-60V60M-52-30 52 30M-52 30 52-30',11],
}

export function printAtlas(){
  if(typeof document==='undefined'||typeof Path2D==='undefined')return null
  const sheet=document.createElement('canvas')
  sheet.width=2048;sheet.height=320
  const ctx=sheet.getContext('2d')
  if(!ctx)return null
  for(let i=0;i<8;i++){
    const brand=sponsors[i-4],ink=brand?.foreground||(!i?'#111d3c':'white')
    ctx.save()
    ctx.translate((i%4)*512,Math.floor(i/4)*160)
    ctx.beginPath();ctx.rect(0,0,512,160);ctx.clip()
    ctx.fillStyle=brand?.background||inks[i];ctx.fillRect(0,0,512,160)
    ctx.save()
    ctx.transform(1,0,-.34,1,0,0)
    ctx.fillStyle=ink
    ctx.globalAlpha=.09
    for(let j=0;j<6;j++)ctx.fillRect(350+j*38,-2,22,166)
    ctx.globalAlpha=1
    if(!brand)ctx.fillStyle=i===2?'#102c52':'#f52338'
    ctx.fillRect(61,0,11,160)
    if(!brand)ctx.fillStyle=i===1?'#102c52':'#008df0'
    ctx.fillRect(75,0,5,160)
    ctx.restore()
    if(!brand){
      ctx.save()
      ctx.translate(121,29);ctx.scale(.262,.262);ctx.transform(1,0,-.375,1,104,0)
      for(const [color,outline] of ribbons){
        ctx.fillStyle=i===0?color:i===3&&color==='#F01832'?'#ff3546':ink
        ctx.fill(new Path2D(outline))
      }
      ctx.restore()
    }else{
      ctx.save()
      ctx.translate(440,80);ctx.scale(.51,.51)
      ctx.strokeStyle=ctx.fillStyle=ink;ctx.lineCap='round'
      const [path,weight]=symbols[brand.symbol]
      if(weight){ctx.lineWidth=weight;ctx.stroke(new Path2D(path))}
      else ctx.fill(new Path2D(path))
      ctx.restore()
      ctx.save()
      ctx.fillStyle=ink;ctx.font='italic 900 84px Arial, sans-serif'
      ctx.translate(83,109);ctx.scale(303/ctx.measureText(brand.name).width,1)
      ctx.fillText(brand.name,0,0)
      ctx.restore()
    }
    ctx.fillStyle='#0b1626';ctx.fillRect(0,0,512,8);ctx.fillRect(0,152,512,8)
    ctx.strokeStyle='rgba(255,255,255,.64)';ctx.lineWidth=1;ctx.setLineDash([4,3])
    ctx.beginPath();ctx.moveTo(0,6);ctx.lineTo(512,6);ctx.moveTo(0,154);ctx.lineTo(512,154);ctx.stroke()
    ctx.restore()
  }
  const tex=new T.CanvasTexture(sheet)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
}

const W=1.19, H=4.72, base=.54, bend=1.47
// A sprung carbon batten, flared sail, swivel and three sand spikes.
function featherGeometry(){
  const pos=[],uv=[],idx=[]
  const point=(x,y,z,u=-1,v=0)=>{pos.push(x,y,z);uv.push(u,v)}
  const quad=(a,b,c,d)=>idx.push(a,b,c,a,c,d)
  function tube(points,sides=5){
    const start=pos.length/3
    for(const [j,[x,y,r,angle=0]] of points.entries()){
      for(let i=0;i<sides;i++){
        const a=i*2*Math.PI/sides,rx=Math.cos(a)*r
        point(x+rx*Math.cos(angle),y-rx*Math.sin(angle),r*Math.sin(a))
        const k=start+j*sides+i,next=start+j*sides+(i+1)%sides
        if(j)quad(k-sides,k,next,next-sides)
      }
    }
  }
  const mast=[[0,-.18,.033],[0,base,.031],[0,H-bend,.024]]
  for(let j=1;j<=8;j++){
    const a=Math.PI*.5*j/8
    mast.push([W*(1-Math.cos(a)),H-bend+bend*Math.sin(a),.024,a])
  }
  tube(mast)
  tube([[0,-.14,.095],[0,.12,.096],[0,.19,.048],[0,.46,.045],[0,.49,.03]],6)
  for(let k=0;k<3;k++){
    const n=pos.length/3
    for(const [r,y,a] of [[0,.14,-.9],[0,.14,.9],[.42,.034,.09],[.42,.034,-.09],[.42,-.13,0]]){
      point((r||.1)*Math.sin(k*2.094+a),y,(r||.1)*Math.cos(k*2.094+a))
    }
    quad(n,n+1,n+2,n+3);idx.push(n+2,n+3,n+4)
  }
  // Uniform across the width, denser near the rounded, tensioned head.
  const start=pos.length/3,cols=8,rows=16
  for(let j=0;j<=rows;j++){
    const a=Math.max(0,j-10)/6*Math.PI*.5
    const left=W*(1-Math.cos(a)),high=H-bend+bend*Math.sin(a)
    for(let i=0;i<=cols;i++){
      const s=i/cols,x=left+(W-left)*s
      const y=j<=10?T.MathUtils.lerp(base+.36*s,H-bend,j/10):high
      point(x,y,0,(y-base)/(H-base),x/W)
      const k=start+j*(cols+1)+i
      if(i&&j)quad(k-cols-2,k-cols-1,k,k-1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
  g.boundingSphere.radius+=.44
  return g
}

// The moving free edge lags the pole. Derivatives of the two folds tilt
// the normals. Swivel, seam and curved spar stay rigid, including in shadow.
const wind=`
  uniform float breeze;
  attribute float plate;
  varying vec3 printUV;
  vec3 sail(vec3 p){
    float h=max(0.,(p.y-3.25)/1.47);
    float u=clamp(p.x/1.19-1.+sqrt(max(0.,1.-h*h)),0.,1.);
    float phase=dot(instanceMatrix[3].xz,vec2(.41,.23));
    float t=breeze*3.55+phase;
    float gust=.80+.20*sin(breeze*1.8+phase);
    float ripple=sin(p.x*6.1+p.y*1.81-t)+.37*sin(p.x*10.-p.y*3.45-t*1.57);
    float flap=gust*u*(.16*ripple+.11*sin(p.y*1.42+breeze*2.));
    return p+vec3(-.17*abs(flap),.16*flap,flap+.085*u*u);
  }
`
function flex(shader,clock){
  shader.uniforms.breeze=clock
  shader.vertexShader=wind+shader.vertexShader
    .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      if(uv.x>=0.){
        vec3 a=sail(position);
        objectNormal=normalize(cross(sail(position+vec3(.01,0.,0.))-a,sail(position+vec3(0.,.01,0.))-a));
      }`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
      printUV=vec3(uv.x,uv.y,plate);
      if(uv.x>=0.)transformed=sail(position);`)
}
export function makeFeatherFlags(sites,clock){
  if(!sites.length)return null
  const geometry=featherGeometry(),map=printAtlas()
  const fabric=new T.MeshLambertMaterial({map,side:T.DoubleSide})
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  depth.onBeforeCompile=shader=>flex(shader,clock)
  fabric.onBeforeCompile=shader=>{
    flex(shader,clock)
    shader.fragmentShader='varying vec3 printUV;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        float sailMask=step(0.,printUV.x);
        diffuseColor.rgb=vec3(.021,.026,.041);
        #ifdef USE_MAP
          if(sailMask>.5){
            vec2 cell=vec2(mod(printUV.z,4.),1.-floor(printUV.z/4.));
            vec2 face=vec2(printUV.x,gl_FrontFacing?1.-printUV.y:printUV.y);
            vec2 st=(cell+clamp(face,vec2(.009,.017),vec2(.991,.983)))*vec2(.25,.5);
            diffuseColor.rgb=texture2D(map,st).rgb;
          }
        #endif
      `)
      .replace('#include <opaque_fragment>',`
        float fold=1.-abs(dot(vec3(0.,0.,1.),normal));
        outgoingLight=mix(outgoingLight,diffuseColor.rgb,.22*sailMask);
        outgoingLight+=sailMask*(diffuseColor.rgb+.21)*fold*fold*.18;
        #include <opaque_fragment>`)
  }
  fabric.addEventListener('dispose',()=>{depth.dispose();map?.dispose()})
  const mesh=new T.InstancedMesh(geometry,fabric,sites.length)
  mesh.customDepthMaterial=depth
  mesh.castShadow=mesh.receiveShadow=true
  mesh.name='feather-flags'
  const temp=new T.Object3D(),plates=[]
  for(const [i,site] of sites.entries()){
    temp.position.set(site.x,site.y,site.z)
    temp.rotation.set(-.14,site.heading,0,'YXZ')
    temp.scale.setScalar(site.scale??1)
    temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix)
    const index=FEATHER_PRINTS.indexOf(site.brand)
    plates.push(index<0?0:index)
    bindRallyPiece(mesh,i,rallyAnchor('flag',site.x,site.y,site.z,.11,H*temp.scale.x))
  }
  geometry.setAttribute('plate',new T.InstancedBufferAttribute(new Float32Array(plates),1))
  mesh.computeBoundingSphere()
  mesh.boundingSphere.radius+=H // soft poles can bend outside their static bounds
  return mesh
}
