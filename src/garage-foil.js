import * as T from 'three';

// One small render surface for the shelf. A card keeps its last frame while
// the moving reflection visits the next one. No 3D scenes per thumbnail.
const visible=new Set();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const uniforms={paint:{value:new T.Vector3()},sweep:{value:-1},tilt:{value:0}};
const material=new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
    varying vec2 st;
    uniform vec3 paint;
    uniform float sweep,tilt;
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
      ink+=vec3(.10,.18,.16)*abs(tilt)*beam(arc-.28-.66*tilt,.16);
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

// One shared light for all class and score fills, including locked cars.
// Only physical tilt invalidates the cached backgrounds between automatic sweeps.
let permission;
customElements.define('prl-foil-light',class extends HTMLElement{
  connectedCallback(){
    const inks=this.querySelectorAll('linearGradient');
    const sensor=window.DeviceOrientationEvent;
    let button,interval,baseline,target=0,angle;
    const tilt=e=>{
      if(!Number.isFinite(e.gamma)||!Number.isFinite(e.beta))return;
      const rotation=screen.orientation?.angle??window.orientation??0;
      if(angle!==rotation){angle=rotation;baseline=e;}
      const a=angle*Math.PI/180;
      const roll=e.gamma-baseline.gamma,pitch=e.beta-baseline.beta;
      const x=roll*Math.cos(a)+pitch*Math.sin(a);
      const y=pitch*Math.cos(a)-roll*Math.sin(a);
      target=T.MathUtils.clamp((x+.45*y)/30,-1,1);
    };
    const update=value=>{
      if(value===uniforms.tilt.value)return;
      uniforms.tilt.value=value;
      for(const card of visible)card.resting=false;
      if(visible.size)wake();
    };
    const tick=()=>{
      const prev=uniforms.tilt.value;
      if(Math.abs(target-prev)>.018)update(prev+.28*(target-prev));
      const shift=.36*Math.sin(performance.now()*.00085)+.62*uniforms.tilt.value;
      for(const ink of inks)ink.setAttribute('gradientTransform',`translate(${shift.toFixed(3)} 0)`);
    };
    const pause=()=>{
      clearInterval(interval);
      window.removeEventListener('deviceorientation',tilt);
      angle=undefined;target=0;update(0);
      for(const ink of inks)ink.removeAttribute('gradientTransform');
      button?.remove();
    };
    const sync=()=>{
      pause();
      if(document.hidden||reduced.matches||document.body.dataset.clubMotion==='off')return;
      interval=setInterval(tick,50);
      if(!navigator.maxTouchPoints||!sensor||!window.isSecureContext||permission==='denied')return;
      if(!sensor.requestPermission||permission==='granted'){
        window.addEventListener('deviceorientation',tilt);
        return;
      }
      button=document.createElement('button');
      button.type='button';button.textContent='Inclinar';
      button.setAttribute('aria-label','Activar reflejos al inclinar el móvil');
      button.onclick=async()=>{
        button.disabled=true;
        try{permission=await sensor.requestPermission();}catch{permission='denied';}
        if(this.isConnected)sync();
      };
      this.append(button);
    };
    const settings=new MutationObserver(sync);
    settings.observe(document.body,{attributes:true,attributeFilter:['data-club-motion']});
    document.addEventListener('visibilitychange',sync);
    reduced.addEventListener('change',sync);
    this.cleanup=()=>{
      settings.disconnect();
      document.removeEventListener('visibilitychange',sync);
      reduced.removeEventListener('change',sync);
      pause();
    };
    sync();
  }
  disconnectedCallback(){this.cleanup();}
});
