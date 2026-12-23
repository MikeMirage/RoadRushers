// Server-only job. Deliberately separate from registration, the game bundle and the newsletter.
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {messages} from '../../docs/prl-mail/messages.mjs';

export async function welcome(env,request=fetch){
  const {PRL_ALPHA_START:starts,PRL_ALPHA_END:ends,SUPABASE_SERVICE_ROLE_KEY:service,BREVO_API_KEY:brevo}=env;
  if(env.PRL_WELCOME!=='enabled')return 'disabled';
  if(!service||!brevo||!(Date.parse(starts)<Date.parse(ends)))throw Error('Missing welcome settings');
  const htmlContent=await readFile(new URL('../../docs/prl-mail/en/alpha.html',import.meta.url),'utf8');
  const rpc=async(name,args)=>{
    const res=await request('https://jaqltekqxrffsjiknxkc.supabase.co/rest/v1/rpc/prl_'+name+'_welcome',{
      method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},
      body:JSON.stringify(args),signal:AbortSignal.timeout(10000),redirect:'error'
    });
    if(!res.ok)throw Error('Welcome ledger unavailable');
    return res;
  };
  const [pilot]=await (await rpc('claim',{starts,ends})).json();
  if(!pilot)return 'empty';
  let accepted=false;
  try{
    const m=messages.find(x=>x.id==='alpha');
    const res=await request('https://api.brevo.com/v3/smtp/email',{
      method:'POST',headers:{'api-key':brevo,'Content-Type':'application/json'},
      body:JSON.stringify({sender:{name:'Pocket Racing League',email:'accounts@pocketracingleague.com'},
        to:[{email:pilot.destination}],replyTo:{email:'support@pocketracingleague.com'},
        subject:m.subject,htmlContent,textContent:[m.title,m.body,'The Founders Edition',m.gift,m.url,m.note,'support@pocketracingleague.com'].join('\n\n')}),
      signal:AbortSignal.timeout(10000),redirect:'error'
    });
    accepted=res.ok&&Boolean((await res.json()).messageId);
  }finally{
    // On an ambiguous response, require review instead of risking a second welcome.
    await rpc('finish',{pilot_id:pilot.pilot_id,accepted});
  }
  return accepted?'accepted':'review';
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{
    const state=await welcome(process.env);
    console.log(state);
    if(state==='review')process.exitCode=1;
  }catch{console.error('Check welcome ledger before retrying');process.exitCode=1;}
}
