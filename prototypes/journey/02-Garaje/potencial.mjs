// Ensayo aislado de sensibilidad de la salida. No escribe en el juego ni toca una partida.
import { writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
if (!process.argv[2]) throw Error('Uso: node potencial.mjs /ruta/al/checkout');
const base=resolve(process.argv[2]),desde=archivo=>import(pathToFileURL(join(base,archivo)).href);
const revision='c21ea04b1e36065cc13092c4e0dd5527513b0918';
const git=(...a)=>execFileSync('git',a,{cwd:base,encoding:'utf8'}).trim();
assert.equal(git('rev-parse',revision+'^{tree}'),git('rev-parse','HEAD^{tree}'));
assert.equal(git('diff','--name-only','HEAD','--','src','studio/p2'),'');
const { VEHICLES }=await desde('src/game-catalog.js');
const { allowsPart }=await desde('studio/p2/power.js');
const { catalogSlot }=await desde('src/catalog-slot.js');
const { upgradedVehicle }=await desde('src/economy-config.js');
const { performanceParts }=await desde('src/car-progression.js');
const { playerCourses }=await desde('src/course-roster.js');
const { Circuit }=await desde('src/circuit.js');
const { resolvePlayground }=await desde('src/playground.js');
const { freeGrid }=await desde('src/driver-journey.js');
const { createDrive }=await desde('src/rally-drive.js');
const { FIXED_STEP:dt }=await desde('src/timing.js');

const pruebas=['world-sahara','brasil-lama'];
function salida(circuito,vehiculo){
  const d=createDrive(circuito,vehiculo);
  for(let i=0;i<12/dt;i++){
    const previo=d.speed*3.6;
    d.step(dt,0,'track','clear','normal',false,1);
    if(d.speed*3.6>=50)return dt*(i+(50-previo)/(d.speed*3.6-previo));
    if(d.distance>=80||d.rally.offTime>.01||d.recoveries||d.edgeTouching)break;
  }
  return null;
}
const datos=[];
const mediana=arr=>{const d=arr.toSorted((a,b)=>a-b);return (d[Math.floor((d.length-1)/2)]+d[Math.floor(d.length/2)])/2;};
const porcentaje=(serie,tiempo)=>serie&&tiempo?100*(1-tiempo/serie):null;
const redondear=n=>n===null?null:+n.toFixed(3);
for(const pista of pruebas){
  const r=resolvePlayground(freeGrid('fairwind',pista),playerCourses());
  assert.ok(!r.error&&r.settings.track.id===pista);
  const c=new Circuit(r.settings.track);
  const filas=[];
  for(const v of VEHICLES){
    const kit=Object.fromEntries(Object.keys(performanceParts).filter(k=>allowsPart(catalogSlot(v.id).model,k,v.id)).map(k=>[k,3]));
    const completo=upgradedVehicle(v,5,5,[3,3,3,3],kit);
    // El mismo kit completo, variando únicamente la fuerza motriz respecto a la serie.
    const conFuerza=valor=>({...completo,handling:{...completo.handling,engineForce:v.handling.engineForce*valor}});
    const serie=salida(c,v),actual=salida(c,completo),x15=salida(c,conFuerza(1.5)),x2=salida(c,conFuerza(2));
    filas.push({pista,id:v.id,nombre:v.name,serie,actual,x15,x2,actualPct:porcentaje(serie,actual),
      x15Pct:porcentaje(serie,x15),x2Pct:porcentaje(serie,x2)});
  }
  const pares=filas.filter(x=>x.serie&&x.actual&&x.x15&&x.x2);
  const campos=['actualPct','x15Pct','x2Pct'];
  console.log(JSON.stringify({pista,medidas:filas.length,pares:pares.length,
    fuera:filas.filter(x=>!pares.includes(x)).map(x=>x.id),
    mediana:Object.fromEntries(campos.map(c=>[c,redondear(mediana(pares.map(x=>x[c])))])),
    dentroObjetivo:Object.fromEntries(campos.map(c=>[c,pares.filter(x=>x[c]>=40&&x[c]<=60).length])),
    silver:filas.find(x=>x.id==='fairwind')}));
  datos.push(...filas);
}
const csv=[Object.keys(datos[0]),...datos.map(Object.values)].map(row=>row.map(x=>x===null?'':typeof x==='number'?String(redondear(x)).replace('.',','):'"'+x.replaceAll('"','""')+'"').join(';')).join('\r\n');
await writeFile(new URL('salidas.csv',import.meta.url),'\ufeff'+csv+'\r\n');
