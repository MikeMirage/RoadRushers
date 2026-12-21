// Solo lectura del checkout. Regenera el catálogo y los cálculos en esta carpeta.
import { writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

if (!process.argv[2]) throw Error('Uso: node extraer.mjs /ruta/al/checkout');
const base=resolve(process.argv[2]);
const desde=archivo=>import(pathToFileURL(join(base,archivo)).href);
const git=(...a)=>execFileSync('git',a,{cwd:base,encoding:'utf8'}).trim();
const revision='c21ea04b1e36065cc13092c4e0dd5527513b0918';
assert.equal(git('rev-parse',revision+'^{tree}'),git('rev-parse','HEAD^{tree}'),'Usa el árbol de '+revision);
assert.equal(git('diff','--name-only','HEAD','--','src','studio/p2'),'','Hay cambios locales en las fuentes');
const { VEHICLES }=await desde('src/game-catalog.js');
const { allowsPart }=await desde('studio/p2/power.js');
const { catalogSlot }=await desde('src/catalog-slot.js');
const { usefulCardsLeft, acquisition, collectionMilestone, UPGRADE_COSTS, upgradedVehicle }=await desde('src/economy-config.js');
const { vehiclePowerClass }=await desde('src/vehicle-regulations.js');
const { performanceParts, carLevel, tyreCompounds, partOffer, equipmentCards }=await desde('src/car-progression.js');
const { prices }=await desde('src/workshop-store.js');
const { cardPacks }=await desde('src/season.js');
const sobres=cardPacks.map(x=>x.id==='tuning'?{...x,theme:'Alerón y cartas para un coche en propiedad',extras:['wing']}:x);
const catalogo={},medidas=[];
const totales={modelos:VEHICLES.length,conTurbo:0,desbloqueo:0,mejorasActual:0,mejorasPropuesta:0};
for (const v of VEHICLES) {
  const id=v.id,modelo=catalogSlot(id).model,turbo=allowsPart(modelo,'turbo',id);
  const {cards:cartas,band:rareza}=acquisition(id);
  const grupo=vehiclePowerClass(v);
  const estado={owned:[id],cards:{},levels:{[id]:1}};
  const kit=Object.fromEntries(Object.keys(performanceParts).filter(k=>allowsPart(modelo,k,id)).map(k=>[k,3]));
  const max=upgradedVehicle(v,5,5,[3,3,3,3],kit);
  const nueva=[0,1].flatMap(i=>[1,2,3].map(grado=>partOffer(
    {...estado,levels:{[id]:i+(grado>1?2:1)}, components:{[id]:{[i?'gears':'engine']:{owned:grado-1,grade:grado-1}}}},
    id,i,grado,UPGRADE_COSTS[grupo]).cards)).reduce((a,b)=>a+b,0)
    +(turbo?[1,2,3].reduce((a,g)=>a+equipmentCards('turbo',g),0):0);
  const actual=usefulCardsLeft(estado,id);
  catalogo[id]={nombre:v.name,modelo,grupo,turbo,cartas,rareza};
  totales.conTurbo+=Number(turbo);totales.desbloqueo+=cartas;
  totales.mejorasActual+=actual;totales.mejorasPropuesta+=nueva;
  const pct=(a,b)=>+(100*(a/b-1)).toFixed(2);
  medidas.push({id,nombre:v.name,cartas,actual,nueva,puntosSerie:carLevel({},v),puntosMecanica:carLevel({},v,null,[3,3,3,3]),
    puntosEquipo:carLevel({},v,kit,[3,3,3,3]),deltaFuerzaPct:pct(max.handling.engineForce,v.handling.engineForce),
    deltaVelocidadPct:pct(max.speed,v.speed),deltaAgarrePct:pct(max.grip,v.grip),
    deltaRespuestaPct:pct(max.response,v.response),deltaFrenoPct:pct(max.handling.brakeForce,v.handling.brakeForce)});
}
const carreras=Object.fromEntries([3,4,5,10,22,38,100].map(n=>[n,collectionMilestone(n)]));
const articulo=Object.fromEntries(Object.entries(prices).filter(([k])=>Object.hasOwn(performanceParts,k)||k==='tires'));
const exportar=(k,v)=>'export const '+k+' = Object.freeze('+JSON.stringify(v)+');\n';
const lineas=['// Fuente PRL '+revision+', regenerar con extraer.mjs\n',
  exportar('TARIFAS',UPGRADE_COSTS),exportar('TALLER',articulo),exportar('GEMAS',{neon:prices.neon,flame:prices.flame}),
  exportar('COMPUESTOS',tyreCompounds),exportar('SOBRES',sobres),
  'export const CATALOGO = Object.freeze({\n',
  ...Object.entries(catalogo).map(([id,x])=>'  '+JSON.stringify(id)+':'+JSON.stringify(x)+',\n'),
  '});\n'];
await writeFile(new URL('catalogo.mjs',import.meta.url),lineas.join(''));
const csv=[Object.keys(medidas[0]),...medidas.map(Object.values)].map(row=>row.map(x=>typeof x==='number'?String(x).replace('.',','):'"'+x.replaceAll('"','""')+'"').join(';')).join('\r\n');
await writeFile(new URL('comparativa.csv',import.meta.url),'\ufeff'+csv+'\r\n');
console.log({revision,totales,carreras,silver:medidas.find(x=>x.id==='fairwind')});
