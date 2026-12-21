// Extension of the existing before/after comparison. All numbers are read
// from the frozen captures, including the independent four-route run.
const ref=__FISICA__;
const params=new URLSearchParams(location.search);
const physics=params.get('view')==='fisica';
if(ref.cars.some(c=>c.id===params.get('coche')))car.value=params.get('coche');
const names={a50:'0–50',a80:'0–80',a100:'0–100',b80:'80–0',b50:'50–0',b100:'100–0',s80:'80–0',back:'35–80',edge:'80–35'};
const areas={br:'Brasil',parts:'Piezas',tires:'Neumáticos',world:'Entorno',pedal:'Pedal',bank:'Chasis'};
const titles={br:'Salidas de Brasil',parts:'Efecto de cada pieza',tires:'Cuatro compuestos',world:'Clima y terreno',pedal:'Respuesta del freno',bank:'Mismo coche, un cambio'};
const groups={parts:['Piezas','Conjuntos'],world:['Entorno'],pedal:['Pedal'],bank:['Banco']};
const grounds={sand:'Arena y tierra seca',storm:'Brasil con lluvia',dry:'Asfalto seco',wet:'Asfalto con lluvia',winter:'Nieve compacta'};
const practice=location.hostname==='127.0.0.1'&&location.port==='47686';
const trackURL=(id,sector='')=>'http://127.0.0.1:47685/RoadRushers/?track='+id+'&play=practice&vista=libre'+(sector?'&sector='+sector:'');
const play=(id,name='Probar ↗',sector='')=>'<a class="play" target="_blank" rel="noopener" href="'+trackURL(id,sector)+'">'+name+'</a>';
let area=Object.hasOwn(areas,params.get('grupo'))?params.get('grupo'):'br';
const entry=code=>ref.cases.find(p=>p.code===code);
const delta=(x,y,n=2)=>{const a=x-y;return (a>0?'+':a<0?'−':'')+fmt(Math.abs(a),n)};
function benchPaint(){
 const c=ref.cars.find(c=>c.id===car.value),r=c.rows,q=r.base;
 const setup=el('pair'),ground=el('ground'),br=area==='br',rubber=area==='tires';
 const g=ground.value;
 setup.hidden=br;ground.hidden=!rubber;
 el('focusTitle').textContent=titles[area];
 el('result').textContent=c.drive+' · '+c.mass.toLocaleString('es-ES')+' kg · '+c.top+' km/h';
 el('oldView').href='Comparar.html?coche='+c.id;
 for(const b of document.querySelectorAll('#areas button'))b.setAttribute('aria-pressed',String(b.value===area));
 const refCode=rubber?g+'0':'base';
 const keys=br?['a50','b80']:setup.value.split(',');
 const head=(name,keys)=>'<div class="brow head"><span>'+name+'</span>'+keys.map(k=>'<span>'+names[k]+' '+(k[0]==='b'?'m':'s')+'</span>').join('')+'</div>';
 function grid(label,items){
  const maxes=keys.map(k=>Math.max(...items.map(x=>x.m?.[k]||0))*1.02),base=items[0].m;
  return head(label,keys)+items.map(({title,detail,link,m},i)=>{
   const cells=keys.map((k,j)=>{
    if(!m)return '<div>—</div>';
    const x=m[k],a=base[k],pct=(x-a)/a*100;
    const good=pct<0,hue=good?'good':'bad',ink=good?'var(--lime)':'var(--warm)';
    const flat=Math.abs(pct)<.05;
    const diff=i===0?'Serie':flat?'Igual':(pct>0?'+':'−')+fmt(Math.abs(pct),1)+' %';
    return '<div>'+fmt(x,k[0]==='b'?2:3)+'<em class="'+(flat?'':hue)+'">'+diff+'</em>'+
     '<i aria-hidden="true" style="--w:'+100*x/maxes[j]+'%;--ref:'+100*a/maxes[j]+'%;--fill:'+(flat?'#83a6c8':ink)+'"></i></div>';
   }).join('');
   return '<div class="brow '+(i===0?'ref':'')+'"><div><strong>'+title+'</strong><small>'+(m?detail:'Pieza no disponible en este modelo')+'</small>'+(link||'')+'</div>'+cells+'</div>';
  }).join('');
 }
 const single=p=>({title:p.title,detail:p.detail,m:r[p.code]});
 const stock=single(entry(refCode));
 let html='',basis='Recta del Sáhara en seco. ',callout='',links='';
 if(br){
   const f=ref.field.filter(x=>x.id===c.id);
   const list=f.map(m=>({m,title:tracks[m.track][0],detail:m.track==='world-sahara'?'Sáhara · Despejado':!m.practice?'Control en seco':m.weather==='rain'?'Práctica · Lluvia':'Práctica · Despejado',link:m.practice&&practice?play(m.track):''}));
   html=grid('Salida de pista',list);
   const wet=f.find(t=>t.weather==='rain'),dry=f.find(t=>!t.practice);
   basis='Mismo coche de serie. Las prácticas usan el clima de cada pista. La fila de control aísla el efecto de la lluvia.';
   callout='En Velo de agua, la lluvia añade <strong>'+fmt(wet.a50-dry.a50,2)+' s</strong> al 0–50 y <strong>'+fmt(wet.b80-dry.b80,2)+' m</strong> de frenada. En seco, las tres salidas de Brasil igualan a Vuelta al oasis.';
   if(practice)links='<p class="note">La práctica usa el coche elegido en tu partida local. El selector de arriba cambia solo el análisis.</p>'+play('brasil-costa','Salto del jaguar ↗','salto')+play('brasil-quedas','Horquillas ↗','codo')+play('brasil-quedas','Puente del río ↗','puente');
 }else if(rubber){
   html=grid('Neumático',ref.cases.filter(p=>p.ground===g).map(p=>({...single(p),detail:p.code===refCode?'De referencia':p.detail})));
   basis='Cada compuesto se compara con las gomas de serie sobre el mismo suelo.';
   callout=({sand:'La arena y los tramos equiparados de tierra, barro y grava usan el mismo compuesto para suelo suelto. El Offroad aporta un 12 % más de agarre al suelo.',storm:'Aunque llueva, en la grava de Brasil el juego clasifica el terreno como suelto. Offroad añade un 12 % de agarre y Lluvia resta un 3 %.',dry:'El Slick añade un 8 % de agarre sobre asfalto seco. La aceleración puede quedarse igual si el coche ya transmite toda la fuerza al suelo.',wet:'En asfalto mojado las gomas de lluvia añaden un 10 % de agarre. Las Slick restan un 12 %.',winter:'La nieve compacta cuenta como terreno suelto. Este ensayo excluye las placas de hielo y las nevadas.'})[g];
 }else{
   const group=ref.cases.filter(p=>groups[area].includes(p.group));
   if(area==='parts'){
    html=grid('Preparación',[stock,...group.filter(p=>p.group==='Conjuntos').map(single)])+grid('Pieza aislada',[stock,...group.filter(p=>p.group==='Piezas').map(single)]);
    basis+='Cada pieza se ensaya sola al grado máximo. El conjunto aplica los límites indicados.';
    callout='Con el tope 5 y neumáticos de serie, el conjunto ahorra <strong>'+fmt(q.a100-r.full.a100,2)+' s</strong> de 0 a 100 y <strong>'+fmt(q.b80-r.full.b80,2)+' m</strong> al frenar desde 80. La suspensión, las llantas y el kit de carrocería cambian la dirección.';
   }else if(area==='bank'){
    html=grid('Hipótesis en seco',[stock,...group.filter(p=>!p.code.startsWith('drive')).map(single)])+
     grid('Tracción en lluvia',[{...single(entry('rain')),title:'Serie · '+c.drive},...group.filter(p=>p.code.startsWith('drive')).map(p=>({...single(p),title:p.title.split(' ·')[0],detail:'Mismo motor y reparto de peso.'}))]);
    basis='Ensayos de sensibilidad con un parámetro aislado. Son hipótesis de diseño. El segundo grupo usa lluvia.';
    callout='En aceleración recta, FWD y RWD usan la carga del eje trasero. Con las demás características idénticas dan el mismo resultado. AWD aplica su propio factor de tracción.';
   }else{
    html=grid(area==='pedal'?'Acción':'Condición',[stock,...group.map(single)]);
    if(area==='pedal'){
      basis+='La fila de presión inicial es una hipótesis para aislar el tiempo de respuesta.';
      callout='El freno alcanza la mitad de la presión en unos <strong>0,18 s</strong> y el 90 % en <strong>0,61 s</strong>. Con presión completa desde el primer instante, la parada desde 80 se acorta <strong>'+fmt(q.b80-r.instant.b80,2)+' m</strong>.';
    }else{
      basis+='Cada fila cambia una única condición.';
      callout='La lluvia reduce el agarre global al 64 %. Con este coche alarga el 0–50 en <strong>'+fmt(r.rain.a50-q.a50,2)+' s</strong>. En nieve compacta y sin precipitación, el efecto es de <strong>'+delta(r.snow.a50,q.a50)+' s</strong>.';
    }
   }
 }
 el('basis').textContent=basis+' Menos es mejor en las dos columnas. «Igual» indica una diferencia inferior al 0,05 %.';
 el('measures').innerHTML=html;el('finding').innerHTML=callout;el('shortcuts').innerHTML=links;
 el('specs').innerHTML=[['0–100 km/h',fmt(q.a100)+' s'],['Frenada 100–0',fmt(q.b100)+' m'],['Fuerza por kg',fmt(c.force/c.mass)+' <small>N/kg</small>'],['Freno por kg',fmt(c.brake/c.mass)+' <small>N/kg</small>'],['Peso delante',fmt(c.front*100,1)+' %'],['Freno delante',fmt(c.bias*100,1)+' %'],['Batalla',fmt(c.wb)+' m'],['Agarre del coche',fmt(c.grip,3)+' ×']].map(([label,v])=>'<div>'+label+'<b>'+v+'</b></div>').join('');
}
if(physics){
 document.title='physics v0.1 alpha · Aceleración y frenada';
 el('bench').hidden=false;
 document.querySelector('.old').hidden=true;
 document.querySelector('h1').textContent='Aceleración y frenada';
 document.querySelector('header b').textContent='physics v0.1 alpha';
 for(const [key,value] of Object.entries(grounds))el('ground').add(new Option(value,key));
 el('areas').innerHTML=Object.entries(areas).map(([k,name])=>'<button value="'+k+'">'+name+'</button>').join('');
 el('areas').onclick=e=>{if(e.target.value){area=e.target.value;benchPaint()}};
 el('pair').onchange=el('ground').onchange=benchPaint;
}
