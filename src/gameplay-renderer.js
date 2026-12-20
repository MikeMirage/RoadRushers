import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

class GameplayScenePass extends RenderPass {
  constructor(scene,camera,draw){super(scene,camera);this.draw=draw;}
  render(renderer,writeBuffer,readBuffer){
    const autoClear=renderer.autoClear;
    renderer.setRenderTarget(this.renderToScreen?null:readBuffer);renderer.autoClear=this.clear;
    try{this.draw();}finally{renderer.autoClear=autoClear;}
  }
}

// Reuse the multisampled scene depth, in metres. Resolve a small disk only
// behind the driving corridor. UI is composited outside this pass.
function lensOutput(target){
  const pass=new OutputPass();
  pass.needsSwap=false; // The scene always writes to this one read buffer.
  target.depthTexture=new THREE.DepthTexture(target.width,target.height);
  const lens=new THREE.Vector4(),pixel=new THREE.Vector2();
  Object.assign(pass.uniforms,{sceneDepth:{value:target.depthTexture},lens:{value:lens},pixel:{value:pixel}});
  pass.material.fragmentShader=pass.material.fragmentShader
    .replace('uniform sampler2D tDiffuse;',`
      uniform sampler2D tDiffuse;
      uniform highp sampler2D sceneDepth;
      uniform vec4 lens;
      uniform vec2 pixel;`)
    .replace('gl_FragColor = texture2D( tDiffuse, vUv );',`
      gl_FragColor = texture2D(tDiffuse,vUv);
      float rawDepth=texture2D(sceneDepth,vUv).r;
      float metres=(lens.x*lens.y)/(lens.y-rawDepth*(lens.y-lens.x));
      float blur=smoothstep(.31,1.19,(metres-lens.z)/max(lens.z,1.))*lens.w;
      if(blur>.015){
        vec2 r=pixel*blur;
        vec3 b=gl_FragColor.rgb*1.75;
        b+=texture2D(tDiffuse,vUv+r*vec2( .82, .29)).rgb;
        b+=texture2D(tDiffuse,vUv+r*vec2(-.82,-.29)).rgb;
        b+=texture2D(tDiffuse,vUv+r*vec2(-.29, .82)).rgb;
        b+=texture2D(tDiffuse,vUv+r*vec2( .29,-.82)).rgb;
        b+=texture2D(tDiffuse,vUv+r*vec2( .20, .40)).rgb;
        b+=texture2D(tDiffuse,vUv+r*vec2(-.20,-.40)).rgb;
        b+=texture2D(tDiffuse,vUv+r*vec2(-.40, .20)).rgb;
        b+=texture2D(tDiffuse,vUv+r*vec2( .40,-.20)).rgb;
        gl_FragColor.rgb=b/9.75;
      }`);
  return pass;
}

/** The default path renders straight to the canvas, without offscreen buffers. */
export class GameplayRenderer {
  constructor(renderer,scene,camera){Object.assign(this,{renderer,scene,camera,samples:0});this.size=new THREE.Vector2();}
  setOcclusion(occlusion){this.occlusion=occlusion;}
  drawScene(){if(this.occlusion)this.occlusion.render(this.renderer,this.scene,this.camera);else this.renderer.render(this.scene,this.camera);}
  // Route changes are infrequent. Keep the direct low-power path buffer-free.
  setLens(amount){
    this.aperture=amount;
    if(this.composer&&!!this.composer.readBuffer.depthTexture!==!!amount)this.configureOutput();
  }
  configureOutput(){
    const buffer=this.composer.readBuffer;
    if(this.output){this.composer.removePass(this.output);this.output.dispose();}
    if(buffer.depthTexture||this.aperture){buffer.dispose();buffer.depthTexture=null;}
    this.output=this.aperture?lensOutput(buffer):new OutputPass();
    this.composer.addPass(this.output);
  }
  setGraphics({samples=0}){
    const count=Math.min(samples,this.renderer.capabilities.maxSamples);
    if(count===this.samples)return;
    this.composer?.dispose();this.output?.dispose();this.composer=null;this.output=null;this.samples=count;this.lastSize='';
    if(!count)return;
    const target=new THREE.WebGLRenderTarget(1,1,{samples:count});
    this.composer=new EffectComposer(this.renderer,target);
    this.composer.addPass(new GameplayScenePass(this.scene,this.camera,()=>this.drawScene()));
    this.configureOutput();
  }
  render(dt,focus=0){
    const renderer=this.renderer,autoReset=renderer.info.autoReset;
    renderer.info.autoReset=false;renderer.info.reset();
    if(this.composer){
      renderer.getSize(this.size);const ratio=renderer.getPixelRatio(),key=`${this.size.x},${this.size.y},${ratio}`;
      if(key!==this.lastSize){this.composer.setPixelRatio(ratio);this.composer.setSize(this.size.x,this.size.y);this.lastSize=key;}
      if(this.aperture){
        const {lens,pixel}=this.output.uniforms,buffer=this.composer.readBuffer;
        pixel.value.set(1/buffer.width,1/buffer.height);
        lens.value.set(this.camera.near,this.camera.far,focus,focus>0?this.aperture*buffer.height/844:0);
      }
      this.composer.render(dt);
    }else this.drawScene();
    renderer.info.autoReset=autoReset;
  }
}
