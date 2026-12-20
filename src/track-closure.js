import { compileLayout, samplePiece, MAX_TRACK_PIECES } from './track-pieces.js';

const tau=2*Math.PI,mod=a=>((a%tau)+tau)%tau;
const turn=(from,to,sign)=>mod(sign*(to-from));
const center=(p,sign,r)=>({x:p.z-sign*r*Math.sin(p.heading),y:p.x+sign*r*Math.cos(p.heading)});

// Forward-only, tangent circle/line routes between the end connector and the start.
function routes(end,r,goal){
  const paths=[];
  const gap=Math.hypot(end.x-goal.x,end.z-goal.z);
  const aligned=Math.abs(Math.sin((end.heading-goal.heading)/2))<1e-8;
  if(gap<1e-6&&aligned)paths.push([]);
  if(gap>=2&&aligned&&Math.abs(turn(end.heading,Math.atan2(goal.x-end.x,goal.z-end.z),1)-Math.PI)>Math.PI-1e-8)paths.push([{length:gap}]);
  if(gap<1e-6&&aligned)for(const sign of [1,-1])paths.push([{turn:sign,angle:tau}]);
  for(const a of [1,-1])for(const b of [1,-1]){
    const c=center(end,a,r),d=center(goal,b,r),dx=d.x-c.x,dy=d.y-c.y,distance=Math.hypot(dx,dy),offset=(a-b)*r;
    if(distance<1e-8&&a===b)paths.push([{turn:a,angle:turn(end.heading,goal.heading,a)}]);
    if(distance<1e-8||distance<Math.abs(offset)-1e-8)continue;
    const heading=Math.atan2(dy,dx)+Math.asin(Math.max(-1,Math.min(1,offset/distance)));
    paths.push([{turn:a,angle:turn(end.heading,heading,a)},{length:Math.sqrt(Math.max(0,distance*distance-offset*offset))},{turn:b,angle:turn(heading,goal.heading,b)}]);
  }
  // Three-circle alternatives handle small gaps and opposite-facing connectors.
  for(const sign of [1,-1]){
    const a=center(end,sign,r),b=center(goal,sign,r),dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
    if(d<1e-8||d>4*r)continue;
    const height=Math.sqrt(Math.max(0,4*r*r-d*d/4));
    for(const side of [1,-1]){
      const c={x:(a.x+b.x)/2-side*dy/d*height,y:(a.y+b.y)/2+side*dx/d*height};
      const h1=Math.atan2(sign*(c.x-a.x),-sign*(c.y-a.y));
      const h2=Math.atan2(-sign*(b.x-c.x),sign*(b.y-c.y));
      paths.push([{turn:sign,angle:turn(end.heading,h1,sign)},{turn:-sign,angle:turn(h1,h2,-sign)},{turn:sign,angle:turn(h2,goal.heading,sign)}]);
    }
  }
  return paths.map(segments=>({r,segments:segments.filter(s=>(s.length??s.angle*r)>1e-7)}));
}

function modules(route,rise,elevated=false){
  const length=route.segments.reduce((n,s)=>n+(s.length??s.angle*route.r),0),pieces=[];
  if(length<2||Math.abs(rise)*Math.PI/(2*length)>.22)return null;
  // An elevated route reserves 48 m for each 6.5 m of vertical travel.
  // Split at the ends of the ramps so the crossing itself stays level.
  const peak=Math.max(0,rise)+6.5,up=peak*48/6.5,down=(peak-rise)*48/6.5;
  if(elevated&&length<up+down+14)return null;
  const height=d=>Math.min(peak,d*6.5/48,rise+(length-d)*6.5/48);
  let cursor=0;
  for(const segment of route.segments){
    const distance=segment.length??segment.angle*route.r;
    if(distance<2.001)return null;
    const end=cursor+distance;
    const cuts=elevated?[up,length-down].filter(d=>d>cursor+2.1&&d<end-2.1):[];
    for(const stop of [...cuts,end]){
      const span=stop-cursor;
      const totalRise=elevated?height(stop)-height(cursor):rise*span/length;
      const n=Math.max(1,Math.ceil(span/(segment.turn?300:160)),Math.ceil(Math.abs(totalRise)/24));
      const dy=totalRise/n;
      for(let i=0;i<n;i++){
        pieces.push(segment.turn?{id:`curve-medium-${segment.turn>0?'left':'right'}`,radius:route.r,angle:span/route.r*180/Math.PI/n,rise:dy}:
          {id:Math.abs(dy)>1e-8?(dy>0?'ramp-up':'ramp-down'):'straight',length:span/n,...(Math.abs(dy)>1e-8?{rise:dy}:{})});
      }
      cursor=stop;
    }
  }
  if(pieces.length)pieces.at(-1).widthFactorTo=1;
  return pieces;
}

