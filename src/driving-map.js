import {forestSites,forkOffset} from './sweden-stage.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const wrap=(x,n)=>((x%n)+n)%n;

// Sample by distance. Separate consecutive bends at an inflection or a straight,
// ignoring small steering corrections. Do this once, never during rendering.
export function previewRoute(circuit){
  const {length,closed,samples}=circuit;
  const count=Math.max(2,Math.min(samples.length-1,Math.ceil(length/3))),step=length/count;
  const points=Array.from({length:count+1},(_,i)=>{
    const u=i/count*(samples.length-1),j=Math.floor(u);
    const a=samples[j],b=samples[j+1]??a;
    return {x:a.x+(b.x-a.x)*(u-j),z:a.z+(b.z-a.z)*(u-j)};
  });
  const turns=[];
  let sign=0,arc=0,end=0,heading;
  function finish(){
    if(arc>.29)turns.push(end);
    arc=0;
  }
  for(let i=1;i<=count;i++){
    const a=points[i-1],b=points[i],next=Math.atan2(b.x-a.x,b.z-a.z);
    const delta=next-(heading??next);
    heading=next;
    const bend=Math.atan2(Math.sin(delta),Math.cos(delta));
    if(Math.abs(bend)<.012)continue;
    if(sign!==Math.sign(bend)||i*step-end>15)finish();
    sign=Math.sign(bend);arc+=Math.abs(bend);end=i*step;
  }
  finish();
  // Interpolate the horizon from the second exit to the third. Passing an
  // exit must not cause a zoom jump, including at the lap boundary.
  const exits=closed&&turns.length
    ?[turns.at(-1)-length,...turns,...turns.map(m=>m+length),...turns.map(m=>m+2*length)]
    :[0,...turns,length];
  function range(m){
    let i=1;
    while(i<exits.length-1&&exits[i]<m)i++;
    const t=clamp((m-exits[i-1])/Math.max(1,exits[i]-exits[i-1]),0,1);
    const a=exits[i+1]??length,b=exits[i+2]??a;
    return Math.min(length*.92,clamp(a+(b-a)*t-m+24,110,650));
  }
  const forks=circuit.config.sweden?forestSites(circuit).forks.map(fork=>{
    const path=[];
    for(let m=fork.from;m<=fork.to;m+=2)path.push(circuit.at(m/length,forkOffset(fork,m)));
    return {...fork,path};
  }):[];
  const bridges=(circuit.layout?.crossings??[]).map(({upperProgress})=>({
    m:upperProgress*length,a:circuit.at(upperProgress-8/length),b:circuit.at(upperProgress+8/length)
  }));
  return {length,closed,points,step,count,range,forks,bridges};
}

// The camera's screen-right axis works even looking straight down, where
// projecting its viewing direction on the ground would be unstable.
export function mapAxes(world){
  const matrix=world.camera?.matrixWorld?.elements;
  if(matrix){
    const norm=Math.hypot(matrix[0],matrix[2])||1;
    return [matrix[0]/norm,matrix[2]/norm];
  }
  const angle=world.mapRotation??0;
  return [Math.cos(angle),-Math.sin(angle)];
}

export function mapView(route,car,axes){
  const {length,closed,step,points,count}=route;
  const m=clamp(car.progress,0,1)*length,range=route.range(m);
  const ahead=closed?range:Math.min(length-m,range);
  const behind=Math.min(closed?length-range:m,range*.16+Math.max(0,range-ahead)*.55);
  const [rx,rz]=axes;
  let left=0,right=0,top=0,bottom=0;
  const project=(px,pz)=>{
    const x=px-car.x,z=pz-car.z;
    const depth=rx*z-rz*x;
    const k=1/(1-.36*clamp(depth/range,-1,1));
    return [(rx*x+rz*z)*k,depth*.68*k];
  };
  const path=[];
  // Interpolate both ends continuously so fitting the visible geometry
  // doesn't move the player by a pixel each time a sample enters the map.
  function sample(d){
    const u=closed?wrap((m+d)/step,count):clamp((m+d)/step,0,count);
    const i=Math.min(count-1,Math.floor(u)),a=points[i],b=points[i+1];
    const [x,y]=project(a.x+(b.x-a.x)*(u-i),a.z+(b.z-a.z)*(u-i));
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    path.push({x,y,d});
  }
  for(let i=Math.ceil(behind/step);i>0;i--)sample(-Math.min(i*step,behind));
  sample(0);
  for(let i=1;i<=Math.ceil(ahead/step);i++)sample(Math.min(i*step,ahead));
  const scale=Math.min(1.6,150/Math.max(1,right-left),101/Math.max(1,bottom-top));
  const cx=90-(left+right)*scale/2,cy=62.5-(top+bottom)*scale/2;
  const screen=p=>{
    const [x,y]=project(p.x,p.z);
    return [cx+x*scale,cy+y*scale];
  };
  return {path,m,ahead,behind,cx,cy,scale,screen,angle:Math.atan2(rx*Math.sin(car.heading)+rz*Math.cos(car.heading),rz*Math.sin(car.heading)-rx*Math.cos(car.heading))};
}

