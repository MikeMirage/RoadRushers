// Explicit export boundary. Auth, cheats, telemetry, browser preferences and
// large replay buffers never travel in a game save.
const leagueKey='prl.league.v2';
const keys=new Set([leagueKey,'roadrushers.results.v1','roadrushers.time-attack.v1',
 'prl.driver.livery.v1','prl.driver.uniform.v1','prl.garage.favorites.v1','roadrushers.customization.v1']);
const shared=k=>keys.has(k)||/^(prl\.libre\.times\.v1\.|prl\.p2\.garage\.1\.)[\w.-]{1,125}$/.test(k);
// Guest competition state and driver choices must not seed an authenticated profile.
// These stay on this device. Internal beta keys never pass through to another account.
const deviceKeys=new Set(['roadrushers.competition.v1','prl.driver.debut.deferred.v1',
 'prl.garage.collapsed.v1','prl.cinema.v1']);
const privateLocal=k=>shared(k)||deviceKeys.has(k)||k.startsWith('prl.beta.')||/^(roadrushers\.(career|ghost|v3|time-attack)|prl\.league\.)/.test(k);
const entries=s=>Array.from({length:s.length},(_,i)=>s.key(i));
export function snapshot(store){
 return portableSave(Object.fromEntries(entries(store).filter(shared).map(k=>[k,store.getItem(k)])));
}
// Serialize the exact revision read before the request, even with multiple tabs.
export function portableSave(source){
 const values={};
 for(const [k,value] of Object.entries(source)){
  if(!shared(k))continue;
  if(k===leagueKey){
   const profile=JSON.parse(value);
   if(profile.version!==2||profile.testBalance!=null||profile.testAccess)throw Error('Partida no compatible');
   delete profile.telemetry;
   delete profile.pending;
   values[k]=JSON.stringify(profile);
  }else if(typeof value==='string')values[k]=value;
 }
 return {version:1,values};
}
export function unpack(data){
 if(data?.version!==1||!data.values||Array.isArray(data.values)||typeof data.values!=='object'||
   Object.entries(data.values).some(([k,v])=>!shared(k)||typeof v!=='string'))throw Error('Partida incompatible');
 if(leagueKey in data.values&&JSON.parse(data.values[leagueKey])?.version!==2)throw Error('Perfil incompatible');
 return data.values;
}
export function pilotStore(local,uid,changed){
 const prefix='prl.beta.pilot.'+uid+'.',key=prefix+'save';
 const read=()=>JSON.parse(local.getItem(key)||'null');
 const names=()=>[...Object.keys(read()?.values||{}),...entries(local).filter(k=>k.startsWith(prefix+'local.')).map(k=>k.slice(prefix.length+6))];
 function write(k,v){
  if(!privateLocal(k))return v===null?local.removeItem(k):local.setItem(k,v);
  if(!shared(k))return v===null?local.removeItem(prefix+'local.'+k):local.setItem(prefix+'local.'+k,v);
  const state=read();
  if(!state)throw Error('Perfil cerrado');
  if((state.values[k]??null)===v)return;
  if(v===null)delete state.values[k];else state.values[k]=v;
  state.seq++;
  state.dirty=true;
  local.setItem(key,JSON.stringify(state));
  changed();
 }
 return {
  read,
  markDirty(){const state=read();state.dirty=true;state.seq++;local.setItem(key,JSON.stringify(state));},
  restore(data,revision){
   local.setItem(key,JSON.stringify({values:unpack(data),revision,dirty:false,seq:0}));
  },
  acknowledge(sent,revision){
   const state=read();
   if(!state||state.revision!==sent.revision)return;
   state.revision=revision;
   state.dirty=state.seq!==sent.seq;
   local.setItem(key,JSON.stringify(state));
  },
  get length(){return names().length;},key:i=>names()[i]??null,
  getItem:k=>shared(k)?read()?.values[k]??null:local.getItem(privateLocal(k)?prefix+'local.'+k:k),
  setItem:(k,v)=>write(k,String(v)),removeItem:k=>write(k,null)
 };
}