// Check the actual sampled connector, including offsets and both seams.
// Existing jumps or steep user-authored ramps are left to the normal editor warnings.
function safeJoin(layout,first){
  if(!layout.closed || layout.errors.length || Math.abs(layout.endWidth-10)>.01)return false;
  const from=layout.sections[first].from;
  if(layout.crossings.some(c=>c.clearance<5&&Math.max(c.upperProgress,c.lowerProgress)*layout.length>=from-.01))return false;
  const points=layout.points;
  for(let i=1;i<points.length;i++){
    const p=points[i],q=points[i-1];
    if(p.section<first)continue;
    const ds=p.distance-q.distance;
    const angle=Math.abs(Math.atan2(Math.sin(p.heading-q.heading),Math.cos(p.heading-q.heading)));
    if(!Number.isFinite(ds+angle+p.grade)||Math.abs(p.grade)>.22||
       angle*Math.max(16,p.width/2+10)>ds+1e-6 || Math.abs(p.width-q.width)>.35*ds)return false;
  }
  // Grid of samples at most 1.5 m apart. Keep a margin outside both road edges.
  const cells=new Map();
  let previous=-Infinity;
  for(const p of points){
    if(p.distance-previous<1 && p!==points.at(-1))continue;
    previous=p.distance;
    const x=Math.floor(p.x/24),z=Math.floor(p.z/24);
    if(p.section>=first){
      for(let a=x-1;a<=x+1;a++)for(let b=z-1;b<=z+1;b++){
        for(const q of cells.get(a+','+b)||[]){
          const delta=p.distance-q.distance,clearance=(p.width+q.width)/2+1;
          if(Math.min(delta,layout.length-delta)<clearance*1.4)continue;
          if(Math.abs(p.y-q.y)<5 && Math.hypot(p.x-q.x,p.z-q.z)<clearance)return false;
        }
      }
    }
    const key=x+','+z;
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(p);
  }
  return true;
}

// Grow both ends before constructing the tangent connection. A bend at the
// finish is computed backwards, then traversed forwards into the start line.
function extend(p,segment,r,reverse=false){
  if(!segment)return p;
  const heading=p.heading+(reverse?-1:1)*(segment.turn||0)*(segment.angle||0);
  const distance=(reverse?-1:1)*(segment.length??2*r*Math.sin(segment.angle/2));
  return {x:p.x+distance*Math.sin((heading+p.heading)/2),
          z:p.z+distance*Math.cos((heading+p.heading)/2),heading};
}

function choices(before,remaining,startHeight){
  const end=before.points.at(-1),rise=startHeight-end.y,result=[];
  const radii=new Set([16,20,24,32,40,48,64,96,before.sections.at(-1).spec.radius]);
  // Prefer compact connections with generous turns, smooth grades and few edits.
  for(const r of radii){
    if(!r||r<Math.max(16,before.endWidth/2+10)||r>160)continue;
    const extensions=[null,{length:18},{length:48},{length:96}];
    for(const turn of [-1,1])for(const angle of [Math.PI/4,Math.PI/2])extensions.push({turn,angle});
    for(const first of extensions)for(const last of extensions){
      const a=extend(end,first,r),b=extend({x:0,z:0,heading:0},last,r,true);
      for(const route of routes(a,r,b)){
        const segments=[first,...route.segments,last].filter(Boolean);
        if(!segments.length||segments.length>remaining)continue;
        const length=segments.reduce((n,s)=>n+(s.length??r*s.angle),0);
        if(length<2||length<Math.abs(rise)*Math.PI/.44)continue;
        const bend=segments.reduce((n,s)=>n+(s.angle||0),0);
        const score=length+segments.length*6+bend*(6+Math.max(0,24-r)*2)+
          400*Math.pow(rise*Math.PI/(2*length),2);
        result.push({r,segments,length,score});
      }
    }
  }
  return result.sort((a,b)=>a.score-b.score);
}

// Cheap rejection before constructing the full circuit. The final decision
// always uses compileLayout and safeJoin at the game's native resolution.
function collisionProbe(before){
  const cells=new Map();
  for(let i=0;i<before.points.length;i+=5){
    const p=before.points[i],key=Math.floor(p.x/24)+','+Math.floor(p.z/24);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(p);
  }
  return (route,added)=>{
    let start=before.points.at(-1),travel=0;
    for(const spec of added){
      const length=spec.length??spec.radius*spec.angle*Math.PI/180;
      const steps=Math.max(3,Math.ceil(length/3)),cos=Math.cos(start.heading),sin=Math.sin(start.heading);
      const local=samplePiece(spec,steps).points;
      let x,z,y;
      for(let i=1;i<local.length;i++){
        const v=local[i];
        x=start.x+v.x*cos+v.z*sin;z=start.z+v.z*cos-v.x*sin;y=start.y+v.y;
        const d=travel+length*i/steps,u=Math.floor(x/24),w=Math.floor(z/24);
        for(let a=u-1;a<=u+1;a++)for(let b=w-1;b<=w+1;b++){
          const bucket=cells.get(a+','+b);
          if(!bucket)continue;
          for(const p of bucket){
            if(Math.min(before.length-p.distance+d,route.length-d+p.distance)<32)continue;
            if(Math.abs(y-p.y)<4.5&&(x-p.x)**2+(z-p.z)**2<((p.width+Math.min(10,before.endWidth))/2)**2)return true;
          }
        }
      }
      travel+=length;
      start={x,y,z,heading:start.heading+local.at(-1).heading};
    }
    return false;
  };
}

