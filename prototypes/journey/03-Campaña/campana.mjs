// Prototipo local. Reglas experimentales, sin escritura en el juego, red ni almacenamiento.
import datos from './catalogo.json' with { type:'json' };
import {parrillaDiaria} from './parrilla.mjs';

const clone = value => structuredClone(value);
const check = (test, message) => { if (!test) throw Error(message); };
const natural = n => Number.isSafeInteger(n) && n >= 0;
const plus = (a,b) => {check(natural(a) && natural(b) && natural(a+b),'Importe inválido'); return a+b};
const entryTypes = ['cup','tournament'];
const range = {p1:[200,330],p2:[275,440],p3:[350,Infinity]};
const model = id => {
  check(Object.hasOwn(datos.modelos,id),'Modelo desconocido');
  return datos.modelos[id];
};

// El ganador de una copa cobra el triple de su única inscripción. Los otros puestos
// conservan los importes del ensayo anterior. Los torneos mantienen la tabla del juego.
const xp = [0,240,850,2150,4800,9050,15000,24000,40000];
const gifts = ['borough','apex','sovereign','mustang','delta','stratos','viper','hakone','woking'];
const cups = datos.temas.map((t,i) => ({
  ...t, id:'cup-'+t.id, theme:t.id, name:'Copa '+t.name, kind:'cup',
  previous:i?'cup-'+datos.temas[i-1].id:null, xp:xp[i], gift:gifts[i],
  prizes:[3,1.2,1,.5].map(f => Math.round(t.fee*f)),
  loaner:['coda','apex','sovereign','mustang','boxer','stratos','viper','rosso','woking'][i]
}));
const tournaments = datos.torneos.map((t,i) => ({
  ...t, kind:'tournament', qualifiers:t.qualifiers.slice(0,1), targets:t.targets.slice(0,1),
  tracks:t.tracks.slice(-2), gate:cups[[0,2,6][i]].id, loaner:['coda','apex','viper'][i]
}));
const events = [...cups,...tournaments];
export const calendario = () => clone(events);
export function diaLocal(fecha=new Date()){
  return Math.floor(Date.UTC(fecha.getFullYear(),fecha.getMonth(),fecha.getDate())/86400000);
}

