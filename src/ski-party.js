import * as T from 'three';

// A second camera only for the final village. Never feed the screen back
// into itself or disturb the main camera's shadow atlas, occlusion or post FX.
export function skiParty(world,area,half){
  const rig=new T.Group(),camera=new T.PerspectiveCamera(34,16/9,.18,37);
  const target=new T.WebGLRenderTarget(384,216);
  rig.name='Après-ski · directo';
  area.add(rig);
  const frame=new T.MeshLambertMaterial({color:0x192239}),metal=new T.BoxGeometry();
  function beam(x,y,z,w,h,d,mat=frame){
    const bar=new T.Mesh(metal,mat);
    bar.position.set(x,y,z);bar.scale.set(w,h,d);
    rig.add(bar);
    return bar;
  }
  const red=new T.MeshBasicMaterial({color:0xff1b32}),blue=new T.MeshBasicMaterial({color:0x09ceff});
  for(const side of [-1,1]){
    const x=(half+1.29)*side;
    beam(x,6.42,2,.52,13,1);
    beam(x,6.42,1.4,.14,12.31,.21,side>0?red:blue);
    beam(8.28*side,11.98,1.47,.26,9.28,.12,side>0?red:blue);
  }
  beam(0,11.98,2.19,16.98,9.69,.94);
  const monitor=new T.Mesh(new T.PlaneGeometry(16,9),new T.MeshBasicMaterial({
    map:target.texture,fog:false,toneMapped:false
  }));
  monitor.position.set(0,11.98,1.58);monitor.rotation.y=Math.PI;rig.add(monitor);
  if(typeof document!=='undefined'){
    const c=document.createElement('canvas');c.width=320;c.height=80;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#e60033';ctx.fillRect(0,0,c.width,c.height);
    ctx.fillStyle='white';ctx.font='italic 900 51px Arial';ctx.fillText('● EN VIVO',22,59);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const tag=new T.Mesh(new T.PlaneGeometry(3.76,.94),new T.MeshBasicMaterial({map,fog:false,toneMapped:false}));
    tag.position.set(5.7,15.65,1.49);tag.rotation.y=Math.PI;rig.add(tag);
  }
  const show=fireworks(area);
  let age=0,queued=false,captured=false;
  function update(pose,z,fx,dt,reduced,screenAge){
    const onAir=screenAge<0&&z<1.5;
    show(z,fx,screenAge,reduced);
    rig.visible=onAir;
    if(!onAir){queued=false;captured=false;return;}
    age+=dt;
    if(captured&&(z> -10||age<(z< -49?1/9:1/15)))return;
    age=0;queued=true;
    const dx=Math.sin(pose.heading),dz=Math.cos(pose.heading);
    camera.position.set(pose.x+dx*5.6+dz*3.5,pose.y+2.48,pose.z+dz*5.6-dx*3.5);
    camera.lookAt(pose.x,pose.y+.84,pose.z);
  }
  function broadcast(){
    if(!queued||!area.visible||!rig.visible)return;
    queued=false;
    const r=world.renderer,prev=r.getRenderTarget(),shadow=r.shadowMap;
    const {autoUpdate,needsUpdate}=shadow;
    const visible=area.visible;
    area.visible=rig.visible=false;
    try{
      shadow.autoUpdate=shadow.needsUpdate=false;
      r.setRenderTarget(target);
      r.clear();r.render(world.scene,camera);captured=true;
    }finally{
      r.setRenderTarget(prev);
      shadow.autoUpdate=autoUpdate;shadow.needsUpdate=needsUpdate;
      area.visible=visible;rig.visible=true;
    }
  }
  return {update,broadcast,dispose(){target.dispose();}};
}

