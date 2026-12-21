import * as T from 'three';

// One small render surface for the shelf. A card keeps its last frame while
// the moving reflection visits the next one. No 3D scenes per thumbnail.
const visible=new Set();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const uniforms={paint:{value:new T.Vector3()},sweep:{value:-1},tilt:{value:new T.Vector2()}};
const material=new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
    varying vec2 st;
    uniform vec3 paint;
    uniform float sweep;
    uniform vec2 tilt;
    // Pearl gradient map: indigo shadows, cyan mids, lilac and warm highlights.
    vec3 pearl(float t){
      vec3 c=mix(vec3(.24,.26,.61),vec3(.39,.92,.99),smoothstep(.0,.37,t));
      c=mix(c,vec3(.95,.62,.97),smoothstep(.37,.68,t));
      return mix(c,vec3(1.,.96,.79),smoothstep(.68,1.,t));
    }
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
      float luma=dot(ink,vec3(.2126,.7152,.0722));
      vec2 view=vec2(tilt.x,-tilt.y);
      float band=arc-.31-.55*view.x+.32*view.y;
      float sheen=beam(band,.22)+.42*beam(band+.19,.035);
      float phase=dot(view,vec2(.26,.31))+.14*cos(8.*arc+view.y*3.);
      vec3 foil=pearl(clamp(luma+phase+.14,0.,1.));
      float weight=smoothstep(.04,.62,luma);
      ink=mix(ink,foil*luma,(.12+.37*sheen)*weight);
      ink+=foil*(glint+.25*sheen*weight);
      ink+=.026*(grain-.5);
      gl_FragColor=vec4(ink,1.);
    }`
});
const plane=new T.Mesh(new T.PlaneGeometry(2,2),material);
const camera=new T.Camera();
let gpu,frame,timer,release,failed=false;
function stop(){
  cancelAnimationFrame(frame);frame=undefined;clearTimeout(timer);
}
function dispose(){
  if(!gpu)return;
  const old=gpu;gpu=null;
  material.dispose();plane.geometry.dispose();
  old.dispose();old.forceContextLoss();
}
// More travel near neutral without reaching the stops before +/-7.5 degrees.
const depth=v=>v*(1.4-.4*v*v);
// Move only the visible layers. Keep the hit targets and meter track fixed.
function project(card){
  const style=card.closest('[data-foil]')?.style;
  if(!style)return;
  const {x,y}=uniforms.tilt.value;
  style.setProperty('--tilt-x',depth(x).toFixed(3));
  style.setProperty('--tilt-y',depth(y).toFixed(3));
}
function fallback(){
  failed=true;stop();dispose();
  for(const card of visible)card.clear();
}
function wake(){
  clearTimeout(timer);clearTimeout(release);
  if(failed)return;
  if(!visible.size||document.hidden){stop();release=setTimeout(dispose,900);return;}
  if(frame===undefined)frame=requestAnimationFrame(paint);
}
function paint(now){
  frame=undefined;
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
    if(isIntersecting&&target.isConnected){visible.add(target);project(target);}
    else{visible.delete(target);target.clear();}
  }
  wake();
});
customElements.define('prl-car-foil',class extends HTMLElement{
  connectedCallback(){
    this.offset=(8-Number(this.dataset.order)%8)*1400;
    observer.observe(this);
  }
  clear(){this.ctx?.canvas.remove();this.ctx=null;this.resting=false;}
  disconnectedCallback(){observer.unobserve(this);visible.delete(this);this.clear();wake();}
});
reduced.addEventListener('change',wake);
document.addEventListener('visibilitychange',wake);

// One shared light for all class and score fills, including locked cars.
// Only sensor and pointer changes invalidate the cached backgrounds between automatic sweeps.
let permission;
customElements.define('prl-foil-light',class extends HTMLElement{
  connectedCallback(){
    const inks=this.querySelectorAll('linearGradient');
    const sensor=window.DeviceOrientationEvent;
    const target=new T.Vector2(),current=uniforms.tilt.value;
    let button,interval,baseline,hover;
    const clamp=v=>T.MathUtils.clamp(v,-1,1);
    const tilt=e=>{
      if(!Number.isFinite(e.gamma)||!Number.isFinite(e.beta))return;
      const angle=screen.orientation?.angle??window.orientation??0;
      if(baseline?.angle!==angle)baseline={angle,beta:e.beta,gamma:e.gamma};
      const a=angle*Math.PI/180;
      // DeviceOrientation folds gamma back at +/-90 and flips beta by 180.
      let roll=e.gamma-baseline.gamma,pitch=e.beta-baseline.beta;
      if(Math.abs(roll)>90){
        roll-=180*Math.sign(roll);
        pitch=180-e.beta-baseline.beta;
      }
      pitch=((pitch+900)%360)-180;
      // 15 degrees end to end on each screen axis, independent of screen rotation.
      target.set(clamp((roll*Math.cos(a)+pitch*Math.sin(a))/7.5),
        clamp((pitch*Math.cos(a)-roll*Math.sin(a))/7.5));
    };
    const reset=()=>{baseline=undefined;hover=null;target.set(0,0);};
    const pointer=e=>{
      if(e.pointerType!=='mouse'||baseline)return;
      const card=e.target.closest?.('[data-foil]');
      if(!card){if(hover)reset();return;}
      hover=card;
      const r=card.getBoundingClientRect();
      target.set(clamp(2*(e.clientX-r.left)/r.width-1),clamp(2*(e.clientY-r.top)/r.height-1));
    };
    const leave=()=>{if(hover)reset();};
    const update=()=>{
      for(const card of visible){project(card);card.resting=false;}
      if(visible.size)wake();
    };
    const tick=()=>{
      if(!visible.size)return;
      const delta=current.distanceToSquared(target);
      if(delta>.000025){
        if(delta<.0004)current.copy(target);
        else current.lerp(target,.36);
        update();
      }
      const shift=.22*Math.sin(performance.now()*.00085)+.56*current.x;
      for(const ink of inks)ink.setAttribute('gradientTransform',`translate(${shift.toFixed(3)} ${(.44*current.y).toFixed(3)})`);
    };
    const pause=()=>{
      clearInterval(interval);
      window.removeEventListener('deviceorientation',tilt);
      window.removeEventListener('pointermove',pointer);
      document.removeEventListener('pointerleave',leave);
      window.removeEventListener('orientationchange',reset);
      reset();current.set(0,0);update();
      for(const ink of inks)ink.removeAttribute('gradientTransform');
      button?.remove();
    };
    const sync=()=>{
      pause();
      if(document.hidden||reduced.matches||document.body.dataset.clubMotion==='off')return;
      interval=setInterval(tick,1000/30);
      window.addEventListener('pointermove',pointer,{passive:true});
      document.addEventListener('pointerleave',leave);
      window.addEventListener('orientationchange',reset);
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
