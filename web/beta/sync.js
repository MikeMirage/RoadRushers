import {pilotStore,portableSave} from './save.js';
export const profileKey='prl.league.v2';
export const nickname=data=>String(JSON.parse(data.values[profileKey]||'{}').name||'Piloto')
  .replace(/[<>@\x00-\x1f\x7f]/g,'').trim().slice(0,20).replace(/^.{0,1}$/u,'Piloto');

// PostgreSQL JSONB can reorder the save keys. Each individual value is a string.
function sameSave(remote,progress){
  const copy=remote?.snapshot;
  return copy?.version===progress.version&&copy.values&&
    Object.keys(copy.values).length===Object.keys(progress.values).length&&
    Object.entries(progress.values).every(([k,v])=>copy.values[k]===v);
}
export function syncPilot(local,id,rpc,notify){
  const key='prl.beta.pilot.'+id+'.times';
  const queue=()=>JSON.parse(local.getItem(key)||'{}');
  let timer,inflight,conflict=false,unverified=false;
  function schedule(){
    if(conflict)return;
    clearTimeout(timer);
    timer=setTimeout(flush,650);
    notify('Pendiente');
  }
  const store=pilotStore(local,id,schedule);
  store.recordPractice=(track,{id:car,time})=>{
    if(!/^[a-zA-Z0-9_-]{1,96}$/.test(track)||!Number.isFinite(time)||time<1||time>86400||
      typeof car!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(car))return;
    try{
      const pending=queue(),ms=Math.round(time*1000);
      if(!(pending[track]?.ms<=ms)){
        pending[track]={ms,car};
        local.setItem(key,JSON.stringify(pending));
        schedule();
      }
    }catch{notify('No se pudo guardar el tiempo');}
  };
  async function pull(startup=true){
    unverified=true;
    const [remote]=await rpc('prl_load');
    const cached=store.read();
    if(remote&&(!cached||startup&&!cached.dirty&&remote.revision>cached.revision)){
      store.restore(remote.snapshot,remote.revision);
    }else if(cached&&cached.revision!==(remote?.revision??0)){
      // A server commit can outlive a lost response. Never replace a live game on retry.
      if(remote?.revision>cached.revision&&sameSave(remote,portableSave(cached.values))){
        store.acknowledge(cached,remote.revision);
      }else{
        conflict=true;
        notify('Dos partidas pendientes');
      }
    }
    unverified=false;
    return !!(remote||cached);
  }
  async function push(){
    if(unverified&&!conflict)await pull(false);
    while(!conflict){
      const sent=store.read();
      if(sent?.dirty){
        const progress=portableSave(sent.values);
        let revision;
        try{
          revision=await rpc('prl_save',{expected:sent.revision,alias_name:nickname(progress),progress});
        }catch(error){
          if(error.message!=='save_conflict')throw error;
          // Another tab (or our last timed-out request) may have already saved this revision.
          const [remote]=await rpc('prl_load');
          if(!(remote?.revision>sent.revision&&sameSave(remote,progress)))throw error;
          revision=remote.revision;
        }
        store.acknowledge(sent,revision);
        continue;
      }
      // Drain work added while awaiting a result before logout can report success.
      const next=Object.entries(queue())[0];
      if(!next){notify('Sincronizado');return true;}
      const [track,{ms,car}]=next;
      await rpc('prl_free_submit',{track_id:track,model:car,millis:ms});
      const latest=queue();
      if(latest[track]?.ms===ms&&latest[track].car===car){
        delete latest[track];
        local.setItem(key,JSON.stringify(latest));
      }
    }
    return false;
  }
  function flush(){
    // A logout can follow an already-resolved auto-save before its finally runs.
    if(inflight)return inflight.then(ok=>ok?flush():false);
    clearTimeout(timer);
    inflight=push().catch(error=>{
      if(error.message==='save_conflict')conflict=true;
      notify(conflict?'Dos partidas pendientes':error.code==='23514'?'Revisa el tamaño de la partida':'Guardado local · Reintentar');
      return false;
    }).finally(()=>{inflight=null;});
    return inflight;
  }
  async function recover(){
    const before=store.read();
    const [remote]=await rpc('prl_load');
    if(!remote)throw Error('missing');
    const current=store.read();
    if(current?.revision!==before?.revision||current?.seq!==before?.seq)throw Error('save_conflict');
    local.setItem(key+'.backup',JSON.stringify(current));
    store.restore(remote.snapshot,remote.revision);
    conflict=unverified=false;
    notify('Sincronizado');
  }
  return {store,pull,flush,recover,get conflict(){return conflict;},
    board:track_id=>rpc('prl_free_board',{track_id})};
}
