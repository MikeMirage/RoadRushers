// Moll Vell · Port de Pollença. The first straight uses world metres, +Z uphill.
// No texture loads or scene updates. The sea, replay and Cine share skogTime.
import * as T from 'three';
import {pollencaQuays} from './mallorca-formentor.js';
import {SEA as sea} from './rally-water.js';

const {sin,cos,PI,abs,sqrt,min,max}=Math,tau=2*PI;
const {channel:canalZ,fishing:jettyZ}=pollencaQuays;
const ivory=0xfff8dc,cream=0xefd9ad,white=0xfffdf5,oak=0xae6434,teak=0x753c25,
  pine=0xe4ac61,ink=0x172e40,iron=0x344855,chrome=0x9cadab,cyan=0x54ccce,
  blue=0x106094,red=0xdb3924,orange=0xff6d21,brass=0xf3b145,green=0x03796f;
const lerp=(a,b,t)=>a+(b-a)*t;
const between=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const vec=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const unit=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n);};

// World-space indexed batches. Curved sections share their normals. Flat
// joinery has separate faces. Only the moving batch carries a fourth attribute.
function yard(moving=false){
  const xyz=[],rgb=[],moor=[],index=[],tint=new T.Color();
  const identity=(x,y,z)=>[x,y,z];
  let transform=identity,origin=[0,0,0];
  function point(p,col,shade=1,weight=1){
    tint.set(col).multiplyScalar(shade);
    const i=xyz.length/3;
    xyz.push(...transform(...p));rgb.push(tint.r,tint.g,tint.b);
    if(moving)moor.push(...origin,weight);
    return i;
  }
  function face(col,a,b,c,d,light=1){
    const start=point(a,col,light);
    point(b,col,light);point(c,col,light);index.push(start,start+1,start+2);
    if(d){point(d,col,light);index.push(start,start+2,start+3);}
  }
  function grid(cols,rows,at,col,tone,w){
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows;
      const k=point(at(u,v),col,tone?tone(u,v):1,w?w(u,v):1);
      if(i&&j)index.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
    }
  }
  function box(x,y,z,w,h,d,col){
    const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2,n=z-d/2,f=z+d/2;
    face(col,[a,l,f],[b,l,f],[b,t,f],[a,t,f]);
    face(col,[b,l,n],[a,l,n],[a,t,n],[b,t,n]);
    face(col,[a,l,n],[a,l,f],[a,t,f],[a,t,n]);
    face(col,[b,l,f],[b,l,n],[b,t,n],[b,t,f]);
    face(col,[a,t,f],[b,t,f],[b,t,n],[a,t,n],1.065);
    face(col,[a,l,n],[b,l,n],[b,l,f],[a,l,f],.74);
  }
  // Tubes parallel-transport a radial frame. The two ends of a mooring
  // line can be fixed in different spaces without simulating a rope on CPU.
  function tube(col,r,path,N=6,weight=null,cap=false){
    let last;
    const count=path.length-1;
    const circles=path.map((p,i)=>{
      const tangent=unit(vec(path[min(count,i+1)],path[max(0,i-1)]));
      const seed=last??(abs(tangent[1])>.87?[1,0,0]:[0,1,0]);
      const right=unit(cross(seed,tangent)),up=cross(tangent,right);
      last=up;
      const size=typeof r==='function'?r(i/count):r;
      return t=>p.map((x,j)=>x+size*(right[j]*cos(tau*t)+up[j]*sin(tau*t)));
    });
    grid(N,count,(u,v)=>circles[Math.round(v*count)](u),col,null,
      weight?(_,v)=>weight(v):null);
    if(cap)for(const end of cap==='top'?[count]:[0,count]){
      const ring=circles[end],start=xyz.length/3;
      for(let i=0;i<N;i++)point(ring((end?i:-i)/N),col,1,weight?weight(end/count):1);
      for(let i=1;i<N-1;i++)index.push(start,start+i,start+i+1);
    }
  }
  function bar(col,r,a,b,n=6,cap=false){tube(col,r,[a,b],n,null,cap);}
  function peg(x,y,z,r,h,col,n=8){bar(col,r,[x,y,z],[x,y+h,z],n,'top');}
  function ball(x,y,z,w,h,d,col,n=8){
    const rows=n>7?5:3;
    grid(n,rows,(u,v)=>{
      const a=tau*u,b=(v-.5)*PI;
      return [x+w*cos(b)*sin(a),y+h*sin(b),z+d*cos(b)*cos(a)];
    },col,(_,v)=>.66+.43*v);
  }
  function frame(x=0,z=0,yaw=0,scale=1,phase=0){
    origin=[x,z,phase];
    transform=(i,j,k)=>[x+scale*(i*cos(yaw)+k*sin(yaw)),sea+j*scale,z+scale*(k*cos(yaw)-i*sin(yaw))];
    return transform;
  }
  function world(){transform=identity;}
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    // Quantise linear paint and normals after baking. Keep world positions
    // at full precision so that knots meet their mooring rings at a distance.
    const paint=new Uint8Array(rgb.length);
    for(let i=0;i<paint.length;i++)paint[i]=min(255,Math.round(255*rgb[i]));
    g.setAttribute('color',new T.BufferAttribute(paint,3,true));
    if(moving)g.setAttribute('mooring',new T.Float32BufferAttribute(moor,4));
    g.setIndex(index);g.computeVertexNormals();g.computeBoundingBox();
    const a=g.attributes.normal.array,normals=new Int16Array(a.length);
    for(let i=0;i<a.length;i++)normals[i]=Math.round(a[i]*32767);
    g.setAttribute('normal',new T.BufferAttribute(normals,3,true));
    return g;
  }
  return {face,grid,box,peg,bar,tube,ball,frame,world,finish};
}

