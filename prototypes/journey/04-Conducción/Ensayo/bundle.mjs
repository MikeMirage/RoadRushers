import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const dir=fileURLToPath(new URL('.',import.meta.url)),base=pathToFileURL(process.cwd()+'/').href;
const get=n=>import(base+'src/'+n+'.js');
const {VEHICLES}=await get('game-catalog'),{playerCourses}=await get('course-roster'),{Circuit}=await get('circuit'),{EVENTS}=await get('league'),{stageType}=await get('rally-stage'),{carLevel}=await get('car-progression'),{rangeLabel}=await get('vehicle-regulations');
const cars=Object.fromEntries(VEHICLES.map(c=>[c.id,c])),full=process.argv.includes('all'),complete=process.argv.includes('complete');
function read(prefix){
 const lines=fs.readdirSync(dir).filter(n=>new RegExp('^'+prefix+'[0-9]+\\.ndjson$').test(n)).flatMap(n=>fs.readFileSync(dir+n,'utf8').split('\n').slice(0,-1).map(r=>JSON.parse(r)));
 if(full)assert.equal(lines.length,{limits:300,sprint:300,full:2300,kits:1932,modes:861,split:600,tune:300,launch:2300,starts:3393,push:300}[prefix],prefix);
 return lines;
}
const label={cap2:'Tope N2',cap3:'Tope N3',cap4:'Tope N4',stock:'Serie',natural:'Clima de la pista',sport:'Motor Sport',pro:'Motor Pro + caja corta',elite:'Mecánica élite',offroad:'Offroad',rain:'Neumáticos de lluvia',slick:'Slick',turbo:'Turbo de pista',wet:'Lluvia forzada',topOnly:'Solo punta de asfalto',gripOnly:'Solo agarre de asfalto',tune:'Tracción propuesta'};
const region=t=>t.id.includes('sahara')?'Sáhara':t.id.includes('norway')?'Noruega':t.name.split(' · ')[0];
const weather={clear:'Despejado',rain:'Lluvia',snow:'Nieve',fog:'Niebla'};
const floors={dirt:'Tierra',asphalt:'Asfalto',gravel:'Grava',mud:'Barro',ice:'Hielo'};
const routes=playerCourses().map((t,i)=>{
 const c=new Circuit(t),s={};
 for(let j=0;j<10000;j++){const k=c.surfaceAt((j+.5)/10000);s[k]=(s[k]||0)+1}
 return {tid:t.id,orden:i,lugar:region(t),tramo:t.name.split(' · ').at(-1),metros:Math.round(c.length),clima:weather[t.weather],base:floors[c.surfaceAt(0)],entorno:({sand:'Arena',snow:'Nieve',forest:'Bosque'})[stageType(t)],...Object.fromEntries(Object.entries(floors).map(([k,f])=>[f,(s[k]||0)/100]))};
});
const rules=EVENTS.flatMap(e=>e.tracks.map(tid=>({tid,prueba:e.name,tipo:({duel:'Duelo',cup:'Copa',tournament:'Torneo',challenge:'Desafío'})[e.kind],tope:e.cap,clase:rangeLabel(e.category),prestamo:cars[e.loaner]?.name||'—'})));
const id=r=>[r.id,r.tid,r.variant].join('|');
const starts=new Map(['launch','starts','push','sprint'].flatMap(read).map(r=>[id(r),r]));
const tests=['full','kits','modes','split','tune','limits'].flatMap(read),ids=new Set();
const rows=[];
for(const r of tests){
 const l=starts.get(id(r));
 if(!l&&!full)continue;
 assert(l);assert(!ids.has(id(r)));ids.add(id(r));
 const car=cars[r.id],tr=routes.find(t=>t.tid===r.tid);
 const d={id:r.id,coche:car.name,traccion:car.handling.drive,puntosSerie:carLevel({},car),ficha:car.powertrain.top,tid:r.tid,lugar:tr.lugar,tramo:tr.tramo,prueba:label[r.variant],variant:r.variant,clima:r.variant==='natural'?tr.clima:r.variant==='wet'?'Lluvia':'Despejado',tipo:['topOnly','gripOnly','tune'].includes(r.variant)?'Hipótesis':'Simulación',kmh3:l.speed3,acel3:l.speed3==null?null:+(l.speed3/10.8).toFixed(2),a50:l.t50,seg80m:l.done?l.seconds:null,meta:r.done,punta:r.done?r.peak:null,media:r.done?r.mean:null,segundos:r.done?r.seconds:null,agarreSalida:l.grip,objetivo:l.limit,primer100:r.t100,freno:r.brake,fuera:r.off,penalizacion:r.penalty,salida:l.trace.join(','),perfil:r.profile.join(',')};
 rows.push(d);
}
if(full)assert.equal(rows.length,6293);
const counts=Object.fromEntries(Object.keys(label).map(k=>[k,rows.filter(r=>r.variant===k).length]));
console.log(rows.length,counts,'incompletas',rows.filter(r=>!r.meta).length,'sin3',rows.filter(r=>r.kmh3===null).length,'sin50',rows.filter(r=>r.a50===null).length,'80m',rows.filter(r=>r.seg80m!=null).length);
const metricDefinitions=[
 ['Salida','Gas a fondo, sin girar, desde reposo. Se corta al alcanzar 80 m, a los 12 s o si se sale de pista. Un hueco indica que la prueba terminó antes de la medida.'],
 ['km/h a 3 s','Velocidad física a los tres segundos. Aceleración media en m/s² igual a esta velocidad dividida entre 10,8. El 0–50 se interpola entre dos pasos.'],
 ['Punta','Máxima velocidad física de una pasada completa con piloto Club, incluida la salida. La ficha es la velocidad de referencia del modelo en asfalto.'],
 ['Media y tiempo','Velocidad media temporal y segundos del recorrido con el piloto de prueba, sin sumar penalizaciones. Los tiempos solo son comparables en un mismo recorrido.'],
 ['Perfil','Velocidad en cada 1 % de avance. En la salida se muestrea cada 0,1 s. El trazado y la longitud pueden variar entre pistas.'],
 ['Equipo','Una pieza o preparación cada vez, con límite 5 en banco libre. Sport es motor 1. Pro es motor 2 y caja 1. Élite son las cuatro familias al grado 3, sin piezas de taller. Turbo es grado 3, solo cuando es compatible. Tope N2, N3 y N4 aplican el reglamento de cada nivel sobre la mecánica élite. Sin rivales, tasas, verificaciones de acceso ni clasificaciones.'],
 ['Hipótesis','Solo para Brasil. Se cambia en memoria la velocidad base a 21 m/s o el agarre de contacto a 9,5. La propuesta cambia solo la tracción longitudinal en tierra, grava y barro, usando la raíz del factor de agarre hasta 30 km/h y volviendo gradualmente al original a 75 km/h.']
].map(([label,definition])=>({label,definition}));
const evidenceFlow=[{title:'Motor de Pocket Racing League',detail:'MikeMirage/RoadRushers · c21ea04b1e36065cc13092c4e0dd5527513b0918. Ejecución local sobre un árbol con el mismo contenido. Simulación determinista sin telemetría de jugadores.'},{title:'Procedimiento',detail:'Node, desde la raíz del juego. motor.mjs full 6, launch 2, kits 3, split 4. more.mjs modes 3 y starts 2. candidate.mjs tune 2 y push 1. reglas.mjs limits 6 y sprint 1. bundle.mjs all. Los números finales indican procesos paralelos.'}];
const query=(label,rows,tables,steps,caveats,defs=[])=>({rows,source:{label,tables,evidenceFlow,caveats,metricDefinitions:defs},methods:[{language:'text',code:steps}]});
const footprint=JSON.parse(fs.readFileSync(dir+'contacto.json','utf8')).map(m=>({...m,coche:cars[m.id].name,tramo:routes.find(t=>t.tid===m.tid).tramo}));
assert.equal(footprint.length,276);
const snapshot={title:'Rendimiento en rally',surface:'dashboard',generatedAt:new Date().toISOString(),status:'snapshot',buildStatus:complete?'complete':'creating',filters:[],queries:{
 contact:query('Contacto por compuesto',footprint,['src/car-progression.js','src/rally-drive.js','02-Garaje/garaje.mjs'],'Ejecutar huella.mjs ground 6 y después contacto.mjs pasando la carpeta de ejecuciones. Registrar la distancia en cada condición que reciben los neumáticos con un compuesto neutro. Verificar el tiempo original y resolver el montaje con prepararPrueba. Comparar cada opción con la pasada más rápida de las cuatro.',['Previsión con la huella simulada de serie. Se asume que el piloto tiene los tres juegos alternativos. No hay telemetría de usuarios ni compras.'],[{label:'Condición',definition:'Porcentaje de la distancia de contacto que el neumático clasifica como seco, mojado o suelto. La API del circuito da el firme base antes de esta clasificación.'},{label:'Automático',definition:'Mayor bonificación de agarre ponderada por distancia. No equivale necesariamente al mejor tiempo de referencia.'}]),
 bank:{...query('Banco de conducción · c21ea04',rows,['src/physics.js','src/rally-drive.js','src/economy-config.js','src/test-pilot.js','src/car-progression.js','src/main.js'],'Cruzar coches y recorridos. Ejecutar por separado salida y pasada a 120 Hz con createDrive, sin tráfico y ritmo normal. Guardar el máximo, el promedio temporal, tiempos y velocidades. Unir por modelo, recorrido y variante. Comparar cada ajuste con el mismo coche de serie y ruta.',['Simulación local. Una pasada por caso. Las cifras describen ensayos del motor, sin tiempos de usuarios ni resultados oficiales. El clima despejado conserva charcos, nieve y agua regionales.','Los montajes especiales se miden en una selección de 12 coches. Los resultados de la campaña usan el clima común y coche de serie. Se indican aparte los topes reglamentarios de las pruebas.'],metricDefinitions),payloadColumns:['perfil','salida']},
 tracks:query('Trazados de rally',routes,['src/course-roster.js','src/circuit.js','src/rally-stage.js'],'Muestrear Circuit.surfaceAt en el punto medio de 10.000 segmentos iguales del recorrido. Porcentaje sobre longitud.',['El firme base precede a los efectos de nieve, lluvia, agua regional, partes del escenario y neumáticos.'],[{label:'Base',definition:'Superficie asignada al centro de la vía en la salida.'}]),
 events:query('Reglamentos vigentes',rules,['src/league.js','src/vehicle-regulations.js'],'Desglosar EVENTS por pista. Conservar tipo, tope, intervalo y préstamo.',['El encaje de un coche depende también de la partida y las reglas. El catálogo no indica inscripción ni garantiza acceso.'],[{label:'Tope',definition:'Nivel máximo de preparación efectiva según las reglas actuales.'}])
}};
const f=dir+'app/src/data.json';if(fs.existsSync(f))snapshot.id=JSON.parse(fs.readFileSync(f)).id;
fs.writeFileSync(fs.existsSync(f)?f:dir+'data.json',JSON.stringify(snapshot));
function csv(title,a,except=[]){
 const keys=Object.keys(a[0]).filter(k=>!except.includes(k));
 const format=x=>x==null?'':typeof x==='number'?String(x).replace('.',','):'"'+String(x).replaceAll('"','""')+'"';
 fs.writeFileSync(dir+title+'.csv','\ufeff'+[keys.join(';'),...a.map(r=>keys.map(k=>format(r[k])).join(';'))].join('\r\n')+'\r\n');
}
csv('Mediciones',rows,['salida','perfil']);csv('Superficies',routes);csv('Eventos',rules);
