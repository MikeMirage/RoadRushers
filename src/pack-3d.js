import * as T from 'three';
import {packetModel} from './pack-model.js';
import print from './foil-print.webp';
import normals from './foil-normal.webp';

// The detail view owns the live WebGL canvas. Grid cards share that context;
// in the grid the moving glint visits one packet at a time.
const visible=new Set();
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let leased=false;
let gpu,model,loading,frame,timer,release,failed=false;
function dispose(){
  clearTimeout(release);clearTimeout(timer);cancelAnimationFrame(frame);
  model?.dispose();
  gpu?.dispose();
  gpu?.forceContextLoss();
  gpu=model=null;
}
function fallback(){
  failed=true;
  for(const el of visible)el.reset();
  dispose();
}
async function start(){
  const loader=new T.TextureLoader();
  const [art,relief]=await Promise.all([loader.loadAsync(print),loader.loadAsync(normals)]);
  if(!visible.size){art.dispose();relief.dispose();return;}
  gpu=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  gpu.domElement.addEventListener('webglcontextlost',event=>{
    if(event.target===gpu?.domElement)fallback();
  });
  model=packetModel(art,relief);
  wake();
}
function wake(){
  clearTimeout(timer);cancelAnimationFrame(frame);
  if(leased||!visible.size||failed||document.hidden)return;
  if(model)frame=requestAnimationFrame(paint);
  else if(!loading)loading=start().catch(fallback).finally(()=>{loading=null;});
}
function paint(now){
  if(document.hidden||!model||!visible.size)return;
  const still=motion.matches||document.body.dataset.clubMotion==='off';
  let wait=Infinity;
  try{
    const opening=[...visible].some(el=>el.detail);
    for(const el of visible){
      if(opening&&!el.detail)continue;
      const detail=el.detail;
      const elapsed=Math.max(0,now-el.start);
      const phase=detail?elapsed%4400:(now+el.index*950)%9500;
      const moving=!still&&(detail||phase<920);
      if(!still)wait=Math.min(wait,moving?33:9500-phase);
      if(!moving&&el.resting)continue;
      const t=detail?(phase-100)/1100:phase/920;
      const streak=moving&&t>0&&t<1?-0.45+2.25*t:-1;
      el.yaw+=(el.turn-el.yaw)*.28;
      el.pitch+=(el.tilt-el.pitch)*.28;
      const turn=detail?Math.sin(elapsed*.0015)*.24+el.yaw:Math.sin(t*Math.PI)*.09;
      const tilt=detail?Math.sin(elapsed*.002)*.045+el.pitch:0;
      const size=detail?Math.min(300,Math.ceil(el.clientHeight*devicePixelRatio/4)):120;
      if(gpu.domElement.height!==size*4)gpu.setSize(size*3,size*4,false);
      const tear=moving&&el.tearAt?Math.min(1,Math.max(0,(now-el.tearAt)/360)):0;
      model.draw(gpu,el.index,streak,moving?turn:0,moving?tilt:0,tear);
      if(detail){
        if(gpu.domElement.parentNode!==el)el.append(gpu.domElement);
      }else{
        el.ctx.clearRect(0,0,size*3,size*4);
        el.ctx.drawImage(gpu.domElement,0,0);
        if(!el.ctx.canvas.parentNode)el.append(el.ctx.canvas);
      }
      el.resting=!moving;
    }
  }catch{fallback();return;}
  if(Number.isFinite(wait))timer=setTimeout(wake,Math.max(0,wait-(performance.now()-now)-6));
}
const observer=new IntersectionObserver(entries=>{
  for(const {target:el,isIntersecting} of entries){
    if(!el.isConnected||!isIntersecting||failed){
      visible.delete(el);el.reset();continue;
    }
    el.start=performance.now();
    if(!el.detail&&!el.ctx){
      const canvas=document.createElement('canvas');
      const size=120;
      canvas.width=size*3;canvas.height=size*4;
      el.ctx=canvas.getContext('2d',{alpha:true});
      if(!el.ctx)continue;
    }
    visible.add(el);
  }
  schedule();
});
function schedule(){
  clearTimeout(release);
  if(!leased&&!visible.size)release=setTimeout(dispose,1200);
  wake();
}
class FoilPack extends HTMLElement {
  connectedCallback(){
    if(failed)return;
    this.index=Number(this.dataset.tile);
    this.detail=!!this.closest('.pack-cinema');
    this.pitch=this.yaw=this.turn=this.tilt=0;
    if(this.detail){
      this.onpointermove=e=>{
        const bounds=this.getBoundingClientRect();
        this.turn=((e.clientX-bounds.left)/bounds.width-.5)*.9;
        this.tilt=((e.clientY-bounds.top)/bounds.height-.5)*.55;
      };
      this.onpointerleave=this.onpointercancel=this.onpointerup=()=>{this.turn=this.tilt=0;};
    }
    observer.observe(this);
  }
  reset(){
    this.replaceChildren();this.ctx=null;this.resting=false;
  }
  disconnectedCallback(){
    observer.unobserve(this);visible.delete(this);this.reset();schedule();
  }
}
if(!customElements.get('prl-foil'))customElements.define('prl-foil',FoilPack);
motion.addEventListener('change',wake);
document.addEventListener('visibilitychange',wake);
new MutationObserver(wake).observe(document.body,{attributes:true,attributeFilter:['data-club-motion']});

