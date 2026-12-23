// Creative direction follows the marque, never the saved slot or car class.
// F = front lighting, W = wheel tracking, B = bodywork sweep.
const campaigns={
  PHANTOM: ['phantom','Alto rendimiento','BEYOND POWER','#b6b3ff',''],
  Bramley:  ['signature','Oficio','Hecho con tiempo.','#d3e0e9',''],
  Werkhaus: ['precision','Ingeniería','Cada milímetro cuenta.','#aacfee','WFB'],
  Veloria:  ['grandtour','Elegancia','La forma del deseo.','#efded3','BF'],
  Asterra:  ['sculpture','Diseño','Esculpido por el aire.','#e3b6a1','FB'],
  Tetsu:    ['motorsport','Competición','Cada décima importa.','#9fc9ed','FWBWF'],
  Isora:    ['metro','Cultura urbana','La ciudad es tuya.','#b1a6ff','WBFW'],
  Stahl:    ['precision','Control','Dominio en cada curva.','#dde4ea','BWF'],
  Belrive:  ['signature','Libertad','Sin hora de vuelta.','#e8ddcf',''],
  Westford: ['terrain','Exploración','Más allá del asfalto.','#eaba83','WBWF'],
  Redline:  ['action','Potencia','Que se oiga.','#ff8863','WFBFWB'],
  Neyo:     ['pattern','Innovación','El futuro se mueve.','#78d8c3','']
};
// Fictional marques are keyed by body, independent of legacy save slots.
export const marques=[
  ['PHANTOM','silver','#c6e3ff','p1',
    'M9 4H66L79 12 60 27H41L48 20H57L65 13H29Z M31 16H46L21 40H9Z'],
  ['Bramley','silver','#bfd2e6','borough woking vantor fiera jag sovereign-e speed56 selene4',
    'M0 10h36l8 8 8-8h36l-7 6H55L44 28 33 16H7zM10 19h21l6 6H18zM78 19H57l-6 6h19zM34 26l10 6 10-6-10 13z'],
  ['Werkhaus','silver','#a0d1f7','kafer cayen c992 dune spyder nord ingol ingol-s ingol-q kurz17',
    'M10 5h10l12 21 7-12 5 9-12 17zM34 5h10l12 21L68 5h10L56 40z'],
  ['Veloria','satin','#ded8d1','burbuja julia stelva rosso testa sangue marano49 corsa04 tridente zeta-c levanto b95',
    'M10 4h27l7 8h-16l16 17L67 4h11L44 41zM38 15l10-11h13L44 22z'],
  ['Asterra','satin','#d6c7c1','stratos delta miura cuneo ursa-sv serpe prisma74',
    'M10 37L44 2l34 35H65L44 15 23 37zM32 37l12-13 12 13z'],
  ['Tetsu','led','#c4d9df','apex s15 hakone kaze240 hako71 rotor sakura-na midori sen-2 suzuka zen',
    'M5 5h78L71 15H17zM23 19h42L54 27H34zM36 30h16l-8 11z'],
  ['Isora','led','#b9a6ff','aichi hachiro trailmaster fuji boxer-s',
    'M44 1l34 20-34 20-34-20zm0 9L25 21l19 11 19-11zM44 15l10 6-10 6-10-6z'],
  ['Stahl','silver','#c7ced6','stern stern-a stern-63 silber-300 titan vier munich',
    'M28 3h46l-9 8H31l-5 5h43L50 39H14l9-8h24l6-7H9z'],
  ['Belrive','satin','#d4d2cb','turbine azur paris-2 montane-110 d21 alsace16 lago37',
    'M12 21L34 3h18L31 21l21 18H34zM45 21L66 3h10L56 21l20 18H66z'],
  ['Westford','silver','#b4cbe8','raptor mustang enduro velo gulf-gt classic crown ranger-sv buggy',
    'M4 6h80l-9 8H13zM14 18h23l7 9 7-9h23L57 37H31z'],
  ['Redline','led','#e0c4bd','charger viper superbird c7-sport vector belle-57 rocoso fenix77 stinger63 tempesta',
    'M8 37L31 5h13L21 37zM28 37L51 5h30L63 26l8 11H57L47 24l10-10h-3L40 37z'],
  ['Neyo','led','#bee1d9','neyo neyo-el siete jade-y yang cyber zeta-7x avatar-11 flecha88 boreal22 onix-h iska volt',
    'M9 34L27 6h10l22 19 8-13h12L61 40 31 15 20 34z']
].map(([name,finish,tone,ids,path])=>{
  const [style,value,claim,grade,shots]=campaigns[name];
  return {name,finish,tone,models:ids.split(' '),path,style,value,claim,grade,shots};
});

export const showroomMake=model=>marques.find(m=>m.models.includes(model));

export function showroomBadge(model){
  const make=showroomMake(model);
  if(!make)return '';
  if(make.style==='phantom'){
    const wordmark=new URL('./phantom.svg',import.meta.url).href;
    return `<img src="${wordmark}" alt="PHANTOM"><span>${make.claim}</span>`;
  }
  const metal=make.finish==='silver';
  const gradient=!metal?'':`<defs><linearGradient id="marque-metal" x2=".14" y2="1">
    <stop stop-color="white"/><stop offset=".34" stop-color="${make.tone}"/>
    <stop offset=".5" stop-color="#ffffff"/><stop offset=".53" stop-color="#536579"/>
    <stop offset=".82" stop-color="${make.tone}"/><stop offset="1" stop-color="#fffaf2"/>
  </linearGradient></defs>`;
  return `<svg viewBox="0 0 88 42" aria-hidden="true">${gradient}<path fill="${metal?'url(#marque-metal)':'currentColor'}" fill-rule="evenodd" d="${make.path}"/></svg><span>${make.name}</span>`;
}
