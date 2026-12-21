/* Geometría y materiales originales para el pase de PRL. Se ejecuta dentro de render.mjs. */
import * as T from 'three';
const tau=Math.PI*2, pi=Math.PI;
function cv(w=512,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
function group(p,x=0,y=0,z=0){const g=new T.Group();if(p)p.add(g);g.position.set(x,y,z);return g}
function mesh(p,geo,m,x=0,y=0,z=0){const v=new T.Mesh(geo,m);v.position.set(x,y,z);p.add(v);return v}
const basic=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
const palettes={
 gold:['48152a','963304','e47400','ffb100','ffdf31','fff382','fffef6'],
 light:['802f0b','f88000','ffa000','ffdc18','ffef7b','fffbc5','ffffff'],
 amber:['33122b','591306','9b3000','d85500','ffa309','ffcc14','ffde52'],
 dark:['010320','05092e','101637','1f3150','5e72a3','bccfff','fafbff'],
 steel:['0d173f','1b356a','4c619b','a4cae9','e7f6ff','f2ffff','ffffff'],
 blue:['07103c','0e2592','0c4eff','00a6ff','36e9ff','a8ffff','faffff'],
 violet:['251059','571195','8129fb','ba49ff','eb82ff','ffbefe','ffffff']
};
function metal(kind){
 const colors=palettes[kind].map(h=>'vec3('+h.match(/../g).map(q=>(parseInt(q,16)/255).toFixed(4)).join(',')+')');
 return new T.ShaderMaterial({vertexShader:`
 varying vec3 n;varying vec3 p;
 void main(){n=normalMatrix*normal;p=(modelViewMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*vec4(p,1.);}`,fragmentShader:`
 varying vec3 n;varying vec3 p;
 void main(){
  vec3 N=normalize(n);
  vec3 R=reflect(vec3(0.,0.,-1.),N);
  float g=N.y*.65-N.x*.49+N.z*.30;
  float band=R.y-R.x*.40+p.y*.28-p.x*.13;
  float side=R.x+.2*R.y+.05*p.x;
  float strip=exp(-pow(abs((side+.74)/.21),3.))+exp(-pow(abs((side-.64)/.12),3.));
  float v=.28+.24*g+.11*R.y+.13*smoothstep(-.02,.035,band)+.15*exp(-abs(band-.28)*4.)+.33*strip;
  v+=.34*exp(-abs(band+.62)*14.)+.25*exp(-abs(band-1.)*16.);
  v+=.18*pow(1.-max(0.,N.z),3.);
  v-=.12*smoothstep(.47,.69,N.y);
  v+=.08*clamp(p.y,-1.1,.9);
  v+=.10*smoothstep(-.3,.15,p.y-p.x*.45);
  v+=.04*cos((R.x+R.y)*8.);
  v+=.13*exp(-abs(p.y-p.x*.54-.12)*18.);
  v-=.09*smoothstep(.81,1.10,v);
  v=clamp(v,0.,1.)*6.;
  vec3 col=${colors[0]};
  ${colors.slice(1).map((c,i)=>'col=mix(col,'+c+',clamp(v-'+i+'.,0.,1.));').join('\n')}
  gl_FragColor=vec4(col,1.);
 }`});
}
const M=Object.fromEntries(Object.keys(palettes).map(k=>[k,metal(k)]));
const navy=basic('#100923'),copper=basic('#9e3d04'),shadow=basic('#491803');
function disc(p,r,d,z,m){return mesh(p,new T.CylinderGeometry(r,r,d,64).rotateX(pi/2),m,0,0,z)}
function rim(p,r,t,z,m){return mesh(p,new T.TorusGeometry(r,t,10,64),m,0,0,z)}
function beveled(p,shape,d,b,z,m){return mesh(p,new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:16}),m,0,0,z)}
function coin(p,x,y,z,size=1,upright=false,twist=0){
 const c=group(p,x,y,z); c.scale.setScalar(size);
 c.rotation.set(upright?-.18:-pi/2,upright?-.34:0,twist);
 disc(c,1,.225,0,M.amber);
 rim(c,.953,.053,-.105,M.gold);
 rim(c,.966,.042,.091,M.light);
 disc(c,.949,.052,.096,M.gold);
 rim(c,.785,.033,.116,M.amber);
 disc(c,.752,.018,.126,M.amber);
 const arc=new T.Shape();arc.absarc(0,0,.537,.69,tau-.69,false);arc.absarc(0,0,.295,tau-.69,.69,true);arc.closePath();
 beveled(c,arc,.06,.026,.14,copper).position.y=-.044;
 beveled(c,arc,.057,.018,.18,M.light);
 return c;
}
function stack(p,x,z,num,size=.8,twist=0){
 for(let i=0;i<num;i++)coin(p,x+Math.cos(i*11)*.029,.16*size+i*.318*size,z+Math.sin(i*4)*.03,size,false,twist);
}
function coins(p,i,mix){
 if(i===1){stack(p,-.60,-.08,2,.91,.52);coin(p,.50,.87,.42,1.04,true,-.12)}
 if(i===2){stack(p,-.78,-.42,5,.92,.3);stack(p,.86,-.62,3,.90,-.26);stack(p,-.35,.83,1,.81,.28);coin(p,.64,.97,.85,1.04,true,-.13)}
 if(i===3){stack(p,-1.35,-.15,5,.92,.26);stack(p,-.16,-1.03,9,.91,-.28);stack(p,1.34,-.08,6,.93,-.10);stack(p,-.98,1.03,3,.84,.24);stack(p,1.14,1.10,1,.83,-.3);coin(p,.23,1.07,1.19,1.15,true,-.15)}
 if(mix){
   const skip=i===1?.16:.32;
   p.position.y+=skip;
   diamond(p,-.73-(i-1)*.19,.65-skip,1.43+(i-1)*.22,.95+(i-1)*.1,-.32);
   if(i>=2)diamond(p,.24,.42-skip,1.94+(i-2)*.2,.72,.18);
   if(i===3)diamond(p,1.4,.63-skip,1.88,.81,.33);
 }
}
function diamond(p,x,y,z,s,tilt){
 const g=group(p,x,y,z);g.scale.setScalar(s);g.rotation.set(-.08,.12,tilt);
 const colors=['#3c127b','#7213ee','#a733ff','#e682ff','#fff0ff','#5d1dcf','#de62ff','#8c33ff','#ffb6ff','#f4d1ff','#8320c2'].map(basic);
 const n=7;
 const ring=(r,h,phase)=>Array.from({length:n},(_,i)=>[r*Math.sin((i+phase)*tau/n),h,r*Math.cos((i+phase)*tau/n)]);
 const a=ring(.60,.65,.52),b=ring(1,.22,.0),c=ring(.985,.12,0),tip=[0,-.92,.05];
 function tri(a,b,c,k){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3));mesh(g,geo,colors[k])}
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  tri(a[i],a[j],[0,.65,0],[8,3,6,3,9,8,9][i]);
  tri(a[i],b[i],b[j],[6,5,2,2,2,3,4][i]);
  tri(a[i],b[j],a[j],[3,2,7,2,3,4,9][i]);
  tri(b[i],c[i],c[j],i%2?8:3);
  tri(b[i],b[j],c[j],i%2?8:3);
  const low=[c[i][0]*.4,-.405,c[i][2]*.36+.06];
  tri(c[i],c[j],low,[5,0,1,2,0,1,2][i]);
  tri(low,c[j],tip,[1,0,5,1,0,5,6][i]);tri(low,c[i],tip,[5,0,1,2,0,1,2][i]);
 }
}
function rounded(r=.11){const s=new T.Shape(),x=1,y=1.33;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);return s}
function cardTexture(i) {
 const c=cv(450,600),g=c.createLinearGradient(0,600,260,0);
 for(const [s,h] of [[0,'#071854'],[.26,'#063283'],[.5,'#087bee'],[.85,'#00cfff'],[1,'#c0faff']])g.addColorStop(s,h);
 c.fillStyle=g;c.fillRect(0,0,450,600);
 c.save(); c.translate(0,64); c.rotate(-.35);
 c.fillStyle='#fff6';for(let y=0;y<3;y++)for(let x=0;x<12;x++)if((x+y)%2===1)c.fillRect(52*x,52*y,53,53);
 c.fillStyle='#00114f77';c.fillRect(-250,200,810,142);c.fillStyle='#00eeff';c.fillRect(-250,346,830,8);
 c.restore();
 for(let j=0;j<=i;j++){c.save();c.translate(45+j*43,520);c.transform(1,0,-.35,1,0,0);c.fillStyle='#75fcff';c.fillRect(0,0,27,45);c.restore()}
 c.strokeStyle='#fff9';c.lineWidth=7;c.strokeRect(3,3,444,594);
 const tex=new T.CanvasTexture(c.canvas);tex.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:tex});
}
function cards(p,i,img){
 p.rotation.set(-.18,.14,0);
 const n=i*2,wide=[0,.48,1.02,1.28][i],mat=cardTexture(i);
 for(let j=0;j<n;j++){
  const t=j/(n-1)-.5,c=group(p,t*wide*1.37,-Math.abs(t)*.29,j*.115);
  c.rotation.z=-t*wide+.05;
  beveled(c,rounded(),.07,.021,-.05,M.dark);
  beveled(c,rounded(),.04,.027,.003,M.blue);
  beveled(c,rounded(),.008,.012,.067,M.steel).scale.set(.957,.966,1);
  mesh(c,new T.PlaneGeometry(1.85,2.515),mat,0,0,.092);
 }
 const w=[0,3.45,4.01,4.55][i];
 const tex=new T.Texture(img);tex.needsUpdate=true;tex.colorSpace=T.SRGBColorSpace;
 const car=mesh(p,new T.PlaneGeometry(w,w*img.height/img.width),new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.015,depthWrite:false}),-.04,-.09,.49+n*.115);
 car.rotation.z=.02;
}
function turbo(p){
 p.rotation.set(-.25,-.29,-.13);
 const g=group(p,0,0,0);
 const pipe=group(p,.65,1.02,-.04);
 mesh(pipe,new T.CylinderGeometry(.37,.46,1.81,48).rotateZ(pi/2),M.gold);
 for(const x of [.52,.73,.9]){const part=group(pipe,x,0,0);part.rotation.y=pi/2;rim(part,.36,.075,0,M.light);if(x===.9)disc(part,.32,.018,.02,navy)}
 disc(g,1.445,.5,0,M.dark);rim(g,1.414,.062,.155,navy);
 rim(g,1.26,.178,.16,M.amber);
 rim(g,1.24,.179,.245,M.gold);
 disc(g,1.105,.32,.28,navy);
 rim(g,1.063,.068,.442,M.light);
 rim(g,.956,.055,.442,M.dark);
 const fan=group(g,0,0,.45);
 for(let i=0;i<8;i++){
  const a=group(fan);a.rotation.z=i*tau/8;
  const blade=new T.Shape();
  blade.moveTo(.18,-.019);blade.bezierCurveTo(.4,.08,.65,.09,.91,-.2);
  blade.quadraticCurveTo(.93,-.02,.91,.1);
  blade.bezierCurveTo(.75,.31,.47,.34,.17,.08);blade.closePath();
  beveled(a,blade,.07,.024,0,M.gold);
  a.rotation.order='ZXY'; a.rotation.x=.33; a.rotation.y=.02;
 }
 disc(fan,.312,.121,.04,M.dark);
 rim(fan,.274,.041,.105,M.amber);
 mesh(fan,new T.CylinderGeometry(.226,.228,.125,6).rotateX(pi/2),M.light,0,0,.145);
 rim(fan,.10,.025,.2,M.gold);disc(fan,.088,.01,.21,M.dark);
 return fan;
}
function renderPiece(renderer,src,k,i,img,t){
 const scene=new T.Scene(),rig=group(scene),yaw=group(rig),p=group(yaw);
 const camera=new T.OrthographicCamera(-4,4,4,-4,.1,50);camera.position.z=11;
 rig.rotation.x=k==='cartas'?.20:.415;
 yaw.rotation.y=t*(k==='cartas'?.175:.20);
 if(k==='cr'||k==='combo'){rig.position.y=-1.25;coins(p,i,k==='combo')}
 if(k==='cartas')cards(p,i,img);
 if(k==='turbo')turbo(p).rotation.z=t*.205;
 renderer.render(scene,camera);
 const c=cv(src);c.drawImage(renderer.domElement,0,0);
 scene.traverse(o=>{if(o.isMesh){o.geometry.dispose(); if(o.material.map){o.material.map.dispose();o.material.dispose()}}});
 return c;
}
function bounds(c,b){
 const n=c.canvas.width,d=c.getImageData(0,0,n,n).data;
 for(let j=3;j<d.length;j+=4)if(d[j]>20){
  const a=(j-3)/4,x=a%n,y=Math.floor(a/n);
  if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y;
 }
}
function star(c,x,y,size,shade){
 c.save();c.translate(x,y);c.rotate(.12);c.globalCompositeOperation='lighter';
 const g=c.createRadialGradient(0,0,0,0,0,size*1.18);g.addColorStop(0,'#fff');g.addColorStop(.15,shade+'ae');g.addColorStop(1,shade+'00');
 c.fillStyle=g;c.fillRect(-size*1.2,-size*1.2,size*2.4,size*2.4);
 c.fillStyle='#fffffff8';c.beginPath();c.moveTo(0,-size);
 for(let i=0;i<4;i++){c.quadraticCurveTo(size*.08,-size*.08,size,0);c.rotate(pi/2)}c.closePath();c.fill();c.restore();
}
function paint(c,frame,b,k,i,t){
 const [x,y,x1,y1]=b;
 const scale=232/Math.max(x1-x,y1-y),size=frame.canvas.width*scale;
 c.save();c.imageSmoothingQuality='high';c.shadowColor='rgba(9,2,29,.78)';c.shadowOffsetY=7;c.shadowBlur=8;
 c.drawImage(frame.canvas,128-(x1+x)*scale/2,124-(y1+y)*scale/2,size,size);c.restore();
 // Glint anchored to the brightest silhouette near the upper-left edge.
 const pixels=c.getImageData(0,0,256,256).data;
 let best=-Infinity,at;
 for(let x=22;x<145;x++)for(let y=22;y<117;y++){
   const v=(x+y*256)*4;
   const val=(pixels[v]*.3+pixels[v+1]*.47+pixels[v+2]*.23)*pixels[v+3]/255;
   const score=val-.40*x-.45*y-.4*Math.abs(x-66-t*5)-.28*Math.abs(y-64);
   if(score>best){best=score;at=[x,y]}
 }
 if(at)star(c,at[0],at[1],12+11*(1-Math.abs(t)),k==='cartas'?'#8cfbff':'#ffd963');
}
export async function render({car,frames}){
 const img=new Image();img.src=car;await img.decode();
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
 const src=1008; renderer.setSize(src,src);renderer.setClearColor(0,0);
 const still={},sprites={},sheet=cv(1024,646);sheet.fillStyle='#0e0c2c';sheet.fillRect(0,0,1024,646);
 const slots=['cr1','cr2','cr3','cartas1','cartas2','cartas3','combo1','combo2','combo3','turbo1'];let idx=0;
 for(const key of slots){
   const k=key.slice(0,-1),i=+key.slice(-1),b=[src,src,0,0],poses=[],strip=cv(256*frames,256);
   for(let j=0;j<frames;j++){
    const c=renderPiece(renderer,src,k,i,img,frames===1?0:j*2/(frames-1)-1);
    bounds(c,b);poses.push(c);
   }
   for(let j=0;j<frames;j++){
    const c=cv(256);paint(c,poses[j],b,k,i,frames===1?0:j*2/(frames-1)-1);strip.drawImage(c.canvas,j*256,0);
    if(j===(frames-1)/2){
      still[key]=c.canvas.toDataURL('image/webp',.94);
      const x=(idx%5)*205,y=Math.floor(idx/5)*218;
      const grad=sheet.createLinearGradient(x,y,x+44,y+212);grad.addColorStop(0,idx<6?'#7a40df':'#ffb427');grad.addColorStop(1,idx<6?'#29115d':'#b4420e');
      sheet.fillStyle=grad;sheet.fillRect(x,y,204,217);sheet.drawImage(c.canvas,x+2,y+6,200,200);
      sheet.fillStyle=idx<6?'#441688':'#f1870a';sheet.fillRect(idx*102+2,465,100,104);sheet.drawImage(c.canvas,idx*102+12,474,80,80);
      sheet.drawImage(c.canvas,idx*102+22,580,60,60);
    }
   }
   sprites[key]=strip.canvas.toDataURL('image/webp',.855); idx++;
 }
 renderer.dispose();
 return {still,sprites,sheet:sheet.canvas.toDataURL()};
}
