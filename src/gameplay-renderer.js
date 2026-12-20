import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GameplayMotion,motionUniforms,motionResolve } from './gameplay-motion.js';

class GameplayScenePass extends RenderPass {
  constructor(scene,camera,draw){super(scene,camera);this.draw=draw;}
  render(renderer,writeBuffer,readBuffer){
    const autoClear=renderer.autoClear;
    renderer.setRenderTarget(this.renderToScreen?null:readBuffer);renderer.autoClear=this.clear;
    try{this.draw();}finally{renderer.autoClear=autoClear;}
  }
}

// The scene's existing output pass resolves both lens effects before tone
// mapping. The HUD lives outside the image being processed.
function lensOutput(target){
  const pass=new OutputPass();
  pass.needsSwap=false; // The scene always writes to this one read buffer.
  target.depthTexture=new THREE.DepthTexture(target.width,target.height);
  const lens=new THREE.Vector4(),pixel=new THREE.Vector2();
  Object.assign(pass.uniforms,{sceneDepth:{value:target.depthTexture},lens:{value:lens},pixel:{value:pixel},
    oldClip:{value:new THREE.Matrix4()},shutter:{value:new THREE.Vector2()}});
  pass.material.fragmentShader=pass.material.fragmentShader
    .replace('uniform sampler2D tDiffuse;',`uniform sampler2D tDiffuse;\n${motionUniforms}`)
    .replace('gl_FragColor = texture2D( tDiffuse, vUv );',motionResolve);
  return pass;
}

/** The default path renders straight to the canvas, without offscreen buffers. */
export class GameplayRenderer {
  constructor(renderer,scene,camera){Object.assign(this,{renderer,scene,camera,samples:0,motionStrength:1});this.size=new THREE.Vector2();}
  setOcclusion(occlusion){this.occlusion=occlusion;}
  drawScene(){if(this.occlusion)this.occlusion.render(this.renderer,this.scene,this.camera);else this.renderer.render(this.scene,this.camera);}
  // Route changes are infrequent. Keep the direct low-power path buffer-free.
  setLens(amount){
    this.aperture=amount;
    if(this.composer&&!!this.composer.readBuffer.depthTexture!==!!(amount||this.motion))this.configureOutput();
  }
  configureOutput(){
    const buffer=this.composer.readBuffer;
    if(this.output){this.composer.removePass(this.output);this.output.dispose();}
    const needsDepth=this.aperture||this.motion;
    if(buffer.depthTexture||needsDepth){buffer.dispose();buffer.depthTexture=null;}
    this.output=needsDepth?lensOutput(buffer):new OutputPass();
    this.composer.addPass(this.output);
  }
  setGraphics({samples=0},motion=false){
    const count=Math.min(samples,this.renderer.capabilities.maxSamples);
    const moving=Boolean(count&&motion);
    if(count===this.samples&&moving===!!this.motion)return;
    this.motion=moving?new GameplayMotion():null;
    this.composer?.dispose();this.output?.dispose();this.composer=null;this.output=null;this.samples=count;this.lastSize='';
    if(!count)return;
    const target=new THREE.WebGLRenderTarget(1,1,{samples:count});
    this.composer=new EffectComposer(this.renderer,target);
    this.composer.addPass(new GameplayScenePass(this.scene,this.camera,()=>this.drawScene()));
    this.configureOutput();
  }
  render(dt,focus=0,speed=0,mode){
    const renderer=this.renderer,autoReset=renderer.info.autoReset;
    renderer.info.autoReset=false;renderer.info.reset();
    if(this.composer){
      renderer.getSize(this.size);const ratio=renderer.getPixelRatio(),key=`${this.size.x},${this.size.y},${ratio}`;
      if(key!==this.lastSize){this.composer.setPixelRatio(ratio);this.composer.setSize(this.size.x,this.size.y);this.lastSize=key;}
      if(this.aperture||this.motion){
        const {lens,pixel}=this.output.uniforms,buffer=this.composer.readBuffer;
        pixel.value.set(1/buffer.width,1/buffer.height);
        lens.value.set(this.camera.near,this.camera.far,focus,focus>0&&this.aperture?this.aperture*buffer.height/844:0);
        this.motion?.update(this.camera,dt,speed,mode,buffer.width,buffer.height,this.output.uniforms,this.motionStrength);
      }
      this.composer.render(dt);
    }else this.drawScene();
    renderer.info.autoReset=autoReset;
  }
}