/** Fit a final straight connector for small alignment errors; otherwise append a route. */
export function closeTrackLayout(pieces,startHeight=0){
  const compile=value=>compileLayout(value,10,startHeight),before=compile(pieces);
  if(!pieces.length)throw new Error('Añade al menos un tramo antes de cerrar el circuito.');
  // Lift a low deck via its approach. Keep the original pieces and only
  // commit the changed grade if the entire resulting circuit validates.
  const low=before.sections.find(s=>s.spec.kind==='bridge'&&s.startHeight<5.9);
  if(low){
    const index=low.index-1,approach=before.sections[index];
    const lift=6-low.startHeight;
    if(approach&&['curve','offset','straight','ramp'].includes(approach.spec.kind)){
      const spec=approach.spec,rise=(spec.rise||0)+lift;
      const length=spec.kind==='curve'?spec.radius*spec.angle*Math.PI/180:spec.length;
      if(Math.abs(rise)<=24&&Math.abs(rise)*Math.PI/(2*length)<=.22){
        const adjusted=structuredClone(pieces);
        const original=adjusted[index];
        adjusted[index]={...(typeof original==='string'?{id:original}:original),rise};
        if(spec.kind==='straight')Object.assign(adjusted[index],{id:'ramp-up',length});
        const trial=compile(adjusted);
        if(trial.sections[low.index].startHeight>=5.9&&(!trial.closed||!trial.errors.length)){
          return closeTrackLayout(adjusted,startHeight);
        }
      }
    }
    throw Error('Puente en el tramo '+(low.index+1)+': necesita una subida de '+lift.toFixed(1)+' m antes del tablero.');
  }
  if(before.closed){
    const value=structuredClone(pieces);
    if(Math.abs(before.endWidth-10)>=.01)value[value.length-1]={...(typeof value.at(-1)==='string'?{id:value.at(-1)}:value.at(-1)),widthFactorTo:1};
    if(Math.abs(before.endWidth-10)>=.01&&compile(value).errors.length)throw Error('No hay espacio para ajustar la anchura de forma segura.');
    return value;
  }
  const last=samplePiece(pieces.at(-1)).spec;
  if(pieces.length>1&&['straight','ramp','offset'].includes(last.kind)){
    const prefix=compile(pieces.slice(0,-1)),end=prefix.points.at(-1),c=Math.cos(end.heading),s=Math.sin(end.heading);
    const x=-end.x*c+end.z*s,z=-end.x*s-end.z*c;
    if(Math.abs(Math.atan2(Math.sin(end.heading),Math.cos(end.heading)))<1e-6&&z>=2&&z<=160&&Math.abs(x)<=12&&Math.abs(end.y-startHeight)<=24&&Math.abs(x)<=z*.25&&z*z>=6*Math.abs(x)*(Math.max(prefix.endWidth,10)/2+2)){
      const connector={id:x<0?'offset-right':'offset-left',length:z,amplitude:x,rise:startHeight-end.y,widthFactorTo:1,...(last.surface?{surface:last.surface}:{})};
      const fitted=[...structuredClone(pieces.slice(0,-1)),connector],data=compile(fitted);
      if(safeJoin(data,fitted.length-1))return fitted;
    }
  }
  if(pieces.length>=MAX_TRACK_PIECES)throw new Error(`No queda espacio para el cierre: el límite es de ${MAX_TRACK_PIECES} tramos.`);
  if(before.errors.length&&before.gap>24)throw Error('No hay cierre seguro. '+before.errors[0]);
  const remaining=MAX_TRACK_PIECES-pieces.length,blocked=collisionProbe(before);
  const rise=startHeight-before.points.at(-1).y;
  const candidates=choices(before,remaining,startHeight);
  for(const elevated of [false,true]){
    const seen=new Set();
    for(const route of candidates){
      const added=modules(route,rise,elevated);
      if(!added||added.length>remaining)continue;
      const key=added.map(p=>p.length?.toFixed(4)??p.id+p.radius+'@'+p.angle.toFixed(4)).join('/');
      if(seen.has(key))continue;
      seen.add(key);
      if(blocked(route,added))continue;
      const value=[...pieces,...added];
      if(safeJoin(compile(value),pieces.length))return structuredClone(value);
    }
  }
  throw new Error('No hay cierre seguro. Separa el último tramo de la pista, oriéntalo hacia la salida o reduce el desnivel.');
}
