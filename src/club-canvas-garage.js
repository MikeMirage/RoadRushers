import { VEHICLES } from './config.js';
import { collectionPage, vehiclesOnPage } from './vehicle-catalog.js';
import { loadCustomization, saveCustomization } from './vehicle-customization.js';

// Body proportions for the four original cars, which predate the collection's
// cross-sections. The rest use their actual deck, windscreen and axle positions.
const originals = {
  coda: {cabin:[-.21,-.19,.19,.38,1.33,.81],features:['pickup'],lights:'rect',deck:.83},
  apex: {cabin:[-.69,-.34,.19,.5,1.25,.78],features:['wing'],lights:'rect',deck:.78},
  velo: {cabin:[-.59,-.48,.03,.21,1.1,.73],features:['open'],lights:'round',deck:.65},
  'c7-sport': {cabin:[-.74,-.35,.07,.39,1.05,.72],features:[],lights:'slim',deck:.63},
};

function wheel(ctx,x,y,r,cfg){
  ctx.save();ctx.translate(x,y);ctx.scale(r*.88,r);
  const disc=(radius,color)=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();
  };
  const rubber=ctx.createLinearGradient(0,-1,0,1);
  rubber.addColorStop(0,'#343948');rubber.addColorStop(.7,'#121621');rubber.addColorStop(1,'#050916');
  const rim=cfg.rimColor||'#c4d1d8',offroad=cfg.tire==='all-terrain';
  disc(1.1,'#0b1022');disc(1,rubber);
  if(offroad)for(let i=0;i<16;i++){
    ctx.rotate(Math.PI/8);ctx.fillStyle='#161b28';ctx.fillRect(-.12,-1.08,.24,.2);
  }
  disc(cfg.tire==='slick'?.8:.72,'#050918');
  disc(.68,'#ecf5fa');disc(.63,rim);disc(.54,'#222a39');
  const count={mesh:14,sport:5,rally:8,offroad:6}[cfg.rim]||6;
  for(let i=0;i<count;i++){
    ctx.rotate(2*Math.PI/count);ctx.fillStyle=rim;
    const w=cfg.rim==='mesh'?.055:cfg.rim==='offroad'?.2:.13;
    ctx.fillRect(-w/2,-.6,w,.49);
  }
  disc(cfg.rim==='classic'?.44:.26,rim);disc(.14,'#485164');disc(.08,'#e8edf1');
  ctx.restore();
}

