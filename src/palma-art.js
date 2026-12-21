import {sites} from './mallorca-route.js';
import {casas} from './palma-casas.js';
import {laSeu} from './palma-seu.js';
import {passeig} from './palma-passeig.js';
import {moll} from './palma-moll.js';
import {palmaPromenade} from './mallorca-promenade.js';

export function palmaArt(c,root,u,random){
  const s=sites(c),start=root.children.length;
  laSeu(c,root,u,s);
  // Keep the tracery, towers and the solid nave on a single sight line.
  // The upper rose is already visible above the trees from the harbour.
  const cathedral=root.children.slice(start);
  const landmark=root.getObjectByName('palma-la-seu-box');
  landmark.computeBoundingSphere();
  const {center:site,radius}=landmark.boundingSphere;
  const skyline=(radius+414)**2;
  const balconies=casas(c,root,u,random,s);
  const lights=passeig(c,root,u,random,s,balconies);
  moll(c,root,u,random,s);
  const blocks=root.children.slice(start+cathedral.length).filter(mesh=>mesh.isInstancedMesh).map(mesh=>{
    mesh.computeBoundingSphere();
    const {center,radius}=mesh.boundingSphere;
    const small=mesh.name==='palma-flors'||mesh.name==='palma-jardi'||mesh.name==='palma-geranis';
    return {mesh,center,outer:(radius+(small?84:217))**2,inner:(radius+83)**2,
      count:mesh.count,shells:mesh.userData.palmaShells};
  });
  const walk=palmaPromenade(c,root);
  return (pose,time,fx,weather)=>{
    walk(pose,time,fx);
    lights(pose,weather?.cloud??u.cloud?.value??0);
    const visible=(site.x-pose.x)**2+(site.z-pose.z)**2<skyline;
    for(const mesh of cathedral)mesh.visible=visible;
    for(const {mesh,center,outer,inner,count,shells} of blocks){
      const d=(center.x-pose.x)**2+(center.z-pose.z)**2;
      mesh.visible=d<outer;
      if(shells)mesh.count=d<inner?count:shells;
    }
  };
}