const line=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
function arc(a,b,sag,steps=8){
  return line(steps,t=>{
    const p=between(a,b,t);
    p[1]-=4*sag*t*(1-t);return p;
  });
}
function coil(yard,x,y,z,r,turns=4){
  yard.tube(cream,.022,line(turns*11,t=>{
    const a=tau*turns*t,d=r*(.46+.54*t);
    return [x+d*sin(a),y+.024+.012*sin(2*a),z+.81*d*cos(a)];
  }),4);
}
function ring({grid},point,r,thickness){
  // Continuous torus. The four white bands share their ends with the canvas
  // so there are no overlapping skins at the tightest camera distance.
  const center=point(0,0),x=vec(point(1,0),center),y=vec(point(0,1),center),n=unit(cross(x,y));
  for(let i=0;i<4;i++){
    const arc=(a,sweep,col,steps)=>grid(steps,6,(u,v)=>{
      const angle=a+sweep*u,w=r+thickness*cos(tau*v);
      return point(w*cos(angle),w*sin(angle)).map((p,j)=>p+n[j]*thickness*sin(tau*v));
    },col);
    const a=i*PI/2-.181;
    arc(a,.362,white,2);arc(a+.362,PI/2-.362,orange,5);
  }
}
function net({grid,tube,ball},x,y,z,w,h,d){
  // A draped pile of Mediterranean green netting with two crossing families
  // of knots and a separate cork line. The mesh continues below the floats.
  function at(u,v,r=0){
    const a=tau*u,b=v*1.53,k=cos(b)*(.94+.059*sin(5*a+v)+.046*sin(8*a-2*v));
    return [x+w*k*sin(a),y+(h+r)*sin(b)*(.91+.09*cos(3*a+6*v))+r,z+d*k*cos(a)];
  }
  grid(18,6,(u,v)=>at(u,v),0x08665f,(u,v)=>.6+.46*v+.15*cos(19*u+17*v));
  for(const s of [-1,1])for(let i=0;i<12;i++)
    grid(1,8,(u,v)=>at(i/12+s*v*.282+(u-.5)*.004,v,.017),s>0?0x59bf98:0x26a58a);
  tube(cream,.015,line(24,t=>at(t,.38+.145*sin(5*tau*t),.024)),4);
  for(let k=0;k<12;k++){
    const u=k/12,p=at(u,.38+.145*sin(5*tau*u),.025);
    ball(...p,.064,.059,.06,k%3?orange:ivory,6);
  }
}
function crate({box},x,y,z,m){
  box(x,y+.11,z,.79,.216,.515,m);
  box(x,y+.235,z,.834,.055,.56,m);
  box(x,y+.266,z,.743,.017,.463,ink);
  for(const s of [-1,1]){
    box(x+s*.397,y+.15,z,.018,.066,.244,iron);
    for(const j of [-1,0,1])box(x+.313*j,y+.123,z+s*.258,.04,.195,.033,m);
  }
}


