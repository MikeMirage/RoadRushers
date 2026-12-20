import * as T from 'three';

// The scene target is opaque RGBA. Preserve the normal RGB blend while
// writing zero coverage into its spare alpha channel at each visible car
// sample. MSAA resolves coverage with the colour, including antialiased
// silhouettes, instanced paint, transparent glass and translucent ghosts.
const blends=new WeakMap();
export function maskVehicle(root,enabled){
  root?.traverse(node=>{
    if(!node.isMesh)return;
    const list=Array.isArray(node.material)?node.material:[node.material];
    for(const m of list){
      if(!enabled){
        const original=blends.get(m);
        if(original){Object.assign(m,original);blends.delete(m);}
        continue;
      }
      // Lamps, plumes and additive glare must not mask their whole quad.
      if(m.blending!==T.NormalBlending||m.isShaderMaterial||m.alphaToCoverage)continue;
      const {blending,blendSrc,blendDst,blendSrcAlpha,blendDstAlpha}=m;
      blends.set(m,{blending,blendSrc,blendDst,blendSrcAlpha,blendDstAlpha});
      m.blending=T.CustomBlending;
      m.blendSrc=m.transparent&&!m.premultipliedAlpha?T.SrcAlphaFactor:T.OneFactor;
      m.blendDst=m.transparent?T.OneMinusSrcAlphaFactor:T.ZeroFactor;
      m.blendSrcAlpha=m.blendDstAlpha=T.ZeroFactor;
    }
  });
}

// Reproject the current scene through the last camera. No colour history,
// velocity render target or extra pass. Exposure stays constant at 30–120 Hz.
export class GameplayMotion {
  constructor(){
    this.previous=new T.Matrix4();
    this.position=new T.Vector3();
    this.orientation=new T.Quaternion();
    this.reset();
  }
  reset(){this.ready=false;}
  update(camera,dt,speed,mode,width,height,{oldClip,shutter},strength=1){
    const exposure=shutter.value;
    exposure.set(0,0);
    const amount=T.MathUtils.clamp(strength,0,1.8);
    if(!(speed>7&&dt>.002&&dt<.09&&amount>0)){
      this.reset();
      return;
    }
    const continuous=this.ready&&this.mode===mode&&this.width===width&&this.height===height
      &&Math.abs(camera.fov-this.fov)<4
      &&Math.abs(camera.quaternion.dot(this.orientation))>.997
      &&camera.position.distanceToSquared(this.position)<Math.max(2.5,3*speed*dt)**2;
    if(continuous){
      // Compose in double precision before upload, including on long stages.
      oldClip.value.multiplyMatrices(this.previous,camera.matrixWorld).multiply(camera.projectionMatrixInverse);
      // Scale the streak with the short side so adaptive resolution doesn't
      // change the perceived speed. Reach full travel at about 110 km/h.
      const maximum=Math.min(72,amount*Math.min(60,.046*Math.min(width,height)));
      exposure.set(amount/(24*dt),maximum*T.MathUtils.smoothstep(speed,7,31));
    }
    this.previous.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    this.position.copy(camera.position);
    this.orientation.copy(camera.quaternion);
    this.mode=mode;this.fov=camera.fov;
    this.width=width;this.height=height;
    this.ready=true;
  }
}

// Reject taps that cross a vehicle edge. Resolve depth of field and travel in
// one kernel so moving distant scenery never pays for two full sets of taps.
export const motionUniforms=`
  uniform highp sampler2D sceneDepth;
  uniform vec4 lens;
  uniform vec2 pixel;
  uniform mat4 oldClip;
  uniform vec2 shutter;

  void gatherScene(inout vec4 sum,vec2 uv,float w){
    vec4 sampleColor=texture2D(tDiffuse,uv);
    sum+=vec4(sampleColor.rgb,1.)*(w*step(.995,sampleColor.a));
  }
`;

export const motionResolve=`
  gl_FragColor=texture2D(tDiffuse,vUv);
  if(gl_FragColor.a>.995&&(shutter.y>.5||lens.w>.0)){
    float rawDepth=texture2D(sceneDepth,vUv).r;
    vec2 ndc=2.*vUv-1.;
    // Give nearby ground and the sides more travel than the vanishing point.
    float edge=smoothstep(.10,.86,max(abs(ndc.x),max(-ndc.y,.55*ndc.y)));
    edge*=1.-.50*smoothstep(.18,.94,ndc.y);
    vec2 travel=vec2(0.);
    float span=0.;
    if(shutter.y*edge>.5&&rawDepth<1.){
      vec4 old=oldClip*vec4(ndc,rawDepth*2.-1.,1.);
      if(old.w>.001){
        vec2 offset=(old.xy/old.w-ndc)*.5/pixel;
        float pixels=length(offset);
        span=min(pixels*shutter.x,shutter.y)*edge;
        if(span>.5)travel=offset*pixel*(span/max(pixels,.0001));
      }
    }
    float metres=(lens.x*lens.y)/(lens.y-rawDepth*(lens.y-lens.x));
    float blur=smoothstep(.31,1.19,(metres-lens.z)/max(lens.z,1.))*lens.w;
    if(span>18.){
      // Longer streaks need closer taps to keep poles and lane markings
      // continuous. Stagger the pairs in screen space, never over time.
      float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      vec4 sum=vec4(gl_FragColor.rgb,1.);
      for(int i=1;i<=6;i++){
        float t=(float(i)+jitter*.8)/6.;
        float weight=1.-.45*t*t;
        vec2 tap=travel*(.48*t);
        gatherScene(sum,vUv+tap,weight);
        gatherScene(sum,vUv-tap,weight);
      }
      gl_FragColor.rgb=sum.rgb/sum.a;
    }else if(blur>.015||span>15.){
      // Cross-fade the lens offsets out as the line kernel takes over.
      // Wide, displaced disc samples would repeat road stripes on turns.
      vec2 r=pixel*blur*(1.-smoothstep(2.,16.,span));
      vec4 sum=vec4(gl_FragColor.rgb,1.)*1.75;
      vec2 a=r*vec2(.82,.29)+travel*.38;
      vec2 b=r*vec2(-.29,.82)+travel*.50;
      vec2 c=r*vec2(.20,.40)+travel*.12;
      vec2 d=r*vec2(-.40,.20)+travel*.25;
      gatherScene(sum,vUv+a,1.);gatherScene(sum,vUv-a,1.);
      gatherScene(sum,vUv+b,1.);gatherScene(sum,vUv-b,1.);
      gatherScene(sum,vUv+c,1.);gatherScene(sum,vUv-c,1.);
      gatherScene(sum,vUv+d,1.);gatherScene(sum,vUv-d,1.);
      gl_FragColor.rgb=sum.rgb/sum.a;
    }else if(span>.5){
      vec4 sum=vec4(gl_FragColor.rgb,1.);
      gatherScene(sum,vUv+travel*.16,.96);gatherScene(sum,vUv-travel*.16,.96);
      gatherScene(sum,vUv+travel*.32,.80);gatherScene(sum,vUv-travel*.32,.80);
      gatherScene(sum,vUv+travel*.48,.55);gatherScene(sum,vUv-travel*.48,.55);
      gl_FragColor.rgb=sum.rgb/sum.a;
    }
  }
  gl_FragColor.a=1.;
`;
