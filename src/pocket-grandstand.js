import * as T from 'three';
import {paintModule,crowdModel} from './rally-camp.js';
import {supporterMaterial} from './rally-fans.js';

const ink=0x14213c,shadow=0x101933,metal=0x8998ac,cream=0xfffae6,gold=0xffbc16;
const blocks=[-22.5,-7.5,7.5,22.5];
const rise=.68,step=1.21,rows=8;
const xOf=i=>14.38+i*step,level=i=>1.65+rise*i;

// Cantilevered sail over the back two tiers. Keep the front open to the
// overhead race camera, including the sightline under the lighting truss.
function tribune(accent){
  return paintModule(({add,rod})=>{
    const beam=(color,x,y,z,w,h,d,rx=0,rz=0)=>add('box',color,x,y,z,w,h,d,rx,0,rz);
    beam(ink,18.55,.62,0,10.5,1.24,60.5);
    beam(shadow,13.47,1,0,.43,1.9,60.5);
    beam(accent,13.22,1.93,0,.14,.14,60.5);
    for(let z=-30;z<=30;z+=3){
      beam(metal,13.44,2.36,z,.065,.93,.065);
    }
    for(const y of [2.19,2.75])beam(cream,13.44,y,0,.065,.062,60);
    for(let i=0;i<rows;i++){
      const x=xOf(i),y=level(i);
      beam(ink,x,y*.5-.1,0,1.22,y+.14,60);
      for(const [b,z] of blocks.entries()){
        const seat=(b+Math.floor(i/3))%3?0x2460a6:accent;
        beam(seat,x+.02,y+.12,z,.5,.29,12.7);
        beam(seat,x+.27,y+.31,z,.13,.6,12.7,0,-.08);
        beam(0x28375a,x-.32,y,z,.53,.05,12.8);
      }
    }
    for(let z=-30;z<=30;z+=15){
      for(let i=0;i<rows*2;i++){
        const x=xOf(0)+step*(i*.5-.25),y=level(0)+rise*(i*.5-.47);
        beam(metal,x,y,z,.62,.34,1.94);
        beam(gold,x-.24,y+.18,z,.12,.05,1.96);
      }
      for(const x of [14.15,18.36,22.7])beam(cream,x,level((x-14.38)/step)+.48,z,.065,.96,.065);
      rod(cream,.055,14,2.37,z,22.94,7.43,z);
      beam(ink,23.98,5.36,z,.53,10.72,.53);
      rod(cream,.14,24,8.1,z,19,10.65,z);
      rod(metal,.12,24,10.42,z,18.5,10.91,z);
      rod(ink,.098,24,10.52,z,24,12.54,z);
      rod(metal,.037,24,12.5,z,18.6,10.85,z);
      rod(metal,.037,24,12.5,z,26.4,10.25,z);
      beam(ink,18.6,10.11,z,1.04,.97,2.8,0,.33);
      for(let j=-2;j<=2;j++)for(const y of [9.99,10.36]){
        beam(0xfff7d3,18+(10-y)*.32,y,z+j*.49,.16,.24,.39,0,.33);
      }
    }
    for(const z of blocks){
      // A folded roof, continuous upper chord and diagonal bracing.
      for(const side of [-1,1]){
        const c=z+side*3.75;
        beam(cream,22.51,10.86,c,8.22,.18,7.61,side*.091,-.088);
        beam(accent,18.45,10.98,c,.27,.59,7.54,side*.091);
        beam(ink,18.48,10.62,c,.31,.14,7.56,side*.091);
      }
      beam(metal,18.83,10.04,z,.14,.15,15);
      for(let i=0;i<10;i++){
        const a=z-7.5+1.5*i;
        rod(cream,.059,18.81,10.04,a,18.81,10.79-Math.abs(z-a-.75)*.082,a+.75);
        rod(cream,.059,18.81,10.79-Math.abs(z-a-.75)*.082,a+.75,18.81,10.04,a+1.5);
      }
      beam(0x2f4769,23.88,7.43,z,.13,2,14.64);
      beam(accent,23.79,8.42,z,.23,.27,14.68);
      for(const side of [-1,1]){
        beam(ink,14.44,3.83,z+side*5.77,.067,4.94,.067);
        beam(cream,14.44,6.32,z+side*5.77,.119,.14,.119);
      }
    }
  });
}

