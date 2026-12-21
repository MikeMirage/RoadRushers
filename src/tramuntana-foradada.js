import * as T from 'three';
import {surface} from './tramuntana-relleu.js';
import {faceMaterial} from './tramuntana-estrats.js';
import {marinaCoast} from './tramuntana-badia.js';
import {orchard} from './tramuntana-olivar.js';
import {outcrops} from './tramuntana-cingle.js';

const {sin,cos}=Math;
const point=(x,y,z)=>new T.Vector3(x,y,z);
const shade=(hex,light=1)=>new T.Color(hex).multiplyScalar(light);
const join=(a,b,t)=>a.clone().lerp(b,t);

// Local coordinates in metres. Z runs along the neck out to sea. The
// cape, its wave line and all the plantings use the same cross sections.
function capeFrame(c,s){
  const p=c.at(s.foradada/c.length),angle=.287;
  const f=cos(angle),r=sin(angle);
  return ({x,y,z})=>point(p.x+10+f*z-r*x,y,p.z+35+f*x+r*z);
}

const faceDepth=(x,y)=>349+.71*x+.107*y+2.1*sin(.21*x-.124*y)+.95*cos(x*.52+y*.21);

// The whole face is a ring. The throat narrows and drops on the seaward
// side, letting the sea and daylight through from both directions.
function forat(face,base){
  const profile=[
    [-14,-5],[-11,12],[-7,22],[1,27],[13,33],[16,37],[18,43],[24,46],[33,49],
    [43,56],[50,61],[58,63],[63,66],[71,67],[76,70],[81,70.5],[83,68],[83,61],
    [85,56],[84,51],[85,45],[86,39],[89,33],[94,29],[95,24],[97,19],[96,15],
    [99,10],[100,6],[104,2],[106,-5],[94,-6],[81,-6],[71,-7],[61,-6],[50,-6],
    [41,-6],[30,-7],[17,-5],[5,-6]
  ];
  const rings=profile.map(([x,y],i)=>{
    const a=Math.atan2(y-28.5,x-59.5);
    const r=1+.082*sin(3*a+.5)+.057*sin(6*a)+.043*cos(11*a);
    const dx=cos(a)*r,dy=sin(a)*r;
    const lip=(w,h,z=0)=>{
      const u=59.5+w*dx,m=28.5+h*dy;
      return point(u,m,faceDepth(u,m)+z);
    };
    const cap=i>=2&&i<=15;
    const corner=point(x,y-(cap?3+.88*sin(i*1.32):0),faceDepth(x,y));
    const inside=lip(7.34,9.26,-.46);
    const strip=[corner];
    for(const t of [.23,.57,.82]){
      const p=join(corner,inside,t);
      p.z=faceDepth(p.x,p.y);
      strip.push(p);
    }
    strip.push(inside,lip(6.72,8.37,2.2+cos(a)),lip(5.36,6.97,6.93+1.5*sin(a)));
    strip.push(point(58.4+4.74*dx,27.2+5.94*dy,409+.8*dx+1.1*cos(5*a)));
    strip.push(point(60.1+5.43*dx,25.3+6.71*dy,422+1.2*sin(2*a)));
    strip.push(point(.9*x+4,.86*y-.4,446+5.3*cos(a*3)+2*sin(i*.44)));
    return strip;
  });
  const opening=[0x755a49,0x937253,0x463a32,0x2e2824,0x857359];
  for(let i=0;i<rings.length;i++){
    const a=rings[i],b=rings[(i+1)%rings.length];
    const warm=.96+.047*cos(2.7*i)+.051*sin(.94*i);
    for(let k=0;k<a.length-1;k++){
      if(k<4){
        const v=.94+.06*sin(.73*k+i*.38);
        face.quad(a[k],b[k],b[k+1],a[k+1],shade(0xffedd4,warm*v),shade(0xffecd0,warm));
      }else{
        const t=shade(opening[k-4],(.88+.29*sin(i*1.7))*(a[k].y<29?1.39:.89));
        base.quad(a[k],b[k],b[k+1],a[k+1],t,t.clone().multiplyScalar(.68));
      }
    }
    const a0=a[0],b0=b[0],a1=a.at(-1),b1=b.at(-1);
    const lip=(v,w)=>{
      const q=join(v,w,.18);
      if(v.y>20&&v.x<83)q.y+=5.74;
      return q;
    };
    const l=lip(a0,a1),r=lip(b0,b1);
    const cap=i>=2&&i<=15;
    const ax=join(a0,l,.093),bx=join(b0,r,.093);
    base.quad(a0,b0,bx,ax,shade(0x352d24));
    base.quad(ax,bx,r,l,shade(cap?0x94734f:0xb39873),shade(cap?0x706039:0xd8b784));
    base.quad(l,r,b1,a1,shade(cap?0x645438:0xb39166,warm),shade(cap?0x48442c:0x736459));
  }
}

