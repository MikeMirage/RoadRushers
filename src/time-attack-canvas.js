import { Color } from 'three';
import { SURFACES } from './config.js';
import { loadCustomization } from './vehicle-customization.js';
import { sampleGhost } from './ghost.js';
import { cameraView } from './camera-views.js';
import { TIME_ATTACK_GATES } from './time-attack-splits.js';
import { venueTerrain } from './time-attack-venue.js';

// A single baked map for WebViews without WebGL2. The track shares the
// actual road profile, surfaces and jump gaps with the driving simulation.
function paintTrack(circuit,surface,timeAttack) {
  const {ctx,span,center,palette,random,forest}=venueTerrain(circuit);
  ctx.lineJoin='round';ctx.lineCap='butt';
  for(const [from,to] of circuit.roadRanges()){
    const n=Math.ceil((to-from)*circuit.length/.65);
    const edges=[[],[]];
    for(let i=0;i<=n;i++){
      const u=from+(to-from)*i/n, p=circuit.at(u),h=circuit.widthAt(u)/2;
      for(const side of [0,1]){
        const offset=side?h:-h;
        edges[side].push([p.x+offset*p.normal.x,p.z+offset*p.normal.z]);
      }
    }
    const road=new Path2D();
    for(const edge of edges){
      const kerb=new Path2D();
      for(const [x,z] of edge)kerb.lineTo(x,z);
      ctx.setLineDash([]);ctx.lineWidth=1.6;ctx.strokeStyle='#131f35';ctx.stroke(kerb);
      ctx.lineWidth=1.2;ctx.strokeStyle='#fffcf2';ctx.stroke(kerb);
      ctx.setLineDash([2,2]);ctx.strokeStyle='#e94832';ctx.stroke(kerb);
    }
    for(const [x,z] of edges[0])road.lineTo(x,z);
    for(const [x,z] of edges[1].reverse())road.lineTo(x,z);
    road.closePath();ctx.setLineDash([]);
    ctx.lineWidth=.28;ctx.strokeStyle='#efefdc';ctx.stroke(road);
    ctx.fillStyle='#383f50';ctx.fill(road);
  }
  const step=Math.max(.38,circuit.length/2400);
  for(let i=0;i<circuit.length;i+=step){
    const u=i/circuit.length;
    if(!circuit.hasRoad(u))continue;
    const p=circuit.at(u),half=circuit.widthAt(u)*.5;
    ctx.save();ctx.translate(p.x,p.z);ctx.rotate(-p.heading);
    const key=circuit.surfaceAt(u,surface);
    if(key!=='asphalt'){
      ctx.fillStyle=SURFACES[key]?.color||'#91725c';ctx.fillRect(-half+.15,-step*.7,2*half-.3,step*1.4);
    }
    ctx.fillStyle='#d4deff19';for(let j=0;j<4;j++)ctx.fillRect((random()-.5)*half*1.88,0,.15,.14);
    ctx.fillStyle='#0c132332';for(const x of [-2.9,2.9])ctx.fillRect(x-.45,0,.9,step+.05);
    ctx.restore();
  }
  const count=Math.min(170,Math.ceil(circuit.length/5.8));
  for(let i=0;i<count;i++){
    if(!circuit.hasRoad(i/count))continue;
    const p=circuit.at(i/count),half=circuit.widthAt(i/count)*.5;
    ctx.save();ctx.translate(p.x,p.z);ctx.rotate(-p.heading);
    ctx.beginPath();ctx.moveTo(-.75,-.2);ctx.lineTo(0,.22);ctx.lineTo(.75,-.2);
    ctx.strokeStyle='#d5ff6dab';ctx.lineWidth=.23;ctx.stroke();ctx.restore();
    for(const side of [-1,1]){
      const t=circuit.at(i/count,side*(half+3.2+random()*5.1));
      if(circuit.nearest(t.x,t.z).distance<half+2.3)continue;
      ctx.save();ctx.translate(t.x,t.z);
      ctx.fillStyle='#05183138';ctx.beginPath();ctx.ellipse(.85,1,2.3,1.65,.68,0,Math.PI*2);ctx.fill();
      ctx.rotate(random()*3);
      for(let j=0;j<7;j++){
        ctx.rotate(Math.PI*2/7);
        ctx.fillStyle=forest?['#18583e','#277751','#3b8d4a'][j%3]:['#187863','#219750','#73bc54'][j%3];
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-.52,1.18);ctx.lineTo(.1,2.24);ctx.lineTo(.43,1.1);ctx.fill();
      }
      ctx.restore();
    }
  }
  for(const u of timeAttack?TIME_ATTACK_GATES:[1]){
    const p=circuit.at(u%1),half=circuit.widthAt(u%1)*.5;
    ctx.save();ctx.translate(p.x,p.z);ctx.rotate(-p.heading);
    if(u===1){
      for(let i=0;i<20;i++)for(let j=0;j<2;j++){
        ctx.fillStyle=(i+j)%2?'#101729':'white';ctx.fillRect(-half+i*half/10,j*.65-.65,half/10+.02,.66);
      }
    }else{
      ctx.fillStyle='#7aeeff';for(let i=-half;i<half;i++)ctx.fillRect(i,-.1,.48,.2);
    }
    ctx.restore();
  }
  return {image:ctx.canvas,span,center,background:forest?'#386a51':palette[1]};
}

