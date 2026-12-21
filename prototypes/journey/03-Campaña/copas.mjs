// Un piloto de prueba por modelo, misma configuración de serie en copa y torneo de la misma categoría.
// Se impone P1 para medir potencial de repetición. No estima una tasa de victorias humana.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Campana,calendario} from './campana.mjs';
import catalogo from './catalogo.json' with {type:'json'};
const [header,...lines]=readFileSync(new URL('../04-Conducción/Mediciones.csv',import.meta.url),'utf8')
  .trim().split(/\r?\n/);
const keys=header.split(';');
const data=new Map();
for(const line of lines){
  const values=line.split(';').map(cell=>cell.replace(/^"|"$/g,''));
  assert.equal(keys.length,values.length);
  const row=Object.fromEntries(keys.map((key,i)=>[key,values[i]]));
  if(row.variant!=='stock'||row.meta!=='true')continue;
  const seconds=Number(row.segundos.replace(',','.'));
  assert(Number.isFinite(seconds)&&seconds>0);
  data.set(row.id+'|'+row.tid,seconds);
}
assert.equal(data.size,2300);
const calendar=calendario();
const cups=calendar.filter(e=>e.kind==='cup');
const models=Object.keys(catalogo.modelos);
const round=n=>Math.round(n*100)/100;
const med=xs=>{const sorted=xs.slice().sort((a,b)=>a-b);
  return (sorted[(xs.length-1)>>1]+sorted[xs.length>>1])/2};
const rate=(run,extra=0)=>60*run.net/(run.seconds+extra*run.starts);
const byModel=[],summary=[];

function win(event,id){
  const game=new Campana({credits:event.fee,xp:50000,opened:cups.map(c=>c.theme),
    owned:[id],levels:{[id]:1}});
  try {game.enroll(event.id,id)}catch(error){
    if(error.message==='Coche fuera de categoría')return null;
    throw error;
  }
  let seconds=0,starts=0,paid=0;
  do{
    const a=game.begin(event.id);
    const time=data.get(id+'|'+a.trackId);
    const order=['player','rival-0','rival-1','rival-2'].slice(0,a.count);
    const result=game.settle(a.id,{complete:true,time,order});
    if(a.qualifying)assert.equal(result.qualified,true);
    if(result.finished)assert.equal(result.rank,1);
    seconds+=time;starts++;paid+=result.credits;
  }while(game.activeRuns().length);
  assert.equal(game.state.credits,event.prizes[0]);
  assert.equal(paid,event.prizes[0]);
  return {seconds,starts,net:paid-event.fee,xp:game.state.xp-50000};
}
for(const cup of cups){
  const tournament=calendar.find(e=>e.kind==='tournament'&&e.category===cup.category);
  const sample=[];
  for(const id of models){
    const c=win(cup,id);
    if(!c)continue;
    const t=win(tournament,id);
    assert.ok(t);assert.equal(c.net,cup.fee*2);
    const crCup=rate(c),crTournament=rate(t);
    const xpCup=60*c.xp/c.seconds,xpTournament=60*t.xp/t.seconds;
    const ratio=crCup/crTournament, ratio20=rate(c,20)/rate(t,20);
    sample.push({crCup,crTournament,xpCup,xpTournament,ratio,ratio20});
    byModel.push({copa:cup.name,torneo:tournament.name,id,modelo:catalogo.modelos[id].name,
      segundos_copa:round(c.seconds),segundos_torneo:round(t.seconds),
      CRmin_copa_P1:round(crCup),CRmin_torneo_P1:round(crTournament),
      factor_CR:round(ratio),factor_CR_con_20s:round(ratio20),
      XPmin_copa:round(xpCup),XPmin_torneo:round(xpTournament)});
  }
  const n=sample.length;
  assert(n>0);
  const wins=sample.filter(r=>r.ratio>1).length;
  const netUniform=cup.prizes.reduce((sum,x)=>sum+x,0)/4-cup.fee;
  assert.equal(round(netUniform/cup.fee*100),42.5);
  summary.push({copa:cup.name,torneo:tournament.name,cuota:cup.fee,
    bruto_P1:cup.prizes[0],neto_P1:cup.prizes[0]-cup.fee,neto_P2:cup.prizes[1]-cup.fee,
    neto_P3:cup.prizes[2]-cup.fee,neto_P4:cup.prizes[3]-cup.fee,
    neto_media_uniforme:netUniform,neto_P1_torneo:tournament.prizes[0]-tournament.fee,
    modelos_elegibles:n,modelos_CRmin_copa_mayor:wins,
    CRmin_copa_mediana:round(med(sample.map(r=>r.crCup))),
    CRmin_torneo_mediana:round(med(sample.map(r=>r.crTournament))),
    factor_CR_mediano:round(med(sample.map(r=>r.ratio))),
    factor_CR_mediano_con_20s:round(med(sample.map(r=>r.ratio20))),
    modelos_XPmin_copa_mayor:sample.filter(r=>r.xpCup>r.xpTournament).length});
}
function output(name,rows){
  const lines=[Object.keys(rows[0]).join(';'),...rows.map(row=>Object.values(row)
    .map(v=>typeof v==='number'?String(v).replace('.',','):v).join(';'))];
  const csv='\ufeff'+lines.join('\r\n')+'\r\n';
  const file=new URL(name,import.meta.url);
  if(process.argv.includes('--comprobar'))assert.equal(csv,readFileSync(file,'utf8'));
  else writeFileSync(file,csv);
  console.log(name,rows.length);
}
output('Copas.csv',summary);
output('Copas-por-coche.csv',byModel);
