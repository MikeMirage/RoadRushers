// Small illustrations for the mobile selector. Shared metal finishes are defined
// once per shop, so a row doesn't need four more live 3D scenes.
import {plateColors} from '../studio/p2/plate.js';
import {flameSwatches} from '../studio/p2/power.js';
import {drawLivery} from '../studio/p2/liveries.js';

export function mechanicalArt(key,grade){
  if(key==='differential'){
    const accent=['#a9b4c7','#50c8ff','#d3b2ff','#ffcb57'][grade];
    const shaft=path('M-44 -6H44V6H-44Z',metal)+path('M-46 -13H-39V13H-46Z M39 -13H46V13H39Z',accent);
    const gear=radial(14,path('M-3 -31H3L5 -22H-5Z',metal))+disc(25,metal)+disc(20,dark)+
      radial(8,disc(2,accent,0,-16))+disc(12,accent)+disc(8,dark)+disc(5,metal);
    return art(shaft+gear);
  }
  const row=['engine','gears','differential','suspension'].indexOf(key);
  return `<span class="mechanical-part" aria-hidden="true" style="background-position:${grade*100/3}% ${row*100/3}%"></span>`;
}

const metal='url(#bay-metal)',dark='url(#bay-steel)',gold='url(#bay-gold)';
const path=(d,fill)=>`<path d="${d}" fill="${fill}"/>`;
const disc=(r,fill,cx=0,cy=0)=>`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
const group=(transform,content)=>`<g transform="${transform}">${content}</g>`;
const radial=(count,part)=>Array.from({length:count},(_,i)=>group('rotate('+i*360/count+')',part)).join('');
const art=content=>`<svg class="bay-part" aria-hidden="true" viewBox="-50 -36 100 72">${content}</svg>`;
const gradient=(name,colors)=>`<linearGradient id="bay-${name}" x1="0" y1="0" x2=".28" y2="1">
  ${colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}
</linearGradient>`;

export const cardMetals=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  ${gradient('metal',['#a1aecb','#fff','#8b9bb7','#384967','#eaf6ff'])}
  ${gradient('steel',['#697992','#243148','#101722','#080a11','#39435c'])}
  ${gradient('gold',['#fff1ac','#ffce3f','#ce580e','#ffb627'])}
</defs></svg>`;

function wheel(index,tyre=false){
  const spoke=[
    'M-4 0L-4 -25H4L4 0Z','M-3 0L-6 -24H6L3 0Z',
    'M-3 0L-8 -24H-5L0 -6L5 -24H8L3 0Z','M0 0Q-1 -18 14 -23L6 -25Q-8 -17 -4 0Z'
  ];
  const rim=tyre?0:index;
  const chrome=rim===2?gold:metal;
  const tread=tyre&&index===3?radial(18,path('M-4 -34H4L5 -28H-3Z','#2c3547')):'';
  const stripe=tyre&&index===1?'#fff7df':tyre&&index===2?'#ffba15':'#353e54';
  const scale=tyre?.65:.94;
  return group('translate(6 0)',disc(33,dark)+tread)+
    group('translate(-4 0) scale(.91 1)',disc(33,'#090e19')+tread+disc(29,stripe)+disc(index===1&&tyre?24:27,'#0b0f19')+
    group('scale('+scale+')',disc(27,chrome)+disc(24,'#121827')+disc(16,dark)+
      path('M11 -13Q24 0 11 13L8 7V-7Z','#f02b32')+radial([5,6,5,12][rim],path(spoke[rim],chrome))+
      disc(9,chrome)+radial(5,disc(1.2,'#132337',0,-6))+disc(4,dark)));
}