// Double-ended fishing hull. t runs aft to forward. All rails, planks and
// fittings sample this one cambered sheer including the upswept stem.
function sheer(t){
  const q=2*t-1;
  return .887+.225*q*q+.101*q+.074*t**6;
}
function beam(t){
  const q=2*t-1;
  return .018+1.537*max(0,1-q*q)**.735*(1-.11*q);
}
function rail(t,s,offset=0,lift=0){
  return [(beam(t)+offset)*s,sheer(t)+lift,9*t-4.5];
}
// Small hand-painted names, draped over the same triangles as each bow.
// Curves reverse on the opposite side to keep both readings left to right.
function portName(draw,side,name,color){
  const glyphs={
    O:[[[.13,0],[0,.19],[0,.81],[.13,1],[.87,1],[1,.81],[1,.19],[.87,0],[.13,0]]],
    N:[[[0,1],[0,0],[1,1],[1,0]]],
    A:[[[0,1],[.44,0],[.56,0],[1,1]],[[.21,.638],[.79,.638]]],
    M:[[[0,1],[0,0],[.5,.56],[1,0],[1,1]]],
    R:[[[0,1],[0,0],[.81,0],[1,.14],[1,.37],[.81,.523],[0,.523]],[[.52,.523],[1,1]]],
    L:[[[0,0],[0,1],[1,1]]],
    S:[[[.96,.1],[.79,0],[.132,0],[0,.126],[0,.36],[.19,.467],[.82,.54],[1,.63],[1,.87],[.87,1],[.164,1],[0,.863]]]
  };
  function panel(x,y){
    const t=.81-side*.027*(x-1.98),v=(sheer(t)-.383-.231*y+.723)/(sheer(t)+.694);
    const m=t*24,n=v*6,i=Math.floor(m),j=Math.floor(n);
    const a=m-i,b=n-j,corner=(di,dj)=>hullPoint((i+di)/24,(j+dj)/6,side);
    const p=corner(0,0),q=corner(1,1),r=a>b?corner(1,0):corner(0,1);
    const actual=p.map((u,k)=>u*(1-max(a,b))+q[k]*min(a,b)+r[k]*abs(a-b));
    actual[0]+=side*.009;
    return actual;
  }
  for(const [i,ch] of [...name].entries())for(const run of glyphs[ch]){
    for(let j=1;j<run.length;j++){
      const [x,y]=run[j-1],[u,v]=run[j],k=.088/Math.hypot(x-u,y-v);
      draw.grid(2,1,(a,b)=>{
        const w=(2*b-1)*k;
        return panel(i*1.464+lerp(x,u,a)+(y-v)*w,lerp(y,v,a)+(u-x)*w);
      },color);
    }
  }
}
function hullPoint(t,v,s){
  const q=2*t-1;
  return [s*beam(t)*(.119+.91*sin(1.81*v)),lerp(-.723+.107*q*q,sheer(t),v),
    4.5*q*(1-.174*(1-v)**2)];
}
function hull(draw,belt,keel,name){
  const {box,grid,bar,tube,peg}=draw;
  for(const s of [-1,1]){
    // Keel, dark antifouling, ivory strakes and the two raised rubbing bands.
    grid(24,6,(t,v)=>hullPoint(t,v,s),ivory,(_,v)=>.54+.49*v);
    portName(draw,s,name,ink);
    const beltPoint=(t,v)=>{
      const q=t*2-1,f=(v+.723-.107*q*q)/(sheer(t)+.723-.107*q*q);
      return [s*(beam(t)*(.119+.91*sin(1.81*f))+.017),v,q*4.5*(1-.174*(1-f)**2)];
    };
    grid(24,2,(t,v)=>beltPoint(t,lerp(-.44,.19+.048*cos(tau*t),v)),keel);
    for(const [y,h,m,k] of [[-.165,.098,belt,.029],[-.061,.066,oak,.033],[-.246,.037,belt,.032]]){
      grid(24,1,(t,v)=>rail(t,s,k,y+v*h),m);
    }
    tube(teak,.049,line(24,t=>rail(t,s,.018,.026)),5);
    grid(24,1,(t,v)=>rail(t,s,.015+.042*v,.074-.016*v),pine);
    grid(24,1,(t,v)=>rail(t,s,-.118*v,.014),ivory);
    grid(24,1,(t,v)=>rail(t,s,-.117,-.115*v),cream);
    for(const t of [.14,.205,.274,.712,.793,.856]){
      grid(2,1,(u,v)=>rail(t+(u-.5)*.028,s,.046,-.222+.052*v),ink);
    }
    for(const t of [.166,.326,.68,.838]){
      const [x,y,z]=rail(t,s,-.062);
      peg(x,y,z,.032,.139,teak,7);
      bar(chrome,.025,[x,y+.096,z-.088],[x,y+.096,z+.088],6);
    }
  }
  // Real teak strips run fore and aft. Leave thin dark caulked seams.
  const deck=(u,t,dy=0)=>[u*beam(t),sheer(t)-.096+.058*(1-u*u)+dy,9*t-4.5];
  grid(16,4,(u,v)=>deck(v*2-1,u),0x835437);
  for(let i=-7;i<=7;i++)grid(16,1,(u,v)=>deck((i-.467+v*.934)/7.51,u,.009),
    [0xd08946,0xe2a560,0xd69352][(i+9)%3]);
  // Traditional cap de mort finial above the painted stem.
  for(const dir of [-1,1]){
    const z=dir*4.505,y=sheer(dir>0?1:0);
    // Let the stem overlap the keel even where the bow tucks under.
    tube(ivory,.092,line(6,v=>[0,lerp(-.616,y+.061,v),z*(1-.174*(1-v)**2)]),7);
    peg(0,y,z,.087,dir>0?.373:.153,belt);
    if(dir>0){
      peg(0,y+.296,z,.142,.07,oak);
      peg(0,y+.357,z,.106,.109,teak);
      peg(0,y+.463,z,.138,.055,oak);
    }
  }
  box(0,.962,2.452,1.095,.144,.928,teak);
  box(0,1.048,2.452,1.027,.058,.867,ivory);
  for(let j=-2;j<=2;j++)box(0,1.084,2.456+j*.133,.841,.02,.056,oak);
  box(0,.904,-3.249,1.7,.146,.536,teak);
  box(0,.986,-3.249,1.73,.051,.53,pine);
  // Stanchions and low stainless pulpit, curved round the cap.
  for(const side of [-1,1]){
    const at=(t,h)=>rail(t,side,-.037,h);
    for(const t of [.733,.847,.942])bar(chrome,.022,at(t,.035),at(t,.483));
    tube(chrome,.026,line(9,v=>at(.728+.268*v,.483)),6);
  }
}
function fenders(draw,s,locations){
  for(const [i,t] of locations.entries()){
    const [x,y,z]=rail(t,s,.244),h=.307+.05*sin(23*t);
    draw.tube(cream,.016,[rail(t,s,-.058,.026),[x,y-.062,z],[x,y-h,z]],5);
    const p=y-h-.246;
    draw.ball(x,p,z,.145,.316,.145,i%3===1?blue:white,8);
    draw.peg(x,p+.188,z,.12,.098,i%3===1?ivory:blue,8);
    draw.peg(x,p-.252,z,.093,.073,blue,8);
  }
}
function mast({bar,peg,tube,face},z,h,col){
  const top=[0,h,z+.337];
  tube(oak,t=>.088-.051*t,[[0,.8,z],top],10);
  peg(0,h,z+.337,.061,.108,brass);
  bar(iron,.043,[-.361,h-.349,z+.312],[.361,h-.349,z+.312],7,true);
  for(const s of [-1,1]){
    bar(iron,.013,rail(.724,s,-.041,.024),top,4);
    tube(cream,.014,[rail(.226,s,-.029,.048),h<6?[1.117*s,2.756,-.929]:[.989*s,2.307,-2.781],[0,h-.22,z+.31]],4);
  }
  bar(cream,.014,top,[0,1.546,4.49],4);
  for(let j=0;j<5;j++){
    const at=(t,d)=>[.089*sin(t*6),h-.078-d*(1-t)+.043*sin(t*7),z+.332-.976*t];
    const t=j/5,k=(j+1)/5;
    face(col,at(t,0),at(t,.37),at(k,.37),at(k,0));
  }
}
function bridge(draw,belt){
  const {box,bar,peg,tube,grid}=draw;
  // Raked pilothouse, inset panes, varnished mullions and a brass horn.
  box(0,1.248,.299,2.11,.88,2.246,ivory);
  box(0,1.633,.299,2.204,.112,2.354,belt);
  box(0,2.071,.25,1.926,.829,2.095,ink);
  box(0,2.525,.237,2.18,.103,2.534,teak);
  box(0,2.62,.243,2.284,.132,2.611,ivory);
  box(0,2.692,.235,2.264,.052,2.574,belt);
  for(const s of [-1,1]){
    for(let i=-1;i<=1;i++){
      const z=.25+i*.674;
      box(s*.975,2.061,z,.049,.665,.574,0x195364);
      grid(1,1,(u,v)=>[s*1.002,2.14+.23*v,z-.267+.465*u+.061*v],0x508c95);
      for(const dz of [-.315,.315])box(s*1.007,2.083,z+dz,.083,.816,.066,oak);
      box(.632*i,2.072,.25+s*1.054,.541,.687,.053,0x26576a);
      box(.632*i,2.238,.25+s*1.084,.522,.187,.021,0x4d7d89);
    }
    for(const x of [-.938,-.315,.315,.938])box(x,2.061,.25+s*1.081,.057,.832,.073,oak);
    for(const dz of [-.45,.19,.851]){
      const p=[1.058*s,1.369,dz];
      bar(brass,.162,p,[1.098*s,p[1],dz],12,true);
      bar(ink,.12,[1.089*s,p[1],dz],[1.112*s,p[1],dz],12,true);
    }
    box(.91*s,2.708,.98,.293,.156,.26,s>0?green:red);
    tube(chrome,.024,[[s*1.084,1.484,-.65],[s*1.113,1.637,-.65],[s*1.113,1.637,1.21],[s*1.084,1.484,1.21]]);
  }
  box(0,1.526,-.879,.736,1.327,.089,teak);
  box(0,1.717,-.932,.594,.752,.052,ink);
  ring(draw,(x,y)=>[x,1.704+y,-1.012],.272,.061);
  peg(0,2.714,.554,.105,.253,iron);
  peg(0,2.957,.554,.312,.157,white,14);
  peg(.675,2.701,.225,.022,1.546,iron,6);
  tube(brass,t=>.037+.101*t*t,[[-.61,2.813,.39],[-.61,2.813,.652],[-.61,2.813,.788]],9);
  bar(ink,.111,[-.61,2.813,.774],[-.61,2.813,.792],10,true);
  // Hauling gantry over the aft deck, winch drum and buoy line.
  for(const s of [-1,1]){
    bar(belt,.046,[s*.962,.898,-2.48],[s*.916,2.67,-2.92]);
    bar(chrome,.033,[s*.959,.898,-1.75],[s*.941,2.18,-2.789]);
    bar(iron,.291,[s*.24,1.262,-2.57],[s*.291,1.262,-2.57],10,true);
    bar(iron,.069,[s*.258,.934,-2.57],[s*.258,1.287,-2.57]);
  }
  bar(belt,.056,[-.98,2.67,-2.92],[.98,2.67,-2.92]);
  bar(chrome,.195,[-.241,1.26,-2.57],[.241,1.26,-2.57],12);
  tube(cream,.014,[[0,1.26,-2.732],[0,2.691,-2.92],[0,1.78,-3.285]]);
  draw.ball(0,1.667,-3.285,.143,.183,.143,orange);
}
function awning(draw,col){
  const {box,bar,tube,grid}=draw;
  box(0,1.064,.72,2.19,.486,1.89,ivory);
  box(0,1.368,.72,2.29,.166,1.956,teak);
  box(0,1.464,.72,2.237,.074,1.906,cream);
  for(const s of [-1,1]){
    for(const z of [-2.739,-.422]){
      bar(chrome,.027,[s*1.073,.813,z],[s*1.08,2.218,z]);
    }
    box(s*1.086,1.138,.716,.057,.186,1.438,ink);
  }
  const pt=(x,z,d=0)=>[1.176*x,2.322-.155*x*x-.072*cos(PI*z)+d,-1.585+1.289*z];
  for(let i=0;i<8;i++)grid(2,8,(u,v)=>pt((i+u)/4-1,2*v-1),i%2?col:ivory);
  for(const s of [-1,1]){
    tube(cream,.023,line(9,t=>pt(s,t*2-1)));
    grid(12,1,(u,v)=>pt(s,u*2-1,-v*(.142-.024*cos(10*PI*u))),col);
  }
}
function lateen(draw){
  const a=[.153,1.77,3.904],b=[.153,6.816,-3.986];
  draw.bar(oak,.062,a,b,8,true);
  // Tied-down triangular sail. The ochre yard stays visible above the folds.
  draw.tube(ivory,t=>.044+.124*sin(PI*t)**.61,line(16,t=>{
    const [x,y,z]=between(a,b,t);return [x,y-.185*sin(t*PI),z];
  }),7);
  for(let j=1;j<10;j++){
    const t=j/10,[x,y,z]=between(a,b,t),r=.058+.103*sin(PI*t)**.61;
    draw.tube(teak,.018,line(9,q=>[x+r*cos(tau*q),y-.161*sin(PI*t)+.888*r*sin(tau*q),z+.567*r*sin(tau*q)]),4);
  }
  draw.bar(cream,.019,[0,6.31,1.439],[.151,4.788,-.811],4);
  draw.bar(cream,.013,[.153,1.77,3.904],[0,1.412,4.481],4);
}


