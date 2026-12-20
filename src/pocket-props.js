import * as T from 'three';
import {paintModule} from './rally-camp.js';

const snow=0xfff7de,blue=0x106592,ink=0x142f4e,red=0xe43838,gold=0xffbd26,glass=0x5392a8;
const tau=Math.PI*2;
const mix=[red,gold,0x4ad3ce,0xec5d94,0x2a78d7];
export const portTown=['port','rio','lagoon','cliffs','coast','mosaic'];
export const sunbelt=['dunes','outback','canyon'];

// Distant details share a single painted mesh with the facade or roof.
export function village(theme,index){
  const tropical=theme==='rio',mediterranean=portTown.includes(theme),pit=theme==='air';
  const stone=['castle','fir','alpine'].includes(theme);
  const wall=(tropical?[0x29c4bf,0xe95675,0xffbd26,0x1680bb,0xff7944]:stone?
    [0xffefbf,0xe1c8a7,0xf6e9d3,0xe1bf95,0xf7c089]:
    [0xffe3b6,0xffba85,0xfff6e2,0xffdf99,0xf3a876])[index%5];
  const roof=theme==='cliffs'?0x277ab2:stone?0x474962:0xc55539;
  const h=(pit?1:1+(index%3)+(mediterranean?1:0))*3+2,w=pit?14:8;
  return paintModule(({add})=>{
    add('box',pit?0x7897a5:wall,0,h/2-.8,0,w,h+1.6,7);
    if(pit){
      add('box',ink,0,2,3.51,12,4,.14);
      add('box',snow,0,4.36,3.9,14,.4,1.3);
      add('box',gold,0,3.9,3.72,12,.25,.19);
    }else{
      add('box',stone?0x77443c:roof,0,h-.27,0,w+.4,.4,7.4);
      add('box',ink,-1.9,1.18,3.55,1.6,2.4,.18);
      for(let y=1.86;y<h-.7;y+=3)for(const x of [-2.67,0,2.67]){
        if(x<0&&y<2)continue;
        add('box',ink,x,y,0,1.36,1.61,7.13);
        add('box',glass,x,y+.22,0,1.12,.81,7.21);
        add('box',snow,x,y-.8,0,1.66,.17,7.42);
        if(mediterranean&&y>2)add('box',wall,x,y-.75,3.86,2.33,.56,1.05);
      }
    }
    if(tropical||theme==='mosaic'){
      add('box',snow,0,h+.08,0,w+.5,.24,7.5);
      add('tube',blue,1.91,h+.65,-1,.78,1.32,.78);
      add('box',ink,-2,h+.91,1,.06,2.1,.06);
    }else for(const side of [-1,1]){
      add('box',pit?0xc4d6db:roof,0,h+.77,side*1.96,w+1.1,.38,4.4,side*.40);
    }
    if(stone)for(const x of [-3.64,3.64])add('box',0x75493c,x,h/2,0,.34,h,7.29);
  });
}

export function boat(index){
  return paintModule(({add,rod})=>{
    add('round',snow,0,.5,0,3.56,1.26,8.8);
    add('round',mix[index],0,.36,0,3.61,.42,8.88);
    add('box',0xdca56e,0,1.17,0,2.98,.13,7.4);
    add('round',blue,0,1.65,.5,2.73,1.06,3.2);
    add('round',snow,0,2.18,.5,2.96,.18,3.6);
    if(index%2===0){
      rod(snow,.054,0,1,0,0,10,0);
      for(let i=0;i<16;i++){
        const h=3.5*(1-i/16);
        add('box',i<3?mix[index]:snow,0,2.56+i*.44,-h/2,.08,.46,h);
      }
    }else add('box',snow,0,1.33,-2,2.16,.3,1);
  });
}

export function blossom(i){
  return paintModule(({rod,add})=>{
    rod(0x70404c,.34,0,-.9,0,.1,3.8,.2);
    for(let j=0;j<6;j++){
      const a=j*2.4+i,x=Math.cos(a)*1.95,z=Math.sin(a)*1.95;
      rod(0x673144,.16,0,2.1,0,x,4.6,z);
      add('ball',[0xfa8daa,0xffbed1,0xee88af][(i+j)%3],x,4.58+.67*Math.sin(j),z,1.86,1.51,1.82);
    }
    add('ball',0xffcfdd,0,6,0,2.43,1.77,2.36);
  });
}

