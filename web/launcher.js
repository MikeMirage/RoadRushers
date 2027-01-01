import {installLoading} from './loading.js';
import {ForegroundLaunchGuard} from '../src/session-lifecycle.js';

// The first grid can be downloading before the game's pause listeners exist.
export function watchLaunch(page,tab){
  const guard=new ForegroundLaunchGuard(()=>page.hidden);
  const ticket=guard.capture();
  const events=new AbortController();
  const interrupt=()=>guard.interrupt();
  for(const [target,event] of [[tab,'blur'],[tab,'pagehide'],[page,'pause'],[page,'visibilitychange']]){
    target.addEventListener(event,interrupt,{signal:events.signal});
  }
  return ()=>{
    events.abort();
    return guard.mayStart(ticket);
  };
}

// Separate import sites so Vite preloads the correct stylesheet for each route.
export async function launchWeb(demo,recovery){
  if(demo){
    const canStart=watchLaunch(document,window);
    const tour=await import('./demo/entry.js');
    installLoading(false);
    await tour.prepare();
    window.prlDemo.canStart=canStart;
    return installLoading();
  }
  if(!recovery&&new URLSearchParams(location.search).get("abrir")==="developer")return installLoading();
  const alpha=await import('./beta/index.js');
  await alpha.prepare(recovery);
  installLoading();
}

// Keep the inline fallback usable even when the stylesheet or an entry chunk fails.
export function failedLaunch(error){
  console.error(error);
  const boot=document.getElementById('prl-boot');
  if(!boot)throw error;
  boot.inert=false;
  boot.classList.add('active','failed');
  boot.querySelector('span').textContent='No se pudo cargar el juego';
  document.body.replaceChildren(boot);
}