function drawCar(ctx,pose,body,ghost=false){
  ctx.save();ctx.translate(pose.x,pose.z);ctx.rotate(-pose.heading);
  if(ghost)ctx.globalAlpha=.5;
  const part=(x,z,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,z,w,h);};
  part(-.87,-1.69,2.2,4.05,'#00052a70');
  for(const side of [-1,1])for(const axle of [-1,1])part(side*.97-.2,axle*1.26-.46,.4,.94,'#070f1e');
  part(-1.02,-2.07,2.04,4.14,'#11182b');part(-.95,-1.98,1.9,3.92,body);
  part(-.79,-1.78,1.58,1.24,'#282c42');part(-.8,.28,1.6,.82,'#14273f');
  part(-.77,.84,1.5,.12,'#baddec');part(-.78,-.51,1.56,1.07,'#ffffff32');
  part(-.89,1.72,1.78,.18,'#f2ffff');part(-.87,1.99,1.74,.12,'#152736');
  for(const side of [-1,1])part(side*.68-.2,-1.97,.4,.24,pose.braking?'#ff9287':'#b51d31');
  ctx.restore();
}

export class CanvasTimeTrial {
  constructor(container){
    this.flat=true;
    this.cameraRig={};
    const canvas=document.createElement('canvas');
    canvas.setAttribute('aria-label','Circuito en vista cenital');
    canvas.style.cssText='width:100%;height:100%;display:block';
    this.ctx=canvas.getContext('2d',{alpha:false});
    if(!this.ctx)throw new Error('No hay un lienzo de dibujo disponible.');
    container.append(canvas);
    let ratio=1;
    this.renderer={domElement:canvas,capabilities:{maxSamples:0},info:{render:{calls:0,triangles:0}},shadowMap:{},
      getPixelRatio:()=>ratio,setPixelRatio:r=>{ratio=r;}};
    this.ghost={update:(lap,time,active)=>{this.pace=active?sampleGhost(lap,time):null;}};
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)');
  }
  setVehicle(vehicle){
    this.vehicleModel={materials:{paint:{color:new Color(vehicle.color||'#eda638')}}};
    this.clubPaint=loadCustomization(vehicle).color;
  }
  build(circuit,surface='track',weather='clear'){
    // The app prepares a hidden circuit while on the home screen. Defer its
    // bitmap until it is actually drawn and release the previous 2048² map.
    if(this.course)this.course.image.width=1;
    this.circuit=circuit;this.surface=surface;this.weather=weather;this.course=null;
  }
  setConditions(surface,weather){
    if(this.surface!==surface)this.build(this.circuit,surface,weather);
    else this.weather=weather;
  }
  setRivals(race){this.race=race;}
  setGhost(enabled){if(!enabled)this.pace=null;}
  resetDrivingEffects(){this.pace=null;}
  update(dt,drive,mode,running,animate,alpha=1){
    if(!this.circuit)return;
    this.course??=paintTrack(this.circuit,this.surface,this.cameraRig.timeAttack);
    const {image,span,center,background}=this.course,ctx=this.ctx,canvas=ctx.canvas;
    const ratio=Math.min(1.75,this.renderer.getPixelRatio());
    const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    const follow=mode.startsWith('chase')&&!this.reduced.matches;
    const turn=this.circuit.at(drive.progress+3/this.circuit.length).heading;
    const delta=turn-(this.heading??turn);
    this.heading=this.cameraReady?this.heading+Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-6*dt)):turn;
    this.cameraReady=true;
    const scale=Math.min(w/24,h/30)*(follow?(mode==='chase'?1.18:1):cameraView(mode).zoom*.83);
    ctx.fillStyle=background;ctx.fillRect(0,0,w,h);ctx.save();
    ctx.translate(w/2,h*(follow?.6:.5));ctx.scale(scale,scale);
    if(follow)ctx.rotate(Math.PI+this.heading);
    ctx.translate(-drive.x,-drive.z);
    ctx.drawImage(image,center.x-span/2,center.z-span/2,span,span);
    if(this.race){
      const viewRange=Math.hypot(w,h)/scale;
      for(const rival of this.race.rivals){
        const pose=rival.drive.interpolated(alpha);
        if(Math.abs(pose.x-drive.x)>viewRange||Math.abs(pose.z-drive.z)>viewRange)continue;
        drawCar(ctx,pose,rival.color,this.race.interaction==='ghost');
      }
      // The pointer stays aligned to the player even among identical cars.
      ctx.save();ctx.translate(drive.x,drive.z);ctx.rotate(-drive.heading);
      ctx.beginPath();ctx.moveTo(-.55,-3.48);ctx.lineTo(.55,-3.48);ctx.lineTo(0,-2.65);ctx.closePath();
      ctx.strokeStyle='#071224';ctx.lineWidth=.22;ctx.stroke();ctx.fillStyle='#cefa54';ctx.fill();ctx.restore();
    }else if(this.pace)drawCar(ctx,this.pace,'#48e9ff',true);
    const body=this.cameraRig.timeAttack?'#'+this.vehicleModel.materials.paint.color.getHexString():this.clubPaint;
    drawCar(ctx,drive,body);
    ctx.restore();
  }
}
