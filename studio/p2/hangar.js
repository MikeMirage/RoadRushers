import * as T from 'three'
import {floorDirt} from './floor-dirt.js'
import {createPollenca} from './film-pollenca.js'
import {createFilmStage} from './film-stage.js'
import {buildValley} from './foothills.js'
import {bayFocus,headlightAir} from './bay-optics.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {createCharacter} from '../../src/team-character.js'

// Shared service hall in metres for the car viewer and the in-game garage.
const pi=Math.PI
function painted(width,height,draw){
  const c=document.createElement('canvas')
  c.width=width;c.height=height
  draw(c.getContext('2d'),width,height)
  const texture=new T.CanvasTexture(c)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  return texture
}
const radius=10
// Keep the car, jacks and crew at their own scale. Only the surrounding
// building gets larger. All the floor artwork uses metres from the lift.
function concrete(c,w){
  c.translate(w/2,w/2);c.scale(w/22,w/22)
  c.fillStyle='#625e75';c.fillRect(-11,-11,22,22)
  function pool(x,y,rx,ry,color){
    c.save();c.translate(x,y);c.scale(rx,ry)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  pool(0,0,12,13,'#c7bbaff4')
  pool(-2,-8,10,8,'#ffe1adbd')
  pool(.6,.4,6.75,6.4,'#efc88fad')
  pool(-4.9,-3.61,4.2,3.31,'#ccb6ad91')
  // Project the real ten-metre loading opening. Multiple soft edges keep a
  // contact edge at the threshold that spreads towards the back of the shop.
  c.save();c.transform(1,0,.425,1,1.25,0)
  const ramp=c.createLinearGradient(0,-10,0,5.4)
  for(const [y,tint] of [[0,'#fff7d4'],[.42,'#ffdfa3'],[.83,'#ffe0b0'],[1,'#ffe4af']])ramp.addColorStop(y,tint)
  c.fillStyle=ramp
  for(let k=0;k<11;k++){
    const v=(k-5)*.038
    c.globalAlpha=.094
    c.beginPath();c.moveTo(-5,-10.1);c.lineTo(5,-10.1)
    c.lineTo(5+v,2.86+v);c.lineTo(-5-v,2.86+v);c.fill()
    c.globalAlpha=.04
    for(let j=-7;j<8;j++){
      const span=1.313
      c.fillRect(j*span+3-.57-v*.66,4.91-v,1.14+v*1.32,2.96+v*1.88)
    }
  }
  c.restore()
  for(let i=-3;i<=3;i++){
    c.fillStyle='#44354f26'
    c.fillRect(i*3.1-1.55,-10,.015,20);c.fillRect(-10,i*3.4-1.7,20,.015)
    c.fillStyle='#fff5d034'
    c.fillRect(i*3.1-1.53,-10,.009,20);c.fillRect(-10,i*3.4-1.68,20,.009)
  }
  for(const side of [-1,1]){
    c.fillStyle='#e6ad57a6';c.fillRect(side*5.6,-10,.08,20)
    for(let i=0;i<16;i++)c.fillRect(side*5.76,i*1.25-9.94,.066,.63)
    for(const end of [-1,1]){
      c.save();c.scale(side,end)
      c.fillStyle='#fffae4e9';c.fillRect(.39,2.65,1.31,.104);c.fillRect(1.6,1.65,.1,1.09)
      c.fillStyle='#dc9144';c.fillRect(1.6,1.2,.1,.301)
      c.fillStyle='#fff2d399';c.fillRect(3.72,6.86,.22,.86);c.fillRect(3.72,7.5,1.24,.22)
      c.restore()
    }
    pool(side*9.47,0,1.29,17,'#392d49d7')
    pool(0,side*9.64,17,.92,'#392d49bd')
  }
  for(const x of [-7.4,-2.85,3.9,7.32])pool(x,-9.6,2.6,3.6,'#fff09f29')
  let seed=14321
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<27800;i++){
    const x=rand()*19-9.5,y=rand()*19-9.5
    c.fillStyle=i%2?'#fde3c11c':'#4a35451b';c.fillRect(x,y,.018+rand()*.048,.01+rand()*.026)
  }
  for(let i=0;i<235;i++){
    c.fillStyle='#58414b13';c.fillRect(rand()*15-7.5,rand()*15-7.5,.084+rand()*.31,.013)
  }
}
// Paint the two static light bakes only on demand. The floor remains the
// receiver for the car shadow, headlights, exhaust and fitted underglow.
function nightFloor(c,w){
  c.translate(w/2,w/2);c.scale(w/22,w/22)
  c.fillStyle='#0d1123';c.fillRect(-11,-11,22,22)
  function pool(x,z,rx,rz,color){
    c.save();c.translate(x,z);c.scale(rx,rz)
    const light=c.createRadialGradient(0,0,0,0,0,1)
    light.addColorStop(0,color);light.addColorStop(1,color.slice(0,7)+'00')
    c.fillStyle=light;c.fillRect(-1,-1,2,2);c.restore()
  }
  pool(-4.1,-8,6.1,7.4,'#22529ff2')
  pool(0,0,8.4,7.2,'#454270d1')
  pool(0,0,4.3,4.8,'#8288aaa8')
  pool(0,0,2.25,2.9,'#1e1c3c96')
  let seed=3257
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  for(const side of [-1,1]){
    const rgb=side<0?'#15ceff':'#ff368e'
    c.save();c.scale(side,1)
    pool(6.4,0,4.8,13,rgb+'52')
    for(const z of [-6,-2,2,6]){
      pool(9.15,z,3.55,1.67,rgb+'73')
      pool(8.85,z,2.77,.62,rgb+'54')
      pool(8.71,z,2.1,.11,rgb+'77')
      for(let j=0;j<42;j++){
        c.fillStyle=rgb+'36'
        c.fillRect(6.4+rand()*2.91,z+(rand()-.5)*rand()*.41,rand()*.47,.01+rand()*.025)
      }
    }
    for(const end of [-1,1]){
      c.save();c.scale(1,end)
      const tint=side*end<0?'#aa7fff':rgb
      pool(4.4,9.09,2.9,3.03,tint+'61')
      pool(4.4,9.15,1.13,1.94,tint+'3f')
      c.fillStyle='#93a5da66'
      c.fillRect(5.6,.03,.052,9.96)
      for(let i=0;i<8;i++)c.fillRect(5.76,i*1.25+.065,.036,.63)
      pool(1.63,2.56,1.05,1.82,rgb+'68')
      pool(1.63,1.93,.41,1.5,rgb+'62')
      c.lineJoin='bevel';c.lineCap='butt'
      for(const [color,size] of [[rgb+'20',.31],[rgb+'45',.159],[rgb,.074],['#eefbff',.029]]){
        c.strokeStyle=color;c.lineWidth=size;c.beginPath()
        c.moveTo(.66,2.71);c.lineTo(1.39,2.71);c.lineTo(1.67,2.43);c.lineTo(1.67,1.53);c.stroke()
      }
      c.fillStyle='#c6d2edc0'
      for(let i=0;i<3;i++)c.fillRect(1.64,1.08+i*.133,.068,.076)
      c.fillRect(3.75,6.93,.13,.81);c.fillRect(3.75,7.61,.91,.13)
      c.restore()
    }
    c.restore()
  }
  for(const [x,z] of [[5.1,-8.47],[-8.48,5.6],[3.11,8.52],[8.5,3.37],[-5.1,-3.19]]){
    const side=Math.abs(x)>Math.abs(z)
    pool(x,z,side?1.6:2.22,side?2.22:1.6,'#ff98465a')
    pool(x,z,side?.87:1.65,side?1.65:.87,'#ffa96965')
  }
  for(let i=-3;i<=3;i++){
    c.fillStyle='#080c1a8a'
    c.fillRect(i*3.1-1.55,-10,.019,20);c.fillRect(-10,i*3.4-1.7,20,.019)
    c.fillStyle='#bcdcfc38'
    c.fillRect(i*3.1-1.53,-10,.012,20);c.fillRect(-10,i*3.4-1.68,20,.012)
  }
  for(let i=0;i<20500;i++){
    c.fillStyle=i%2?'#cddfff10':'#16163939'
    c.fillRect(rand()*19-9.5,rand()*19-9.5,.014+rand()*.061,.007+rand()*.021)
  }
}
// Single mesh for the wall washers and the bright centre of each LED strip.
// The lights face into the room. All geometry stays behind the tool islands.
function nightStrips(){
  const line=painted(8,192,(c,w,h)=>{
    const ramp=c.createLinearGradient(0,0,0,h)
    for(const [k,a] of [[0,0],[.25,.04],[.46,.34],[.483,.6],[.489,1],[.511,1],[.517,.6],[.54,.34],[.75,.04],[1,0]])
      ramp.addColorStop(k,'rgba(255,255,255,'+a+')')
    c.fillStyle=ramp;c.fillRect(0,0,w,h)
  })
  const shapes=[]
  for(let i=0;i<4;i++){
    const base=i===0||i===3?'#ff358a':'#24bfff'
    function lineSegment(x,y,w,h,rot,color){
      const piece=new T.PlaneGeometry(w,h).rotateZ(rot).translate(x,y,-radius+.355).rotateY(i*pi/2)
      const rgb=new T.Color(color).multiplyScalar(1.6),array=new Float32Array(12)
      for(let k=0;k<4;k++)rgb.toArray(array,3*k)
      piece.setAttribute('color',new T.BufferAttribute(array,3))
      shapes.push(piece)
    }
    for(const x of i===0?[-8,2,6]:[-6,-2,2,6]){
      lineSegment(x,3.7,3.44,2.02,pi/2,x<0&&i%2===0?'#30c4ff':base)
    }
    for(const x of i===0?[4,8]:[-8,-4,0,4,8]){
      lineSegment(x,2.14,3.55,1.48,0,x<0&&i%2===0?'#30c4ff':base)
      lineSegment(x,5.64,3.55,1.03,0,'#949aff')
    }
  }
  const mesh=new T.Mesh(mergeGeometries(shapes),new T.MeshBasicMaterial({map:line,vertexColors:true,
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}))
  mesh.name='Taller · Luminarias';shapes.forEach(o=>o.dispose())
  return mesh
}

