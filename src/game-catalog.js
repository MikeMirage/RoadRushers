import { fitPowertrain } from './powertrain.js';
import { catalogSlot, slotKeys } from './catalog-slot.js';
import { catalog } from '../studio/p2/cars.js';
import { VEHICLES as profiles } from './config.js';
export * from './config.js';

// Ownership and upgrade cards keep the original save keys. Stock timing
// events still borrow the immutable profiles in config.js.
export const VEHICLES = profiles.filter(v=>slotKeys.includes(v.id)).map(v=>({...v}));
for (const vehicle of VEHICLES) {
  const slot=catalogSlot(vehicle.id);
  if(slot.id!==vehicle.id)throw new Error('Unregistered garage slot '+vehicle.id);
  const spec=catalog.find(v=>v.id===slot.model);
  Object.assign(vehicle,{model:slot.model,name:slot.name,placeholder:slot.placeholder,
    color:spec.paint,modelName:spec.name,skin:''});
  fitPowertrain(vehicle);
  if(vehicle.id==='coda')vehicle.description='Pick-up de rally raid. Dirección progresiva y derrape fácil de recoger.';
  if(vehicle.id==='apex')vehicle.description='Berlina de rally de tracción integral. Entra limpio y acelera a la salida.';
  if(vehicle.id==='velo')vehicle.description='Roadster ligero de capó largo y propulsión. Gira con el gas y exige un contravolante fino.';
  if(vehicle.id==='c7-sport')vehicle.description='Coupé deportivo de capó bajo, aletas anchas y habitáculo retrasado.';
  if(vehicle.prototype||spec.description){
    vehicle.category=spec.type.toUpperCase();
    vehicle.inspiration=spec.name;
    vehicle.era='';
    vehicle.description=spec.description??spec.type+' · '+spec.name;
    delete vehicle.modelUrl;
  }
}

const starters=new Set(['coda','apex','velo','stratos']);
export const ORIGINAL_VEHICLES = VEHICLES.filter(v=>starters.has(v.id));
export const NEW_VEHICLES = VEHICLES.filter(v=>!starters.has(v.id));
