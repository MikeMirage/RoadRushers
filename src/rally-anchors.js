import * as THREE from 'three';

// One local pivot per physical object, independent of its draw batches.
// Keep mesh references out of userData serialization and vehicle replays.
const anchors=Symbol('rally anchors');

export function rallyAnchor(kind,x,y,z,radius,height){
  return {kind,x,y,z,radius,height,pieces:[]};
}

export function bindRallyPiece(mesh,index,anchor,owner=mesh){
  if(!anchor)return;
  anchor.pieces.push({mesh,index});
  (owner[anchors]??=[]).push(anchor);
}

// Collect only after the destination's art pass has replaced the prototype
// vegetation. Each finished botanical instance contains its complete plant.
export function exposeRallyProps(root){
  let cache;
  Object.defineProperty(root.userData,'rallyProps',{get(){
    if(cache)return cache;
    const result=new Set(),m=new THREE.Matrix4(),scale=new THREE.Vector3();
    const plants={
      'botany-palm':['palm',.27,5],
      'botany-palms':['palm',.27,5],
      'botany-spruce':['tree',.25,6.8],
      'botany-oak':['tree',.32,5.5],
      'botany-understory':['plant',.36,.67],
      'botany-banana':['plant',.53,1.32],
      'botany-ferns':['plant',.39,.85],
      'botany-flowers':['plant',.28,.84],
    };
    for(const mesh of root.children){
      if(mesh[anchors])for(const a of mesh[anchors])result.add(a);
      const profile=plants[mesh.name];
      if(!profile||!mesh.isInstancedMesh)continue;
      for(let index=0;index<mesh.count;index++){
        mesh.getMatrixAt(index,m);scale.setFromMatrixScale(m);
        const [kind,r,h]=profile,e=m.elements;
        const a=rallyAnchor(kind,e[12],e[13],e[14],scale.x*r,scale.y*h);
        a.pieces.push({mesh,index});
        result.add(a);
      }
    }
    return cache=[...result];
  }});
}

// Placement runs before the biome art pass replaces the placeholder trees.
export function placedAnchors(root){
  return [...new Set(root.children.flatMap(m=>m[anchors]??[]))];
}
