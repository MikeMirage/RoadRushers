import * as T from 'three';
import {kit} from './sweden-landmarks.js';
import {SEA} from './rally-water.js';
import {brasilSites} from './brasil-stage.js';
import {frondMaterial,islandFoliage} from './biome-foliage.js';

const flowVertex=`
  varying vec2 q;
  varying vec3 wp;
  void main(){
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
      uv.push(offshore?275:x,m-from);
    }
    if(i>0){const a=i*2;idx.push(a-2,a,a+1,a-2,a+1,a-1);}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:u,vertexShader:flowVertex,
    defines:{SURF:ocean?1:0,STREAM:river?1:0},fragmentShader:flowPrelude+`
    void main(){
      float t=skogTime;
      float ripple=folds(q*.67+vec2(t*.93,t*.27))+.33*folds(q*2.6-vec2(t*1.41,t*.5));
      float sun=pow(max(0.,dot(normalize(cameraPosition-wp),normalize(vec3(-.62,.47,-1.)))),17.);
      float flicker=smoothstep(.44,1.03,ripple);
      #if SURF==1
        float d=q.x+.62*sin(q.y*.25)+.48*sin(q.y*.56+t*.77)+ripple*.46;
        float swell=fract(d*.118+t*.16);
        float lace=1.-smoothstep(.008,.21,abs(swell-.65+ripple*.063));
        float wash=1.-smoothstep(11.,15.3,d+sin(t*1.42)*1.44);
        vec3 col=mix(vec3(.063,.62,.53),vec3(.024,.27,.41),smoothstep(12.,38.,d));
        col=mix(col,vec3(.94,.99,.98),clamp(.74*wash+lace*(.44+.38*ripple)*(1.-smoothstep(13.,26.,d)),0.,1.));
        col+=vec3(.91,.53,.24)*sun*(.38+1.54*flicker)+.17*flicker;
        vec3 dir=normalize(wp-cameraPosition);
        float az=atan(dir.x,dir.z);
        vec3 farSea=mix(vec3(.47,.353,.432),vec3(.22,.39,.51),smoothstep(0.,.089,-dir.y));
        farSea+=vec3(.89,.52,.233)*exp(-14.*abs(az-.245))*(.31+.13*sin(dir.y*1312.+sin(az*222.)));
        col=mix(col,farSea,smoothstep(33.,110.,distance(cameraPosition,wp)));
      #else
        float band=length(vec2(q.x-15.3,(q.y-${((to-from)*.5).toFixed(2)})*.43));
        float foam=1.-smoothstep(1.2,7.1,band+.81*ripple);
        float rings=.5+.5*sin(3.7*band-t*5.+ripple*1.4);
        #if STREAM==1
          foam=.18+.38*smoothstep(.22,.92,folds(q*vec2(.17,.33)+vec2(t*.71,.0)));
          rings=flicker;
        #endif
        vec3 col=mix(vec3(.019,.132,.155),vec3(.031,.41,.37),.43+.24*ripple+.33*rings);
        col+=vec3(.53,.72,.76)*foam*(.64+.5*rings)+.085*flicker;
        col=mix(col,vec3(.331,.479,.493),smoothstep(69.,128.,distance(cameraPosition,wp)));
      #endif
      gl_FragColor=vec4(col,1.);
    `+end});
  const mesh=new T.Mesh(g,mat);mesh.name=ocean?'brasil-surf':'brasil-rio';root.add(mesh);
}

function catarata(c,root,u,rand,m,side){
  const p=(along,x)=>c.at((m+along)/c.length,x*side);
  const face=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshLambertMaterial(),62);
  const fern=new T.InstancedMesh(islandFoliage('banana'),frondMaterial(false,true),62);
  const a=new T.Object3D(),color=new T.Color();
  for(let j=0;j<62;j++){
    const z=j<38?j*2.96-54:rand()*104-52;
    const x=j<38?25.4+rand()*2:Math.abs(z)<27?23.4:14+rand()*6;
    const f=p(z,x),high=Math.max(.63,1.2+17*(1-Math.abs(z)/71)+rand()*4)*(x<21?.5:1);
    a.position.set(f.x,SEA+high*.18,f.z);a.rotation.set(.12*rand(),f.heading+.4*rand(),-.22*side);
    a.scale.set(5.3,high,3.1+rand()*3);a.updateMatrix();
    face.setMatrixAt(j,a.matrix);face.setColorAt(j,color.set(j%4?0x474649:0x5e594f));
    a.position.y+=high*.84;a.scale.set(3,3.1,3.4);a.updateMatrix();
    fern.setMatrixAt(j,a.matrix);fern.setColorAt(j,color.set(j%2?0x96e18b:0xcbd675));
  }
  // Break the straight edge of the channel with river stones and
  // giant elephant ears. Keep them clear of the driven line.
  const jungle=new T.InstancedMesh(islandFoliage('fern'),fern.material,76);
  const talus=new T.InstancedMesh(face.geometry,face.material,76);
  for(let j=0;j<76;j++){
    const z=(j%38)*3.68-68+1.45*Math.sin(17.91*j);
    const x=j>=38?13.8+2.9*rand():8.26+.85*Math.sin(.38*(m+z))+.88*rand();
    const f=p(z,x);
    const k=(j>=38?2.11:1.02)*(.41+.75*rand());
    const height=j>=38?SEA-.53:-.88+.44*Math.sin(j*95.372);
    a.position.set(f.x,height,f.z);a.rotation.set(.1,rand()*3,.21*rand());
    a.scale.set(k*.76,k,k*1.46);a.updateMatrix();
    talus.setMatrixAt(j,a.matrix);talus.setColorAt(j,color.set(j%2?0x575b46:0x555661));
    a.position.y+=k*.75;a.scale.setScalar(k*(.59+.46*Math.cos(j*9.21)));a.updateMatrix();
    jungle.setMatrixAt(j,a.matrix);jungle.setColorAt(j,color.set(j%3?0xd6ed79:0xaac781));
  }
  talus.receiveShadow=true;talus.castShadow=true;
  talus.name='brasil-pedras';jungle.name='brasil-samambaias';root.add(talus,jungle);
  face.castShadow=true;face.receiveShadow=true;
  face.name='brasil-garganta';fern.name='brasil-epifitas';root.add(face,fern);
  // Curved lip, separated ribbons with different heights and a lower fan.
  const pos=[],uv=[],idx=[];
  for(const [centre,w,h,x] of [[-17,6,12,17.2],[-10,6.8,15.2,18.3],[3,17,17.8,17.9],[14,3,13.1,17.3],[19,4,8,18.5]]){
    for(let j=0;j<=18;j++){
      const t=j/18;
      for(const d of [-1,1]){
        const z=centre+.5*w*d*(1+.091*t)+.29*Math.sin(4*t+centre);
        const f=p(z,x+3.9*(1-t)**12-2.83*t+.21*Math.sin(6*t+centre));
        pos.push(f.x,SEA+h*(1-t*t)+.28,f.z);
        uv.push(z,h*t);
      }
      if(j>0){const k=pos.length/3-2;idx.push(k-2,k,k+1,k-2,k+1,k-1);}
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
  const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:flowVertex,
    fragmentShader:flowPrelude+`
    void main(){
      float t=skogTime;
      vec2 flow=vec2(q.x*2.7,q.y*.53-t*4.);
      float streaks=folds(flow)+.39*folds(flow*2.2+.19*t);
      float plumes=.25*folds(vec2(q.x*.34,q.y*.3-t*1.7));
      float veil=clamp(.53+.19*streaks+plumes+.58*(1.-smoothstep(.4,5.,wp.y)),0.,1.);
      vec3 col=mix(vec3(.043,.36,.46),vec3(.9,1.11,1.32),veil);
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
        vec3 v=vec3(position.x+sin(t*3.14+position.x),t*(.91+position.z*3.95),t*4.+position.z*2.);
        vec4 mv=modelViewMatrix*vec4(v,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=min(182.,(1.2+2.8*t)*1250./max(1.,-mv.z));
        alpha=(1.-t)*.33;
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
      float dome(float t,float a,float width){
        float d=(t-a)/width;
        return sqrt(max(0.,1.-d*d));
      }
      void main(){
        vec3 dir=normalize(ray);
        float x=atan(dir.x,dir.z),y=dir.y;
        float crags=.004*sin(x*123.)+.003*sin(x*214.)+.006*cos(x*32.);
        float sun=length(vec2(x-.245,y-.061));
        vec3 sky=mix(vec3(1.14,.554,.28),vec3(.46,.33,.62),smoothstep(.0,.237,y));
        sky=mix(sky,vec3(.073,.244,.56),smoothstep(.18,.62,y));
        float cloud=sin(y*91.+.53*sin(x*20.))+.81*sin(y*195.+sin(x*24.))+sin(x*13.);
        sky+=vec3(.36,.155,.055)*smoothstep(1.,2.9,cloud)*smoothstep(.024,.12,y);
        sky+=vec3(1.4,.79,.23)*exp(-13.*sun)+vec3(2.6,2.,1.1)*(1.-smoothstep(.021,.022,sun));
        float hills=.04+.023*sin(17.*x)+.014*sin(x*27.)+crags;
        float mass=max(.177*dome(x,-.105,.154),.112*dome(x,.004,.13));
        float coast=max(.131*dome(x,-.11,.103),.093*dome(x,-.006,.055));
        sky=mix(sky,vec3(.49,.281,.341),1.-smoothstep(hills,hills+.004,y));
        sky=mix(sky,vec3(.246,.188,.29)+.038*sin(63.*x+7.*y),1.-smoothstep(mass+crags,mass+.004+crags,y));
        sky=mix(sky,vec3(.102,.124,.209)+.027*sin(71.*x-4.*y),1.-smoothstep(coast+crags,coast+.004+crags,y));
        vec3 sea=mix(vec3(.47,.353,.432),vec3(.22,.39,.51),smoothstep(0.,.089,-y));
        sea+=vec3(.89,.52,.233)*exp(-14.*abs(x-.245))*(.31+.13*sin(y*1312.+sin(x*222.)));
        vec3 col=mix(sea,sky,smoothstep(-.002,.002,y));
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
