import { compileLayout, samplePiece, MAX_TRACK_PIECES } from './track-pieces.js';

const tau=2*Math.PI,mod=a=>((a%tau)+tau)%tau;
const turn=(from,to,sign)=>mod(sign*(to-from));
const center=(p,sign,r)=>({x:p.z-sign*r*Math.sin(p.heading),y:p.x+sign*r*Math.cos(p.heading)});

// Forward-only, tangent circle/line routes between the end connector and the start.
function routes(end,r){
  const goal={x:0,z:0,heading:0},paths=[];
  if(Math.hypot(end.x,end.z)<1e-6&&Math.abs(Math.atan2(Math.sin(end.heading),Math.cos(end.heading)))<1e-6)for(const sign of [1,-1])paths.push([{turn:sign,angle:tau}]);
  for(const a of [1,-1])for(const b of [1,-1]){
    const c=center(end,a,r),d=center(goal,b,r),dx=d.x-c.x,dy=d.y-c.y,distance=Math.hypot(dx,dy),offset=(a-b)*r;
    if(distance<1e-8||distance<Math.abs(offset)-1e-8)continue;
    const heading=Math.atan2(dy,dx)+Math.asin(Math.max(-1,Math.min(1,offset/distance)));
    paths.push([{turn:a,angle:turn(end.heading,heading,a)},{length:Math.sqrt(Math.max(0,distance*distance-offset*offset))},{turn:b,angle:turn(heading,0,b)}]);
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
      paths.push([{turn:sign,angle:turn(end.heading,h1,sign)},{turn:-sign,angle:turn(h1,h2,-sign)},{turn:sign,angle:turn(h2,0,sign)}]);
    }
  }
  return paths.map(segments=>({r,segments:segments.filter(s=>(s.length??s.angle*r)>1e-7)}));
}

function modules(route,rise){
  const length=route.segments.reduce((n,s)=>n+(s.length??s.angle*route.r),0),pieces=[];
  if(length<2||Math.abs(rise)*Math.PI/(2*length)>.22)return null;
  for(const segment of route.segments){
    const distance=segment.length??segment.angle*route.r;
    if(distance<2)return null;
    const totalRise=rise*distance/length,n=Math.max(1,Math.ceil(distance/(segment.turn?300:160)),Math.ceil(Math.abs(totalRise)/24));
    for(let i=0;i<n;i++){
      const dy=totalRise/n;
      pieces.push(segment.turn?{id:`curve-medium-${segment.turn>0?'left':'right'}`,radius:route.r,angle:segment.angle*180/Math.PI/n,rise:dy}:
        {id:Math.abs(dy)>1e-8?(dy>0?'ramp-up':'ramp-down'):'straight',length:distance/n,...(Math.abs(dy)>1e-8?{rise:dy}:{})});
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

/** Fit a final straight connector for small alignment errors; otherwise append a route. */
export function closeTrackLayout(pieces,startHeight=0){
  const compile=value=>compileLayout(value,10,startHeight),before=compile(pieces);
  if(!pieces.length)throw new Error('Añade al menos un tramo antes de cerrar el circuito.');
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
  const end=before.points.at(-1),candidates=[];
  for(const r of [16,20,24,32,40,48,64,96])for(const route of routes(end,r)){
    const added=modules(route,startHeight-end.y);
    if(added&&pieces.length+added.length<=MAX_TRACK_PIECES)candidates.push({added,length:Math.max(0,24-r)*12+route.segments.reduce((n,s)=>n+(s.length??s.angle*r),0)});
  }
  candidates.sort((a,b)=>a.length-b.length);
  for(const candidate of candidates){
    const value=[...pieces,...candidate.added];
    if(safeJoin(compile(value),pieces.length))return structuredClone(value);
  }
  throw new Error('No hay cierre seguro. Separa el último tramo de la pista, oriéntalo hacia la salida o reduce el desnivel.');
}