// Mismo rango e icono que driverRank y rankIcon de la referencia.
// El emblema se resuelve contra la URL base del juego.
export function rangoXp(xp=0) {
  const total=natural(xp)?xp:0;
  const r=datos.rangos.findLast(r=>r.xp<=total)??datos.rangos[0];
  return {nombre:r.title,nivel:r.level,emblema:'assets/prl/ranks/'+r.file,color:r.tint};
}
function ai(s) {
  return s.campaign.assist>0?'club':'novice';
}
function adapt(s,position,count) {
  if (count<2) return;
  const c=s.campaign;
  const direction=position===1?1:position===count?-1:0;
  c.streak=direction && direction===Math.sign(c.streak)? c.streak+direction : direction;
  if (Math.abs(c.streak)>=3) {
    c.assist=Math.max(-1,Math.min(1,c.assist+direction));
    c.streak=0;
  }
}
// El calendario anterior es dueño de sus expedientes, hasta liquidar o abandonar.
// La plaza de bienvenida pagada también cuenta, incluso si se aparcó en Inicio.
function oldEntries(s) {
  const list=[];
  if (s.run) {
    const id=s.run.eventId;
    const kind=['club','sport','pro'].includes(id)?'cup':
      tournaments.some(t=>t.id===id)?'tournament':'legacy';
    list.push({...s.run,kind,legacy:true});
  }
  const w=s.welcome;
  if (w?.paid && ['open1','open2','open3'].includes(w.step)) list.push({
    eventId:'club-open',kind:'tournament',stage:Number(w.step.at(-1))-1,paid:true,
    vehicleId:w.starter,entryPaid:w.entry,legacy:true,welcome:true
  });
  return list;
}
export function migrar(original={}) {
  const s=clone(original);
  check(s.version==null||[1,2].includes(s.version),'Partida de versión desconocida');
  s.owned ??=[]; s.cards ??={}; s.levels ??={}; s.revision ??=0;
  s.xp ??=0; s.credits ??=0; s.gems ??=0;
  check([s.revision,s.xp,s.credits,s.gems].every(natural)&&Array.isArray(s.owned),'Partida inválida');
  if (s.campaign===undefined) {
    const access = cups.filter(c => s.opened?.includes(c.theme)).map(c=>c.id);
    if (s.cups?.club?.podium && s.xp>=240) access.push('sport-open');
    if (s.cups?.sport?.podium && s.xp>=850) access.push('sport-open','masters-open');
    s.campaign={version:1,access:[...new Set(access)],completions:{},slots:{cup:null,tournament:null},
      daily:null,attempt:null,assist:0,streak:0};
  }
  const c=s.campaign;
  check(c?.version===1 && c.slots && c.completions && Array.isArray(c.access) &&
    [-1,0,1].includes(c.assist) && Number.isSafeInteger(c.streak),'Campaña incompatible');
  restorePacks(s);
  for(const key of entryTypes){
    const r=c.slots[key];
    if(!r)continue;
    check(!oldEntries(s).some(x=>x.kind===key) && r.kind===key && r.paid &&
      r.event.id===r.eventId && events.some(e=>e.id===r.eventId&&e.kind===r.kind) &&
      natural(r.stage) && r.stage<r.event.tracks.length,'Inscripción incompatible. Conserva el original.');
  }
  return s;
}
const unlocked=(s,e)=>{
  const c=s.campaign;
  if(c.access.includes(e.id))return true;
  if(e.kind==='tournament')return unlocked(s,cups.find(k=>k.id===e.gate));
  return (!e.previous||!!c.completions[e.previous]) && s.xp>=e.xp;
};
function eventFor(s,e){
  return e.id==='cup-club' && s.welcome?.starter==='borough'?{...clone(e),gift:'fairwind'}:clone(e);
}
const active=(s,key)=>oldEntries(s).find(r=>r.kind===key) || s.campaign.slots[key];

// 15 trazados diferentes, elegidos únicamente del calendario de rally.
// Tres bloques de cinco identificadores. La fecha civil nunca retrocede al guardar.
const shortTracks=['world-sahara','sahara-palmeral','sahara-macizo','world-norway','norway-eight',
  'sweden-mill','fuji-train','brasil-lama','iceland-lava','mallorca-palma'];
const clocks=Object.keys(datos.rallies).filter(t=>!shortTracks.includes(t));
function board(s, today) {
  const saved=s.campaign.daily;
  check(natural(today),'Fecha de campaña no válida');
  const d=saved && saved.day>=today ? saved : {day:today,finished:[]};
  const n=d.finished.length, round=Math.min(3,1+Math.floor(n/5));
  const items=['duel','race','race','clock','clock'].map((kind,i)=>{
    const idx=(round-1)*5+i;
    const id='daily-'+d.day+'-'+idx;
    const trackId=i<3?shortTracks[(d.day*3+(round-1)*3+i)%shortTracks.length]:
      clocks[(d.day*2+(round-1)*2+i-3)%clocks.length];
    return {id,day:d.day,round,kind,done:d.finished.includes(id),fee:0,trackId};
  });
  return {day:d.day,round,progress:n,complete:n===15,items};
}