function bitt(draw,x,y,z){
  draw.box(x,y+.027,z,.365,.065,.344,iron);
  draw.peg(x,y+.051,z,.098,.202,ink);
  draw.peg(x,y+.235,z,.153,.071,brass);
  draw.peg(x,y+.117,z,.119,.09,cream);
  return [x,y+.16,z];
}
function moor(draw,make,t,s,anchor){
  // The weighted rings of the hawser follow the fairlead by the gunwale,
  // with zero motion where the second eye goes over the quay bollard.
  const boat=make(...rail(t,s,-.05,.102));
  draw.world();
  draw.tube(cream,.024,arc(anchor,boat,.201),6,t=>t);
}
function buoy(d,x,z,scale=1){
  const y=sea;
  d.ball(x,y+.075*scale,z,.238*scale,.283*scale,.238*scale,orange,10);
  d.peg(x,y+.304*scale,z,.091*scale,.112*scale,cream);
  d.peg(x,y+.401*scale,z,.055*scale,.046*scale,ink);
}
function tender(draw){
  const {bar,box,grid,tube}=draw;
  for(const sign of [-1,1]){
    const side=t=>[sign*(.021+.91*(4*t*(1-t))**.72),.467+.203*(2*t-1)**2,4.8*t-2.4];
    const section=(t,v)=>{
      const [x,y,z]=side(t);
      return [x*(.14+.86*sin(1.58*v)),lerp(-.31,y,v),z*(.882+.118*v)];
    };
    grid(18,5,section,white);
    tube(blue,.055,line(18,side));
    // Meet the third ring of the hull exactly, even at the pinched ends.
    grid(18,1,(t,v)=>{
      const [x,y,z]=section(t,.6);return [x*v,y,z];
    },oak);
    tube(ivory,.039,line(5,v=>section((sign+1)/2,v)),6);
    bar(pine,.031,[.48*sign,.524,-1.227],[.296*sign,.578,1.16]);
    box(sign*.466,.524,-1.425,.128,.053,.48,pine);
  }
  for(const z of [-1.159,0,1.159])box(0,.417,z,z?1.262:1.766,.103,.272,cream);
  draw.peg(0,.56,2.379,.064,.293,blue);
  draw.peg(0,.773,2.379,.091,.054,ivory);
}
const berths=[
  [-20.99,jettyZ-4.025,PI/2,1,.38],
  [-22.584,jettyZ+3.82,-PI/2,.938,2.74],
  [-35.23,jettyZ+1.18,.018,.863,4.217],
  [-22.64,canalZ-6.1,-1.481,1,5.568]
];
function fishing(draw,fixed){
  // The main pair flank the footbridge. Both leave a lane to the outer T.
  const one=draw.frame(...berths[0]);
  hull(draw,green,0x92382b,'ONA');bridge(draw,green);mast(draw,1.811,5.44,orange);
  fenders(draw,-1,[.166,.37,.562,.679]);fenders(draw,1,[.231,.67]);
  net(draw,.53,.87,-1.649,.688,.608,.699);
  crate(draw,-.651,.86,-1.67,blue);coil(draw,0,1.108,2.463,.339);
  moor(draw,one,.166,-1,bitt(fixed,-24.791,-.118,jettyZ-1.488));
  moor(draw,one,.838,-1,bitt(fixed,-17.352,-.118,jettyZ-1.488));
  const two=draw.frame(...berths[1]);
  hull(draw,blue,0x0c536e,'MAR');awning(draw,blue);mast(draw,1.145,6.626,red);lateen(draw);
  fenders(draw,-1,[.233,.483,.665]);fenders(draw,1,[.188,.688]);
  ring(draw,(x,y)=>[x,1.118+y*.095,-3.312+y],.278,.071);
  coil(draw,.67,.883,-1.49,.31);
  moor(draw,two,.166,-1,bitt(fixed,-18.656,-.118,jettyZ+1.486));
  moor(draw,two,.838,-1,bitt(fixed,-26.457,-.118,jettyZ+1.486));
  const three=draw.frame(...berths[2]);
  hull(draw,red,0x1e5871,'SAL');mast(draw,1.761,5.035,blue);bridge(draw,red);
  fenders(draw,-1,[.21,.463,.663]);fenders(draw,1,[.364,.676]);
  crate(draw,.49,.872,-1.722,cyan);
  moor(draw,three,.166,1,bitt(fixed,-33.246,-.087,jettyZ-1.98));
  moor(draw,three,.838,1,bitt(fixed,-33.246,-.087,jettyZ+4.32));
  const four=draw.frame(...berths[3]);
  tender(draw);draw.world();buoy(fixed,-26.64,canalZ-5.69);
  draw.tube(cream,.019,arc([-26.64,sea+.396,canalZ-5.69],four(0,.742,2.38),.216),5,t=>t);
}
function ladder(draw,x,y,z,side){
  for(const k of [-1,1]){
    const i=x+k*.296;
    draw.tube(chrome,.035,[[i,y,z-.236*side],[i,y+.32,z-.236*side],[i,y+.41,z-.173*side],
      [i,y+.452,z+.023*side],[i,y+.361,z+.136*side],[i,y-1.308,z+.136*side]],7);
  }
  for(let k=0;k<5;k++)draw.box(x,y-.282*k,z+.136*side,.596,.05,.124,chrome);
}
function jetty(d){
  const {box,peg,tube,bar}=d;
  // Flush threshold at the 5.50 m gap in the seawall. Two shallow steps
  // down to the timber deck. The piling sleeves continue below low water.
  box(-12.49,-1.193,jettyZ,2.38,2.308,5.17,0x9d8474);
  for(let i=0;i<5;i++)box(-12.49,.033,jettyZ-2.072+i*1.036,2.38,.138,1.022,cream);
  box(-14.309,-.708,jettyZ,1.267,1.403,4.37,0xd0b597);
  for(const s of [-1,1]){
    box(-22.529,-.468,jettyZ+s*1.215,15.261,.536,.292,teak);
    box(-22.529,-.289,jettyZ+s*1.79,15.261,.207,.126,oak);
    for(let i=0;i<6;i++){
      const x=-15.29-i*2.853,z=jettyZ+s*1.755;
      peg(x,-2.474,z,.142,2.765,teak);
      peg(x,.264,z,.154,.067,iron);
      peg(x,.332,z,.132,.036,pine);
      peg(x,-1.136,z,.148,.407,0x2c5951);
      box(x,-.437,z-s*.221,.297,.31,.408,oak);
      if(i===5)continue;
      bar(teak,.084,[x,-1.24,z],[x-1.337,-.37,z],6);
      if(i===2||i===4){
        // Suspended rubber tyres, held by a doubled white line.
        const a=z+s*.161;
        tube(cream,.019,[[x,.191,z],[x-.25,-.094,a],[x-.426,-.34,a],[x-.317,-.186,z]]);
        tube(ink,.092,line(20,t=>[x-.426+.256*sin(t*tau),-.608+.256*cos(t*tau),a]),7);
      }
    }
  }
  const wood=[0xbd865f,0xa57150,0xce9666,0xc29168,0xb57a52];
  const start=-14.94,span=15.11/53;
  for(let i=0;i<53;i++){
    const x=start-(i+.5)*span;
    box(x,-.191,jettyZ,span-.011,.146,3.654,wood[(i*7+i*i*3)%5]);
    if(i%3===1)for(const s of [-1,1]){
      const z=jettyZ+s*1.235;
      d.face(iron,[x-.019,-.113,z-.019],[x-.019,-.113,z+.019],[x+.019,-.113,z+.019],[x+.019,-.113,z-.019]);
    }
  }
  ladder(d,-27.89,-.118,jettyZ-1.83,-1);
  box(-15.72,.512,jettyZ+1.37,.131,1.303,.141,iron);
  box(-15.72,1.173,jettyZ+1.37,.229,.065,.211,brass);
  ring(d,(x,y)=>[-15.72+x,.671+y,jettyZ+1.247],.355,.079);
  coil(d,-19.16,-.118,jettyZ-1.01,.434);
  coil(d,-25.36,-.118,jettyZ+1.024,.331);
  crate(d,-16.623,-.118,jettyZ+1.235,0x247f97);
  crate(d,-16.756,.161,jettyZ+1.212,orange);
  crate(d,-17.531,-.118,jettyZ+1.212,blue);
}
function mole(d){
  const {box,peg,bar,tube}=d;
  // A short T with navigable openings on both sides. The orange floats
  // and drying nets are kept on its deck, outside the basins.
  const mid=jettyZ+1.42;
  box(-31.763,-1.469,mid,3.431,2.304,10.74,0xb49b7e);
  for(const side of [-1,1]){
    const x=-31.763+side*1.757;
    box(x,-1.056,mid,.119,.41,10.76,0x466765);
    for(let i=0;i<8;i++){
      const m=[0xc7a88b,0xc2ac92,0xd7b594,0xbda284][(i*3)%4];
      box(x,-.605,mid+(i-3.5)*1.343,.131,.539,1.326,m);
    }
    if(side===1)for(const z of [-3.72,2.61,6.31])bitt(d,x-.245,-.087,jettyZ+z);
  }
  for(let i=0;i<9;i++)box(-31.763,-.208,mid+(i-4)*1.2,3.628,.242,1.188,
    [0xe3c6a2,0xf5dcb4,0xefd0a9][i%3]);
  for(let i=0;i<3;i++)crate(d,-32.94,-.087,jettyZ+1.21+.626*i,i%2?green:blue);
  net(d,-31.332,-.087,jettyZ+3.12,.898,.636,1.236);
  net(d,-31.437,-.087,jettyZ+5.428,.861,.461,1.022);
  coil(d,-31.379,-.087,jettyZ-1.763,.654);
  for(let i=0;i<5;i++)d.ball(-32.64+.126*sin(i),.159,jettyZ-1.38+i*.514,.229,.266,.231,i%2?orange:ivory);
  // Low port-hand marker at the entrance, kept below the distant yacht masts.
  const z=jettyZ-3.04,x=-31.834;
  peg(x,-.087,z,.76,.37,cream,12);
  peg(x,.273,z,.507,.276,iron,12);
  for(let j=0;j<5;j++)peg(x,.531+.596*j,z,.41-j*.03,.596,j%2?white:red,12);
  peg(x,3.512,z,.622,.142,red,12);
  peg(x,3.654,z,.245,.467,0xffb555);
  peg(x,4.121,z,.326,.086,red);
  for(let j=0;j<9;j++){
    const a=j*tau/9,tip=[x+.526*sin(a),4.117,z+.526*cos(a)];
    bar(red,.022,[tip[0],3.64,tip[2]],tip,5);
  }
  tube(red,.024,line(18,t=>[x+.526*sin(t*tau),4.117,z+.526*cos(t*tau)]),5);
  ring(d,(i,j)=>[-29.898,.52+j,jettyZ+2.088+i],.346,.078);
  box(-30.03,.348,jettyZ+2.088,.107,1.24,.122,iron);
}


