import * as T from 'three';
import {dryStone} from './tramuntana-pedra.js';
import {crowdModel} from './rally-camp.js';

// Align the climb along the road to keep the first flight, elbow and
// terminal fan in the helicopter’s field of view. Each
// station is a pair of path edges [left x,z, right x,z, deck y, risers
// on arrival]. Heights and distances are compressed to the rally stage.
const walk=[
  [12.26,-1.84,12.26,2.14,.24,0],
  // First balcony over the approach, below the spine.
  [15.92,-2.36,16.12,1.81,2.11,10],
  [16.05,-4.47,16.19,2.63,2.11,0],
  [16.98,-5.65,16.85,3.09,2.11,0],
  [18.78,-5.72,17.4,3.21,2.11,0],
  [20.19,-4.86,17.93,3.35,2.11,0],
  [20.57,-3.22,18.33,3.65,2.11,0],
  [20.23,-1.82,18.53,4.18,2.11,0],
  [20.67,.51,18.67,4.66,2.11,0],
  // A second, smaller lay-by interrupts the climb before the turn.
  [22.45,2.74,19.18,5.67,3.27,6],
  [23.65,2.93,18.29,6.82,3.27,0],
  [23.88,4.06,18.14,8.55,3.27,0],
  [23.03,5.31,18.9,9.43,3.27,0],
  [22.87,6.63,20.33,9.57,3.27,0],
  // Above the switchback, the wall pushes out towards open water.
  [24.9,9.08,21.92,11.91,4.64,7],
  [26.91,9.72,23.91,13.79,6.03,7],
  [28.52,7.88,24.86,14.55,6.03,0],
  [30.37,7.14,25.9,14.64,6.03,0],
  [31.36,7.12,26.67,14.32,6.03,0],
  [32.03,9.06,27.02,14.17,6.03,0],
  [31.56,10.64,27.24,14.45,6.03,0],
  [31.67,11.85,27.56,14.87,6.03,0],
  // The descent has two more distinct landings on either side of the
  // rock, then a wide last flight into the rounded terminal terrace.
  [33.09,14.06,29.03,16.69,4.96,6],
  [34.57,14.27,28.28,17.68,4.96,0],
  [35.52,15.46,28.31,19.23,4.96,0],
  [35.13,16.96,29.68,20.09,4.96,0],
  [34.84,17.62,30.46,20.41,4.96,0],
  [36.01,19.84,31.54,22.17,3.94,6],
  [38.24,19.69,30.75,23.32,3.94,0],
  [39.76,20.9,31.04,24.29,3.94,0],
  [40.14,22.47,31.62,25.03,3.94,0],
  [39.55,23.61,32.62,25.48,3.94,0],
  [39.89,25.13,33.13,26.68,3.22,4],
  [41.09,26.07,32.26,28.36,3.22,0],
  [41.78,28.38,32.81,30.72,3.22,0],
  [41.19,30.64,34.03,32.31,3.22,0],
  [39.68,32.03,35.81,33.04,3.22,0],
  [38.47,32.64,37.09,32.97,3.22,0]
];
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const up=(a,h)=>[a[0],a[1],a[2]+h];
const coping=0xe6cfab,iron=0x30414d;
const slabs=[0xd4b996,0xd9bf9f,0xc3a88a,0xd7bd9c,0xcfb392,0xc9ae91];
const treads=[0xf1daba,0xe3c7a6,0xe3cba5,0xeed8b2,0xe9d2b2,0xe4c7a2];

