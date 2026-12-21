// Ejecutar desde la raíz de la revisión del juego que se quiere medir.
// No modifica los coches, los perfiles del jugador ni los resultados de referencia.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const load = name => import(pathToFileURL(resolve(name+'.js')));
const {VEHICLES}=await load('src/game-catalog');
const {playerVehicle}=await load('src/economy-config');
const {allowsPart}=await load('studio/p2/power');
const {impairedVehicle}=await load('src/race-damage');
const {createDrive}=await load('src/rally-drive');
const {FIXED_STEP:dt}=await load('src/timing');
const {Circuit}=await load('src/circuit');
const {playerCourses}=await load('src/course-roster');
const {developerPractice}=await load('src/developer');
const sources = new URL('./',import.meta.url);
const fmt=(x,n=4)=>x==null?null:+x.toFixed(n);
const testData=[];
const cases=[];
function add(code,group,title,detail,settings={}){
  cases.push({code,group,title,detail,...settings});
}
add('base','Serie','Serie','Calzada del Sáhara en seco. Recta sin tráfico.');
add('turbo','Piezas','Turbo de pista','+4 % de fuerza de motor.',{kit:{turbo:3}});
add('motor','Piezas','Motor Élite','+2,5 % de fuerza de motor.',{part:0});
add('hood','Piezas','Capó · V8 expuesto','+1,5 % de fuerza de motor.',{kit:{engine:3}});
add('box','Piezas','Caja secuencial','+1 % de fuerza en todo el rango.',{part:1});
add('pipe','Piezas','Escape cuádruple','+1,5 % de velocidad objetivo.',{kit:{exhaust:3}});
add('stop','Piezas','Carbonocerámicos','+7 % de fuerza de frenado.',{kit:{brakes:3}});
add('wing','Piezas','Alerón doble','+6 % de agarre del coche y −1,5 % de punta.',{kit:{wing:3}});
add('diff','Piezas','Diferencial','+2,5 % de agarre del coche.',{part:2});
add('springs','Piezas','Suspensión','+2,5 % de respuesta al giro.',{part:3});
add('body','Piezas','Kit de carrocería','+3 % de respuesta al giro.',{kit:{bodykit:3}});
add('rim','Piezas','Llantas Turbina','+1,5 % de respuesta al giro.',{kit:{rims:3}});
add('club','Conjuntos','Preparación · Club','Todo lo admitido con tope 2. Gomas de serie.',{all:true,cap:2});
add('full','Conjuntos','Preparación · Tope 5','Todas las piezas compatibles al máximo. Gomas de serie.',{all:true});
add('fullAT','Conjuntos','Máximo + Offroad','La misma preparación con ruedas Offroad.',{all:true,kit:{tires:3}});
add('only','Conjuntos','Mecánica completa','Motor, transmisión, diferencial y suspensión en grado 3.',{mechanical:true});
add('rain','Entorno','Lluvia global','Agarre ×0,64. Es el clima de Velo de agua en práctica.',{weather:'rain'});
add('fog','Entorno','Niebla','Agarre ×0,88 en la misma recta.',{weather:'fog'});
add('snowfall','Entorno','Nevada','Agarre ×0,72 en la misma recta del Sáhara.',{weather:'snow'});
add('snow','Entorno','Nieve compacta','Suelo a 7,45 de agarre con cielo despejado y sin placas.',{type:'snow'});
add('up','Entorno','Subida del 10 %','Pendiente uniforme. La gravedad resta avance.',{grade:.1});
add('down','Entorno','Bajada del 10 %','Pendiente uniforme. La gravedad añade avance.',{grade:-.1});
add('damage','Entorno','Daño máximo','Solo pérdida mecánica. −12 % de fuerza y −6 % de punta. Sin vibración.',{damage:true});
add('impact','Entorno','Tras un contacto','Pérdida máxima inicial de agarre del 74 %, con recuperación del juego. Sin impacto de velocidad.',{slip:1});
add('pace','Entorno','Ritmo A fondo','Velocidad objetivo ×1,20. Misma fuerza.',{pace:'fast'});
for(const [id,title,settings] of [['sand','Sáhara / Brasil',{}],['wet','Asfalto con lluvia',{type:'paved',weather:'rain'}],['dry','Asfalto seco',{type:'paved'}],['storm','Brasil con lluvia',{weather:'rain'}],['winter','Nieve compacta',{type:'snow'}]]){
  for(const [tires,name] of ['Serie','Lluvia','Slick','Offroad'].entries())add(id+tires,'Neumáticos',name,title,{...settings,kit:{tires},ground:id});
}
add('less','Banco','Masa −10 %','Fuerzas constantes. En el catálogo la masa también escala ambas fuerzas.',{modify:{mass:.9}});
add('force','Banco','Empuje +10 %','Masa y punta constantes.',{modify:{engineForce:1.10}});
add('brake','Banco','Freno +10 %','Fuerza de frenado con idéntico agarre.',{modify:{brakeForce:1.1}});
add('grip','Banco','Agarre del coche +10 %','Mejora el freno hasta el límite de agarre. No entra en la tracción recta.',{vfield:'grip'});
add('top','Banco','Punta +10 %','Misma fuerza de motor, cambiando solo el objetivo.',{vfield:'speed'});
add('rear','Banco','Peso atrás +5 puntos','Reparto estático, sin cambio de masa.',{points:{frontWeight:-.05}});
add('bias','Banco','Freno delante +5 puntos','Desplaza el reparto de la fuerza al eje delantero.',{points:{brakeBias:.05}});
add('cg','Banco','Centro de gravedad +10 %','Más transferencia de carga entre ejes.',{modify:{cgHeight:1.1}});
add('wb','Banco','Batalla +10 %','Menos transferencia de carga entre ejes.',{modify:{wheelbase:1.1}});
for(const d of ['AWD','FWD','RWD'])add('drive'+d,'Banco',d+' · Lluvia','Cambia solo el tipo de tracción en suelo suelto con lluvia. Comparación con el mismo coche bajo lluvia.',{drive:d,weather:'rain'});
add('instant','Pedal','Presión inicial al 100 %','Hipótesis de banco. El freno empieza cargado desde el primer paso.',{prime:true});
add('half','Pedal','Medio freno','Gatillo al 50 % durante toda la maniobra.',{pedal:.5});
add('delay','Pedal','Reacción de 0,2 s','Se mantiene la velocidad de entrada durante 0,2 s antes de pulsar el freno.',{reaction:.2});
function fit(car,p){
 const cap=p.cap??5;
 const grades=[0,1,2,3].map(i=>p.all||p.mechanical||p.part===i?3:0);
 const kit={...p.kit};
 if(p.all)for(const k of ['engine','turbo','wing','brakes','bodykit','exhaust','rims'])kit[k]=3;
 for(const k of Object.keys(kit))if(!allowsPart(car.model,k,car.id)){
  if(p.all)delete kit[k];else return null;
 }
 const v=playerVehicle(car,{vehicleId:car.id,eventId:'quick',mode:'race',level:5,cap,components:grades},()=>kit);
 for(const [k,m] of Object.entries(p.modify??{}))v.handling[k]*=m;
 for(const [k,m] of Object.entries(p.points??{}))v.handling[k]+=m;
 if(p.drive)v.handling.drive=p.drive;
 if(p.vfield)v[p.vfield]*=1.1;
 return p.damage?impairedVehicle(v,1):v;
}
// El banco sustituye solo la geometría y los elementos de la escena. El contacto,
// la presión, la transferencia y la velocidad se calculan con el motor importado.
function straight(grade){
 return {config:{id:'banco'},length:20000,widthAt:()=>60,
  at:()=>({x:0,y:0,z:0,heading:0}),surfaceAt:()=>'asphalt',
  nearest:(x,z)=>({x:0,y:z*grade,z,grade,progress:z/20000,offset:x,edgeDistance:-30,tx:0,tz:1,nx:1,nz:0,supported:true,packed:1})};
}
const grips=new Float32Array([1e5,0,1,0,1e5,0,1,0,1e5,0,1,0,1e5,0,1,0]);
function rig(v,p,speed=0){
 const d=createDrive(straight(p.grade??0),v);
 if(p.type!=='paved')d.rally=p.type==='snow'?{type:'snow',snow:{field:grips}}:{type:'sand'};
 d.speed=d.vz=speed/3.6;
 d.vy=d.vz*(p.grade??0);
 d.contactSlip=p.slip??0;
 if(p.prime&&speed)d.brake=1;
 return d;
}
function step(d,p,brake=0){
 d.step(dt,0,'track',p.weather??'clear',p.pace??'normal',brake,1);
 return d.speed*3.6;
}
function launch(d,p,goal=100){
 let a50=null,a80=null,a100=null,v3=null,prev=d.speed*3.6;
 for(let i=0;i<30/dt;i++){
  const v=step(d,p);
  const mark=x=>dt*(i+(x-prev)/(v-prev));
  if(a50===null&&v>=50)a50=mark(50);
  if(a80===null&&v>=80)a80=mark(80);
  if(a100===null&&v>=100)a100=mark(100);
  if(i===3/dt-1)v3=v;
  if((goal===50?a50:a100)&&v3!=null)break;
  prev=v;
 }
 assert.ok(v3!=null&&a50>0);
 return {a50:fmt(a50),a80:fmt(a80),a100:fmt(a100),v3:fmt(v3,3)};
}
function stop(d,p,start,repick=false){
 let edge=0,dist=0,t=0;
 const pressure=p.pedal??1,delay=p.reaction??0;
 const x=d.x,z=d.z;
 for(let i=1;i<20/dt;i++){
  const v=step(d,p,pressure);
  if(v<=35&&!edge)edge=i*dt;
  if(v===0||repick&&v<=35){dist=Math.hypot(d.x-x,d.z-z)+start/3.6*delay;t=i*dt+delay;break;}
 }
 assert.ok(t>0&&dist>0&&!d.reversing&&d.grounded,'freno '+p.code);
 if(!repick)return {distance:fmt(dist,3),seconds:fmt(t),edge:fmt(edge+delay)};
 // Desde el primer paso a 35 km/h o menos al soltar el freno hasta recuperar 80.
 const initial=d.speed*3.6;
 let v=initial;
 for(let i=0;i<25/dt;i++){
  const before=v;
  v=step(d,p);
  if(v>=80)return {entry:fmt(initial,3),back:fmt(dt*(i+(80-before)/(v-before)))};
 }
 return {entry:fmt(initial,3),back:null};
}
function run(v,p){
 const a=launch(rig(v,p),p);
 assert.ok(a.a80>0);
 const b=stop(rig(v,p,80),p,80);
 const c=stop(rig(v,p,100),p,100);
 const d=stop(rig(v,p,50),p,50);
 const e=stop(rig(v,p,80),p,80,true);
 return {...a,b80:b.distance,s80:b.seconds,b100:c.distance,b50:d.distance,s100:c.seconds,edge:b.edge,...e};
}
const cars=VEHICLES.filter(c=>!process.env.SOLO||process.env.SOLO.split(',').includes(c.id));
const tracks=playerCourses();
const routes=['world-sahara','brasil-lama','brasil-costa','brasil-quedas'].map(id=>{
 const c=new Circuit(tracks.find(t=>t.id===id));
 return {id,c};
});
const field=[];
for(const car of cars){
 const rows={};
 for(const p of cases){
  const v=fit(car,p);
  if(!v)continue;
  const r=run(v,p);
  assert.ok(Object.values(r).every(x=>x===null||Number.isFinite(x)));
  rows[p.code]=r;
 }
 for(const {id,c} of routes){
  const climate=developerPractice(id,null,car.id).settings.weather;
  for(const weather of new Set(['clear',climate])){
   const a=launch(createDrive(c,car),{weather},50),d=createDrive(c,car);
   d.vx=80/3.6*Math.sin(d.heading);d.vz=80/3.6*Math.cos(d.heading);d.speed=80/3.6;
   const brake=stop(d,{weather},80);
   field.push({id:car.id,track:id,weather,practice:weather===climate,a50:a.a50,v3:a.v3,b80:brake.distance,s80:brake.seconds});
  }
 }
 const h=car.handling;
 testData.push({id:car.id,name:car.name,model:car.model,mass:h.mass,drive:h.drive,top:car.powertrain.top,zero:car.powertrain.zeroTo100,force:fmt(h.engineForce,2),brake:fmt(h.brakeForce,2),bias:h.brakeBias,front:h.frontWeight,cg:h.cgHeight,wb:fmt(h.wheelbase),grip:car.grip,rows});
}
const doc={dt,cases:cases.map(({code,group,title,detail,ground})=>({code,group,title,detail,ground})),cars:testData,field};
if(process.argv[2]==='--guardar'){
 const target=process.argv[3];
 if(!target)throw Error('Indica la ruta de un archivo nuevo.');
 writeFileSync(target,JSON.stringify(doc)+'\n',{flag:'wx'});
 console.log('Coches',testData.length,'recta',testData.reduce((n,c)=>n+Object.keys(c.rows).length,0),'pista',field.length);
}else{
 const golden=JSON.parse(readFileSync(new URL('referencia.json',sources)));
 const diffs=[];
 function compare(was,now,path){
  if(was===now)return;
  if(was==null||now==null||typeof was!=='object'||typeof now!=='object'){diffs.push([path,was,now]);return}
  for(const k of new Set([...Object.keys(was),...Object.keys(now)]))compare(was[k],now[k],path+'/'+k);
 }
 const byId=a=>Object.fromEntries(a.map(c=>[c.id,c]));
 const byTrack=a=>Object.fromEntries(a.map(c=>[[c.id,c.track,c.weather].join(' '),c]));
 compare(golden.dt,doc.dt,'paso');
 compare(byId(golden.cars),byId(testData),'coches');
 compare(byTrack(golden.field),byTrack(doc.field),'circuitos');
 console.log('physics v0.1 alpha ·',testData.length,'modelos ·',field.length,'controles de circuito ·',diffs.length,'diferencias');
 if(diffs.length){
  for(const [k,a,b] of diffs.slice(0,20))console.log(k,typeof a==='object'?'<registro>':a,'→',typeof b==='object'?'<registro>':b);
  if(process.argv[2]==='--diferencias'&&process.argv[3])writeFileSync(process.argv[3],JSON.stringify(diffs)+'\n',{flag:'wx'});
  process.exitCode=1;
 }
}