// Hold the foil context through the handoff. One full-screen triangle pair
// sized to the struck card, never a renderer per reward.
export function holdFoilRenderer(){
  if(!gpu||failed)return null;
  leased=true;
  clearTimeout(release);
  cancelAnimationFrame(frame);
  clearTimeout(timer);
  const renderer=gpu;
  const plane=new T.PlaneGeometry(2,2);
  const uniforms={
    clock:{value:0},aspect:{value:1},tint:{value:new T.Color()},
    art:{value:null},bounds:{value:new T.Vector4()},hasArt:{value:false}
  };
  const material=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,transparent:true,
    vertexShader:`varying vec2 vUv;
      void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader:`varying vec2 vUv;
      uniform float clock,aspect;
      uniform vec3 tint;
      uniform sampler2D art;
      uniform vec4 bounds;
      uniform bool hasArt;
      vec4 sampleCar(vec2 uv){
        vec2 p=(uv-bounds.xy)/bounds.zw;
        if(any(lessThan(p,vec2(0.)))||any(greaterThan(p,vec2(1.))))return vec4(0.);
        return texture2D(art,p);
      }
      void main(){
        vec2 metric=vec2(aspect,1.);
        vec2 p=(vUv-.5)*metric;
        float r=length(p),limit=length(.5*metric);
        float d=r-limit*(1.-pow(1.-clock,2.))*1.35;
        float envelope=1.-smoothstep(.39,1.,clock);
        float ring=exp(-abs(d)*38.);
        float pulse=exp(-abs(d)*10.);
        float wash=(1.-smoothstep(-.01,.08,d))*envelope;
        float border=1.-smoothstep(.0,.045,min(.5-abs(vUv.x-.5),.5-abs(vUv.y-.5)));
        float energy=wash*(.26+.47*border)+pulse*.38;
        vec3 light=mix(tint,vec3(1.),ring);
        vec4 base=vec4(0.);
        if(hasArt){
          vec2 normal=p/(r+.001)/metric;
          vec2 warp=normal*pulse*.041*envelope;
          vec4 red=sampleCar(vUv-warp*1.65),green=sampleCar(vUv-warp*.45),blue=sampleCar(vUv+warp*.65);
          base=vec4(red.r,green.g,blue.b,max(max(red.a,green.a),blue.a));
          base.a*=envelope;
        }
        float alpha=clamp(energy+ring*.66,0.,1.);
        vec3 rgb=mix(base.rgb,light,alpha)+ring*.34;
        gl_FragColor=vec4(rgb,max(alpha,base.a));
        #include <premultiplied_alpha_fragment>
      }`
  });
  const quad=new T.Mesh(plane,material),camera=new T.Camera();
  quad.frustumCulled=false;
  const canvas=renderer.domElement;
  let raf=0,texture;
  function clear(){
    cancelAnimationFrame(raf);
    canvas.remove();
    texture?.dispose();
    texture=uniforms.art.value=null;
  }
  function impact(el,color){
    clear();
    if(renderer!==gpu||failed)return;
    const box=el.getBoundingClientRect();
    const photo=el.querySelector('[data-league-thumbnail]');
    uniforms.hasArt.value=!!photo?.naturalWidth;
    if(uniforms.hasArt.value){
      const b=photo.getBoundingClientRect();
      const fit=Math.min(b.width/photo.naturalWidth,b.height/photo.naturalHeight);
      const w=photo.naturalWidth*fit,h=photo.naturalHeight*fit;
      uniforms.bounds.value.set((b.left-box.left+(b.width-w)/2)/box.width,
        (box.bottom-b.bottom+(b.height-h)/2)/box.height,w/box.width,h/box.height);
      texture=new T.Texture(photo);
      texture.needsUpdate=true;
      uniforms.art.value=texture;
    }
    uniforms.aspect.value=box.width/box.height;
    uniforms.tint.value.set(color).convertLinearToSRGB();
    const d=Math.min(devicePixelRatio,2);
    renderer.setSize(Math.ceil(box.width*d),Math.ceil(box.height*d),false);
    canvas.className='pack-wave';
    el.append(canvas);
    const start=performance.now();
    function tick(now){
      const t=Math.max(0,(now-start)/590);
      if(t>=1||!el.isConnected||renderer!==gpu){clear();return;}
      uniforms.clock.value=t;
      renderer.render(quad,camera);
      raf=requestAnimationFrame(tick);
    }
    tick(start);
  }
  return {impact,release(){
    clear();
    canvas.className='';
    material.dispose();plane.dispose();
    leased=false;
    schedule();
  }};
}
