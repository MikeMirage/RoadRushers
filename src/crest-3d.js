// One WebGL context for all visible badges. The same artwork is the non-WebGL fallback.
import * as T from 'three';

const vertexShader=`
varying vec3 pos,n;
void main(){
 pos=position;
 n=normalMatrix*normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader=`
varying vec3 pos,n;
uniform sampler2D enamel;
uniform float sweep;
uniform float edge;
void main(){
 vec3 N=normalize(n);
 vec4 paint=texture2D(enamel,pos.xy*.5+.5);
 if(edge<.5 && paint.a<.35) discard;
 float f=pos.y+.28*pos.x+.45*N.x+.8*N.y;
 float spec=pow(max(0.,dot(N,normalize(vec3(-.32,.48,.87)))),12.);
 vec3 metal=mix(vec3(.055,.08,.15),vec3(.44,.54,.71),pow(.5+.5*cos(9.*f),4.));
 vec3 color=edge>.5?metal:paint.rgb*(.91+.09*N.z)+spec*.075;
 float d=pos.x-.44*pos.y-sweep;
 float slash=exp(-d*d*500.)+.24*exp(-d*d*38.);
 color+=vec3(.84,.93,1.)*slash*(edge>.5?.86:.44);
 gl_FragColor=vec4(color,1.);
}`;

// Trace opaque texels in winding order. Use the outer loop for the metal
// sidewall, with a full resolution enamel face and a narrow rolled lip.
function stamp(image){
  const canvas=document.createElement('canvas'),size=160;
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(image,0,0,size,size);
  const pixels=ctx.getImageData(0,0,size,size).data;
  const solid=(x,y)=>x>=0&&y>=0&&x<size&&y<size&&pixels[(x+y*size)*4+3]>120;
  const edges=new Map(),stride=size+1;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    if(!solid(x,y))continue;
    const a=x+y*stride,b=a+1,c=b+stride,d=a+stride;
    if(!solid(x,y-1))edges.set(a,b);
    if(!solid(x+1,y))edges.set(b,c);
    if(!solid(x,y+1))edges.set(c,d);
    if(!solid(x-1,y))edges.set(d,a);
  }
  let outline=[];
  while(edges.size){
    const first=edges.keys().next().value,loop=[];
    let p=first;
    while(edges.has(p)){
      loop.push(new T.Vector2((p%stride)*2/size-1,1-Math.floor(p/stride)*2/size));
      const next=edges.get(p);edges.delete(p);p=next;
    }
    if(loop.length>outline.length)outline=loop;
  }
  if(outline.length<8)throw Error('Empty crest');
  const points=[];
  for(let j=0;j<outline.length;j+=3){
    const center=outline[j].clone().multiplyScalar(2);
    center.add(outline[(j+1)%outline.length]).add(outline[(j+outline.length-1)%outline.length]);
    points.push(center.multiplyScalar(.25));
  }
  return new T.ExtrudeGeometry(new T.Shape(points),{
    depth:.105,bevelEnabled:true,bevelSize:.006,bevelThickness:.009,bevelSegments:2
  }).translate(0,0,-.055);
}

const camera=new T.OrthographicCamera(-1.06,1.06,1.06,-1.06,.1,10);
camera.position.z=4;
let renderer,failed=false,materials;
const uniforms={sweep:{value:-2},enamel:{value:null}};
function init(){
  if(renderer)return;
  renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setSize(320,320,false);
  materials=[0,1].map(edge=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{...uniforms,edge:{value:edge}}}));
}
const active=new Set(),motion=matchMedia('(prefers-reduced-motion: reduce)');
let timer,frame;
function paint(){
  timer=null;
  if(document.hidden||failed)return;
  const now=performance.now(),still=motion.matches||document.body.dataset.clubMotion==='off';
  let wait=Infinity;
  for(const el of active){
    if(!el.isConnected||!el.model)continue;
    const phase=(now-el.start)%6600,playing=!still&&phase<2100;
    if(!still)wait=Math.min(wait,playing?42:6600-phase);
    if(!playing&&el.resting)continue;
    el.resting=!playing;
    const t=playing?phase/2100:1;
    el.model.rotation.y=-.075+.39*Math.sin(t*2*Math.PI)*Math.sin(t*Math.PI);
    el.model.rotation.x=-.055+.08*Math.sin(t*Math.PI);
    uniforms.sweep.value=playing?(phase-1030)/252:3;
    uniforms.enamel.value=el.texture;
    renderer.render(el.model,camera);
    el.ctx.clearRect(0,0,320,320);el.ctx.drawImage(renderer.domElement,0,0,el.ctx.canvas.width,el.ctx.canvas.height);
    el.classList.add('polished');
  }
  if(Number.isFinite(wait))timer=setTimeout(paint,wait);
}
function refresh(){
  clearTimeout(timer);cancelAnimationFrame(frame);
  frame=requestAnimationFrame(paint);
}
const observer=new IntersectionObserver(entries=>{
  for(const {target:el,isIntersecting} of entries){
    if(!isIntersecting||!el.isConnected){active.delete(el);continue;}
    el.start=performance.now();el.resting=false;active.add(el);
    el.prepare();
  }
  refresh();
});
class RacingCrest extends HTMLElement{
  connectedCallback(){
    const {design,kind}=this.dataset;
    const image=this.art=new Image();
    image.alt='';
    image.onload=()=>{
      if(this.art!==image||!this.isConnected)return;
      this.classList.add('enamelled');this.prepare();
    };
    image.src=(import.meta.env?.BASE_URL??'/')+'assets/prl/crests/'+kind+'-'+design+'.webp';
    this.append(image);observer.observe(this);
  }
  prepare(){
    if(failed||this.model||!active.has(this)||!this.art?.naturalWidth)return;
    try{init();}catch{failed=true;return;}
    try{
      this.model=new T.Mesh(stamp(this.art),materials);
      this.texture=new T.Texture(this.art);this.texture.needsUpdate=true;
      const canvas=document.createElement('canvas');canvas.width=canvas.height= Math.max(96,Math.min(320,Math.round(this.clientWidth*devicePixelRatio*1.12)));
      this.ctx=canvas.getContext('2d');this.ctx.imageSmoothingQuality='high';this.append(canvas);this.start=performance.now();refresh();
    }catch{this.model?.geometry.dispose();this.model=null;}
  }
  disconnectedCallback(){
    observer.unobserve(this);active.delete(this);
    this.model?.geometry.dispose();this.model=null;
    this.texture?.dispose();this.ctx?.canvas.remove();this.art?.remove();this.art=null;
    this.classList.remove('polished','enamelled');
    if(!active.size)clearTimeout(timer);
  }
}
if(!customElements.get('prl-crest'))customElements.define('prl-crest',RacingCrest);
motion.addEventListener('change',refresh);
document.addEventListener('visibilitychange',refresh);
