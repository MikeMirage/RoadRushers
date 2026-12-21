import {sites} from './mallorca-route.js';
import {tramuntanaKit} from './tramuntana-kit.js';
import {villages} from './tramuntana-town.js';
import {grove} from './tramuntana-grove.js';
import {serra} from './tramuntana-serra.js';
import {tramCrossing} from './tramuntana-tram.js';
import {marina} from './tramuntana-port.js';

export function tramuntanaArt(c,root,u,random){
  const s=sites(c),kit=tramuntanaKit(c,root);
  const trees=grove(kit,s,random,u);
  villages(kit,s,random);
  serra(kit,s,random);
  const cross=tramCrossing(kit,s);
  const boats=marina(kit,s,random);
  return (pose,time,fx)=>{
    kit.cull(pose);
    trees(fx);
    cross(pose,time,fx);
    boats(pose,time,fx);
  };
}