// Sections of the isthmus. Each describes the run from the rocky western
// rim to the eastern cove, the level above the sea, and the rise of the
// retaining wall. Gentle S curves in plan follow the terrace contours.
const beds=[
  [51,-9,16,18,0,28,0],[84,-8.5,14,12,0,17,2],[127,-10,10,10,0,3,2],
  [161,-25,11,9.3,0,1,2],[183,-31,14,10.1,0,-7,3],[193,-37,18,12.7,3,-7,4],
  [207,-39,22,15.9,2.7,-8,6],[227,-37,19,17.7,2.2,-5,7],[247,-32,17,20.1,3.1,-3,7],
  [268,-28,18,22.9,2.8,-9,6],[290,-23,19,24.6,2.3,-13,5],[309,-17,19,26.3,1.9,-7,4],
  [335,-14,25,27.8,1.1,3,2],[357,-6,31,30,0,15,2],[381,1,34,32,0,18,3]
];
const taper=(i,t)=>{
  const start=[.024,.05,.11,.021,.015,.12,.16,.23];
  const end=[.74,.98,.94,.89,.81,.66,.92,.66];
  const k=i-5;
  if(k<0||k>=start.length)return 0;
  return T.MathUtils.smoothstep(t,start[k]-.11,start[k])*(1-T.MathUtils.smoothstep(t,end[k],end[k]+.103));
};
function bench(i,t,lower=0){
  const [d,left,right,h,step,slope,bow]=beds[i];
  const rise=taper(i,t);
  const y=h-(lower*rise+.52*(1-rise))*step+.47*cos(3.13*t+.54*i);
  const wave=sin(6.76*t-.82+i*.1)+.49*cos(13.86*t+.23*i);
  return point(left+(right-left)*t,y,d+slope*(t-.5)+bow*wave);
}
const garden=(i,t,k)=>join(bench(i,t),bench(i+1,t,1),k);

// Taper the walls into their margins. Stones are solid spans with a
// cream coping, a narrow dark lip and deeper shade on western returns.
function terraces(base){
  const n=26;
  for(let i=0;i<beds.length-1;i++){
    const h=beds[i][4];
    for(let j=0;j<n;j++){
      const t=j/n,u=(j+1)/n;
      const a=bench(i,t),z=bench(i,u),p=bench(i+1,t,1),q=bench(i+1,u,1);
      const upland=i>=5&&i<12;
      const earth=upland?0xe4ab64:i<5?0x83704a:0xa37646;
      const light=.93+.084*cos(i+2.8*t)+.061*sin(j*.86);
      const shadow=upland?.53:.63;
      base.quad(a,z,join(z,q,.72),join(a,p,.72),shade(earth,light));
      base.quad(join(a,p,.72),join(z,q,.72),q,p,shade(earth,light),shade(earth,shadow));
      if(h&&(taper(i,u)>0||taper(i,t)>0)){
        const bottom=bench(i,t,1),end=bench(i,u,1);
        const k=.73+.21*sin(i+.31*j)+.086*sin(j*2.14)+.22*(a.z-z.z)/a.distanceTo(z);
        const aa=join(a,bottom,.14),bb=join(z,end,.14);
        const ll=join(a,bottom,.91),rr=join(z,end,.91);
        base.quad(bottom,end,rr,ll,shade(0x563829,k));
        base.quad(ll,rr,bb,aa,shade(0x95633f,k),shade(0xdfa46a,k));
        base.quad(aa,bb,z,a,shade(0x764b36,k));
        const f=a.clone().add(point(0,.03,-.56)),g=z.clone().add(point(0,.03,-.56));
        base.quad(a,z,g,f,shade(0xfac277,k*1.2));
        // Jog the joints on adjacent courses instead of drawing a grid.
        if(taper(i,t)>.71){
          const chip=(x,y)=>{
            const v=join(join(ll,rr,x),join(aa,bb,x),y);
            v.z-=.092;
            return v;
          };
          const seam=.49+.18*sin(i*3.62+j*1.49);
          base.tri(chip(.04,seam),chip(.95,seam-.1),chip(.71,seam+.08),shade(0x8c603e,k));
          base.tri(chip(.38,seam),chip(.41,.99),chip(.47,seam),shade(0x7a513b,k));
          if(j%3===1)base.tri(chip(.67,seam-.03),chip(.54,.01),chip(.7,.05),shade(0xfbc490,k));
        }
      }
    }
  }
}