// Cloth panels share the supporters' clock. The pole edge remains fixed.
function flags(scene,standards,accent,clock){
  const pos=[],cols=[],uv=[],index=[],color=new T.Color();
  for(const s of standards)for(const [section,center] of blocks.entries())for(const side of [-1,1]){
    const z=s+center+side*5.77,check=(section+side)%3===0;
    for(let i=0;i<12;i++)for(let j=0;j<4;j++){
      const c=check?((Math.floor(i/2)+j)%2?cream:shadow):
        j===2?cream:j===3?ink:[accent,0xe92c45,0x12b2bf,gold][section];
      const base=pos.length/3;
      color.setHex(c);
      for(const [u,v] of [[i,j],[i+1,j],[i+1,j+1],[i,j+1]]){
        pos.push(14.44,4.74+v*.38,z-side*u*.217);
        cols.push(color.r,color.g,color.b);
        uv.push(u/12,z);
      }
      index.push(base,base+1,base+2,base,base+2,base+3);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(index);
  const cloth=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  cloth.onBeforeCompile=s=>{
    s.uniforms.poleTime=clock;
    s.vertexShader='uniform float poleTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float beat=poleTime*7.+uv.y*2.2-uv.x*8.;
      transformed.x+=uv.x*(.43*sin(beat)+.2*cos(beat*1.67)-.41);
      transformed.y+=uv.x*(.24*cos(beat)-.21);
    `);
  };
  cloth.customProgramCacheKey=()=>'pocket-flags';
  const mesh=new T.Mesh(geo,cloth);mesh.name='pocket-flags';scene.add(mesh);
  return mesh;
}

function distantFan(){
  return paintModule(({add,joint})=>{
    add('box',0xffffff,0,.97,0,.62,.67,.42);
    add('box',0xffc392,0,1.47,0,.47,.43,.42);
    add('box',ink,0,1.74,.052,.6,.16,.58);
    for(const side of [-1,1]){
      joint(side);
      add('box',cream,.4*side,1.43,0,.14,.64,.15,0,0,-.47*side);
    }
  });
}

export function pocketGrandstand(scene,spec,accent,sign,print){
  const clock={value:0},sections=[],fans=supporterMaterial(clock);
  // Spend the extra geometry only on the near section. Far figures still
  // move, with the same shirt colours as their detailed counterparts.
  const cheapFans=supporterMaterial(clock),animate=cheapFans.onBeforeCompile;
  cheapFans.onBeforeCompile=s=>{
    animate(s);
    s.vertexShader=s.vertexShader.replace('#include <color_vertex>',
      '#include <color_vertex>\n if(color.g<.99)vColor.rgb=color.rgb;');
  };
  cheapFans.customProgramCacheKey=()=>'pocket-far-seats';
  const pavilion=tribune(accent),solid=new T.MeshLambertMaterial({vertexColors:true});
  const models=Array.from({length:6},(_,i)=>crowdModel(i)),far=distantFan();
  const palette=[gold,0xf12037,0x049ad8,cream,0x39476f,accent];
  const cloth=flags(scene,spec.stands,accent,clock);
  const unit=new T.Object3D();
  let seed=spec.pocket.seed;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const banner=print('PRL   ///   '+spec.name.toUpperCase()+'     •     POCKET RACING LEAGUE','#101e3c','#fff6dd',2400);
  for(const s of spec.stands){
    const root=new T.Group();
    root.name='pocket-tribune';scene.add(root);
    const structure=new T.Mesh(pavilion,solid);
    structure.position.z=s;structure.castShadow=structure.receiveShadow=true;root.add(structure);
    for(const dz of [-15,15])root.add(sign(s+dz,13.22,1.14,29.54,1.31,banner,Math.PI/2));
    const detail=new T.Group();root.add(detail);
    const seats=[];
    for(const [block,z] of blocks.entries())for(let row=0;row<rows;row++){
      for(let j=-5;j<=5;j++){
        if(rand()<.094)continue;
        const style=rand()<.36?(block+Math.floor(row/4))%5:Math.floor(rand()*6);
        unit.position.set(xOf(row)-.16,level(row)+.2,s+z+j*1.14+rand()*.16-.08);
        unit.rotation.set(0,-Math.PI/2+(rand()-.5)*.74,0);
        const k=.79+.21*rand();unit.scale.set(k,k*(.9+.19*rand()),k);unit.updateMatrix();
        seats.push({matrix:unit.matrix.clone(),style});
      }
    }
    const batch=(geometry,list,distant)=>{
      const crowd=new T.InstancedMesh(geometry,distant?cheapFans:fans,list.length);
      for(const [i,seat] of list.entries()){
        crowd.setMatrixAt(i,seat.matrix);
        if(distant)crowd.setColorAt(i,new T.Color(palette[seat.style]));
      }
      crowd.name=distant?'pocket-gallery':'pocket-supporters';
      (distant?root:detail).add(crowd);
      return crowd;
    };
    models.forEach((model,i)=>batch(model,seats.filter(seat=>seat.style===i),false));
    const cheap=batch(far,seats,true);
    sections.push({s,root,detail,cheap});
  }
  return (drive,dt)=>{
    clock.value+=dt;
    cloth.visible=false;
    for(const {root,s,detail,cheap} of sections){
      const d=Math.hypot(drive.x-18,drive.z-s);
      root.visible=d<200;
      detail.visible=d<57;cheap.visible=!detail.visible;
      if(root.visible)cloth.visible=true;
    }
  };
}