// Isometric illustration in the same coordinate system as the model catalogue.
// Painting only on selection, resize and customization keeps the studio idle.
function drawModel(ctx,vehicle,cfg,fit){
  const d=vehicle.design||originals[vehicle.id],features=d.features;
  const W=d.width||vehicle.bodyWidth/2, axle=d.wheelbase||vehicle.handling.wheelbase/2;
  const L=d.halfLength||axle+.62,R=d.radius||.32;
  const [back,roofBack,roofFront,front,H,rw]=d.cabin;
  const base=d.clearance??.24,deck=d.deck||Math.max(...d.stations.map(s=>s[2]))+base-.24;
  const stations=d.stations||[[-1,.9,deck-.02],[-.83,1,deck],[.62,1,deck],[1,.84,deck-.09]];
  const open=features.includes('open'),paint=cfg.color,trim=cfg.secondary||'#232c3e';
  const {width,height}=ctx.canvas;
  ctx.clearRect(0,0,width,height);ctx.save();
  const scale=Math.min(width/(1.76*L+.96*W+.12),height/(.95*H+.3*L+.55*W+.14))*fit;
  ctx.translate(width/2,height/2+H*.43*scale);ctx.scale(scale,scale);
  const p=(z,x,h)=>[-.88*z*L+.48*x*W,.15*z*L+.275*x*W-.95*h];
  const shape=(points,fill,border,weight=.013)=>{
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
    if(border){ctx.lineWidth=weight;ctx.strokeStyle=border;ctx.stroke();}
  };
  const box=(z0,z1,x0,x1,h)=>[p(z0,x0,h),p(z1,x0,h),p(z1,x1,h),p(z0,x1,h)];
  const tint=(points,baseColor,shade)=>{
    shape(points,baseColor,'#10182b',.018);shape(points,shade);
  };
  ctx.lineJoin='round';
  shape(box(-1.07,1.07,-1.08,1.08,0),'#01061938');
  shape(box(-1,1,-1,1,.035),'#02061670');
  for(const z of [-axle/L,axle/L])wheel(ctx,...p(z,-.9,R),R,cfg);
  const shoulder=stations.map(([z,w,h])=>p(z,w,h+base-.24));
  const sill=stations.map(([z,w])=>p(z,w,base-.05));
  const side=[...shoulder,...sill.slice().reverse()];
  tint(side,paint,'#0c133426');
  shape(sill,null,'#1a2538',.05);
  shape(shoulder,null,'#ffffff92',.044);
  const nose=stations.at(-1),noseW=nose[1],noseH=nose[2]+base-.24;
  const frontPanel=(l,r,b,t)=>[p(1,l,b),p(1,r,b),p(1,r,t),p(1,l,t)];
  tint(frontPanel(-noseW,noseW,base-.05,noseH),paint,'#0f173543');
  shape(frontPanel(-noseW,noseW,base-.045,base+.03),'#d7e0e5','#192435');
  shape(frontPanel(-noseW*.49,noseW*.49,base+.06,noseH-.05),'#0c1520','#bcc6cf');
  for(let i=1;i<4;i++){
    const h=base+.06+(noseH-base-.11)*i/4;
    shape([p(1,-noseW*.43,h),p(1,noseW*.43,h)],null,'#5a6a74');
  }
  for(const s of [-1,1]){
    const x=.73*noseW*s;
    if(d.lights.includes('round')||d.lights==='standalone'){
      ctx.beginPath();ctx.ellipse(...p(1,x,noseH-.15),.064,.104,0,0,Math.PI*2);
      ctx.fillStyle='#fffbd3';ctx.fill();ctx.lineWidth=.025;ctx.strokeStyle='#596275';ctx.stroke();
    }else shape(frontPanel(x-.17*noseW,x+.17*noseW,noseH-.125,noseH-.027),'#fffce5','#283449');
  }
  const hood=[...shoulder,...stations.slice().reverse().map(([z,w,h])=>p(z,-w,h+base-.24))];
  tint(hood,paint,'#ffffff3b');
  shape(shoulder,null,'#fffffcad',.02);
  if(features.includes('pickup'))tint(box(-.92,back-.03,-.83,.83,deck),trim,'#091126ad');
  if(cfg.wrap==='stripes')for(const x of [-.21,.21])
    shape([p(front,x-.13,deck),p(.98,x-.13,noseH),p(.98,x+.13,noseH),p(front,x+.13,deck)],trim);
  if(['diagonal','checkers'].includes(cfg.wrap)){
    for(let i=0;i<8;i++)for(let j=0;j<2;j++){
      if(cfg.wrap==='checkers'&&(i+j)%2)continue;
      const t=(i-4)*.09,h=base+j*.13+.03,dx=cfg.wrap==='diagonal'?.06:0;
      shape([p(t,1,h),p(t+.085,1,h),p(t+.085+dx,1,h+.13),p(t+dx,1,h+.13)],i%2?'#fafaff':trim);
    }
  }
  if(features.some(f=>f.includes('wing'))){
    const top=deck+.18;
    shape([p(-.94,.8,deck),p(-.94,.8,top)],null,'#1a2035',.05);
    tint(box(-1,-.88,-1.01,1.01,top),trim,'#ffffff57');
  }
  // Cabin pillars, glass tint, windscreen rim and specular reflection.
  const cabin=[p(back,.93,deck),p(roofBack,rw,H),p(roofFront,rw,H),p(front,.93,deck)];
  const glass=(points)=>{
    shape(points,'#111b2e','#d3e5ee',.026);
    ctx.globalAlpha=cfg.glassOpacity??.85;shape(points,cfg.glass||'#4a596c');ctx.globalAlpha=1;
    shape([points[0],points[1],points[2]],'#b1e4ff43');
  };
  if(open){
    tint(box(back,front,-.83,.83,deck),trim,'#0c102977');
    for(const x of [-.42,.42])shape([p(back+.05,x-.22,deck),p(back+.05,x-.2,deck+.18),
      p(back+.05,x+.2,deck+.18),p(back+.05,x+.22,deck)],'#283044','#aeb5c5');
  }else{
    tint(cabin,paint,'#0d1a2422');
    glass([p(back+.08,.93,deck+.042),p(roofBack+.05,rw,H-.05),p(roofFront-.048,rw,H-.05),p(front-.062,.93,deck+.042)]);
    shape([p((back+front)/2,.93,deck),p((roofBack+roofFront)/2,rw,H)],null,trim,.044);
    const roof=features.some(f=>f.includes('roof')&&!f.includes('rack'))?trim:paint;
    tint(box(roofBack,roofFront,-rw,rw,H),roof,'#ffffff54');
    shape([p(roofBack,rw,H),p(roofFront,rw,H)],null,'#ffffffaf',.025);
  }
  glass([p(front,-.93,deck),p(roofFront,-rw,H),p(roofFront,rw,H),p(front,.93,deck)]);
  shape([p(front,-.93,deck),p(front,.93,deck)],null,trim,.035);
  shape([p(back+.05,1,deck-.095),p(back+.17,1,deck-.095)],null,trim,.027);
  if(!open)shape([p(front,.93,deck),p(front-.01,1.16,deck+.075)],null,trim,.079);
  for(const z of [-axle/L,axle/L])wheel(ctx,...p(z,1.06,R),R,cfg);
  ctx.restore();
}

