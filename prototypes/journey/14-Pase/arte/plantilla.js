/* PRL · premios del pase · script clásico autocontenido */
(()=>{
const n=__COUNT__,assets=__PREMIOS__;
const id='prl-arte-premios';
const css=document.getElementById(id)||document.createElement('style');
css.id=id;
css.textContent='.prl-premio{display:inline-block;position:relative;width:100%;aspect-ratio:1;vertical-align:middle;pointer-events:none;isolation:isolate}.prl-premio::before{content:"";position:absolute;inset:0;background:var(--prl-fotogramas) 50% 50% / '+(n*100)+'% 100% no-repeat}'+
Object.entries(assets).map(([name,img])=>'.prl-premio-'+name.slice(0,-1)+'[data-grado="'+name.slice(-1)+'"]{--prl-fotogramas:url("'+img+'")}').join('')+
(n>1?'@media(prefers-reduced-motion:no-preference){.prl-premio::before{animation:prl-premio-giro 1.65s steps('+n+',jump-none) infinite alternate both;animation-delay:-.82s}.prl-premio[data-grado="2"]::before{animation-delay:-1.6s}.prl-premio[data-grado="3"]::before{animation-delay:-2.45s}.prl-premio-turbo::before{animation-duration:1.12s}}@keyframes prl-premio-giro{from{background-position:0% 50%}to{background-position:100% 50%}}':'');
if(!css.isConnected)(document.head||document.documentElement).append(css);
window.prlPremio=(tipo,grado=1)=>{
 if(!['cr','cartas','combo','turbo'].includes(tipo))return '';
 const g=tipo==='turbo'?1:Math.min(3,Math.max(1,Math.round(Number(grado))||1));
 return '<span class="prl-premio prl-premio-'+tipo+'" data-grado="'+g+'" aria-hidden="true"></span>';
};
})();
