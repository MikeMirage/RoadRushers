import * as T from 'three';
import {SYMBOLS,normalizeTeam,teamBands} from './team-liveries.js';

// All artwork is drawn in design units. The resolution is chosen by the consumer.
const outlines={
  Escudo:'M50 0L97 12 95 60 83 78 50 100 17 78 5 60 3 12Z',
  Bandera:'M0 12L31 4 69 12 100 4 100 87 67 96 31 88 0 97Z',
  Emblema:'M50 0L95 23 95 76 50 100 5 76 5 23Z',
  Redondo:'M50 0A50 50 0 1 0 50 100A50 50 0 1 0 50 0Z',
  Placa:'M20 0H80Q100 0 100 20V80Q100 100 80 100H20Q0 100 0 80V20Q0 0 20 0Z'
};
export function paintTeam(ctx,config,x,y,size,cloth=false){
  const team=normalizeTeam(config);
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size/100,size/100);
  const mask=new Path2D(outlines[team.shape]);
  if(!cloth)ctx.clip(mask);
  const radius=cloth?65:50;
  const gradient=ctx.createLinearGradient(50-radius,50-radius,50+radius,50+radius);
  for(const [stop,color] of teamBands(team,cloth))gradient.addColorStop(stop/100,color);
  ctx.fillStyle=gradient;
  ctx.fillRect(-30,0,160,100);
  const gloss=ctx.createLinearGradient(50,0,50,100);
  gloss.addColorStop(0,'#ffffff30');gloss.addColorStop(.48,'#ffffff00');gloss.addColorStop(1,'#00000070');
  ctx.fillStyle=gloss;ctx.fillRect(-30,0,160,100);
  if(cloth){
    // Continue both diagonal bands to the selvage, keeping the centre mark in proportion.
    ctx.fillStyle='#ffffff18';
    for(let col=0;col<20;col++)for(let row=0;row<13;row++){
      if((col+row)%2===0 && (col<5||col>=15))ctx.fillRect(col*8-30,row*8,8,8);
    }
    ctx.strokeStyle='#ffffff66';ctx.lineWidth=.3;ctx.setLineDash([.9,.6]);ctx.strokeRect(-28,2,156,96);
  }else{
    ctx.strokeStyle='#ffffff99';ctx.lineWidth=1.7;ctx.stroke(mask);
  }
  const mark=cloth?62:58;
  ctx.translate((100-mark)/2,(100-mark)/2);ctx.scale(mark/32,mark/32);
  ctx.fillStyle='#fff';ctx.shadowColor='#000a';ctx.shadowBlur=size*.055;ctx.shadowOffsetY=size*.025;
  if(team.letter){
    ctx.font='italic 800 33px "Barlow Condensed", sans-serif';
    ctx.textAlign='center';ctx.fillText(team.letter,16,27);
  }else ctx.fill(new Path2D(SYMBOLS.find(s=>s.name===team.symbol).path),'evenodd');
  ctx.restore();
}

export function flagArt(team,width=2048){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=Math.round(width*.625);
  const ctx=canvas.getContext('2d');
  paintTeam(ctx,team,(canvas.width-canvas.height)/2,0,canvas.height,true);
  return canvas;
}

function flag(team,country){
  // Upload a complete 4:3 texture on every mount, including a change of country.
  const surface=document.createElement('canvas');
  surface.width=1024;surface.height=768;
  const ctx=surface.getContext('2d');
  if(country)ctx.drawImage(country,0,0,1024,768);
  else ctx.drawImage(flagArt(team,1280),106,0,1068,800,0,0,1024,768);
  const map=new T.CanvasTexture(surface);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const cloth=new T.PlaneGeometry(2.8,2.1,64,36);
  const mesh=new T.Mesh(cloth,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.78}));
  const p=cloth.attributes.position,uv=cloth.attributes.uv;
  return {mesh,map,update(t){
    const phase=t*3.8;
    for(let i=0;i<p.count;i++){
      const u=uv.getX(i),v=uv.getY(i),wave=8.6*u-phase-.9*v;
      const lift=Math.sin(4*u-phase*.64+v)*u;
      p.setXYZ(i,2.8*(u-.5)-u*.055*Math.cos(wave),
        2.1*(v-.5)+.108*lift-.085*u+.03*u*Math.sin(wave*2.1),
        (.04+.96*u)*(.25*Math.sin(wave)+.055*Math.sin(2*wave-1.5*v)+.038*Math.cos(13*v+wave)));
    }
    p.needsUpdate=true;cloth.computeVertexNormals();
    mesh.rotation.set(.04,-.27+.085*Math.sin(t*1.5),.078);
  }};
}

