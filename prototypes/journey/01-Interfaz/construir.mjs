import {integrarResultados} from '../15-Resultados/integrar.mjs';

import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const ui = fileURLToPath(new URL('.',import.meta.url));
if(!process.argv[2])throw new Error('Indica la ruta local del juego.');
const project=resolve(process.argv[2]);
process.chdir(project);
const fromGame=file=>import(pathToFileURL(resolve(project,file)));

const {RANKS}=await fromGame('./src/driver-rank.js');

const {teamMark}=await fromGame('./src/team-liveries.js');
const {rivalPilots}=await fromGame('./src/rival-identity.js');
const {emblem}=await fromGame('./src/club-motion.js');
const {garageIcon}=await fromGame('./src/garage-icons.js');
let src=fs.readFileSync(resolve(ui,'plantilla.html.in'),'utf8').trimEnd();
const dest=resolve(ui,'index.html'),root='public/assets/prl/';
const data=(file,type='image/webp')=>'data:'+type+';base64,'+fs.readFileSync(file).toString('base64');
const art={topS15:data('src/workshop-thumbs/s15-0-top.webp'),gold992:data('src/workshop-thumbs/c992-18.webp')};for(const r of RANKS)art['rank'+r.level]=data(root+'ranks/'+r.file);
for(const [id,p] of Object.entries({japan:'fuji-lake',desert:'world-sahara',snow:'world-norway',brasil:'brasil-costa',forest:'sweden-mill',ice:'iceland-aurora',island:'mallorca-tramuntana'}))art[id]=data(root+'courses/'+p+'.webp');
for(const [id,p] of Object.entries({club:'cup-club',woods:'cup-forest',lake:'league-mediterranean',sand:'cup-desert',winter:'league-winter',climb:'league-pyrenees',brazil:'league-reunion',tokyo:'league-tokyo',global:'league-bund',open:'tournament-mediterranean',inter:'tournament-pyrenees',masters:'tournament-bund'}))art[id]=data(root+'crests/'+p+'.webp');
const {parrillaDiaria}=await import(pathToFileURL(dest.slice(0,dest.lastIndexOf('/'))+'/../03-Campaña/parrilla.mjs'));
const grids=Object.fromEntries(['duel','race','clock'].map(kind=>[kind,parrillaDiaria({kind},'fairwind').map(r=>({...r,paint:r.isPlayer?null:rivalPilots[r.slot].color}))]));

