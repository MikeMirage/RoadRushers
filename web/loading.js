// Initial markup lives in the HTML so even a cold module graph has a first paint.
export function installLoading(start=true){
  const boot=document.getElementById('prl-boot');
  if(!boot)return;
  globalThis.prlLoading={
    warmGarage,
    // Commit a frame before synchronous geometry generation. Background tabs
    // may suspend RAF, so never hold up a scene change indefinitely.
    paint(){
      return new Promise(resolve=>{
        const fallback=setTimeout(resolve,120);
        requestAnimationFrame(()=>setTimeout(()=>{clearTimeout(fallback);resolve();},0));
      });
    },
    ready(){boot.classList.remove('active');},
    begin(label,host,delay=140){
      const layer=boot.cloneNode(true);
      layer.removeAttribute('id');
      layer.querySelector('a').remove();
      layer.querySelector('span').textContent=label;
      const mount=()=> (host||Array.from(document.querySelectorAll('dialog[open]')).pop()||document.body).append(layer);
      const timer=delay?setTimeout(mount,delay):mount();
      return ()=>{clearTimeout(timer);layer.remove();};
    }
  };
  if(!start)return;
  boot.querySelector('span').textContent='Preparando pista';
  boot.classList.add('active');
}

let pending=false;
export function warmGarage(eligible,load,env=window){
  const network=env.navigator.connection;
  if(pending||network?.saveData||/2g/.test(network?.effectiveType))return;
  pending=true;
  const run=()=>{
    if(env.document.hidden||!eligible()){pending=false;return;}
    load().catch(()=>{pending=false;});
  };
  if(env.requestIdleCallback)env.requestIdleCallback(run,{timeout:2400});
  else setTimeout(run,500);
}