// Turn the approved metal texture into a relief. The alpha mask clips the edge.
// The displaced front and solid bevels give real foreshortening on rotation.
function medal(art){
  const map=new T.Texture(art);map.needsUpdate=true;
  const group=new T.Group();
  const shape=new T.Shape();
  for(let i=0;i<6;i++){
    const a=Math.PI/3*i;
    const x=.78*Math.sin(a),y=.89*Math.cos(a);
    if(!i)shape.moveTo(x,y);else shape.lineTo(x,y);
  }
  shape.closePath();
  const backing=new T.ExtrudeGeometry(shape,{depth:.11,bevelSize:.024,bevelThickness:.026,bevelSegments:4});
  backing.translate(0,0,-.156);
  group.add(new T.Mesh(backing,new T.MeshStandardMaterial({color:0x8998ad,metalness:.48,roughness:.25})));
  const face=new T.PlaneGeometry(2,2,180,180);
  const samples=document.createElement('canvas');samples.width=samples.height=181;
  const ctx=samples.getContext('2d');ctx.drawImage(art,0,0,181,181);
  const pixels=ctx.getImageData(0,0,181,181).data;
  const p=face.attributes.position;
  for(let i=0;i<p.count;i++){
    const j=i*4;
    const l=(pixels[j]*.24+pixels[j+1]*.63+pixels[j+2]*.13)/255;
    p.setZ(i,.012+.036*l+.015*(1-p.getX(i)**2-p.getY(i)**2));
  }
  face.computeVertexNormals();
  const sweep={value:0};
  const enamel=new T.ShaderMaterial({
    uniforms:{paint:{value:map},sweep},
    vertexShader:`varying vec2 v; varying vec3 n;
    void main(){v=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v; varying vec3 n; uniform sampler2D paint; uniform float sweep;
    void main(){
      vec4 tex=texture2D(paint,v); if(tex.a<.42)discard;
      vec3 N=normalize(n);
      float distanceFromLight=v.x-.34*v.y-sweep;
      float glint=exp(-distanceFromLight*distanceFromLight*420.);
      float reflection=pow(max(0.,dot(N,normalize(vec3(-.4,.36,.84)))),16.);
      vec3 color=tex.rgb*(.93+.1*N.z)+vec3(.68,.86,1.)*(.14*reflection+glint*(.14+.36*tex.g));
      gl_FragColor=vec4(color,1.);
    }`
  });
  group.add(new T.Mesh(face,enamel));
  return {mesh:group,map,update(t){
    const reveal=Math.max(0,1-t/1.05)**3;
    group.rotation.set(.065+.07*Math.sin(t*2),-.93*reveal+.245*Math.sin(2.6*t),-.06*reveal);
    group.scale.setScalar(1-.26*reveal);
    sweep.value=((t+.18)%3.6)*1.6-1.2;
  }};
}

export function renderShowcase(host,art,team,reduced,country){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  const scene=new T.Scene();
  const item=art?medal(art):flag(team,country);
  const aspect=art?1:4/3;
  const camera=new T.PerspectiveCamera(32,aspect,.1,12);
  camera.position.z=art?3.84:4.64;
  const key=new T.DirectionalLight(0xfff7f4,2.35);key.position.set(-3,4,3);
  const rim=new T.DirectionalLight(0x80caff,2.15);rim.position.set(4,1,-2);
  scene.add(item.mesh,key,rim,new T.HemisphereLight(0xf5f9ff,0x97a6df,1.32));
  const size=Math.min(1024,Math.max(320,Math.round(host.clientWidth*2)));
  renderer.setSize(size,Math.round(size/aspect),false);
  host.append(renderer.domElement);
  const start=performance.now();
  let frame,last=-Infinity;
  function draw(now){
    const still=host.hasAttribute('data-still')||reduced.matches;
    if(!still)frame=requestAnimationFrame(draw);
    if(!host.getClientRects().length)return;
    if(document.hidden||(!still&&now-last<31))return;
    last=now;
    item.update(still?2.15:(now-start)/1000);
    if(host.hasAttribute('data-opponent'))item.mesh.rotation.z*=-1;
    renderer.render(scene,camera);host.classList.add('live');
  }
  const refresh=()=>{cancelAnimationFrame(frame);draw(performance.now());};
  reduced.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
  refresh();
  return ()=>{
    cancelAnimationFrame(frame);
    reduced.removeEventListener('change',refresh);
    document.removeEventListener('visibilitychange',refresh);
    item.mesh.traverse(node=>{node.geometry?.dispose();node.material?.dispose();});
    item.map.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
    host.classList.remove('live');
  };
}
