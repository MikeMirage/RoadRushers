import {installLoading} from './loading.js';
// Separate import sites so Vite preloads the correct stylesheet for each route.
export async function launchWeb(demo,recovery){
  if(demo){
    const tour=await import('./demo/entry.js');
    installLoading(false);
    await tour.prepare();
    return installLoading();
  }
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