// One mesh for all curved stone courses, one for the caps, steps, iron
// and visitors. Coordinates here are always [x,z,height] in the road frame.
function surface(kit,f,name,masonry=false){
  const pos=[],tint=[],index=[],uv=[],color=new T.Color();
  function vertex([x,z,y],c,u,v){
    const p=f.point(x,y,z);
    pos.push(p.x,p.y,p.z);
    tint.push(Math.round(255*c.r),Math.round(255*c.g),Math.round(255*c.b));
    if(masonry)uv.push(u/4.57,v/3.62);
  }
  function face(paint,...points){
    const base=pos.length/3;
    color.setHex(paint);
    const a=points[0],b=points[1],d=length(a,b)||1;
    for(const p of points){
      const u=masonry?(p[0]*(b[0]-a[0])+p[1]*(b[1]-a[1]))/d:0;
      vertex(p,color,u,p[2]);
    }
    for(let i=2;i<points.length;i++)index.push(base,base+i-1,base+i);
  }
  // Keep the old coin-operated binoculars on the outer platform.
  function telescope(){
    const ring=(x,y,r,dz,vertical)=>Array.from({length:8},(_,i)=>{
      const s=r*Math.sin(i*Math.PI/4),z=dz+r*Math.cos(i*Math.PI/4);
      const a=vertical?x+s:x;
      return [39.78+.783*a-.622*z,29.52+.622*a+.783*z,3.22+y+(vertical?0:s)];
    });
    function barrel(start,end,r,paint,dz=0,vertical=false){
      const section=t=>vertical?ring(0,t,r,dz,true):ring(t,1.56-.13*t,r,dz,false);
      const a=section(start),b=section(end);
      for(let i=0;i<8;i++){
        const j=(i+1)%8;
        face(paint,a[i],b[i],b[j],a[j]);
      }
      face(paint,...a);face(paint,...b);
    }
    barrel(-.02,.08,.23,iron,0,true);
    barrel(.07,1.53,.095,0x356975,0,true);
    barrel(-.27,.32,.21,iron);
    barrel(.31,.41,.19,0x9ca5a0);
    for(const s of [-1,1])barrel(-.48,-.25,.069,iron,s*.092);
  }
  function visitor(id,x,z,y,yaw,scale){
    const model=crowdModel(id),base=pos.length/3;
    const {position:p,color:c}=model.attributes;
    const co=scale*Math.cos(yaw),si=scale*Math.sin(yaw);
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getZ(i);
      vertex([x+a*co+b*si,z+b*co-a*si,y+scale*p.getY(i)],color.fromBufferAttribute(c,i));
    }
    for(const i of model.index.array)index.push(base+i);
    model.dispose();
  }
  function done(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Uint8BufferAttribute(tint,3,true));
    if(masonry)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(index);
    g.computeVertexNormals();
    const material=masonry?dryStone({instanced:false}):new T.MeshLambertMaterial();
    material.vertexColors=true;
    material.side=T.DoubleSide;
    const mesh=new T.Mesh(g,material);
    mesh.name='formentor-colomer-'+name;
    mesh.receiveShadow=mesh.castShadow=true;
    kit.distant(mesh,201);
  }
  return {face,visitor,telescope,done};
}

function promenade(stone,trim){
  const {face}=trim;
  let tile=0;
  // Limit each span to a single tread. Slightly recessed joints remain
  // continuous on the inside and outside of the switchbacks.
  function paving(a,b,c,d,steps){
    const n=Math.max(2,Math.round((length(a,b)+length(c,d))*.71));
    const palette=steps?treads:slabs;
    const rows=steps||Math.max(1,Math.round((length(a,c)+length(b,d))*.84));
    face(0x9c8065,up(a,-.009),up(b,-.009),up(d,-.009),up(c,-.009));
    for(let j=0;j<rows;j++){
      const t=(j+.017)/rows,s=(j+.983)/rows;
      const l=lerp(a,c,t),r=lerp(b,d,t),ll=lerp(a,c,s),rr=lerp(b,d,s);
      const shift=tile%2?.46:0;
      for(let k=0;k<n+(shift>0);k++){
        const start=(Math.max(k-shift,0)+.013)/n,end=(Math.min(k-shift+1,n)-.013)/n;
        face(palette[(tile*5+k*7+Math.floor(tile/3))%palette.length],
          lerp(l,r,start),lerp(l,r,end),lerp(ll,rr,end),lerp(ll,rr,start));
      }
      tile++;
    }
  }
  function rim(a,b,normal,h,rail){
    const run=length(a,b),dx=(b[0]-a[0])/run,dz=(b[1]-a[1])/run;
    const point=(p,w,t)=>[p[0]-normal*dz*w,p[1]+normal*dx*w,p[2]+t];
    const box=(p,q,w,low,top,color)=>{
      const u=point(p,-w,top),v=point(p,w,top),s=point(q,-w,top),t=point(q,w,top);
      const l=point(p,-w,low),m=point(p,w,low),j=point(q,-w,low),k=point(q,w,low);
      face(color,u,v,t,s);face(color,l,j,s,u);face(color,v,t,k,m);
      face(color,u,l,m,v);face(color,t,s,j,k);
      if(low>0)face(color,l,j,k,m);
    };
    // Set each curb just over the edge. Both ends are closed so adjacent
    // flights can meet even at the sharpest terrace corners.
    const u=point(a,.067,0),v=point(b,.067,0);
    const depth=3.24;
    for(const side of [-.164,.164]){
      stone.face(0xe2c396,point(u,side,h),point(v,side,h),point(v,side,-depth),point(u,side,-depth));
    }
    for(const p of [u,v])stone.face(0xe2c396,point(p,-.164,h),point(p,.164,h),
      point(p,.164,-depth),point(p,-.164,-depth));
    const count=Math.ceil(run/.94);
    for(let i=0;i<count;i++){
      box(lerp(u,v,(i-.017)/count),lerp(u,v,(i+1.018)/count),.208,h-.095,h+.045,i%2?coping:0xd9bf9f);
    }
    if(rail){
      const posts=Math.ceil(run/1.76);
      for(let j=0;j<=posts;j++){
        const p=lerp(u,v,j/posts);
        box([p[0]-.04*dx,p[1]-.04*dz,p[2]],[p[0]+.04*dx,p[1]+.04*dz,p[2]],.04,h,1.02,iron);
      }
      box(lerp(u,v,-.065/run),lerp(u,v,1+.065/run),.045,.999,1.087,iron);
    }
  }
  const plaza=[[6.78,-5.57,.24],[12.26,-5.57,.24],[12.26,4.46,.24],[6.78,4.46,.24]];
  const [a,b,c,d]=plaza;
  paving(a,d,b,c,0);
  for(const [p,q] of [[a,b],[b,c],[c,d],[d,a]])
    stone.face(0xdac299,p,q,up(q,-1.1),up(p,-1.1));
  rim(a,b,1,.43,true);
  rim(b,[12.26,-1.84,.24],1,.43,true);
  rim([12.26,2.14,.24],c,1,.43,true);
  rim(c,d,1,.41,true);
  let prev;
  for(let i=0;i<walk.length;i++){
    const [x,z,u,v,y,steps]=walk[i],left=[x,z,y],right=[u,v,y];
    if(prev){
      const [l,r]=prev;
      for(let j=0;j<(steps||1);j++){
        const p=lerp(l,left,j/(steps||1)),q=lerp(r,right,j/(steps||1));
        const s=lerp(l,left,(j+1)/(steps||1)),t=lerp(r,right,(j+1)/(steps||1));
        const rise=s[2]-p[2];
        if(steps){
          face(0xb69270,up(p,Math.min(0,rise)-.011),up(q,Math.min(0,rise)-.011),
            up(q,Math.max(0,rise)),up(p,Math.max(0,rise)));
          const front=rise>0?[p,q]:[s,t];
          const edge=rise>0?[s,t]:[up(p,rise),up(q,rise)];
          const a=up(front[0],rise>0?rise+.008:.008),b=up(front[1],rise>0?rise+.008:.008);
          face(0xffe6be,a,b,lerp(b,edge[1],.21),lerp(a,edge[0],.21));
        }
        paving(up(p,rise),up(q,rise),s,t,steps?1:0);
      }
      rim(l,left,-1,i<14?.53:.87,i<14||i>=32);
      rim(r,right,1,i<14?.48:i<22?.32:.74,i<14||i>=32);
    }
    prev=[left,right];
  }
  rim(...prev,-1,.81,true);
}

