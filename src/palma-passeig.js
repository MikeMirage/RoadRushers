import * as T from 'three';
import {frondMaterial,islandFoliage,woodlandTree,woodlandFloor} from './biome-foliage.js';
import {kit} from './sweden-landmarks.js';
import {bindRallyPiece,rallyAnchor} from './rally-anchors.js';
import {mares} from './palma-seu.js';
import {reliefMesh} from './palma-parc.js';

const iron=0x263943,sand=0xe9c493,cream=0xffe8bc,wood=0x9e542e;

// Keep the tapered trunk and long arching fronds from the island nursery.
// Add a second, upright crown around the same bud to form a date palm.
function phoenix(){
  const g=islandFoliage('palm');
  const n=g.attributes.position.count;
  const indices=[...g.index.array];
  for(const i of g.index.array.slice(7*6))indices.push(i+n);
  for(const [key,attribute] of Object.entries(g.attributes)){
    const values=[...attribute.array];
    for(let i=0;i<n;i++){
      const x=attribute.getX(i),y=attribute.getY(i),z=attribute.getZ(i);
      if(key==='position')values.push(.4+z*.83,4.31+(y-4.31)*.41+.49*Math.hypot(x-.4,z),(.4-x)*.83);
      else if(key==='normal')values.push(z,y,-x);
      else if(key==='uv')values.push(x,y);
      else values.push(x*1.11,y*1.08,z*.94);
    }
    g.setAttribute(key,new T.Float32BufferAttribute(values,attribute.itemSize));
  }
  g.setIndex(indices);
  return g;
}

// The plane trees of Sa Riera have high, forked stems. Grow more along
// the pavement than across it to keep the driver's sight line clear.
// Bark and both leaf clusters use the existing foliage atlas.
function planeTree(){
  const xyz=[],normal=[],rgb=[],uv=[],index=[];
  function limb(path,n=5){
    for(const [j,[x,y,z,r,k]] of path.entries()){
      for(let i=0;i<=n;i++){
        const a=2*Math.PI*i/n,s=Math.sin(a),c=Math.cos(a),p=xyz.length/3;
        xyz.push(x+r*s,y,z+r*c);
        normal.push(s,.11,c);rgb.push(.35*k,.79*k,1.12*k);
        uv.push(.012+.226*i/n,.763+.22*j/(path.length-1));
        if(i&&j)index.push(p-n-2,p-n-1,p-1,p-n-1,p,p-1);
      }
    }
  }
  limb([[0,-.16,0,.36,.28],[0,.59,0,.249,.91],[-.04,3.71,.024,.221,1.06],
    [.03,6.82,.03,.128,.96]],6);
  for(let k=0;k<4;k++){
    const angle=.23+1.57*k,s=Math.sin(angle),c=Math.cos(angle);
    const base=3.53+.47*k;
    limb([[0,base,0,.174,1.05],[s*.72,base+1.52,c*1.12,.146,1.03],
      [s*1.12+.13,6.68,c*2.05,.107,.84],[s*1.37+.26,8.04,c*2.7,.056,.55]],4);
    if(k%2===0)limb([[s*.63,base+1.51,c*.9,.094,.96],
      [s*.94+c*.63,6.97,c*1.59-s*.91,.057,.8],[s*1.1+c*1.14,7.8,c*1.85-s*1.26,.033,.5]],3);
  }
  // Clumps follow an elliptical crown. The lower ones hang down. Those
  // at the top face the sky and catch the sun as the road turns.
  const rings=[[12,6.78,1.08,1.11],[18,7.19,1.78,.68],[21,8.14,2.3,.12],
    [19,9.05,1.91,-.67],[12,9.67,1.01,-1.18]];
  for(const [level,[count,y,r,tilt]] of rings.entries()){
    for(let i=0;i<count;i++){
      const a=i*2*Math.PI/count+level*2.71,c=Math.cos(a),s=Math.sin(a);
      const size=1.04+.2*Math.sin(i*7.18),h=y+.34*Math.sin(5.1*a)+.27*Math.cos(7.3*a);
      const angle=tilt+.24*Math.sin(7.3*a),tile=level>2?2:3;
      const v=xyz.length/3;
      for(const top of [-1,1])for(const side of [-1,1]){
        const l=side*size*.93+top*.19*Math.cos(i),d=r+.15*Math.sin(i*4.2)+top*size*Math.sin(angle);
        const light=(.31+.16*level)*(.94+.17*top+.16*Math.sin(i*7.15));
        xyz.push(.73*(s*d+c*l)+.44,h+top*size*Math.cos(angle),1.72*(c*d-s*l));
        normal.push(s*.72+.2*c*side,.2+.26*level,c*.51-.2*s*side);
        rgb.push(.57*light,light,1.57*light);
        uv.push((tile+.5+.463*side)*.25,.125+.115*top);
      }
      index.push(v,v+1,v+2,v+1,v+3,v+2);
    }
  }
  const g=new T.BufferGeometry();
  for(const [key,data,n] of [['position',xyz,3],['normal',normal,3],['color',rgb,3],['uv',uv,2]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,n));
  g.setIndex(index);
  g.normalizeNormals();
  return g;
}

