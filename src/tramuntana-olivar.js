import * as T from 'three';

const {sin,cos}=Math;
const v=(x,y,z)=>new T.Vector3(x,y,z);
const tint=(hex,light=1)=>new T.Color(hex).multiplyScalar(light);
const pine=[0x19231e,0x243723,0x5b622d,0x9e9141];
const heath=[0x22231f,0x363e22,0x595b25,0x8a7c31];
const sage=[0x272623,0x4c5547,0x7d8468,0xbdb58c];
const silver=[0x242b27,0x536051,0x809076,0xd0c89e];

// Distinct planes of light, midtone and shade on the irregular crowns.
export function canopy(mesh,p,w,h,seed,palette,steps=7){
  const a=[],b=[],c=[];
  const rough=i=>sin(3.21*i+seed)*cos(i*.72+seed);
  const q=p.clone().add(v(.21*w,h,.24*w));
  for(let i=0;i<steps;i++){
    const t=seed+6.283*i/steps;
    const radius=.94+.18*rough(i),x=radius*w*cos(t),z=radius*w*sin(t);
    a.push(p.clone().add(v(.76*x,-h*(.61+.29*rough(i+1)),.76*z)));
    b.push(p.clone().add(v(x,h*(.14+.31*rough(i)),z)));
    c.push(p.clone().add(v(.64*x+.12*w,h*(.74+.16*rough(i+2)),.64*z+.04*w)));
  }
  const low=p.clone().add(v(0,-.71*h,0));
  for(let i=0;i<steps;i++){
    const j=(i+1)%steps;
    const k=.91+.11*sin(6.28*i/steps+seed)+.14*rough(i);
    const side=cos(seed+6.28*i/steps);
    const sun=side>.13;
    mesh.tri(low,a[i],a[j],tint(palette[0],k));
    const mid=tint(palette[1],k).lerp(tint(palette[2],k),.38+.28*side);
    const high=tint(palette[2],k).lerp(tint(palette[3],k),.47+.44*side);
    mesh.quad(a[i],a[j],b[j],b[i],tint(palette[0],k),mid);
    mesh.quad(b[i],b[j],c[j],c[i],mid,high);
    mesh.tri(c[i],c[j],q,high,high,tint(palette[3],k));
    if(sun){
      const chip=c[i].clone().lerp(c[j],.67);
      const lip=b[i].clone().lerp(c[i],.37);
      lip.y+=.034;
      mesh.tri(c[i],chip,lip,tint(palette[3],k*1.2));
    }
  }
}

function twig(mesh,p,q,r,w){
  const axis=q.clone().sub(p).normalize();
  const u=v(0,0,1).cross(axis).normalize(),z=axis.cross(u);
  const go=(p,r,a)=>p.clone().addScaledVector(u,r*cos(a)).addScaledVector(z,r*sin(a));
  for(let i=0;i<5;i++){
    const a=1.25664*i,t=a+1.25664;
    mesh.quad(go(p,r,a),go(p,r,t),go(q,w,t),go(q,w,a),tint(i<3?0x221a19:0x59402d),tint(i<3?0x382921:0x865633));
  }
}

function pi(mesh,p,r,n){
  const fork=p.clone().add(v(r*cos(n),6.7*r,r*sin(n)));
  twig(mesh,p,fork,.64*r,.39*r);
  for(let i=0;i<4;i++){
    const t=n+2.39*i;
    const arm=fork.clone().add(v(2.6*r*cos(t),r*(1.6+.28*i),2.6*r*sin(t)));
    const tip=arm.clone().add(v(2.04*r*cos(t-.42),r*(3.41+1.79*sin(i*1.34)),2.04*r*sin(t-.42)));
    twig(mesh,fork,arm,.31*r,.23*r);
    twig(mesh,arm,tip,.23*r,.14*r);
    canopy(mesh,tip,4.14*r,3.27*r,t,pine);
    canopy(mesh,tip.clone().add(v(-.74*r,1.06*r,-1.6*r)),3.17*r,2.84*r,t+.52,pine,6);
  }
}

function olive(mesh,p,r,n){
  const s=sin(n*2.37),tilt=cos(n*1.28+.3);
  const base=p.clone().add(v(0,-.76*r,0));
  const knee=p.clone().add(v(-2.35*r*tilt,2.4*r,1.1*s*r));
  const fork=p.clone().add(v(1.34*r*tilt,5.76*r,-.36*r*s));
  twig(mesh,base,knee,1.37*r,.82*r);
  twig(mesh,knee,fork,.93*r,.59*r);
  twig(mesh,p.clone().add(v(-1.54*r,-.46*r,.25*r)),knee,.46*r,.33*r);
  twig(mesh,p.clone().add(v(1.29*r,-.36*r,.28*r)),knee,.42*r,.36*r);
  const colors=n%3?sage:silver;
  for(let i=0;i<4;i++){
    const a=i*1.67+.52*s;
    const q=fork.clone().add(v(1.4*r*cos(a+.38),1.09*r,1.74*r*sin(a+.38)));
    const tip=fork.clone().add(v(3.1*r*cos(a),r*(2.18+1.23*sin(a+.47)),2.91*r*sin(a)));
    twig(mesh,fork,q,.46*r,.27*r);
    twig(mesh,q,tip,.33*r,.19*r);
    canopy(mesh,tip,(2.68+.37*tilt)*r,(3.14+.73*cos(a))*r,a,colors,8);
  }
  canopy(mesh,fork.clone().add(v(.1,4.67*r,.4*r)),2.94*r,2.46*r,s,colors,7);
}

