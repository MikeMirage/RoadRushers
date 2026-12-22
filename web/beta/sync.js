import {pilotStore,snapshot} from './save.js';
export const profileKey='prl.league.v2';
export const nickname=data=>String(JSON.parse(data.values[profileKey]||'{}').name||'Piloto')
  .replace(/[<>@\x00-\x1f\x7f]/g,'').trim().slice(0,20).replace(/^.{0,1}$/u,'Piloto');
export function syncPilot(local,id,rpc,notify){
  const key='prl.beta.pilot.'+id+'.times';
  const queue=()=>JSON.parse(local.getItem(key)||'{}');
  let timer,inflight,conflict=false;
  function schedule(){
    clearTimeout(timer);
    timer=setTimeout(flush,650);
    notify('Pendiente');
  }
  const store=pilotStore(local,id,schedule);
  store.recordPractice=(track,{id:car,time})=>{
    if(!/^[a-zA-Z0-9_-]{1,96}$/.test(track)||!Number.isFinite(time)||time<1)return;
    const pending=queue(),ms=Math.round(time*1000);
    if(!(pending[track]?.ms<=ms)){
      pending[track]={ms,car};
      local.setItem(key,JSON.stringify(pending));
      schedule();
    }
  };
  async function pull(){
    const [remote]=await rpc('prl_load');
    const cached=store.read();
    if(cached?.dirty&&cached.revision!==(remote?.revision??0)){
      conflict=true;
      notify('Dos partidas pendientes');
      return;
    }
    if(remote&&(!cached||remote.revision>cached.revision))store.restore(remote.snapshot,remote.revision);
    if(!remote&&!cached)return false;
    return true;
  }
  async function push(){
    while(store.read()?.dirty&&!conflict){
      const sent=store.read(),progress=snapshot(store);
      const revision=await rpc('prl_save',{expected:sent.revision,alias_name:nickname(progress),progress});
      store.acknowledge(sent,revision);
    }
    if(conflict)return false;
    for(const [track,{ms,car}] of Object.entries(queue())){
      await rpc('prl_free_submit',{track_id:track,model:car,millis:ms});
      const latest=queue();
      if(latest[track]?.ms===ms){delete latest[track];local.setItem(key,JSON.stringify(latest));}
    }
    if(store.read()?.dirty||Object.keys(queue()).length)schedule();
    else notify('Sincronizado');
    return true;
  }
  function flush(){
    if(!inflight)inflight=push().catch(error=>{
      if(error.message==='save_conflict')conflict=true;
      notify(conflict?'Dos partidas pendientes':error.code==='23514'?'Revisa el tamaño de la partida':'Guardado local · Reintentar');
      return false;
    }).finally(()=>{inflight=null;});
    return inflight;
  }
  async function recover(){
    const [remote]=await rpc('prl_load');
    if(!remote)throw Error('missing');
    local.setItem(key+'.backup',JSON.stringify(store.read()));
    store.restore(remote.snapshot,remote.revision);
  }
  return {store,pull,flush,recover,get conflict(){return conflict;},
    board:track_id=>rpc('prl_free_board',{track_id})};
}