// The same atlas supplies small leaves and bunches of geraniums. Face
// the outer sprays towards the street and let a few trail over the pot.
function geraniums(){
  const pos=[],normal=[],uv=[],color=[],index=[];
  for(let i=-2;i<=2;i++){
    for(let j=0;j<3;j++){
      const bloom=j===2;
      const angle=[.21,1.51,.92][j]+Math.sin(i*3.71)*.36;
      const a=Math.cos(angle),b=Math.sin(angle),first=pos.length/3;
      for(const end of [-1,1])for(const side of [-1,1]){
        const l=side*(bloom?.264:.31),t=(bloom?.32:.294)*end;
        pos.push([.02,.191,.19][j]+a*t,[.198,.075,.24][j]+b*t-.036*i*i,.32*i+l+.071*end*Math.sin(i));
        normal.push(.41+b*.5,.82-.28*b,.36*side);
        uv.push((bloom?.125:.875)+.116*side,(bloom?.625:.125)+.115*end);
        if(bloom)color.push(1.78,.075,.52);
        else color.push(.94,1.51,.86);
      }
      index.push(first,first+2,first+1,first+1,first+2,first+3);
    }
  }
  const g=new T.BufferGeometry();
  for(const [key,data,n] of [['position',pos,3],['normal',normal,3],['color',color,3],['uv',uv,2]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,n));
  g.setIndex(index);g.normalizeNormals();
  return g;
}