// The roadside profile of the Parietti memorial is split in two: a short
// fang on the left, and the natural slab with a dipping fracture above it.
function memorialPoint(u,y,v){
  const co=.818,si=-.575;
  return [9.74+1.33*(co*v+si*u),-2.67+1.28*(co*u-si*v),y*1.25+.24];
}

export function inscription(f,a,v){
  const [x,z,y]=memorialPoint((a-.5)*1.32-.07,.53+v*.853,-.966);
  return f.point(x,y,z);
}

function parietti(f,{face}){
  const point=memorialPoint;
  const tones=[0xae9e88,0xb4a799,0x978b79,0xc0ad90,0xccb699,0x877d76,0xd1bc9e];
  function monolith(rows){
    let last;
    for(const [x,y,z,w,d,slope] of rows){
      const ring=[[-.78,-1],[.57,-1],[1,-.38],[.81,.71],[.04,1],[-.61,.91],[-1,.1]].map(
        ([u,v],i)=>point(x+w*u,y+u*slope+.061*Math.sin(i*3+y*.46),z+d*v));
      if(last)for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length;
        face(w<.7&&y<3.12?0x7d7061:tones[i],last[i],last[j],ring[j],ring[i]);
      }
      last=ring;
    }
    face(0xdbcab3,...last);
  }
  monolith([[0,-.16,0,1.22,.91,.04],[0,1.78,-.01,1.14,.86,.13],
    [.03,2.52,.05,.97,.78,.42],[.05,2.56,.04,.86,.74,.39],
    [.05,2.64,.06,.98,.79,.43],[.06,3.54,.12,.87,.61,.21],
    [-.14,4.59,.08,.56,.47,.23],[-.26,4.94,.09,.38,.31,.095]]);
  monolith([[-.87,-.06,.02,.71,.67,.19],[-1.09,1.1,.07,.45,.52,.11],
    [-1.17,2.15,.18,.27,.39,.2],[-1.21,2.54,.14,.12,.16,.03]]);
  monolith([[.87,-.04,.04,.61,.82,.22],[.88,1.04,.19,.47,.58,-.26],[1,1.64,.31,.21,.23,-.14]]);
  // Flush tablet and four bronze corner studs.
  function tablet(x,y,w,h,depth,tint){
    face(tint,point(x,y,depth),point(x+w,y,depth),point(x+w,y+h,depth),point(x,y+h,depth));
  }
  tablet(-.91,.37,1.68,1.16,-.934,0x615748);
  tablet(-.871,.412,1.6,1.074,-.948,0xe2d6c1);
  for(const z of [-.79,.596])for(const y of [.484,1.356])tablet(z,y,.059,.059,-.959,0x6e5136);
  for(const s of [-1,1])f.rock(9.78+.21*s,.44,-2.39+1.23*s,.97,.71,.79,0xbda381,.24,.1,s);
}

