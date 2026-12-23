import {createClient} from '@supabase/supabase-js';
const url='https://jaqltekqxrffsjiknxkc.supabase.co';
const key='sb_publishable_zv7PbTeJn1OSJUc5scv2DA_GioffM06';
export const {auth}=createClient(url,key,{auth:{detectSessionInUrl:false,storageKey:'prl.beta.auth'}});
// Bind requests to one pilot even if a different tab switches accounts.
export function database(id){
  const client=createClient(url,key,{accessToken:async()=>{
    const {data:{session}}=await auth.getSession();
    if(session?.user.id!==id)throw Error('session');
    return session.access_token;
  }});
  return async(name,args={})=>{
    const {data,error}=await client.rpc(name,args).abortSignal(AbortSignal.timeout(10000));
    if(error)throw error;
    return data;
  };
}

// A reset link or a password check must never replace the pilot playing on this device.
export function temporaryAuth(){
  return createClient(url,key,{auth:{
    persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,
    storageKey:'prl.password.'+crypto.randomUUID()
  }}).auth;
}