export function paintDrivingMap(canvas,route,car,world,rivals,ghost){
  const ctx=canvas.getContext('2d');
  const {path,m,ahead,behind,cx,cy,scale,screen,angle}=mapView(route,car,mapAxes(world));
  const {length,closed,points,forks}=route;
  ctx.save();
  ctx.setTransform(canvas.width/180,0,0,canvas.height/125,0,0);
  ctx.clearRect(0,0,180,125);
  ctx.lineJoin=ctx.lineCap='round';
  // Fade by travelled distance, not screen Y, so a hairpin returning toward
  // the bottom remains readable. Keep the end of a stage fully visible.
  const finish=!closed&&m+ahead>=length-.01;
  const line=(from,to,fade=false)=>{
    if(to<=from)return;
    const a=path[from],b=path[to];
    ctx.beginPath();
    for(let i=from;i<=to;i++)ctx.lineTo(cx+path[i].x*scale,cy+path[i].y*scale);
    function ink(color){
      if(!fade)return color;
      const gradient=ctx.createLinearGradient(cx+a.x*scale,cy+a.y*scale,cx+b.x*scale,cy+b.y*scale);
      gradient.addColorStop(from===0?0:1,color.slice(0,7)+'00');
      gradient.addColorStop(from===0?1:0,color);
      return gradient;
    }
    ctx.strokeStyle=ink('#07132aaf');ctx.lineWidth=5.3;ctx.stroke();
    ctx.strokeStyle=ink('#f5fbff');ctx.lineWidth=3.3;ctx.stroke();
  };
  const start=path.findIndex(p=>p.d>=0);
  const last=path.length-1,tail=finish?0:Math.min(12,Math.floor((last-start)*.14));
  ctx.globalAlpha=.6;line(0,start,true);ctx.globalAlpha=1;
  line(start,last-tail);
  line(last-tail,last,true);
  for(const bridge of route.bridges){
    const d=closed?wrap(bridge.m-m+behind,length)-behind:bridge.m-m;
    if(d < -behind || d > ahead)continue;
    ctx.beginPath();ctx.moveTo(...screen(bridge.a));ctx.lineTo(...screen(bridge.b));
    ctx.strokeStyle='#07132a';ctx.lineWidth=6;ctx.stroke();
    ctx.strokeStyle='#fff';ctx.lineWidth=3.3;ctx.stroke();
  }
  for(const fork of forks){
    const offset=closed?Math.round((m-fork.from)/length)*length:0;
    if(fork.to+offset<m-behind||fork.from+offset>m+ahead)continue;
    ctx.beginPath();
    for(let i=0;i<fork.path.length;i++){
      const d=fork.from+offset+2*i-m;
      if(d>=-behind&&d<=ahead)ctx.lineTo(...screen(fork.path[i]));
    }
    ctx.strokeStyle='#cbff43';ctx.lineWidth=2;ctx.stroke();
  }
  function dot(point,r,color){
    const [x,y]=screen(point);
    if(x<r||x>180-r||y<r||y>125-r)return;
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle=color;ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#071321';ctx.stroke();
  }
  if(finish)dot(points.at(-1),4,'#ff7048');
  if(m<=behind||closed&&length-m<=ahead)dot(points[0],3,'#fff');
  for(const r of rivals||[]){
    const pose=r.replayPose??r.livePose??r.drive;
    if(!pose.offStage)dot(pose,3.4,'#ff8957');
  }
  if(ghost)dot(ghost,4,'#54efff');
  ctx.translate(cx,cy);ctx.rotate(angle);
  ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(7,7);ctx.lineTo(0,4);ctx.lineTo(-7,7);ctx.closePath();
  ctx.lineWidth=3;ctx.strokeStyle='#08152d';ctx.stroke();ctx.fillStyle='#ceff39';ctx.fill();
  ctx.restore();
}
