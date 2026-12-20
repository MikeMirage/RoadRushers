import {studioCatalog as catalog} from '../studio/p2/cars.js';

// The timing profiles retain their save IDs. Only a complete, distinct
// chassis can appear in the collection. All awards start in factory trim.
const bodies={coda:'raptor',bambino:'julia',gullwing:'vier',deuce:'classic',
  willy:'buggy',gelande:'titan',fairwind:'s15',neun:'c992',molsheim:'vector',
  modena:'nord',sovereign:'jag',boxer:'stern'};
const profiles=new Map(Object.entries(bodies).map(([id,body])=>[body,id]));
const slots=new Map(),previews=new Map();
for(const {id:model,name,candidate} of catalog){
  const id=profiles.get(model)??model;
  const slot={id,model,name,skin:0,placeholder:false};
  if(!candidate)slots.set(id,slot);
  previews.set(model,{...slot,id:model});
}
export const slotKeys=[...slots.keys()];
export const retiredSlots={
  parisienne:'borough',bubble:'kafer',montane:'bambino',speedwell:'willy',deesse:'borough',
  belvedere:'mustang',stingray:'c7-sport',camaro:'charger',challenger:'mustang',
  firebird:'superbird',gto:'charger',moorland:'trailmaster',bronco:'willy',
  raptor:'stratos',kombu:'kafer',seven:'hachiro'
};
export const canonicalCar=id=>Object.hasOwn(retiredSlots,id)?retiredSlots[id]:id;
export const catalogSlot=id=>slots.get(canonicalCar(id))??previews.get(id)??slots.get('apex');

// Convert once on read, before validating an ongoing event. Keep the best
// grade and total card balance. A merge never creates a second garage entry.
export function migrateCollection(s){
  if(!s||typeof s!=='object')return s;
  if(Array.isArray(s.owned))s.owned=[...new Set(s.owned.map(canonicalCar))];
  if(s.run?.vehicleId)s.run.vehicleId=canonicalCar(s.run.vehicleId);
  if(s.focus)s.focus=canonicalCar(s.focus);
  for(const [old,id] of Object.entries(retiredSlots)){
    for(const key of ['levels','cards','components','carStyle','styleDefaults','finishes']){
      const record=s[key];
      if(!record||typeof record!=='object'||!Object.hasOwn(record,old))continue;
      const from=record[old],to=record[id];
      if(key==='cards'||key==='levels'){
        const safe=n=>Number.isSafeInteger(n)&&n>=0?n:0;
        record[id]=key==='cards'?safe(from)+safe(to):Math.max(safe(from),safe(to));
      }else if(key==='components'){
        record[id]={...to};
        for(const [part,val] of Object.entries(from||{})){
          if(val?.owned>(to?.[part]?.owned||0))record[id][part]=val;
        }
      }else if(key==='finishes'){
        record[id]=[...new Set([to,from].filter(Array.isArray).flat())];
      }else record[id]={...from,...to};
      delete record[old];
    }
    if(s.claims?.['contract-'+old]&&typeof s.claims==='object')s.claims['contract-'+id]=true;
  }
  return s;
}
