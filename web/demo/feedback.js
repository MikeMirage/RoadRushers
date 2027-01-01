// The feedback RPC returns void. A network portal or fallback page can
// respond with HTTP 200 without ever having saved the player's answers.
export async function sendFeedback(url,key,payload,request=fetch){
  const response=await request(url+'/rest/v1/rpc/prl_demo_feedback_v1',{
    method:'POST',headers:{apikey:key,'Content-Type':'application/json'},
    body:JSON.stringify(payload),signal:AbortSignal.timeout(15000),
    credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'
  });
  if(response.status===204)return;
  if(response.status===200&&response.headers.get('content-type')?.startsWith('application/json')
      &&await response.json()===null)return;
  throw Error('Envío sin confirmar');
}