// The smaller landing follows the canal, on the viewer's right from the
// arches. The opposite bank stops short of the green entrance marker.
function channel(d){
  const {box,peg,bar,face,tube}=d;
  const stone=0xd0b590,rock=0x997f67;
  function bank(z,length,width,top){
    const x=-11.3-length*.5;
    box(x,top-1.314,z,length,2.276,width,rock);
    const n=Math.round(length/1.57),step=length/n;
    for(let j=0;j<n;j++){
      const a=-11.3-step*(j+.5);
      box(a,top-.1,z,step-.01,.2,width+.066,[0xefddbf,0xf8eace,0xe0c8a8,0xecd5b4][j%4]);
      for(const sign of [-1,1]){
        box(a,top-.488,z+sign*(width*.5-.025),step-.024,.574,.092,
          [0xc4a58a,0xceb796,0xbba28d][j%3]);
      }
    }
    for(const sign of [-1,1]){
      box(x,-.936,z+sign*(width*.5-.011),length,.281,.072,0x537068);
      box(x,top+.007,z+sign*(width*.5-.19),length,.014,.143,stone);
    }
  }
  const near=canalZ-1.453,far=canalZ-11.29;
  bank(canalZ,24.36,3.49,.102);
  bank(canalZ-12.21,22.03,2.54,.072);
  for(const x of [-14.55,-20.13,-24.06,-29.76,-33.018]){
    bitt(d,x,.102,near);
    if(x>-31)bitt(d,x-.91,.072,far);
  }
  for(let j=0;j<6;j++){
    const x=-12.13-3.966*j;
    peg(x,-1.4,near-.34,.116,1.69,teak);
    peg(x,.287,near-.34,.124,.063,iron);
    if(j<5)tube(cream,.021,arc([x,.243,near-.37],[x-3.966,.243,near-.37],.333),4);
  }
  // Dark vaulted outlet beneath the promenade. Radial voussoirs and a
  // recessed throat let the channel read in the low reverse direction.
  const centre=canalZ-6.39;
  const arch=(t,r,x)=>[x,-.978+sin(t*PI)*r*1.074,centre+3.66*r*cos(t*PI)];
  box(-11.51,-.59,centre,.34,1.34,9.65,stone);
  for(let j=0;j<17;j++){
    const a=j/17,b=(j+1)/17;
    const x=j===8?-11.94:-11.878;
    face(0x183844,[-11.704,-1.17,centre],arch(a,.787,-11.704),arch(b,.787,-11.704));
    face(0x514745,arch(a,.783,-11.7),arch(b,.783,-11.7),arch(b,.783,x),arch(a,.783,x));
    face([0xb79979,0xdabc92,0xefd7af][j%3],arch(a,.78,x),arch(b,.78,x),
      arch(b,.997,x),arch(a,.997,x));
    face(0x97775a,arch(a,.997,x),arch(b,.997,x),arch(b,.997,-11.61),arch(a,.997,-11.61));
  }
  // Cleats, timber rubbing strips, boarding steps, rescue ring and port light.
  for(const x of [-13.34,-15.54,-27.72,-29.4]){
    box(x,-.487,far+.43,.204,1.43,.209,teak);
    box(x,-.382,far+.56,.254,.913,.08,ink);
  }
  ladder(d,-27.32,.102,canalZ-1.77,-1);
  coil(d,-24.61,.102,near+.65,.462);
  box(-30.09,.69,canalZ+1.365,.096,1.25,.14,teak);
  ring(d,(x,y)=>[-30.09+x,.746+y,canalZ+1.235],.354,.078);
  const x=-34.46,z=canalZ-.252;
  peg(x,.102,z,.59,.244,stone,10);
  peg(x,.338,z,.317,.77,green,10);
  peg(x,1.102,z,.28,.489,ivory,10);
  peg(x,1.585,z,.261,.454,green,10);
  peg(x,2.033,z,.398,.076,ink,10);
  peg(x,2.107,z,.173,.325,0x93ffd8);
  peg(x,2.43,z,.247,.065,green);
  for(const s of [-1,1])bar(ink,.023,[x+s*.221,2.086,z],[x+s*.221,2.44,z],4);
}

