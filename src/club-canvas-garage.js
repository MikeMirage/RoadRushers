import { VEHICLES, collectionPage } from './game-catalog.js';
import { vehiclesOnPage } from './vehicle-catalog.js';
import { loadCustomization, saveCustomization } from './vehicle-customization.js';
import { workshopImage, workshopThumb } from './workshop-thumbs.js';

export class CanvasGarage {
  constructor(onSelect){
    this.onSelect=onSelect;
    this.selectedId=VEHICLES[0].id;
    this.pageVehicles=[];
    this.modelData=new Map();
    this.preview=null;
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
    this.canvas.setAttribute('aria-label',vehicle.name);
    this.preview=null;
    this.setView('detail');
    const preview=workshopImage(id,'garage',()=>this.draw());
    await preview.image.decode?.();
    // A quick swipe can finish decoding a previous car after the active one.
    if(!this.visible||id!==this.selectedId)return;
    this.preview=preview;
    this.draw();
  }
  async showPage(page){
    const id=this.allowedIds?.[0]||vehiclesOnPage(VEHICLES,page)[0]?.id;
    if(id)await this.select(id);
  }
  neighbor(offset){
    const i=this.pageVehicles.findIndex(v=>v.id===this.selectedId);
    return this.pageVehicles[Math.max(0,Math.min(this.pageVehicles.length-1,i+offset))]?.id;
  }
  setView(mode,rimColor=null){this.mode=mode;this.rimColor=rimColor;this.resize();}
  resize(){
    if(!this.visible||!this.host)return;
    const {clientWidth:w,clientHeight:h}=this.host;
    if(!w||!h)return;
    const ratio=Math.min(globalThis.devicePixelRatio||1,2,960/w,640/h);
    this.canvas.width=Math.max(1,Math.round(w*ratio));this.canvas.height=Math.max(1,Math.round(h*ratio));
    this.draw();
  }
  draw(){
    if(!this.visible||!this.preview)return;
    const {width,height}=this.canvas,img=this.preview.image;
    if(!img.naturalWidth||!img.naturalHeight)return;
    const scale=this.rimColor?Math.min(width*.9/img.naturalWidth,height*.48/img.naturalHeight):
      Math.min(width/img.naturalWidth,height/img.naturalHeight)*(this.mode==='customize'?.99:.93);
    const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
    this.ctx.clearRect(0,0,width,height);
    const {vehicle,customization}=this.modelData.get(this.selectedId);
    const tint=customization.color===vehicle.color?null:customization.color;
    const art=this.preview.paint(tint),x=(width-w)/2,y=height*(this.rimColor?.56:.5)-h/2;
    if(this.rimColor){
      const ctx=this.ctx;
      ctx.save();
      ctx.translate(0,y+h*1.41);ctx.scale(1,-.52);
      ctx.drawImage(art,x,0,w,h);
      ctx.restore();
      const fade=ctx.createLinearGradient(0,y+h*.9,0,height*.91);
      fade.addColorStop(0,'rgba(0,0,0,.34)');fade.addColorStop(1,'transparent');
      ctx.save();ctx.globalCompositeOperation='destination-in';ctx.fillStyle=fade;
      ctx.fillRect(0,0,width,height);ctx.restore();
    }
    this.ctx.save();
    if(this.rimColor){
      this.ctx.shadowColor=this.rimColor;
      this.ctx.shadowBlur=Math.max(2,h*.022);
      this.ctx.shadowOffsetY=-h*.01;
    }
    this.ctx.drawImage(art,x,y,w,h);
    this.ctx.restore();
  }
  async thumbnail(id,view='garage'){
    if(!VEHICLES.some(v=>v.id===id))throw new Error('Modelo desconocido.');
    return workshopThumb(id,view);
  }
  customize(patch){
    const model=this.modelData.get(this.selectedId);
    if(!model)return false;
    Object.assign(model.customization,patch);
    const saved=saveCustomization(this.selectedId,model.customization);
    this.draw();
    return saved;
  }
  // The fallback presents one fixed-angle view. It has no animation loop.
  update(){}
  orbit(){}
  async uploadWrap(){throw new Error('La textura UV requiere la vista 3D.');}
}
