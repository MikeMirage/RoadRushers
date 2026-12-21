/* Adaptación a la demo. El recibo se guarda con la carrera, nunca con una animación. */
const resultadosPRL=(()=>{
 const pendientes=()=>s.resultadosPendientes||[];
 const leer=id=>pendientes().find(p=>p.id===id);
 const intento=i=>[i,s.day,s.batch,s.raced].join('-');
 const guardar=()=>storage().setItem(key,JSON.stringify(s));
 const rango=()=>({...xpView(),title:rankInfo().title,xp:s.xp});
 const bloqueados=()=>Object.keys(series).flatMap(k=>series[k].map((_,i)=>event(k,i))).filter(blocked);
 const tela=crearResultadosPRL(pulsar,proxima);
 let trabajo=null;
 function crear(action,expected){
   const [op,a]=action.split(':');
   const e=op==='run'&&s[a]?event(a,s[a].i):null;
   const d=op==='complete'?daily(+a):null;
   return {op,e,d,expected,old:structuredClone(s),blocked:bloqueados(),rank:rango(),gift:e?cupGift(e):null,
     prev:{page,tab,viewFinal},committed:false};
 }
 // Foto de los puestos que se consiguieron en esta inscripción. El siguiente enlace sí se revalida.
 function calendario(r,e,run,round,gift){
   const vm=PRLEtapas.vista(e,run),cup=e.k==='copas',me=vm.rows.find(p=>p.isPlayer);
   const left=vm.rounds.length-run.leg,leader=vm.rows[0];
   const marks=vm.rounds.map((v,i)=>{
      const pilot=v.rows.find(x=>x.isPlayer);
      return {label:cup?'Manga '+(i+1):v.name,course:v.trackId,done:v.status==='done',place:pilot?.position||null,fail:v.attempts.at(-1)?.passed===false};
   });
   if(cup){
      const tied=vm.rows.filter(x=>x.points===me.points);
      if(tied.length>1){
        const ahead=tied[0].isPlayer,rival=tied[ahead?1:0];
        const ms=Math.abs(Math.round(me.seconds*1000)-Math.round(rival.seconds*1000));
        const edge=ms?(ms/1000).toFixed(3).replace('.',',')+' s':'';
        r.tie={points:me.points,opponent:rival.name,time:ms,position:me.position,
          reason:ms?(ahead?'Superas a '+rival.name+' por ':rival.name+' te supera por ')+edge:
            (ahead?'Mejor':'Peor')+' puesto en la última manga que '+rival.name};
      }
   }
   if(cup&&r.final){
      r.podium=vm.rows.slice(0,3).map(x=>({pos:x.position,points:x.points,player:x.isPlayer,name:x.name,seconds:x.seconds}));
      const next=e.i+1;
      if(series.copas[next]&&!completed('copas',next)&&!blocked(event('copas',next)))r.next={k:'vitrina',i:next};
      return;
   }
   if(!vm.active)return;
   const gap=cup?leader.points-me.points:0;
   if(cup){
     const diff=me.position===1?me.points-vm.rows[1].points:gap;
     const points=diff===1?'1 pt':diff+' pts';
     const margin=!diff?'Empate a puntos':me.position===1?'Ventaja de '+points:'A '+points+' del líder';
     r.note=me.position+'.º general · '+me.points+' pts · '+margin;
     if(r.tie)r.note=me.position+'.º general · Empate a '+me.points+' pts';
   }
   r.next={k:e.k,i:e.i,stage:vm.stage,token:vm.token};
   r.progress={kind:e.k,marks,done:run.leg,current:round.leg,remaining:left,prize:e.cr,minimum:Math.round(e.fee*.5),
      gift:gift?{id:gift.id,count:gift.count,owned:gift.owned}:null,canWin:!cup||gap<=7*left};
 }
 function calendarioDiario(r,d){
   const old=s.hitosDiarios;
   if(!old||old.day!==s.day||old.batch!==s.batch)s.hitosDiarios={day:s.day,batch:s.batch,marks:{}};
   const memo=s.hitosDiarios.marks;
   memo[d.i]={place:r.rank,time:d.kind==='clock'?clock(times[d.course]-2):null};
   const remaining=[0,1,2,3,4].filter(i=>!s.dones.includes(i));
   if(!remaining.length)return;
   const marks=[...s.dones,...remaining].map(i=>{
     const item=daily(i),achieved=s.dones.includes(i);
     // La demo antigua solo guardaba el orden. Sin marca verificable se muestra la casilla completada.
     const prev=achieved?s.history.find(row=>row.day===s.day&&row.course===item.course&&row.label.includes('Diarias')):null;
     const oldPlace=prev&&/^([1-4])\.º$/.test(prev.result)?parseInt(prev.result):null;
     const oldTime=prev&&/^\d+:\d\d$/.test(prev.result)?prev.result:null;
     return {label:item.kind==='duel'?'Duelo':item.title,done:achieved,course:item.course,place:memo[i]?.place??oldPlace,time:memo[i]?.time??oldTime};
   });
   const offer=pdOffer('small');
   r.next={k:'diarias',day:s.day,batch:s.batch,i:remaining[0]};
   r.progress={kind:'diarias',marks,done:s.dones.length,current:s.dones.length-1,remaining:remaining.length,pack:offer.id,amount:offer.models*offer.each};
 }
 function proxima(r){
   const n=r.next;
   if(!n)return null;
   if(n.k==='vitrina'){
     const e=event('copas',n.i);
     if(s.copas||blocked(e)||completed(e.k,e.i))return null;
     return {...n,label:'Siguiente copa · '+e.tracks.length+' mangas',text:e.title,art:e.crest,cta:'Ver '+e.title};
   }
   if(n.k==='diarias'){
     if(s.day!==n.day||s.batch!==n.batch||s.dones.includes(n.i))return null;
     const d=daily(n.i);
     return {...n,label:'Diaria '+(s.dones.length+1)+' / 5 · '+d.title,text:names[d.course],art:d.course,cta:'Ver próxima prueba'};
   }
   const run=s[n.k];
   if(!run||run.i!==n.i||run.leg!==n.stage)return null;
   const e=event(n.k,n.i),vm=PRLEtapas.vista(e,run);
   if(!vm.active||vm.token!==n.token)return null;
   const stage=vm.rounds[n.stage],cup=n.k==='copas',last=n.stage===vm.rounds.length-1;
   const label=(last?'Final':stage.name)+' · Etapa '+(n.stage+1)+' / '+vm.rounds.length;
   const cta=last?'Ver la final':cup?'Ver próxima manga':n.stage?'Ver semifinal':'Ver el corte';
   return {...n,label,text:names[stage.trackId],art:stage.trackId,cta};
 }
 function mostrarProxima(n){
   if(n.k==='vitrina'){idx.copas=n.i;go('copas');return}
   go(n.k);
   if(n.k==='diarias')dailySheet(n.i);
   else stageDetail(n.stage);
 }
 function resumen(r,t){
   const {e,d,old}=t;
   if(e){
     const f=r.final?s.finishes[0]:null,run=f?.run||s[e.k],round=run.history.at(-1),me=round.rows.find(v=>v.isPlayer);
     const cup=e.k==='copas',cut=round.passed!==null,pos=me.position,semi=!cup&&round.leg===1;
     const rank=f?.rank||pos,win=rank===1,eliminado=semi&&!!f;
     Object.assign(r,{event:e.title,phase:round.name+(f&&cup?' · General':''),course:round.trackId,crest:e.crest,
        route:f?eventSerialKey(f.id):e.k,rank,win,stamp:precise(me.seconds),total:round.rows.length,
        title:win?'¡Victoria!':eliminado?'Eliminado':semi?'¡Finalista!':rank===2?'Segundo puesto':rank===3?'Tercer puesto':'Cuarto puesto'});
     calendario(r,e,run,round,t.gift);
     if(cut){
        Object.assign(r,{win:round.passed,rank:null,title:round.passed?'¡Clasificado!':'Fuera del corte',
          note:round.passed?'Pasas a la semifinal':'Reintento gratis · Conservas tu plaza',
          compare:'Corte '+precise(e.cut),gap:round.passed?'Objetivo superado':(40-r.xp)+' XP menos'});
     }else if(f){
        r.total=4;
        r.note=cup?pos+'.º de manga · +'+me.points+' pts · '+run.points+' en total':eliminado?'Fuera de la final':win?'Campeón del torneo':'Subcampeón del torneo';
        if(cup&&r.tie){
           r.phase=round.name+' · '+pos+'.º · +'+me.points+' pts';
           r.note='Empate a '+r.tie.points+' pts · '+(r.tie.time?'Tiempo total':'Última manga');
        }
        r.compare=(eliminado?'1.º':cup?'1.º de la copa':'1.º del torneo')+' · '+e.cr+' CR';
        const faltan=e.cr-r.cr;
        r.gap=win?'Premio máximo':eliminado?faltan+' CR y '+(e.xp-40-r.xp)+' XP menos':faltan+' CR menos';
        if(t.gift){
           r.cards.push({id:t.gift.id,qty:t.gift.count,owned:t.gift.owned,from:t.gift.balance,required:t.gift.requirement,now:cardsFor(t.gift.id)});
        }
     }else if(cup){
        r.points=me.points;r.compare='1.º de manga · 12 pts';
        r.gap=win?'Puntuación máxima':(12-me.points)+' pts menos';
     }else{
        r.note='Pasas al duelo final';r.compare='1.º y 2.º a la final';r.gap='Mismo premio';
     }
   }else{
     const crono=d?.kind==='clock',rank=d?crono?null:d.kind==='duel'?2:3:4;
     const best=d?old.records[d.course]:null,elapsed=crono?times[d.course]-2:null;
     const nueva=crono&&(!best||elapsed<best);
     Object.assign(r,{event:d?'Diarias · '+d.title:'Carrera libre',phase:d?'Tanda '+old.batch+' · '+s.dones.length+' / 5':'Sin inscripción',
       course:d?.course||'world-sahara',crest:crono?'chrono':'',route:d?'diarias':'inicio',rank,win:!!nueva,
       title:crono?(nueva?(best?'¡Nuevo récord!':'Primera marca'):'Crono completado'):rank===2?'Duelo perdido':rank===3?'Tercer puesto':'Cuarto puesto',
       stamp:crono?precise(elapsed):'',total:d?d.grid.length:0,
       note:crono?(best?'Marca anterior · '+precise(best):'Tu primer tiempo en esta pista'):d?'Diaria completada':'Créditos de recuperación',
       compare:crono?'Contrarreloj individual':'Premio por terminar',gap:crono?'Sin rival':'Igual que el 1.º'});
     if(d){
       calendarioDiario(r,d);
       const pack=s.envelopes.find(x=>x.id==='daily-'+old.day+'-pack-'+old.batch&&!old.envelopes?.some(p=>p.id===x.id));
       if(pack){const offer=pdOffer(pack.type||'small');r.pack={id:pack.id,type:offer.id,count:offer.models*offer.each}}
     }
   }
   r.modelos=s.owned.filter(id=>!old.owned.includes(id));
 }
 function liquidar({cr,xp,cards=0,timed=false,final=false}){
   const t=trabajo;
   if(!t||t.committed)return;
   s.cr+=cr;s.xp+=xp;s.cards+=cards;s.raced++;
   if(!timed&&(cr||xp||cards))s.paseCarreras++;
   s.secuenciaResultado=(s.secuenciaResultado||0)+1;
   const r={id:s.secuenciaResultado,paso:'resultado',pausa:false,cr,xp,final,cards:[],from:t.old.cr,to:s.cr,
     before:t.rank,after:rango(),opens:t.blocked.filter(e=>!blocked(e)).map(({title,k,i,crest})=>({title,k,i,crest}))};
   if(cards)r.cards.push({id:'s15',qty:cards,owned:true,now:s.cards});
   resumen(r,t);
   (s.resultadosPendientes??=[]).unshift(r);
   guardar();t.committed=true;
   hide();if(r.final&&location.hash!=='#'+navKey())location.hash=navKey();
   render(true);tela.ver(r);
 }
 function abrir(r){
   if(!r.pack||r.pack.abierto||r.pack.guardado)return;
   const pack=pdOffer(r.pack.type),pool=pdQuote(pack).pool;
   const item=s.envelopes.find(x=>x.id===r.pack.id);
   if(item?.opened){r.pack.abierto=true;return}
   if(!item||pool.length<pack.models){r.pack.guardado=true;return}
   const result=cycle.open(s,item.id,pool,pack.each);
   if(!result){r.pack.guardado=true;return}
   for(const id of result.cars){
      const owned=s.owned.includes(id),from=cardsFor(id);
      pdCards(id,result.qty);
      const got=!owned&&s.owned.includes(id);
      if(got)r.modelos.push(id);
      r.cards.push({id,qty:result.qty,owned,from,now:cardsFor(id),required:models[id].cards,sobre:true});
   }
   r.pack.abierto=true;
 }
 function pulsar(id,accion){
   const r=leer(id);
   if(!r)return;
   const before=structuredClone(s);
   let destino=null;
   try{
     if(accion==='inicio'){r.pausa=true;destino='inicio'}
     else if(accion==='reanudar')r.pausa=false;
     else{
       abrir(r);
       const etapas=['resultado'];
       if(r.cr||r.cards.length||r.pack)etapas.push('premios');
       r.modelos.forEach((_,i)=>etapas.push('coche-'+i));
       etapas.push('xp');
       const siguiente=etapas[etapas.indexOf(r.paso)+1];
       if(accion==='saltar'||!siguiente){
         s.resultadosPendientes=pendientes().filter(x=>x.id!==id);
         destino=r.route;
       }else r.paso=siguiente;
     }
     guardar();
   }catch(err){s=before;tela.error();return}
   if(destino){
     tela.cerrar();
     const n=accion==='siguiente'&&r.paso==='xp'?proxima(r):null;
     if(n)mostrarProxima(n);else go(destino);
   }else{
     hide();render(true);tela.ver(r);
   }
 }
 function inicio(){
   if(page!=='inicio'||!pendientes().length)return;
   const r=pendientes()[0];
   const etiqueta=pendientes().length>1?pendientes().length+' resultados pendientes':'Continuar resultado';
   main.insertAdjacentHTML('afterbegin',btn('resumen:'+r.id,icon('flag',28)+'<span><small>'+etiqueta+'</small><b>'+clipText(r.event)+' · '+clipText(r.phase)+'</b></span>'+arrow(),'prl-pendiente'));
 }
 function accion(action,expected){
   const [op,id]=action.split(':');
   if(op==='resumen')return pulsar(+id,'reanudar');
   if(op==='pack'){
     const r=pendientes().find(x=>x.pack?.id===id&&!x.pack.guardado&&!x.pack.abierto);
     if(r)return pulsar(r.id,'reanudar');
   }
   if(!['run','complete','recover'].includes(op))return accionSinResultado(action,expected);
   if(trabajo||tela.abierto())return;
   if(op==='complete'&&(!/^[0-4]$/.test(id)||expected!==intento(id)))return;
   if(op==='recover'&&expected!==intento('free'))return;
   const t=crear(action,expected);trabajo=t;
   try{
     return accionSinResultado(action,expected);
   }catch(error){
     if(!t.committed){
       s=t.old;page=t.prev.page;tab=t.prev.tab;viewFinal=t.prev.viewFinal;
       show('Resultado sin guardar','<p>La partida conserva el estado anterior. Reintenta cuando haya espacio disponible.</p>'+btn('close','Volver','go'),'Demo');
     }else{hide();render();toast('Resultado guardado. Puedes retomarlo en Inicio.')}
     console.error(error);
   }finally{trabajo=null}
 }
 queueMicrotask(()=>{const r=pendientes().find(x=>!x.pausa);if(r){hide();tela.ver(r)}});
 return {accion,liquidar,inicio,intento};
})();