// A broken belt of dolomite ledges flares outward to the surf. Each ring
// shares the silhouette of the bed directly above it, including its riser.
function littoral(base){
  const surf=[];
  for(const side of [-1,1]){
    const rim=[],end=side<0?0:1;
    for(let i=0;i<beds.length-1;i++){
      if(beds[i][4])rim.push(bench(i,end,1));
      rim.push(bench(i,end),garden(i,end,.51));
    }
    rim.push(bench(beds.length-1,end));
    const fans=rim.map((v,i)=>{
      const scale=Math.min(1,Math.max(0,(v.z-61)/95));
      const toe=scale*(12+2.34*sin(i*1.94)+3.21*cos(i*.77));
      const step=scale*(2.9+2.01*cos(i*2.4));
      const ledge=(offset,y,shear)=>point(v.x+side*offset,y,v.z+shear);
      return [v,ledge(step,v.y*.89,.53*step),ledge(step+1.1,v.y*.65,.73*step),
        ledge(.67*toe,v.y*.48,-.17*toe),ledge(.89*toe,v.y*.13,-.08*toe),
        ledge(toe,-1.05,0),ledge(toe+.47,-5.2,0)];
    });
    const cliff=side>0?[0xdeaf6d,0xffdeb0,0xc09062,0x90735c,0x554232,0x392f2d]:
      [0x88734e,0x726655,0x554c44,0x48505c,0x313a46,0x292f34];
    for(let i=1;i<fans.length;i++){
      const a=fans[i-1],z=fans[i];
      for(let j=0;j<a.length-1;j++){
        const k=sin(i*2.51+j*.62)+.42*sin(j*1.85);
        const tint=shade(cliff[j],.94+.31*k);
        base.tri(a[j],z[j],a[j+1],tint,tint,tint.clone().multiplyScalar(.72));
        base.tri(z[j],a[j+1],z[j+1],tint.clone().multiplyScalar(.69),tint,tint.clone().multiplyScalar(.86));
      }
    }
    surf.push(fans.map(v=>v[5]).filter((p,i,list)=>!i||p.z>list[i-1].z+2));
  }
  return surf;
}

export function foradada(kit,s,u,foothills=[]){
  const world=capeFrame(kit.c,s),base=surface(world),face=surface(world,true);
  forat(face,base);
  terraces(base);
  const shore=littoral(base);
  // The first western shelves continue under the parapet, then wrap
  // around the isolated blocks at the foot of the plantation.
  const blocks=[[-18,17],[-21,27],[-19,39],[-20,49],[-23,61],[-22,73],[-24,82],
    [-21,100],[-19,111],[-18,125],[-23,140],[-29,145],[-37,151],[-42,161],
    [-48,172],[-54,179],[-58,193],[-57,206],[-54,216],[-53,230],[-49,242]];
  shore[0]=[...blocks.map(([x,z])=>point(x,-1,z)),...shore[0].filter(v=>v.z>246&&v.z<330),
    point(-17,-1,341),point(-9,-1,363),point(-10,-1,396),point(-6,-1,427),
    point(-5,-1,452),point(18,-1,454),point(42,-1,448),point(62,-1,450),point(80,-1,450)];
  shore[1]=shore[1].filter(v=>v.z<362);
  for(const x of [43,53,61,67,75,82,90,95,100,104])
    shore[1].push(point(x,-1,faceDepth(x,0)));
  shore[1].push(point(103,-1,435),point(95,-1,449),point(79,-1,451));
  outcrops(base);
  orchard(base,garden,faceDepth);
  const earth=base.mesh('foradada-bancals',new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  const stone=face.mesh('foradada-forat',faceMaterial());
  kit.distant(earth,378);kit.distant(stone,546);
  return marinaCoast(kit,world,shore,u,foothills);
}
