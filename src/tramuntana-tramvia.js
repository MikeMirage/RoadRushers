import * as T from 'three';
import {surface} from './tramuntana-relleu.js';

const signs=[-1,1];
const v=(x,y,z)=>new T.Vector3(x,y,z);
const tint=(hex,k=1)=>new T.Color(hex).multiplyScalar(k);
const iron=tint(0x272323),brass=tint(0xc69252),mahogany=tint(0x642710);
const frame=tint(0x702b15),glint=tint(0xffb736,1.13),lamp=tint(0xffda69,1.36);

// The cab is narrower at the ends. Follow the rounded outline all the
// way up from the platform to the barrels of the overhanging roof.
function carriage(mesh,x,motor){
  const point=(u,y,t)=>v(x+u,y,t);
  const orange=tint(motor?0x974019:0xb75420);
  const upper=tint(motor?0x80300d:0x923907);
  const seat=tint(0x66442b),trim=tint(0xd58540),rubber=tint(0x15191a);
  const hull=[[0,1.31],[3.81,1.31],[4.58,1.28],[4.97,1.13],[5.18,.81],[5.23,0]];
  for(const end of signs)for(const side of signs){
    for(let i=1;i<hull.length;i++){
      const a=hull[i-1],b=hull[i];
      const q=(p,y,r=0)=>point((p[0]*(1+.031*r))*end,y,(p[1]*(1+.116*r))*side);
      const strip=(base,top,color,other=color,w=0,h=w)=>
        mesh.quad(q(a,base,w),q(b,base,w),q(b,top,h),q(a,top,h),color,other);
      const shadow=tint(0x62240c);
      strip(9.22,9.55,iron,seat,-.57,0);
      strip(9.54,9.66,shadow,frame);
      strip(9.66,10.46,orange,upper);
      strip(10.46,10.54,mahogany,frame,.36,.41);
      strip(10.54,10.61,trim,orange,.38,.11);
      strip(10.63,11.79,tint(0x738082),glint,-.52);
      strip(11.74,11.91,frame,upper,.17);
      strip(11.9,12.02,mahogany,iron,1.12);
      strip(12.02,12.14,tint(0x69574a),tint(0xb39777),1.13,.94);
      strip(12.14,12.24,tint(0xbaa58a),tint(0xe8d2ad),.94,.07);
      mesh.quad(q(a,12.24,.07),q(b,12.24,.07),point(end*b[0]*.92,12.37,0),
        point(end*a[0]*.92,12.37,0),tint(0xb6a495),tint(0xd4bc99));
      if(i>1){
        const c=q(a,10.57,.34),d=q(a,10.57,-.57);
        mesh.quad(c,d,q(a,11.84,-.57),q(a,11.84,.34),mahogany);
        mesh.quad(c,c.clone().lerp(q(b,10.57,.34),.143),q(a,11.84,.34).lerp(q(b,11.84,.34),.143),
          q(a,11.84,.34),trim);
      }
    }
  }
  function box(u,y,z,w,h,d,color){
    const p=(a,b,c)=>point(u+.5*a*w,y+.5*b*h,z+.5*c*d);
    for(const s of signs){
      mesh.quad(p(-1,-1,s),p(1,-1,s),p(1,1,s),p(-1,1,s),color);
      mesh.quad(p(s,-1,-1),p(s,-1,1),p(s,1,1),p(s,1,-1),color);
      mesh.quad(p(-1,s,-1),p(1,s,-1),p(1,s,1),p(-1,s,1),color);
    }
  }
  box(0,9.31,0,9.54,.35,2.24,rubber);
  box(0,9.53,0,10.98,.106,1.65,iron);
  const panel=(side,l,r,low,high,z,c,k=c)=>{
    mesh.quad(point(l,low,z*side),point(r,low,z*side),
      point(r,high,z*side),point(l,high,z*side),c,k);
  };
  for(const side of signs){
    panel(side,-4.18,4.18,9.978,10.03,1.324,mahogany);
    panel(side,-4.18,4.18,10.04,10.067,1.324,trim);
    for(const u of [-2.81,2.81]){
      // Wheel, rim, boss and the leaf spring behind the timber step.
      const wheel=(r,a,z)=>point(u+r*Math.cos(a),9.28+r*Math.sin(a),side*z);
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5,b=a+Math.PI/5;
        mesh.quad(wheel(.315,a,.94),wheel(.315,b,.94),wheel(.147,b,.96),wheel(.147,a,.96),rubber,iron);
        mesh.tri(wheel(.151,a,.97),wheel(.151,b,.97),wheel(0,b,1.04),seat);
      }
      panel(side,u-1.1,u+1.1,9.28,9.35,1.084,iron);
    }
    // Window frames are raised, with warm transoms on the passenger side.
    for(let i=-3;i<=3;i++){
      const center=i*1.093,left=center-.468,right=center+.468;
      const glass=tint(motor?0x8f8576:0x9e8f73);
      panel(side,left-.12,left,10.54,11.84,1.351,mahogany);
      panel(side,left-.071,left-.037,10.57,11.73,1.359,trim);
      panel(side,left,right,10.58,11.29,1.16,glass,tint(0xbb9477));
      panel(side,left,right,11.33,11.71,1.28,tint(0xad6e2a),lamp);
      panel(side,left,right,11.36,11.46,1.32,tint(0xe28a1e),glint);
      panel(side,left,right,11.68,11.739,1.321,glint,tint(0xfcbd40));
      panel(side,left-.035,right+.035,11.23,11.334,1.355,frame,trim);
      panel(side,left-.07,right+.06,10.53,10.618,1.365,trim);
      panel(side,left-.057,left+.02,10.62,11.71,1.356,brass);
      for(const end of signs){
        const l=center+.47*end;
        mesh.tri(point(l,11.79,1.364*side),point(l-.178*end,11.79,1.364*side),
          point(l,11.576,1.364*side),mahogany);
      }
      if(i===-1||i===1||i===0||!motor&&i%2===0){
        // Travellers behind the sash, modelled as coloured busts in the bays.
        const u=center+.13*Math.cos(i+x);
        const head=10.97+.064*Math.cos(i*.82-x);
        const coat=tint(i%2?0x524041:0x674b34),face=tint(0xa86947);
        const body=(a,h,z=1.239)=>point(u+a,h,z*side);
        mesh.quad(body(-.223,10.63),body(.192,10.63),body(.141,head-.166),body(-.183,head-.175),coat);
        mesh.quad(body(-.183,head-.175),body(.141,head-.166),body(.05,head-.102),body(-.09,head-.102),coat);
        for(let j=0;j<6;j++){
          const corner=k=>body(.109*Math.cos(k*Math.PI/3),head+.14*Math.sin(k*Math.PI/3));
          mesh.tri(corner(j),corner(j+1),body(.013,head,1.283),j<3?seat:face);
        }
      }
    }
    panel(side,3.75,3.85,10.51,11.86,1.354,mahogany);
    for(const end of signs){
      const a=end*3.977,b=end*4.951;
      panel(side,a,b,9.59,10.58,1.332,upper,orange);
      panel(side,a,b,10.58,11.85,1.331,mahogany);
      for(let i=0;i<2;i++){
        const l=end*(4.081+.44*i);
        panel(side,l,l+end*.31,10.7,11.649,1.341,tint(0x957451),tint(0xffd762));
        panel(side,l-.054,l,9.57,11.75,1.354,brass);
      }
      panel(side,end*4.444,end*4.504,9.57,11.8,1.358,frame);
      panel(side,a-end*.057,a,9.58,11.8,1.358,frame);
      panel(side,a,b,9.48,9.56,1.359,iron);
      panel(side,end*5.08,end*5.22,9.88,10.134,.95,tint(0xff3c10));
      panel(side,end*5.18,end*5.27,10.16,10.364,.88,lamp);
    }
  }
  for(const end of signs){
    const lens=(r,a,d)=>point(end*(5.24+d),10.1+r*Math.sin(a),r*Math.cos(a));
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,b=(i+1)*Math.PI/5;
      mesh.quad(lens(.212,a,.013),lens(.212,b,.013),lens(.157,b,.123),lens(.157,a,.123),brass);
      mesh.tri(lens(.16,a,.136),lens(.16,b,.136),lens(0,a,.164),lamp);
    }
    box(5.398*end,9.344,0,.39,.167,.19,rubber);
  }
  if(motor){
    box(0,12.383,0,8.04,.16,1.22,iron);
    box(0,12.496,0,7.86,.11,1.28,tint(0x968774));
    for(const a of signs)for(const b of signs){
      const p=point(0,13.247+.694*a,0),q=point(1.167*b,13.247,0);
      mesh.quad(p,q,q.clone().add(v(0,.067,0)),p.clone().add(v(0,.067,0)),iron);
    }
    box(0,13.964,0,.82,.099,.71,brass);
  }
}

// All three cars share a rigid local frame, including the varnished body,
// undercarriage, window light and collector. One draw call per crossing.
export function tramCars(kit,m,group){
  const o=kit.c.at(m/kit.c.length);
  const shell=surface(p=>v(o.x+p.x,o.y+p.y,o.z+p.z));
  for(const n of [-1,0,1])carriage(shell,n*11.15,n===0);
  const train=shell.mesh('tramvia-fusta',new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
  train.castShadow=true;
  group.add(train);
}
