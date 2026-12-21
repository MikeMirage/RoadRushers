import {sites} from './mallorca-route.js';
import {tramuntanaKit} from './tramuntana-kit.js';
import {villages} from './tramuntana-town.js';
import {grove} from './tramuntana-grove.js';
import {serra} from './tramuntana-serra.js';
import {mottling} from './tramuntana-pont.js';
import {foradada} from './tramuntana-foradada.js';
import {tramCrossing} from './tramuntana-tram.js';
import {marina} from './tramuntana-port.js';

export function tramuntanaArt(c,root,u,random){
  const s=sites(c),kit=tramuntanaKit(c,root);
  const trees=grove(kit,s,random,u);
  villages(kit,s,random);
  const grain=mottling();
  const foothills=serra(kit,s,random,grain);
  const coast=foradada(kit,s,u,foothills);
  const cross=tramCrossing(kit,s,grain);
  const boats=marina(kit,s,random);
  return (pose,time,fx)=>{
    kit.cull(pose);
    coast(pose,fx);
    trees(fx);
    cross(pose,time,fx);
    boats(pose,time,fx);
  };
}
