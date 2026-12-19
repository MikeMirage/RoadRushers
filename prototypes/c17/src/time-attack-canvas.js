import { Color } from 'three';
import { SURFACES } from './config.js';
import { loadCustomization } from './vehicle-customization.js';
import { rallyTrim, drawRoundel } from './club-canvas-garage.js';
import { sampleGhost } from './ghost.js';
import { cameraView } from './camera-views.js';
import { TIME_ATTACK_GATES } from './time-attack-splits.js';
import { venueTerrain } from './time-attack-venue.js';

// A single baked map for WebViews without WebGL2. The track shares the
// actual road profile, surfaces and jump gaps with the driving simulation.
const tau=2*Math.PI;
function paintTrack(circuit,surface,timeAttack,weather){
  const terrain=venueTerrain(circuit,weather);
  const {ctx,span,center,palette,random,background,sunset,overcast}=terrain;
  const [, ,accent,team]=palette;
  ctx.lineJoin='round';ctx.lineCap='butt';
  const stroke=(path,width,color,dashes=[])=>{
    ctx.setLineDash(dashes);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(path);
  };
  for(const [from,to] of circuit.roadRanges()){
    const n=Math.ceil((to-from)*Math.min(circuit.length/.52,2300));
    const samples=[];
    for(let i=0;i<=n;i++){
      const u=from+(to-from)*i/n;
      samples.push({p:circuit.at(u),half:circuit.widthAt(u)*.5,key:circuit.surfaceAt(u,surface)});
    }
    function rail(side,offset=0){
      const path=new Path2D();
      for(const {p,half} of samples){
        const d=side*(half+offset);
        path.lineTo(p.x+d*p.normal.x,p.z+d*p.normal.z);
      }
      return path;
    }
    // A sunken gravel service path and a raised, painted inner kerb.
    for(const side of [-1,1]){
      const edge=rail(side),barrier=rail(side,1.48);
      stroke(edge,4.5,'#071c323f');stroke(edge,4.15,'#3c4554');
      stroke(edge,3.84,team);stroke(edge,2.55,'#6b7480');
      stroke(edge,2.42,'#263744');
      ctx.save();ctx.translate(.22,.31);stroke(barrier,.68,'#15243670');ctx.restore();
      stroke(barrier,.54,'#122034');stroke(barrier,.38,'#fff9d9');
      stroke(barrier,.39,accent,[4,4]);stroke(barrier,.42,'#0c17378c',[.12,1.88]);
      stroke(edge,1.53,'#951d26');stroke(edge,1.33,'#fffae9');
      stroke(edge,1.36,'#ee3d35',[1.95,1.95]);
      stroke(rail(side,.48),.09,'#fff9cac2');
    }
    // A single contiguous fill per material avoids seams in tight corners.
    for(let start=0,end;start<n;start=end){
      const key=samples[start].key;
      end=start+1;
      while(end<n&&samples[end].key===key)end++;
      const path=new Path2D();
      for(const sign of [-1,1]){
        for(let i=start;i<=end;i++){
          const {p,half}=samples[sign===1?start+end-i:i];
          path.lineTo(p.x+sign*p.normal.x*half,p.z+sign*p.normal.z*half);
        }
      }
      path.closePath();
      ctx.fillStyle=looseGround(key,terrain)==='sand'?'#cf9756':
        key==='asphalt'?(overcast?'#344453':'#505866'):SURFACES[key]?.color||'#a48368';
      ctx.fill(path);
    }
    // Rubber builds up along the two tyre lines. The darkening at the edge,
    // pale bevel and inset white stripe separate the road from the wall.
    for(const side of [-1,1]){
      const edge=rail(side),line=rail(side*.39);
      stroke(line,1.7,'#101b2f14');stroke(line,.84,'#15101e12');
      stroke(rail(side,-.42),.88,'#16233830');
      stroke(edge,.18,'#f7f8ef');stroke(rail(side,-.24),.085,'#f5faff7a');
    }
    ctx.setLineDash([]);
    for(const {p,half,key} of samples){
      const loose=looseGround(key,terrain);
      ctx.save();ctx.translate(p.x,p.z);ctx.rotate(-p.heading);
      for(let j=0;j<(loose?10:4);j++){
        const x=(random()-.5)*(half*2-.8),s=.055+random()*(loose?.19:.12);
        if(loose){
          ctx.fillStyle='#1c18294e';ctx.fillRect(x+.04,.06,s*1.25,s);
        }
        ctx.fillStyle=loose?'#fff4c57a':j%2?'#ebedff36':'#151c263b';
        ctx.fillRect(x,0,s*1.23,s);
      }
      if(loose){
        for(const side of [-1,1]){
          const wave=.5+.5*Math.sin(p.x*.74+p.z*.41+side);
          const size=loose==='sand'?.35+wave*.82+random()*.4:.17+random()**3*.94;
          ctx.fillStyle=loose==='sand'?'#ffce819b':'#e6c08949';
          ctx.fillRect(side*half-(side===1?size:0),-.15,size,.46+random()*.47);
          if(loose==='sand'){
            ctx.fillStyle='#8f583b66';ctx.fillRect(side*(half-size),-.08,.13,.55);
          }
        }
      }
      ctx.restore();
    }
  }
  dressCourse(circuit,terrain,timeAttack);
  // Broad sunlight and cool shadows cross road and foliage together.
  const light=ctx.createLinearGradient(center.x-span*.5,center.z-span*.22,center.x+span*.5,center.z+span*.22);
  for(let i=0;i<=24;i++)light.addColorStop(i/24,i%2?(sunset?'#ffae483c':'#ffe89714'):'#00163d1f');
  ctx.fillStyle=light;ctx.fillRect(center.x-span*.5,center.z-span*.5,span,span);
  return {image:ctx.canvas,span,center,background,desert:terrain.desert};
}

