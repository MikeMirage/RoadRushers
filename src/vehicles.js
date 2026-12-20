import { setStopPower } from '../studio/p2/cars.js';
import { catalogSlot } from './catalog-slot.js';
import { workshopThumb } from './workshop-thumbs.js';
import { buildWorkshopVehicle } from './workshop-vehicle.js';

export const vehicleAvailable=vehicle=>!!vehicle?.id&&catalogSlot(vehicle.id).id===vehicle.id;

// All four chassis and their liveries are local procedural assets. Keep
// the async contract used by the race, portrait renderer and garage.
export async function preloadVehicles(){}

export function setBrakeLights(materials,amount){
  const intensity=Math.max(0,Math.min(1,amount))*2.6;
  for(const lens of materials||[])setStopPower(lens,intensity);
}

export function buildVehicle(vehicle,options){
  return buildWorkshopVehicle(vehicle,options);
}

export function carIllustration(vehicle){
  return '<img class="car-illustration" src="'+workshopThumb(vehicle.id)+'" alt="" aria-hidden="true">';
}
