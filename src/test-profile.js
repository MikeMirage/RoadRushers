// The test driver is tab-local. Read through to the original save until
// a value is changed, including workshop kit, paint, ghost and profile keys.
const prefix='prl.cheats.v1/';
const flag=prefix+'active';
let current;
export function profileStorage(){return current??globalThis.localStorage;}
export function testStorage(source,session){
  const path=k=>prefix+'save/'+k;
  return {
    testMode:true,
    getItem(k){
      const value=session.getItem(path(k));
      return value===null?source?.getItem(k)??null:JSON.parse(value);
    },
    setItem(k,v){session.setItem(path(k),JSON.stringify(String(v)));},
    removeItem(k){session.setItem(path(k),'null');}
  };
}
export function selectProfile(source,session){
  if(session?.getItem(flag)==='1')current=testStorage(source,session);
  else current=undefined;
  return current??source;
}
export function beginTest(source,session,key,state){
  const storage=testStorage(source,session);
  storage.setItem(key,JSON.stringify(state));
  session.setItem(flag,'1');
}
export function endTest(session){
  for(let i=session.length-1;i>=0;i--){
    const key=session.key(i);
    if(key?.startsWith(prefix))session.removeItem(key);
  }
}
