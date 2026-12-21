// Comparación de incentivos aislando el tiempo en pista, no de saldos observados.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Campana,calendario} from './campana.mjs';
const [head,...source]=readFileSync(new URL('../04-Conducción/Mediciones.csv',import.meta.url),'utf8')
  .trim().split(/\r?\n/);
const keys=head.split(';');
const input=source.map(line=>Object.fromEntries(line.split(';').map((cell,i)=>[keys[i],
  cell.startsWith('"')?cell.slice(1,-1):cell===''?null:Number(cell.replace(',','.'))])));
const raw=input.filter(x=>x.variant==='stock'&&x.meta==='true');
const themes=calendario().filter(e=>e.kind==='cup');
const tournaments=calendario().filter(e=>e.kind==='tournament');
const round=n=>Math.round(100*n)/100;
const results=[];
for(const [seq,t] of tournaments.entries()){
  const gate=themes.find(e=>e.id===t.gate);
  const milestones=seq===2?[gate,themes.at(-1)]:[gate];
  for(const theme of milestones){
    const id=t.loaner;
    const save={xp:theme.xp,opened:themes.slice(0,themes.indexOf(theme)+1).map(e=>e.theme),
      owned:[id],credits:t.fee,levels:{[id]:1}};
    function run(type){
      const g=new Campana(save);
      const eventId=type==='torneo'?t.id:'quick';
      const rows=[];
      if(type==='torneo')g.enroll(t.id,id);
      do{
        const start=g.begin(eventId,id);
        const r=raw.find(x=>x.id===id&&x.tid===start.trackId);
        assert.ok(r&&r.segundos>0);
        const order=['player','rival-0','rival-1','rival-2'].slice(0,start.count);
        if(type==='ultimo')order.push(order.shift());
        const result=g.settle(start.id,{complete:true,time:r.segundos,order});
        if(start.qualifying)assert.equal(result.qualified,true);
        rows.push(r);
      }while(g.activeRuns().length);
      const seconds=rows.reduce((a,r)=>a+r.segundos,0);
      const net=g.state.credits-save.credits;
      return {seconds,net,rate:60*net/seconds,xp:g.state.xp-save.xp,model:rows[0].coche};
    }
    const tournament=run('torneo'), free=run('primero'), last=run('ultimo');
    results.push({torneo:t.name,al_abrir:theme.name,modelo:free.model,
      torneo_s:round(tournament.seconds),neto_P1:tournament.net,CR_min_torneo_P1:round(tournament.rate),
      libre_s:round(free.seconds),libre_CR_P1:free.net,CR_min_libre_P1:round(free.rate),
      libre_CR_P4:last.net,CR_min_libre_P4:round(last.rate),
      factor_libre_P1:round(free.rate/tournament.rate),
      factor_con_20s_entre_salidas:round((free.net/(free.seconds+20))/(tournament.net/(tournament.seconds+60))),
      CR_libre_P1_equivalente:round(tournament.rate*free.seconds/60),
      XP_min_torneo_P1:round(60*tournament.xp/tournament.seconds),
      XP_min_libre_P1:round(60*free.xp/free.seconds)});
  }
}
const lines=[Object.keys(results[0]).join(';'),...results.map(row=>Object.values(row)
  .map(n=>String(n).replace('.',',')).join(';'))];
const csv='\ufeff'+lines.join('\r\n')+'\r\n';
if(process.argv.includes('--comprobar'))assert.equal(csv,readFileSync(new URL('Ritmo.csv',import.meta.url),'utf8'));
else writeFileSync(new URL('Ritmo.csv',import.meta.url),csv);
console.log(lines.join('\n'));
