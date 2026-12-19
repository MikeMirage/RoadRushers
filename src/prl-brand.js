const base=import.meta.env?.BASE_URL??'/';
/** One loading illustration. Artwork is not a gameplay setting. */
export function mountBrandUI(){
  const splash=document.createElement('section');
  splash.id='prl-splash';splash.className='prl-splash';
  splash.setAttribute('role','dialog');splash.setAttribute('aria-modal','true');splash.setAttribute('aria-labelledby','prl-splash-title');
  splash.innerHTML=`<div class="prl-splash-poster"><img src="${base}assets/prl/garage.webp" alt="El paddock de Pocket Racing League" width="1140" height="2016" fetchpriority="high"></div><div class="prl-splash-content"><span class="prl-logo" aria-label="Pocket Racing League"><b aria-hidden="true">P<span>R</span>L</b><small aria-hidden="true">POCKET RACING<br>LEAGUE</small></span><span class="eyebrow">POCKET RACING LEAGUE</span><h1 id="prl-splash-title">Tu carrera<br><em>empieza aquí.</em></h1><p>Seis pistas. Tu propio ritmo.<br>Completa la ruta y sube de rango.</p><span id="prl-splash-status" role="status">Preparando tu primera carrera…</span></div>`;
  document.body.append(splash);
  const backgrounds=()=>document.querySelectorAll('.topbar,main');
  function dismiss(){
    splash.hidden=true;delete document.body.dataset.coverOpen;
    for(const node of backgrounds())node.inert=false;
  }
  document.body.dataset.coverOpen='true';for(const node of backgrounds())node.inert=true;
  return {setReady:dismiss,dismiss};
}