function turbo(x,size){
  return group(`translate(${x} 0) scale(${size})`,
    path('M-8 -12L38 -11V-29H0Z',metal)+path('M34 -31H41V-9H34Z',dark)+
    disc(31,dark)+disc(29,metal)+disc(22,dark,-4,3)+disc(19,metal,-4,3)+disc(16,'#070c16',-4,3)+
    group('translate(-4 3)',radial(10,path('M0 0Q-7 -10 4 -16Q-3 -8 2 0',metal))+disc(4,gold)));
}
function pipe(x,y,size,burnt){
  return group(`translate(${x} ${y}) scale(${size})`,
    path('M-2 -15L32 -28L40 -6L5 17Z',metal)+disc(18,burnt?'#30c6ff':metal)+disc(14,dark)+disc(11,'#070b13'));
}
function wing(n){
  const blade=path('M-42 -8L27 -21L43 -11L-25 4Z',metal)+path('M-42 -8L-25 4L43 -11V-6L-26 10L-42 -3Z',dark);
  return group('translate(0 '+[13,10,3,-4][n]+')',
    path('M-21 0L-9 -1L-6 23L-23 26ZM19 -8L29 -10L34 15L19 17Z',dark)+
    (n===3?group('translate(0 13)',blade):'')+blade+
    (n>=2?path('M-42 -12L-23 -2V16L-42 5ZM25 -26L43 -16V-2L25 -13Z','#fd3449'):''));
}
function part(key,n){
  switch(key){
    case 'rims':return wheel(n);
    case 'tires':return wheel(n,true);
    case 'brakes':return disc(31,n===3?dark:metal)+
      radial(n===2?20:12,n===2?disc(1.4,'#101124',0,-26)+disc(1.3,'#101124',3,-20):
        n?path('M0 -29L-6 -17L-4 -17L2 -29Z','#191e2e'):'')+
      disc(15,dark)+radial(5,disc(2,metal,0,-10))+disc(5,'#080d1c')+
      path('M19 -24L31 -18L36 0L31 18L19 23L14 12L14 -12Z',['#515d73','#008cff','#fa2433',gold][n]);
    case 'turbo':return n===2?turbo(-22,.7)+turbo(19,.68):turbo(-4,[.65,.93,0,1.08][n]);
    case 'exhaust':return n===3?pipe(-30,-6,.67)+pipe(-6,-6,.67)+pipe(-30,17,.67)+pipe(-6,17,.67):
      n===2?pipe(-22,6,.85)+pipe(8,6,.85):pipe(-15,8,n?1.25:.88,n);
    case 'wing':return wing(n);
    case 'engine':return path('M-40 5L-16 -14L33 -13L41 9L22 29L-30 25Z',dark)+
      path('M-39 4L-18 -11L32 -12L13 6Z',metal)+
      Array.from({length:[1,2,3,4][n]},(_,i)=>group(`translate(${[-12,-25,-31,-35][n]+i*[0,27,20,16][n]} -9)`,
        path('M0 10V-9L10 -18H24V0L14 10Z',n===3?gold:metal)+path('M2 6V-7H13V6Z','#070e1c'))).join('')+
      path('M-28 12H10L7 18H-26Z','#f22e3e');
    case 'bodykit':return path('M-41 -11L-25 -23H26L42 -11L39 19L-40 19Z',metal)+
      path('M-36 -6L-16 0H16L36 -6L33 12H-33Z',dark)+
      path('M-40 -13L-12 -7L-18 -3L-39 -6ZM40 -13L12 -7L18 -3L39 -6Z','#c9fbff')+
      (n===2?[-22,-8,8,22].map(x=>disc(6,'#ffdc59',x,6)).join(''):'')+
      (n?path('M-45 16H45L39 23H-39Z',n===3?'#ff2538':dark):'')+
      (n===3?path('M-45 15V-11L-36 17ZM45 15V-11L36 17Z',gold):'');
    case 'plateStyle':return group('rotate(-10)',`<rect x="-43" y="-21" width="86" height="43" rx="5" fill="${plateColors[n]}" stroke="#c0cada" stroke-width="2"/>
      <path d="M-40 -17H-31V18H-40Z" fill="${['#1764d3','#e61439','#141516','#26965a'][n]}"/>
      <text x="4" y="8" text-anchor="middle" fill="${n===1?'#fff':'#191d2d'}" font-family="Barlow Condensed,sans-serif" font-size="22" font-weight="800">PRL 01</text>`);
    case 'lettering':return wheel(0,true)+(n?group('rotate(-14)',`<rect x="-44" y="-12" width="88" height="24" rx="4" fill="#0f1428"/><text x="0" y="7" text-anchor="middle" fill="${['','#fff','#96dfff','#ffcf34','#ff3846','#54ffc0'][n]}" font-family="Barlow Condensed,sans-serif" font-style="italic" font-size="21" font-weight="800">RACING</text>`):'');
    case 'suspension':return group('rotate(30)',path('M-6 -36H6V36H-6Z',metal)+
      Array.from({length:4+n},(_,i)=>group('translate(0 '+(i*50/(3+n)-25)+')',path('M-17 0L17 -4V2L-17 6Z',[metal,'#54ddff','#fa4870',gold][n]))).join(''));
    case 'gears':return radial(7+n*2,path('M-5 -32H5V-18H-5Z',n===3?gold:metal))+
      disc(25,n===3?gold:metal)+disc(19,dark)+radial(3+n,disc(3,metal,0,14))+disc(10,metal)+disc(5,'#111629');
  }
}

