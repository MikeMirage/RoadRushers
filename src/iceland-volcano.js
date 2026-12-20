import * as T from 'three';
import {icelandSites,icelandWind} from './iceland-stage.js';

// A broken rim, a glowing throat and a skirt that disappears into the scree.
// Use the local azimuth to carry the lava across facet boundaries.
function cone(){
  const sides=80,vertices=[],uv=[],indices=[];
  const profile=[[0,29],[6,30],[10,39],[15,37],[19,31],[24,24],[31,16],[38,5],[48,-9],[78,-39],[105,-102]];
  profile.forEach(([radius,height],i)=>{
    for(let j=0;j<=sides;++j){
      const a=j/sides*Math.PI*2;
      const r=radius*(1+.096*Math.sin(7*a+.16*i)+.062*Math.cos(21*a+.4*i));
      const y=height+Math.min(1,r*.11)*(2.35*Math.sin(a*4+.6*i)+1.79*Math.sin(13*a+i*.52)+.77*Math.sin(31*a));
      vertices.push(r*Math.sin(a),y,r*Math.cos(a));uv.push(a,i);
      if(j===sides||i===0)continue;
      const k=i*(sides+1)+j;
      indices.push(k-sides-1,k,k+1,k+1,k-sides,k-sides-1);
    }
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  return g;
}
const output=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function plume(u,random){
  // One draw call. The heavier incandescent projectiles follow ballistic arcs,
  // the smoke accelerates downwind and breaks up as it cools.
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
  const seeds=[];
  for(let i=0;i<414;i++)seeds.push(random(),random(),random(),i<54?1:0);
  g.instanceCount=seeds.length/4;
  g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4));
  const material=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 seed;
      uniform float skogTime;
      uniform vec2 ventWind;
      uniform float proximity;
      varying vec2 point;
      varying vec3 tone;
      varying float alpha,smoke;
      void main(){
        smoke=seed.w;
        float t=skogTime,age=fract(seed.x+t*mix(.46+seed.y*.25,.163,smoke));
        float born=t-age/(.46+seed.y*.25);
        float pulse=.5+.5*sin(2.83*born+sin(born*1.3));
        float angle=seed.z*6.28318;
        vec2 outwards=vec2(sin(angle),cos(angle));
        vec3 p=vec3(0.,36.,0.);
        float rise=mix(6.,27.,seed.y)*(.51+.73*pulse);
        p.y+=mix(4.*age*(1.-age)*rise-12.*age*age,age*59.,smoke);
        p.xz+=outwards*(1.+seed.y*2.7+age*mix(19.-6.*seed.y+9.*sin(52.*seed.x),10.,smoke));
        p.xz+=ventWind*age*age*mix(.57,3.1,smoke);
        vec4 centre=modelViewMatrix*vec4(p,1.);
        float r=mix(.24+pow(seed.x,3.)*.72,17.+age*60.+seed.z*11.,smoke);
        centre.xy+=position.xy*r*vec2(1.,mix(2.4,.84,smoke));
        point=position.xy*2.;
        vec3 cinder=mix(vec3(1.53,.041,.002),vec3(4.,1.14,.023),fract(283.*seed.x));
        vec3 ash=mix(vec3(.018,.024,.038),vec3(.077,.088,.103),seed.y*.51+.49*age);
        tone=mix(cinder,ash+vec3(3.,.405,.035)*exp(-age*8.1),smoke);
        alpha=mix(1.-smoothstep(.68,.93,age),.82*(1.-smoothstep(.68,1.,age)),smoke)*smoothstep(0.,.065,age)*proximity;
        gl_Position=projectionMatrix*centre;
      }`,
    fragmentShader:`
      varying vec2 point;
      varying vec3 tone;
      varying float alpha,smoke;
      void main(){
        float v=dot(point,point);
        if(smoke>.5){
          vec2 p=point*11.;
          v+=.163*sin(p.x*1.53+p.y*.64)*sin(p.y*.91)+.07*sin(2.5*p.x-p.y)*cos(2.8*p.y);
        }
        gl_FragColor=vec4(tone,alpha*(1.-smoothstep(.16,.96,v)));
        ${output}`
  });
  const cloud=new T.Mesh(g,material);
  cloud.name='iceland-eruption';
  g.boundingSphere=new T.Sphere(new T.Vector3(0,58,0),96);
  cloud.renderOrder=2;
  return cloud;
}

export function volcanicPeak(c,root,u,random){
  const {crater}=icelandSites(c),p=c.at(crater/c.length);
  const x=p.x+176*p.tangent.x-5*p.normal.x,z=p.z+176*p.tangent.z-5*p.normal.z;
  const uniforms={proximity:{value:0},skogTime:u.skogTime,ventWind:{value:new T.Vector2()},mist:u.horizon};
  const material=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      varying vec2 lane;
      varying vec3 world;
      void main(){
        lane=uv;
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform float skogTime;
      uniform vec3 mist;
      varying vec2 lane;
      varying vec3 world;
      void main(){
        vec3 n=normalize(cross(dFdx(world),dFdy(world)));
        float a=lane.x,h=lane.y;
        float warp=.21*sin(h*2.14+a*8.)+.09*sin(h*6.+a*2.)+.039*sin(h*21.+a*12.);
        warp+=.64*sin(a*3.+.46*h)+.17*sin(24.*a+.5*h);
        float fork=abs(sin(8.*a+warp));
        float flux=sin(55.*a-h*5.6+skogTime*2.76+sin(82.*a+h*4.));
        float veins=(1.-smoothstep(.031,.27+.15*flux,fork))*(1.-smoothstep(4.,8.,h+flux*.3));
        float fractures=(1.-smoothstep(.016,.104,abs(sin(21.*a+2.*warp))))*(1.-smoothstep(2.,7.,h));
        float heat=max(1.-smoothstep(1.9,2.8,h),max(veins,fractures));
        float grit=.75+.16*sin(66.*a+h*9.)+.086*sin(h*17.+a*130.)+.089*sin(a*289.-h*11.);
        vec3 stone=vec3(.036,.049,.074)*grit*(1.15+.66*dot(n,normalize(vec3(-.5,.52,.72))));
        vec3 lava=mix(vec3(1.,.026,.002),vec3(3.,.81,.011),heat*(.73+.26*flux));
        vec3 col=stone+heat*lava+vec3(.18,.015,.002)*exp(-fork*3.);
        col=mix(col,mist,.6*smoothstep(5.3,10.,h)+.09*smoothstep(50.,192.,distance(cameraPosition,world)));
        gl_FragColor=vec4(mix(col,mist,smoothstep(175.,390.,distance(cameraPosition,world))),1.);
        ${output}`
  });
  const mountain=new T.Mesh(cone(),material),cloud=plume(uniforms,random);
  mountain.name='iceland-volcano';
  mountain.position.set(x,p.y+7,z);cloud.position.copy(mountain.position);
  root.add(mountain,cloud);
  const wind={};
  return (pose,time,fx)=>{
    const d=Math.hypot(pose.x-x,pose.z-z);
    mountain.visible=d<435;
    cloud.visible=fx&&d<321;
    uniforms.proximity.value=1-T.MathUtils.smoothstep(d,201,320);
    icelandWind(c,crater,time,wind);
    uniforms.ventWind.value.set(wind.x,wind.z);
    return 1-T.MathUtils.smoothstep(d,119,343);
  };
}
