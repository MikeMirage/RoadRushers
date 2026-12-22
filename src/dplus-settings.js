export const defaults={price:1,unlockCards:1,workshop:1,yieldCR:1,quantity:1,discovery:1,ownedBias:.62};
export const rules={...defaults};

// Called only before loading the catalogue in a fresh sandbox worker.
export function configure(values={}){
 for(const key of Object.keys(defaults)){
  const n=values[key]??defaults[key];
  if(!Number.isFinite(n)||n<(key==='ownedBias'?0:.25)||n>(key==='ownedBias'?1:3))throw Error('Valor no válido '+key);
  rules[key]=n;
 }
}
