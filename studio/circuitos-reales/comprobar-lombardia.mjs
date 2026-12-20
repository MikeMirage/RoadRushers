// Compara los controles del juego con la fuente abierta, sin descargar ni escribir archivos.
// Admite una Feature de Monza o el FeatureCollection completo de bacinger/f1-circuits.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {lombardiaCourse} from '../../src/lombardia.js';
import {raceCircuit} from '../../src/pro-circuit.js';

const course=lombardiaCourse();
const track=raceCircuit(course);
const reference=5793;
const radians=deg=>deg*Math.PI/180;
function ecef([lon,lat]){
  const l=radians(lon),b=radians(lat),e2=.00669437999014;
  const n=6378137/Math.sqrt(1-e2*Math.sin(b)**2);
  return [n*Math.cos(b)*Math.cos(l),n*Math.cos(b)*Math.sin(l),n*(1-e2)*Math.sin(b)];
}
if(process.argv[2]){
  const source=JSON.parse(await readFile(process.argv[2],'utf8'));
  const feature=(source.features||[source]).find(f=>f.properties.id==='it-1922');
  assert.equal(feature.geometry.type,'LineString');
  const coords=feature.geometry.coordinates;
  assert.deepEqual(coords[0],coords.at(-1));
  const origin=ecef(coords[0]),[l,b]=coords[0].map(radians);
  const line=coords.map(pair=>{
    const [x,y,z]=ecef(pair).map((v,i)=>v-origin[i]);
    return [-Math.sin(l)*x+Math.cos(l)*y,Math.sin(b)*(Math.cos(l)*x+Math.sin(l)*y)-Math.cos(b)*z];
  });
  const points=[];
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],dx=line[i][0]-x,dz=line[i][1]-z;
    const n=Math.ceil(Math.hypot(dx,dz)/25);
    for(let j=0;j<n;j++)points.push([x+dx*j/n,z+dz*j/n]);
  }
  assert.equal(points.length,course.points.length);
  const error=Math.max(...points.map(([x,z],i)=>Math.hypot(x-course.points[i][0],z-course.points[i][1])));
  assert.ok(error<.00008,'El eje se ha separado de su fuente');
  console.log('Desviación máxima del redondeo en metros',error);
}
const heights=track.samples.map(p=>p.y);
console.table({
  controles:course.points.length, muestras:track.count,
  longitudPublicadaM:reference,longitudMotorM:track.length,errorM:track.length-reference,
  relieveEstimadoM:Math.max(...heights)-Math.min(...heights),
  curvasDerecha:course.pro.curves.filter(([, ,s])=>s===-1).length,
  curvasIzquierda:course.pro.curves.filter(([, ,s])=>s===1).length
});
assert.ok(Math.abs(track.length-reference)<1);
