import * as T from 'three';
import {PATCH_COUNT,ICE_LENGTH,ICE_WIDTH} from './snowpack.js';
export const BASE_FLAKES=2400;

// XZ and the ribbon's signed edge distance are the same inputs as iceAt.
export const snowUniforms=`
  uniform vec4 icePatches[${PATCH_COUNT}];
  uniform vec4 prlBeam;
  uniform float prlNight;
  uniform float prlBlow;
  vec3 crystalSeed(vec2 cell){
    vec3 p=fract(cell.xyx*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yxz+33.33);
    return fract((p.xxy+p.yzz)*p.zyx);
  }
`;
export const snowLight=`
  {
    float r2=1.;
    for(int i=0;i<${PATCH_COUNT};i++){
      vec4 p=icePatches[i];
      vec2 d=prlGround-p.xy;
      vec2 uv=vec2(dot(d,p.zw)/${ICE_WIDTH.toFixed(2)},dot(d,vec2(-p.w,p.z))/${ICE_LENGTH.toFixed(2)});
      r2=min(r2,dot(uv,uv));
    }
    float ice=(1.-smoothstep(.13,1.,r2))*(1.-smoothstep(-1.2,0.,vTrail.z));
    float sunlit=(1.-prlCover)*(1.-.72*prlCloudShade);
    float frost=texture2D(prlField,prlGround*.13).r;
    vec3 viewRay=normalize(vViewPosition)*mat3(viewMatrix);
    float gloss=smoothstep(.15,.68,1.-viewRay.y+.07*waves+.09*wind);
    float polish=smoothstep(.12,.78,frost+.12*brushed+.08*waves);
    outgoingLight*=mix(vec3(1.),vec3(.24,.62,.87),ice*(.99-.19*polish));
    outgoingLight+=vec3(.32,.54,.68)*ice*(.055+gloss)*polish*(.39+.61*sunlit);

    // Long, low ribbons of wind-blown powder. Advect in metres, independently
    // of both the camera and the wheel particles.
    if(prlWeather.z>0.){
      vec2 driftUV=vec2(dot(prlGround,prlWind),dot(prlGround,vec2(-prlWind.y,prlWind.x)));
      driftUV.x-=prlBlow;
      float sweep=texture2D(prlField,driftUV*vec2(.037,.081)).r;
      driftUV.y+=.64*sweep+.13*sin(driftUV.x*.93+prlClock*1.23);
      float plume=texture2D(prlField,driftUV*vec2(.048,.39)).r;
      float veil=smoothstep(.50,.82,sweep)*smoothstep(.43,.8,plume);
      vec3 powder=mix(vec3(.62,.84,1.16),vec3(1.51,1.76,1.94),sunlit);
      outgoingLight=mix(outgoingLight,powder*(1.-.73*prlNight),veil*prlWeather.z*.51);
    }

    // Stationary grains catch the sun as the observer moves. Attenuate beyond
    // the pixel footprint to avoid glitter crawling across the distance.
    vec2 grid=prlGround*1.88;
    vec3 grain=crystalSeed(floor(grid));
    float pixel=max(length(dFdx(grid)),length(dFdy(grid)));
    float radius=clamp(.57*pixel,.043,.14);
    vec2 spot=(fract(grid)-(.2+.6*grain.xy))/radius;
    float phase=dot(cameraPosition.xz,grain.xy-.5)*.48+prlClock*.95+grain.z*83.;
    float flash=smoothstep(.49,.99,sin(phase))*smoothstep(.71,.91,grain.z);
    float glint=(1.-smoothstep(.17,.36,pixel))*flash*(.18+.82*sunlit);
    outgoingLight+=vec3(1.65,1.9,2.06)*glint*exp2(-dot(spot,spot));
    // Two overlapping elliptical headlights, evaluated on the snow itself.
    // They turn with the car's heading, including during a skid.
    if(prlNight>0.){
      vec2 offset=prlGround-prlBeam.xy;
      float front=dot(offset,prlBeam.zw);
      float side=abs(dot(offset,vec2(prlBeam.w,-prlBeam.z)));
      float width=.73+max(front,0.)*.31;
      float lobe=(side-.71-.075*front)/width;
      float light=exp2(-lobe*lobe*1.8)*smoothstep(.85,2.6,front)*(1.-smoothstep(3.,21.,front));
      outgoingLight+=vec3(.77,.71,.50)*light*prlNight*(.92+.12*frost);
    }
  }
`;

