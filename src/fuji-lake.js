import * as T from 'three';
import {kit} from './sweden-landmarks.js';
import {fujiSites} from './fuji-stage.js';
import {SEA} from './rally-water.js';

// A distant ridgeline evaluated from a world direction. The lake evaluates
// the same profile with a mirrored ray, including the snow gullies and sun.
// No second scene render or screen-space sampling is required.
const sunrise=`
  float ridge(float x){
    return .52*sin(46.*x)+.33*sin(83.*x+1.)+.15*cos(176.*x);
  }
  vec3 horizon(vec3 ray){
    float x=atan(ray.x,ray.z)-.026;
    float y=ray.y;
    float s=clamp(abs(x)*3.97,0.,1.);
    float edge=.003*ridge(x*3.)+.0012*ridge(x*9.);
    float rise=.115*pow(1.-s,1.67)+.015*(1.-s);
    float peak=.015+min(.119,rise)+edge;
    vec3 sky=mix(vec3(1.,.683,.482),vec3(.144,.383,.776),smoothstep(.016,.171,y));
    sky=mix(sky,vec3(.071,.258,.74),smoothstep(.19,.72,y));
    float cloud=smoothstep(.41,.77,ridge(x*.4+.42)*.35+.54*ridge(y*3.7));
    sky+=cloud*vec3(.19,.09,.064)*smoothstep(.04,.2,y);
    float radial=length(vec2(x+.158,y-.048));
    float sun=exp(-radial*15.);
    sky+=vec3(1.,.48,.21)*sun*1.41+vec3(2.,1.9,1.47)*(1.-smoothstep(.009,.0098,radial));
    if(y<peak){
      float ribs=ridge(x*1.13/(.462+6.*(.138-y)))+.27*ridge(x*8.);
      float key=clamp(.5-x*6.8+.21*ribs,.03,1.);
      float snow=smoothstep(.094,.101,y-.011*ribs-.003*ridge(x*11.));
      vec3 rock=mix(vec3(.052,.099,.225),vec3(.435,.326,.368),key);
      vec3 cap=mix(vec3(.395,.591,.847),vec3(1.17,.976,.913),key);
      sky=mix(rock,cap,snow);
      sky=mix(sky,vec3(.483,.393,.484),1.-smoothstep(.013,.099,y));
    }
    float hills=.017+.012*ridge(x*.46)+.0025*ridge(x*4.)+.08*smoothstep(.12,.45,abs(x));
    sky=mix(sky,vec3(.195,.223,.339),1.-smoothstep(hills-.003,hills,y));
    sky=mix(sky,vec3(.081,.118,.178),1.-smoothstep(.002,.024,y-.014*ridge(x*.62+.16)));
    return sky+sun*vec3(.7,.29,.11);
  }
`;
function backdrop(root){
  const material=new T.ShaderMaterial({
    depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        vec2 uvN=position.xy;
        ray=vec3(uvN.x/projectionMatrix[0][0],uvN.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
        gl_Position=vec4(uvN,1.,1.);
      }`,
    fragmentShader:sunrise+`
      varying vec3 ray;
      void main(){
        vec3 dir=normalize(ray);
        vec3 col=horizon(vec3(dir.x,abs(dir.y),dir.z));
        if(dir.y<0.)col=mix(col,vec3(.071,.211,.294),.13);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),material);
  sky.name='fuji-sunrise';sky.frustumCulled=false;sky.renderOrder=910;
  root.add(sky);
}

function inlet(c,root,u,start,end){
  const positions=[],idx=[];
  for(let i=0;i<=120;i++){
    const progress=(start+(end-start)*i/120)/c.length;
    for(const x of [c.widthAt(progress)*.5,660]){
      const p=c.at(progress,x);positions.push(p.x,SEA,p.z);
    }
    const a=i*2;
    if(i<120)idx.push(a,a+2,a+1,a+2,a+3,a+1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(idx);
  const material=new T.ShaderMaterial({
    uniforms:u,
    vertexShader:`
      varying vec3 point;
      void main(){point=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:sunrise+`
      varying vec3 point;
      uniform float skogTime;
      void main(){
        vec3 ray=normalize(point-cameraPosition);
        float t=skogTime;
        vec2 p=point.xz;
        float wave=sin(1.54*p.y+t+sin(.46*p.x))+.49*sin(2.72*p.y+.6*p.x-t*1.8);
        float close=1.-smoothstep(27.,143.,distance(cameraPosition,point));
        ray.y=-ray.y+wave*.005;
        ray.x+=wave*.003;
        vec3 col=mix(vec3(.026,.155,.244),horizon(ray),.87-.58*close);
        col+=vec3(.083,.166,.214)*close*wave*.22;
        col+=vec3(.72,.48,.15)*smoothstep(1.31,1.5,wave)*(.3+.7*close);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const water=new T.Mesh(geo,material);water.name='fuji-mirror';root.add(water);
}

function torii(b,m,x,k,angle=0,y=0){
  b.frame(m,x,angle,y);
  const red=0xc52313,ink=0x222237;
  for(const side of [-1,1]){
    const dx=x+side*2.68*k;
    b.rod(m,dx,3.24*k,.51*k,6.62*k,.51*k,red,side*.038);
    b.rod(m,dx+side*.091*k,.61*k,.58*k,1.54*k,.58*k,ink);
    b.rod(m,dx-side*.109*k,6.22*k,.78*k,.19*k,.78*k,ink);
    for(const [h,thick,tint] of [[6.53,.4,red],[6.92,.32,ink]]){
      b.box(m,x+side*3.65*k,(h+.14)*k,1.85*k,thick*k,.86*k,tint,side*.16);
    }
  }
  b.box(m,x,6.53*k,5.55*k,.4*k,.85*k,red);
  b.box(m,x,6.92*k,5.59*k,.32*k,.86*k,ink);
  b.box(m,x,5.19*k,7.52*k,.39*k,.37*k,red);
  b.box(m,x,5.78*k,.96*k,1.3*k,.66*k,0xf9a329);
  b.box(m-.07*k,x,5.78*k,.79*k,1.21*k,.69*k,ink);
  b.frame();
}

export function fujiShore(c,root,u){
  const s=fujiSites(c);
  backdrop(root);
  inlet(c,root,u,s.orilla-7,s.santuario+11);
  inlet(c,root,u,s.muelle-16,s.muelle+248);
  for(const [start,end] of [[s.orilla,s.santuario],[s.muelle,s.muelle+228]]){
    const b=kit(c,root,'fuji-inlet');
    torii(b,start+87,13.8,1.17,-.53,SEA-.06);
    const dock=end-49;
    b.frame(dock,0);
    for(let i=0;i<23;i++){
      b.box(dock,7.7+i*.5,-.059-i*.014, .49,.21,2.73, i%4===0?0x83543d:0xad7252);
      if(i%5===0)for(const side of [-1,1])
        b.rod(dock+1.3*side,7.7+i*.5,-.91,.21,2.34,.21,0x452622);
    }
    b.frame();
    for(const [n,x,turn] of [[68,24,.42],[91,33,-.66],[130,19,.93],[162,32,.26],[181,22,-.32]]){
      const m=start+n;
      b.frame(m,x,turn,SEA);
      b.box(m,x,.13,1.65,.41,3.87,0xf5e1bd);
      for(const sign of [-1,1]){
        b.box(m,x+sign*.82,.39,.084,.24,3.86,0xb83c23);
        b.box(m+sign*.72,x,.41,1.64,.19,.36,0x824a2b);
        b.box(m,x+sign*1.19,.35,.093,.09,2.82,0x92583c,0,0,sign*.48);
      }
      b.frame();
    }
    for(let m=start+19;m<end-16;m+=5.9){
      const x=c.widthAt(m/c.length)*.5+.49;
      b.rod(m,x,.48,.15,1.18,.15,0xe1dece);
      b.rod(m,x,.83,.16,.22,.16,0xe76522);
    }
    b.done();
  }
  const walk=kit(c,root,'fuji-shrine',true);
  for(let i=0;i<6;i++)torii(walk,s.santuario+12+i*8.1,10.8,.83);
  walk.done();
}