// El derecho al sobre nace al liquidar la quinta prueba de la tanda.
const packKey=(day,round)=>'daily-'+day+'-pack-'+round;
const paidPack=(s,id)=>Object.hasOwn(s.garageClaims??{},id)||s.claims?.[id]===true;
function awardPack(s,day,round){
  const c=s.campaign;
  check(natural(day)&&[1,2,3].includes(round),'Tanda de sobre inválida');
  const id=packKey(day,round);
  for(let n=5*(round-1);n<5*round;n++){
    check(c.daily.day===day&&c.daily.finished.includes('daily-'+day+'-'+n),'Tanda incompleta');
  }
  if(paidPack(s,id)||c.pendingPacks.some(pack=>pack.id===id))return null;
  const pack={id,day,round};
  c.pendingPacks.push(pack);
  return pack;
}
function restorePacks(s){
  const c=s.campaign,d=c.daily;
  if(c.pendingPacks===undefined)c.pendingPacks=[];
  const seen=new Set();
  check(Array.isArray(c.pendingPacks),'Cola de sobres inválida');
  for(const pack of c.pendingPacks){
    check(natural(pack?.day)&&[1,2,3].includes(pack.round)&&pack.id===packKey(pack.day,pack.round)&&
      !seen.has(pack.id)&&!paidPack(s,pack.id),'Sobre inválido, duplicado o ya cobrado');
    seen.add(pack.id);
  }
  if(!d)return;
  check(natural(d.day)&&Array.isArray(d.finished)&&d.finished.length<=15&&
    new Set(d.finished).size===d.finished.length,'Diarias inválidas o repetidas');
  d.finished.forEach((id,i)=>{
    const start=Math.floor(i/5)*5;
    check([0,1,2,3,4].some(j=>id==='daily-'+d.day+'-'+(start+j)),'Diaria fuera de tanda');
  });
  for(const p of c.pendingPacks){
    check(p.day<d.day||p.day===d.day&&p.round*5<=d.finished.length,'Sobre sin tanda completada');
  }
  // Solo se recuperan tandas documentadas de la partida antigua, sin inferir días omitidos.
  for(let n=1;n*5<=d.finished.length;n++)awardPack(s,d.day,n);
}

function topUp(s,event,garage) {
  const id=event.gift, need=model(id).cards;
  const balance=s.cards[id]??0, owned=s.owned.includes(id);
  check(natural(balance),'Saldo de cartas no válido');
  const count=owned?need:Math.max(0,need-balance);
  const award={clave:'campana/v1/'+event.id+'/coche',cartas:[{id,count}],coches:[]};
  if (garage) {
    const {estado,recibo}=garage(s,award);
    check(estado.owned.includes(id) && estado.credits===s.credits && estado.xp===s.xp,'Premio sin conciliar');
    return {estado,recibo};
  }
  // Respaldo autocontenido para pruebas. En integración se inyecta resolverPremio().
  s.cards[id]=plus(balance,count)-(owned?0:need);
  if(!owned){s.owned.push(id);s.levels[id]=1;}
  return {estado:s,recibo:{...award,desbloqueos:owned?[]:[id],duplicados:owned?[id]:[]}};
}
function classify(run,result) {
  const {order,times}=result,points=[12,9,7,5];
  const totals=run.timesMs??={};
  order.forEach((id,i)=>{
    run.scores[id]=(run.scores[id]||0)+points[i];
    // Una partida anterior sin tiempos completos no puede sumar parciales como totales.
    const prior=run.stage===0?0:totals[id];
    totals[id]=times&&natural(prior)?plus(prior,Math.round(times[id]*1000)):null;
  });
  const timed=order.every(id=>natural(totals[id]));
  const sorted=order.slice().sort((a,b)=>run.scores[b]-run.scores[a] ||
    (timed?totals[a]-totals[b]:0)||order.indexOf(a)-order.indexOf(b));
  return sorted.indexOf('player')+1;
}
function recovery(s,position) {
  const fee=cups.filter(e=>unlocked(s,e)).at(-1).fee;
  return Math.round(Math.max(80,Math.ceil(fee/50)*10)*[1.75,1.375,1.125,1][position-1]);
}
const roster=['player','rival-0','rival-1','rival-2'];
// Permite liquidar la misma manga que se presenta con PRLEtapas, sin repetir el sorteo.
function fromRows(a,result){
  if(result?.rows===undefined)return result;
  const {rows}=result;
  check(Array.isArray(rows)&&rows.length===a.count&&rows.every(p=>
    typeof p?.id==='string'&&Number.isFinite(p.seconds)&&p.seconds>=.001&&p.seconds<=86400),
    'Tiempos de manga incompletos');
  const order=rows.slice().sort((x,y)=>Math.round(x.seconds*1000)-Math.round(y.seconds*1000)).map(p=>p.id);
  const times=Object.fromEntries(rows.map(p=>[p.id,p.seconds]));
  check((result.time===undefined||result.time===times.player)&&
    (result.order===undefined||Array.isArray(result.order)&&result.order.length===order.length&&
      order.every((id,i)=>result.order[i]===id)),'Tiempos y resultado contradictorios');
  return {...result,order,times,time:times.player};
}
function validate(a,result){
  check(result?.complete===true && Number.isFinite(result.time) && result.time>0 && result.time<=86400,'Resultado incompleto');
  if(a.count===1){
    if(result.times!==undefined)check(result.times?.player===result.time,'Tiempo individual contradictorio');
    return 1;
  }
  const order=result.order;
  check(Array.isArray(order) && order.length===a.count && new Set(order).size===a.count &&
    (a.finalist?['player',a.finalist]:roster.slice(0,a.count)).every(id=>order.includes(id)),'Clasificación incompleta');
  if(result.times!==undefined)check(result.times?.player===result.time&&order.every((id,i)=>{
    const t=result.times[id];
    return Number.isFinite(t)&&t>=.001&&t<=86400&&(!i||Math.round(result.times[order[i-1]]*1000)<=Math.round(t*1000));
  }),'Tiempos y resultado contradictorios');
  return order.indexOf('player')+1;
}

