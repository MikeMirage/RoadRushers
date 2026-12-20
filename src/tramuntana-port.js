import * as T from 'three';
import {quayWall} from './tramuntana-serra.js';

const sides=[-1,1],white=0xfff3d4,wood=0x945735,navy=0x283945;

// Round bilge, pinched at the posts. Both gunwales and the waterline
// follow the same section curve, even on the smaller open llaüts.
function hull(){
  const pts=[],idx=[],colors=[],col=new T.Color();
  for(let i=0;i<=12;i++){
    const t=i/6-1,w=.52*Math.pow(Math.max(.002,1-t*t),.59),rise=.23*t*t;
    const rings=[[-w,.56+rise],[-w,.41+rise],[-.81*w,-.11],[-.36*w,-.58],
      [.36*w,-.58],[.81*w,-.11],[w,.41+rise],[w,.56+rise]];
    for(const [j,[x,y]] of rings.entries()){
      const n=pts.length/3;
      pts.push(x,y,t*.5);
      col.set(j===0||j===7?0xa36d43:j>=2&&j<=5?0x2b5861:white);
      colors.push(col.r,col.g,col.b);
      if(i&&j)idx.push(n-9,n-8,n,n-9,n,n-1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(idx);g.computeVertexNormals();return g;
}

function llaut(b,m,x,length,turn,accent,cabin){
  const {box,rod,p,angle}=b.frame(m,x,-.94,turn);
  const w=length*.326;
  b.place('llaüt',p,w,1.09,length,0xffffff,0,0,angle);
  box(0,.41,0,.81*w,.21,length*.64,wood);
  for(const side of sides){
    box(0,.47,length*.384*side,.51*w,.18,length*.152,white);
    box(0,.79,length*.495*side,.15,.58,.2,accent);
    box(side*.51*w,.43,0,.098,.125,length*.31,accent);
    for(const z of [-1,1])rod(w*.506*side,.34,z*length*.168,.26,.56,.26,white,.18);
  }
  if(cabin){
    box(0,.85,-.44,.67*w,.71,length*.34,white);
    box(0,1.42,-.51,.64*w,.49,length*.27,navy);
    box(0,1.71,-.51,.76*w,.154,length*.33,accent);
    for(const side of sides)box(side*w*.32,1.41,-.51,.095,.63,.09,white);
  }else for(const z of [-1,0,1])box(0,.61,z*.98,w*.87,.16,.29,white);
  const h=length*(cabin?1.14:.81);
  rod(0,h*.5+.35,1.12,.103,h,.12,wood);
  box(0,h*.55,-.62,.13,.13,5.4,wood,0,-.32);
  box(0,h*.55+.19,-.52,.26,.37,4.83,white,0,-.32);
  box(0,h,.61,.061,.55,1.12,accent);
  for(const side of sides){
    const dz=side*length*.39-1.12;
    box(0,h*.5+.5,1.12+dz*.5,.042,Math.hypot(h-.41,dz),.037,navy,0,-Math.atan2(dz,h-.41));
  }
}

function lighthouse(kit,s){
  const b=kit.batch('cap-gros',{reach:320});
  const {rock,box,rod,glow,leaf}=b.frame(s.port+86,183);
  for(let i=-3;i<=3;i++)rock(i*11,4,126+i*4,31,32-2.9*Math.abs(i),35,0xab9477,.17,.05,.083*i);
  rock(0,7.8,122,34,26,33,0x9f8566,.09);
  box(-2,12.61,124,18.2,10.59,15.2,0xab916f);
  box(-2,17.78,124,18.81,.53,15.73,0xd1ba9d);
  for(let i=0;i<8;i++){
    const u=12+i*2.57,h=12-2.71*Math.cos(i);
    leaf(u,h,125+1.3*i,7.41,6.52,6.51,0x405b3d);
    leaf(-u,h,119-1.24*i,7.74,6.45,6.36,0x657039);
  }
  box(-3,20,126,13,5.5,9,white);
  for(const side of sides){
    for(let i=0;i<3;i++)box(-3+side*6.5,20.78,123+i*2.91,.25,1.86,1.57,navy);
    for(let i=0;i<5;i++)box(-8.4+i*2.61,20.77,126+side*4.5,1.47,1.88,.29,navy);
  }
  box(-3,22.98,126,13.41,.46,9.2,0xab4c33);
  rod(0,26,120,4.18,15,4.18,0xffedc9);
  rod(0,27.27,120,4.22,3.17,4.22,0x353d48);
  rod(0,33.5,120,5.8,.51,5.8,navy);
  rod(0,35.2,120,3.46,3.1,3.46,0x33484e);
  glow(0,35.31,118.35,1.61,1.43,.34,0xffce6a);
  rod(0,36.85,120,4.22,.49,4.22,navy);
  rod(0,38,120,.11,2.24,.11,navy);
  b.done();
}

export function marina(kit,s,rand){
  quayWall(kit,s,rand);
  lighthouse(kit,s);
  kit.types['llaüt']=[hull(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})];
  const buoys=kit.batch('amarradors');
  const boats=[],batches=[];
  for(let i=0;i<3;i++){
    const parent=new T.Group();parent.name='tramuntana-barques';
    kit.root.add(parent);boats.push(parent);batches.push(kit.batch('barques',{parent}));
  }
  const {c}=kit;
  const tints=[0x247aa0,0xb5321b,0x1c7871,0x19446c,0xe4912e];
  for(let i=0,m=s.port+23;m<c.length-71;i++,m+=9.37+rand()*5.91){
    const half=c.widthAt(m/c.length)*.5;
    const {rod}=buoys.frame(m,half+3.12);
    rod(0,.29,0,.33,.49,.33,navy);
    rod(0,.57,0,.47,.13,.47,navy);
    const length=6.56+rand()*3.2,x=half+5.28+length*.5;
    const bow=c.at(m/c.length,x);
    if(kit.terrain.contactHeight(bow.x,bow.z)>-1.5)continue;
    llaut(batches[i%3],m,x,length,Math.PI*.5+rand()*.21-.1,tints[i%5],i%4!==0);
    if(i%4===1){
      const p=c.at(m/c.length,38);
      if(kit.terrain.contactHeight(p.x,p.z)<-1.7)
        llaut(batches[(i+1)%3],m,38,length*1.41,rand()*3,tints[(i+2)%5],true);
    }
  }
  buoys.done();for(const b of batches)b.done();
  return (pose,time,fx)=>{
    for(const [i,group] of boats.entries()){
      group.visible=pose.progress*c.length>s.port-235;
      if(!group.visible)continue;
      group.position.y=fx?.081*Math.sin(1.33*time+i*2.05):0;
      group.updateMatrix();group.updateMatrixWorld(true);
    }
  };
}
