// A short-baseline tracker for a textured, horizontal table. Coordinates
// are in camera heights. No frames leave the phone or persist on disk.
const {cos,sin,hypot,abs,atan2}=Math;
export function tableHit(x,y,pose){
  const {w,h,f,pitch,roll}=pose;
  const u=(x-w/2)/f,v=(h/2-y)/f;
  const right=u*cos(roll)-v*sin(roll),up=u*sin(roll)+v*cos(roll);
  const down=sin(pitch)-up*cos(pitch);
  if(down<.18)return null;
  return [right/down,(-cos(pitch)-up*sin(pitch))/down];
}

// A change of phone height, yaw and horizontal position becomes a similarity
// on that plane. Fit pairs by consensus, then refine using all inliers.
export function planeMotion(matches){
  if(matches.length<6)return null;
  let best=[];
  for(let i=0;i<matches.length;i++){
    const [x,y,u,v]=matches[i];
    for(let j=i+1;j<matches.length;j++){
      const m=matches[j],dx=m[0]-x,dy=m[1]-y,d=dx*dx+dy*dy;
      if(d<.018)continue;
      const a=(dx*(m[2]-u)+dy*(m[3]-v))/d;
      const b=(dx*(m[3]-v)-dy*(m[2]-u))/d;
      if(a<.78||a>1.24||abs(b)>.25)continue;
      const good=[];
      for(const p of matches){
        const ex=a*(p[0]-x)-b*(p[1]-y)+u-p[2];
        const ey=b*(p[0]-x)+a*(p[1]-y)+v-p[3];
        if(ex*ex+ey*ey<.00053)good.push(p);
      }
      if(good.length>best.length)best=good;
    }
  }
  if(best.length<Math.max(5,matches.length*.48))return null;
  const [x,y,u,v]=[0,1,2,3].map(i=>best.reduce((n,p)=>n+p[i],0)/best.length);
  let dot=0,cross=0,d=0;
  for(const p of best){
    const dx=p[0]-x,dy=p[1]-y;
    dot+=dx*(p[2]-u)+dy*(p[3]-v);
    cross+=dx*(p[3]-v)-dy*(p[2]-u);
    d+=dx*dx+dy*dy;
  }
  if(d<.05)return null;
  const a=dot/d,b=cross/d;
  return {a,b,x:u-a*x+b*y,y:v-b*x-a*y,angle:atan2(b,a),scale:hypot(a,b)};
}

export function trackTable(prev,next){
  const {w,h,data}=next,old=prev.data;
  const matches=[];
  // Compare small patches around the centre, excluding the room above the
  // table. Reject low texture, repeated patterns and large lighting changes.
  for(let y=Math.floor(h*.28);y<h-14;y+=Math.ceil(h/10)){
    for(let x=15;x<w-14;x+=Math.ceil(w/9)){
      const p=y*w+x;
      let contrast=0;
      for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)contrast+=abs(old[p+j*w+i]-old[p]);
      if(contrast<240)continue;
      let first=Infinity,second=Infinity,dx=0,dy=0;
      const error=(a,b)=>{
        let sum=0;
        for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
          const index=p+j*w+i;
          sum+=abs(old[index]-data[index+b*w+a]);
        }
        return sum;
      };
      for(let b=-10;b<=10;b++)for(let a=-10;a<=10;a++){
        const score=error(a,b);
        if(score<first){second=first;first=score;dx=a;dy=b;}
        else if(score<second)second=score;
      }
      if(first>490||first>=second*.92)continue;
      const refine=(l,r)=>(l-r)/(2*Math.max(1,l+r-2*first));
      const a=tableHit(x,y,prev);
      const b=tableHit(x+dx+refine(error(dx-1,dy),error(dx+1,dy)),y+dy+refine(error(dx,dy-1),error(dx,dy+1)),next);
      if(a&&b)matches.push([...a,...b]);
    }
  }
  return planeMotion(matches);
}