// Give the beauty and shadow passes exactly the same water motion. At any
// seek time a cleat and its line share a displacement. The stone end stays put.
function afloat(mat,clock){
  mat.customProgramCacheKey=()=>'pollenca-mooring-v1';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.portClock=clock;
    shader.vertexShader=`
      uniform float portClock;
      attribute vec4 mooring;
      vec3 floatAngles(){
        float t=portClock*1.53+mooring.z;
        return vec3(.011*sin(t*.83+mooring.z),.008*cos(t*.59),.014*cos(t))*mooring.w;
      }
      vec3 buoyant(vec3 p){
        float t=portClock*1.53+mooring.z;
        vec3 drift=vec3(.039*cos(.79*t),.048*sin(t)+.013*sin(t*1.74),.031*sin(t*.64));
        return p+mooring.w*drift+cross(floatAngles(),p-vec3(mooring.x,${sea},mooring.y));
      }
    `+shader.vertexShader
      .replace('#include <begin_vertex>','vec3 transformed=buoyant(position);')
      .replace('#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nobjectNormal+=cross(floatAngles(),objectNormal);');
  };
  return mat;
}

// The game's sea is a lit plane without projected shadows. One local batch
// adds soft contact at the quay, beneath each hull and along the timber piles.
// It only attenuates the underlying sea, so the same mask works after dark.
function waterContact(kit,clock,moorings,bathingArea){
  const xyz=[],shape=[],axis=[],idx=[];
  // -1 circular contact, 0 jetty, 1 moored boat, 2 distant hull, 3 with mast
  function patch(x,z,yaw,w,d,kind=0){
    const c=cos(yaw),s=sin(yaw),i=xyz.length/3;
    const pad=kind<0?.885:kind===3?4.2:kind?1.54:1.07;
    for(const [u,v] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
      const a=u*(w+pad),b=v*(d+pad);
      xyz.push(x+c*a+s*b,sea+.008,z+c*b-s*a);
      shape.push(a,b,w,d);
      axis.push(c,s,kind);
    }
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  for(const [x,z,yaw,k] of berths.slice(0,3))patch(x,z,yaw,1.51*k,4.31*k,1);
  const [x,z,yaw]=berths[3];
  patch(x,z,yaw,.852,2.37,1);
  patch(-31.763,jettyZ+1.42,0,1.887,5.39);
  patch(-22.533,jettyZ,0,7.69,1.846);
  patch(-13.655,jettyZ,0,1.234,2.422);
  patch(-24,canalZ,0,11.56,1.74);
  patch(-22.82,canalZ-12.21,0,10.44,1.25);
  for(const {x,z,r} of bathingArea)patch(x,z,0,r,r,-1);
  for(const berth of moorings){
    const {x,z,angle,k,mast}=berth;
    patch(x,z,angle,1.14*k,3.73*k,mast?3:2);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('edge',new T.Float32BufferAttribute(shape,4));
  g.setAttribute('basis',new T.Float32BufferAttribute(axis,3));
  g.setIndex(idx);
  const material=new T.ShaderMaterial({
    uniforms:{portClock:clock},transparent:true,depthWrite:false,
    blending:T.MultiplyBlending,premultipliedAlpha:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      attribute vec4 edge;
      attribute vec3 basis;
      varying vec4 vEdge;
      varying vec3 vAxis;
      varying vec2 water;
      void main(){
        vEdge=edge;water=position.xz;
        // Cine translates and scales the quay around the subject. Compute
        // the viewing ray in world space, then rotate it into the berth.
        vec3 eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
        vec2 ray=vec2(dot(eye,modelMatrix[0].xyz),dot(eye,modelMatrix[2].xyz));
        vAxis=vec3(mat2(basis.x,basis.y,-basis.y,basis.x)*ray,basis.z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float portClock;
      varying vec4 vEdge;
      varying vec3 vAxis;
      varying vec2 water;
      float edgeAt(vec2 p,vec2 size){
        if(vAxis.z<.5){
          vec2 d=abs(p)-size;
          return length(max(d,vec2(0.)))+min(max(d.x,d.y),0.);
        }
        float q=clamp(p.y/size.y,-1.,1.);
        float w=size.x*pow(max(0.,1.-q*q),.735)*(1.-.11*q);
        return max(abs(p.y)-size.y,abs(p.x)-w);
      }
      void main(){
        float t=portClock;
        float fold=sin(dot(water,vec2(4.2,10.8))+t*1.62);
        float wave=.62*sin(dot(water,vec2(9.,-6.1))-t+fold)+.38*sin(water.y*14.3+t);
        vec2 p=vEdge.xy,size=vEdge.zw;
        vec2 view=normalize(vAxis.xy+vec2(.0001));
        if(vAxis.z<-.5){
          // Shared by buoy rings, waders and bathingArea. Soft underwater
          // occlusion and a shorter broken reflection on the camera side.
          float r=size.x;
          float core=1.-smoothstep(.12*r,1.39*r+.29,length(p)+.04*wave);
          vec2 offset=p-view*(.28+.067*wave);
          float wake=1.-smoothstep(.03,r*.87+.21,length(offset)+.052*wave);
          float band=sin(length(p)*31.-t*2.6+.47*wave);
          float shade=.37*core+.23*wake+.055*band*core;
          gl_FragColor=vec4(mix(vec3(1.),vec3(.029,.246,.305),shade),1.);
          return;
        }
        float edge=edgeAt(p,size);
        float shadow=edgeAt(p-vec2(.24,.06),size);
        float a=1.-smoothstep(-.08,.56,edge+.037*wave);
        float b=1.-smoothstep(.0,1.21,shadow+.111*wave);
        float shimmer=1.-smoothstep(.02,.82,abs(edgeAt(p-view*(.54+.26*wave),size)));
        float contact=clamp(.56*a+.284*b+.215*shimmer*(.8+.26*fold),0.,.92);
        // A broken sliver of mast lies along the reflected eye ray.
        // Fold the distant boats into the same pass as the quay.
        if(vAxis.z>2.5){
          float reach=dot(p,view);
          float crossRay=dot(p,vec2(-view.y,view.x))+.125*wave;
          float mast=1.-smoothstep(.04,.21,abs(crossRay));
          contact+=.32*mast*(.69+.31*wave)*smoothstep(.0,.7,reach)*(1.-smoothstep(.7,4.1,reach));
        }
        gl_FragColor=vec4(mix(vec3(1.),vec3(.024,.235,.323),min(.92,contact)),1.);
      }`
  });
  const m=new T.Mesh(g,material);
  m.name='pollenca-contacte';
  m.renderOrder=-1;
  kit.distant(m,141);
}

export function marina(kit,u,moorings=[],bathingArea=[]){
  waterContact(kit,u.skogTime,moorings,bathingArea);
  const dock=yard(),boats=yard(true);
  jetty(dock);mole(dock);channel(dock);fishing(boats,dock);
  const fixed=new T.Mesh(dock.finish(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  fixed.name='pollenca-moll-vell';
  const fleet=new T.Mesh(boats.finish(),afloat(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),u.skogTime));
  fleet.name='pollenca-llauts';
  fleet.customDepthMaterial=afloat(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}),u.skogTime);
  fleet.material.addEventListener('dispose',()=>fleet.customDepthMaterial.dispose());
  for(const mesh of [fixed,fleet]){
    // The closed joinery casts from its back faces. A two-sided depth pass
    // would self-shadow across the diagonals of the deck boards in Cine.
    mesh.material.shadowSide=T.BackSide;
    mesh.castShadow=mesh.receiveShadow=true;
    kit.distant(mesh,212);
  }
  if(!fleet.geometry.boundingSphere)fleet.geometry.computeBoundingSphere();
  fleet.geometry.boundingSphere.radius+=.25;
}
