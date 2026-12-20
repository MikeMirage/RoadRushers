import * as T from 'three';
import {kit} from './sweden-landmarks.js';
import {waterDetail,wavesGLSL} from './rally-water-shader.js';
import {SEA} from './rally-water.js';
import {brasilSites} from './brasil-stage.js';
import {frondMaterial,islandFoliage} from './biome-foliage.js';

// Shared angular light path for the sky, open water and wet sand.
// Compress the high-frequency glints towards the horizon to avoid shimmer.
export const bayLight=`
  const vec2 disk=vec2(.245,.064);
  float glints(float x,float y,float t){
    // Narrow, broken facets with a different length and phase per wave.
    float strip=y*317.+.45*t+.28*sin(67.*x+2.*t);
    float row=floor(strip);
    float wind=fract(sin(14.53*row)*251.3);
    float lane=x*(35.+46.*wind)+wind*182.+.12*t;
    float seed=fract(sin(113.7*floor(lane)+row*131.)*1735.3);
    float dy=abs(fract(strip)-.27-.46*seed);
    float dx=abs(fract(lane)-.5);
    float speck=(1.-smoothstep(.08,.48,dx))*(1.-smoothstep(.025,.24,dy));
    return speck*smoothstep(.42,.94,seed+.26*sin(t*2.73+seed*11.));
  }
  vec3 offshore(float x,float y,float t){
    float path=abs(x-disk.x+.009*sin(y*253.+2.*t));
    vec3 c=mix(vec3(.47,.276,.303),vec3(.017,.327,.389),smoothstep(0.,.063,y));
    float gleam=glints(x,y,t);
    return c+vec3(1.,.57,.245)*exp(-40.*path)*(.53+gleam*12.);
  }
  float swash(float m,float t){
    return .56*sin(.32*m+1.84*t)+.32*sin(.69*m-t)+.14*sin(1.32*m+1.15*t);
  }
`;

const flowVertex=`
  #ifdef WATERFALL
    attribute float bank;
    varying float vBank;
  #endif
  varying vec2 q;
  varying vec3 wp;
  void main(){
    #ifdef WATERFALL
      vBank=bank;
    #endif
    q=uv;wp=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const flowPrelude=`
  varying vec2 q;
  varying vec3 wp;
  uniform float skogTime;
  float folds(vec2 p){
    return .45*sin(2.3*p.x+sin(3.2*p.y))+.31*cos(p.y*5.7+.41*p.x)+.24*sin(8.3*p.x+4.2*p.y);
  }