export function belvedere(kit,b,f){
  const stone=surface(kit,f,'marges',true),trim=surface(kit,f,'passeig');
  promenade(stone,trim);
  parietti(f,trim);
  garrigue(b,f);
  trim.visitor(5,18.51,-4.56,2.11,2.64,.92);
  trim.visitor(3,20.03,8.45,3.27,1.37,.91);
  trim.visitor(1,33.44,28.55,3.22,1.99,.86);
  trim.visitor(5,40.74,27.64,3.22,-1.21,.93);
  trim.visitor(3,29.92,8.15,6.03,2.47,.94);
  trim.visitor(5,34.11,15.7,4.96,1.87,.88);
  trim.telescope();
  stone.done();trim.done();
}

// Ledges on both sides of the trail, with hand-placed roots on the rock
// profile. These are off-course decorations, never additional obstacles.
function garrigue(b,f){
  const clusters=[
    [13.91,-3.04,0.37,1.35],[14.65,-4.42,0.67,1.48],[15.48,-5.95,0.99,1.12],[16.49,-6.8,1.28,1.64],
    [18.31,-6.98,1.34,1.06],[20.35,-6.09,1.52,1.59],[21.63,-3.86,1.86,1.21],[22.09,-1.47,2.12,1.37],
    [22.86,0.94,2.48,1.46],[24.46,2,3.48,1.13],[25.3,4.59,4.18,1.64],[24.67,6.58,3.8,1.05],
    [26.16,7.38,4.69,1.6],[27.49,5.75,4.93,1.2],[28.84,5.13,4.37,1.38],[31.25,5.97,3.03,1.45],
    [33.5,8.62,2.46,1.14],[32.94,11.38,2.6,1.63],[34.36,12.81,2.45,1.05],[36.3,14.57,2.28,1.61],
    [37.34,17.74,2.19,1.18],[38.82,18.3,2.26,1.4],[41.58,21.62,1.87,1.44],[41.27,24.22,2.05,1.15],
    [43.26,27.28,1.05,1.63],[43.67,30.53,0.69,1.05],[41.67,32.66,1.89,1.62],[38.79,34.41,2.26,1.17],
    [13.62,3.54,0.18,1.41],[15.45,4.59,0.99,1.42],[17.31,5.01,1.45,1.16],[16.69,7.62,1.27,1.62],
    [17.41,10.03,1.06,1.05],[20.01,11.86,1.48,1.62],[21.22,14.33,0.09,1.16],[22.96,15.92,2.4,1.42],
    [24.18,17.32,3.23,1.41],[26.22,16.41,4.67,1.17],[25.94,18.33,4.46,1.61],[26.84,20.78,4.73,1.05],
    [28.49,22.17,4.57,1.63],[29.24,24.33,4.07,1.15],[30.4,26.99,-1.11,1.44],[30.9,29.3,-6.23,1.39],
    [32.48,32.17,2.61,1.19],[35.8,34.47,2.32,1.61]
  ];
  for(const [j,[x,z,y,r]] of clusters.entries()){
    const a=2.41*j,s=Math.sin(a),c=Math.cos(a);
    const k=j%4;
    f.rock(x,y-.07,z,r*1.41,r*(k===2?1.86:1.04),r*.92,k?0xd4c0a3:0xa6968a,
      .21+.12*s,.13*c,a);
    f.rock(x-.36*r,y-.25*r,z-.59*r,.91*r,1.29*r,.79*r,0xb6a48c,-.19,.27,.87*a);
    const h=(k===2?.52:.83)*r;
    if(j%2===0)b.place('scrub',f.point(x+.47*r,y+.07,z+.21*r),h*1.25,h,h,k?0xdfdc90:0xb4cb8a,0,0,a);
    for(const sign of [-1,1]){
      if(sign===1&&k===1)continue;
      const p=f.point(x+sign*.4*r,y+.18*r,z+sign*.39*r);
      b.place('thyme',p,.5*r,(.62+.23*c)*r,.47*r,0xffdd85,0,0,sign*a);
    }
  }
}
