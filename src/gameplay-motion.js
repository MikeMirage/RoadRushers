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
    if(!(speed>11&&dt>.002&&dt<.09&&amount>0)){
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
      const maximum=Math.min(22,amount*Math.min(15,.016*Math.min(width,height)));
      exposure.set(amount/(72*dt),maximum*T.MathUtils.smoothstep(speed,11,34));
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
    float edge=smoothstep(.23,1.04,max(abs(ndc.x),.94*abs(ndc.y)));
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
    if(blur>.015||span>15.){
      vec2 r=pixel*blur;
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
