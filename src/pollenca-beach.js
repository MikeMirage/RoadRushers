import * as T from 'three';
import {SEA} from './rally-water.js';
import {pollencaKayaks} from './pollenca-kayaks.js';
import {pollencaBathers} from './pollenca-bathers.js';
import {pollencaWidth,pollencaSand,pollencaShores,pollencaQuays} from './mallorca-formentor.js';

const {sin,cos,PI}=Math;
const tau=2*PI,edge=-11.3;
const v=(x,y,z)=>new T.Vector3(x,y,z);
const tone=(hex,k=1)=>new T.Color(hex).multiplyScalar(k);
const at=(x,z)=>pollencaSand(x,z)+.036;
const mint=0x168d92,cream=0xfff3d5,wood=0x805239,coral=0xe54f36,ink=0x213d4f;

// A single-channel relief stamp covers the dry strip. Footsteps have a
// separate heel, toe and displaced rim. Soft contact shade beneath the
// furniture remains when the distant shadow map is disabled in Cine.
function impressions(){
  const w=320,h=1920,scale=h/162,bytes=new Uint8Array(w*h).fill(145);
  function dab(x,z,a,r,angle,shade,under){
    const x0=(edge-x)*scale,z0=(z-43)*scale,m=Math.ceil(scale*Math.max(a,r));
    const c=cos(angle),s=sin(angle);
    for(let j=Math.max(0,Math.floor(z0-m));j<=Math.min(h-1,z0+m);j++){
      for(let i=Math.max(0,Math.floor(x0-m));i<=Math.min(w-1,x0+m);i++){
        const dx=(x0-i)/scale,dz=(j-z0)/scale;
        const d=((c*dx-s*dz)/a)**2+((s*dx+c*dz)/r)**2;
        if(d>1)continue;
        const k=j*w+i;
        if(under&&!under.has(k))under.set(k,bytes[k]);
        bytes[k]=T.MathUtils.clamp(bytes[k]+shade*(1-d)**1.34,29,234);
      }
    }
  }
  function footsteps(x,z,angle,n){
    for(let i=0;i<n;i++){
      const s=i%2?1:-1;
      const dir=angle+.24*sin(i*.4+z*.02)+.18*s;
      const a=x-sin(dir)*s*.134,b=z+cos(dir)*s*.134;
      const dx=cos(dir),dz=-sin(dir);
      dab(a-.076*dx,b-.076*dz,.274,.165,dir,122);
      dab(a,b,.155,.116,dir,-295);
      dab(a-.136*dx,b-.136*dz,.103,.095,dir,-250);
      x+=cos(angle+.16*sin(i*.42))*.565;
      z-=sin(angle+.16*sin(i*.42))*.565;
    }
  }
  const map=new T.DataTexture(bytes,w,h,T.RedFormat);
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  // Stamp the movable contact last. Keep just the touched texels so
  // lifting the hull reveals its keel track and rewinding is lossless.
  function removable(draw){
    const under=new Map();
    draw((...args)=>dab(...args,under));
    const index=Uint32Array.from(under.keys());
    const bare=Uint8Array.from(under.values()),covered=Uint8Array.from(index,k=>bytes[k]);
    let present=true;
    return visible=>{
      if(present===visible)return;
      present=visible;
      const src=visible?covered:bare;
      for(let j=0;j<index.length;j++)bytes[index[j]]=src[j];
      map.needsUpdate=true;
    };
  }
  return {dab,footsteps,map,removable};
}