// The first four rows are the upgrade variants, three per family.
// The final rows contain category art and the stock parts.
const variants={
  rims:[32,0,1,2],tires:[33,3,4,5],brakes:[34,6,7,8],wing:[null,9,10,11],
  bodykit:[null,12,13,14],engine:[null,15,16,17],turbo:[null,18,19,20],exhaust:[35,21,22,23]
};
const categories={neon:24,flame:25,color:26,glass:27,skin:28,secondary:29,plateStyle:30,lettering:31};
export function customArt(key,value,category=false){
  if(category&&key==='lensTint'){
    const housing='M-42 -9Q-41 -22 -32 -23L35 -15Q46 -12 39 1L26 18Q22 23 10 23L-28 15Q-42 12 -42 -9Z';
    return art(path(housing,metal)+group('scale(.94 .86)',path(housing,dark))+
      [-22,7].map((x,i)=>disc(13,metal,x,i*3-3)+disc(11,'#1268a9',x,i*3-3)+
        disc(8,'#78edff',x,i*3-3)+disc(5,'white',x-2,i*3-5)).join('')+
      path('M-34 7L13 15L34 -6L21 16L14 18L-29 12Z','#c8ffff'));
  }
  if(key==='lacquer'||key==='lensTint'){
    const tone=key==='lacquer'?['#83929d','linear-gradient(125deg,#11ffff,#814aff,#f60085)','repeating-linear-gradient(45deg,#161821 0 3px,#474856 3px 6px)','linear-gradient(45deg,#ff7065,#f3ff7e,#2afbc9,#7a48ff,#ff36ae)','#474b5a','linear-gradient(130deg,#093582 28%,#50abff 44%,white 48%,#1881fa 53%,#061749 80%)','linear-gradient(150deg,#27334a,#b9d1e4 34%,#516079 47%,#19253a 53%,#b4cde8)'][value]:['#fff','#24cdff','#ff950a','#ff2a99','#9cff21'][value];
    return '<i class="bay-finish" style="--finish:'+tone+'"></i>';
  }
  if(key==='pipeStyle')return art(value===3?pipe(-28,7,.91)+pipe(4,7,.91):group('rotate('+[0,25,-67][value]+')',pipe(-13,6,1.08)));
  if(key==='nitroFx')return '<i class="bay-light-sample flame" style="--light:'+flameSwatches[[0,1,3,5][value]]+'"></i>';
  if(key==='accessory')return art(path('M-42 17L-25 8H25L42 17V21H-42Z',metal)+(value===1?path('M-23 8L-18 -9H18L23 8Z',dark)+path('M-15 -4H15V3H-15Z',gold):value===2?[-27,-9,9,27].map(x=>disc(9,metal,x,-3)+disc(7,'#8de6ff',x,-3)).join(''):value===3?path('M-37 -14H37V6H-37Z',metal)+path('M-28 -18H-3V1H-28ZM2 -18H29V1H2Z',gold):''));
  if(key==='wheelArt')return art(wheel(value)+disc(7,value===2?'#24faff':metal));
  if(key==='stopLed')return art(path('M-42 -12H42V12H-42Z',dark)+Array.from({length:9},(_,j)=>disc(3.9,value?'#ff3321':'#844740',j*9-36)).join(''));
  if(key==='sticker')return art(path(['M-20 1H20V6H-20Z','M-30 6L1 -29H22L4 -5H32L-12 30L-2 6Z','M-32 19L-11 -19H3L-18 19ZM-12 19L9 -19H23L2 19Z','M-28 -18H-10V0H-28ZM-10 0H8V18H-10ZM8 -18H26V0H8Z'][value],gold));
  const accent=['#8c9aaa','#26d4ef','#ffbd27'][value];
  if(key==='nitro')return art((value===2?[-14,14]:[0]).map(x=>group('translate('+x+' 0) rotate(16)',
    path('M-6 -30H6V-19H-6Z',metal)+path('M-12 -14Q-12 -22 0 -22T12 -14V22Q12 30 0 30T-12 22Z',accent)+
    path('M-12 -10H12V15H-12Z',dark)+path('M0 -8L-7 4H-1L-4 12L8 0H2L6 -8Z','#fff'))).join(''));
  if(key==='cage')return art('<path d="M-39 24L-30 -17L-8 -29H29L38 15L15 29L6 -17H-30L15 29M-39 24L6 -17L29 -29'+(value===2?'M-8 -29L-2 14L38 15L-8 -29':'')+'" fill="none" stroke="'+accent+'" stroke-width="5" stroke-linejoin="round"/>');
  if(key==='lightening')return art(path('M-45 12L-17 -25H32L45 14L25 28H-27Z',metal)+path('M-39 10L-15 -20H29L40 10L21 23H-25Z',dark)+path('M-13 12L1 -10L16 12H7V19H-5V12Z',accent));
  const index=(category?categories[key]:null)??variants[key]?.[value];
  return index==null?'':`<span class="custom-part" aria-hidden="true" style="background-position:${index%6*20}% ${Math.floor(index/6)*20}%"></span>`;
}

