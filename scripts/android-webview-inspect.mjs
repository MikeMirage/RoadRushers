// Read-only inspection of the PRL debug WebView forwarded by adb to localhost:9227.
// Does not click controls, change storage, or inject simulation/economy state.
import assert from 'node:assert/strict';
const response=await fetch('http://127.0.0.1:9227/json/list',{signal:AbortSignal.timeout(10000)});
assert(response.ok,'Local WebView target enumeration failed');
const targets=await response.json();
const target=targets.find(t=>t.type==='page'&&t.url?.startsWith('https://appassets.androidplatform.net/'));
assert(target,'PRL local-content WebView target missing');
const address=new URL(target.webSocketDebuggerUrl);
assert(['127.0.0.1','localhost'].includes(address.hostname),'Debugger must remain local');
const expression=`JSON.stringify({url:location.href,state:document.body.dataset.state,
  viewport:{width:innerWidth,height:innerHeight},
  text:document.body.innerText.slice(0,2000),
  controls:[...document.querySelectorAll('button,select')].filter(el=>el.getClientRects().length
    &&getComputedStyle(el).visibility==='visible').map(el=>{
      const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      const hit=document.elementFromPoint(x,y);
      return {id:el.id,label:(el.innerText||el.getAttribute('aria-label')||'').trim().slice(0,160),
        disabled:el.disabled,inert:!!el.closest('[inert]'),
        bounds:{x:r.x,y:r.y,width:r.width,height:r.height},center:{x,y},
        centerUnobscured:!!hit&&(hit===el||el.contains(hit))};
    })})`;
const socket=new WebSocket(address);
try{
  const value=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Local WebView inspection timed out')),15000);
    socket.addEventListener('error',()=>{clearTimeout(timer);reject(Error('Local debugger socket failed'));});
    socket.addEventListener('open',()=>socket.send(JSON.stringify({id:1,method:'Runtime.evaluate',
      params:{expression,returnByValue:true}})));
    socket.addEventListener('message',event=>{
      const message=JSON.parse(event.data);
      if(message.id!==1)return;
      clearTimeout(timer);
      if(message.error||message.result?.exceptionDetails)reject(Error(JSON.stringify(message)));
      else resolve(JSON.parse(message.result.result.value));
    });
  });
  console.log(JSON.stringify(value,null,2));
}finally{socket.close();}
