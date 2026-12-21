// Patrocinadores originales de PRL · rótulos de competición de una tinta.
// Marcas y símbolos derivados de src/advertising-brands.js. Letras trazadas sin fuentes.
(()=>{
  'use strict';
  const eventos={
    'cup-club':'gripzen','cup-forest':'pistora','cup-mediterranean':'rimnex',
    'cup-desert':'torqiva','cup-winter':'brakvolt','cup-pyrenees':'gripzen',
    'cup-reunion':'torqiva','cup-tokyo':'pistora','cup-bund':'rimnex',
    'club-open':'torqiva','sport-open':'brakvolt','masters-open':'gripzen'
  };
  const p=d=>'<path d="'+d+'"/>';
  const trazo=(d,n)=>'<path fill="none" stroke="currentColor" stroke-width="'+n+'" d="'+d+'"/>';
  const grupo=(t,h)=>'<g transform="'+t+'">'+h+'</g>';
  const letras=arr=>arr.map(([x,d])=>grupo('translate('+x+' 0)',p(d))).join('');
  const marcas={
    // Doble huella de neumático y cortes inclinados en la rotulación.
    gripzen:grupo('translate(6 5) skewX(-10)',p('M0 0H11L21 8.5L11 17L21 25.5L11 34H0L10 25.5L0 17L10 8.5ZM17 0H27L37 8.5L27 17L37 25.5L27 34H17L27 25.5L17 17L27 8.5Z'))+
      grupo('translate(49 9) skewX(-13)',letras([
        [0,'M6 0H22V6H9L7 8V18L9 20H15V16H11V11H22V22L18 26H5L0 21V6Z'],
        [25,'M0 0H18L22 4V13L17 17L22 26H14L9 17H7V26H0ZM7 6V12H14L15 11V7L14 6Z'],
        [50,'M0 0H7V26H0Z'],
        [60,'M0 0H17L21 4V14L17 18H7V26H0ZM7 6V12H13L14 11V7L13 6Z'],
        [84,'M0 0H21V5L10 20H21V26H0V21L11 6H0Z'],
        [108,'M0 0H18V6H7V10H17V16H7V20H18V26H0Z'],
        [129,'M0 0H7L15 14V0H21V26H14L6 12V26H0Z']
      ])),
    // Cubo de transmisión y contraformas circulares.
    torqiva:p('M14 2H26L28 8L34 14L40 16V28L34 30L28 36L26 42H14L12 36L6 30L0 28V16L6 14L12 8ZM20 12A10 10 0 1 0 20 32A10 10 0 1 0 20 12ZM16 22L18 18H22L24 22L22 26H18Z')+
      grupo('translate(44 10.5)',letras([
        [0,'M0 0H20V5H13V23H7V5H0Z'],
        [21,'M12 0A12 11.5 0 1 1 12 23A12 11.5 0 1 1 12 0ZM12 5A6 6.5 0 1 0 12 18A6 6.5 0 1 0 12 5Z'],
        [48,'M0 0H12Q21 0 21 8Q21 13 16 15L22 23H15L10 16H6V23H0ZM6 5V11H12Q15 11 15 8Q15 5 12 5Z'],
        [71,'M12 0A12 11.5 0 0 1 21 19L26 26H19L16 22Q14 23 12 23A12 11.5 0 1 1 12 0ZM12 5A6 6.5 0 1 0 12 18A6 6.5 0 1 0 12 5Z'],
        [98,'M0 0H6V23H0Z'],
        [106,'M0 0H7L13 16L19 0H26L16 23H10Z'],
        [129,'M0 23L10 0H16L26 23H19L17 18H9L7 23ZM10 13H16L13 6Z']
      ])),
    // Rotor de freno y placa invertida en la segunda mitad del nombre.
    brakvolt:p('M19 3A19 19 0 1 0 19 41A19 19 0 1 0 19 3ZM23 6L8 24H17L14 38L30 18H21ZM6 17A2 2 0 1 1 10 17A2 2 0 1 1 6 17ZM27 27A2 2 0 1 1 31 27A2 2 0 1 1 27 27Z')+
      grupo('translate(44 9) skewX(-9)',letras([
        [0,'M0 0H13L17 4V10L14 13L17 16V22L13 26H0ZM6 5V10H11V5ZM6 15V21H11V15Z'],
        [19,'M0 0H13L17 4V13L13 17L18 26H11L7 17H6V26H0ZM6 5V12H11V5Z'],
        [38,'M0 26L6 0H14L20 26H14L13 21H7L6 26ZM8 16H12L10 6Z'],
        [60,'M0 0H6V10L12 0H19L11 13L19 26H12L6 16V26H0Z']
      ]))+
      p('M127 5H200L194 39H121ZM130 11H136L138 26L145 11H151L140 33H133ZM154 11H165L168 15L165 29L161 33H150L147 29L150 15ZM155 16L153 28H160L162 16ZM171 11H177L174 28H182L181 33H167ZM179 11H196L195 16H190L187 33H181L184 16H178Z'),
    // Pistón de dos aros y letras de bloque con remates de competición.
    pistora:grupo('translate(5 4) scale(.88) rotate(-15 18 19)',p('M3 0H33V5H3ZM3 8H33V20H24L22 23V27A8 8 0 1 1 14 27V23L12 20H3ZM18 29A4 4 0 1 1 18 37A4 4 0 1 1 18 29ZM14 12H22V16H14Z'))+
      grupo('translate(44 7)',letras([
        [0,'M0 0H16L20 4V15L16 19H7V30H0ZM7 6V13H13V6Z'],
        [23,'M0 0H13V5H10V25H13V30H0V25H3V5H0Z'],
        [39,'M5 0H19V6H7V11L19 16V25L14 30H0V24H12V20L0 15V5Z'],
        [61,'M0 0H20V6H13V30H6V6H0Z'],
        [84,'M4 0H16L20 4V26L16 30H4L0 26V4ZM7 6V24H13V6Z'],
        [107,'M0 0H16L20 4V15L16 19L21 30H13L9 19H7V30H0ZM7 6V13H13V6Z'],
        [131,'M0 30L7 0H17L24 30H17L16 24H8L7 30ZM9 18H15L12 6Z']
      ])),
    // Llanta de cinco radios y monolínea técnica.
    rimnex:trazo('M21 4A18 18 0 1 1 21 40A18 18 0 1 1 21 4ZM21 4V22L4 16M21 22L38 16M21 22L10 37M21 22L32 37',4.6)+
      p('M21 16A6 6 0 1 1 21 28A6 6 0 1 1 21 16Z')+
      grupo('translate(50 12)','<g stroke-linejoin="round">'+trazo('M0 23V0H13Q18 0 18 5V6Q18 11 13 11H6L19 22M27 -2V23M37 23V0L47 13L57 0V23M67 23V0L85 20V-2M113 0H95V20H113M96 10H111M119 -1L146 22M119 22L146 -1',5.4)+'</g>')
  };
  window.prlPatrocinador=eventId=>{
    if(typeof eventId!=='string'||!Object.hasOwn(eventos,eventId))return '';
    const marca=eventos[eventId],nombre=marca.toUpperCase();
    return '<svg xmlns="http://www.w3.org/2000/svg" class="prl-patrocinador" data-marca="'+marca+
      '" role="img" aria-label="'+nombre+'" focusable="false" width="100" height="22" viewBox="0 0 200 44" fill="currentColor" fill-rule="evenodd"><title>'+
      nombre+'</title>'+marcas[marca]+'</svg>';
  };
})();