// UV x follows the surveyed waterline in metres. The sand and the
// transparent swash share a clock, so the wet edge tracks each wave.
const wash=`
  uniform float skogTime;
  varying vec3 beach;
  float tide(float z){
    return .48+.28*sin(1.51*skogTime+.27*z)+.13*cos(.91*skogTime-.63*z)+.075*sin(1.66*z+skogTime);
  }
`;
function fineSand(map,u){
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide});
  mat.addEventListener('dispose',()=>map.dispose());
  mat.customProgramCacheKey=()=>'pollenca-arena';
  mat.onBeforeCompile=s=>{
    s.uniforms.skogTime=u.skogTime;
    s.uniforms.marks={value:map};
    s.vertexShader='varying vec3 beach;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n beach=vec3(uv.x,position.xz);');
    s.fragmentShader=wash+'uniform sampler2D marks;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=beach.yz;
      float shade=texture2D(marks,vec2((-11.3-p.x)/27.,(p.y-43.)/162.)).r;
      shade*=.78+.22*smoothstep(.0,.69,-11.3-p.x);
      float grit=fract(52.982*fract(dot(floor(p*52.),vec2(.06711,.005837))))-.5;
      float rake=sin(p.x*34.+1.89*sin(.75*p.y)+.87*sin(.53*p.x));
      float wind=sin(.74*p.x+.15*p.y)+.38*sin(p.x+.51*p.y);
      float px=max(fwidth(p.x),fwidth(p.y));
      float fleck=(.14*grit+.031*rake)*(1.-smoothstep(.03,.14,px));
      float dark=1.-smoothstep(.84,2.37,beach.x-.26*tide(p.y)+.16*wind);
      vec3 sand=mix(vec3(1.02,.744,.392),vec3(.62,.412,.235),dark);
      vec3 sky=vec3(.48,.68,.71)*(.36+.11*wind);
      sand=mix(sand,sky,.38*dark*(1.-smoothstep(.61,1.4,beach.x)));
      diffuseColor.rgb=sand*(.96+fleck+.027*wind)*(.24+1.34*shade);
    `);
  };
  return mat;
}

function swash(u){
  return new T.ShaderMaterial({
    uniforms:{skogTime:u.skogTime,nightMix:u.nightMix??{value:0}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec3 beach;
      varying float ends;
      void main(){
        ends=uv.y;
        beach=vec3(uv.x,position.xz);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:wash+`
      uniform float nightMix;
      varying float ends;
      void main(){
        float z=beach.z,t=skogTime;
        float swash=tide(z)-beach.x;
        float chop=sin(3.81*z+1.8*swash+.81*t)+.67*sin(7.15*z-.71*t-5.8*swash);
        float froth=swash+.053*chop;
        float px=clamp(fwidth(froth),.012,.17);
        float lip=smoothstep(-px,px,froth)*(1.-smoothstep(.065,.133+px,froth));
        float along=sin(.57*z+2.03*swash+.81*t);
        float ripple=sin(z*1.51+swash*5.-1.84*t+.77*chop);
        float lace=smoothstep(.62,.98,ripple)*smoothstep(-.49,1.,chop);
        // Short ripples change direction as the wash retreats. Break up
        // their crests before they reach the deeper parts of the cove.
        float fold=sin(z*2.03+swash*3.9-.94*t+along)+.57*sin(z*.74-swash*7.87+.78*t);
        float pulse=sin(3.29*swash+.38*z-1.67*t+.33*chop+.84*along+.58*fold);
        float chopMask=smoothstep(-.25,.77,fold-.41*along);
        float outer=smoothstep(.88,.997,pulse)*smoothstep(.1,.93,ripple+.31*along);
        float glint=smoothstep(.907,.997,sin(11.*z+2.14*t+chop+.46*fold))*.19*chopMask;
        vec3 clear=vec3(.056,.514,.549);
        vec3 shallows=vec3(.386,.743,.627)+.06*ripple;
        vec3 water=mix(shallows,clear,smoothstep(.68,6.8,swash));
        float turnover=1.-smoothstep(.4,2.3,swash);
        float foam=lip*(.7+.4*chopMask)+lace*turnover+outer*mix(.21,.68,turnover)*(.45+.55*chopMask);
        vec3 color=mix(water,vec3(1.21,1.19,.99),clamp(foam,0.,1.))+glint;
        float alpha=mix(.37,.67,smoothstep(.21,2.7,swash))+.51*foam;
        alpha*=smoothstep(-px,px,froth)*(1.-smoothstep(4.,10.,swash))*ends;
        gl_FragColor=vec4(color*(1.-.78*nightMix),min(.96,alpha));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

function shore(kit,u,map,water){
  const xyz=[],uv=[],index=[];
  // Draw the two coves in one batch, without joining their indices across
  // the harbour. The dry strip and the animated wash share the same ends.
  for(const [from,to] of pollencaShores){
    const n=Math.ceil((to-from)/1.23);
    for(let i=0;i<=n;i++){
      const z=from+(to-from)*i/n,width=pollencaWidth(z);
      const fade=T.MathUtils.smoothstep(Math.min(z-from,to-z),.61,3.46);
      const line=water?[1.46,.54,0,-1.1,-3.3,-6.4,-10]:
        [width,width-.45,width*.81,width*.6,width*.36,3.16,1.6,.52,0,-.8,-2.8];
      for(const [j,r] of line.entries()){
        const x=edge-width+r;
        const y=water?Math.max(SEA+.048,at(x,z)+.027):j?at(x,z):.103;
        const k=xyz.length/3,l=line.length;
        xyz.push(x,y,z);uv.push(r,fade);
        if(i&&j)index.push(k-l-1,k-l,k,k-l-1,k,k-1);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  if(!water)g.computeVertexNormals();
  const mesh=new T.Mesh(g,water?swash(u):fineSand(map,u));
  mesh.name=water?'pollenca-orilla':'pollenca-arena';
  if(water)mesh.renderOrder=-2; // Tint the wash before the water contact pass.
  mesh.receiveShadow=!water;
  kit.distant(mesh,259);
}

// Bake a metre-scale prop from coloured faces, with instancing for the
// repeating rows. Geometry is independent of the active camera and of
// the road-sampling code, so the same objects work on the Cine set.
function model(){
  const xyz=[],rgb=[];
  function put(p,c){
    const t=c.isColor?c:tone(c);
    xyz.push(p.x,p.y,p.z);
    rgb.push(t.r,t.g,t.b);
  }
  function tri(a,b,c,h,k=h,l=h){
    put(a,h);put(b,k);put(c,l);
  }
  function quad(a,b,c,d,h,k=h){
    tri(a,b,c,h,h,k);tri(a,c,d,h,k,k);
  }
  function box(x,y,z,w,h,d,color,roll=0,yaw=0,cap=true){
    const co=cos(yaw),si=sin(yaw);
    function p(u,l,t){
      const dx=u*w*cos(roll)*.5-l*h*sin(roll)*.5;
      return v(x+co*dx+si*t*d*.5,y+(u*w*sin(roll)+l*h*cos(roll))*.5,z+co*t*d*.5-si*dx);
    }
    const a=p(-1,1,-1),b=p(-1,1,1),c=p(1,1,1),e=p(1,1,-1);
    const A=p(-1,-1,-1),B=p(-1,-1,1),C=p(1,-1,1),E=p(1,-1,-1);
    const low=tone(color,.68);
    if(cap)quad(a,b,c,e,color);
    quad(A,E,C,B,low);
    quad(A,B,b,a,low,color);quad(B,C,c,b,low,color);
    quad(C,E,e,c,low,color);quad(E,A,a,e,low,color);
  }
  function rod(p,q,r,top,h,n=6){
    const dir=q.clone().sub(p).normalize();
    const a=(Math.abs(dir.z)<.91?v(0,0,1):v(1,0,0)).cross(dir).normalize();
    const b=dir.clone().cross(a);
    const rim=(o,k,t)=>o.clone().addScaledVector(a,k*cos(t)).addScaledVector(b,k*sin(t));
    for(let i=0;i<n;i++){
      const t=tau*i/n,j=t+tau/n;
      quad(rim(p,r,t),rim(p,r,j),rim(q,top,j),rim(q,top,t),tone(h,.76),h);
    }
  }
  function build(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
    return g;
  }
  return {tri,quad,box,rod,build,get vertexCount(){return xyz.length/3;}};
}

// Straw hats have overlapping skirts of broken reeds. On the canvas
// parasols, alternate taut gores and shape the loose edge in scallops.
function shade(straw,accent){
  const {tri,quad,rod,build}=model();
  const count=straw?18:16;
  const top=v(0,2.62,0);
  rod(v(0,-.16,0),v(0,2.73,0),.068,.048,straw?wood:cream);
  const ring=(i,r,y)=>v(r*sin(i*tau/count),y,r*cos(i*tau/count));
  const flax=[0xc88b42,0xe2aa52,0xe7b262,0xd89c4e,0xc58441];
  for(let i=0;i<count;i++){
    const color=straw?flax[i%5]:i%2?accent:cream;
    const lip=j=>ring(j,1.51+(straw?.073*sin(j*2.29):0),1.98+(straw?.069*cos(j*2.4):0));
    const a=ring(i,.77,2.36),b=ring(i+1,.77,2.36),c=lip(i+1),d=lip(i);
    tri(top,a,b,tone(color,1.09),color,color);
    quad(a,b,c,d,tone(color,.92),color);
    if(straw){
      const high=ring(i,.93,2.32),end=ring(i+1,.93,2.32);
      tri(a,high,end,color,tone(color,.69),tone(color,.69));
      for(let j=0;j<3;j++){
        const t=i+j/3;
        const tip=ring(t+.21,1.57+.072*cos(4*i+j),1.84+.091*sin(t*4.91));
        const stem=ring(t,.84,2.364),edge=lip(t+.33);
        tri(stem,edge,tip,tone(color,1.23),color,tone(color,.51));
        tri(stem,tip,lip(t),color,tone(color,.52),tone(color,.88));
      }
    }else{
      const l=ring(i,1.52,1.87),r=ring(i+1,1.52,1.87);
      quad(d,c,r,l,color,tone(color,.86));
      tri(l,r,ring(i+.5,1.52,1.79),color);
      if(i%2===0)tri(v(0,2.03,0),ring(i,1.48,1.98),ring(i,1.19,2.11),wood);
    }
  }
  return build();
}

function sunbed(){
  const {quad,box,build}=model();
  box(-.27,.35,0,1.48,.11,.76,cream);
  box(.75,.61,0,.84,.11,.76,cream,.67);
  for(const x of [-.81,.41])box(x,.167,0,.09,.34,.64,0xc7a678);
  quad(v(-.97,.412,-.34),v(-.97,.412,.34),v(.45,.412,.34),v(.45,.412,-.34),0x428e93);
  quad(v(.41,.421,-.34),v(.41,.421,.34),v(1.02,.91,.34),v(1.02,.91,-.34),0x64bbc4);
  box(.93,.91,0,.25,.073,.61,cream,.67);
  return build();
}

function loungers(b,marks){
  const rows=[
    // Keep the central sight line and the two landed kayaks unobstructed.
    [50.6,5.4,4.2,'palla'],[62.1,6.7,4.3,'lona'],[66.4,12.9,4.2,'palla'],
    [84.55,11.6,4.4,'lona'],[88.7,5.7,4.3,'palla'],[93.6,7.8,4.4,'palla'],
    [131.3,7.1,4.6,'lona'],[143.5,6.9,4.1,'palla'],[149.7,6.4,4.3,'palla'],
    [154.9,6.7,4.1,'lona'],[166.3,5.6,4.5,'lona'],[172.9,7.2,4.3,'palla'],
    [183.9,8.8,4.1,'palla'],[190.6,9.2,4.3,'palla'],[197.3,7.5,4.2,'lona']
  ];
  for(const [i,[z,d,spacing,kind]] of rows.entries()){
    const x=edge-d,angle=.17*sin(1.74*i);
    b.place(kind,v(x,at(x,z),z),1,1,1,0xffffff,0,0,angle);
    marks.dab(x+.16,z+.34,2.32,2.16,angle,-72);
    marks.dab(x,z,.41,.41,angle,-122);
    for(const side of [-1,1]){
      const off=spacing*.225*side;
      const px=x+off*sin(angle)-.31,pz=z+off*cos(angle);
      const tilt=Math.atan((at(px+1,pz)-at(px-1,pz))*.5);
      b.place('hamaca',v(px,at(px,pz),pz),1,1,1,0xffffff,tilt,0,angle+.087*side);
      marks.dab(px,pz,1.37,.57,angle,-108);
    }
  }
}

function beachPine(){
  const {rod,quad,tri,build}=model();
  const base=v(0,-.37,0),knee=v(-.44,1.43,.18),fork=v(-1.96,2.84,.36);
  rod(base,knee,.245,.19,0x644329,7);
  rod(knee,fork,.21,.16,0x73513c);
  for(let i=0;i<4;i++){
    const a=i*2.4;
    const node=fork.clone().add(v(1.14*cos(a),.77+.34*i,1.14*sin(a)));
    rod(fork,node,.137,.104,wood,5);
    for(const j of [-1,1]){
      const o=node.clone().add(v(1.11*cos(a+.71*j),.81+.48*cos(i+j),1.11*sin(a+.71*j)));
      rod(node,o,.109,.038,wood,4);
      const top=o.clone().add(v(-.4,1.34,.19)),lower=o.clone().add(v(.32,-.63,0));
      const ring=(k,r,h)=>{
        const t=tau*k/7;
        return o.clone().add(v(cos(t)*r,h+.21*sin(t*3+i),sin(t)*r));
      };
      for(let k=0;k<7;k++){
        const radius=1.64+.31*cos(k*2.71+i);
        const a=ring(k,radius,.09),b=ring((k+1)%7,1.64+.31*cos((k+1)%7*2.71+i),.09);
        const c=ring((k+1)%7,1.23,.84),d=ring(k,1.23,.84);
        const mid=tone(k%3?0x475e2f:0x647b38,.82+.19*cos(3*i+k));
        const sun=tone(0x8c9946,.97+.24*sin(k*3.41));
        tri(lower,a,b,0x182b23,mid,mid);
        quad(a,b,c,d,mid,sun);
        tri(c,d,top,sun,sun,0x9ea953);
      }
    }
  }
  return build();
}
// Bake the soft shade under each canopy into the terrace paving. It
// also grounds the seats when sun shadows are disabled on mobile.
const tablesX=[-38.69,-42.28],tablesZ=[100.21,104.39];
function terrace(m){
  const xa=-46.79,za=98.01,n=16;
  const point=(i,j)=>v(xa+i*10.14/n,.345,za+j*9.04/n);
  function light(p){
    let shade=0;
    for(const x of tablesX)for(const z of tablesZ){
      const dx=p.x-x,dz=p.z-z;
      shade+=.36*Math.max(0,1-((dx+.24)**2+(dz-.12)**2)/3.54);
      shade+=.31*Math.max(0,1-dx*dx-3*(Math.abs(dz)-.84)**2);
    }
    return tone(cream,1-shade);
  }
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const a=point(i,j),b=point(i,j+1),c=point(i+1,j+1),d=point(i+1,j);
    m.tri(a,b,c,light(a),light(b),light(c));m.tri(a,c,d,light(a),light(c),light(d));
  }
  // Agaves in clay pots, either side of the telescope.
  for(const z of [99.08,105.66]){
    const base=v(-45.74,.75,z);
    m.rod(v(-45.74,.34,z),base,.206,.31,0xbf6641,8);
    m.rod(v(-45.74,.68,z),base,.327,.327,0xe89058,8);
    for(let i=0;i<12;i++){
      const a=2.4*i,r=.31+.21*sin(i*3.17+1);
      const p=t=>base.clone().add(v(.18*cos(a+t),.3,.18*sin(a+t)));
      const tip=base.clone().add(v(r*cos(a),.89-.73*r,r*sin(a)));
      const color=i%3?0x477e4a:0x6c9d53;
      m.tri(base,p(-.42),p(.42),0x1e4029,color,color);
      m.tri(p(-.42),tip,p(.42),color,0xb8c75b,color);
    }
  }
}


// The low white jetty doubles as a lookout. A continuous toe under
// the coping hides the vertical return of the sand at the marina.
function pier(m,b){
  const {box,rod}=m;
  const z=pollencaQuays.cafe;
  box(-25.18,-.88,z,27.74,2.02,4.24,0xcebd94);
  box(-25.18,.16,z,27.74,.17,4.27,cream);
  box(-41.72,-.82,102.53,9.97,2.12,8.92,0xd7c6aa);
  box(-41.72,.23,102.53,10.14,.23,9.04,cream,0,0,false);
  terrace(m);
  for(const side of [-1,1]){
    const edge=z+side*1.92;
    box(-24.06,.33,edge,25.4,.24,.28,0xfffaf0);
    for(let i=0;i<10;i++){
      const x=-12.1-2.64*i;
      box(x,.59,edge,.36,.43,.36,0xdab883);
      box(x,.84,edge,.41,.12,.41,cream);
      if(i===9)continue;
      const mid=v(x-1.32,.58,edge);
      rod(v(x,.76,edge),mid,.034,.034,wood,4);
      rod(mid,v(x-2.64,.76,edge),.034,.034,wood,4);
    }
    box(-24.09,.252,z+1.47*side,25.4,.013,.18,0xceb799);
    box(-24.09,-.66,z+2.127*side,25.4,.12,.038,0x628586);
  }
  // White and terracotta diamonds in the paving, and a ring buoy.
  for(let i=0;i<11;i++){
    const x=-12.74-i*2.23;
    box(x,.255,z,.53,.016,.53,0xceac87,0,.7854);
    box(x,.268,z,.26,.015,.26,cream,0,.7854);
  }
  box(-34.65,1.07,101.62,.119,1.69,.18,0x975e35);
  for(let i=0;i<20;i++){
    const p=j=>v(-34.65+.42*cos(j*PI/10),1.49+.42*sin(j*PI/10),101.78);
    rod(p(i),p(i+1),.104,.104,i%5<2?cream:coral,5);
  }
  // Four café tables, with the views left open on the outer edge.
  for(const x of tablesX)for(const a of tablesZ){
    b.place('terrassa',v(x,.34,a),1.07,1.12,1.07,0xffffff,0,0,.11*x);
    box(x,1.11,a,1.41,.1,.78,cream);
    for(const side of [-1,1]){
      const cx=x+.44*side,cz=a-.16*side;
      rod(v(cx,1.16,cz),v(cx,1.33,cz),.051,.072,side>0?0xf3a31f:coral);
      rod(v(cx,1.33,cz),v(cx,1.42,cz-.042),.011,.011,cream,4);
    }
    for(const side of [-1,1]){
      const dz=a+.84*side;
      box(x,.59,dz,1.36,.46,.38,wood);
      box(x,.84,dz,1.42,.11,.46,0x459b9e);
      box(x,1.08,dz+.21*side,1.41,.53,.058,cream);
      box(x,1.12,dz+.17*side,1.32,.24,.08,mint);
    }
  }
  // Glazed brass telescope and a metal railing with cream stanchions.
  for(let i=0;i<6;i++){
    const u=98.6+i*1.53;
    box(-46.41,.91,u,.13,1.14,.13,ink);
    if(i%2===0)box(-46.41,1.52,u,.17,.13,.17,cream);
  }
  for(const h of [.91,1.43])box(-46.41,h,102.43,.09,.074,7.72,ink);
  for(const x of [-44.7,-38.27]){
    box(x,.83,106.68,3.11,.93,.58,0xe9daba);
    box(x,1.32,106.68,3.22,.13,.67,cream);
  }
  rod(v(-45.48,.31,103),v(-45.48,1.91,103),.13,.093,ink);
  rod(v(-45.17,1.89,103),v(-45.97,2.08,103),.127,.236,0xba9960,8);
  box(-45.98,2.08,103,.08,.32,.34,ink,-.22);
  for(const x of [-33.7,-19.28]){
    rod(v(x,.34,98.26),v(x,2.53,98.26),.036,.042,ink);
    box(x,2.69,98.26,.21,.34,.21,0xffdd94);
    box(x,2.89,98.26,.32,.084,.32,ink);
  }
}

// Irregular slabs of pale limestone. Coping and stones sit across the
// full depth of the beach so the sand never ends in an exposed cut.
function breakwater(m,b,marks){
  const {quad,tri}=m;
  // A sloping return closes the sand shelf on the north side. It drops
  // into the sea along the same profile as the beach, under the rubble.
  const face=i=>{
    const x=edge-i,top=at(x,203.18)+.058+.041*cos(i*2.74);
    const lip=v(x,top,203.29+.093*cos(2.81*i));
    const fold=v(x+.12*sin(i*2.65),top-.18-.16*(1+sin(i*3.76)),203.64+.14*cos(i*1.37));
    const foot=v(x,-1.83,203.94+.058*cos(i*2.34));
    return {lip,fold,foot};
  };
  for(let i=0;i<24;i++){
    const a=face(i),b=face(i+1);
    const c=tone(0xb79570,.83+.21*cos(i*1.47));
    const damp=tone(0x7a7155,.75+.22*sin(i*2.74));
    tri(a.foot,b.foot,b.fold,0x5e524a,0x5e524a,damp);
    tri(a.foot,a.fold,b.fold,0x5e524a,c,damp);
    quad(a.fold,b.fold,b.lip,a.lip,c,0xc8ae86);
    quad(a.lip,b.lip,v(b.lip.x,b.lip.y,202.71),v(a.lip.x,a.lip.y,202.71),0xc8ae86);
  }
  const {foot,fold,lip}=face(0);
  const corner=v(edge,-1.83,201.78);
  quad(corner,foot,fold,lip,0x594d42,0xb09976);
  tri(corner,lip,v(edge,.103,201.78),0x594d42,0xb09976,0xc6b08a);
  const block=(x,y,z,r,h,angle)=>{
    const corners=[];
    for(let i=0;i<6;i++){
      const t=angle+tau*i/6,width=r*(.87+.14*sin(i*2.6+angle));
      const a=cos(t)*width,c=sin(t)*width;
      corners.push([v(x+a,y-h,z+c),v(x+a*.88,y+h*(.63+.19*cos(i*2+angle)),z+c*.82)]);
    }
    for(let i=0;i<6;i++){
      const [a,p]=corners[i],[c,q]=corners[(i+1)%6];
      const shade=tone(0xd6bd92,.78+.22*sin(i+angle));
      quad(a,c,q,p,0x605346,shade);
      tri(p,q,v(x+.22*r,y+h,z+.17*r),shade,shade,0xf4d4a4);
    }
  };
  for(let i=0;i<18;i++){
    const x=edge-1.41-1.26*i;
    const y=at(x,203)-.14,h=1.09+.31*cos(i*1.27);
    const r=1.36+.22*sin(i*.92),z=202.19-.38*sin(1.57*i);
    block(x,y,z,r,h,2.42*i);
    marks.dab(x,z,1.73*r,1.62*r,0,-101);
    if(i%3===1)block(x-.68,y-.09,z-1.13,.91,.67,1.13*i);
  }
  for(let i=0;i<22;i++){
    const x=edge-.87-i*1.06;
    block(x,at(x,203.2)+.03,203.11-.094*cos(i*1.51),.72+.088*cos(i),.52+.22*sin(i*1.87),1.2*i);
  }
  for(let i=0;i<11;i++)block(-33.11-i*1.33,SEA+.051,99.06,1.01,.83+.28*sin(i*2.17),i*2.19);
  for(let i=0;i<6;i++)block(-46.69,SEA+.062,99.21+i*1.31,1.05,.87+.24*sin(i),i);
  for(let i=0;i<8;i++)block(-37.91-i*1.11,SEA+.12,107.19,.87,.77+.16*sin(i),i*1.84);
  // The beach resumes north of the fishing basin. Lay the short stone
  // return beneath the first row of sand, where the terrain steps down.
  const seam=pollencaShores[1][0];
  m.box(-22.21,-1.201,seam,21.8,2.239,1.48,0xb59072);
  for(let j=0;j<16;j++){
    const x=edge-.696-1.36*j;
    m.box(x,.012,seam,1.354,.234,1.52,j%3?cream:0xe6ceab);
    if(j>=10)block(x-.39,SEA+.126,seam+.213,.804,.891+sin(j)*.08,j*1.73);
  }
  marks.dab(-17.2,198.87,4.53,3.62,.25,-91);
  b.place('tamarell',v(-15.84,at(-15.84,198.87),198.87),.93,.96,.92,0xffffff,0,0,.25);
}

function access(m,z,d,marks){
  const {quad,box,rod}=m;
  const n=Math.ceil(d/.29);
  const deck=(k,w,h=0)=>{
    const x=edge-k*d/n;
    return v(x,at(x,z+w)+.092+h,z+w);
  };
  for(let i=0;i<n;i++){
    const a=deck(i,-1),b=deck(i,1),c=deck(i+.866,1),p=deck(i+.866,-1);
    quad(p,c,deck(i+1,1),deck(i+1,-1),0xaa7952);
    const light=tone(0xd4ac78,.92+.19*cos(i*1.74));
    quad(a,b,c,p,light);
    for(const side of [-1,1])quad(deck(i,side),deck(i+1,side),
      deck(i+1,side,-.083),deck(i,side,-.083),wood);
  }
  const x=-13.4,p=z+1.77,h=at(x,p);
  rod(v(x,h,p),v(x,h+2.38,p),.077,.077,0x7a9596,7);
  rod(v(x,h+2.36,p),v(x-.46,h+2.28,p),.059,.052,0xbacfcb);
  rod(v(x-.46,h+2.28,p),v(x-.46,h+2.2,p),.076,.17,0x527678);
  box(x-.19,h+.06,p,1.37,.12,1.28,0x927460);
  for(let j=0;j<9;j++)box(x-.78+j*.148,h+.14,p,.13,.059,1.26,0xc79e73);
  box(x-.62,h+.177,p,.21,.026,.26,0x4b5450);
  rod(v(x,h+1.13,p),v(x-.13,h+1.13,p),.048,.066,0xa8d7df);
  box(x-.14,h+1.13,p,.05,.077,.077,mint);
  box(x-.46,h+2.196,p,.228,.037,.225,0xd3dacf);
  box(x,h+2.38,p,.132,.045,.12,0xbdd6d0);
  marks.dab(x,p,1.4,.83,0,-56);
  marks.dab(edge-d*.5,z,d*.68,1.61,0,-74);
}

// Local x follows the nose of the board. The underside and rails are
// closed so low, reverse tracking shots can approach it from the water.
function board(m,marks,x,z,a,color){
  const {quad,rod,tri}=m;
  function p(u,y,l){
    const px=x+u*cos(a)+l*sin(a),pz=z-u*sin(a)+l*cos(a);
    return v(px,at(px,pz)+y,pz);
  }
  const curve=[[-1.72,.044],[-1.47,.34],[-.81,.435],[.69,.43],[1.42,.31],[1.63,.18],[1.69,.093]];
  const q=(k,s,h)=>{
    const [u,w]=curve[k];
    return p(u,h+.12*Math.max(0,-u-.97),w*s);
  };
  for(let k=0;k<curve.length-1;k++){
    quad(q(k,-1,.174),q(k,1,.174),q(k+1,1,.174),q(k+1,-1,.174),color);
    quad(q(k,-1,.016),q(k,1,.016),q(k+1,1,.016),q(k+1,-1,.016),cream);
    for(const s of [-1,1])
      quad(q(k,s,.016),q(k+1,s,.016),q(k+1,s,.174),q(k,s,.174),ink,cream);
  }
  for(const k of [0,curve.length-1])
    quad(q(k,-1,.016),q(k,1,.016),q(k,1,.174),q(k,-1,.174),color);
  function stripe(u,t,h,c){
    quad(p(u,.186,-h),p(u,.186,h),p(t,.186,h),p(t,.186,-h),c);
  }
  stripe(-.74,1.2,.28,ink);
  stripe(-.68,1.18,.249,0x6893a0);
  for(const k of [-.53,.05,.62,1.08])stripe(k,k+.053,.236,cream);
  tri(p(-.77,.194,-.23),p(-.77,.194,.23),p(-1.54,.265,0),cream);
  rod(p(-1.05,.25,-.21),p(1.09,.24,.21),.024,.024,ink,4);
  quad(p(1.04,.24,.19),p(1.17,.23,.29),p(1.45,.23,.23),p(1.23,.23,.084),ink);
  marks.dab(x,z,2.1,.64,a,-116);
}

function towel(m,marks,x,z,a,color){
  const atPoint=(u,w)=>{
    const px=x+u*cos(a)+w*sin(a),pz=z-u*sin(a)+w*cos(a);
    return v(px,at(px,pz)+.019+.009*sin(u*8.2),pz);
  };
  const cuts=[-1,-.934,-.86,-.8,-.71,-.38,.22,.7,.81,.89,.942,1];
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i];
    const c=i===2||i===4||i===8||i===10?cream:color;
    m.quad(atPoint(a,-.43),atPoint(b,-.43),atPoint(b,.43),atPoint(a,.43),c);
  }
  marks.dab(x,z,1.27,.69,a,-92);
}

function seafront(m,marks){
  for(const pos of [[-17.7,47.29,-.21,coral],[-18.9,48.61,-.16,0xf6aa17],
    [-22.99,180.63,.49,0x138eb5],[-23.45,182.06,.43,0xf45a2e]])board(m,marks,...pos);
  for(const pos of [[-21.34,60.98,.6,coral],[-24.07,61.58,.4,0xe38e12],
    [-26.39,70.17,.26,0x109d99],[-26.64,71.73,.35,coral],
    [-19.19,81.81,-.3,0xe8b53e],[-20.25,85.9,-.38,0x12588b],[-23.12,132.3,-.42,0xed9131],
    [-19.1,135.16,-.14,coral],[-20.48,140.51,-.63,0x1997a4],
    [-22.4,149.8,.81,0xf59c16],[-21.87,160.58,.39,0x4f97b7],
    [-19.76,161.44,.46,coral],[-20.28,175.3,.23,0xefa22a],
    [-26.45,191.37,.76,0xe74c4b],[-24.13,196.14,-.2,0x358db8]])towel(m,marks,...pos);
  for(const z of [51,64.6,88.7,131.3,149.7,166.3,190.6])marks.footsteps(-20,z+1.06,3.24,7);
  for(const [x,z] of [[-25.26,68.92],[-23.86,88.46],[-25.82,133.6],[-20.54,158.1],[-25.37,189.43]]){
    const y=at(x,z);
    m.rod(v(x,y,z),v(x,y+.24,z),.095,.15,0xf3b945,8);
    m.rod(v(x,y+.23,z),v(x,y+.29,z),.16,.16,coral,8);
    m.box(x+.23,y+.064,z,.31,.038,.064,0x0c8fa9,.25);
    m.box(x+.43,y+.047,z,.144,.052,.13,0x0c8fa9);
    marks.dab(x,z,.41,.33,0,-112);
  }
}

// The floating line is drawn as a single mesh. The shader uses the
// recorded clock to keep the buoys together during a camera change.
function swimmingLine(kit,u,contacts){
  const m=model();
  for(const [start,count] of [[49.85,10],[131.2,14]])for(let i=0;i<count;i++){
    const z=start+4.95*i,x=start<100?-40.42-4.31*sin(PI*i/(count-1)):-42.6+2.81*sin(i*.41)-.64*cos(i*.89);
    const r=(i%4?1:1.32)*.31;
    contacts.push({x,z,r:r*.83});
    const p=h=>v(x,SEA+h*r,z);
    m.rod(p(-.41),p(.68),.68*r,r,0xff9411,6);
    m.rod(p(.68),p(1.34),r,.76*r,0xffd62c,6);
    m.rod(p(1.34),p(1.53),.76*r,.052*r,0xffe05d,6);
    m.rod(p(.62),p(.79),1.032*r,1.032*r,cream,6);
    if(i%4===0){
      m.rod(p(1.45),p(2.91),.037,.037,ink,4);
      m.box(x,SEA+2.76*r,z+.23,.044,.31,.49,0xffb500);
    }
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.customProgramCacheKey=()=>'pollenca-balisament';
  mat.onBeforeCompile=s=>{
    s.uniforms.skogTime=u.skogTime;
    s.vertexShader='uniform float skogTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.y+=.072*sin(skogTime*1.73+.72*position.z);
    `);
  };
  const mesh=new T.Mesh(m.build(),mat);
  mesh.name='pollenca-balises';
  kit.distant(mesh,221);
}

export function pollencaBeach(kit,u){
  const marks=impressions();
  for(const [x,z,angle,n] of [[-12.8,53.14,3.39,15],[-12.2,59.1,3.38,28],
    [-19.8,82.46,2.83,23],[-24.6,66,-1.18,16],[-28.48,88.5,1.25,21],
    [-13,129,3.24,18],[-12,147,2.91,23],[-24,158,-1.31,38],
    [-19,168,-.94,11],[-13,186,2.65,19],[-14,86,-1.19,17],[-12.3,139.57,3.25,17],[-11.8,176.91,3.24,19]])marks.footsteps(x,z,angle,n);

  const paint=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,flatShading:true});
  kit.types.palla=[shade(true),paint];
  kit.types.terrassa=[shade(false,0xe9dec2),paint];
  kit.types.lona=[shade(false,0x168ca2),paint];
  kit.types.hamaca=[sunbed(),paint];
  kit.types.tamarell=[beachPine(),paint];
  const b=kit.batch('tamarells',{reach:217});
  loungers(b,marks);
  for(const [z,k,a] of [[48.6,.86,.29],[95.87,.98,-.05],[151.2,1.06,-.34],[167.5,.86,.54],[193.7,.96,-.19]]){
    const x=edge-2.61;
    b.place('tamarell',v(x,at(x,z),z),k,k,k,0xffffff,0,0,a);
    marks.dab(x-1.73*cos(a),z+.7*sin(a),4.74,3.29,a,-81);
    marks.dab(x,z,.91,.67,a,-102);
  }
  const m=model();
  pier(m,b);
  breakwater(m,b,marks);
  access(m,pollencaQuays.access,12.85,marks);
  access(m,138,14.1,marks);
  access(m,178.5,12.9,marks);
  seafront(m,marks);
  pollencaKayaks(kit,model(),marks,paint);
  const contacts=[];
  swimmingLine(kit,u,contacts);
  pollencaBathers(kit,u,contacts);
  const details=new T.Mesh(m.build(),paint);
  details.name='pollenca-espigo';details.receiveShadow=true;
  kit.distant(details,236);
  b.done();
  shore(kit,u,marks.map,false);
  shore(kit,u,marks.map,true);
  return contacts;
}
