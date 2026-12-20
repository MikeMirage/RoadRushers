import { catalogSlot } from './catalog-slot.js';
import { skins } from '../studio/p2/liveries.js';
import { catalog } from '../studio/p2/cars.js';
import { VEHICLES as profiles } from './config.js';
export * from './config.js';

// Physical stats, ownership, upgrade cards, ghosts and class eligibility
// keep their original save keys. Only the workshop chooses the visual model.
export const VEHICLES = profiles.map(v=>({...v}));
for (const vehicle of VEHICLES) {
  const slot=catalogSlot(vehicle.id);
  if(slot.id!==vehicle.id)throw new Error('Unregistered garage slot '+vehicle.id);
  const spec=catalog.find(v=>v.id===slot.model);
  const finish=skins[slot.model][slot.skin-1];
  Object.assign(vehicle,{model:slot.model,name:slot.name,placeholder:slot.placeholder,
    color:finish?.paint??spec.paint,modelName:spec.name,skin:finish?.id||''});
  if(vehicle.id==='coda')vehicle.description='Pick-up de rally raid. Dirección progresiva y derrape fácil de recoger.';
  if(vehicle.id==='apex')vehicle.description='Berlina de rally de tracción integral. Entra limpio y acelera a la salida.';
  if(vehicle.id==='velo')vehicle.description='Roadster ligero de capó largo y propulsión. Gira con el gas y exige un contravolante fino.';
  if(vehicle.id==='c7-sport')vehicle.description='Coupé deportivo de capó bajo, aletas anchas y habitáculo retrasado.';
  if(vehicle.prototype||slot.placeholder){
    vehicle.category=spec.type.toUpperCase();
    vehicle.inspiration=spec.name;
    vehicle.era='';
    vehicle.description=finish
      ? spec.name+' · '+finish.name+'. Conserva su propia configuración de carrera.'
      : 'Cupé de rally con faros escamoteables y silueta en cuña.';
    delete vehicle.modelUrl;
  }
}

export const ORIGINAL_VEHICLES = VEHICLES.filter(v=>!v.placeholder);
export const NEW_VEHICLES = VEHICLES.filter(v=>v.placeholder);