export function festivalGate(theme){
  const temple=theme==='sakura';
  return paintModule(({add,rod})=>{
    const main=temple?red:0x207e9e;
    for(const d of [-1,1]){
      add('tube',main,d*6,4.55,0,.51,10.3,.51,0,0,d*.04);
      add('tube',ink,d*6,.68,0,.67,1.6,.67);
      add('tube',gold,d*6,2,0,.56,.21,.56);
      add('box',main,0,7.16,0,15,.43,.46);
      add('box',ink,8*d,10.01,0,3,.44,1.28,0,0,d*.22);
      for(let j=0;j<3;j++){
        const x=d*(j+1)*1.48;
        rod(gold,.022,x,7,0,x,6.4,0);
        add('ball',j===1?snow:red,x,6.1,0,.34,.49,.34);
      }
    }
    add('box',main,0,9.15,0,17,.88,.74);
    add('box',ink,0,9.72,0,13.44,.51,1.29);
    add('box',gold,0,8.14,0,1.8,2.3,.3);
    add('box',ink,0,8.14,0,1.58,2.05,.41);
  });
}

export function landmark(parent,theme,material,clock,variant=0){
  function module(name,draw,root=parent){
    const mesh=new T.Mesh(paintModule(draw),material);
    mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return mesh;
  }
  if(theme==='sakura'||theme==='fair'){
    module('Pórtico de la noria',({add,rod})=>{
      for(const s of [-1,1])for(const z of [-1,1]){
        rod(snow,.46,s*9,-1,z*5,0,23,z*2.55);
        add('box',red,9*s,.7,5*z,3.4,3.1,3.3);
      }
      add('wheel',gold,0,23,0,2.6,7,2.6,Math.PI/2);
      add('wheel',red,0,23,0,1.93,7.4,1.93,Math.PI/2);
    });
    const ring=module('Noria',({rod})=>{
      for(let i=0;i<24;i++){
        const a=i*tau/24,b=(i+1)*tau/24;
        for(const d of [-1,1]){
          rod(i%2?red:snow,.35,18*Math.cos(a),18*Math.sin(a),d*1.33,18*Math.cos(b),18*Math.sin(b),d*1.33);
          rod(snow,.09,0,0,d*1.6,18*Math.cos(a),18*Math.sin(a),d*1.33);
        }
        rod(gold,.15,18*Math.cos(a),18*Math.sin(a),-1.3,18*Math.cos(a),18*Math.sin(a),1.3);
      }
    });
    ring.position.y=23;
    const cabins=new T.InstancedMesh(paintModule(({add})=>{
      add('box',ink,0,-1.6,0,2.03,2,2);
      add('box',0xffffff,0,-2.42,0,2.3,1.03,2.23);
      add('box',0xffffff,0,-.5,0,2.49,.57,2.42);
    }),material,16);
    const m=new T.Matrix4();
    for(let j=0;j<16;j++)cabins.setColorAt(j,new T.Color(mix[j%5]));
    parent.add(cabins);cabins.frustumCulled=false;
    return ()=>{
      const phase=ring.rotation.z=clock.value*.10;
      for(let j=0;j<16;j++){
        const a=phase+j*tau/16;
        cabins.setMatrixAt(j,m.makeTranslation(18*Math.cos(a),23+18*Math.sin(a),0));
      }
      cabins.instanceMatrix.needsUpdate=true;
    };
  }
  if(theme==='coast'||theme==='tuscany'||theme==='vine'){
    module('Molino',({add})=>{
      add('wheel',snow,0,8,0,4,18,4);
      for(let j=0;j<5;j++)add('wheel',red,0,17+j*.8,0,5-j,.85,5-j);
      for(let j=0;j<6;j++)add('box',ink,3.91*Math.sin(j*tau/6),8,3.91*Math.cos(j*tau/6),1.5,2.4,.55,0,j*tau/6);
      add('box',0x865338,0,2,3.81,2.08,4,1);
    });
    const sails=module('Aspas',({add,rod})=>{
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2;
        rod(ink,.2,0,0,0,12*Math.cos(a),12*Math.sin(a),0);
        add('box',snow,7*Math.cos(a),7*Math.sin(a),0,9.5,2.13,.19,0,.17,a);
        add('box',red,11.1*Math.cos(a),11.1*Math.sin(a),0,1.35,2.17,.25,0,0,a);
      }
      add('tube',gold,0,0,.31,.7,.79,.7,Math.PI/2);
    });
    sails.position.set(0,14,5.1);
    return ()=>{sails.rotation.z=.48+clock.value*.5;};
  }
  if(theme==='port'||theme==='lagoon'||theme==='cliffs'){
    module('Faro del canal',({add,rod})=>{
      add('wheel',0x657586,0,.73,0,6.9,3.3,6.9);
      for(let j=0;j<7;j++)add('wheel',j%2?red:snow,0,2.85+j*2.61,0,3.7-.18*j,2.71,3.7-.18*j);
      add('wheel',ink,0,20,0,3.68,.8,3.68);
      add('wheel',gold,0,22,0,2.23,3.33,2.23);
      for(let j=0;j<12;j++){
        const x=2.34*Math.cos(j*tau/12),z=2.34*Math.sin(j*tau/12);
        rod(ink,.1,x,20,z,x,24,z);
      }
      add('wheel',red,0,24,0,3,.94,3);
      add('ball',red,0,24.42,0,2.11,1.15,2.11);
      add('tube',ink,0,26.72,0,.09,4,.09);
    });
    return;
  }
  if(theme==='alpine'||theme==='castle'||theme==='fir'||theme==='park'||theme==='mosaic'){
    module('Puerta de la colina',({add,rod})=>{
      const wall=theme==='mosaic'?0xffc356:theme==='alpine'?0xbf8963:0xeccc99;
      const top=theme==='park'||theme==='mosaic'?red:0x285277;
      for(let j=-1;j<=1;j++){
        const x=j*12,h=j?15:23;
        add('box',wall,x,h*.5-1.1,0,7.4,h+2.2,8);
        add('box',snow,x,h,0,8.1,.83,8.8);
        for(let k=0;k<6;k++)add('box',top,x,h+.69+k,0,8.9-k*1.4,1.1,9-k*1.42);
        for(let i=0;i<3;i++)for(const side of [-1,1])
          add('box',ink,x+side*1.53,h-2.84-4.23*i,0,1.22,2.64,8.23);
        rod(gold,.09,x,h+4,0,x,h+11,0);
        add('box',mix[(j+2+variant)%5],x+1.42,h+10,0,2.84,1.81,.09);
        if(j)add('box',wall,x*.5,4,-1,11,10,4);
      }
      add('wheel',snow,0,17.3,4.25,2.65,.33,2.65,Math.PI/2);
      rod(ink,.15,0,17.3,4.53,.97,18.53,4.53);rod(ink,.15,0,17.3,4.53,-1.89,17.95,4.53);
    });
    return;
  }
  if(theme==='air'){
    const stunt=module('Patrulla aérea',({add})=>{
      for(let i=-1;i<=1;i++){
        const x=i*14,z=i?10:0;
        add('ball',red,x,0,z,1,1,5.9);add('ball',blue,x,.66,z-.77,.8,.83,2.23);
        add('box',snow,x,0,z,13,.39,2.35);add('box',gold,x,.58,z+4,4.3,.25,1.49);
        add('box',red,x,1.34,z+4,.35,2.4,1.5);
        for(const s of [-1,1])add('box',blue,x+s*5.47,.02,z,1.16,.43,2.37);
      }
    });
    return ()=>{stunt.position.set(Math.sin(.14*clock.value)*80,25,85*Math.sin(.21*clock.value));stunt.rotation.z=.2*Math.cos(clock.value*.4);};
  }
  if(theme==='dunes'||theme==='rio'){
    module('Torres de la bahía',({add})=>{
      for(const d of [-1,1]){
        const h=d>0?43:32;
        for(let i=0;i<h;i+=3){
          const w=8+.15*(h-i);
          add('box',glass,10*d,i,0,w,3,w,0,i*.016);
          add('box',theme==='dunes'?snow:mix[i%5],10*d,i+1.4,0,w+.93,.46,w+.93,0,i*.016);
        }
        add('tube',gold,10*d,h+3,0,.18,10,.18);
      }
    });
    return;
  }
  module('Arco de roca',({add})=>{
    for(const s of [-1,1])for(let i=0;i<5;i++){
      const r=5.77-.6*i;
      add('tube',[0x9c4b2b,0xcd6439,0xdd9a62,0xb6542d,0xe78646][i],s*(9-i*.36),i*4,0,r,4.42,r*.89,0,i*.35);
    }
    add('round',0xc36132,0,18.51,0,24.1,5.4,10.2,0,0,.04);
  });
}