`;
const end=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// The waterline is the exact plane used by the immersion solver. Only the
// whitewater rolls up the beach. Avoid a displaced second collision surface.
function channel(c,root,u,from,to,side,ocean=false,river=false){
  const pos=[],uv=[],idx=[];
  const n=Math.ceil((to-from)/2);
  for(let i=0;i<=n;i++){
    const m=from+(to-from)*i/n,p=c.at(m/c.length);
    const run=Math.max(0,m-c.length);
    for(const x of [river?0:4,ocean?73:42]){
      // The outer edge runs parallel to the coast to avoid folding the
      // water mesh over itself when the road turns towards the water.
      const offshore=ocean&&x>4;
      pos.push(offshore?p.x+275:p.x+p.normal.x*x*side+run*p.tangent.x,SEA,
        p.z+(offshore?0:p.normal.z*x*side)+run*p.tangent.z);
      // Match the bank and the wave front to the varying beach width.
      const across=offshore?275:x;
      const sandEdge=c.widthAt(m/c.length)*.5+5.83-.93*Math.sin(m*.098)-.4*Math.sin(m*.38);
      uv.push(ocean?across-sandEdge:across,ocean?m:m-from);
    }
    if(i>0){const a=i*2;idx.push(a-2,a,a+1,a-2,a+1,a-1);}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{skogTime:u.skogTime},vertexShader:flowVertex,
    defines:{SURF:ocean?1:0,STREAM:river?1:0},fragmentShader:flowPrelude+wavesGLSL+bayLight+`
    void main(){
      float t=skogTime;
      vec4 wave=waveField(wp.xz,t);
      vec3 eye=normalize(cameraPosition-wp);
      vec3 normal=normalize(vec3(-.163*wave.x,1.,-.126*wave.y));
      float fresnel=waterFresnel(eye,normal);
      vec3 reflected=reflect(-eye,normal);
      float flicker=smoothstep(.33,.79,wave.w);
      float ripple=wave.z+.41*wave.w;
      #if SURF==1
        // Broad turquoise shoals give way to blue as the sand drops off.
        // The sun follows the fixed disc in litoral(), including on replays.
        float d=q.x+swash(q.y,t)+ripple*.57;
        float phase=d*.145+t*.19+.055*sin(q.y*.59);
        float crest=1.-smoothstep(.02,.137,abs(fract(phase)-.67+ripple*.061));
        float fringe=1.-smoothstep(.13,2.23,d);
        vec3 shallow=mix(vec3(.167,.759,.641),vec3(.017,.58,.52),smoothstep(-.3,4.,d));
        vec3 sea=mix(shallow,vec3(.008,.154,.237),smoothstep(3.,29.,d));
        vec3 sunset=mix(vec3(.78,.31,.184),vec3(.264,.244,.49),smoothstep(.01,.29,reflected.y));
        vec3 col=mix(sea,sunset,.035+.41*fresnel);
        float lace=smoothstep(-.42,.41,ripple+wave.w);
        float foam=fringe*(.48+.72*lace)+crest*(.25+.68*lace)*(1.-smoothstep(3.,12.,d));
        col=mix(col,vec3(.92,1.13,1.29),clamp(foam,0.,1.));
        vec3 dir=-eye;
        float az=atan(dir.x,dir.z);
        float spark=sunPath(reflected,normalize(vec3(disk.x,disk.y,1.)),wave.w);
        float path=exp(-17.*abs(az-disk.x+.066*wave.x));
        float shine=glints(az,-dir.y,t)*path;
        col+=vec3(1.24,.675,.23)*(.29*spark+shine*4.9)+vec3(.47,.63,.56)*flicker*.22;
        col=mix(col,offshore(az,-dir.y,t),smoothstep(54.,131.,distance(cameraPosition,wp)));
      #else
        float band=length(vec2(q.x-15.3,(q.y-${((to-from)*.5).toFixed(2)})*.43));
        float splash=length(vec2(q.x-15.62,(q.y-${((to-from)*.5).toFixed(2)})*.106));
        float foam=1.-smoothstep(.57,3.19,splash+.71*ripple);
        float rings=.5+.5*sin(3.7*band-t*5.+ripple*1.4);
        #if STREAM==1
          foam=.18+.38*smoothstep(.22,.92,folds(q*vec2(.17,.33)+vec2(t*.71,.0)));
          rings=flicker;
        #endif
        vec3 col=mix(vec3(.005,.043,.062),vec3(.032,.253,.201),.43+.24*ripple+.33*rings);
        vec3 canopy=mix(vec3(.012,.114,.068),vec3(.411,.615,.72),smoothstep(.12,.56,reflected.y+.15*wave.z));
        col=mix(col,canopy,.068+.6*fresnel);
        col+=vec3(.62,.83,.89)*foam*(.58+.45*rings+.37*flicker)+.091*flicker;
        col=mix(col,vec3(.331,.479,.493),smoothstep(69.,128.,distance(cameraPosition,wp)));
      #endif
      gl_FragColor=vec4(col,1.);
    `+end});
  mat.uniforms.waterDetail=waterDetail(mat,u.skogTime);
  const mesh=new T.Mesh(g,mat);mesh.name=ocean?'brasil-surf':'brasil-rio';root.add(mesh);
}

// An ellipse through each actual boulder at SEA, with a thinner upstream
// lip and an irregular wake. One batch per fall, no depth prepass.
function whitewater(root,clock,rocks){
  if(!rocks.length)return;
  const material=new T.ShaderMaterial({uniforms:{skogTime:clock},transparent:true,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec2 q;
      varying vec3 wp;
      void main(){
        q=position.xz;
        vec4 point=instanceMatrix*vec4(position,1.);
        wp=point.xyz;
        gl_Position=projectionMatrix*modelViewMatrix*point;
      }`,
    fragmentShader:flowPrelude+`
      void main(){
        float t=skogTime;
        float churn=folds(wp.xz*1.61+vec2(-t*.31,.7*t));
        float lather=folds(wp.xz*3.7+vec2(.52*t,t));
        float r=length(q)+.075*churn+.044*lather;
        float lip=1.-smoothstep(.05,.27,abs(r-.96));
        float wake=1.-smoothstep(.87,1.48,r);
        float broken=smoothstep(-.56,.49,lather+.34*churn);
        float curls=1.-smoothstep(.01,.068,abs(r-1.32-.079*cos(t*3.+wp.z)));
        float alpha=lip*.81+wake*.68*broken+curls*broken*.77;
        gl_FragColor=vec4(vec3(.76,1.,1.13)+.22*churn,min(.98,alpha));
      `+end});
  const g=new T.PlaneGeometry(3.2,3.2).rotateX(-Math.PI/2);
  const mesh=new T.InstancedMesh(g,material,rocks.length);
  mesh.name='brasil-espuma';
  rocks.forEach((mat,i)=>mesh.setMatrixAt(i,mat));
  root.add(mesh);
}