// One draw, seeded once. The box follows the car only at the transparent
// boundary so each flake drifts independently in world space.
export function snowfall(uniforms,center){
  const geometry=new T.BufferGeometry();
  let seed=42;
  const samples=Float32Array.from({length:2*BASE_FLAKES*3},()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  });
  geometry.setAttribute('position',new T.BufferAttribute(samples,3));
  const height={value:1};
  const material=new T.ShaderMaterial({
    uniforms:{prlClock:uniforms.prlClock,prlWind:uniforms.prlWind,prlWeather:uniforms.prlWeather,
      prlNight:uniforms.prlNight,prlBeam:uniforms.prlBeam,prlDrift:uniforms.prlDrift,
      center:{value:center},height},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float prlClock,prlDrift,height;
      uniform vec3 center;
      uniform vec2 prlWind;
      uniform vec4 prlWeather;
      uniform vec4 prlBeam;
      uniform float prlNight;
      varying float opacity;
      varying float moon;
      void main(){
        vec3 span=vec3(54.,22.,54.);
        vec3 anchor=center+vec3(0.,6.,0.);
        float seed=fract(dot(position,vec3(17.,53.,97.)));
        float phase=prlClock*(1.1+position.z)+position.x*44.;
        vec3 p=position*span;
        p.y-=prlClock*(.87+seed*1.23);
        p.xz+=prlWind*(prlDrift*(.32+.11*seed)+prlWeather.w*prlWeather.z*.13*sin(phase*.68));
        p.xz+=vec2(.37*sin(phase),.28*cos(phase*.7));
        vec3 delta=mod(p-anchor+.5*span,span)-.5*span;
        vec2 v=anchor.xz+delta.xz-prlBeam.xy;
        float along=dot(prlBeam.zw,v);
        float lit=smoothstep(1.,3.,along)*(1.-smoothstep(9.,21.,along))
          *(1.-smoothstep(1.,1.9,abs(dot(prlBeam.wz*vec2(1.,-1.),v))/max(.1,1.+along*.29)))
          *(1.-smoothstep(-4.,0.,delta.y));
        moon=prlNight*(1.-.77*lit);
        vec4 mv=viewMatrix*vec4(anchor+delta,1.);
        float fade=1.-smoothstep(19.,27.,length(delta.xz));
        fade*=(1.-smoothstep(7.,11.,abs(delta.y)))*smoothstep(1.5,6.,-mv.z);
        float size=.086+.143*seed*seed;
        float pixels=size*.5*height*projectionMatrix[1][1]/max(1.,-mv.z);
        opacity=fade*min(1.,pixels*.53)*(.59+.38*seed);
        gl_PointSize=clamp(pixels,1.7,18.);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying float opacity;
      varying float moon;
      void main(){
        float k=length(gl_PointCoord-.5);
        float a=1.-smoothstep(.08,.5,k);
        vec3 flake=mix(vec3(1.85),vec3(.64,.84,1.),k*2.);
        gl_FragColor=vec4(flake*mix(vec3(1.),vec3(.18,.36,.76),moon),opacity*a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const flakes=new T.Points(geometry,material);
  flakes.name='PRL snowfall';flakes.frustumCulled=false;flakes.renderOrder=12;
  flakes.onBeforeRender=renderer=>{height.value=renderer.domElement.height;};
  return flakes;
}
