// Convenciones comunes para las pruebas y los paneles de etapa.
const stageConditions=__STAGECONDITIONS__;
const glyphPath={
 'Despejado':'M16.9 12a4.9 4.9 0 1 1-9.8 0 4.9 4.9 0 1 1 9.8 0M12 1.5V4m0 16v2.5M1.5 12H4m16 0h2.5M4.5 4.5l1.9 1.9m11.2 11.2 1.9 1.9m-15 0 1.9-1.9M17.6 6.4l1.9-1.9',
 'Cielo claro':'M9 2 10.8 8.2 17 10l-6.2 1.8L9 18l-1.8-6.2L1 10l6.2-1.8Z M18 2v4m-2-2h4m-2 11v6m-3-3h6',
 'Lluvia':'M5 14a4 4 0 0 1 1-8 6.25 6.25 0 0 1 12.1 1A3.6 3.6 0 0 1 19 14H5Zm2 3-1 3m7-3-1.7 5m7-5-1 3',
 'Nieve':'M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3.3 7l17.4 10M4 11l4-1-1.1-4M17 18l-1-4 4-1M3.3 17 20.7 7M4 13l4 1-1 4M17 6l-1 4 4 1',
 'Niebla':'M5 10a3 3 0 0 1 2.6-4.4A5.2 5.2 0 0 1 17.4 7 3.6 3.6 0 0 1 21 10M2 13h15m-12 4h17M2 21h16',
 'Tormenta':'M6 15a4 4 0 0 1 0-8 6 6 0 0 1 12 1 3.4 3.4 0 0 1 0 7M13 10l-4 6h5l-4 6',
 'Variable':'M7 2v2m-5 6h2M2.8 4.8l1.5 1.5m6.9-1.5L9.9 6.1M12 10a4 4 0 0 0-8 1M7 17a3 3 0 0 1 .3-6 5.5 5.5 0 0 1 10.6 0A3 3 0 0 1 18 17H7Zm3 3-1 2m7-2-1 2',
 'Circuito':'M4 8Q5 3 9 3h6q6 0 6 5v2q0 3-4 3h-3q-3 0-3 4t-5 4q-4 0-3.5-5ZM14 1v5',
 'Tramo':'M6 19H5a3 3 0 0 1 0-6h12a3 3 0 0 0 0-6h-5M7 19a2 2 0 1 1 4 0 2 2 0 1 1-4 0M12 9V2h7l-2 2 2 2h-7',
 'Día':'M21.2 12A9.2 9.2 0 1 1 2.8 12a9.2 9.2 0 1 1 18.4 0M12 6v6l4 2',
 'Tarde':'M21.2 12A9.2 9.2 0 1 1 2.8 12a9.2 9.2 0 1 1 18.4 0M12 6v6l-3 5',
 'Amanecer':'M2 17h20M6 21h12M6.5 17a5.5 5.5 0 0 1 11 0M3 9l2 2m14 0 2-2M12 8V2M9 5l3-3 3 3',
 'Ocaso':'M2 17h20M6 21h12M6.5 17a5.5 5.5 0 0 1 11 0M3 9l2 2m14 0 2-2M12 2v6m-3-3 3 3 3-3',
 'Hora azul':'M2 17h20M6 21h12M5 13A9 9 0 0 1 11 2a8 8 0 0 0 8 11M18 3v4m-2-2h4',
 'Noche':'M20.7 14A9.3 9.3 0 0 1 10 3.3 9 9 0 1 0 20.7 14ZM17 2v6m-3-3h6',
 'Cambio':'M11 3a9 9 0 1 0 10 10 7 7 0 0 1-10-10ZM17 2v6m-3-3h6M3 14h13m-3-3 3 3-3 3'
};
function metaGlyph(value){
 return '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphPath[value]+'"/></svg>';
}
function trackMeta(id,compact=false){
 const c=stageConditions[id], clear=c.weather==='Despejado'&&['Noche','Hora azul'].includes(c.light);
 const values=[['Lugar',regions[id],destination(id,29)],['Clima',clear?'Despejado':c.weather,metaGlyph(clear?'Cielo claro':c.weather)],['Trazado',c.route,metaGlyph(c.route)],['Luz',c.light,metaGlyph(c.light)]];
 return '<span class="prl-meta'+(compact?' compact':'')+'" data-facts="'+id+'">'+values.map(([label,value,artwork])=>'<span title="'+label+' · '+value+'" role="img" aria-label="'+label+', '+value+'">'+artwork+(compact?'':'<b>'+value+'</b>')+'</span>').join('')+'</span>';
}
function trackInfo(id){
 const c=stageConditions[id],meters=c.meters;
 const distance=meters<1000?meters+' m':(meters/1000).toFixed(2).replace('.',',')+' km';
 return trackMeta(id)+'<div class="track-numbers"><span>'+distance+'</span><span>'+c.ground+'</span></div>'+(c.note?'<small class="forecast-note">'+clipText(c.note)+'</small>':'');
}
function brandArt(d,full=false){
 // Una coincidencia casual en una parrilla abierta no impone una marca.
 if(d.rule!=='modelo' && d.rule!=='marca')return '';
 const o=window.prlMarca?.(d.grid[0].vehicleId,full?31:22);
 if(!o)return '';
 return '<span class="prl-manufacturer" title="'+o.name+'" data-brand="'+o.id+'" role="img" aria-label="Fabricante, '+o.name+'">'+(full&&o.firma?o.firma:o.svg+(full?'<b>'+o.name+'</b>':''))+'</span>';
}
