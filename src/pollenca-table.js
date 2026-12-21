// This miniature is shared by the garage preview and the offline USDZ baker.
// Local coordinates are in game metres. The car's tyre plane is always y=0.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {customCar,validateKit} from '../studio/p2/fitment.js';
import {portHouse} from './formentor-llotja.js';
import {datePalm} from './formentor-port.js';
import {tramuntanaKit} from './tramuntana-kit.js';

export const tableScale=.03;
export function miniature(){
  const root=new T.Group();
  function group(name){
    const g=new T.Group();
    g.name=name;
    root.add(g);
    return g;
  }
  const car=group('Stelva'),road=group('Passeig'),shore=group('Platja'),villa=group('Porxo'),trees=group('Palmeres');
  const suv=customCar('stelva',validateKit('stelva',{}),{service:false});
  car.add(suv.root);
  suv.root.rotation.y=1.26;
  const materials=new Map();
  function mesh(parent,g,color,x,y,z){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.78}));
    const o=new T.Mesh(g,materials.get(color));
    o.position.set(x,y,z);
    parent.add(o);
    return o;
  }
  const box=(parent,color,x,y,z,w,h,d,r=0)=>mesh(parent,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),color,x,y,z);
  const ivory=0xfff4d6,navy=0x103450,brass=0xffbc54;
  // A thin slab keeps the wheels on the table while the scenery grows.
  box(road,navy,0,-.14,-.85,16,.25,16,.11);
  box(road,0x434655,0,-.011,-.3,15.96,.018,4.6);
  for(const z of [-2.28,1.72])box(road,ivory,0,-.001,z,15.8,.002,.052);
  for(const s of [-1,1])for(let i=0;i<5;i++)
    box(road,ivory,5.5*s,.001,-1.85+i*.76,1.62,.004,.36);
  for(const z of [-5.725,2.52])box(road,0xe8c9a0,0,.026,z,15.95,.094,z<0?6.25:1.04);
  for(const z of [-2.65,2.06])box(road,ivory,0,.05,z,15.95,.08,.13);
  box(shore,0xffdc9f,0,.004,4.27,15.95,.048,2.46);
  box(shore,0x00a7b4,0,.003,6.3,15.95,.047,1.63);
  box(shore,0x5cdbcd,0,.026,5.74,15.95,.008,.5);
  for(let i=0;i<28;i++){
    const x=-7.55+.55*i;
    box(shore,0xe5fff3,x,.036,5.54+.04*Math.sin(i),.54,.012,.06).rotation.y=-.07*Math.cos(i);
    if(i%3)box(shore,0x87f6ed,x,.035,6.5+.38*Math.sin(5*i),.29,.008,.032);
  }
  // Beach umbrellas, striped towels and two hauled-up boats.
  for(const s of [-1,1]){
    const x=s*5.8;
    box(shore,0x965234,x,.78,4.18,.055,1.5,.055);
    for(let i=0;i<10;i++){
      const panel=new T.ConeGeometry(.93,.38,3,1,true,i*Math.PI/5,Math.PI/5);
      mesh(shore,panel,i%2?ivory:s<0?0xe94532:0x008696,x,1.55,4.18).material.side=T.DoubleSide;
    }
    box(shore,s<0?0x128fb5:0xed5144,x-s*.4,.046,4.65,1.68,.03,.6,.014);
    for(const t of [-1,1])box(shore,ivory,x-s*.4+t*.69,.063,4.65,.056,.01,.6);
    const boat=new T.Group();
    shore.add(boat);
    boat.position.set(s*2,.14,4.32);
    boat.rotation.y=s*.16;
    for(const [color,y,w,h,d] of [[s<0?0xffda00:0xff7610,0,1.54,.14,.27],[navy,.115,.4,.034,.17]])
      mesh(boat,new T.SphereGeometry(1,20,8).scale(w,h,d),color,0,y,0);
    box(boat,navy,.23,.18,0,.045,.035,1.16).rotation.y=.32;
  }
  // Reuse the actual open arches and shutters. The neighbouring hotels are
  // intentionally outside the bounds of the little island.
  const kit=tramuntanaKit({length:100,at:()=>({x:0,y:0,z:0,heading:0})},villa,'formentor');
  portHouse(kit,kit.batch('neighbours'));
  const house=villa.children[0];
  house.scale.setScalar(.49);
  house.rotation.y=Math.PI/2;
  house.position.set(0,.07,-3.57);
  const palm=datePalm(),foliage=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  for(const s of [-1,1]){
    const tree=new T.Mesh(palm,foliage);
    tree.scale.setScalar(s<0?.76:.65);
    tree.position.set(4.52*s,.08,-3.63);
    trees.add(tree);
    box(villa,ivory,5.34*s,.46,-7.15,5.14,.78,2.9,.1);
    for(let i=0;i<10;i++){
      const x=s*(3.38+i*.44);
      mesh(trees,new T.IcosahedronGeometry(.59),i%2?0x528541:0x326349,x,1+.13*Math.sin(i),-7.15);
      mesh(trees,new T.IcosahedronGeometry(.3),0xe73769,x,1.26,-6.76);
    }
    const x=s*6.92;
    box(trees,navy,x,1.36,-3.26,.09,2.7,.09);
    box(trees,brass,x,2.74,-3.26,.3,.42,.3,.05);
    box(trees,navy,x,2.98,-3.26,.4,.07,.4);
    box(trees,0xad6139,s*5.76,.48,-4.72,1.94,.12,.54);
    for(const side of [-1,1])box(trees,navy,s*5.76+side*.74,.26,-4.72,.09,.41,.43);
  }
  return {root,car,parts:[road,shore,villa,trees]};
}
