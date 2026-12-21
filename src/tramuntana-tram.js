import * as T from 'three';
import {tramCars} from './tramuntana-tramvia.js';
import {stoneBridge} from './tramuntana-pont.js';
import {valleyRim} from './tramuntana-vall.js';
import {hillVillage} from './tramuntana-vila.js';

const iron=0x473c30;
const signs=[-1,1];

// A shallow segmental vault. The two piers alone have footprints. The
// overhead spans use the game's cutaway for high chase and replay cameras.
function vault(kit,m,map){
  const b=kit.batch('pont',{cut:true});
  const {box,glow}=b.frame(m);
  const span=28,half=kit.c.widthAt(m/kit.c.length)*.5+1.7;
  for(const side of signs){
    box(side*(half+4.9),3.5,14,9.8,10.2,28,0x89694e,0,0,0,true);
    box(side*(half+16),4,2,16,9.6,5,0xc59d76);
    box(side*(half+.06),4.04,14,.38,.28,28.2,0xb79a6b);
    box(side*(half-.02),.32,14,.38,.87,28.2,0x6a4532);
    for(let j=0;j<6;j++){
      box(side*(half-.22),3.17,j*4.6+2.5,.17,.48,1.33,iron);
      glow(side*(half-.34),3.16,j*4.6+2.5,.12,.23,1.13,0xffbb47);
    }
  }
  stoneBridge(kit,m,half,span,map);
  box(0,8.63,14,17,.29,28.5,0x997753);
  for(const z of [-.74,28.75])box(0,8.26,z,34,.35,.47,0x624335);
  for(const z of [0,28])for(const side of signs){
    box(side*22,8.46,z,28,.32,1.4,0xc7b391);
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

// Couple the crossing to the recorded approach, with the trolley still
// rolling as the driver brakes. No wall-clock state survives a replay seek.
function tramOffset(distance,time){
  // Limit travel so even the outer trucks stay on the 82 m of rail.
  // The small time bias always advances, including at a standstill.
  return 24.6*Math.tanh((distance-25)/92-.18*Math.tanh((time-90)/37));
}
export function tramCrossing(kit,s,map){
  const m=s.soller+104;
  const hills=valleyRim(kit,m,map);
  hillVillage(kit,m,map);
  vault(kit,m,map);
  const tram=new T.Group();
  tram.name='tramuntana-tramvia';kit.root.add(tram);
  tramCars(kit,m+1.54,tram);
  const {x,z,normal}=kit.c.at(m/kit.c.length);
  return (pose,time,fx)=>{
    const distance=kit.c.length*pose.progress-m;
    hills.visible=distance>-900&&distance<418;
    tram.visible=(pose.x-x)**2+(pose.z-z)**2<170**2;
    if(!tram.visible)return;
    const move=fx?tramOffset(-distance,time):0;
    tram.position.set(normal.x*move,0,normal.z*move);
    tram.updateMatrix();tram.updateMatrixWorld(true);
  };
}