function foliageMaterial(u){
  const material=frondMaterial(false,true),before=material.onBeforeCompile;
  material.customProgramCacheKey=()=>'palma-passeig';
  material.onBeforeCompile=s=>{
    before(s);
    s.uniforms.skogTime=u.skogTime;
    s.uniforms.isWind=u.isWind;
    s.uniforms.cloud=u.cloud;
    s.vertexShader='uniform float skogTime,cloud; uniform vec2 isWind;\n'+s.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      vColor.rgb*=mix(vec3(1.),vec3(.58,.58,.92),cloud*smoothstep(5.5,7.,position.y));
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 foot=instanceMatrix[3].xz;
      float gust=.68+.43*sin(dot(foot,vec2(.27,.09))+skogTime*2.81+position.y);
      float sway=smoothstep(1.32,5.17,position.y);
      transformed.xz+=vec2(dot(normalize(instanceMatrix[0].xz),isWind),
        dot(normalize(instanceMatrix[2].xz),isWind))*.027*gust*sway;
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      if(vMapUv.y>.25&&vMapUv.y<.5){
        vec2 p=fract(vMapUv*4.);
        float leaf=abs(p.x-.5);
        float slit=sin((p.y-leaf*.26)*132.);
        float fade=1.-smoothstep(.006,.026,fwidth(p.y));
        diffuseColor.a*=1.-fade*smoothstep(.42,1.,slit)*smoothstep(.014,.32,leaf);
        diffuseColor.rgb*=1.-fade*.15*slit;
      }
    `);
  };
  return material;
}

function lantern(b,m,x,y,quay,park){
  const {box,glow}=b,height=quay?6.7:4.36;
  b.frame(m,x);
  box(m,x,y+height*.5-.09,.139,height+.43,.15,iron);
  box(m,x,y+.48,.29,1.28,.29,iron);
  box(m,x,y+.13,.44,.38,.44,iron);
  const arm=x-Math.sign(x)*(park?1.62:quay?1.1:.57);
  box(m,(arm+x)*.5,y+height,.33+Math.abs(x-arm),.114,.17,iron);
  box(m,(arm+x)*.5,y+height-.41,park?1.73:1.18,.096,.107,iron,-Math.sign(x)*(park?.52:.7));
  if(park){
    // Bracket, bronze cap and the tapered glazing of the old park lights.
    box(m,x,y+height+.28,.24,.36,.24,iron);
    box(m,x,y+.92,.44,.18,.44,iron);
    box(m,arm,y+height-.25,.31,.49,.31,iron);
    box(m,arm,y+height-.43,.63,.24,.63,iron);
    box(m,arm,y+height-.6,.91,.15,.91,iron);
    glow(m,arm,y+height-1.08,.48,.86,.54,0xffcd7b);
    box(m,arm,y+height-1.54,.69,.18,.7,iron);
    box(m,arm,y+height-1.72,.24,.29,.24,iron);
    for(const side of [-1,1])for(const end of [-1,1]){
      box(m+.283*end,arm+.307*side,y+height-1.06,.058,.89,.058,iron,-side*.09,end*.063);
    }
    b.frame();
    return;
  }
  box(m,arm,y+height-.19,.68,.19,.68,iron);
  glow(m,arm,y+height-.57,.41,.58,.41,0xffcb7a);
  box(m,arm,y+height-.94,.53,.13,.53,iron);
  for(const sign of [-1,1])box(m+sign*.25,arm,y+height-.56,.064,.64,.064,iron);
  b.frame();
}

function seat(b,m,x,y){
  const sign=Math.sign(x);
  b.frame(m,x);
  for(let j=0;j<3;j++){
    b.box(m,x+(j-1)*.2,y+.51,.17,.084,2.16,wood);
    b.box(m,x+sign*.31,y+.67+j*.19,.086,.159,2.16,wood);
  }
  for(const k of [-1,1]){
    b.box(m+k*.83,x,y+.21,.52,.53,.13,iron);
    b.box(m+k*.83,x+sign*.36,y+.67,.13,.92,.13,iron);
  }
  b.frame();
}

// The seawall ends at the first ramp.
function parapet(c,b,at,m){
  const offset=4.49;
  const x=-(.5*c.widthAt(m/c.length)+offset);
  const p=c.at(m/c.length,x);
  const h=at.contactHeight(p.x,p.z)-p.y;
  const y=h+.16;
  const prev=c.at((m-2.55)/c.length,-(.5*c.widthAt((m-2.55)/c.length)+offset));
  const next=c.at((m+2.55)/c.length,-(.5*c.widthAt((m+2.55)/c.length)+offset));
  const size=Math.hypot(prev.x-next.x,prev.z-next.z)+.13;
  b.frame(m,x);
  b.box(m,x,y-1.83,.84,3.78,size,sand);
  b.box(m,x,y+.04,1.03,.19,size+.016,cream);
  b.frame();
}

// Each post and each end of a bridge shares an exact endpoint with its
// neighbour. The road bends tightly here and the banks have different
// lengths. Build one indexed mesh and cast only the decks and piers.
function embankment(c,root,s,bridges){
  const xyz=[],rgb=[],uv=[],body=[],trim=[],tint=new T.Color();
  const ground=root.userData.rallyAt;
  function panel(a,b,c,d,col,shade=1,base=1,target=trim,start){
    const i=xyz.length/3;
    tint.set(col);
    for(const [j,p] of [a,b,c,d].entries()){
      xyz.push(...p);
      const k=255*shade*(j<2?base:1);
      rgb.push(Math.min(255,tint.r*k),Math.min(255,tint.g*k),Math.min(255,tint.b*k));
      if(start==='deck')uv.push(j===1||j===2?7.375:0,j<2?3:7.62);
      else if(start==null)uv.push(0,-8);
      else uv.push(start+Math.hypot(p[0]-a[0],p[2]-a[2]),p[1]);
    }
    target.push(i,i+1,i+2,i,i+2,i+3);
  }
  // Span coordinates are metres along the parapet, height and inset.
  function span(a,b){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dz);
    const point=(t,y=0,w=0)=>[a[0]+(dx*t+dz*w)/l,a[1]+dy*t/l+y,a[2]+(dz*t-dx*w)/l];
    return [point,l];
  }
  function post(p,t,bridge){
    function block(lo,hi,r,col){
      const ring=y=>[p(t-r,y,-r),p(t+r,y,-r),p(t+r,y,r),p(t-r,y,r)];
      const lower=ring(lo),upper=ring(hi);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        panel(lower[j],lower[k],upper[k],upper[j],col,j%2?.79:1,.62);
      }
      panel(...upper,col,1.09);
    }
    const h=bridge?1.18:.92,r=bridge?.235:.178;
    block(-.02,h,r,sand);
    block(h-.04,h+.145,r+.049,cream);
  }
  function railing(p,l,bridge){
    const top=bridge?1.21:.86;
    for(const h of bridge?[.26,1.05,top]:[.38,top]){
      const r=h===top?.056:.035;
      panel(p(0,h-r),p(l,h-r),p(l,h+r),p(0,h+r),iron,1,.59);
      panel(p(0,h,-r),p(l,h,-r),p(l,h,r),p(0,h,r),iron,1.39);
    }
    const count=Math.ceil(l/(bridge?.31:.51));
    for(let k=1;k<count;k++){
      const t=l*k/count,r=bridge?.021:.029;
      panel(p(t-r,0),p(t+r,0),p(t+r,top),p(t-r,top),iron,.71);
      panel(p(t,0,-r),p(t,0,r),p(t,top,r),p(t,top,-r),iron,.83);
    }
  }
  function edge(m,far,offset=0){
    const half=c.widthAt(m/c.length)*.5;
    const p=c.at(m/c.length,-half-(far?17.36:2.61));
    const bank=c.at(m/c.length,-half-(far?18.62:1.62));
    const h=ground.contactHeight(bank.x,bank.z);
    const sn=Math.sin(p.heading),cs=Math.cos(p.heading);
    return [p.x+sn*offset,h+.125,p.z+cs*offset,cs,-sn];
  }
  const extent=2.31;
  for(const far of [false,true]){
    const water=far?1:-1;
    let start=s.riera+63,after=8.4,course=0;
    for(const end of [...bridges,s.baluard-4]){
      const before=end===s.baluard-4?8.4:extent;
      const length=end-start-after-before,n=Math.ceil(length/4.81);
      let a=edge(start,far,after);
      for(let i=1;i<=n;i++){
        const b=i===n?edge(end,far,-before):edge(start+after+i*length/n,far);
        const [p,l]=span(a,b);
        const sill=(q,h,d)=>[q[0]+d*water*q[3],q[1]+h,q[2]+d*water*q[4]];
        const band=(y,w,v,d,col,k,base=1,stone=false)=>
          panel(sill(a,y,w),sill(b,y,w),sill(b,v,d),sill(a,v,d),col,k,base,trim,stone?course:null);
        band(-2.4,.62,-.117,.62,0xb19b83,.87,.31,true);
        band(-.117,.62,-.085,.71,0x644f46,.86);
        band(-.085,.71,.046,.71,sand,.95,.57);
        band(.046,.71,.046,-.54,cream,.88);
        band(-.42,-.54,.046,-.54,0xc79b70,1,.45);
        if(i<n)post(p,l,false);
        railing(p,l,false);
        a=b;course+=l;
      }
      start=end;after=before;
    }
  }
  // Two segmental arches. The deck crowns at the central pier and
  // descends to the actual pavement level on either side of the stream.
  for(const m of bridges){
    const [axis,length]=span(edge(m,false),edge(m,true));
    const mid=axis(length*.5,.38);
    for(const far of [false,true]){
      const [p,l]=span(axis(far?length:0),mid);
      panel(p(-.55,-.11,-extent),p(0,0,-extent),p(0,0,extent),p(-.55,-.11,extent),sand);
      panel(p(0,0,-extent),p(l,0,-extent),p(l,0,extent),p(0,0,extent),0xbaaa99,1,.86,body,'deck');
      for(const sign of [-1,1]){
        const side=(x,h=0,r=0)=>p(x,h,sign*(extent+r));
        panel(side(0,0,-.154),side(l,0,-.154),side(l,.15,-.154),side(0,.15,-.154),0x97735f);
        panel(side(0,.15,-.154),side(l,.15,-.154),side(l,.15,.135),side(0,.15,.135),cream);
        panel(side(0,-.15,.135),side(l,-.15,.135),side(l,.15,.135),side(0,.15,.135),sand,.97,.55);
        railing(side,l,true);post(side,0,true);
        if(!far)post(side,l,true);
        for(const t of [0,l]){
          const low=t===0?-.54:l-.54,high=t===0?.54:l;
          panel(side(low,-1.87,.03),side(high,-1.87,.03),side(high,-.14,.03),side(low,-.14,.03),0xc79d75,.72,.26,body);
        }
        const arch=(j,r=0,offset=0,top=false)=>{
          const a=j*Math.PI/11;
          return side(l*.5-(l*.5-.51+r)*Math.cos(a),top?-.135:-1.63+(1.22+r)*Math.sin(a),offset);
        };
        for(let j=0;j<11;j++){
          const a=arch(j),b=arch(j+1);
          panel(a,b,arch(j+1,0,0,true),arch(j,0,0,true),0x8c6f55,.96,.57);
          const r=j===5?.38:.29;
          panel(arch(j+.022,0,.074),arch(j+.978,0,.074),arch(j+.978,r,.074),arch(j+.022,r,.074),
            j===5?cream:sand,.79+.14*(j%3),.64);
          if(sign>0)panel(a,b,arch(j+1,0,-extent*2),arch(j,0,-extent*2),0x665048,.62,.43);
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Uint8BufferAttribute(rgb,3,true));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  material.customProgramCacheKey=()=>'palma-riera-bridge';
  material.onBeforeCompile=shader=>{
    const vary='varying vec2 vCourse;\n';
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vCourse=uv;');
    shader.fragmentShader=vary+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(vCourse.y>-4.){
        bool deck=vCourse.y>2.;
        vec2 tile=vCourse*(deck?vec2(2.82,4.36):vec2(1.17,2.67));
        vec2 aa=min(.29*abs(fwidth(tile)),vec2(.38));
        tile.x+=mod(floor(tile.y),2.)*.5;
        vec2 joints=smoothstep(vec2(.453)-aa,vec2(.49)+aa,abs(fract(tile)-.5));
        float stone=fract(dot(floor(tile),vec2(.326,.812)));
        float damp=deck?1.:smoothstep(-1.05,-.58,vCourse.y);
        float edge=deck?min(vCourse.y-3.,7.62-vCourse.y):.16-vCourse.y;
        float relief=(.25*stone-.104-.36*max(joints.x,joints.y))*(1.-smoothstep(.14,.34,aa.y));
        diffuseColor.rgb*=mix(vec3(.29,.48,.52),vec3(1.),damp)*
          (1.+relief)*(.64+.36*smoothstep(.04,.49,edge));
      }`);
  };
  const stream=reliefMesh(g,material,body,trim);
  g.setAttribute('normal',new T.Int8BufferAttribute(Int8Array.from(g.attributes.normal.array,v=>Math.round(v*127)),3,true));
  stream.name='palma-riera';
  root.add(stream);
  return stream;
}

