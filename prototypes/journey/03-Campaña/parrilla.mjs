// Mismo orden que RaceSession.racers. El nombre identifica el coche, no el piloto.
// Antes de salir, pasar el ID de guardado elegido. Tras begin, usar solo el intento.
import datos from './catalogo.json' with {type:'json'};

const plazas={clock:1,duel:2,race:4};

export function parrillaDiaria(prueba,vehicleId=prueba?.vehicleId){
  const kind=prueba?.kind;
  if(typeof kind!=='string'||!Object.hasOwn(plazas,kind))
    throw Error('Se requiere un crono, duelo o carrera diaria.');
  const count=plazas[kind],mode=count===1?'practice':'race';
  if((prueba.count!==undefined&&prueba.count!==count)||
     (prueba.mode!==undefined&&prueba.mode!==mode)||
     (prueba.carCategory!==undefined&&prueba.carCategory!=='same-model'))
    throw Error('La prueba no corresponde a una diaria monomarca.');
  if(prueba.vehicleId!==undefined&&prueba.vehicleId!==vehicleId)
    throw Error('El intento ya tiene un vehículo asignado.');
  if(typeof vehicleId!=='string'||!Object.hasOwn(datos.modelos,vehicleId))
    throw Error('Se requiere el identificador de guardado de un coche del catálogo.');
  const {model,name}=datos.modelos[vehicleId];
  return Array.from({length:count},(_,slot)=>{
    const isPlayer=slot===count-1;
    return {id:isPlayer?'player':'rival-'+slot,slot,isPlayer,vehicleId,model,name};
  });
}