// All props live on the same bitmap as the road. Keep foliage clear of the
// closest section, which may be on the other side of a narrow hairpin.
function dressCourse(circuit,terrain,timeAttack){
  const {ctx,palette,random,forest,snow,coast,city,desert,sunset,overcast}=terrain;
  const [, ,accent,team]=palette,ink='#112338',white='#fff9e7';
  const pine=forest||snow||terrain.id==='ta-hairpin';
  const shade=overcast?'#09223937':'#06193458';
  const box=(x,z,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,z,w,h);};
  const oval=(x,z,w,h,c,a=0)=>{
    ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,z,w,h,a,0,tau);ctx.fill();
  };
  function tree(x,z,r){
    // Low-poly crowns, a bright rim facing the sun and shaded lower branches.
    ctx.save();ctx.translate(x,z);ctx.scale(r,r);
    oval(sunset?1.9:1,.96,sunset?2.35:1.62,.92,shade,sunset?.41:.72);
    oval(0,.09,.82,.73,'#0b301f60');
    const tint=pine?(snow?['#30546a','#508496','#cbdced','#ffffff']:['#0f4234','#226646','#43934f','#acd652']):
      ['#075040','#117751','#51ad48','#99d741'];
    const steps=pine?10:7,angle=random()*tau;
    for(let layer=0;layer<(pine?3:1);layer++){
      ctx.save();ctx.translate(-layer*.055,-layer*.085);
      const scale=1-layer*.265;
      ctx.scale(scale,scale);
      for(let j=0;j<steps;j++){
        const a=angle+j*tau/steps+layer*.3,size=.88+random()*.19;
        ctx.save();ctx.rotate(a);ctx.scale(1,size);
        ctx.fillStyle=tint[layer];ctx.beginPath();
        ctx.moveTo(0,-.09);ctx.lineTo(-.29,.48);ctx.lineTo(.03,1);
        ctx.lineTo(.23,.51);ctx.closePath();ctx.fill();
        ctx.fillStyle=tint[Math.sin(a)-Math.cos(a)>.06?3:layer+1];
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(.03,.98);ctx.lineTo(.215,.51);ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    oval(-.08,-.12,.15,.13,tint[3]);ctx.restore();
  }
  function rock(x,z,r){
    oval(x+r*.5,z+r*.5,r*1.12,r*.82,shade,.4);
    oval(x,z,r,r*.75,desert?'#9f5b39':'#5e665a');
    oval(x-.07*r,z-.18*r,.92*r,.66*r,desert?'#e3924a':'#878f80');
    oval(x-.24*r,z-.4*r,.57*r,.34*r,desert?'#ffca80':'#d4cbab');
  }
  function stand(){
    // Canopy behind two banks of fans. The local +x axis faces outwards.
    box(-.98,-3.3,3.25,7.35,shade);box(-1.32,-3.6,3.1,7.2,ink);
    for(let row=0;row<2;row++){
      const x=-1.23+row*.73;
      box(x,-3.46,.66,6.92,row?team:'#788da2');
      for(let j=0;j<10;j++){
        const z=-3.13+j*.69;
        if(random()<.13)continue;
        const shirt=[accent,white,'#fb6649','#20c8cd','#ffca3b'][Math.floor(random()*5)];
        oval(x+.34,z+.06,.29,.32,'#16223680');
        oval(x+.27,z,.24,.29,shirt);
        oval(x+.34,z,.16,.166,j%3?'#f8c487':'#985537');
      }
    }
    box(.1,-3.7,1.67,7.4,'#151f3569');box(.18,-3.7,1.6,7.4,white);
    box(.22,-3.7,.72,7.4,team);box(.95,-3.7,.82,7.4,'#ccdbdd');
    for(const z of [-3.48,-2.85,2.54,3.17])box(.2,z,1.55,.31,accent);
  }
  const count=Math.min(185,Math.ceil(circuit.length/5.55));
  for(let i=0;i<count;i++){
    const u=i/count;
    if(!circuit.hasRoad(u))continue;
    const p=circuit.at(u),half=circuit.widthAt(u)*.5;
    const bend=Math.abs(Math.sin(circuit.at(u+8/circuit.length).heading-p.heading));
    ctx.save();ctx.translate(p.x,p.z);ctx.rotate(-p.heading);
    if(i){
      ctx.beginPath();ctx.moveTo(-.73,-.25);ctx.lineTo(0,.24);ctx.lineTo(.73,-.25);
      ctx.strokeStyle='#17283c60';ctx.lineWidth=.36;ctx.stroke();
      ctx.strokeStyle=bend>.45?'#ffbf47':'#d8ff70cb';ctx.lineWidth=.21;ctx.stroke();
    }
    ctx.restore();
    for(const side of [-1,1]){
      const start=i<=2||i>=count-2;
      const seats=(side===1&&i===1)||(side===-1&&i===count-1);
      if(start&&!seats&&i!==2&&i!==count-2)continue;
      const t=circuit.at(u,side*(half+(seats?3.36:start?3.97:4.15+random()*3.85)));
      const nearest=circuit.nearest(t.x,t.z);
      if(nearest.distance<circuit.widthAt(nearest.progress)/2+(seats?3:3.7))continue;
      const size=1.53+random()*.64;
      if(seats||city){
        ctx.save();ctx.translate(t.x,t.z);
        if(seats){
          ctx.save();ctx.translate(sunset?3.6:2.3,2.1);ctx.rotate(-p.heading);
          box(-1.46,-3.65,3,7.3,'#06173a42');ctx.restore();
        }
        ctx.rotate(-p.heading);ctx.scale(side,1);
        if(seats||i%3===0)stand();
        else{
          box(-1,-1,3.5,4,shade);box(-1.28,-1.45,3.45,4,ink);
          box(-1.15,-1.35,3.15,3.78,'#51657d');box(-1.17,-1.37,.18,3.77,accent);
          box(.64,-1.1,1,1,'#adb6ca');box(.74,-1,.8,.8,'#3b5064');
        }
        ctx.restore();
      }else if((desert&&i%4)||(!coast&&!pine&&i%2)||i%7===2){
        rock(t.x,t.z,size*.66);rock(t.x-.96,t.z+.64,size*.31);
      }else tree(t.x,t.z,size);
    }
  }
  for(const u of timeAttack?TIME_ATTACK_GATES:[1]){
    const p=circuit.at(u%1),half=circuit.widthAt(u%1)*.5;
    ctx.save();ctx.translate(p.x,p.z);
    // The shadow of the overhead timing beam is visible without hiding a car.
    if(u===1){
      ctx.save();ctx.translate(sunset?3.8:2.1,2.65);ctx.rotate(-p.heading);
      box(-half-1.5,-.59,2*half+3,1.18,'#0814313f');
      box(-half-1.5,-.76,2*half+3,.12,'#08143136');
      for(let i=-2;i<=2;i++)box(i*.76-.24,-.9,.48,.35,'#08143151');
      ctx.restore();
    }
    ctx.rotate(-p.heading);
    if(u===1){
      box(-half,-.78,half*2,1.56,white);
      for(let i=0;i<20;i++)for(let j=0;j<2;j++){
        box(-half+i*half/10,j*.65-.65,half/10+.02,.66,(i+j)%2?ink:white);
      }
    }else{
      box(-half,-.24,half*2,.48,'#04e2fb36');
      for(let i=-half;i<half;i++)box(i,-.1,.48,.2,'#9affff');
    }
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);ctx.translate(half+.98,0);
      box(-.7,-.38,2.47,1.58,shade);box(-.75,-.72,1.7,1.44,ink);
      box(-.61,-.57,1.42,1.14,u===1?accent:'#52ebff');box(-.61,-.57,1.42,.18,white);
      box(-.47,-.26,.34,.54,ink);
      if(u===1){
        for(let i=0;i<3;i++)box(.99+i*.4,-.55,.4,1.1,i%2?white:team);
      }
      ctx.restore();
    }
    ctx.restore();
  }
  // Grid markings follow the centreline even on a curved start straight.
  for(let i=0;i<6;i++)for(const side of [-1,1]){
    const u=-(1.23+5.1*i+(side+1)*.25)/circuit.length;
    if(!circuit.closed||!circuit.hasRoad(u))continue;
    const p=circuit.at(u,side*Math.min(2.4,circuit.widthAt(u)*.23));
    ctx.save();ctx.translate(p.x,p.z);ctx.rotate(-p.heading);
    box(-1.25,0,2.5,.12,'#fffbe6ba');
    for(const sign of [-1,1])box(sign*1.2-.05,-.76,.1,.78,'#fffbe6ba');
    ctx.restore();
  }
}

