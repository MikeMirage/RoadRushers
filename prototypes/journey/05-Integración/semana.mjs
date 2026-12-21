// Aplica la sesión de campaña al motor candidato. Los tiempos vienen de la pasada de serie.
// Solo compara carga de las diarias. Ni descansos, ni colas, ni tráfico, ni hipótesis de retención.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Campana,calendario} from '../03-Campaña/campana.mjs';
import {leerPerfil} from '../03-Campaña/perfil.mjs';
import {migrar,resolverPremio,prepararPrueba} from '../02-Garaje/garaje.mjs';
const dir=new URL('.',import.meta.url);
function cargar(name) {
  const [header,...lines]=fs.readFileSync(new URL('../04-Conducción/'+name+'.csv',dir),'utf8').trim().split(/\r?\n/);
  const keys=header.split(';');
  return lines.map(line=>{
    const vals=line.split(';').map(x=>x.startsWith('"')?x.slice(1,-1).replaceAll('""','"'):x?Number(x.replace(',','.')):null);
    return Object.fromEntries(keys.map((k,i)=>[k,vals[i]]));
  });
}
const todos=cargar('Mediciones'),stock=todos.filter(r=>r.variant==='stock');
assert.equal(stock.length,2300);
const pistas=cargar('Superficies');
function anotar(archivo,rows){
 const keys=Object.keys(rows[0]);
 const lines=rows.map(r=>keys.map(k=>typeof r[k]==='number'?String(r[k]).replace('.',','):r[k]).join(';'));
 fs.writeFileSync(new URL(archivo+'.csv',dir),'\ufeff'+[keys.join(';'),...lines].join('\r\n')+'\r\n');
}
const median=a=>{const b=[...a].sort((x,y)=>x-y);return (b[(b.length-1)>>1]+b[b.length>>1])/2};
const rd=n=>Math.round(n*100)/100;
const detalle=[],cortes=[];
for(const e of calendario().filter(e=>e.kind==='tournament')){
 const all=stock.filter(r=>r.tid===e.qualifiers[0]);
 const prestado=all.find(r=>r.id===e.loaner);
 cortes.push({torneo:e.name,pista:prestado.tramo,corte_s:e.targets[0],prestado:prestado.coche,tiempo_prestado_s:prestado.segundos,modelos_en_banco:all.length,pasan_sin_filtrar_categoria:all.filter(r=>r.segundos<=e.targets[0]).length});
}
console.table(cortes);anotar('Cortes',cortes);
for(const id of ['fairwind','borough']){
 for(const n of [1,5,15]){
  let day=21000;
  let s=migrar({version:2,owned:[id],name:'Prueba local',levels:{[id]:1},xp:0,credits:0,gems:0,stats:{},cards:{}}).estado;
  const opciones={today:()=>day,resolverPremio};
  let g=new Campana(s,opciones);
  for(let d=1;d<=7;d++,day++){
   g=new Campana(structuredClone(g.state),opciones);
   assert.equal(g.daily().progress,0);
   let segundos=0,masLargo=0;
   const pistasDia=new Set();
   for(let j=0;j<n;j++){
    const job=g.daily().items.find(x=>!x.done);
    assert(job);
    const a=g.begin(job.id,id);
    const r=stock.find(x=>x.id===id&&x.tid===a.trackId);assert(r?.segundos>0);
    assert(!pistasDia.has(r.tid));pistasDia.add(r.tid);
    segundos+=r.segundos;masLargo=Math.max(masLargo,r.segundos);
    const order=['player','rival-0','rival-1','rival-2'].slice(0,a.count);
    g.settle(a.id,{complete:true,time:r.segundos,order});
   }
   assert.equal(g.daily().progress,n);assert.equal(g.daily().complete,n===15);
   const p=leerPerfil(g.state);
   assert.equal(p.rango.nombre,g.profile.rango.nombre);assert.equal(p.rango.nivel,p.experiencia.nivel);assert.ok(p.rango.emblema);assert.equal(p.clasificacion.puesto,null);
   assert.equal(p.experiencia.total,g.state.xp);
   detalle.push({modelo:id,diarias:n,dia:d,minutos_pista:rd(segundos/60),prueba_mas_larga_min:rd(masLargo/60),xp_acumulada:g.state.xp,cr_acumulados:g.state.credits,rangoXP:p.rango.nombre,copas_abiertas:g.list('cup').filter(e=>!e.locked).length});
  }
 }
}
anotar('Siete-dias',detalle);
for(const id of ['fairwind','borough'])for(const n of [1,5,15]){
 const dd=detalle.filter(x=>x.modelo===id&&x.diarias===n),vals=dd.map(r=>r.minutos_pista);
 console.log(id,n,'mediana',median(vals),'min',Math.min(...vals),'max',Math.max(...vals),'XP',dd.at(-1).xp_acumulada,'CR',dd.at(-1).cr_acumulados);
}
// Compara el selector de compuesto con pasadas reales del piloto automatizado.
const llantas=[],tipos=['stock','rain','slick','offroad'],titulos=['Serie','Lluvia','Slick','Offroad'];
for(const r of todos.filter(r=>r.variant==='elite')){
 const m=pistas.find(t=>t.tid===r.tid),id=r.id;
 const segs=Object.entries({Asfalto:'asphalt',Grava:'gravel',Tierra:'dirt',Barro:'mud',Hielo:'ice'}).filter(([k])=>m[k]>0).map(([k,surface])=>({surface,peso:m[k],stage:({Arena:'sand',Nieve:'snow'})[m.entorno]||'forest',weather:'clear'}));
 const kit=prepararPrueba({owned:[id],equipment:{[id]:['tires=1','tires=2','tires=3']}},id,{tramos:segs});
 const idx=kit.kit.tires;
 const times=tipos.map(k=>todos.find(v=>v.id===id&&v.tid===r.tid&&v.variant===k)?.segundos);
 assert(times.every(t=>t>0));
 const low=Math.min(...times);
 llantas.push({coche:r.coche,pista:r.tramo,lugar:r.lugar,automatico:titulos[idx],mejor_pasada:titulos[times.indexOf(low)],serie_s:times[0],elegido_s:times[idx],mejor_s:low,perdida_pct:rd(100*(times[idx]/low-1)),respecto_serie_s:rd(times[idx]-times[0])});
}
anotar('Compuestos',llantas);
console.log('llantas',llantas.length,'mejor',llantas.filter(x=>x.perdida_pct===0).length,'>1%',llantas.filter(x=>x.perdida_pct>1).length,'>1s peor que serie',llantas.filter(x=>x.respecto_serie_s>1).length,'max%',Math.max(...llantas.map(x=>x.perdida_pct)));
for(const l of new Set(llantas.map(x=>x.lugar))){
 const s=llantas.filter(x=>x.lugar===l); console.log(l,s.length,s.filter(x=>x.perdida_pct>1).length,rd(median(s.map(x=>x.perdida_pct))),rd(median(s.map(x=>x.respecto_serie_s))));
}
