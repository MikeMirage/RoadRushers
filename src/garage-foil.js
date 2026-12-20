import * as T from 'three';

// One small render surface for the shelf. A card keeps its last frame while
// the moving reflection visits the next one. No 3D scenes per thumbnail.
const visible=new Set();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const uniforms={paint:{value:new T.Vector3()},sweep:{value:-1}};
const material=new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
    varying vec2 st;
    uniform vec3 paint;
    uniform float sweep;
    float beam(float x,float width){return exp(-x*x/(width*width));}
    void main(){
      vec2 p=st;
      float axis=p.x-.48*p.y;
      float arc=axis+.10*p.y*p.y;
      float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.54);
      // Coloured lacquer under a raking light and a dark reflective floor.
      float light=1.-smoothstep(.08,.84,length((p-vec2(.49,.46))*vec2(.97,1.18)));
      vec3 ink=mix(vec3(.023,.036,.11),paint,.23+.79*light);
      ink+=vec3(.21,.23,.24)*beam(p.y-.41-.19*p.x,.19);
      ink*=.68+.32*smoothstep(.0,.37,p.y);
      // A stamped chequer pattern dissolves into the paint on the left.
      vec2 tile=floor(vec2(axis*12.,p.y*10.));
      float checks=mod(tile.x+tile.y,2.);
      ink+=paint*(checks-.46)*.26*(1.-smoothstep(.04,.52,p.x));
      ink+=vec3(.14,.15,.16)*beam(arc+.11,.12);
      ink+=paint*.38*beam(arc-.70,.05);
      float x=arc-sweep;
      float glint=.34*beam(x,.082)+.36*beam(x+.07,.008)+.12*beam(x-.13,.02);
      vec3 iridescence=.75+.25*cos(vec3(1.,3.,5.)+x*23.+p.y*4.);
      ink+=iridescence*glint*(.44+.56*p.y);
      ink+=.026*(grain-.5);
      gl_FragColor=vec4(ink,1.);
    }`
});
const plane=new T.Mesh(new T.PlaneGeometry(2,2),material);
const camera=new T.Camera();
let gpu,frame,timer,release,failed=false;
function stop(){
  cancelAnimationFrame(frame);clearTimeout(timer);
}
function dispose(){
  if(!gpu)return;
  const old=gpu;gpu=null;
  material.dispose();plane.geometry.dispose();
  old.dispose();old.forceContextLoss();
}
function fallback(){
  failed=true;stop();dispose();
  for(const card of visible)card.clear();
  visible.clear();observer.disconnect();
}
function wake(){
  stop();clearTimeout(release);
  if(failed)return;
  if(!visible.size||document.hidden){release=setTimeout(dispose,900);return;}
  frame=requestAnimationFrame(paint);
}
function paint(now){
  const still=reduced.matches||document.body.dataset.clubMotion==='off';
  let delay=Infinity;
  try{
    for(const card of visible){
      const phase=(now+card.offset)%11200;
      const active=!still&&phase<1900;
      if(!still)delay=Math.min(delay,active?42:11200-phase);
      if(!active&&card.resting)continue;
      if(!gpu){
        gpu=new T.WebGLRenderer({powerPreference:'low-power',alpha:false,antialias:false});
        gpu.setSize(384,314,false);
        gpu.domElement.addEventListener('webglcontextlost',e=>{
          if(e.target===gpu?.domElement)fallback();
        });
      }
      const hex=card.dataset.tone;
      uniforms.paint.value.set(...[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255));
      uniforms.sweep.value=active?phase/1900*2.2-.84:-1;
      gpu.render(plane,camera);
      if(!card.ctx){
        const canvas=document.createElement('canvas');
        canvas.width=384;canvas.height=314;
        card.ctx=canvas.getContext('2d');
        card.append(canvas);
      }
      card.ctx.drawImage(gpu.domElement,0,0);
      card.resting=!active;
    }
  }catch{fallback();return;}
  if(Number.isFinite(delay))timer=setTimeout(wake,Math.max(0,delay-(performance.now()-now)-8));
}
const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(isIntersecting&&target.isConnected)visible.add(target);
    else{visible.delete(target);target.clear();}
  }
  wake();
});
customElements.define('prl-car-foil',class extends HTMLElement{
  connectedCallback(){
    if(failed)return;
    this.offset=(8-Number(this.dataset.order)%8)*1400;
    observer.observe(this);
  }
  clear(){this.ctx?.canvas.remove();this.ctx=null;this.resting=false;}
  disconnectedCallback(){observer.unobserve(this);visible.delete(this);this.clear();wake();}
});
reduced.addEventListener('change',wake);
document.addEventListener('visibilitychange',wake);
