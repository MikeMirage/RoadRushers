import * as T from 'three'

// Paint a distant, sunlit cloud deck once at full size. The lower bank moves more
// than the upper wisps. All geometry near the camera is modelled in world space.
function makeSky(){
 const N=256,field=new Float32Array(N*N)
 let s=17
 for(let i=0;i<field.length;i++){s=(Math.imul(1664525,s)+1013904223)>>>0;field[i]=s/4294967296}
 const sm=t=>t*t*(3-2*t)
 const clamp=x=>Math.min(1,Math.max(0,x))
 function noise(x,y){
   const a=Math.floor(x),b=Math.floor(y),i=a&255,j=(a+1)&255,p=(b&255)*256,q=((b+1)&255)*256
   const u=sm(x-a),v=sm(y-b)
   return (field[i+p]*(1-u)+field[j+p]*u)*(1-v)+(field[i+q]*(1-u)+field[j+q]*u)*v
 }
 function fbm(x,y){
   let v=0,g=.52
   for(let i=0;i<8;i++){
     v+=noise(x,y)*g
     let tx=x*1.83+y*1.07+21.97
     y=y*1.83-x*1.07;x=tx;g*=.508
   }
   return v
 }
 const cv=document.createElement('canvas'),w=cv.width=1280,h=cv.height=2240
 const ctx=cv.getContext('2d'),pixels=ctx.createImageData(w,h)
 const height=new Float32Array(w*h)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=i/w,y=j/h
   const billows=fbm(3.7*x+13,y*8.6+2.8)
   const low=Math.max(0,y-.74)*2.28,side=Math.pow(Math.abs(x-.5)*2,2)
   const upper=.28*Math.exp(-Math.pow((y-.176)*8,2))*(.8-x)
   const v=billows-.88+low+side*.19+upper+.06*Math.sin(16*x+4*y)
   height[j*w+i]=v
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=i/w,y=j/h,k=j*w+i
   const wisp=fbm(x*1.5+12,y*15+2+x*.61)
   const ray=clamp((wisp-.58)*2.5)*(.42+.12*Math.sin(y*22))
   const m=height[k],far=height[Math.min(w-1,i+13)+w*Math.max(0,j-23)]
   const alpha=sm(clamp((m+.035)*5.5)),light=clamp(.98+.74*(m-far)-far*.36)
   const haze=clamp(.58+y*.45)
   const shade=clamp(1-light)
   const r=12+92*y*y,g=79+113*Math.sin(y*1.41),b=186+65*Math.sin(y*1.74)
   const pale=clamp((ray+.008)*(1.3-haze*.6))
   const fill=(c,d)=>Math.round(Math.min(255,(c*(1-pale)+255*pale)*(1-alpha)+alpha*d))
   pixels.data.set([fill(r,255-111*shade),fill(g,255-77*shade),fill(b,255-34*shade),255],4*k)
 }
 ctx.putImageData(pixels,0,0)
 const texture=new T.CanvasTexture(cv)
 texture.colorSpace=T.SRGBColorSpace
 const uniforms={map:{value:texture},shift:{value:new T.Vector2()},light:{value:new T.Vector2()}}
 const mat=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms,
   vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,1.,1.);}',
   fragmentShader:`varying vec2 q;
   uniform sampler2D map;
   uniform vec2 shift,light;
   void main(){
     vec3 sky=texture2D(map,.885*q+shift).rgb;
     vec2 ray=(q-light)*vec2(.5625,1.);
     float r=length(ray);
     float glow=.36*exp(-r*6.)+.89*exp(-r*19.)+2.9*exp(-r*60.);
     sky+=vec3(1.,.91,.76)*glow;
     sky*=1.-.20*dot(q-.5,q-.5);
     gl_FragColor=vec4(sky,1.);
     #include <colorspace_fragment>
   }`})
 const bg=new T.Mesh(new T.PlaneGeometry(2,2),mat)
 bg.renderOrder=-100;bg.frustumCulled=false
 return {bg,uniforms}
}
const {sin,cos,PI}=Math
const sat=x=>Math.max(0,Math.min(1,x))
const ramp=(x,a,b)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
const V=(...x)=>new T.Vector3(...x)
export async function prepare(width,height){
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 renderer.setSize(width,height,false)
 const canvas=renderer.domElement
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,width/height,.01,45)
 const sky=makeSky();scene.add(sky.bg)
 const art=new Image();art.src=new URL('./PRL-Azul.svg',import.meta.url).href;await art.decode()
 const cloth=document.createElement('canvas'),w=cloth.width=3072,h=cloth.height=1824
 const g=cloth.getContext('2d')
 g.fillStyle='#fffefd';g.fillRect(0,0,w,h)
 g.drawImage(art,125,(h-2830*638/1350)/2,2830,2830*638/1350)
 // Reinforced canvas along the hoist, folded seam and two rows of thread.
 g.fillStyle='#d7dfee';g.fillRect(0,0,102,h)
 g.fillStyle='#eef1f8';g.fillRect(2,0,93,h)
 for(let d of [7,19]){
    g.strokeStyle='#d9dfed';g.lineWidth=9;g.strokeRect(d,d,w-2*d,h-2*d)
    g.setLineDash([10,6]);g.strokeStyle='#b6c1d6';g.lineWidth=2
    g.strokeRect(d,d,w-2*d,h-2*d);g.setLineDash([])
 }
 g.strokeStyle='#bdc7da';g.setLineDash([11,7]);g.lineWidth=3;g.strokeRect(19,9,58,h-18)
 const print=new T.CanvasTexture(cloth);print.colorSpace=T.SRGBColorSpace;print.anisotropy=8
 const mat=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{print:{value:print}},
  vertexShader:`varying vec3 N,view;varying vec2 coord;
   void main(){vec4 p=modelMatrix*vec4(position,1.);view=cameraPosition-p.xyz;
    N=normalize(mat3(modelMatrix)*normal);coord=uv;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`varying vec3 N,view;varying vec2 coord;uniform sampler2D print;
   void main(){
     vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;
     vec3 v=normalize(view),sun=normalize(vec3(.94,.75,.30));
     float key=dot(n,sun),rim=pow(1.-max(0.,dot(v,n)),3.);
     vec3 albedo=texture2D(print,coord).rgb;
     vec2 weaveUV=coord*vec2(1004.,596.);
     vec2 f=sin(6.28318*weaveUV);
     vec2 a=1.-smoothstep(vec2(.12),vec2(.63),fwidth(weaveUV));
     float weave=dot(f*a,vec2(.044));
     weave+=.018*(sin(coord.y*511.+coord.x*38.)*.48+sin(coord.x*338.+coord.y*7.)*.34);
     float glint=pow(max(0.,dot(n,normalize(v+sun))),18.);
     float glow=pow(max(0.,-key),3.);
     float t=1.-smoothstep(.005,.135,coord.x);
     vec3 sky=vec3(.374,.47,.665)*(.91+.18*n.y);
     vec3 ink=albedo*(sky+max(0.,key+.17)*vec3(.82,.766,.62)+glow*vec3(.31,.2,.13));
     ink+=vec3(1.,.941,.881)*(.076*glint+.05*rim);
     ink*=1.+weave-.14*t;
     ink*=1.-.08*smoothstep(.489,.5,abs(coord.y-.5));
     gl_FragColor=vec4(ink,1.);
     #include <colorspace_fragment>
   }`})
 const nx=196,ny=96,W=2.64,H=1.567
 const geom=new T.PlaneGeometry(W,H,nx,ny),pos=geom.attributes.position
 pos.setUsage(T.DynamicDrawUsage)
 const flag=new T.Mesh(geom,mat);flag.frustumCulled=false;scene.add(flag)
 // Aluminium mast, ferrules, braided hoist, tension fittings and eyelets.
 const silver=new T.MeshPhongMaterial({color:0xc1cada,specular:0xf4fafc,shininess:35})
 const dark=new T.MeshPhongMaterial({color:0x1b273e,specular:0x698bb9,shininess:22})
 const nylon=new T.MeshPhongMaterial({color:0xeeece1})
 function add(geom,mat,x,y,z){const mesh=new T.Mesh(geom,mat);mesh.position.set(x,y,z);scene.add(mesh);return mesh}
 const mast=-.103
 add(new T.CylinderGeometry(.028,.046,8.43,36),silver,mast,-3.18,0)
 add(new T.CylinderGeometry(.041,.043,.052,36),dark,mast,1.007,0)
 add(new T.SphereGeometry(.063,36,26),silver,mast,1.067,0).scale.y=.84
 add(new T.CylinderGeometry(.0055,.0055,7,10),nylon,mast+.044,-2.495,.011)
 for(let i of [-1,1]){
    const y=i*(H*.5-.06)
    add(new T.CylinderGeometry(.034,.034,.079,32),dark,mast,y,0)
    add(new T.CylinderGeometry(.036,.036,.016,32),silver,mast,y+.026,0)
    add(new T.CylinderGeometry(.036,.036,.016,32),silver,mast,y-.026,0)
    add(new T.TorusGeometry(.022,.0068,12,24),silver,.037,y,.006)
    add(new T.CircleGeometry(.018,24),dark,.037,y,.004)
    const ring=add(new T.TorusGeometry(.048,.0052,10,40),silver,-.025,y,.013)
    ring.scale.set(1.57,.7,1);ring.rotation.x=1.03
 }
 scene.add(new T.HemisphereLight(0xdeefff,0x364464,1.55))
 const sun=new T.DirectionalLight(0xffefe4,3.5);sun.position.set(2,3,.7);scene.add(sun)
 const edge=new T.DirectionalLight(0x94caff,1.17);edge.position.set(-4,2,-3);scene.add(edge)
 // Integrate the unit tangent along each warp so travelling waves bend
 // the cloth without stretching the logo. The mast edge stays pinned.
 function draw(t){
   const open=ramp(t,.12,2.34)
   const gust=1.09-.48*open+.12*sin(t*4)+.15*Math.exp(-(((t-3.72)/.45)**2))
   const step=W/nx
   for(let j=0;j<=ny;j++){
      const v=j/ny-.5
      let x=0,z=0
      for(let i=0;i<=nx;i++){
         const u=i/nx
         const envelope=ramp(u,0,.172)
         const fly=u*u
         const phase=10.6*u-6.32*t+.64*sin(4.5*u+t*1.9)+1.57*v+1.48*v*v
         const angle=gust*envelope*(.71*sin(phase)+.197*sin(19*u-12.1*t-2.9*v)+(.078+.24*fly)*cos(32*u-15.02*t+6*v)+.075*sin(58*u-20*t+18*v)+.048*cos(94*u+28*v-10*t)*(.76+.61*sin(12*u+17*v)))
                      +.121*sin(4.23*t+3*v)*u
         if(i){x+=step*cos(angle);z+=step*sin(angle)}
         const falling=(.09+.078*(1-open))*u+.066*Math.sin(u*PI)
         z+=step*.036*sin(27*u-17*v-10*t)*ramp(u,.03,.33)
         const y=-H*v-falling+u*(.12*sin(4.13*u-4.83*t)+.046*cos(9*u-7.28*t+v))+
                 fly*(.042*sin(13*u-11.73*t+4*v)+.026*sin(26*u-15*t))
         pos.setXYZ(j*(nx+1)+i,x,y,z)
      }
   }
   pos.needsUpdate=true;geom.computeVertexNormals()
   const pan=t/4.8
   const drift=.053*Math.sin(1.2*t+.67)
   const aim=V(1.16+.074*open+drift,-.034-.087*open+.035*sin(2.5*t),0)
   const yaw=-.91+.71*open+.28*pan
   const tilt=.262-.10*open+.05*Math.sin(t*.91)
   const radius=1.76+6.9*open-.94*ramp(t,2.5,4.96)
   camera.position.copy(aim).add(V(sin(yaw)*cos(tilt),-sin(tilt),cos(yaw)*cos(tilt)).multiplyScalar(radius))
   camera.lookAt(aim)
   camera.rotateZ(-.24+.175*open+.051*pan)
   sky.uniforms.shift.value.set(.082-.045*open-.014*pan,.105-.065*open+.016*pan)
   sky.uniforms.light.value.set(1.28-.36*open+.058*pan,.8-.09*open+.046*pan)
   renderer.render(scene,camera)
 }
 return {draw,canvas,voxelCount:0,dispose:()=>renderer.dispose()}
}