// Each shell uses the same clock in the race and replay. Segments have a
// luminous core and a coloured halo, with widths in world space. The driver
// and the live monitor can occlude them just like other trackside effects.
function fireworks(area){
  const geometry=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry();
  geometry.index=quad.index;geometry.setAttribute('position',quad.attributes.position);
  const capacity=1100;
  function buffer(id,size){
    const a=new T.InstancedBufferAttribute(new Float32Array(capacity*size),size);
    geometry.setAttribute(id,a.setUsage(T.DynamicDrawUsage));
    return a;
  }
  const tail=buffer('tail',3),head=buffer('head',3),tint=buffer('tint',3),shape=buffer('shape',3);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      attribute vec3 tail,head,tint,shape;
      varying vec3 vColor,vLocal;
      varying vec2 vLight;
      void main(){
        vec4 a=modelViewMatrix*vec4(tail,1.), b=modelViewMatrix*vec4(head,1.);
        vec2 d=b.xy-a.xy;
        float len=length(d);
        vec2 along=len>.00001?d/len:vec2(1.,0.);
        float f=position.x+.5;
        vec4 c=mix(a,b,f);
        c.xy+=shape.x*2.*(position.x*along+position.y*vec2(-along.y,along.x));
        vLocal=vec3(f*len/shape.x+2.*position.x,2.*position.y,len/shape.x);
        vColor=tint;vLight=shape.yz;
        gl_Position=projectionMatrix*c;
      }`,
    fragmentShader:`
      varying vec3 vColor,vLocal;
      varying vec2 vLight;
      void main(){
        float x=clamp(vLocal.x,0.,vLocal.z);
        vec2 d=vec2(vLocal.x-x,vLocal.y);
        float r2=dot(d,d);
        float q=vLocal.z<.01?1.:x/vLocal.z;
        float halo=max(0.,exp(-4.*r2)-.019);
        float core=exp(-36.*r2);
        vec3 col=mix(vColor,vec3(1.,.96,.77),core*vLight.y);
        float alpha=vLight.x*(.36+.64*q)*min(1.,1.12*halo+.9*core);
        gl_FragColor=vec4(col,alpha);
        #include <colorspace_fragment>
      }`
  });
  const spray=new T.Mesh(geometry,mat);
  spray.name='Après-ski · fuegos';spray.frustumCulled=false;spray.visible=false;
  area.add(spray);
  const [gold,red,blue,amber,white]=[0xffb212,0xff164b,0x0284ff,0xff6605,0xfff3b3].map(c=>new T.Color(c));
  const palette=[red,blue,amber,red,blue,gold,red,blue,gold];
  const stars=Array.from({length:56},(_,j)=>{
    const az=j*2.399963,depth=(j+.5)/28-1,radial=Math.sqrt(1-depth*depth);
    const jitter=.83+.18*Math.sin(j*53.63)**2;
    return {x:Math.cos(az)*radial*jitter,y:Math.sin(az)*radial*jitter,
      z:depth*jitter,life:1.06+.64*Math.sin(j*11.15)**2};
  });
  let n=0;
  function stroke(ax,ay,az,bx,by,bz,w,c,alpha,heat=1){
    if(alpha<.012||n>=capacity)return;
    tail.setXYZ(n,ax,ay,az);head.setXYZ(n,bx,by,bz);
    tint.setXYZ(n,c.r,c.g,c.b);shape.setXYZ(n++,w,alpha,heat);
  }
  return (z,fx,age,reduced)=>{
    spray.visible=false;
    if(reduced||z< -72||age>5.4)return;
    const arrival=age>=0,clock=arrival?age:fx>=0?2.88+fx:(z+72)/25;
    const r=arrival?1.94:5.8;
    n=0;
    for(let i=0;i<palette.length;i++){
      const t=clock-(arrival?.18:.44)-i*(arrival?.48:.45);
      if(t<-.5||t>1.7)continue;
      const side=i%2===0?-1:1,c=palette[i];
      const cx=side*(arrival?1.5+.82*Math.sin(i*1.8)**2:10.25+1.23*Math.sin(i*3.7));
      const cy=arrival?9.02+.32*Math.sin(i*4.4):13.05+2.11*Math.sin(i*4.8);
      const cz=arrival?-2.75:-.56;
      if(t<0){
        const u=1+2*t,k=Math.max(0,u-.39),base=arrival?7.2:1.1;
        const y=base+(cy-base)*u*(1.39-.39*u);
        const x=cx+side*r*.29*(1-u);
        stroke(cx+side*r*.29*(1-k),base+(cy-base)*k*(1.39-.39*k),cz,x,y,cz,.064*r,gold,.97);
        stroke(x,y,cz,x,y,cz,.12*r,white,1);
        continue;
      }
      const flash=Math.exp(-7.3*t);
      stroke(cx,cy,cz,cx,cy,cz,r*(.43+.54*t),c,.76*flash);
      stroke(cx-.29*r*flash,cy,cz,cx+.29*r*flash,cy,cz,.08*r,white,flash);
      // A drag-limited shell breaks into falling embers. Two joined pieces
      // per trail keep long streaks curved; their heads flicker as they cool.
      const start=Math.max(0,t-.24-.16*t),mid=(start+t)*.5;
      const reach=u=>r*(1-Math.exp(-4*u));
      const d0=reach(start),d1=reach(mid),d2=reach(t);
      const fall=r*.42;
      for(let j=0;j<stars.length;j++){
        const {x,y,z:depth,life}=stars[j];
        if(t>=life)continue;
        const alpha=Math.min(1,(life-t)*2.2);
        const color=j%5?c:gold;
        const w=r*(arrival?.056:.078)*(1.-.36*t);
        const ax=cx+x*d0,ay=cy+y*d0-fall*start*start,az=cz+depth*d0;
        const mx=cx+x*d1,my=cy+y*d1-fall*mid*mid,mz=cz+depth*d1;
        const bx=cx+x*d2,by=cy+y*d2-fall*t*t,bz=cz+depth*d2;
        stroke(ax,ay,az,mx,my,mz,w,color,.74*alpha,.09);
        stroke(mx,my,mz,bx,by,bz,w,color,alpha,.28);
        const flicker=.26+.74*Math.cos(t*17+j*33)**2;
        stroke(bx,by,bz,bx,by,bz,w*(1.26+flicker*.53),j%4?color:white,alpha*flicker*.94);
      }
    }
    if(!n)return;
    for(const attr of [tail,head,tint,shape]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,n*3);attr.needsUpdate=true;
    }
    geometry.instanceCount=n;spray.visible=true;
  };
}
