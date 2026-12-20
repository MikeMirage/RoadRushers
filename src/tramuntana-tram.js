import * as T from 'three';

const iron=0x2b3840,cream=0xffedcf,honey=0xe38125,maho=0x782d18;
const signs=[-1,1];

// A shallow segmental vault. The two piers alone have footprints. The
// overhead spans use the game's cutaway for high chase and replay cameras.
function vault(kit,m){
  const b=kit.batch('pont',{cut:true});
  const {box,glow}=b.frame(m);
  const top=8.8,span=28,half=kit.c.widthAt(m/kit.c.length)*.5+1.7;
  for(const side of signs){
    box(side*(half+4.9),3.5,14,9.8,10.2,28,0xad8666,0,0,0,true);
    box(side*(half+16),4,2,16,9.6,5,0xc59d76);
    box(side*(half+.06),4.04,14,.38,.28,28.2,0xf4d09e);
    box(side*(half-.02),.32,14,.38,.87,28.2,0x756059);
    for(const z of [0,28]){
      box(side*(half+1.47),3.9,z,2.47,9.6,1.27,0xba9672);
      box(side*(half+1.47),8.52,z,2.81,.49,1.71,0xf7d69f);
      for(let i=0;i<7;i++)box(side*(half+.57),.26+i*.54,z,1.31,.49,1.32,0xdebf94);
    }
    for(let j=0;j<6;j++){
      box(side*(half-.22),3.17,j*4.6+2.5,.17,.48,1.33,iron);
      glow(side*(half-.34),3.16,j*4.6+2.5,.12,.23,1.13,0xffbc60);
    }
  }
  // Build the voussoirs between sampled points of the ellipse.
  const n=23;
  const point=i=>[half*Math.cos(i*Math.PI/n),4.16+3.24*Math.sin(i*Math.PI/n)];
  for(let i=0;i<n;i++){
    const [x1,y1]=point(i),[x2,y2]=point(i+1);
    const w=Math.hypot(x1-x2,y1-y2),roll=Math.atan2(y1-y2,x1-x2);
    const x=(x1+x2)/2,y=(y1+y2)/2;
    box(x,(y+top)/2,14,Math.abs(x1-x2)+.14,top-y,span,0xc39973);
    box(x,y,14,w+.12,.27,span,0x94765b,roll);
    for(const z of [-.35,28.35]){
      box(x,y,z,w+.032,i===11?1.22:.82,1.05,i%3?0xe6c197:0xf9dab1,roll);
    }
  }
  box(0,8.63,14,17,.29,29.8,0xf9dcac);
  for(const z of [-.74,28.75])box(0,8.26,z,18,.39,.32,0x775445);
  for(const z of [0,28])for(const side of signs){
    box(side*22,8.46,z,28,.32,1.54,0xf8dfad);
  }
  // Iron edge girder, running rails, catenary and switchyard masts.
  for(const side of signs){
    box(0,8.91,1.54+side*.66,82,.22,.15,iron);
    box(0,8.81,1.54+side*1.51,84,.18,.28,0x385556);
    for(const i of [12,30]){
      box(side*i,11.4,-.38,.18,5.56,.19,iron);
      box(side*i,14.08,1,.18,.17,3.81,iron);
      box(side*i,13.5,.55,.12,.12,1.99,iron,0,-.64);
    }
  }
  box(0,14,1.48,82,.058,.065,iron);
  box(0,9.24,-.57,77,.061,.068,iron);
  for(let x=-34;x<=34;x+=1.9)box(x,9,-.57,.065,.69,.075,iron);
  b.done();
}