const lights=['#515468','#14ddff','#fa23dc','#8cff28','#ffb316','#9556ff'];
export function cardArt(key,value,skin){
  // The illustrated family icons show five spokes and two tailpipes.
  // Keep the exact six-spoke and quad variants in the purchase grid.
  const exact=(key==='rims'&&value===1)||(key==='exhaust'&&value===3);
  const sprite=!exact&&customArt(key,value);
  if(sprite)return sprite;
  if(skin)return '<canvas width="192" height="192" aria-hidden="true"></canvas>';
  if(key==='color'||key==='secondary'||key==='rimColor'||key==='glass'||key==='glassOpacity'){
    const glass=key.startsWith('glass');
    const tone=key==='glassOpacity'?'rgba(58,96,140,'+value+')':value;
    return `<i class="bay-finish ${glass?'glass-sample':''}" style="--finish:${tone}"></i>`;
  }
  if(key==='flame'||key==='neon'){
    const tone=key==='flame'?flameSwatches[value]:lights[value]||flameSwatches.at(-1);
    return `<i class="bay-light-sample ${key}" style="--light:${tone}"></i>`;
  }
  return art(part(key,value));
}

export function paintBadges(root,list){
  for(const canvas of root.querySelectorAll('.bay-art canvas')){
    const skin=list[canvas.closest('button').dataset.option].skin;
    drawLivery(canvas.getContext('2d'),skin,'badge');
  }
}
