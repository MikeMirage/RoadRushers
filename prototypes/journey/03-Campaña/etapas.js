// Incrustable como script clásico. Datos sintéticos, sin red, reloj ni escritura de partida.
globalThis.PRLEtapas=(()=>{
  'use strict';
  const pts=[12,9,7,5];
  const names={'rival-0':'NOVA.7','rival-1':'Mika','rival-2':'HACHI',player:'Tú'};
  const pilots=Object.keys(names);
  // Segundos de referencia del Silver S15 de serie en el banco de conducción.
  const base={
    'brasil-costa':181.625,'sahara-macizo':59.289,'norway-cascade':209.625,
    'sweden-skog':147.527,'fuji-pass':140.908,'iceland-valle':154.342,'mallorca-palma':115.829,
    'world-sahara':23.303,'sahara-palmeral':37.919,'world-norway':24.387,'norway-sunrise':234.275,
    'fuji-lake':94.325,'iceland-arenas':158.467,'iceland-aurora':207.617,'mallorca-formentor':219.217,
    'brasil-lama':74.142,'brasil-quedas':138.017,'sahara-cumbre':252.583,'norway-eight':84.763,
    'sweden-mill':45.357,'fuji-train':48.523,'iceland-lava':129.21,'mallorca-tramuntana':196.433
  };
  const ms=t=>Math.round(t*1000);
  const valid=t=>Number.isFinite(t)&&t>=.001&&t<=86400;
  const guard=(ok,message)=>{if(!ok)throw Error(message)};
  const player=rows=>rows.find(r=>r.isPlayer);
  const cup=e=>e.k==='copas';
  const token=(e,r)=>[e.k,e.i,r.entryId??'demo',r.leg,r.history.length].join('-');
  const label=(e,i)=>cup(e)?'Manga '+(i+1):['Corte','Semifinal','Final'][i];
  const row=(id,status)=>({id,name:names[id],isPlayer:id==='player',position:null,seconds:null,points:null,status});
  function field(e,r){
    if(cup(e)||r.leg===1)return pilots.slice();
    if(r.leg===0)return ['player'];
    return r.history.find(h=>h.leg===1).rows.slice(0,2).map(p=>p.id);
  }
  function standings(e,r){
    const last=r.history.at(-1);
    if(!cup(e)){
      if(!last)return [row('player','Pendiente')];
      if(last.leg===0){
        if(!last.passed)return last.rows.map(p=>({...p}));
        return pilots.map(id=>id==='player'?{...last.rows[0]}:row(id,'En parrilla'));
      }
      const rows=last.rows.map(p=>({...p}));
      if(last.leg===2)rows.push(...r.history.find(h=>h.leg===1).rows.slice(2).map(p=>({...p})));
      return rows;
    }
    const totals=pilots.map(id=>{
      const all=r.history.map(h=>h.rows.find(p=>p.id===id));
      return {...row(id,last?'En curso':'En parrilla'),points:all.reduce((n,p)=>n+p.points,0),
        seconds:last?all.reduce((n,p)=>n+ms(p.seconds),0)/1000:null,
        lastPosition:all.at(-1)?.position??null};
    });
    if(!last)return totals;
    totals.sort((a,b)=>b.points-a.points||a.seconds-b.seconds||a.lastPosition-b.lastPosition);
    return totals.map((p,i)=>({...p,position:i+1,status:r.finished?(i?'Finalizado':'Campeón'):'En curso'}));
  }

  // El piloto elige su puesto. Se alterna qué rival lidera sin cambiar identidades.
  // Los tiempos externos opcionales reemplazan al ensayo completo de esa manga.
  function simulate(e,r,outcome){
    if(Array.isArray(outcome?.rows))return outcome.rows;
    if(!cup(e)&&r.leg===0){
      guard([undefined,'','pass','fail','win'].includes(outcome)||valid(outcome?.seconds),'Indica pass, fail o el tiempo de corte');
      return [{id:'player',seconds:outcome?.seconds??(e.cut+(outcome==='fail'?3:-2))}];
    }
    const ids=field(e,r).filter(id=>id!=='player');
    const pos=[undefined,'','win'].includes(outcome)?1:outcome==='out'?3:Number(outcome);
    guard(Number.isInteger(pos)&&pos>=1&&pos<=ids.length+1,'Puesto imposible en esta manga');
    const shift=(e.i+r.leg)%ids.length;
    const order=ids.slice(shift).concat(ids.slice(0,shift));
    order.splice(pos-1,0,'player');
    const seconds=base[e.tracks[r.leg]];
    guard(valid(seconds),'Tramo sin tiempo de referencia');
    return order.map((id,j)=>({id,seconds:ms(seconds*[1,1.045,1.088,1.137][j])/1000}));
  }
  function add(e,r,times,restored=false){
    guard(!r.finished,'La inscripción ya ha terminado');
    const ids=field(e,r),leg=r.leg,cut=!cup(e)&&leg===0,semi=!cup(e)&&leg===1;
    guard(Array.isArray(times)&&times.length===ids.length&&ids.every(id=>times.some(p=>p?.id===id))
      &&times.every(p=>valid(p.seconds)),'Tiempos o pilotos de la manga incompletos');
    const sorted=times.slice().sort((a,b)=>ms(a.seconds)-ms(b.seconds));
    const passed=cut?ms(sorted[0].seconds)<=ms(e.cut):null;
    const rows=sorted.map(({id,seconds},i)=>{
      const status=cup(e)?'En meta':cut?(passed?'Clasificado':'Reintentar'):
        semi?(i<2?'Finalista':'Eliminado'):(i?'Subcampeón':'Campeón');
      return {...row(id,status),position:cut?null:i+1,points:cup(e)?pts[i]:null,seconds:ms(seconds)/1000};
    });
    const round={leg,trackId:e.tracks[leg],name:label(e,leg),token:token(e,r),passed,rows,restored};
    r.history.push(round);
    if(cup(e))r.points+=player(rows).points;
    if(!cut||passed)r.leg++;
    r.finished=r.leg===e.tracks.length||semi&&player(rows).position>2;
    return round;
  }
  // Los antiguos ejemplos de UI guardaban únicamente etapa y suma de puntos.
  // Solo reconstruimos resultados posibles en la demo. Se marcan como tales.
  function legacyPlaces(n,total){
    if(!Number.isSafeInteger(total))return null;
    if(!n)return total===0?[]:null;
    if(total<n*5||total>n*12)return null;
    for(let i=0;i<pts.length;i++){
      const rest=legacyPlaces(n-1,total-pts[i]);
      if(rest)return [i+1,...rest];
    }
    return null;
  }
  function hydrate(e,source){
    guard((e?.k==='copas'||e?.k==='torneos')&&Number.isInteger(e.i)&&e.i>=0&&
      Array.isArray(e.tracks)&&e.tracks.length>0&&e.tracks.length<=12&&
      e.tracks.every(id=>typeof id==='string'&&id.length>0)&&
      (cup(e)||e.tracks.length===3&&valid(e.cut)),'Calendario de etapas inválido');
    const prev=source??{i:e.i,leg:0,points:0};
    guard(prev.i===e.i&&Number.isInteger(prev.leg)&&prev.leg>=0&&prev.leg<=e.tracks.length,
      'La plaza corresponde a otra competición o etapa');
    const r={...prev,history:[],points:cup(e)?0:null,leg:0,finished:false};
    guard(prev.history===undefined||Array.isArray(prev.history),'Historial de inscripción inválido');
    if(prev.history?.length){
      for(const h of prev.history){
        guard(h?.token===token(e,r)&&h.leg===r.leg&&h.trackId===e.tracks[r.leg],
          'Registro duplicado, fuera de orden o de otra inscripción');
        add(e,r,h.rows,h.restored===true);
      }
      guard(r.leg===prev.leg&&(!cup(e)||prev.points===r.points),'Historial y progreso no coinciden');
    }else if(prev.leg){
      const places=cup(e)?legacyPlaces(prev.leg,prev.points):['pass',1,1].slice(0,prev.leg);
      guard(places,'Los puntos no son posibles con estas mangas');
      for(const pos of places)add(e,r,simulate(e,r,pos),true);
    }
    return r;
  }
  function view(e,r,registered){
    const rows=standings(e,r),active=registered&&!r.finished;
    const stage=r.finished?r.history.at(-1).leg:r.leg;
    const rounds=e.tracks.map((trackId,i)=>{
      const past=r.history.filter(h=>h.leg===i),last=past.at(-1);
      const cut=!cup(e)&&i===0;
      const done=!!last&&(!cut||last.passed);
      return {trackId,name:label(e,i),status:done?'done':active&&stage===i?'current':'future',
        rows:last?.rows??[],target:cut?e.cut:null,
        attempts:cut?past.map(h=>({seconds:h.rows[0].seconds,passed:h.passed,token:h.token})):[],
        restored:!!last?.restored};
    });
    const champion=r.finished&&rounds.at(-1).status==='done'?rows[0]:null;
    return {k:e.k,i:e.i,active,stage,rounds,rows,champion,
      finished:r.finished,rank:r.finished?player(rows).position:null,token:active?token(e,r):null};
  }
  function vista(e,run){
    return view(e,hydrate(e,run),!!run);
  }
  function avanzar(e,run,outcome,expected){
    guard(run,'Es necesaria una inscripción activa');
    const r=hydrate(e,run);
    const prior=expected===undefined?null:r.history.find(h=>h.token===expected);
    if(!prior)guard(expected===undefined||expected===token(e,r),'La etapa o inscripción ha cambiado');
    if(!prior)guard(!r.finished,'La inscripción ya ha terminado');
    const round=prior??add(e,r,simulate(e,r,outcome));
    const vm=view(e,r,true);
    return {run:r,round,finished:r.finished,rank:vm.rank,duplicate:!!prior};
  }
  return Object.freeze({vista,avanzar});
})();
