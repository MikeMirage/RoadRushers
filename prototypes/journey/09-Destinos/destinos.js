// PRL · Emblemas de entorno. Trazos adaptados de league-art.js y de los escenarios de rally.
// Los nombres de las pistas solo eligen una miniatura. Nunca forman parte del marcado.
(()=>{
'use strict';
const tinta='#0b1936', marfil='#fff6ca', hielo='#f3ffff';
const ruta=(d,c)=>'<path fill="'+c+'" d="'+d+'"/>';
const disco=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const p=ruta;
const fichas={
  sahara:['Sáhara','#dc3326','#ff9426','#ffc650',
    'world-sahara sahara-palmeral sahara-macizo sahara-cumbre',
    disco(60,35,14,'#fff7ad')+
    p('M7 51Q28 39 46 47L89 62V85H7Z','#b73528')+
    p('M4 70Q32 64 48 53Q66 42 91 46L92 92H5Z','#ffe697')+
    p('M20 72Q45 61 57 54L77 48Q56 58 52 64L69 68L34 83Z','#fd8b1d')+
    p('M5 45Q15 47 25 54Q50 71 85 67L84 93H10Z','#661f31')+
    p('M8 47Q28 55 41 62Q52 68 66 68Q42 73 26 63L10 57Z','#f0541b')+
    p('M30 60Q36 43 32 33Q23 36 20 47Q16 38 24 31Q18 30 11 35Q15 22 29 26Q27 20 20 17Q34 15 36 25Q42 15 54 21Q45 22 41 28Q51 28 52 38Q44 32 38 33Q44 45 39 65Z',tinta)+
    p('M66 73Q47 76 35 72L49 81Z','#ffae30')],
  norway:['Noruega','#1555c2','#56cfff','#cdffff',
    'world-norway norway-cascade norway-eight norway-sunrise',
    p('M5 51L20 31L35 47L58 28L73 42L83 34L96 66Z','#4e94cd')+
    p('M5 66L39 16L65 51L75 33L90 54V69Z','#123269')+
    p('M16 50L39 16L63 49L50 42L43 45L36 35L30 44L27 41Z',hielo)+
    p('M39 16L51 41L43 45L36 35Z','#a0dafa')+
    p('M10 60L32 41L27 52L42 47L35 59Z','#205c9a')+
    p('M62 51L75 33L85 47L77 43L73 47L71 44Z',hielo)+
    p('M11 57L69 54L90 46V93H10Z',tinta)+
    p('M21 57L70 54L48 62L81 61L60 79L39 82L49 73L31 68L56 59Z','#4bdaf2')+
    p('M21 57L70 54L48 62L56 59ZM43 65L68 64L56 69L60 66Z',hielo)+
    p('M61 15L63 21L69 23L63 25L61 31L59 25L53 23L59 21Z',hielo)],
  sweden:['Suecia','#075161','#149e8b','#6cdbbd',
    'sweden-skog sweden-mill',
    disco(48,40,25,'#ffdc59')+
    p('M7 49L18 34L24 45L30 32L39 46L66 37L74 26L89 51L83 82H6Z','#158a74')+
    p('M6 66L20 44L32 62L62 58L73 40L89 65V86H6Z','#0c4854')+
    p('M48 13L64 36H58L72 54H63L79 71H54V80H42V71H17L33 54H24L38 36H32Z','#052b3b')+
    p('M48 16L34 36H40L28 52H37L22 68L45 64L48 65L71 68L58 52H66L54 36H61Z','#e8ffb8')+
    p('M48 16L61 36H54L66 52H58L71 68L48 65Z','#52cb8f')+
    p('M40 36L48 32L57 36H51L48 42L45 37ZM35 53L48 47L60 53L50 52L48 57L44 52Z','#0d695a')+
    p('M44 68H52V78H44Z','#ecab4d')],
  japan:['Japón','#a60b45','#f12b48','#ff9c74',
    'fuji-lake fuji-pass fuji-train',
    disco(48,41,26,'#fff8e8')+
    p('M6 50Q17 43 30 51T53 50Q71 42 89 46V68H4Z','#f97058')+
    p('M6 66L26 57L41 60L69 50L91 57V87H4Z','#af153e')+
    p('M12 20Q48 31 84 20L79 31L66 33L69 67H59L57 47H39L37 67H27L30 33L17 31ZM39 34V40H45V34ZM51 34V40H57V34Z',tinta)+
    p('M22 39H74V46H22ZM8 63Q27 65 38 63L48 66L68 60L89 61V93H11Z',tinta)+
    p('M25 29Q48 34 71 29V31L48 34L25 31ZM32 48H35L33 60H30ZM61 48H64L65 60H62Z','#f34631')+
    p('M31 70L68 67L57 73H41L49 77L43 79Z','#fa4556')],
  brasil:['Brasil','#007448','#04ae5e','#c4e847',
    'brasil-costa brasil-quedas brasil-lama',
    p('M5 45L48 15L91 45L48 76Z','#ffe25b')+
    p('M11 63Q29 41 53 51L73 31L91 38L84 86H5Z','#078054')+
    p('M17 73Q23 50 36 36Q41 21 56 20Q79 19 76 49Q74 67 55 84Z','#061d36')+
    p('M31 74Q31 48 40 35Q49 20 62 30Q74 42 54 49Q34 55 44 75Z','#fff7c0')+
    p('M13 52Q15 24 47 26L50 44L33 46Q24 51 24 60L14 63Z',tinta)+
    p('M15 50Q18 26 46 28L48 41Q31 38 23 53Z','#ff8734')+
    p('M18 42Q21 28 46 28L47 34Q28 32 18 42Z','#fff276')+
    p('M24 49L15 49Q15 57 19 59Z','#ef3835')+
    disco(56,35,5.6,'#10afbd')+disco(56,35,3.4,tinta)+disco(57,34,1.15,hielo)+
    p('M45 60L56 56L65 74L47 83Z','#f03b22')+
    p('M54 73Q71 51 90 53Q70 71 54 73ZM9 65Q25 61 42 78Q21 75 9 65Z','#68d642')+
    p('M36 76L21 60Q40 63 51 82L43 90Z','#006d57')],
  iceland:['Islandia','#291759','#7a47bd','#d494f2',
    'iceland-arenas iceland-valle iceland-lava iceland-aurora',
    p('M10 26L37 37L45 23L78 13L83 19L53 31L39 48Z','#a8fff6')+
    p('M17 30L37 37L45 23L64 17L49 31L42 46Z','#42d6bb')+
    p('M5 70L26 43L42 36L61 39L73 45L93 69V90H3Z','#402773')+
    p('M7 72L27 56L35 40L61 40L71 55L89 72L45 95Z','#0a1938')+
    p('M23 65L35 40L61 40L70 56L57 48L55 55L48 46L39 50L32 57Z','#f54c4b')+
    p('M25 23L39 32L41 19L48 29L56 17L55 32L73 26L59 38H36Z','#ff712b')+
    p('M37 40H58L50 47L57 57L48 62L57 71L39 81L45 70L38 60L48 54L43 48L33 56Z','#ff782e')+
    p('M36 40H59L49 44L44 43L39 48L38 43ZM41 32L48 36L53 26L53 36H44ZM50 47L54 57L45 62L54 71L40 78L47 70L41 61L50 55Z','#fff57d')+
    p('M15 56L25 49L19 58ZM67 59L76 62L81 70Z','#9369e5')],
  mallorca:['Mallorca','#0096b9','#35dfdb','#ffeeb0',
    'mallorca-palma mallorca-tramuntana mallorca-formentor',
    disco(66,32,14,'#ffe270')+
    p('M10 43L27 39L45 49L78 45L90 51V74H8Z','#017f9e')+
    p('M0 54L90 51V85H9Z','#034873')+
    p('M12 57L82 55L60 59H31L43 61L27 63Z','#6eede9')+
    p('M44 12L57 22V27H55V34H59V39H55L61 66H27L33 39H29V34H33V27H31V22Z',tinta)+
    p('M44 16L35 23H53Z','#ff4f39')+
    p('M37 27H51V34H37ZM36 39H52L57 64H31Z',hielo)+
    p('M35 45L53 41L55 50L33 54Z','#ff473b')+
    p('M40 65V59Q44 53 48 59V65ZM43 27H46V34H43ZM10 70L29 61L40 65L61 62L86 73L47 94Z',tinta)+
    p('M14 66L29 60L42 64L31 64L13 71ZM34 74L70 67L54 75L44 79Z','#45ebda')]
};
const indices=new Map();
for(const [clave,info] of Object.entries(fichas))for(const pista of info[4].split(' '))indices.set(pista,clave);
const contador=Symbol.for('PRL.destinos.n');
const borde='M48 1L85 10L93 18L90 49Q87 75 48 95Q9 75 6 49L3 18L11 10Z';
const placa='M48 8L82 16L86 20L83 48Q80 70 48 87Q16 70 13 48L10 20L14 16Z';
function grad(id,colores){
  return '<linearGradient id="'+id+'" x2="0" y2="1">'+colores.map(([alto,color])=>'<stop offset="'+alto+'" stop-color="'+color+'"/>').join('')+'</linearGradient>';
}
window.prlDestino=(trackId,size=38)=>{
  const clave=indices.get(trackId);
  if(!clave)return '';
  const n=Number.isFinite(size)&&size>0?Math.min(2048,Math.round(size)):38;
  const [nombre,a,b,c,,motivo]=fichas[clave];
  const id='prld-'+clave+'-'+(window[contador]=(window[contador]||0)+1);
  const url=k=>'url(#'+id+k+')';
  return '<svg xmlns="http://www.w3.org/2000/svg" class="prl-destino" data-destino="'+clave+'" width="'+n+'" height="'+n+'" viewBox="0 0 96 96" role="img" aria-label="'+nombre+'" focusable="false">'+
  '<title>'+nombre+'</title><defs>'+
  grad(id+'b',[[0,'#ecffff'],[.15,'#b3c9e4'],[.36,'#586b95'],[.49,'#426184'],[.51,'#f5ffff'],[.72,'#adbad2'],[.88,'#557192'],[1,'#d9f3ff']])+
  grad(id+'f',[[0,a],[.56,b],[1,c]])+
  '<clipPath id="'+id+'c">'+p(placa,'#fff')+'</clipPath></defs>'+
  '<path d="'+borde+'" fill="'+url('b')+'" stroke="#07152d" stroke-width="2" stroke-linejoin="round"/>'+
  p('M4 18L12 11L48 2L84 11L92 18L80 14L48 8L16 14Z','#f4ffff')+
  p('M4 20L11 23L15 47L8 49ZM92 20L85 23L81 47L88 49Z','#7186ad')+
  '<g clip-path="'+url('c')+'">'+p(placa,url('f'))+motivo+
  '<path d="M9 16L48 7L88 16L85 27Q48 10 12 30Z" fill="#fff" opacity=".11"/></g>'+
  '<path d="'+placa+'" fill="none" stroke="'+tinta+'" stroke-width="4" stroke-linejoin="round"/>'+
  '<path d="M16 17L48 10L80 17" fill="none" stroke="'+marfil+'" stroke-opacity=".62" stroke-width="1.65"/>'+
  p('M12 58L20 63Q30 76 48 87Q66 76 76 63L84 58Q74 75 48 90Q22 75 12 58Z','#f2fbff')+
  '</svg>';
};
})();
