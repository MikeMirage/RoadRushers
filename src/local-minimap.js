import {cameraView} from './camera-views.js';
import {forestSites,forkOffset} from './sweden-stage.js';

// Three times the vertical span of the 45° overhead camera at the focus plane.
// A mild perspective leaves more room for the next turn on chase cameras.
export function mapView(world,mode,drive){
  const camera=world.camera, aspect=camera?.aspect||world.renderer?.domElement?.width/world.renderer?.domElement?.height||1;
  const zoom=cameraView(mode).zoom;
  const span=3*2*Math.hypot(24,48,24)*Math.tan(Math.PI/8)*Math.max(1,1/Math.sqrt(Math.max(.3,aspect)))/zoom;
  const chase=mode.startsWith('chase')&&!(world.flat&&world.reduced?.matches);
  let heading=drive.heading;
  if(world.flat){
    heading=chase?world.heading??drive.heading:Math.PI;
    if(mode==='helicopter'&&world.flight&&!world.reduced?.matches){
      const {position,look,bank}=world.flight;
      heading=Math.atan2(look.x-position.x,look.z-position.z)+bank;
    }
  }else if(world.cameraReady&&camera){
    // Camera right in the ground plane, including the actual camera lag in a slide.
    const m=camera.matrixWorld.elements;
    heading=Math.atan2(m[2],-m[0]);
  }
  const sin=Math.sin(heading),cos=Math.cos(heading);
  const y0=chase?235:165;
  // At the top edge the projected road recedes. Compensate so the
  // forward distance still covers roughly 70% of the three-view span.
  const scale=(chase?454:330)/span;
  function project(p){
    const x=p.x-drive.x,z=p.z-drive.z;
    const depth=(sin*x+cos*z)*scale;
    const k=chase?1/Math.max(.75,1+depth*.00155):1;
    return [180+(sin*z-cos*x)*scale*k,y0-depth*k];
  }
  return {project,span,heading,y0};
}

// Reject distant chunks before projecting. Adjacent chunks share an endpoint.
function chunks(points){
  const blocks=[];
  for(let i=0;i<points.length-1;i+=48){
    const part=points.slice(i,i+49),xs=part.map(p=>p.x),zs=part.map(p=>p.z);
    blocks.push({part,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});
  }
  return blocks;
}
export function prepareMap(circuit){
  const forks=[],bridges=[];
  if(circuit.config.sweden)for(const fork of forestSites(circuit).forks){
    const points=[];
    for(let m=fork.from;m<fork.to;m+=2)points.push(circuit.at(m/circuit.length,forkOffset(fork,m)));
    points.push(circuit.at(fork.to/circuit.length));
    forks.push(...chunks(points));
  }
  for(const crossing of circuit.layout?.crossings||[]){
    const half=(circuit.config.width||10)*1.3/circuit.length;
    bridges.push(...chunks(Array.from({length:15},(_,i)=>circuit.at(crossing.upperProgress+half*(i/7-1)))));
  }
  return {route:chunks(circuit.samples),forks,bridges,start:circuit.at(0),end:circuit.config.pointToPoint?circuit.at(1):null};
}
export function renderMap(ctx,map,world,mode,drive,rivals,ghost){
  const {project,span,y0}=mapView(world,mode,drive);
  ctx.clearRect(0,0,360,330);
  ctx.save();
  ctx.lineJoin='round';ctx.lineCap='round';
  const road=(blocks,width,color)=>{
    ctx.beginPath();
    for(const {part,x0,x1,z0,z1} of blocks){
      if(x0>drive.x+2*span||x1<drive.x-2*span||z0>drive.z+2*span||z1<drive.z-2*span)continue;
      ctx.moveTo(...project(part[0]));
      for(let i=1;i<part.length;i++)ctx.lineTo(...project(part[i]));
    }
    ctx.lineWidth=width+5;ctx.strokeStyle='#07132188';ctx.stroke();
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  };
  road(map.route,17,'#eef6ff');
  if(map.forks.length)road(map.forks,12,'#75edce');
  if(map.bridges.length)road(map.bridges,17,'#eef6ff');
  const occupied=[[180,y0,21]];
  const dot=(p,r,color,traffic=false)=>{
    let [x,y]=project(p);
    if(x<0||x>360||y<0||y>330)return;
    if(traffic){
      // Separate tightly packed markers without swapping sides or hiding the player.
      const dx=x-180,dy=y===y0&&x===180?-1:y-y0,length=Math.hypot(dx,dy);
      for(let i=0;i<6&&occupied.some(([a,b,size])=>(x-a)**2+(y-b)**2<(r+size+2)**2);i++){
        x+=dx/length*5;y+=dy/length*5;
      }
      occupied.push([x,y,r]);
    }
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
    ctx.lineWidth=4;ctx.strokeStyle='#061224';ctx.stroke();
  };
  dot(map.start,8,'#fff');
  if(map.end)dot(map.end,13,'#ff524c');
  for(const rival of rivals||[]){
    const pose=rival.replayPose??rival.livePose??rival.drive;
    if(!pose.offStage)dot(pose,12,'#ff9565',true);
  }
  if(ghost)dot(ghost,14,'#54efff',true);
  dot(drive,19,'#cbff43');
  ctx.restore();
}