export class Campana {
  #state; #today; #garage; #score;
  constructor(save={}, {today=diaLocal, resolverPremio, score=(s,id)=>model(id).score}={}) {
    this.#state=migrar(save);
    this.#today=today;
    this.#garage=resolverPremio;
    this.#score=score;
  }
  get state() {return clone(this.#state)}
  get profile(){
    const s=this.#state;
    return {xp:s.xp,rango:rangoXp(s.xp),difficulty:ai(s)};
  }
  #transaction(handler, revision=this.#state.revision) {
    check(revision===this.#state.revision,'La inscripción o el saldo han cambiado');
    const draft=clone(this.#state);
    const response=handler(draft);
    draft.revision=plus(revision,1);
    this.#state=draft;
    return clone(response);
  }
  activeRuns() {
    return clone([...oldEntries(this.#state),...Object.values(this.#state.campaign.slots).filter(Boolean)]);
  }
  list(kind){
    check(entryTypes.includes(kind),'Categoría desconocida');
    const s=this.#state, run=active(s,kind);
    if(run)return [{active:true,run:clone(run)}];
    return events.filter(e=>e.kind===kind).map(e=>({...eventFor(s,e),active:false,
      locked:!unlocked(s,e),completed:s.campaign.completions[e.id]||0,
      remaining:Math.max(0,e.fee-s.credits),revision:s.revision}));
  }
  daily(){
    return board(this.#state,this.#today());
  }
  pendingPacks(){
    return clone(this.#state.campaign.pendingPacks);
  }
  openPack(id,resolver,revision){
    return this.#transaction(s=>{
      const c=s.campaign,index=c.pendingPacks.findIndex(p=>p.id===id);
      check(index>=0&&!paidPack(s,id),'Sobre no pendiente o ya abierto');
      check(typeof resolver==='function','Falta el contenido del sobre');
      const pack=c.pendingPacks[index];
      // El adaptador elige el contenido y llama a resolverPremio con la misma clave.
      const {estado,recibo}=resolver(clone(s),{...pack,clave:id})??{};
      check(recibo?.clave===id&&recibo.repetido===false&&estado?.garageClaims?.[id]===true&&
        estado.credits===s.credits&&estado.gems===s.gems&&estado.xp===s.xp&&estado.revision===s.revision,
        'Premio de sobre sin conciliar');
      check(recibo.cartas?.some(p=>natural(p.count)&&p.count>0)||recibo.desbloqueos?.length>0,
        'Sobre sin contenido');
      // La resolución del premio no puede sobrescribir el calendario ni las demás plazas.
      for(const key of ['owned','levels','cards','garageClaims','reserve','packItems']){
        if(estado[key]!==undefined)s[key]=clone(estado[key]);
      }
      c.pendingPacks.splice(index,1);
      return {pack,recibo};
    },revision);
  }
  enroll(eventId,vehicleId,revision) {
    const e=events.find(t=>t.id===eventId);
    check(e,'Prueba desconocida');
    return this.#transaction(s=>{
      check(!s.pending&&!s.campaign.attempt,'Hay una salida pendiente');
      check(!active(s,e.kind),'Ya hay una inscripción en esta categoría');
      check(unlocked(s,e),'Prueba bloqueada');
      check(s.credits>=e.fee,'Créditos insuficientes. Corre gratis para recuperarlos.');
      // El préstamo reglamentario permite jugar sin comprar otro modelo.
      const loan=!vehicleId;
      const selected=loan?e.loaner:vehicleId;
      if(!loan)check(s.owned.includes(selected),'Coche fuera del garaje');
      const score=loan?model(selected).score:this.#score(clone(s),selected);
      const [min,max]=range[e.category];
      check(Number.isFinite(score)&&score>=min&&score<=max,'Coche fuera de categoría');
      const run={entryId:'entry-'+(s.revision+1),eventId,kind:e.kind,event:eventFor(s,e),
        vehicleId:selected,loan,score,paid:true,entryPaid:e.fee,stage:0,
        qualifying:e.kind==='tournament',scores:{},difficulty:ai(s)};
      s.credits-=e.fee;
      s.campaign.slots[e.kind]=run;
      return run;
    },revision);
  }
  retire(eventId,{entryId,confirm,revision}={}) {
    return this.#transaction(s=>{
      const run=Object.values(s.campaign.slots).find(r=>r?.eventId===eventId);
      check(confirm===true && run && run.entryId===entryId,'Falta confirmar la inscripción correcta');
      s.campaign.slots[run.kind]=null;
      if(s.campaign.attempt?.entryId===entryId)s.campaign.attempt=null;
      return {eventId,entryId,refunded:0};
    },revision);
  }
  begin(eventId,vehicleId) {
    return this.#transaction(s=>{
      const c=s.campaign;
      check(!s.pending&&!c.attempt,'Ya hay un intento en curso');
      const run=Object.values(c.slots).find(r=>r?.eventId===eventId);
      const daily=board(s,this.#today());
      const job=daily.items.find(t=>t.id===eventId && !t.done);
      check(run || job || eventId==='quick','Prueba no disponible o ya completada');
      if(run && vehicleId)check(vehicleId===run.vehicleId,'Conserva el coche inscrito');
      if(!run&&vehicleId)check(s.owned.includes(vehicleId),'Coche fuera del garaje');
      const car=run?.vehicleId??vehicleId??s.owned[0]??'coda';
      model(car);
      const kind=run?.kind??job?.kind??'quick';
      const trackId=run?(run.qualifying?run.event.qualifiers:run.event.tracks)[run.stage]:
        job?.trackId??'world-sahara';
      check(Object.hasOwn(datos.rallies,trackId),'Se requiere un tramo de rally');
      if(job)c.daily={day:daily.day,finished:c.daily?.day===daily.day?c.daily.finished:[]};
      const final=run?.kind==='tournament' && run.stage===run.event.tracks.length-1;
      const count=job?parrillaDiaria(job,car).length:run?.qualifying?1:final?2:4;
      const clockKey=kind==='clock'?['daily-v1',trackId,car,'stock','clear','normal'].join('|'):null;
      const attempt={id:'attempt-'+(s.revision+1),eventId,trackId,kind,count,
        mode:count===1?'practice':'race',competitive:false,vehicleId:car,
        loan:run?.loan??!s.owned.includes(car),difficulty:run?.difficulty??ai(s),
        cap:run?.event.cap??5,entryId:run?.entryId,stage:run?.stage,day:job?.day,
        qualifying:!!run?.qualifying,carCategory:run?.event.category??'same-model',
        clockKey,target:run?.qualifying?run.event.targets[run.stage]:clockKey?c.trials?.[clockKey]?.time??null:null,
        weather:'clear',surface:'track',pace:'normal',laps:1};
      if(final&&run.finalist)attempt.finalist=run.finalist;
      c.attempt=attempt;
      return attempt;
    });
  }
  cancel(attemptId) {
    return this.#transaction(s=>{
      check(s.campaign.attempt?.id===attemptId && attemptId,'Intento caducado');
      s.campaign.attempt=null;
    });
  }
  settle(attemptId,result) {
    return this.#transaction(s=>{
      const c=s.campaign, a=c.attempt;
      check(a && a.id===attemptId,'Intento resuelto o desconocido');
      result=fromRows(a,result);
      const position=validate(a,result);
      const run=c.slots[a.kind];
      let credits=0, xp=40, rank=null, gift=null, pack=null, qualified=null, finished=false;
      if(run) {
        check(run.entryId===a.entryId && run.stage===a.stage,'La ronda ha cambiado');
        const e=run.event;
        if(run.qualifying) {
          qualified=result.time<=a.target;
          // Los cortes nunca vuelven a cobrar y un fallo no expulsa al piloto.
          if(qualified && ++run.stage===e.qualifiers.length) {
            run.qualifying=false; run.stage=0;
          }
          xp=qualified?40:10;
        } else {
          const cup=e.kind==='cup';
          const standing=cup?classify(run,result):position;
          run.stage++;
          // Torneo. Semifinal de cuatro, los dos primeros disputan un duelo final.
          const out=!cup && position>2 && run.stage<e.tracks.length;
          finished=out||run.stage===e.tracks.length;
          if(!finished&&!cup)run.finalist=result.order.slice(0,2).find(id=>id!=='player');
          if(finished) {
            const old=c.completions[e.id]||0;
            if(out){
              // Fuera en semifinal, sin opción de cobrar una plaza superior.
              rank=position;
            } else rank=standing;
            credits=e.prizes[rank-1];
            xp+=cup?40:out?60:160;
            c.completions[e.id]=plus(old,1);
            c.bestPositions??={};
            c.bestPositions[e.id]=Math.min(c.bestPositions[e.id]??rank,rank);
            c.slots[e.kind]=null;
            if(cup && !old)gift=e;
          }
        }
      } else if(a.kind==='quick') {
        credits=recovery(s,position); finished=true;
      } else {
        const d=c.daily;
        check(d?.day===a.day&&!d.finished.includes(a.eventId),'Diaria liquidada o caducada');
        d.finished.push(a.eventId);
        if(d.finished.length%5===0)pack=awardPack(s,a.day,d.finished.length/5);
        if(a.clockKey){
          c.trials??={};
          const prior=c.trials[a.clockKey];
          if(!prior||result.time<prior.time)c.trials[a.clockKey]={trackId:a.trackId,vehicleId:a.vehicleId,time:result.time};
        }
        finished=true;
        credits=a.kind==='clock'?50:position===1?100:60;
      }
      adapt(s,position,a.count);
      s.credits=plus(s.credits,credits);
      s.xp=plus(s.xp,xp);
      c.attempt=null;
      const stats=s.stats??={};
      stats.laps=plus(stats.laps??0,a.laps);
      if(a.count>1){
        stats.races=plus(stats.races??0,1);
        stats.wins=plus(stats.wins??0,Number(position===1));
        stats.podiums=plus(stats.podiums??0,Number(a.count===2?position===1:position<=3));
      }
      const sample={id:a.id,eventId:a.eventId,trackId:a.trackId,vehicleId:a.vehicleId,
        kind:a.kind,time:result.time,position:a.count>1?position:null,rank,
        loan:a.loan,day:a.day??this.#today(),xp,credits};
      if(pack)sample.packId=pack.id;
      if(result.times&&run)sample.rows=(a.count===1?['player']:result.order).map(id=>({id,seconds:result.times[id]}));
      c.history=[...(c.history??[]).slice(-49),sample];
      let prize=null;
      if(gift){
        const {estado,recibo}=topUp(s,gift,this.#garage);
        Object.assign(s,estado);
        prize=recibo;
      }
      // La cuota ya se descontó en enroll(). El neto se informa, nunca se suma otra vez.
      const balance=finished&&run?.kind==='cup'?{entry:run.entryPaid,net:credits-run.entryPaid}:{};
      return {id:a.id,eventId:a.eventId,position,rank,credits,xp,qualified,finished,prize,pack,
        ...balance,balanceAfter:s.credits,unranked:true};
    });
  }
}