function fascia(c,w,h,number){
  c.fillStyle='#123043';c.fillRect(0,0,w,h)
  c.fillStyle='#fcb43d';c.fillRect(0,h-.067*h,w,.067*h)
  c.fillStyle='#fff0da';c.font='italic 1000 127px sans-serif';c.fillText('PRL',62,156)
  c.fillStyle='#f8bb50';c.font='bold 40px sans-serif';c.fillText('R A L L Y   T E A M',67,219)
  for(let x=541;x<763;x+=58){
    c.beginPath();c.moveTo(x,0);c.lineTo(x+40,0);c.lineTo(x-77,h);c.lineTo(x-117,h);c.fill()
  }
  c.fillStyle='#fff9e4';c.font='italic 1000 216px sans-serif';c.fillText('0'+number,729,207)
}
export function createHangar(scene,renderer,{contact=false}={}){
  const stage=new T.Group();stage.name='Valle · Asistencia'
  const view=bayFocus(scene,renderer,stage,contact),air=headlightAir(scene),outside=buildValley(stage)
  const dusk={value:0}
  let revision=0
  const group=(parent,angle=0)=>{const g=new T.Group();g.rotation.y=angle;parent.add(g);return g}
  const crew=[],islands=[],walls=[],tableWalls=[]
  const lamp=new T.MeshBasicMaterial({color:'#ffecd0'}),lit=new T.MeshStandardMaterial({vertexColors:true,roughness:.72})
  // Tinted, depth-tested glazing. The valley seen through it has its own
  // depth, so the mullions remain nearer the lens than the mountains.
  const clerestory=new T.ShaderMaterial({
    uniforms:{dusk},transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 pane;varying vec3 eye;
      void main(){
        pane=uv;
        vec4 pos=modelViewMatrix*vec4(position,1.);
        eye=vec3(dot(pos.xyz,mat3(modelViewMatrix)[0]),pos.y,pos.z);
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`
      varying vec2 pane;varying vec3 eye;uniform float dusk;
      void main(){
        float line=pane.x-.36*pane.y+normalize(eye).x*.42;
        float glint=(1.-smoothstep(.1,.16,abs(line-.14)))+.44*(1.-smoothstep(.017,.026,abs(line-.36)));
        float edge=smoothstep(.43,.51,abs(pane.y-.5));
        vec3 sky=mix(vec3(.63,.85,1.),vec3(.14,.26,.64),dusk);
        gl_FragColor=vec4(sky,.087+edge*.11+glint*.089+.045*pane.y);
        #include <colorspace_fragment>
      }`
  })
  // A local strip on each tool board. Its illumination is evaluated on
  // the actual surfaces, without five extra shadow-casting lights.
  lit.onBeforeCompile=shader=>{
    shader.uniforms.dusk=dusk
    shader.vertexShader='attribute vec3 benchSpace; varying vec3 work;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n work=benchSpace;')
    shader.fragmentShader='varying vec3 work; uniform float dusk;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        float height=1.95-work.y;
        vec3 delta=vec3(max(0.,abs(work.x)-1.015),height,work.z);
        float reach=1.-smoothstep(.35,2.1,length(delta*vec3(1.52,1.,1.85)));
        float down=smoothstep(-.1,.3,height);
        float hot=exp(-.84*max(0.,height));
        vec3 pool=diffuseColor.rgb*vec3(1.,.58,.225);
        outgoingLight+=pool*reach*down*(.84+hot*1.49)*mix(.52,3.16,dusk);
        #include <opaque_fragment>`)
  }
  const steel='#42435a',teal='#234052',warm='#e5c798',black='#232231',alloy='#a3adbc',red='#c63638'
  const props=[]
  function piece(g,geom,tint,x,y,z,rot=0){
    const o=new T.Mesh(geom,tint==='light'?lamp:tint==='window'?clerestory:lit)
    o.position.set(x,y,z);o.rotation.z=rot;g.add(o);o.castShadow=o.receiveShadow=true
    if(o.material===lit){
      const co=new T.Color(tint),rgb=new Float32Array(geom.attributes.position.count*3)
      for(let i=0;i<rgb.length;i+=3)co.toArray(rgb,i)
      geom.setAttribute('color',new T.BufferAttribute(rgb,3))
    }
    props.push(o)
    return o
  }
  const block=(g,color,x,y,z,w,h,d,r=0,a=0)=>piece(g,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),color,x,y,z,a)
  function tube(g,color,x,y,z,r,d,rx=0){
    const o=piece(g,new T.CylinderGeometry(r,r,d,18),color,x,y,z);o.rotation.x=rx;return o
  }
  const dirt=floorDirt(stage)
  const ground=painted(1536,1536,concrete)
  ground.repeat.setScalar(20.14/22);ground.offset.setScalar((1-ground.repeat.x)*.5)
  const floor=new T.Mesh(new T.PlaneGeometry(20.14,20.14),new T.MeshBasicMaterial({map:ground}))
  floor.rotation.x=-pi/2;floor.position.y=-.027;floor.renderOrder=-4;stage.add(floor)
  function wheels(g,x,z,n){
    for(let i=0;i<n;i++){
      const y=.152+i*.304
      const tyre=piece(g,new T.TorusGeometry(.302,.114,9,28),black,x,y,z);tyre.rotation.x=pi/2;tyre.scale.z=1.32
      tube(g,'#343443',x,y,z,.27,.16)
      if(i===n-1)tube(g,steel,x,y+.082,z,.214,.021)
    }
  }
  function cabinet(g,x,z,tint=red){
    block(g,tint,x,.481,z,.792,.723,.49,.035)
    block(g,black,x,.858,z,.82,.056,.52,.018)
    for(let k=0;k<5;k++)block(g,alloy,x,.773-k*.131,z+.252,.699,.024,.045)
    for(const side of [-1,1])for(const front of [-1,1])tube(g,black,x+side*.275,.079,z+front*.18,.077,.049,pi/2)
  }
  function bench(g,x,tint=red){
    block(g,'#be8752',x,.904,-3.387,3.02,.092,.704,.02)
    for(const dx of [-1.36,1.36])for(const dz of [-.22,.22])block(g,teal,x+dx,.44,-3.368+dz,.093,.879,.11)
    block(g,'#705358',x,.47,-3.39,2.8,.042,.51)
    block(g,'#666275',x,1.501,-3.65,2.978,.837,.09,.018)
    for(let j=0;j<18;j++){
      const a=x-1.29+j*.15,y=1.622,l=.255+sinus(j)*.089
      block(g,alloy,a,y-l*.43,-3.584,.033,l,.035,.01)
      if(j%4===3)block(g,j%2===0?red:'#e49734',a,y-l,-3.577,.074,.171,.062,.025)
      else piece(g,new T.TorusGeometry(.041,.014,6,12,pi*1.49),alloy,a,y,-3.58,.88)
    }
    block(g,teal,x,1.997,-3.46,3.062,.087,.463,.015)
    block(g,'light',x,1.934,-3.276,2.86,.052,.09)
    const wash=new T.Sprite(haze)
    wash.scale.set(3.71,.506,1);wash.position.set(x,1.89,-3.14);g.add(wash)
    for(let j=0;j<6;j++){
      const a=x-.965+j*.169
      tube(g,[red,teal,warm][j%3],a,1.066,-3.398,.06,.231)
      tube(g,black,a,1.192,-3.398,.039,.036)
    }
    block(g,'#e4dac0',x+.63,.965,-3.292,.449,.023,.267).rotation.y=.227
    cabinet(g,x+.88,-3.235,tint)
  }
  function sinus(i){return Math.sin(i*71.18)}
  const radial=painted(96,96,(c,w)=>{
    const a=w/2,grad=c.createRadialGradient(a,a,0,a,a,a)
    for(const [at,alpha] of [[0,1],[.16,.84],[.5,.35],[.88,.036],[1,0]])grad.addColorStop(at,'rgba(255,255,255,'+alpha+')')
    c.fillStyle=grad;c.fillRect(0,0,w,w)
  })
  const haze=new T.SpriteMaterial({map:radial,color:'#ffdf91',opacity:.49,depthWrite:false,blending:T.AdditiveBlending})
  const shade=new T.MeshBasicMaterial({map:radial,color:'#281b3d',transparent:true,opacity:.76,depthWrite:false})
  const spill=painted(96,128,(c,w,h)=>{
    for(let j=0;j<h;j++){
      const u=j/h,r=13+34*u
      const g=c.createLinearGradient(w*.5-r,0,w*.5+r,0)
      for(const [f,a] of [[0,0],[.3,.68],[.5,1],[.7,.68],[1,0]])g.addColorStop(f,'rgba(255,255,255,'+a+')')
      c.fillStyle=g;c.globalAlpha=(1-u)**1.42
      c.fillRect(0,j,w,1)
    }
  })
  const tungsten=new T.MeshBasicMaterial({map:spill,color:'#ffbf66',blending:T.AdditiveBlending,
    depthWrite:false,transparent:true,opacity:.125,side:T.DoubleSide})
  tungsten.forceSinglePass=true
  function pendant(g,x){
    tube(g,black,x,3.216,-2.72,.015,1.03)
    piece(g,new T.CylinderGeometry(.073,.213,.189,24),teal,x,2.613,-2.72)
    tube(g,'light',x,2.511,-2.72,.191,.022)
    const shaft=new T.Mesh(new T.PlaneGeometry(1.71,1.74),tungsten)
    shaft.position.set(x,1.628,-2.72);g.add(shaft)
    const glow=new T.Sprite(haze);glow.scale.set(.94,.85,1);glow.position.set(x,2.486,-2.6);g.add(glow)
  }
  // The camera orbits inside the building. No camera-facing set or
  // disappearing back walls. The high roof is drawn from inside only.
  const sign=painted(1024,1152,(c,w)=>{
    for(let j=1;j<=4;j++){fascia(c,w,288,j);c.translate(0,288)}
  })
  const branding=new T.MeshBasicMaterial({map:sign})
  const roof=painted(768,768,(c,w)=>{
    c.fillStyle='#1b3441';c.fillRect(0,0,w,w)
    for(let i=0;i<6;i++)for(let k=0;k<4;k++){
      c.fillStyle='#254558';c.fillRect(9+i*128,7+k*192,110,178)
      const light=i===1||i===4
      c.fillStyle=light?'#fff8dc':'#445367'
      for(let j=0;j<7;j++)c.fillRect(16+i*128,16+j*23+k*192,96,19)
    }
  })
  const ceiling=new T.Mesh(new T.PlaneGeometry(20.35,20.35),new T.MeshBasicMaterial({map:roof}))
  ceiling.rotation.x=pi/2;ceiling.position.y=7.87;stage.add(ceiling)
  const girders=[]
  for(let j=-2;j<=2;j++){
    girders.push(new T.BoxGeometry(.18,.42,19.79).translate(j*4,7.67,0),
      new T.BoxGeometry(.31,.071,19.79).translate(j*4,7.468,0))
  }
  const rafters=new T.Mesh(mergeGeometries(girders),new T.MeshStandardMaterial({color:teal}))
  rafters.name='Taller · Cerchas';stage.add(rafters)
  girders.forEach(g=>g.dispose())
  for(let i=0;i<4;i++){
    const angle=i*pi/2,wall=group(stage,angle)
    const landscape=i===0
    const z=-radius
    if(landscape){
      block(wall,steel,-3,-.051,z-.024,10,.08,.108)
      block(wall,'#cc9744',-3,-.026,z+.106,10,.014,.108)
      block(wall,steel,-3,5.385,z+.067,10,.77,.102)
      for(let j=0;j<5;j++)block(wall,'#83828e',-3,5.106+j*.145,z+.17,10,.137,.104)
      block(wall,black,-3,4.996,z+.143,10,.112,.164)
    }
    // Blank spans carry the team signs. The rest are actual openings.
    const frames=[[],[[-2,9.91]],[[-9.91,-6],[2,9.91]],[[-9.91,-2],[6,9.91]]][i]
    const solids=[[[ -9.04,2.12],[6.04,8.12]],[[-6.05,8.1]],[[-2,8]],[[2,8]]][i]
    for(const [x,w] of landscape?solids:[[0,20.2]]){
      block(wall,teal,x,1.05,z,w,2.1,.16)
      block(wall,'#fff2d3',x,2.1,z+.12,w,.088,.051)
      block(wall,black,x,.1,z+.107,w,.219,.121)
    }
    for(const [x,w] of solids)block(wall,'#e6ccb5',x,3.846,z,w,3.52,.16)
    function panes(lo,hi,y,height,count,brace){
      const dx=(hi-lo)/count
      for(const sign of [-1,1])block(wall,steel,(hi+lo)/2,y+sign*height*.5,z,hi-lo,.103,.228)
      for(let j=0;j<count;j++){
        const x=lo+dx*(j+.5)
        piece(wall,new T.PlaneGeometry(dx-.024,height),'window',x,y,z)
        if(j>0)block(wall,steel,lo+dx*j,y,z+.016,.067,height,.143)
      }
      if(brace)block(wall,steel,(hi+lo)/2,y+.56,z+.038,hi-lo,.064,.126)
    }
    for(const [lo,hi] of frames){
      const x=(lo+hi)/2,w=hi-lo
      block(wall,'#e6ccb5',x,2.433,z,w,.69,.16)
      block(wall,'#e6ccb5',x,5.365,z,w,.52,.16)
      block(wall,teal,x,2.795,z+.04,w,.094,.23)
      panes(lo,hi,3.955,2.28,Math.round(w/1.337),true)
    }
    block(wall,steel,0,7.53,z,20.2,.77,.19)
    block(wall,steel,0,5.612,z,20.2,.493,.19)
    panes(-9.88,9.88,6.5,1.31,15,false)
    for(const x of landscape?[-9.9,-8,2,6,9.9]:[-9.9,-6,-2,2,6,9.9]){
      block(wall,steel,x,3.915,z+.152,.244,7.898,.33)
      block(wall,'#243646',x,1.13,z+.32,.333,2.26,.111)
      block(wall,'#eca243',x,.73,z+.387,.334,.139,.032)
    }
    block(wall,steel,0,5.65,z+.213,20,.31,.514)
    // Deep reveals catch daylight at grazing angles.
    block(wall,teal,0,7.27,z+.08,20,.17,.42)
    // Core equipment belongs to the building. Everything inside the centre
    // is either the hero car or a moving technician working on a part.
    const workshop=i===0?5.1:i===1?-5.6:i===2?-3.11:3.37
    const board=new T.Mesh(new T.PlaneGeometry(4.9,1.378),branding)
    const uv=board.geometry.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setY(j,(uv.getY(j)+3-i)*.25)
    board.position.set(workshop,3.92,z+.4);wall.add(board)
    const kit=group(wall);kit.position.z=z+3.91
    bench(kit,workshop)
    cabinet(kit,workshop+1.916,-3.17)
    if(i!==1)cabinet(kit,workshop-1.773,-2.86)
    for(const x of i===0?[7.95,-8.86]:[-8.65,7.74]){
      if(Math.abs(x-workshop)<1.88)continue
      wheels(kit,x,-3.05,4);wheels(kit,x+.857,-3.05,3)
    }
    if(i!==0){
      const x=i===3?-4.11:i===1?1.02:4.23
      for(let k=0;k<4;k++){
        const q=x+(k-1.5)*.777
        block(wall,k===1?red:teal,q,1.391,z+.57,.755,2.663,.841,.029)
        for(let j=0;j<4;j++)block(wall,black,q,2.53-j*.077,z+.996,.391,.027,.018)
        block(wall,alloy,q-.262,1.38,z+1.006,.044,.255,.022)
      }
    }
    const island=group(wall)
    if(i===1||i===3)islands.push({node:island,side:i===1?-1:1})
    if(i===1){
      // Free-standing tool island, facing the car, with over 4 m of clearance.
      island.position.set(3.19,0,-2.27)
      bench(island,0,'#e3a034');cabinet(island,-1.92,-2.42,'#e3a034');wheels(island,1.98,-3.02,3)
      pendant(island,-1.17);pendant(island,1.24)
      block(island,teal,0,3.8,-2.72,4.45,.116,.136)
      for(const x of [-1.495,1.491]){
        block(island,teal,x,1.9,-3.72,.072,3.82,.078)
        block(island,teal,x,3.8,-3.227,.078,.083,1.14)
      }
      const hose=new T.CatmullRomCurve3([v3(.81,3.77,-3.396),v3(.824,2.613,-3.33),v3(.482,2.16,-3.282),v3(.142,2.421,-3.294),v3(.299,3.065,-3.356)])
      piece(island,new T.TubeGeometry(hose,33,.022,8,false),'#263752',0,0,0)
      tube(island,steel,.31,3.07,-3.387,.236,.12,pi/2)
      tube(island,alloy,.31,3.07,-3.319,.122,.035,pi/2)
    }
    if(i===3){
      wheels(island,5.49,-4.91,3);wheels(island,6.31,-5.26,4)
      cabinet(island,4.57,-5.62)
    }
    // Contact immediately under the wall equipment, with a softer falloff
    // in front. The mobile pass does not need another live shadow map.
    const footprints=[[workshop,z+.65,5.91,2.09],[workshop+1.93,z+.84,1.61,1.38]]
    if(i!==1)footprints.push([workshop-1.79,z+1.02,1.91,1.64])
    for(const x of i===0?[7.95,-8.86]:[-8.65,7.74]){
      if(Math.abs(x-workshop)>=1.88)footprints.push([x+.4,z+.858,2.76,1.69])
    }
    const marks=footprints.map(([x,p,w,d])=>new T.PlaneGeometry(w,d).rotateX(-pi/2).translate(x,-.019,p))
    wall.add(new T.Mesh(mergeGeometries(marks),shade));marks.forEach(p=>p.dispose())
    // The soft contact patches must leave the frame with their island.
    if(i===1||i===3){
      const patches=(i===1?[[0,-3.38,4.42,2.02],[-1.92,-2.42,1.89,1.51],[1.98,-3.02,1.68,1.53],
        [-1.92,-2.42,1.26,1.09],[0,-3.38,3.74,1.36]]:[[5.46,-4.945,3.4,1.94]])
      const pieces=patches.map(([x,z,w,d])=>new T.PlaneGeometry(w,d).rotateX(-pi/2).translate(x,-.017,z))
      const contact=new T.Mesh(mergeGeometries(pieces),shade)
      pieces.forEach(p=>p.dispose());island.add(contact)
    }
    // Collapse both lit and unlit hardware. Nested furniture keeps its
    // authored transform. The upper windows have their own exposure.
    wall.updateWorldMatrix(true,true)
    for(const batch of [island,wall])for(const surface of [lit,lamp,clerestory]){
      const inv=batch.matrixWorld.clone().invert()
      const pieces=props.filter(o=>o.parent&&o.material===surface&&(batch===island)===(o.parent===island)).map(o=>{
        const geometry=o.geometry.index?o.geometry.toNonIndexed():o.geometry
        geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));o.removeFromParent()
        if(geometry!==o.geometry)o.geometry.dispose()
        return geometry
      })
      if(!pieces.length)continue
      const merged=new T.Mesh(mergeGeometries(pieces),surface)
      if(surface===lit){
        const {position,color}=merged.geometry.attributes
        const benchSpace=new T.BufferAttribute(new Float32Array(position.count*3),3)
        const movable=batch===island
        merged.geometry.setAttribute('benchSpace',benchSpace)
        for(let j=0;j<position.count;j++){
          const y=position.getY(j)
          benchSpace.setXYZ(j,position.getX(j)-(movable?0:workshop),y,
            position.getZ(j)+(movable?3.31:9.4))
          const occlusion=.64+.36*T.MathUtils.smoothstep(y,0,1.7)
          const sun=1+.24*T.MathUtils.smoothstep(y,1.8,5.9)
          color.setXYZ(j,color.getX(j)*occlusion*sun,color.getY(j)*occlusion*sun,color.getZ(j)*(.68+occlusion*.32))
        }
      }
      merged.receiveShadow=false;batch.add(merged)
      pieces.forEach(p=>p.dispose())
    }
    walls.push(wall)
    props.length=0
  }
  // Small mirrored glints on the polished surface. Derive the front
  // positions from the actual lenses (including deployable ones).
  function carGlints(){
    const geometry=new T.PlaneGeometry(1,1).rotateX(-pi/2)
    const material=new T.MeshBasicMaterial({map:radial,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,toneMapped:false})
    const front=material,back=material.clone()
    // Backlight the crossing from each car's own headlamp positions.
    const halo=new T.SpriteMaterial({map:radial,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,toneMapped:false})
    const beams=[0,1,2,3].map(()=>{
      const sprite=new T.Sprite(halo)
      scene.add(sprite)
      return sprite
    })
    const forward=new T.Vector3()
    back.color.set('#ff1746')
    const pools=[front,front,back,back].map(mat=>{
      const mesh=new T.Mesh(geometry,mat)
      mesh.renderOrder=-1;mesh.name='Reflejo · Ópticas';scene.add(mesh)
      return mesh
    })
    return {
      hide(){for(const p of pools)p.visible=false;for(const p of beams)p.visible=false},
      project(car,glow=58,reverse=false){
        this.hide()
        if(!car)return
        const {body,materials,opt}=car
        const gain=materials.Faros.emissiveIntensity*glow/58
        front.color.copy(materials.Faros.emissive)
        front.opacity=Math.min(.69,gain*.31)
        back.opacity=Math.min(.75,.18+materials.Pilotos.emissiveIntensity*.24)
        body.updateWorldMatrix(true,false)
        forward.setFromMatrixColumn(body.matrixWorld,2)
        const scale=forward.length(),yaw=Math.atan2(forward.x,forward.z)
        for(const {o,s,amplitude} of car.lights){
          if(amplitude!==1||!gain)continue
          const mesh=pools[s<0?0:1]
          o.updateWorldMatrix(false,false)
          if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
          mesh.position.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld)
          if(reverse){
            halo.color.copy(front.color).multiplyScalar(.11)
            const j=s<0?0:2
            for(let i=0;i<2;i++){
              const beam=beams[j+i]
              beam.position.copy(mesh.position).addScaledVector(forward,.32)
              beam.scale.set(i?1.55:5.6,i?.64:3.6,1).multiplyScalar(scale)
              beam.visible=true
            }
          }
          mesh.position.addScaledVector(forward,.58);mesh.rotation.y=yaw
          mesh.position.y=-.006
          mesh.scale.set(1.02*scale,1,2.1*scale)
          mesh.visible=true
        }
        for(let i=0;i<2;i++){
          const mesh=pools[2+i]
          mesh.position.set((i?1:-1)*opt.axle*.83,0,(car.plateMount?.z??opt.rear-.73)-.285)
            .applyMatrix4(body.matrixWorld)
          mesh.position.y=-.006
          mesh.rotation.y=yaw
          mesh.scale.set(.74*scale,1,1.48*scale)
          mesh.visible=back.opacity>0
        }
      },
      dispose(){for(const p of [...pools,...beams])p.removeFromParent();halo.dispose();geometry.dispose();front.dispose();back.dispose()}
    }
  }
  let dark=false,afterHours
  function setNight(on){
    if(on===dark)return
    dark=on
    if(!afterHours){
      const surface=painted(1536,1536,nightFloor)
      surface.repeat.copy(ground.repeat);surface.offset.copy(ground.offset)
      const strips=nightStrips()
      stage.add(strips)
      afterHours={surface,strips,glints:carGlints()}
    }
    floor.material.map=on?afterHours.surface:ground
    outside.night(on);dusk.value=on?1:0
    afterHours.strips.visible=on
    if(!on)afterHours.glints.hide()
    lamp.color.set(on?'#fff5c9':'#ffecd0')
    lit.color.set(on?'#bbbde9':'#ffffff')
    ceiling.material.color.set(on?'#858fd9':'#ffffff')
    branding.color.set(on?'#b6c9ff':'#ffffff')
    haze.color.set(on?'#ffba56':'#ffdf91');haze.opacity=on?.72:.27
    tungsten.opacity=on?.39:.125
    shade.color.set(on?'#050824':'#281b3d')
  }
  function v3(...p){return new T.Vector3(...p)}
  function release(){for(const a of crew)a.dispose();crew.length=0}
  function suit(car,s){
    release();revision++
    const profile={paint:s.paint,accent:s.accent,foil:car.skin?.foil||s.rim||car.opt.rim,mechanic:true,simple:true}
    for(const [x,z,yaw] of [[-4.32,-1.72,-2.59],[-4.75,-3.11,-1.61],[-4.65,-4.83,.64]]){
      const a=createCharacter(profile)
      a.root.scale.multiplyScalar(1.03)
      a.root.position.set(x,0,z);a.root.rotation.y=yaw
      a.root.traverse(o=>{o.userData.onTable=true})
      stage.add(a.root);crew.push(a)
    }
  }
  const serviceShadows=[]
  for(const [x,z] of [[-4.32,-1.72],[-4.75,-3.11],[-4.65,-4.83]]){
    for(const step of [0,1]){
      const patch=new T.PlaneGeometry(.82,step?1.16:.64).rotateX(-pi/2).rotateY(.402)
      serviceShadows.push(patch.translate(x+.126*step,-.014,z+.27*step))
    }
  }
  const soles=new T.Mesh(mergeGeometries(serviceShadows),shade)
  stage.add(soles);serviceShadows.forEach(g=>g.dispose())
  // The AR cutaway shares the wall batches and signs, but keeps the
  // free-standing tools, mechanics and vehicle at their original scale.
  let plinth
  function tableFloor(table){
    if(table&&!plinth){
      plinth=new T.Group()
      const deck=floor.clone()
      deck.geometry=new T.PlaneGeometry(13.2,13.2)
      const uv=deck.geometry.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setXY(i,.5+(uv.getX(i)-.5)*13.2/20.14,.5+(uv.getY(i)-.5)*13.2/20.14)
      const edge=new T.Mesh(new RoundedBoxGeometry(13.26,.29,13.26,1,.055),new T.MeshStandardMaterial({color:teal}))
      edge.position.y=-.18
      deck.userData.onTable=edge.userData.onTable=true
      plinth.add(deck,edge)
      const glass=new T.MeshStandardMaterial({color:0x79a9bd,roughness:.29,metalness:.28})
      for(const wall of walls){
        const side=group(plinth,wall.rotation.y)
        side.scale.setScalar(.655)
        for(const part of wall.children){
          if(!part.isMesh)continue
          const copy=part.clone(false)
          if(part.material===clerestory)copy.material=glass
          copy.userData.onTable=true
          side.add(copy)
        }
        tableWalls.push(side)
      }
      stage.add(plinth)
    }
    if(plinth)plinth.visible=table
  }
  soles.userData.onTable=true
  for(const {node} of islands)node.traverse(o=>{o.userData.onTable=true})
  // The transparent shadow receiver lives in the car scene. Bring the
  // tools and resting team into that same light pass for an open table.
  let tabletop
  function openTable(on,service){
    if(!on&&!tabletop)return
    if(!tabletop){
      const root=new T.Group()
      root.name='AR · Herramientas'
      scene.add(root)
      const benches=islands.map(({node})=>{
        const pivot=group(root,node.parent.rotation.y)
        const copy=node.clone()
        copy.visible=true
        copy.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true})
        pivot.add(copy)
        return pivot
      })
      // Contact patches soften the projected shadow at the tyres and boots.
      // They remain available when the device has disabled shadow maps.
      const patch=new T.PlaneGeometry(1,1).rotateX(-pi/2)
      const ink=new T.MeshBasicMaterial({color:0x091122,transparent:true,opacity:.54,
        depthWrite:false,map:radial})
      const spots=Array.from({length:5},(_,i)=>{
        const o=new T.Mesh(patch,ink)
        o.scale.set(i ? .98 : 3.4,1,i ? .83 : 5.1)
        o.position.y=-.009
        root.add(o)
        return o
      })
      tabletop={root,benches,spots,patch,ink}
    }
    const {root,benches,spots}=tabletop
    root.visible=on
    const parent=on?root:stage
    for(const a of crew)if(a.root.parent!==parent)parent.add(a.root)
    if(!on)return
    benches.forEach((o,i)=>{o.visible=islands[i].node.visible})
    let i=1
    function contactAt(o){
      if(!o.visible||i>=spots.length)return
      const patch=spots[i++]
      o.getWorldPosition(patch.position)
      patch.position.y=-.009
      patch.visible=true
    }
    if(service)for(const o of service.children){
      if(o.name==='PRL_Crew')contactAt(o)
    }
    else for(const a of crew)contactAt(a.root)
    while(i<spots.length)spots[i++].visible=false
  }
  const dir=new T.Vector3()
  let previous=-10,circuit,port
  return {
    suit,
    update(camera,enabled,assist,t,night=false,car=null,settings,motion,table=false,bare=false,service=null){
      if(!bare)openTable(false)
      if(!!stage.userData.table!==table){
        tableFloor(table)
        stage.userData.table=table
        revision++
      }
      const onTrack=!!motion
      if(dirt.update(enabled&&!onTrack?car:null,(settings?.dust??0)*.01,night))revision++
      const drift=motion?motion.distance/32:settings?.sweep?t*.16:0
      car?.reflection?.value.set(drift,Math.cos(motion?.yaw||0),night?1:0,Math.sqrt((settings?.gleam??23)/23))
      if(!enabled){
        air.hide();view.hide();afterHours?.glints.hide()
        return
      }
      // Share the focus pass (including its depth attachment) with the grid.
      // A location cut must invalidate it even when the lens is paused.
      if(stage.visible===onTrack){
        stage.visible=!onTrack
        if(circuit)circuit.root.visible=false
        if(port)port.root.visible=false
        revision++
      }
      let set
      if(onTrack){
        if(motion.chill)port??=createPollenca(stage.parent)
        else circuit??=createFilmStage(stage.parent)
        if(port)port.root.visible=!!motion.chill
        if(circuit)circuit.root.visible=!motion.chill
        set=motion.chill?port:circuit
        set.setNight?.(night);set.drive(motion)
      }
      setNight(night)
      if(night&&motion?.chill&&car?.materials.Faros){
        const lamp=car.materials.Faros
        lamp.emissiveIntensity=Math.max(lamp.emissiveIntensity,1.25)
      }
      if(night)afterHours.glints.project(car,settings?.glow,motion?.chill&&motion.shot===14)
      const glow=motion?.chill&&motion.shot===14?10:onTrack?(settings?.glow??58)*.68:settings?.glow
      air.update(camera,car,t,night,glow,onTrack?0:settings?.motes,renderer.getPixelRatio())
      if(onTrack){
        view.update(camera,night,car,motion.chill?motion.time:motion.distance,false,motion.chill?10:settings?.tilt??43,{...motion,shot:motion.shot+(motion.chill?7:0),root:set.root})
        return
      }
      camera.getWorldDirection(dir)
      // The service camera can orbit higher than the underside of the roof.
      rafters.visible=camera.position.y<7.21
      // Cull the near island before a low-angle orbit could put it
      // between the lens and the car. The distant architecture stays put.
      if(table){
        const distance=Math.hypot(camera.position.x,camera.position.z)
        for(const side of tableWalls){
          const a=side.rotation.y
          const facing=camera.position.x*Math.sin(a)+camera.position.z*Math.cos(a)
          // Hysteresis keeps a side wall from flickering as the phone jitters.
          side.visible=facing>distance*(side.visible?.04:.12)
        }
      }
      const toward=dir.x+dir.z
      for(const {node,side} of islands)node.visible=toward*side>-.48||dir.y<-.82
      soles.visible=crew.length>0&&!assist&&islands[0].node.visible
      for(const a of crew)a.root.visible=soles.visible
      if(soles.visible&&(t-previous>1/15||t<previous)){
        crew.forEach((a,j)=>a.pose(j===0?'lights':j===1?'idle':'tool',t*.456+j*.74,.46))
        previous=t;revision++
      }
      if(bare){
        openTable(true,service)
        view.hide()
        return
      }
      view.update(camera,night,car,revision,assist,table?0:settings?.tilt)
    },
    dispose(){
      tabletop?.root.removeFromParent()
      tabletop?.patch.dispose();tabletop?.ink.dispose()
      dirt.dispose();release();circuit?.dispose();port?.dispose();air.dispose();view.dispose();outside.dispose();stage.removeFromParent()
      stage.traverse(o=>{if(o.isMesh)o.geometry.dispose()})
      if(afterHours){
        afterHours.glints.dispose();afterHours.surface.dispose()
        afterHours.strips.material.map.dispose();afterHours.strips.material.dispose()
      }
      for(const resource of [roof,ceiling.material,rafters.material,spill,tungsten,branding,sign,radial,haze,shade,lit,lamp,clerestory,ground,floor.material])resource.dispose()
    }
  }
}

