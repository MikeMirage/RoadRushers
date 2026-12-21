import * as T from 'three';

// World-anchored showers of leaves. Wrap the volume around the observer,
// fade the far edges and resolve the vortex behind the car in its own axes.
// No per-frame array rebuild. Phase and translation come from the tape.
export function autumnLeaves(u,random){
  const leaves=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
  const positions=[];
  for(let i=0;i<570;i++)positions.push(random()*58,random()*10,random()*58,random());
  leaves.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(positions),4));
  leaves.instanceCount=positions.length/4;
  u.carAxis={value:new T.Vector3()};
  u.swirl={value:new T.Vector3()};
  const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      attribute vec4 seed;
      uniform float skogTime;
      uniform vec3 skogFocus,swirl,carAxis;
      varying vec4 hue;
      varying vec2 v;
      void main(){
        float t=skogTime,phase=31.4*seed.w;
        float wind=swirl.z;
        float cycle=t*(.85+.39*seed.w)+phase;
        float spin=cycle*4.+.83*sin(phase+2.*t);
        vec2 along=carAxis.xy;
        vec2 right=vec2(along.y,-along.x);
        vec2 drift=mod(seed.xz+.5*58.-skogFocus.xz+swirl.xy*(.77+.4*seed.w),58.)-29.;
        drift+=vec2(cos(cycle),sin(1.1*cycle))*(.41+1.5*wind);
        float forward=dot(drift,along),lateral=dot(drift,right);
        float away=length(drift);
        float falling=mod(seed.y-1.44*cycle,10.);
        float y=falling*(.47+.53*seed.w)+.17;
        float kick=(1.-smoothstep(.1,4.1,abs(lateral)))*smoothstep(.3,2.,-forward)*
          (1.-smoothstep(3.,13.,-forward))*carAxis.z;
        y+=kick*(1.42+sin(phase+forward*1.2));
        drift+=kick*right*(.9+sin(phase))*sign(lateral);
        vec3 p=skogFocus+vec3(drift.x,y,drift.y);
        vec4 view=modelViewMatrix*vec4(p,1.);
        float fade=(1.-smoothstep(20.,27.,away))*smoothstep(.0,.67,falling)*
          (1.-smoothstep(7.2,10.,falling))*smoothstep(1.7,5.,-view.z);
        float density=.51+wind*.39;
        fade*=1.-smoothstep(density,density+.065,seed.w);
        v=position.xy*2.;
        vec2 xy=position.xy*vec2(1.,.38+.45*abs(cos(spin)));
        xy=mat2(cos(cycle*2.),sin(cycle*2.),-sin(cycle*2.),cos(cycle*2.))*xy;
        view.xy+=xy*(.178+.209*seed.w);
        vec3 gold=mix(vec3(.77,.128,.009),vec3(1.24,.628,.055),.5+.5*sin(phase*5.));
        hue=vec4(gold*(.82+.31*cos(spin)),fade);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      varying vec4 hue;
      varying vec2 v;
      void main(){
        float tip=abs(v.x);
        float vein=abs(v.y-.13*(1.-v.x*v.x));
        float serration=.065*sin(24.*v.x);
        float edge=1.-tip*.88-vein*.94+serration;
        gl_FragColor=vec4(hue.rgb*(.92+.13*sign(v.y)),hue.a*smoothstep(-.08,.23,edge));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const cloud=new T.Mesh(leaves,mat);
  cloud.name='tramuntana-hojarasca';cloud.frustumCulled=false;cloud.renderOrder=4;
  return cloud;
}

export function updateAutumn(u,leaves,pose,time,wind,fx,section){
  leaves.visible=fx&&section.tunnel<.5;
  if(!leaves.visible)return;
  u.carAxis.value.set(Math.sin(pose.heading),Math.cos(pose.heading),Math.min(1,pose.speed/27));
  const burst=Math.min(1,wind.speed/21);
  // The prevailing direction integrates to a continuous distance even
  // while the current gust changes at a sheltered exit.
  const along=4.4*time-2.7*Math.cos(1.23*time+.64*Math.sin(time*.41));
  u.swirl.value.set(-.89*along+.11*wind.x,.44*along+.19*wind.z,burst);
}
