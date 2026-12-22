import {createRallyDamage} from './rally-car-damage.js';

export const REPAIR_PRICE=5;
export function dents(state,id){
  const list=state?.carDents?.[id];
  return Array.isArray(list)?list.filter(d=>d&&[d.x,d.y,d.z,d.force].every(Number.isFinite)&&
    Math.abs(d.x)<=1.2&&Math.abs(d.z)<=1.2&&d.y>=0&&d.y<=1.2&&d.force>=.3&&d.force<=1).slice(-4):[];
}
// Keep one representative strike per face in normalized body coordinates.
export function recordDent(list,d){
  const face=p=>Math.abs(p.x)>Math.abs(p.z)?Math.sign(p.x):2*Math.sign(p.z);
  const old=list.find(p=>face(p)===face(d));
  if(old&&old.force>=d.force)return list;
  return [...list.filter(p=>p!==old),d];
}
export function showDents(scene,model,list=[]){
  if(!model?.bodyRig)return;
  const key=JSON.stringify(list);
  if(model.garageDents===key)return;
  model.rallyDamage?.dispose();
  if(list.length){
    const damage=createRallyDamage(scene,model);
    for(const panel of list)damage.showPanel(panel);
  }
  model.garageDents=key;
}
export function repairCar(league,id,revision){
  return league.execute(async()=>{
    const before=league.state;
    if(!league.saved||league.readOnly||!league.storage)throw Error('No se puede guardar la reparación.');
    if(before.revision!==revision||!league.owns(id))throw Error('Revisa el coche seleccionado.');
    if(!dents(before,id).length)throw Error('El coche ya está reparado.');
    if(before.credits<REPAIR_PRICE)throw Error('Créditos insuficientes.');
    const payment=league.transaction(s=>{
      delete s.carDents[id];
      s.credits-=REPAIR_PRICE;
      return league.receipt(s,{id:'repair-'+(revision+1),type:'workshop',part:'repair',
        vehicleId:id,credits:-REPAIR_PRICE,balanceAfter:s.credits});
    });
    if(!league.saved){
      league.state=before;league.saved=true;
      throw Error('No se pudo guardar. No se han cobrado créditos.');
    }
    return payment;
  });
}
