// Escenarios de emisión, sin tiradas, ventas ni conversiones entre modelos.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import shop from '../07-Tienda/catalogo.json' with {type:'json'};
import data from './catalogo.json' with {type:'json'};

const prices=[60,70,80,90,100,120,180];
const rounds=[0,1,3], days=[7,15,30,90,365];
const size=id=>{const p=shop.offers.find(o=>o.id===id);return p.models*p.each};
const small=size('small'),big=size('big');
const award='kaze240',starter='s15';
const costs=readFileSync(new URL('../02-Garaje/comparativa.csv',import.meta.url),'utf8')
  .replaceAll('"','').trim().split(/\r?\n/).slice(1).map(line=>{
    const [key,name,unlock,,parts]=line.split(';');
    const id=key==='fairwind'?starter:key;
    const car=shop.catalog[id];
    assert.equal(car.name,name);
    assert.equal(car.cards,+unlock);
    assert.equal(car.turbo?60:48,+parts);
    return {id,area:shop.areas.indexOf(car.league),unlock:+unlock,parts:+parts};
  });
assert.equal(new Set(costs.map(c=>c.id)).size,100);
assert.ok(costs.every(v=>v.area>=0));
const total=costs.reduce((a,v)=>a+v.unlock+v.parts,0);
const gifts=[starter,award];
const crRound=3*60+2*50; // Dos carreras y un duelo simulados fuera de P1, dos cronos.
const idOf=zone=>shop.areas.indexOf(zone.id);

export function login(day){
  assert.ok(Number.isInteger(day)&&day>=1);
  const premium=day===15||day>=21&&day%7===0;
  return {cr:day<=7?prices[day-1]:180+day-7,xp:10,gems:day<7?0:day<15?1:2,
    small:Number(day>=7&&!premium),big:Number(premium),kaze:Number(day===15)};
}
export function capacity(day,area){
  // Partida de la demo con Silver propio y 12 cartas iniciales. No se gasta ni se compra.
  // Los modelos propios pueden recibir cartas antes de abrir la zona.
  const owned=gifts.slice(0,day>=15?2:1);
  return costs.reduce((sum,v)=>{
    if(owned.includes(v.id))return sum+v.parts-(v.id===starter?12:0);
    return sum+(v.area<=area?v.unlock+v.parts:0);
  },0);
}
export function zones(){
  let cumulative=0;
  return data.temas.map(zone=>{
    const area=idOf(zone),cars=costs.filter(c=>c.area===area);
    const unlock=cars.reduce((n,v)=>n+v.unlock,0);
    const parts=cars.reduce((n,v)=>n+v.parts,0);
    cumulative+=unlock+parts;
    return {zona:zone.name,coches:cars.length,desbloqueo:unlock,mejoras:parts,
      total_zona:unlock+parts,total_acumulado_bruto:cumulative,
      capacidad_demo_D1_D14:capacity(1,area),capacidad_demo_desde_D15:capacity(15,area)};
  });
}
export function timeline(tandas){
  assert.ok(rounds.includes(tandas));
  const list=[];
  let cr=0,xp=0,gems=0,s=0,b=0,k=0;
  for(let d=1;d<=365;d++){
    const today=login(d);
    cr+=today.cr;xp+=today.xp;gems+=today.gems;s+=today.small;b+=today.big;k+=today.kaze;
    const earned=tandas*d, loginCards=s*small+b*big,cards=loginCards+earned*small;
    const available=capacity(d,0);
    const first=data.temas.find(z=>capacity(d,idOf(z))>=cards);
    list.push({dia:d,tandas_por_dia:tandas,pruebas_diarias_acumuladas:earned*5,
      cr_login_dia:today.cr,cr_login_acum:cr,cr_diarias_acum:crRound*earned,
      cr_brutos:cr+crRound*earned,xp_diarias:40*earned*5,xp_login:xp,xp_total:xp+40*earned*5,gemas_login:gems,
      small_login:s,big_login:b,small_tandas:earned,cartas_login:loginCards,
      cartas_tandas:earned*small,cartas_brutas:cards,kaze_regalados:k,
      desbloqueo_evitado_si_faltaba:k*shop.catalog[award].cards,
      pct_demanda_bruta_7916:Math.round(10000*cards/total)/100,
      capacidad_solo_Club_y_propios:available,exceso_minimo_solo_Club:Math.max(0,cards-available),
      primera_zona_con_capacidad_teorica:first?.name??'Ninguna'});
  }
  return list;
}
export const wallets=()=>rounds.flatMap(n=>timeline(n).filter(r=>days.includes(r.dia)))
  .sort((a,b)=>a.dia-b.dia||a.tandas_por_dia-b.tandas_por_dia);
const csv=rows=>'\ufeff'+[Object.keys(rows[0]),...rows.map(Object.values)]
  .map(line=>line.map(v=>String(v).replace('.',',')).join(';')).join('\r\n')+'\r\n';
export function build(verify=true){
  for(const [file,content] of [['Racha.csv',wallets()],['Racha-zonas.csv',zones()]]){
    const url=new URL('./'+file,import.meta.url);
    if(verify)assert.equal(readFileSync(url,'utf8'),csv(content));
    else writeFileSync(url,csv(content));
    console.log(file,content.length);
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)build(process.argv.includes('--comprobar'));
