import {slotKeys} from './catalog-slot.js';

// Body style and performance are independent. Keep ownership groups first.
const models={
  Standard:['borough','kafer','classic','mustang','charger','hachiro','superbird','gulf-gt','b95','speed56','belle-57','paris-2','burbuja','d21'],
  Sports:['julia','apex','velo','c7-sport','vier','hakone','aichi','rotor','midori','s15','delta','stratos','turbine','c992','stern-a','suzuka','ingol','fuji','azur','vantor','munich','crown','boxer-s','fiera','silber-300','sovereign-e','siete','cyber','montane-110','rocoso','fenix77','stinger63','tempesta','boreal22','selene4','ingol-s','lago37','kaze240','sakura-na','hako71','sen-2'],
  Offroad:['raptor','buggy','trailmaster','titan','dune','stelva','ursa-sv','cayen','ranger-sv','ingol-q','sangue','stern-63','levanto','jade-y','zeta-7x','neyo-el','avatar-11'],
  Supersports:['jag','viper','stern','rosso','cuneo','miura','testa','woking','vector','nord','enduro','volt','tridente','p1','spyder','zen','alsace16','zeta-c','iska','serpe','yang','neyo','flecha88','corsa04','kurz17','marano49','prisma74','onix-h']
};
export const garageClasses=Object.keys(models);
const labels={Standard:'Estándar',Sports:'Deportivos',Offroad:'Todoterreno',Supersports:'Superdeportivos'};
export const garageClassLabel=name=>labels[name]||name;
const classes=new Map(Object.entries(models).flatMap(([name,ids])=>ids.map(id=>[id,name])));
export const garageClass=vehicle=>classes.get(vehicle.model)??'Standard';
const key='prl.garage.favorites.v1';

export function garageFavorites(storage){
  const saved=new Set();
  try{
    const data=JSON.parse(storage?.getItem(key)||'[]');
    if(Array.isArray(data))for(const id of data)if(slotKeys.includes(id))saved.add(id);
  }catch{/* Preferences are optional. */}
  return {
    saved,
    toggle(id){
      if(!slotKeys.includes(id))return false;
      if(saved.has(id))saved.delete(id);
      else saved.add(id);
      try{storage?.setItem(key,JSON.stringify([...saved]));return !!storage;}
      catch{return false;}
    }
  };
}

export function garageSections(vehicles,league,favorites=new Set(),{ownedFirst=false,favoriteShortcuts=false,score=()=>0}={}){
  const names=ownedFirst?['Favoritos','Mis coches',...garageClasses]:['Favoritos',...garageClasses];
  const sections=new Map(names.map(name=>[name,[]]));
  const priority=id=>league.owns(id)?0:league.available(id)?1:2;
  for(const v of vehicles){
    if(favorites.has(v.id)){
      sections.get('Favoritos').push(v);
      // Flat workshop and developer pickers still need one entry per vehicle.
      if(!favoriteShortcuts)continue;
    }
    const group=ownedFirst&&league.owns(v.id)?'Mis coches':garageClass(v);
    sections.get(group).push(v);
  }
  return [...sections].filter(([,list])=>list.length).map(([name,list])=>({
    name,cars:list.sort((a,b)=>priority(a.id)-priority(b.id)||score(b)-score(a)||a.name.localeCompare(b.name,'es',{numeric:true}))
  }));
}

// Separate UI state from ownership and points. A blocked storage API still
// allows the garage to fold, expand and star cars for the current visit.
export function garageFolds(storage){
  const key='prl.garage.collapsed.v1',names=['Favoritos','Mis coches','Listos para adquirir','En descubrimiento',...garageClasses];
  const closed=new Set();
  try{
    const value=JSON.parse(storage?.getItem(key)||'[]');
    if(Array.isArray(value))for(const id of value)if(names.includes(id))closed.add(id);
  }catch{}
  return {closed,set(name,folded){
    if(!names.includes(name))return;
    if(folded)closed.add(name);else closed.delete(name);
    try{storage?.setItem(key,JSON.stringify([...closed]));}catch{}
  }};
}
