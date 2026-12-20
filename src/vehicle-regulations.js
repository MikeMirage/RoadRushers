import {carLevel} from './car-progression.js';
import {resolveWorkshopKit} from './workshop-vehicle.js';
import { vehicleAvailable } from './vehicles.js';
import { expansionById } from './collection-expansion.js';
const origins={
  JP:['apex','hakone','aichi','rotor','midori','hachiro','fairwind','boxer','trailmaster'],
  US:['coda','velo','c7-sport','deuce','belvedere','stingray','mustang','camaro','charger','challenger','firebird','gto','viper','enduro','willy','bronco','raptor','superbird'],
  GB:['borough','sovereign','woking','moorland','seven'],
  DE:['kafer','bubble','gullwing','speedwell','neun','gelande','kombu','dune'],
  FR:['parisienne','montane','deesse','turbine','molsheim'],
  IT:['stelvio-suv','bambino','delta','stratos','rosso','cuneo','miura','testa','modena'],
  HR:['volt'],
};
const light=new Set(['coda','bambino','borough','kafer','parisienne','bubble','speedwell','deesse','deuce','hachiro','fairwind','willy','moorland','trailmaster','bronco','kombu','seven']);
const high=new Set(['c7-sport','viper','rosso','cuneo','testa','woking','molsheim','modena','enduro','volt']);
export const ORIGINS={JP:'Japón',US:'Estados Unidos',GB:'Reino Unido',DE:'Alemania',FR:'Francia',IT:'Italia',HR:'Croacia',SE:'Suecia',CN:'China',KR:'Corea del Sur',TH:'Tailandia'};
// Existing keys remain stable for saved events. These overlapping entry
// windows are independent of the car's letter and the legacy price table.
export const scoreRanges={p1:[200,330],p2:[275,440],p3:[350,Infinity],sprint:[300,350]};
export function rangeLabel(key){
 const range=scoreRanges[key];
 if(!range)return key==='same-model'?'Monomarca':'Libre';
 const [lo,hi]=range;
 return (Number.isFinite(hi)?lo+'–'+hi:lo+'+')+' pts';
}
export function garageScore(state,v){
 if(!state||state.owned&&!state.owned.includes(v.id))return carLevel({},v);
 return carLevel(state,v,resolveWorkshopKit(v.id));
}
export function fitsRange(category,score){
 const bounds=scoreRanges[category];
 return !bounds||score>=bounds[0]&&score<=bounds[1];
}
export function eligibleScore(state,v,category){
 if(!v)return false;
 if(!scoreRanges[category]||state?.enteredVehicle===v.id)return true;
 return fitsRange(category,garageScore(state,v));
}
export const CAR_CATEGORIES=[
  {id:'any',name:'Sin restricción',description:'Toda la colección'},
  {id:'japanese',name:'Japoneses',description:'Coches de origen japonés'},
  {id:'european',name:'Europeos',description:'Coches de origen europeo'},
  {id:'american',name:'Americanos',description:'Coches de Estados Unidos'},
  {id:'same-model',name:'Mismo modelo',description:'Todos corren con el coche que elijas'},
  ...Object.keys(scoreRanges).map(id=>({id,name:rangeLabel(id),description:'Puntuación del coche con sus mejoras'}))
];
export const vehicleOrigin=vehicle=>expansionById[vehicle.id]?.origin??Object.entries(origins).find(([,ids])=>ids.includes(vehicle.id))?.[0]??null;
// Pricing and acquisition only. Never use this tier for race eligibility.
export const vehiclePowerClass=vehicle=>expansionById[vehicle.id]?.category??(light.has(vehicle.id)?'p1':high.has(vehicle.id)?'p3':'p2');
export const carCategory=id=>CAR_CATEGORIES.find(c=>c.id===id)??CAR_CATEGORIES[0];
export function eligibleVehicles(vehicles,category='any',state){
  return vehicles.filter(v=>category==='japanese'?vehicleOrigin(v)==='JP':category==='american'?vehicleOrigin(v)==='US':category==='european'?['GB','DE','FR','IT','HR','SE'].includes(vehicleOrigin(v)):eligibleScore(state,v,category));
}
export function opponentVehicles(vehicles,category,selected){
  return category==='same-model'?[selected]:eligibleVehicles(vehicles,category).filter(vehicleAvailable);
}
export const availableEligibleVehicles=(vehicles,category='any',state)=>eligibleVehicles(vehicles,category,state).filter(vehicleAvailable);