function crossing(c,b,m,bank=0){
  const half=c.widthAt(m/c.length)*.5,x=-(half+10),y=0;
  b.frame(m,x,0,-c.at(m/c.length,x).y);
  // A longer deck hides the change in bed height at the two culverts.
  const edge=bank?8.4:2.27;
  b.box(m,x,y,15.24,.43,edge*2+.17,0xb8a58c);
  if(bank){
    // Small paved squares at the mouth of the covered channel.
    const tile=0x786d65;
    for(let i=-5;i<=5;i++){
      b.box(m+i*1.5,x,.217,15.23,.014,.053,tile);
      b.box(m,x+i*1.5,.217,.053,.014,16.46,tile);
    }
    for(const side of [-1,1]){
      b.box(m+6.54*side,x,.232,13.32,.025,.24,cream);
      b.box(m,x+6.54*side,.232,.24,.025,13.32,cream);
      for(const sign of [-1,1]){
        const z=m+5.21*side,a=x+4.98*sign;
        b.box(z,a,.53,2.36,.65,1.74,0x985338);
        b.box(z,a,.84,2.54,.17,1.91,0xc68053);
        b.box(z,a,1.06,2.38,.46,1.74,0x33552b);
      }
    }
    for(const [w,h,col] of [[4.3,.23,cream],[3.82,.25,0x415e62],[2.62,.27,cream],[1.57,.29,0xa65239]]){
      b.box(m,x,h,w,.014,w,col);
      b.box(m,x,h+.006,w,.014,w,col,0,0,Math.PI/4);
    }
  }
  for(const k of bank?[bank]:[-1,1]){
    const z=m+edge*k;
    b.box(z,x,y+.61,15.13,.86,.34,0xbc8865);
    b.box(z,x,y+1.06,15.63,.16,.45,cream);
    for(const a of [-1,1])b.box(z,x+6.48*a,y-1.32,1.67,2.47,.91,sand);
    for(let j=-8;j<=8;j++){
      const w=.82*j;
      b.box(z+k*.08,x+w,y-.32-.018*w*w,.85,.35,.54,cream,-.036*w);
    }
  }
  b.frame();
}

