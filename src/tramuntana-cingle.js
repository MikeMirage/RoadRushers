import * as T from 'three';

const p=(x,y,z)=>new T.Vector3(x,y,z);
const {sin,cos}=Math;
const tint=(hex,f=1)=>new T.Color(hex).multiplyScalar(f);

// A sloping block is cleft into planes by two ledges. The exposed side
// catches warm sunlight, while its base reflects blue from the cove.
function slab(mesh,x,z,w,d,h,seed,exposure){
  const count=7;
  const top=p(x+.26*w,h,z+.12*d),fans=[];
  for(let i=0;i<count;i++){
    const t=seed+i*6.283/count;
    const rad=1+.17*sin(seed+4.9*i)+.085*cos(t*3);
    const a=w*rad*cos(t),b=d*rad*sin(t);
    const rise=h-.21*h*(1+cos(t+.44))+.077*h*sin(i*1.72+seed);
    fans.push([p(x+a*1.12-.12*w,-4,z+b*1.04),
      p(x+a*1.05-.13*w,.096*h+.073*h*sin(i+seed),z+1.03*b),
      p(x+a,.39*h+.08*h*cos(1.72*i+seed),z+.97*b),
      p(x+.84*a+.09*w,rise*.88,z+.86*b),
      p(x+.61*a+.15*w,rise,z+.65*b+.08*d)]);
  }
  for(let i=0;i<count;i++){
    const a=fans[i],b=fans[(i+1)%count];
    const l=(a[2].x+b[2].x-2*x)/(2*w);
    const s=.87+.097*sin(i*3.21+seed);
    const light=l>exposure;
    mesh.quad(a[0],b[0],b[1],a[1],tint(0x1a2b3c,s),tint(0x242936,s));
    mesh.quad(a[1],b[1],b[2],a[2],tint(light?0x745548:0x263142,s),tint(light?0xae7954:0x3e4c5c,s));
    const dark=tint(0x2c3540,s),side=tint(light?0xe6b979:0x586170,s);
    mesh.tri(a[2],b[2],a[3],light?tint(0x8d684e):dark,side,side);
    mesh.tri(a[3],b[2],b[3],side,side,tint(light?0xffd697:0x444d59,s));
    mesh.quad(a[3],b[3],b[4],a[4],tint(light?0xeac397:0x535762,s),tint(light?0xeac99a:0x686867,s));
    mesh.tri(a[4],b[4],top,tint(light?0xf2c68d:0xb0946d,s));
    if(i%2===0){
      // Tapered fissure between two slabs.
      const mid=a[2].clone().lerp(b[2],.09);
      mesh.tri(a[1],mid,a[2],dark);
      mesh.tri(a[2],mid,a[3],dark);
    }
  }
}

// A second rim drops from the outer parapet to the neck of the cape.
// The three ledges lean out over the cove rather than following the road.
function shoulder(mesh){
  const rock=[
    [15,-21,-13,21,-11,33,-9,42],
    [20,-23,-15,17,-12,36,-8,46],
    [25,-20,-16,18,-11,38,-8.6,44],
    [31,-22,-15,26,-13,33,-9,43],
    [35,-18,-16,27,-12,36,-8,42],
    [43,-23,-18,18,-14,29,-8,40],
    [51,-20,-17,16,-14,33,-6,37],
    [58,-22,-19,14,-15,27,-6,37],
    [62,-25,-19,19,-13,28,-4,34],
    [75,-23,-18,18,-15,25,-5,31],
    [83,-25,-19,15,-14,19,-7,28],
    [96,-22,-17,12,-13,22,-5,24],
    [112,-19,-15,9,-12,15,-4,18],
    [125,-18,-16,8,-9,12,-5,16],
    [147,-13,-10,7,-9,9,-5,12]
  ];
  const rows=rock.map(([z,toe,x,y,u,h,w,k],i)=>[
    p(toe,-3,z),p(x,y,z-2+2*sin(i)),p(u,h,z+3*cos(i*3.17)),
    p(w,k,z),p(w+1.41,k-1.15,z+1.87),p(w+2.21,1,z+1)]);
  for(let i=1;i<rows.length;i++)for(let j=0;j<5;j++){
    const a=rows[i-1][j],b=rows[i][j],c=rows[i][j+1],d=rows[i-1][j+1];
    const color=[0x263343,0x394653,0x58606b,0x615e48,0x414437][j];
    const k=.85+.27*cos(i*2.41+j*.71);
    mesh.tri(a,b,c,tint(color,k),tint(color,k),tint(color,k+.17));
    mesh.tri(c,d,a,tint(color,k*1.16));
    if((i+j)%3){
      const join=a.clone().lerp(b,.076);
      mesh.tri(a,join,d,tint(0x22262e));
    }
  }
}

export function outcrops(mesh){
  shoulder(mesh);
  // Tall spurs supporting the lanes of olives.
  const blocks=[
    [-7,72,8,19,18],[-7,106,8,24,14],[-2,131,13,14,11],[-11,151,12,17,16],
    [-15,132,7,10,7],[-15,144,6,15,14],[-23,154,8.3,10,14.5],[-30,159,7,12,13],
    [-29,171,8.4,9,15],[-38,173,7.1,14,12],[-40,179,6.5,11,14],
    [-47,190,10,16,12],[-43,204,9,12,16],[-49,221,5,9,9],[-45,236,5,11,11],
    [-42,248,8.2,13,14],[-38,262,6,14,15],[-30,277,9,18,21],[-27,298,9,17,22],
    [18,159,5,17,7],[21,177,5,14,8],[25,190,7,16,12],[23,214,8,14,11],
    [23,233,9,14,14],[21,259,6,19,17],[21,285,8,16,18],[24,310,7,20,23],
    [31,327,7,24,23],[36,349,8,14,13],[40,366,8,11,15],[46,378,7,14,12],
    [65,393,5,6,6],[85,407,8,5,4.6],[102,419,5.1,7,4.3]
  ];
  for(const [i,[x,z,w,d,h]] of blocks.entries())
    slab(mesh,x,z,w,d,h,i*2.11,x>0?-.33:i%3===2?-.16:.24);
  // Pale isolated tips emerging from the spume.
  for(const [x,z,w] of [[-31,55,1.3],[-30,69,2.7],[-31,89,1.6],[-25,98,1.97],[-21,122,1.15],
    [-29,147,2.1],[-30,140,1.2],[-39,156,3],[-57,184,2.8],[-61,190,1.6],
    [-67,198,2],[-65,206,4],[-52,252,1.6],[32,223,2.4],[36,264,2.1],[41,330,3.1],
    [54,379,3.8],[106,410,2.8],[112,422,1.3],[116,437,2.4]])
    slab(mesh,x,z,w,1.3*w,.48*w,z*.304,.61);
}
