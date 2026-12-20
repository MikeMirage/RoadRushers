import * as T from 'three';
import {packetModel} from './pack-model.js';
import print from './foil-print.webp';
import normals from './foil-normal.webp';

// The detail view owns the live WebGL canvas. Grid cards share that context;
// in the grid the moving glint visits one packet at a time.
const visible=new Set();
const motion=matchMedia('(prefers-reduced-motion: reduce)');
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
  if(!visible.size||failed||document.hidden)return;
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
  if(!visible.size)release=setTimeout(dispose,1200);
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