export function passeig(c,root,u,rand,s,balconies=[]){
  const at=root.userData.rallyAt;
  const shapes={palmera:phoenix(),platan:woodlandTree(false),ribera:planeTree(),
    jardi:woodlandFloor(false),flors:woodlandFloor(true),geranis:geraniums()};
  const material=foliageMaterial(u),actor=new T.Object3D(),tint=new T.Color();
  const footbridge=s.riera+189;
  const bridges=[s.riera+108,footbridge,s.riera+237,s.baluard-46];
  for(let start=0;start<c.length;start+=145){
    const b=kit(c,root,'palma-passeig');mares(b.paint,u);
    const groups={},stop=Math.min(c.length,start+145);
    for(const pot of balconies){
      if(pot.m<start||pot.m>=stop)continue;
      const matrix=new T.Matrix4().makeRotationY(pot.heading).setPosition(pot.x,pot.y,pot.z);
      (groups.geranis??=[]).push([matrix,pot.color]);
    }
    function plant(kind,m,x,w,h,color){
      const plane=kind==='ribera';
      const tree=plane||kind==='platan'||kind==='palmera';
      const roadside=tree&&!plane&&Math.abs(x)-.5*c.widthAt(m/c.length)<2.87&&
        (m<s.seu-36||m>s.born+133);
      if(roadside){
        const born=m>s.born+135&&m<s.born+335;
        const gap=m>s.baluard&&m<s.baluard+116?1.26:born?.57:m<s.seu||m>s.baluard?.91:.76;
        x+=Math.sign(x)*gap;
      }
      const p=c.at(m/c.length,x);
      const bed=at(p.x,p.z);
      if(bed.d<1.06||bed.height<-.55)return;
      const a=tree?rallyAnchor(kind==='palmera'?'palm':'tree',p.x,bed.height,p.z,.245*w,4.57*h):null;
      actor.position.set(p.x,bed.height-(tree?0:.041),p.z);
      const angle=rand();
      // Prune the road-facing side. A stronger outward lean at the inner
      // bend keeps the high chase camera outside the crown at full speed.
      if(plane||roadside){
        const bend=Math.abs(m-s.riera-159)<9;
        const tilt=plane?(x<0?.119:bend?.147:.046+.036*angle):.155;
        actor.rotation.set(0,p.heading+(x<0?Math.PI:0),-tilt,'YXZ');
        actor.rotateY(plane?.23*(angle-.5):kind==='palmera'?2.16*(angle-.5):angle*Math.PI*2);
      }else actor.rotation.set(0,angle*Math.PI*2,0,'YXZ');
      const width=roadside?.93*w:w;
      actor.scale.set(width,h,width);actor.updateMatrix();
      (groups[kind]??=[]).push([actor.matrix.clone(),color,a]);
      if(plane){
        b.frame(m,x,0,bed.height-p.y);
        b.box(m,x,.019,1.72,.13,1.82,0xa59175);
        b.box(m,x,.064,1.43,.053,1.51,0x46392f);
        b.frame();
      }
    }
    for(let m=start+5.7;m<stop;m+=10.74){
      const half=c.widthAt(m/c.length)*.5;
      const coast=m<s.portella+15||m>s.baluard+148;
      const river=m>s.riera+64&&m<s.baluard-14;
      const born=m>s.born+135&&m<s.born+335;
      const old=m>s.portella+89&&m<s.born+106;
      const square=Math.abs(m-s.cort-72)<24;
      const view=m>s.seu-35&&m<s.portella+3;
      const flower=rand()<.57?0xff94a1:0xffd49e;
      if(coast){
        if(!view){
          plant('palmera',m,half+2.36,1.18+rand()*.36,1.49+rand()*.76,0xeff9df);
          plant('platan',m,half+7.25,1.81+rand()*.53,1.71+rand()*.42,0xe5f0c1);
          for(let i=0;i<5;i++){
            const x=half+5.17+rand()*1.71;
            plant('jardi',m+i*1.86,x,1.26,1.27+rand()*.91,0xe0f3da);
            plant('flors',m+i*1.86,x-1.22,1.05,1.09+rand()*.32,flower);
          }
        }else if(m<s.seu+4||m>s.portella-23){
          plant('palmera',m,half+1.92,1.06,1.49,0xfff4b1);
        }else if(m<s.seu+92){
          // Follow the far rim of the reflecting pool. Plant the same
          // rows as the promenade to preserve the rest of the city's seed.
          const rim=t=>m<s.seu+21?half+5.67:44.1+.124*(t-s.seu-21);
          for(let j=0;j<6;j++){
            const t=m+j*1.69;
            plant('jardi',t,rim(t)+1.62,1.78,1.67,0xbfdf92);
            plant('flors',t,rim(t),1.5,1.59,j%2?0xffafbb:0xffd07b);
            plant('jardi',t,rim(t)+7.53,2.3,2.47,0xa4d999);
          }
          if(m<s.seu+65)plant('platan',m,rim(m)+16.46,2.47,1.86,0xdbeaab);
        }
        if(rand()>.15||view)plant('palmera',m+2,-half-2.63,1.12+rand()*.41,1.42+rand()*.92,0xf3f5de);
      }else if(river){
        for(let i=0;i<4;i++)plant('jardi',m+i*2.16,half+3.98,1.09,.81,0xd6f4cb);
      }else if(born){
        for(const sign of [-1,1]){
          plant('platan',m,sign*(half+2.38),1.91+rand()*.42,1.57+rand()*.51,0xf0f9d4);
          for(let i=0;i<4;i++)plant('jardi',m+i*2.16,sign*(half+3.98),1.09,.81,0xd6f4cb);
        }
      }else if(square){
        plant('platan',m,half+5.03,1.94,1.66,0xd8eda6);
      }else if(!old){
        const sign=rand()>.48?1:-1;
        plant(rand()>.42?'platan':'palmera',m,sign*(half+2.28),1.42,1.63,0xedfbd6);
      }
    }
    for(let i=0;i<16;i++){
      const m=s.riera+87+18*i;
      if(m<start||m>=stop)continue;
      const half=c.widthAt(m/c.length)*.5;
      plant('ribera',m,half+2.21,1.42+rand()*.21,1.54+rand()*.42,0xbfdbdd);
      if(bridges.some(z=>Math.abs(m-z)<4.39))continue;
      plant('ribera',m,-half-18.68,1.7+rand()*.3,1.6+rand()*.44,0xabbec7);
      if(i%3!==1){
        const landing=Math.abs(m-footbridge)<13;
        const station=landing?m+Math.sign(m-footbridge)*5:m;
        plant('ribera',station,-half-(landing?22.3:1.39),1.36+rand()*.37,1.54+rand()*.38,0xb5d3d9);
      }
    }
    for(let m=start+3;m<stop;m+=4.81){
      const half=c.widthAt(m/c.length)*.5;
      const tower=m>s.portella+15&&m<s.portella+70||m>s.baluard+21&&m<s.baluard+145;
      if(tower){
        for(const j of [-1,0,1])plant('jardi',m+1.38*j,-half-4.02,1.38,1.56,0xb8e798);
        plant('flors',m,-half-3.01,1.26,1.16,0xff9baa);
        if(Math.floor(m/4.81)%4===0)plant('palmera',m,half+4.81,1.15,1.57,0xf0f7c2);
      }
    }
    for(let m=start+12;m<stop;m+=22.91){
      const half=c.widthAt(m/c.length)*.5;
      const coast=m<s.portella+17||m>s.baluard+119;
      const river=m>s.riera+64&&m<s.baluard-7;
      const old=m>s.portella+89&&m<s.born+128;
      for(const side of [-1,1]){
        if(side>0&&m>s.seu-33&&m<s.seu+96||side<0&&old)continue;
        if(river)continue;
        const park=m>s.seu+81&&m<s.seu+142;
        const x=side*(half+(park?1.66:old?1.81:coast?3.57:2.79));
        // Centre street furniture in the gaps between the tree pits.
        // The seaward palm row is staggered by two metres.
        const phase=(m-start-5.7-(coast&&side<0?2:0))%10.74;
        const station=old||park?m:m+T.MathUtils.clamp(5.37-phase,-3.2,3.2);
        const p=c.at(station/c.length,x),height=at.contactHeight(p.x,p.z);
        if(height>-.52)lantern(b,station,x,height-p.y,coast,park);
        if(side===1&&coast&&!((m>s.seu-32)&&(m<s.portella))&&rand()<.62){
          const q=c.at((station+3)/c.length,x);
          seat(b,station+3,x,at.contactHeight(q.x,q.z)-q.y);
        }
      }
    }
    for(let m=start+2.5;m<stop;m+=5){
      if(m>s.seu+108&&m<s.portella-12){
        const x=.5*c.widthAt(m/c.length)+2.75,p=c.at(m/c.length,x);
        b.frame(m,x);
        const h=at.contactHeight(p.x,p.z)-p.y;
        b.box(m,x,h-.49,.86,1.45,5.44,sand);
        b.box(m,x,h+.24,1.13,.19,5.46,cream);
        b.box(m,x,h+.52,.39,.69,.39,cream);
        b.box(m,x,h+.74,.09,.13,5.46,iron);
        b.frame();
      }
      if(m<s.portella+43||m>s.baluard+123){
        parapet(c,b,at,m);
        if((m<s.seu-14||m>s.baluard+158)&&Math.floor(m/5)%3===0){
          const x=-.5*c.widthAt(m/c.length)-4.58;
          const p=c.at(m/c.length,x),y=at.contactHeight(p.x,p.z)-p.y;
          b.box(m,x,y+.44,.24,.43,.23,iron);
          b.box(m,x,y+.68,.29,.17,.72,iron);
          b.box(m,x,y+.79,.29,.058,.69,0xffc46b);
          for(const side of [-1,1])b.box(m+.27*side,x-.42,y-.19,.23,.94,.18,0x1e2e38);
        }
      }
    }
    b.done();
    for(const [name,list] of Object.entries(groups)){
      const batch=new T.InstancedMesh(shapes[name],material,list.length);
      batch.name='palma-'+name;
      batch.receiveShadow=true;batch.castShadow=name==='palmera'||name==='platan'||name==='ribera';
      list.forEach(([m,col,anchor],i)=>{
        batch.setMatrixAt(i,m);batch.setColorAt(i,tint.set(col));bindRallyPiece(batch,i,anchor);
      });
      root.add(batch);
    }
  }
  const b=kit(c,root,'palma-sa-riera');
  mares(b.paint,u);
  crossing(c,b,s.riera+63,1);
  crossing(c,b,s.baluard-4,-1);
  b.done();
  const stream=embankment(c,root,s,bridges);
  const lights=gaslights(c,root,s);
  return (pose,cloud)=>{
    lights(pose,cloud);
    const m=pose.progress*c.length;
    stream.visible=m>s.riera-191&&m<s.baluard+226;
  };
}

