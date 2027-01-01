import {countryAt} from './countries.js';
import {spainAt} from './spain.js';
import {locate as readLocation} from './geo.js';

// All maps arrive together before the permission prompt. Network logs cannot
// distinguish which coverage tier matched the device.
export function resolveZones(position,local){
  const islands=spainAt(position);
  if(!islands.zones.region&&!local.zones.region)return countryAt(position);
  return {zones:{...islands.zones,...local.zones},labels:{...islands.labels,...local.labels}};
}
export const locate=()=>readLocation(resolveZones);