function carriage(frame,x,motor){
  const {box,rod,glow}=frame;
  const orange=motor?0xff8622:0xe5882d;
  box(x,9.37,0,10.45,.46,2.38,iron);
  box(x,10.05,0,10.15,1.14,2.54,orange);
  box(x,10.55,0,10.23,.11,2.62,cream);
  box(x,11.91,0,10.46,.24,2.66,maho);
  box(x,12.11,0,10.82,.23,2.91,cream);
  box(x,12.26,0,10.39,.13,2.32,0xcfbda4);
  box(x,12.37,0,7.45,.23,1.12,0x605443);
  box(x,12.51,0,7.76,.11,1.28,cream);
  for(const side of signs){
    for(const offset of [-3.23,-2.19,2.19,3.23]){
      rod(x+offset,9.31,side*.88,.66,.26,.66,iron,0,Math.PI/2);
      rod(x+offset,9.31,side*1.06,.31,.07,.31,0x867768,0,Math.PI/2);
    }
    // Front, steps, varnished bow and lantern.
    box(x+side*5.04,10.04,0,.17,1.17,2.29,maho);
    box(x+side*5.08,11.17,0,.15,1.23,2.06,0x284150);
    box(x+side*5.19,11.17,0,.12,1.21,.12,honey);
    box(x+side*5.22,9.5,0,.35,.24,2.23,0x311c18);
    rod(x+side*5.21,10.14,0,.37,.29,.37,0xffecac,Math.PI/2);
    box(x+side*5.47,9.37,0,.72,.17,.18,iron);
    glow(x,10.07,side*1.273,9.97,.61,.028,motor?0xc06323:0xab551e);
    for(let j=-4;j<=4;j++)box(x+1.08*j,10.07,side*1.307,.044,.61,.04,0xca7125);
    box(x,9.77,side*1.29,10.21,.084,.048,0xffc347);
    box(x,10.44,side*1.29,10.21,.083,.051,maho);
    // Open bays on the trailers, glazed on the motor coach.
    for(let i=-4;i<=4;i++){
      const cx=x+i*1.111;
      if(motor){
        box(cx,11.18,side*1.21,1.08,1.15,.074,0x29424b);
        box(cx,11.54,side*1.26,.95,.39,.035,0x75a5ab);
      }
      box(cx-.532,11.17,side*1.28,.124,1.3,.13,honey);
      box(cx,10.62,side*1.3,1.11,.091,.2,0x733a20);
      if(!motor&&((i+side)%3)){
        box(cx,10.74,side*.76,.53,.57,.36,i%2?0x417697:0xf4d697);
        rod(cx,11.17,side*.76,.33,.37,.33,0xc48254);
        rod(cx,11.34,side*.76,.36,.16,.36,0x553825);
      }
      glow(cx,11.78,side*1.25,.89,.10,.105,0xffcd66);
    }
    box(x+4.99,11.17,side*1.28,.124,1.33,.13,honey);
  }
  if(motor){
    for(const a of signs)for(const j of signs)
      box(x+.59*a,13.23+.35*j,0,1.40,.082,.08,iron,-a*j*.55);
    box(x,13.94,0,.79,.082,.74,iron);
  }
}

// Couple the crossing to the recorded approach, with the trolley still
// rolling as the driver brakes. No wall-clock state survives a replay seek.
function tramOffset(distance,time){
  // Limit travel so even the outer trucks stay on the 82 m of rail.
  // The small time bias always advances, including at a standstill.
  return 24.6*Math.tanh((distance-25)/92-.18*Math.tanh((time-90)/37));
}
export function tramCrossing(kit,s){
  const m=s.soller+104;
  vault(kit,m);
  const tram=new T.Group();
  tram.name='tramuntana-tramvia';kit.root.add(tram);
  const b=kit.batch('tramvia',{parent:tram});
  const frame=b.frame(m+1.54);
  for(const n of [-1,0,1])carriage(frame,11.15*n,n===0);
  b.done();
  const {x,z,normal}=kit.c.at(m/kit.c.length);
  return (pose,time,fx)=>{
    tram.visible=(pose.x-x)**2+(pose.z-z)**2<170**2;
    if(!tram.visible)return;
    const move=fx?tramOffset(m-kit.c.length*pose.progress,time):0;
    tram.position.set(normal.x*move,0,normal.z*move);
    tram.updateMatrix();tram.updateMatrixWorld(true);
  };
}
