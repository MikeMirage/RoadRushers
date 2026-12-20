import * as T from 'three';

// A second camera only for the final village. Never feed the screen back
// into itself or disturb the main camera's shadow atlas, occlusion or post FX.
export function skiParty(world,area,half){
  const rig=new T.Group(),camera=new T.PerspectiveCamera(34,16/9,.18,87);
  const target=new T.WebGLRenderTarget(512,288);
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
    if(captured&&age<1/18)return;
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
    rig.visible=false;
    try{
      shadow.autoUpdate=shadow.needsUpdate=false;
      r.setRenderTarget(target);
      r.clear();r.render(world.scene,camera);captured=true;
    }finally{
      r.setRenderTarget(prev);
      shadow.autoUpdate=autoUpdate;shadow.needsUpdate=needsUpdate;
      rig.visible=true;
    }
  }
  return {update,broadcast,dispose(){target.dispose();}};
}

// Stagger the salvos in stage space before the arch and in shot time
// afterwards. Seeking the replay reproduces each burst without a particle pool.
function fireworks(area){
  const count=8,spokes=54,vertices=count*spokes*2;
  const g=new T.BufferGeometry();
  const position=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage);
  const color=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',position);g.setAttribute('color',color);
  const lines=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,toneMapped:false,fog:false}));
  lines.name='Après-ski · fuegos';lines.frustumCulled=false;lines.visible=false;
  const points=new T.Points(g,new T.PointsMaterial({size:.105,vertexColors:true,toneMapped:false,fog:false}));
  points.frustumCulled=false;lines.add(points);area.add(lines);
  const colors=[0xff334e,0xffba23,0x00caff,0xffeb67].map(c=>new T.Color(c));
  return (z,fx,age,reduced)=>{
    lines.visible=false;
    if(reduced||z< -63||age>5.4)return;
    const arrival=age>=0;
    const clock=arrival?age+.26:fx>=0?2.4+fx:(z+63)/26;
    let n=0;
    for(let i=0;i<count;i++){
      const t=clock-(arrival?.53:.29)*i;
      if(t<0||t>1.32)continue;
      const s=i%2===0?-1:1,r=arrival?3.04:4.64;
      const cx=s*(arrival?1.2+.62*(i%4):9.6+1.2*Math.cos(i));
      const cy=arrival?9.5+1.08*Math.sin(4*i):11.5+3*Math.sin(i*4.8);
      const cz=arrival?-2.24:-2;
      const c=colors[i%4];
      for(let j=0;j<spokes;j++){
        const a=j*2.399963+i,b=.48+.6*(j%11)/10;
        const f=(1-t/1.32)*(.75+.25*Math.sin(27*t+j));
        if(f<.092)continue;
        for(const q of [0,1]){
          const u=Math.max(0,t-(1-q)*.088);
          const d=r*b*(1-Math.exp(-3*u))*(1+.26*u);
          position.setXYZ(n,cx+Math.cos(a)*d,cy+Math.sin(a)*d-2.46*u*u,cz+.72*b*Math.sin(j*9)*u);
          const hot=q*f*f*1.85;
          color.setXYZ(n++,c.r*f+hot,c.g*f+hot*.85,c.b*f+hot*.48);
        }
      }
    }
    if(!n)return;
    position.needsUpdate=color.needsUpdate=true;g.setDrawRange(0,n);lines.visible=true;
  };
}