// One iron casting, including the four tapered stays around the glass.
// A hexagonal stem blends into a square cap with a small bronze finial.
function gaslight(){
  const position=[],color=[],faces=[],shade=new T.Color();
  function profile(n,rings){
    for(let j=0;j<rings.length;j++){
      const [y,r,tone,offset=0,angle=0]=rings[j],first=position.length/3;
      shade.set(tone);
      for(let i=0;i<n;i++){
        const a=Math.PI*(2*i+1)/n;
        position.push(r*Math.sin(a)+offset*Math.sin(angle),y,r*Math.cos(a)+offset*Math.cos(angle));
        color.push(shade.r,shade.g,shade.b);
        if(j){
          const b=first+i,c=first+(i+1)%n;
          faces.push(b-n,c-n,b,b,c-n,c);
        }
      }
    }
  }
  const patina=0x556259,bronze=0x835c35,ebony=0x142328;
  profile(6,[[-.05,.24,ebony],[.12,.23,iron],[.19,.16,patina],[.88,.131,iron],
    [.97,.169,patina],[1.13,.079,iron],[3.42,.061,iron],[3.59,.149,patina],[3.73,.142,bronze]]);
  profile(4,[[3.65,.198,iron],[3.75,.44,iron],[3.814,.42,bronze],[3.82,.021,patina]]);
  profile(4,[[4.558,.024,bronze],[4.564,.568,bronze],[4.651,.58,iron],[4.79,.221,patina],[4.814,.017,iron]]);
  const casting=faces.length;
  profile(4,[[4.78,.117,iron],[4.95,.109,bronze],[5.037,.007,iron]]);
  for(let i=0;i<4;i++){
    const a=(2*i+1)*Math.PI/4;
    profile(3,[[3.78,.045,bronze,.309,a],[4.59,.041,iron,.413,a]]);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geometry.setIndex(faces);geometry.computeVertexNormals();
  const metal=new T.MeshLambertMaterial({vertexColors:true});
  const lamp=new T.InstancedMesh(geometry,metal,51);
  lamp.onBeforeShadow=()=>geometry.setDrawRange(0,casting);
  lamp.onAfterShadow=()=>geometry.setDrawRange(0,Infinity);
  lamp.castShadow=lamp.receiveShadow=true;
  lamp.name='palma-fanals';
  return lamp;
}

// The same stations are used for the warm reflections on the stream and
// the wet paving. There are no per-lamp point lights or shadow passes.
function gaslights(c,root,s){
  const ironwork=gaslight(),matrix=new T.Matrix4(),points=[];
  const bulb=new T.MeshBasicMaterial({color:0xffdfad,toneMapped:false});
  const glass=new T.CylinderGeometry(.414,.308,.773,4,1,true).rotateY(Math.PI/4);
  const lanterns=new T.InstancedMesh(glass,bulb,ironwork.count);
  lanterns.name='palma-fanals-glow';
  for(let i=0;i<17;i++){
    const m=s.riera+78+18*i,half=c.widthAt(m/c.length)*.5;
    for(const x of [half+1.62,-half-1.62,-half-18.62]){
      const p=c.at(m/c.length,x),floor=root.userData.rallyAt.contactHeight(p.x,p.z);
      matrix.makeRotationY(p.heading);
      ironwork.setMatrixAt(points.length/3,matrix.setPosition(p.x,floor,p.z));
      lanterns.setMatrixAt(points.length/3,matrix.setPosition(p.x,floor+4.18,p.z));
      points.push(p.x,floor+4.18,p.z);
    }
  }
  root.add(ironwork,lanterns);
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
  g.setAttribute('lamp',new T.InstancedBufferAttribute(new Float32Array(points),3));
  g.instanceCount=points.length/3;
  const intensity={value:0};
  const mat=new T.ShaderMaterial({depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    uniforms:{intensity},vertexShader:`
      attribute vec3 lamp;
      varying vec2 xy;
      varying float fade;
      void main(){
        vec4 centre=viewMatrix*vec4(lamp,1.);
        fade=1.-smoothstep(82.,183.,-centre.z);
        xy=2.*position.xy;
        centre.xy+=position.xy*7.;
        centre.z-=.09;
        gl_Position=projectionMatrix*centre;
      }`,
    fragmentShader:`
      uniform float intensity;
      varying vec2 xy;
      varying float fade;
      void main(){
        float d=length(xy);
        float halo=.58*exp(-6.1*d)+.22*exp(-9.7*d*d)+.48*exp(-127.*d*d);
        vec3 hue=mix(vec3(1.,.63,.27),vec3(1.,.47,.135),smoothstep(0.,.64,d));
        gl_FragColor=vec4(hue,fade*intensity*halo*(1.-smoothstep(.72,1.,d)));
      }`});
  const aura=new T.Mesh(g,mat);
  aura.frustumCulled=false;aura.name='palma-fanals-halo';aura.renderOrder=3;root.add(aura);
  return (pose,cloud)=>{
    const m=pose.progress*c.length;
    const k=T.MathUtils.smoothstep(cloud,.18,.78);
    bulb.color.setRGB(.51+.78*k,.458+.429*k,.38+.069*k);
    intensity.value=k;
    aura.visible=k>.001&&m>s.riera-93&&m<s.baluard+155;
  };
}