// Sahara uses asphalt handling with sand artwork in both rendering paths.
const dustColors={
  sand:['#ffebbc','#fffcdf','#a7643a'],
  dirt:['#ffc787','#ffebb5','#743927'],
  gravel:['#eee1c7','#fff8e7','#555356'],
  mud:['#b48a5b','#e0b57e','#422c27'],
};
function looseGround(key,terrain){
  if(terrain.desert&&key==='asphalt')return 'sand';
  return Object.hasOwn(dustColors,key)?key:null;
}

// Fixed storage, in world metres. Each pair is emitted from the two rear
// contact patches, independent of steering angle, slip and screen refresh.
class WheelSpray {
  constructor(){
    this.pool=Array.from({length:28},()=>({life:0}));
    this.reset();
  }
  reset(){
    this.next=this.delay=0;
    for(const p of this.pool)p.life=0;
  }
  update(ctx,dt,car,id,ground,running){
    const speed=car.speed||0;
    const emitting=running&&dt>0&&ground&&speed>1.2&&car.grounded!==false&&car.roadSupported!==false;
    if(!emitting)this.delay=0;
    else if((this.delay-=dt)<=0){
      const power=Math.min(1,speed/18);
      this.delay+=1/(10+16*power);
      const sin=Math.sin(car.heading),cos=Math.cos(car.heading);
      const rear=id==='bambino'?1.36:id==='borough'?1.47:id==='kafer'?1.59:1.7;
      for(let side=-1;side<=1;side+=2){
        const p=this.pool[this.next];
        this.next=(this.next+1)%this.pool.length;
        const spread=side*(.69+power*(1.06+Math.random()*1.05));
        const back=1.3+Math.random()*2.1;
        p.x=car.x+cos*side*.95-sin*rear;
        p.z=car.z-sin*side*.95-cos*rear;
        p.vx=cos*spread-sin*back;p.vz=-sin*spread-cos*back;
        p.max=p.life=.24+power*.14+Math.random()*.11;
        p.size=.16+power*.21+Math.random()*.09;
        p.colors=dustColors[ground];
      }
    }
    ctx.save();
    for(const p of this.pool){
      if(p.life<=0)continue;
      p.life-=dt;
      if(p.life<=0)continue;
      p.x+=p.vx*dt;p.z+=p.vz*dt;
      const fade=p.life/p.max,r=p.size*(2.9-2.16*fade);
      // Light expanding cloud over a darker contact patch and kicked pebbles.
      ctx.globalAlpha=fade*.16;
      ctx.fillStyle=p.colors[2];ctx.beginPath();ctx.ellipse(p.x+.08,p.z+.1,r,r*.77,0,0,tau);ctx.fill();
      ctx.globalAlpha=fade*.81;
      ctx.fillStyle=p.colors[0];ctx.beginPath();ctx.arc(p.x,p.z,r,0,tau);ctx.fill();
      ctx.globalAlpha=fade*.62;ctx.fillStyle=p.colors[1];
      ctx.beginPath();ctx.arc(p.x-r*.42,p.z-r*.34,r*.53,0,tau);ctx.fill();
      ctx.globalAlpha=fade;
      ctx.fillRect(p.x-p.vx*r*.47,p.z-p.vz*r*.42,.15,.13);
      ctx.fillStyle=p.colors[2];ctx.fillRect(p.x+p.vx*r*.39,p.z+p.vz*r*.4,.135,.16);
    }
    ctx.restore();
  }
}

