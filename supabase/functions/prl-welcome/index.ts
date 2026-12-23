import nodemailer from "npm:nodemailer@11.1.0"
import html from "./alpha.json" with {type:"json"}
// Private scheduler. No recipient or template can be provided by the caller.
Deno.serve(async req => {
  const deny = () => new Response(null,{status:403})
  const token = req.headers.get('x-prl-ticket')
  if (req.method !== 'POST' || !token || !/^[a-f0-9-]{36}$/.test(token)) return deny()
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const user=Deno.env.get('BREVO_SMTP_USER'), pass=Deno.env.get('BREVO_SMTP_PASS')
  const rpc = async (fn:string, params:object) => {
    const r = await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/prl_'+fn+'_welcome',{
      method:'POST', headers:{apikey:key, Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify(params), redirect:'error', signal:AbortSignal.timeout(6000)
    })
    if (!r.ok) throw Error('Ledger unavailable')
    return r
  }
  try {
    const start = await (await rpc('authorize',{ticket:token})).json()
    if (!start) return deny()
    if (!user || !pass) return new Response('missing SMTP',{status:503})
    const transport=nodemailer.createTransport({
      host:'smtp-relay.brevo.com',port:465,secure:true,auth:{user,pass},
      connectionTimeout:6500,greetingTimeout:6500,socketTimeout:9000,
      disableFileAccess:true,disableUrlAccess:true
    })
    try { await transport.verify() }
    catch (e) {return new Response(e instanceof Error && 'code' in e && e.code==='EAUTH'?'SMTP auth':'SMTP connection',{status:503})}
    if(req.headers.get('x-prl-check')==='true') return new Response(null,{status:204})
    for(let i=0;i<10;i++){
      const [pilot] = await (await rpc('claim',{starts:start,ends:new Date().toISOString()})).json()
      if(!pilot) break
      let accepted=false
      try {
        const send=await transport.sendMail({
          from:'Pocket Racing League <accounts@pocketracingleague.com>',
          replyTo:'support@pocketracingleague.com',to:[{address:pilot.destination,name:''}],
          subject:'Welcome to the Pocket Racing League alpha',html,
          text:'Welcome to the Pocket Racing League alpha! Your account is ready. As an early player, you’ll get The Founders Edition when it’s ready. Start racing at https://pocketracingleague.com/ — Need help? support@pocketracingleague.com'
        })
        accepted=send.accepted.length===1
      } finally {
        await rpc('finish',{pilot_id:pilot.pilot_id,accepted})
      }
      if(!accepted) return new Response('review',{status:502})
    }
    return new Response(null,{status:204})
  } catch {return new Response('review worker',{status:502})}
})
