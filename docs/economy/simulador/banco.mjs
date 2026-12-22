// Ejecutar con Node 24 o posterior desde la raíz de la rama del garaje.
// Ejemplo: node banco.mjs 1 figura 300. Perfiles 0,1,2. Estrategia cerca/figura.
// Tercer argumento: 10 base, 300 coste alto, reparto con una carta rotativa, ajuste con serie a 200 y reparto, paralelo asigna la segunda al coche no icónico más cercano y doble repite esa regla con serie a 300.
// Solo se interceptan importaciones en esta ejecución. No se toca el juego ni su guardado.
import {registerHooks} from 'node:module';
import path from 'node:path';
import assert from 'node:assert/strict';
const [profile='1',plan='cerca',scale='10']=process.argv.slice(2);
assert.ok(['0','1','2'].includes(profile)&&['cerca','figura'].includes(plan)&&['10','300','reparto','ajuste','paralelo','doble'].includes(scale));
const rotation=['reparto','ajuste','paralelo','doble'].includes(scale);
const price=['ajuste','paralelo'].includes(scale)?200:scale==='10'?10:300,curve=price===10?[10,20,40]:[price,600,1200];
const balance={carrera:0,semana:0,trofeo:0,primera:0,canje:0,saldo:0,crEntrada:0,crPremios:0,crExtra:0,crBono:0};
const total=a=>Object.values(a).reduce((n,v)=>n+v,0);
const checkpoints=[];
globalThis.observePRL=(league,row)=>{
  const s=league.state;
  const stock=total(s.cards)+total(s.reserve), {carrera,semana,trofeo,primera,canje,crEntrada,crPremios,crExtra,crBono}=balance;
  assert.equal(primera+carrera+semana+trofeo-canje,stock,'cartas');
  assert.equal(crPremios+crBono-crEntrada,s.credits,'créditos');
  checkpoints.push({...row,...balance,saldo:stock,iconos:s.owned.filter(id=>acquisition(id).band==='icon').length});
};
function swap(src,from,to){assert.ok(src.includes(from),from);return src.replace(from,to)}
registerHooks({load(url,c,next){
  const mod=next(url,c);
  if(price!==10&&url.endsWith('/src/economy-config.js')){
    mod.source=swap(String(mod.source),'{series:10,special:20,icon:40}[band(id)]',"(['fairwind','borough'].includes(id)?10:{series:"+price+",special:600,icon:1200}[band(id)])");
  }
  if(rotation&&url.endsWith('/src/league.js')){
    mod.source=swap(String(mod.source),'this.addCards(s,a.focus,FINISH_CARDS,awards);',`
      if(s.owned.length<2)this.addCards(s,a.focus,FINISH_CARDS,awards);
      else {
        this.addCards(s,a.focus,1,awards);
        const pool=VEHICLES.filter(c=>c.id!==a.focus&&this.available(c.id,s));
        let other=pool[(s.validFinishes-1)%pool.length];
        ${!['paralelo','doble'].includes(scale)?'':`let smallest=Infinity;
        for(const v of pool){
          const goal=collectionTarget(s,v.id);
          if(goal?.missing&&goal.missing<smallest&&acquisition(v.id).band!=='icon'){
            other=v;smallest=goal.missing;
          }
        }`}
        this.addCards(s,other?.id||a.focus,1,awards);
      }`);
  }
  if(url.endsWith('/docs/economy/rally-journey.mjs')){
    let source=swap(String(mod.source),'report.checkpoints.push(status());','{report.checkpoints.push(status());globalThis.observePRL(league,status());}');
    if(plan==='figura'){
      const point='if(m.suggestion&&!league.state.run)';
      source="import {acquisition as getPrice} from '../../src/economy-config.js';\n"+swap(source,point,point+"{const first=VEHICLES.find(v=>getPrice(v.id).band==='icon'&&!league.owns(v.id)&&league.available(v.id)); if(first)m.suggestion=first;}\n      "+point);
    }
    mod.source=source;
  }
  return mod;
}});
const {simulateJourney,schedules}=await import(path.resolve('docs/economy/rally-journey.mjs'));
const {acquisition}=await import(path.resolve('src/economy-config.js'));
const {League}=await import(path.resolve('src/league.js'));
const receipt=League.prototype.receipt;
League.prototype.receipt=function(s,r){
 const v=r.credits||0;
 if(v<0)balance.crEntrada-=v;
 else if(r.type==='daily'||r.type==='trophy')balance.crBono+=v;
 else balance.crPremios+=v;
 balance.crExtra+=(r.auraBonus||0)+(r.eventBonus||0);
 if(r.type==='vehicle_unlocked')balance.canje+=acquisition(r.gift).cards;
 const source=({daily:'semana',trophy:'trofeo',welcome_finish:'primera'})[r.type]||'carrera';
 balance[source]+=(Array.isArray(r.cards)?r.cards:[]).reduce((n,item)=>n+item.count,0);
 return receipt.call(this,s,r);
};
const run=await simulateJourney({schedule:schedules[+profile],days:365});
assert.equal(checkpoints.length,6);
console.log(JSON.stringify({scale,profile:+profile,name:schedules[+profile].name,plan,curve,checkpoints,garage:run.garage.map(c=>[c.model,c.day,c.races,acquisition(c.model).band]),mastery:run.end?.day}));