export class CanvasGarage {
  constructor(onSelect){
    this.onSelect=onSelect;
    this.selectedId=VEHICLES[0].id;
    this.pageVehicles=[];
    this.modelData=new Map();
    this.thumbnails=new Map();
    this.visible=false;
    const canvas=document.createElement('canvas');
    canvas.style.cssText='display:block;width:100%;height:100%;touch-action:pan-y';
    this.canvas=canvas;
    this.ctx=canvas.getContext('2d');
    this.resizeObserver=new ResizeObserver(()=>this.resize());
    let start=null;
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||this.mode==='customize')return;
      start=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointercancel',()=>{start=null;});
    canvas.addEventListener('pointerup',e=>{
      if(!e.isPrimary||!start)return;
      const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
      if(this.mode==='customize')return;
      if(this.presentation==='home'&&Math.hypot(dx,dy)<8)this.onSelect(this.selectedId);
      if(this.presentation==='garage'&&Math.abs(dx)>32&&Math.abs(dx)>Math.abs(dy)*1.3)this.onSelect(this.neighbor(dx<0?1:-1));
    });
  }
  async mount(host,id,{presentation='garage',allowedIds=null}={}){
    this.host=host;this.presentation=presentation;this.allowedIds=allowedIds;
    this.visible=true;this.resizeObserver.disconnect();
    host.appendChild(this.canvas);this.resizeObserver.observe(host);
    await this.select(id);
  }
  hide(){this.visible=false;this.resizeObserver.disconnect();this.host=null;this.canvas.remove();}
  async select(id){
    const page=this.allowedIds?VEHICLES.filter(v=>this.allowedIds.includes(v.id)):vehiclesOnPage(VEHICLES,collectionPage(id));
    const vehicle=page.find(v=>v.id===id);
    if(!vehicle)return;
    this.pageVehicles=page;this.selectedId=id;
    this.modelData.set(id,{vehicle,customization:loadCustomization(vehicle)});
    this.canvas.setAttribute('aria-label',vehicle.name+' · Ilustración 2D');
    this.setView('detail');
  }
  async showPage(page){
    const id=this.allowedIds?.[0]||vehiclesOnPage(VEHICLES,page)[0]?.id;
    if(id)await this.select(id);
  }
  neighbor(offset){
    const i=this.pageVehicles.findIndex(v=>v.id===this.selectedId);
    return this.pageVehicles[Math.max(0,Math.min(this.pageVehicles.length-1,i+offset))]?.id;
  }
  setView(mode){this.mode=mode;this.resize();}
  resize(){
    if(!this.visible||!this.host)return;
    const {clientWidth:w,clientHeight:h}=this.host;
    if(!w||!h)return;
    const ratio=Math.min(globalThis.devicePixelRatio||1,2,960/w,640/h);
    this.canvas.width=Math.max(1,Math.round(w*ratio));this.canvas.height=Math.max(1,Math.round(h*ratio));
    this.draw();
  }
  draw(){
    const model=this.modelData.get(this.selectedId);
    if(this.visible&&model)drawModel(this.ctx,model.vehicle,model.customization,this.mode==='customize'?.92:.78);
  }
  async thumbnail(id){
    if(this.thumbnails.has(id))return this.thumbnails.get(id);
    const vehicle=VEHICLES.find(v=>v.id===id);
    if(!vehicle)throw new Error('Modelo desconocido.');
    if(!this.preview){
      this.preview=document.createElement('canvas');
      this.preview.width=320;this.preview.height=184;
    }
    drawModel(this.preview.getContext('2d'),vehicle,loadCustomization(vehicle),.94);
    const url=this.preview.toDataURL('image/png');
    this.thumbnails.set(id,url);return url;
  }
  customize(patch){
    const model=this.modelData.get(this.selectedId);
    if(!model)return false;
    Object.assign(model.customization,patch);
    this.thumbnails.delete(this.selectedId);
    const saved=saveCustomization(this.selectedId,model.customization);
    this.draw();
    return saved;
  }
  // The fallback presents one fixed-angle view. It has no animation loop.
  update(){}
  orbit(){}
  async uploadWrap(){throw new Error('La textura UV requiere la vista 3D.');}
}