// The orchard lies outside the shadow camera. Root shade and a ragged
// canopy shadow follow each bed, including terraced and sloping sections.
function shadow(mesh,garden,i,t,k,w,d){
  const disk=(x,y,r,h,centerColor,rimColor,lift)=>{
    const center=garden(i,x,y);center.y+=lift;
    let last;
    for(let j=0;j<=17;j++){
      const a=2*Math.PI*j/17;
      const l=.88+.16*cos(3*a+t*18)+.09*sin(7*a+i);
      const u=T.MathUtils.clamp(x+cos(a)*r*l,0,1);
      const v=T.MathUtils.clamp(y+sin(a)*h*l,.01,.98);
      const p=garden(i,u,v);p.y+=lift;
      if(last)mesh.tri(center,p,last,tint(centerColor),tint(rimColor),tint(rimColor));
      last=p;
    }
  };
  disk(Math.max(.02,t-.081),k+.04,w,d,0x513625,0x80512c,.21);
  disk(t,k,w*.24,d*.29,0x211811,0x493223,.36);
}

export function orchard(mesh,garden,faceDepth){
  const plots=[
    [5,.43,.69,.96],[5,.724,.52,.92],[6,.16,.44,.98],[6,.325,.44,1.1],
    [6,.573,.47,.99],[6,.915,.29,1.19],[7,.14,.46,.79],[8,.38,.59,.92],[8,.67,.62,1.03]
  ];
  plots.forEach(([i,t,k,r],n)=>{
    const p=garden(i,t,k);p.y+=.15;
    shadow(mesh,garden,i,t,k,.19*r,.4*r);
    olive(mesh,p,r,n);
  });
  for(const [i,t,k,r] of [[5,.053,.49,.86],[8,.14,.59,.98],[10,.34,.62,1.24],[11,.48,.39,1.31],[10,.8,.63,1.36]]){
    const p=garden(i,t,k);p.y-=.4;
    shadow(mesh,garden,i,t,k,.226,.396);
    pi(mesh,p,r,t*13+i);
  }
  const thicket=(p,r,seed)=>{
    for(let j=0;j<3;j++){
      const q=p.clone().add(v((j-1)*r*2.12,r*(1.13+.6*sin(seed+j)),r*j*.61));
      canopy(mesh,q,(2.72+.51*sin(j+seed))*r,(1.94+.83*cos(1.07*seed+j))*r,j*1.71+seed,heath,6);
    }
  };
  for(const [i,t,k,r] of [[1,.29,.38,1.06],[2,.37,.41,1.35],[3,.14,.31,1.36],[3,.48,.73,.88],
    [4,.04,.54,1.3],[4,.38,.28,.62],[4,.93,.41,1.06],[5,.27,.53,.54],[6,.04,.81,1.21],
    [6,.57,.92,.74],[7,.56,.45,1.4],[7,.74,.38,.89],[7,.91,.54,1.48],[8,.13,.31,1.22],
    [8,.92,.46,1.02],[9,.17,.7,1.26],[9,.74,.45,1.28],[10,.94,.52,.86],[12,.34,.46,1.34]]){
    const p=garden(i,t,k);
    shadow(mesh,garden,i,t,k,.12,.21);
    thicket(p,r,i+27*t);
  }
  for(const [x,z,y,r] of [[-9,26,43.5,.48],[-8,33,41,.42],[-9,42,38.5,.48],
    [-12,55,32,.53],[-8,70,29,.71],[-9,95,21.8,.62],[-7,119,15.4,1.19],
    [-14,152,14.6,1.09],[-26,171,12.4,1.18],[-32,175,12.7,.62],
    [-39,184,11.4,1.11],[-40,205,13.8,1.31],[-35,238,14.6,1.16],[-23,285,19.6,1.67],
    [23,237,13.4,1.14],[23,286,17.6,1.23]])thicket(v(x,y,z),r,x+z);
  for(const [x,y,r] of [[7,30,6.12],[28,46,4.34],[49,59,5.7],[68,66,5.4],[75,67,3.2]]){
    for(const j of [0,1,2]){
      const p=v(x-j*r*.74,y+1.44-j*.68*r*.28,faceDepth(x,y)+9+j*1.63);
      canopy(mesh,p,r,2.32+.49*j,j*1.88+x,pine);
    }
  }
}
