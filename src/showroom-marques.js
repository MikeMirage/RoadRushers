// Fictional marques are keyed by body, independent of legacy save slots.
export const marques=[
  ['Bramley','borough woking p1 vantor fiera jag sovereign-e speed56 selene4',
    'M0 10h36l8 8 8-8h36l-7 6H55L44 28 33 16H7zM10 19h21l6 6H18zM78 19H57l-6 6h19zM34 26l10 6 10-6-10 13z'],
  ['Werkhaus','kafer cayen c992 dune spyder nord ingol ingol-s ingol-q kurz17',
    'M10 5h10l12 21 7-12 5 9-12 17zM34 5h10l12 21L68 5h10L56 40z'],
  ['Veloria','julia stelva rosso testa sangue marano49 corsa04 tridente zeta-c levanto b95',
    'M10 4h27l7 8h-16l16 17L67 4h11L44 41zM38 15l10-11h13L44 22z'],
  ['Asterra','stratos delta miura cuneo ursa-sv serpe prisma74',
    'M10 37L44 2l34 35H65L44 15 23 37zM32 37l12-13 12 13z'],
  ['Tetsu','apex s15 hakone kaze240 hako71 rotor sakura-na midori sen-2 suzuka zen',
    'M5 5h78L71 15H17zM23 19h42L54 27H34zM36 30h16l-8 11z'],
  ['Isora','aichi hachiro trailmaster fuji boxer-s',
    'M44 1l34 20-34 20-34-20zm0 9L25 21l19 11 19-11zM44 15l10 6-10 6-10-6z'],
  ['Stahl','stern stern-a stern-63 silber-300 titan vier munich burbuja',
    'M28 3h46l-9 8H31l-5 5h43L50 39H14l9-8h24l6-7H9z'],
  ['Belrive','turbine azur paris-2 montane-110 d21 alsace16 lago37',
    'M12 21L34 3h18L31 21l21 18H34zM45 21L66 3h10L56 21l20 18H66z'],
  ['Westford','raptor mustang enduro velo gulf-gt classic crown ranger-sv buggy',
    'M4 6h80l-9 8H13zM14 18h23l7 9 7-9h23L57 37H31z'],
  ['Redline','charger viper superbird c7-sport vector belle-57 rocoso fenix77 stinger63 tempesta',
    'M8 37L31 5h13L21 37zM28 37L51 5h30L63 26l8 11H57L47 24l10-10h-3L40 37z'],
  ['Neyo','neyo neyo-el siete jade-y yang cyber zeta-7x avatar-11 flecha88 boreal22 onix-h iska volt',
    'M9 34L27 6h10l22 19 8-13h12L61 40 31 15 20 34z']
].map(([name,ids,path])=>({name,models:ids.split(' '),path}));

export function showroomBadge(model){
  const make=marques.find(m=>m.models.includes(model));
  if(!make)return '';
  return `<svg viewBox="0 0 88 42" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${make.path}"/></svg><span>${make.name}</span>`;
}