// Road sprites are painted in local coordinates with +z pointing forward.
// Keep the same camera footprint and make silhouettes distinct at thumb size.
function drawCar(ctx,pose,body,id,ghost=false,wrap='none'){
  ctx.save();ctx.translate(pose.x,pose.z);ctx.rotate(-pose.heading);
  if(ghost)ctx.globalAlpha=.5;
  const kit=rallyTrim[id],truck=id==='coda',round=id==='kafer'||id==='bambino';
  const custom=wrap!=='none';
  if(id==='bambino')ctx.scale(.92,.8);
  else if(id==='borough')ctx.scale(.96,.87);
  else if(id==='kafer')ctx.scale(.95,.94);
  const part=(x,z,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,z,w,h);};
  const panel=(x,z,w,h,r,color)=>{
    ctx.beginPath();
    ctx.moveTo(x+r,z);ctx.lineTo(x+w-r,z);ctx.quadraticCurveTo(x+w,z,x+w,z+r);
    ctx.lineTo(x+w,z+h-r);ctx.quadraticCurveTo(x+w,z+h,x+w-r,z+h);
    ctx.lineTo(x+r,z+h);ctx.quadraticCurveTo(x,z+h,x,z+h-r);
    ctx.lineTo(x,z+r);ctx.quadraticCurveTo(x,z,x+r,z);
    ctx.fillStyle=color;ctx.fill();
  };
  const curve=round?.7:truck?.2:.32;
  panel(-.87,-1.69,2.2,4.05,curve,'#00052a70');
  for(const side of [-1,1]){
    for(const axle of [-1,1]){
      const x=side*.97-.2;
      part(x,axle*1.26-.46,.4,.94,'#070f1e');
      part(x+.055,axle*1.26-.34,.29,.68,'#22283a');
      if(kit)part(x,axle*1.26-.5,.4,.12,'#f13b28');
    }
  }
  panel(-1.02,-2.07,2.04,4.14,curve,'#11182b');
  panel(-.95,-1.98,1.9,3.92,curve,body);
  const stripe=custom?'#192b39':id==='borough'?'#fff6d9':kit?.accent;
  if(stripe){
    if(id==='borough'||custom){
      for(const x of [-.41,.41])part(x-.083,.96,.166,.88,stripe);
    }else{
      part(kit.offset-.24,.92,.076,.91,'#fff6d9');part(kit.offset-.14,.92,.28,.91,stripe);
    }
  }
  for(const side of [-1,1]){
    const x=side*.88-.09;
    part(x,-1.5,.18,3,side<0?'#10172744':'#ffffff60');
    part(side*.95-.13,.47,.26,.22,'#111b2b');
    part(side*.69-.2,-1.95,.4,.24,pose.braking?'#ff9287':'#b51d31');
  }
  part(-.64,1.85,1.28,.13,'#152736');
  for(const side of [-1,1])part(side*.63-.18,1.61,.36,.22,'#f2ffff');
  if(kit){
    const n=kit.pods;
    part(-.54,1.66,1.08,.27,'#182538');
    for(let i=0;i<n;i++)part((i-(n-1)/2)*.27-.1,1.75,.2,.29,kit.lamp);
  }
  const cabinZ=truck?-.44:-.72;
  panel(-.8,truck?-1.83:-1.51,1.6,truck?2.99:2.67,round?.55:.22,'#19283b');
  if(truck){
    for(const x of [-.52,-.27,0,.27,.52])part(x-.047,-1.69,.094,.94,'#334151');
    if(!ghost){
      for(const [r,color] of [[.435,'#101727'],[.26,'#fff6d9'],[.166,'#213343']]){
        ctx.beginPath();ctx.arc(0,-1.25,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
      }
      ctx.beginPath();ctx.moveTo(-.37,-1.57);ctx.lineTo(.37,-.93);
      ctx.moveTo(-.37,-.93);ctx.lineTo(.37,-1.57);
      ctx.strokeStyle='#f52f23';ctx.lineWidth=.05;ctx.stroke();
    }
    part(-.79,-.64,1.58,.105,'#abbac5');
  }else part(-.56,-1.31,1.12,.14,'#839aae');
  part(-.67,.84,1.34,.13,'#baddec');
  const roof=id==='borough'?'#fff6d9':id==='bambino'?'#242f38':body;
  panel(-.74,cabinZ,1.48,.53-cabinZ,round?.38:.16,roof);
  part(-.57,cabinZ+.062,1.14,.089,'#ffffff60');
  if(kit&&!custom){
    part(-.63,.47,1.26,.14,kit.accent);
    if(!ghost)drawRoundel(ctx,kit.no,0,.5*(cabinZ+.52),.436);
  }
  ctx.restore();
}