// Reuse the existing four lights, including the only shadow map. Snapshot
// the daytime values on entry so even custom studio presets round-trip.
export function garageLighting(scene,lights,shadow){
  const tones=['#a6b2ff','#e7efff','#5bdaff','#ff519e']
  const tint=lights.map(()=>new T.Color()),power=[]
  const shade=new T.Color(),savedKey=new T.Vector3()
  const key=lights[1]
  let mode='studio',room,opacity,passing=false
  return function illuminate(on,inside=false,azimuth=245,motion){
    if(passing){
      // Restore the unmodulated bay rig before changing presets.
      lights[2].intensity=power[2]*.74+1.1
      lights[3].intensity=power[3]*.48+1.68
      passing=false
    }
    const next=on?'night':inside?'day':'studio'
    if(next!==mode){
      if(mode==='studio'){
        room=scene.environmentIntensity
        shade.copy(shadow.color);opacity=shadow.opacity
        savedKey.copy(key.position)
        for(const [i,light] of lights.entries()){
          power[i]=light.intensity;tint[i].copy(light.color)
        }
      }
      // Always derive both bays from the unmodified studio rig. Changing
      // the time of day cannot accumulate exposure or overwrite user values.
      scene.environmentIntensity=room*(on?.58:1)
      key.position.copy(savedKey)
      shadow.color.copy(shade)
      if(on)shadow.color.set('#090924')
      shadow.opacity=on?opacity*.72:inside?Math.min(.56,opacity*1.38):opacity
      for(const [i,light] of lights.entries()){
        light.color.copy(tint[i]);light.intensity=power[i]
        if(on){
          light.color.set(tones[i])
          light.intensity=power[i]*[.42,.66,.74,.48][i]+[0,0,1.1,1.68][i]
        }else if(inside){
          light.intensity*=[1.06,1.03,1.29,1][i]
        }
      }
      mode=next
    }
    if(mode==='day'){
      // The projection of the key matches the 0.425 slope of the open door.
      const a=T.MathUtils.degToRad(azimuth-245)+Math.atan(.425)-(motion?.yaw||0)
      key.position.set(-8.2*Math.sin(a),8.36,-8.2*Math.cos(a))
    }else if(motion&&on){
      // Light banks pass the windscreen and tail in sequence.
      const phase=motion.distance*2*pi/16
      lights[2].intensity*=.94+.31*Math.cos(phase+.83)
      lights[3].intensity*=.94+.41*Math.cos(phase-.83)
      passing=true
    }
  }
}

const preference='prl.garage.light'
export function garageNight(){
  try{return localStorage.getItem(preference)==='noche'}catch{return false}
}
export function bindGarageLight(button,initial,onChange){
  let night=initial
  function render(){
    button.hidden=false
    button.title=night?'Pasar al garaje diurno':'Pasar al garaje nocturno'
    button.setAttribute('aria-label','Garaje nocturno')
    button.setAttribute('aria-pressed',String(night))
    const shape=night?'<path d="M20.9 13.4A9 9 0 0 1 10.6 3.1a9 9 0 1 0 10.3 10.3ZM17 3v5m-2.5-2.5h5"/>':
      '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19"/>'
    button.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shape+'</svg><span>'+(night?'Noche':'Día')+'</span>'
  }
  button.onclick=()=>{
    night=!night
    try{localStorage.setItem(preference,night?'noche':'dia')}catch{}
    render()
    onChange(night)
  }
  render()
}