function gorgeStone(){
  const geometry=new T.DodecahedronGeometry(1,0),v=geometry.attributes.position,rgb=[];
  for(let j=0;j<v.count;j++){
    const y=v.getY(j),x=v.getX(j),z=v.getZ(j);
    const moss=T.MathUtils.smoothstep(y+.21*Math.cos(x*11.+z*3.),.26,.78);
    const wet=.53+.21*(1.+y);
    rgb.push(wet*(1.-.36*moss),wet*(1.+1.24*moss),wet*(1.19-.67*moss));
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  return geometry;
}

function catarata(c,root,u,rand,m,side){
  const p=(along,x)=>c.at((m+along)/c.length,x*side);
  const ribbons=[[-17,6,12,17.2],[-10,6.8,15.2,18.3],[3,17,17.8,17.9],[14,3,13.1,17.3],[19,4,8,18.5],
    [-29,1.63,6.9,17.65],[16,1.04,8.29,15.76],[24,1.48,7.4,16.59],[31,1.8,7.38,18.45]];
  const face=new T.InstancedMesh(gorgeStone(),new T.MeshLambertMaterial({vertexColors:true}),62+ribbons.length);
  const fern=new T.InstancedMesh(islandFoliage('banana'),frondMaterial(false,true),62);
  const a=new T.Object3D(),color=new T.Color();
  for(let j=0;j<62;j++){
    const z=j<38?j*2.96-54:rand()*104-52;
    const x=j<38?25.4+rand()*2:Math.abs(z)<27?23.4:14+rand()*6;
    const f=p(z,x),high=Math.max(.63,1.2+17*(1-Math.abs(z)/71)+rand()*4)*(x<21?.5:1);
    a.position.set(f.x,SEA+high*.18,f.z);a.rotation.set(.12*rand(),f.heading+.4*rand(),-.22*side);
    a.scale.set(5.3,high,3.1+rand()*3);a.updateMatrix();
    face.setMatrixAt(j,a.matrix);face.setColorAt(j,color.set(j%4?0x474649:0x5e594f));
    a.position.set(0,.73,0).applyMatrix4(a.matrix);a.scale.set(3,3.1,3.4);a.updateMatrix();
    fern.setMatrixAt(j,a.matrix);fern.setColorAt(j,color.set(j%2?0x96e18b:0xcbd675));
  }
  // Break the straight edge of the channel with river stones and
  // giant elephant ears. Keep them clear of the driven line.
  const jungle=new T.InstancedMesh(islandFoliage('fern'),fern.material,76);
  const rocks=[],talus=new T.InstancedMesh(face.geometry,face.material,76);
  for(let j=0;j<76;j++){
    const z=(j%38)*3.68-68+1.45*Math.sin(17.91*j);
    const x=j>=38?12.2+4.3*rand():7.99+1.24*Math.sin(.38*(m+z))+.98*rand();
    const f=p(z,x);
    const k=(j>=38?2.11:1.02)*(.41+.75*rand());
    const height=j>=38?SEA-.53:-.88+.44*Math.sin(j*95.372);
    a.position.set(f.x,height,f.z);a.rotation.set(.1,rand()*3,.21*rand());
    a.scale.set(k*.76,k,k*1.46);a.updateMatrix();
    talus.setMatrixAt(j,a.matrix);talus.setColorAt(j,color.set(j%2?0x575b46:0x555661));
    const plane=(height-SEA)/k;
    if(Math.abs(plane)<.89){
      const radius=k*.91*Math.sqrt(1-plane*plane);
      const ring=new T.Matrix4().makeRotationY(a.rotation.y);
      ring.scale(new T.Vector3(.76*radius,1,1.46*radius));
      ring.setPosition(f.x,SEA+.023,f.z);
      rocks.push(ring);
    }
    a.position.set(0,.69,0).applyMatrix4(a.matrix);a.scale.setScalar(k*(.75+.43*Math.cos(j*9.21)));a.updateMatrix();
    jungle.setMatrixAt(j,a.matrix);jungle.setColorAt(j,color.set(j%3?0xd6ed79:0xaac781));
  }
  whitewater(root,u.skogTime,rocks);
  talus.receiveShadow=true;talus.castShadow=true;
  talus.name='brasil-pedras';jungle.name='brasil-samambaias';root.add(talus,jungle);
  face.castShadow=true;face.receiveShadow=true;
  face.name='brasil-garganta';fern.name='brasil-epifitas';root.add(face,fern);
  // Curved lip, separated ribbons with different heights and a lower fan.
  const pos=[],uv=[],bank=[],idx=[];
  for(const [i,[centre,w,h,x]] of ribbons.entries()){
    // Put the entire lip inside a stepped ledge and end the fan below SEA.
    const ledge=p(centre,x+4.6);
    a.position.set(ledge.x,SEA+h*.47,ledge.z);
    a.rotation.set(0,ledge.heading,0);
    a.scale.set(4.24,h*.79,Math.max(2.86,w*1.16));a.updateMatrix();
    face.setMatrixAt(62+i,a.matrix);face.setColorAt(62+i,color.set(0x41484a));
    const spans=Math.max(3,Math.ceil(w*1.6));
    for(let j=0;j<=21;j++){
      const t=j/21;
      for(let col=0;col<=spans;col++){
        const u=col/spans-.5;
        const thread=centre+w*u;
        const splay=1.+t*t*(w<2?.81:.28)+.105*Math.sin(centre+t*21.);
        const z=centre+w*u*splay+.22*Math.sin(7*t+centre);
        const slip=.59*Math.sin(2.11*thread)+.31*Math.sin(5.33*thread+1.26);
        const f=p(z,x+4.6*(1-t)**10-(1.87+.76*Math.cos(centre))*t+slip);
        pos.push(f.x,SEA+h*(1-t*t)-.19+.22*slip*(1-t),f.z);
        uv.push(thread,h*t);bank.push(u*2);
        if(j&&col){
          const k=bank.length-1,a=k-spans-1;
          idx.push(a-1,a,k,a-1,k,k-1);
        }
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
  geo.setAttribute('bank',new T.Float32BufferAttribute(bank,1));
  const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,defines:{WATERFALL:1},vertexShader:flowVertex,
    fragmentShader:flowPrelude+`
    varying float vBank;
    void main(){
      float t=skogTime;
      vec2 flow=vec2(q.x*2.7,q.y*.53-t*4.);
      float streaks=folds(flow)+.39*folds(flow*2.2+.19*t);
      float plumes=.25*folds(vec2(q.x*.34,q.y*.3-t*1.7));
      float ribbons=sin(9.2*q.x+.27*sin(q.y*1.5-t*4.));
      float fray=abs(vBank)+.096*streaks+.082*ribbons;
      if(fray>.886)discard;
      float veil=clamp(.42+.33*streaks+plumes+.126*ribbons+.28*smoothstep(.51,.82,fray)
        +.51*(1.-smoothstep(.4,4.2,wp.y)),0.,1.);
      vec3 col=mix(vec3(.079,.295,.348),vec3(.96,1.19,1.32),veil);
      gl_FragColor=vec4(col,1.);
    `+end});
  const falls=new T.Mesh(geo,mat);falls.name='brasil-catarata';root.add(falls);
  const cloud=new T.BufferGeometry(),seeds=[];
  for(let i=0;i<260;i++)seeds.push(rand()*43-21,rand(),rand());
  cloud.setAttribute('position',new T.Float32BufferAttribute(seeds,3));
  const spray=new T.Points(cloud,new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float skogTime;
      varying float alpha;
      void main(){
        float t=fract(position.y+skogTime*(.41+.63*position.z));
        float fan=.66+.33*cos(position.x*.53);
        vec3 v=vec3(position.x+sin(t*3.14+position.x),t*(1.5+position.z*5.36)*fan,
                    t*(1.1+3.14*position.z)+position.z*2.3+sin(position.x));
        vec4 mv=modelViewMatrix*vec4(v,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=min(182.,(1.51+3.25*t)*1210./max(1.,-mv.z));
        alpha=(1.-t)*(.095+.25*fan);
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.84,.97,1.,alpha*(1.-smoothstep(.04,.5,r)));
      }`
  }));
  const o=p(0,15.6);
  spray.position.set(o.x,SEA,o.z);spray.rotation.y=o.heading-side*Math.PI/2;
  spray.name='brasil-rocío';root.add(spray);
}

function bridge(c,root,m){
  const b=kit(c,root,'brasil-palafita');
  for(const side of [-1,1]){
    const x=side*5.08;
    for(let i=0;i<18;i++){
      const t=m+5.2*i;
      b.rod(t,x,-.68,.32,3.6,.32,0x674126);
      b.rod(t,x,.89,.37,.21,.37,0xffd069);
      if(i<17){
        b.box(t+2.6,x,-.19,.29,.46,5.26,0x603b27);
        b.box(t+2.6,x,.8,.081,.094,5.3,0xb98b58);
        b.box(t+2.6,x,.47,.06,.077,5.3,0x846638);
      }
    }
  }
  b.done();
}
// Distant headlands and the water beyond the breakers live in the same
// direction space. The horizon stays put through camera cuts and replays.
function litoral(root,u){
  u.brasilDusk={value:0};
  const material=new T.ShaderMaterial({
    uniforms:u,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform float brasilDusk;
      uniform float skogTime;
      ${bayLight}
      // Steep granite shoulders, rounded summit, long saddle.
      float morro(float x,float at,float width,float height){
        float u=(x-at)/width;
        float cap=max(0.,1.-u*u);
        return height*cap*sqrt(cap);
      }
      float skyline(float x,float y,float frequency,float base,out vec3 walls){
        float row=x*frequency;
        float i=floor(row),u=fract(row);
        float r=fract(sin(i*31.1)*715.3);
        float h=base*(.13+.87*r*r)*(.69+.31*sin(i*.61))*smoothstep(.003,.042,.159-x);
        float mask=(1.-smoothstep(h,h+.0015,y))*(1.-smoothstep(.93,1.,u));
        walls=mix(vec3(.232,.157,.23),vec3(.892,.504,.362),smoothstep(.45,.56,u))*(.73+.41*r);
        walls+=vec3(.51,.29,.099)*step(.83,fract(y*341.+r))*step(.58,r);
        return mask;
      }
      void main(){
        vec3 dir=normalize(ray);
        float x=atan(dir.x,dir.z),y=dir.y;
        float sun=length(vec2(x,y)-disk);
        vec3 sky=mix(vec3(1.37,.553,.212),vec3(.681,.285,.396),smoothstep(.0,.27,y));
        sky=mix(sky,vec3(.079,.164,.431),smoothstep(.2,.65,y));
        float cloud=sin(y*91.+.53*sin(x*20.))+.81*sin(y*195.+sin(x*24.))+sin(x*13.);
        sky+=vec3(.477,.191,.057)*smoothstep(.73,2.83,cloud)*smoothstep(.018,.13,y);
        sky+=vec3(1.13,.55,.126)*exp(-15.*sun)+vec3(2.85,1.98,.85)*(1.-smoothstep(.022,.0235,sun));
        float crags=.002*sin(x*123.)+.001*cos(x*214.)+.003*cos(x*32.);
        float hills=(.043+.013*sin(33.*x)+.007*sin(x*49.)+crags)*(1.-.76*smoothstep(.01,.18,x));
        sky=mix(sky,vec3(.471,.239,.304),1.-smoothstep(hills,hills+.003,y));
        float ridge=max(morro(x,-.17,.26,.186),morro(x,-.041,.183,.129))+crags;
        sky=mix(sky,vec3(.234,.151,.233)+.028*sin(78.*x+13.*y),1.-smoothstep(ridge,ridge+.003,y));
        float dome=morro(x,.033+.095*y,.123,.151);
        float saddle=max(morro(x,-.074,.107,.106),morro(x,-.19,.145,.137));
        float mass=max(dome,saddle)+.45*crags;
        float slope=x-.17*y+.004*sin(58.*y+14.*x)+.0017*cos(91.*y-45.*x);
        float granite=sin(72.*slope+17.*y+.77*sin(139.*x+31.*y));
        float face=smoothstep(.2,.28,granite+.2*cos(201.*slope+28.*y));
        float fold=.19+.22*face+.13*granite+.054*sin(211.*slope+granite)
           +.18*smoothstep(-.08,.035,slope)+.034*cos(538.*slope+78.*y);
        float rim=smoothstep(.012,.105,slope)*smoothstep(.013,.071,y);
        vec3 cliff=mix(vec3(.027,.067,.097),vec3(.222,.173,.194),fold);
        cliff+=vec3(.23,.115,.042)*(rim+.64*smoothstep(.06,.113,slope));
        float green=smoothstep(-.011,.034,max(saddle,.068+crags)-y+.071*fold-.025)+smoothstep(.129,.159,y+.022*fold);
        cliff=mix(cliff,vec3(.018,.067,.056)+vec3(.077,.066,.018)*(fold+rim),clamp(green,0.,1.)*.77);
        cliff=mix(vec3(.27,.158,.225),cliff,smoothstep(.0,.049,y));
        sky=mix(sky,cliff,1.-smoothstep(mass,mass+.0016,y));
        if(x<.159&&x>-.31&&y<.052){
          vec3 wall;
          float height=.016+.021*morro(x,-.024,.121,1.);
          float town=skyline(x,y,78.,height,wall);
          sky=mix(sky,wall,.69*town);
          town=skyline(x+.008,y,107.,height*.52,wall);
          sky=mix(sky,wall*.81,town*.92);
        }
        vec3 col=mix(offshore(x,-y,skogTime),sky,smoothstep(-.0008,.0008,y));
        gl_FragColor=vec4(mix(vec3(.54,.61,.59),col,brasilDusk),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),material);
  sky.name='brasil-atardecer';sky.frustumCulled=false;sky.renderOrder=910;
  root.add(sky);
}

export function brasilWaters(c,root,u,random){
  const s=brasilSites(c);
  if(c.config.brasil==='costa'){
    litoral(root,u);
    channel(c,root,u,s.catarata-3,s.catarata+162,1);
    catarata(c,root,u,random,s.catarata+79,1);
    channel(c,root,u,s.orla,c.length+52,1,true);
  }
  if(c.config.brasil==='quedas'){
    for(const [m,d] of [[s.velo,-1],[s.rapidos,1]]){
      channel(c,root,u,m-2,m+142,d);
      catarata(c,root,u,random,m+70,d);
    }
    for(const d of [-1,1])channel(c,root,u,s.puente+38,s.puente+142,d,false,true);
    bridge(c,root,s.puente+45);
  }
}