export class CanvasTimeTrial {
  constructor(container){
    this.flat=true;
    this.spray=new WheelSpray();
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
    const finish=loadCustomization(vehicle);
    this.carId=vehicle.id;
    this.clubPaint=finish.color;this.clubWrap=finish.wrap;
  }
  build(circuit,surface='track',weather='clear'){
    // The app prepares a hidden circuit while on the home screen. Defer its
    // bitmap until it is actually drawn and release the previous 2048² map.
    if(this.course)this.course.image.width=1;
    this.circuit=circuit;this.surface=surface;this.weather=weather;this.course=null;
    this.spray.reset();
  }
  setConditions(surface,weather){
    if(this.surface!==surface||this.weather!==weather)this.build(this.circuit,surface,weather);
  }
  setRivals(race){this.race=race;}
  setGhost(enabled){if(!enabled)this.pace=null;}
  resetDrivingEffects(){this.pace=null;this.spray.reset();}
  update(dt,drive,mode,running,animate,alpha=1){
    if(!this.circuit)return;
    this.course??=paintTrack(this.circuit,this.surface,this.cameraRig.timeAttack,this.weather);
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
    if(!this.reduced.matches){
      const ground=running?looseGround(this.circuit.surfaceAt(drive.progress,this.surface),this.course):null;
      this.spray.update(ctx,animate===false?0:Math.min(dt,.05),drive,this.carId,ground,running);
    }else this.spray.reset();
    if(this.race){
      const viewRange=Math.hypot(w,h)/scale;
      for(const rival of this.race.rivals){
        const pose=rival.drive.interpolated(alpha);
        if(Math.abs(pose.x-drive.x)>viewRange||Math.abs(pose.z-drive.z)>viewRange)continue;
        drawCar(ctx,pose,rival.color,rival.drive.vehicle.id,this.race.interaction==='ghost');
      }
      // The pointer stays aligned to the player even among identical cars.
      ctx.save();ctx.translate(drive.x,drive.z);ctx.rotate(-drive.heading);
      ctx.beginPath();ctx.moveTo(-.55,-3.48);ctx.lineTo(.55,-3.48);ctx.lineTo(0,-2.65);ctx.closePath();
      ctx.strokeStyle='#071224';ctx.lineWidth=.22;ctx.stroke();ctx.fillStyle='#cefa54';ctx.fill();ctx.restore();
    }else if(this.pace)drawCar(ctx,this.pace,'#48e9ff',this.carId,true);
    const body=this.cameraRig.timeAttack?'#'+this.vehicleModel.materials.paint.color.getHexString():this.clubPaint;
    drawCar(ctx,drive,body,this.carId,false,this.cameraRig.timeAttack?'none':this.clubWrap);
    ctx.restore();
  }
}
