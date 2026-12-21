import fs from 'node:fs';
const here=new URL('./',import.meta.url);
const read=name=>fs.readFileSync(new URL(name,here),'utf8');
let html=read('../01-Interfaz/index.html');
const repl=(a,b)=>{
  const next=html.replace(a,()=>b);
  if(next===html)throw new Error('Interfaz distinta en '+String(a).slice(0,80));
  html=next;
};
repl('</head>','<style>\n'+read('feed.css')+'\n</style></head>');
repl('Prototipo de campaña','Carrera · Variante B');
repl(/const key=gridStart[^\n]+\nconst storage=[^\n]+/, `const sesion=['nueva','doble','sincr','cierre','premio','quinta','bono'].includes(params.get('sesion'))?params.get('sesion'):'normal';
const key=['prl-carrera-b2',gridStart?'salida':previewRace||sesion,paddock?'activo':showcase?'muestra':'jugar',params.get('nav')==='hoy'?'hoy':'futura',params.get('vista')==='bono'?'bono-'+params.get('racha'):params.get('vista')==='pase'?'pase':'feed'].join('-');
const storage=()=>sessionStorage;`);
repl('let s=seedState();',`function preset(){
 const init=seedState(sesion==='nueva');
 if(sesion==='doble'&&!init.torneos){
   const o=event('torneos',0);
   init.torneos=PRLEtapas.avanzar(o,{i:0,leg:0,entryId:2},'pass').run;
   init.entryNo=2;init.cr-=o.fee;init.raced++;init.xp+=40;
   init.history.unshift({label:'Club Open · Corte',course:o.tracks[0],result:'0:38.000',xp:40,cr:0,day:init.day});
 }
 if(sesion==='sincr'||sesion==='cierre'){
   init.cr=sesion==='sincr'?0:760;init.bonus=true;init.batch=3;init.dones=[0,1,2,3,4];init.copas=null;init.torneos=null;
 }
 if(sesion==='quinta'){
   init.dones=[0,1,2,3];init.raced+=4;init.paseCarreras+=3;init.cr+=230;init.xp+=160;
 }
 if(sesion==='premio'){
   init.paseCarreras=2;init.raced++;init.xp+=40;init.cr+=60;init.dones=[0];init.history.unshift({label:'Diarias · Duelo IA',course:'fuji-train',result:'1.º',xp:40,cr:60,day:2});
 }
 return init;
}
let s=preset();`);
repl(/ \$\('nav'\)\.innerHTML=Object\.entries\(pages\)[\s\S]*?\n\}/,' careerNav();\n}');
repl(/function homeHero\(\)\{[\s\S]*?\nconst cycle=globalThis.PRLRutina;/,'const cycle=globalThis.PRLRutina;');
repl(/function home\(\)\{[\s\S]*?\nconst moneyText=/,read('feed.js')+'\nconst moneyText=');
repl(`'<nav class="tabs" aria-label="Campaña">'+Object.entries(tabs)`,`'<nav class="tabs carrera-tabs" aria-label="Carrera">'+btn('nav:inicio',icon('next',18),'','aria-label="Volver a Carrera"')+Object.entries(tabs)`);
repl("case 'close':hide();return;",`case 'future':futurePage();return;
 case 'navOption':navOption();return;
 case 'preparar':beforeStage(a);return;
 case 'ajustar':if(s[a]&&s.tyres&&['auto','road','loose'].includes(b)){s.manual[a+':'+s[a].i+':'+s[a].leg]=b;save();render(true);raceSheet(a)}return;
 case 'ficha':if(s[a]){go(a);stageDetail(s[a].leg)}return;
 case 'explorar':if(!s.copas&&sample[+a]){idx.copas=+a;go('copas')}return;
 case 'close':hide();return;`);
repl("btn('nextday','Avanzar un día')",`btn('navOption',(s.conCompetitivo??(params.get('nav')!=='hoy'))?'Ocultar Competitivo':'Mostrar Competitivo')+btn('nextday','Avanzar un día')`);
repl("s=seedState(a==='welcome');",`s=a==='default'?preset():seedState(a==='welcome');`);
repl("idx={copas:0,torneos:0};tab='diarias';save();go('inicio')","idx={copas:s.copas?.i||0,torneos:s.torneos?.i||0};tab='diarias';save();go('inicio')");
repl("Sin nuevo cobro</small></span></div>'+choices","Sin nuevo cobro</small></span>'+(s.tyres?btn('preparar:'+k,'Ruedas','cr-wheels'):'')+'</div>'+choices");
html=html.replaceAll("Volver a Inicio","Volver a Carrera").replaceAll("‹ Inicio","‹ Carrera").replaceAll("Ver Inicio tras la bienvenida","Ver Carrera tras la bienvenida").replaceAll("'nav:inicio','Inicio'","'nav:inicio','Carrera'").replace("inicio:'Inicio'","inicio:'Carrera'");
// Los accesos a la referencia y la arquitectura actual permanecen intactos.
fs.writeFileSync(new URL('index.html',here),html);
console.log('Variante B generada. '+html.length+' caracteres.');