art.chrono=data(root+'crests/challenge-tokyo.webp');
art.chronoSpeed=data(root+'crests/challenge-reunion.webp');
const db=JSON.parse(fs.readFileSync(dest.slice(0,dest.lastIndexOf('/'))+'/../03-Campaña/catalogo.json','utf8'));
for(const id of Object.keys(db.rallies)){
 const slug=id.startsWith('sahara-')?'world-sahara':id;
 art[id]=data(root+'courses/'+slug+'.webp');
}
const gift=['borough','apex','sovereign','mustang','delta','stratos','viper','hakone','woking'];
const models=Object.fromEntries(Object.entries(db.modelos).map(([id,v])=>[id==='fairwind'?'s15':id,v]));
src=src.replace('__DEMO__',JSON.stringify({races:db.rallies,levels:db.niveles,ranks:RANKS,grids,models,gift,temas:db.temas,tours:db.torneos,total:Object.keys(db.modelos).length}));
// Una vista de colección por coche. Incluir las demás solo cuando aparecen en este prototipo.
const shots=resolve(ui,'../17-Miniaturas/render');
const photo=(id,pose)=>data(resolve(shots,(id==='s15'?'fairwind':id),pose+'.webp'));
for(const id of Object.keys(models))art[id]=photo(id,'portada');
art.gold992=photo('gold992','portada');
for(const id of ['s15','fairwind-r0','fairwind-r1','fairwind-r2']){
 for(const pose of ['portada','ataque','recta','fuga','vertice','horquilla','salida','pole'])art['cam-'+id+'-'+pose]=photo(id,pose);
}
for(const [i,id] of gift.entries()){
 const pose=['ataque','portada','recta','ataque','horquilla','vertice','fuga','salida','ataque'][i];
 art['premio-'+id]=photo(id,pose);
}
const s15Shots=JSON.parse(fs.readFileSync(resolve(shots,'hd/fairwind/qa.json'),'utf8')).frames;
for(const {pose} of s15Shots)art['large-s15-'+pose]=data(resolve(shots,'hd/fairwind',pose+'.webp'));
art['premio-borough']=data(resolve(shots,'hd/borough/ataque.webp'));
art['cam-coda-vertice']=photo('coda','vertice');
art['cam-kaze240-ataque']=photo('kaze240','ataque');
const p=d=>'<svg viewBox="0 0 24 24" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke="currentColor"><path d="'+d+'"/></svg>';
const shapes={team:teamMark(rivalPilots[0].team),pase:p('M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4ZM15 6v2m0 3v2m0 3v2M7 15l4-6'),inicio:p('M2 11L12 3l10 8M5 9v12h5v-7h4v7h5V9'),tienda:p('M4 11v10h16V11M2 9l2-6h16l2 6q-2 5-5 1-2 4-5 0-3 4-5 0-3 4-5-1ZM9 21v-6h6v6'),race:garageIcon('race',36),card:garageIcon('card'),gem:'<svg viewBox="0 0 24 24"><path fill="#a962ef" d="m1 9 5-6h12l5 6-11 12Z"/><path fill="#e1adff" d="M1 9h22l-5-6H6Z"/><path fill="#f8eeff" d="M6 3h6l-5 6Z"/><path fill="#d790ff" d="M7 9h10l-5 12Z"/><path fill="#9149d3" d="m17 9 1-6 5 6Z"/></svg>'};
shapes.teams=Object.fromEntries(rivalPilots.slice(0,3).map((p,i)=>[p.name,teamMark(i===0?rivalPilots[8].team:p.team)]));
shapes.crests=[0,1,4,5,7,13].map(i=>({label:rivalPilots[i].team.name,svg:teamMark(rivalPilots[i].team)}));
for(const k of ['flag','gift','check','lock','coin'])shapes[k]=emblem(k,36);
for(const [id,p] of Object.entries({campana:'flag-checkered',garaje:'garage',time:'timer',duel:'users-three',tires:'tire',settings:'gear-six',next:'caret-right',close:'x'}))shapes[id]=fs.readFileSync(root+'club/icons/'+p+'.svg','utf8').replace('<svg ','<svg color="currentColor" ').replaceAll(/fill="#[^"]+"/g,'fill="currentColor"');
const lookup={},base={};for(const [id,v] of Object.entries(art)){const prev=Object.keys(base).find(k=>base[k]===v);if(prev)lookup[id]=prev;else base[id]=v}
src=src.replace('__ART__',JSON.stringify(base)).replace('const art=', 'const art=').replace('const $=id', 'for(const [id,other] of Object.entries('+JSON.stringify(lookup)+'))art[id]=art[other];\nconst $=id').replace('__ICON__',JSON.stringify(shapes));
for(const [token,f] of Object.entries({BARLOW:'barlow-condensed/files/barlow-condensed-latin-800-italic',DM:'dm-sans/files/dm-sans-latin-600-normal',BOLD:'dm-sans/files/dm-sans-latin-800-normal'}))src=src.replace('__'+token+'__',data('node_modules/@fontsource/'+f+'.woff2','font/woff2'));
const notes=['node_modules/@fontsource/dm-sans/LICENSE','node_modules/@fontsource/barlow-condensed/LICENSE',root+'club/icons/LICENSE'].map(f=>fs.readFileSync(f,'utf8')).join('\n');
src+='\n<!--\n'+notes.replaceAll('--','—')+'\n-->';
const sibling=(name)=>dest.slice(0,dest.lastIndexOf('/'))+'/../'+name;
src=src.replace('__STORE__',()=>fs.readFileSync(sibling('07-Tienda/tienda.js'),'utf8')).replace('</style>',()=>fs.readFileSync(sibling('07-Tienda/tienda.css'),'utf8')+'\n</style>');
src=src.replace(/Object\.assign\(art, \{ \/\* art\.airDesert[^\n]+/,()=>fs.readFileSync(sibling('08-Torneos/fondos.js'),'utf8'));
const read=name=>fs.readFileSync(sibling(name),'utf8');
const details=read('10-Paddock/condiciones.js').replace('__STAGECONDITIONS__',()=>read('03-Campaña/condiciones.json').trim());
src=src.replace('__CONDITIONS__',()=>details).replace('</style>',()=>read('10-Paddock/condiciones.css')+'\n</style>');
src=src.replace('__RUTINA__',()=>read('13-Rutina/interfaz.js')).replace('</style>',()=>read('13-Rutina/interfaz.css')+'\n</style>');
src=src.replace(/function passBanner\(\)[\s\S]*?(?=function pdCards)/,()=>read('16-Recogida/tarjeta.js')+'\n'+read('14-Pase/pista.js')+'\n'+read('14-Pase/acciones.js')+'\n')
  .replace('</style>',()=>read('14-Pase/pista.css')+'\n'+read('16-Recogida/tarjeta.css')+'\n</style>');
src=src.replace(/ if\(op==='pass'\)\{[\s\S]*?(?= const p=pdOffer\(id\))/,()=> " if(op==='pass')return passAction('free',id);\n");
const destinationSource=sibling('09-Destinos/destinos.js');
if(fs.existsSync(destinationSource))src=src.replace("<script>\n'use strict';",()=>"<script>\n'use strict';\n"+fs.readFileSync(destinationSource,'utf8')+"\n");
for(const dep of ['03-Campaña/etapas.js','10-Paddock/patrocinadores.js','10-Paddock/manager.js','12-Marcas/marcas.js','13-Rutina/racha.js','14-Pase/arte/arte.js','14-Pase/logica.js','14-Pase/piloto/piloto.js'])src=src.replace("<script>\n'use strict';",()=>"<script>\n'use strict';\n"+fs.readFileSync(sibling(dep),'utf8')+'\n');
if(fs.existsSync(sibling('14-Pase/estudio/estudio.js')))src=src.replace("<script>\n'use strict';",()=>"<script>\n'use strict';\n"+read('14-Pase/estudio/estudio.js')+'\n');
const emblemSource=sibling('06-Emblemas/emblema.js');
if(fs.existsSync(emblemSource))src=src.replace("<script>\n'use strict';",()=>"<script>\n'use strict';\n"+fs.readFileSync(emblemSource,'utf8')+"\n");
src=integrarResultados(src);
src=src.replace('</style>',()=>read('17-Miniaturas/juego.css')+'\n</style>');
new Function(src.split('<script>')[1].split('</script>')[0]);
if(process.argv.includes('--check')){
  if(fs.readFileSync(dest,'utf8')!==src)throw new Error('La maqueta generada no coincide con index.html. Revisa las fuentes.');
  console.log('Comprobado. Las fuentes reproducen index.html.');
}else{
  fs.writeFileSync(dest,src);
  console.log('HTML autónomo generado en '+dest);
}
