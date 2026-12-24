import {studioSeries as series} from './series.js'
import {racing,drawRacing} from './racing.js'

// The collection is painted in normalized panel coordinates, independent
// of texture resolution. All motifs, race marks and numerals are local art.
const collection={
  c992:[
    ['pass','Paso alpino',92,'123e98','8ee7ff','2f3345','ff5039'],
    ['stallion','Corcel de Suabia',19,'f7e8cb','d22d44','ac7438','eab539'],
    ['ibex','Rey del puerto',71,'184443','81e3bc','d59e52','ffe8b0'],
    ['comet','Cometa de hielo',86,'382565','67ddff','56557b','fa5992'],
    ['lynx','Lince ártico',43,'e3f6ff','31879d','2e344a','ff7456'],
    ['bolt','Pulso eléctrico',64,'efbe13','363953','272837','f24a31'],
    ['rose','Rosa del Rin',32,'561337','ffb095','c08854','ed3553'],
    ['swallow','Costa azul',58,'31b6d7','eae9d8','eae9d8','ff5429'],
    ['piston','Seis opuestos',6,'f43b32','ffdd89','343544','71889e'],
    ['falcon','Halcón negro',11,'171b2b','dfac45','deb357','cc3657']
  ],
  s15:[
    ['sakura','Sakura nocturna',15,'29234d','ff86aa','d58a52','6056ca'],
    ['tanuki','Tanuki turbo',55,'dc7242','f9ce70','573f4d','48bbad'],
    ['ramen','Ramen de guardia',88,'fff4d9','f63c48','e33327','2f9db6'],
    ['moon','Luna carmesí',37,'0c324e','f94454','d78848','30c2da'],
    ['lantern','Farol de Kioto',64,'c3193b','ffbd52','ffbe51','532963'],
    ['fold','Vuelo de papel',21,'66c9d7','f8eee3','fc6338','ff553a'],
    ['mount','Nieve en Fuji',39,'193988','75f3ef','fff5cc','f7426b'],
    ['vinyl','Radio Tokio',90,'901e6b','ffbe29','ffc153','36eed1'],
    ['maple','Puerto de otoño',46,'fabe46','ea3528','394765','ad3250'],
    ['golden-buddha','The Golden Buddha',8,'171226','f8c45a','d69c40','943031']
  ],
  'c7-sport':[
    ['ray','Mantarraya',7,'024672','15d4d8','fff3d4','ff6458'],
    ['helmet','Última vuelta',17,'ffbe0e','e63835','263557','1766b4'],
    ['jet','Mach uno',64,'fff5d7','246db5','cf243e','fe403f'],
    ['burn','Goma caliente',99,'2b2044','ff4250','f3ac24','ffc425'],
    ['owl','Búho nocturno',31,'43327c','ba84fa','72e0e7','2cdeca'],
    ['gator','Pantano',52,'3c9562','ffae38','ffd55d','b8ea47'],
    ['tide','Marea roja',23,'b3193c','f99540','fff8dc','3ad6da'],
    ['orbit7','Cabo lunar',8,'111d3e','e961ff','49ebff','30d5ff'],
    ['cruise','Atardecer',56,'ffc5bf','f6356e','153651','ffac26'],
    ['spark','Chispa V8',88,'f1ead6','cb293e','184da2','2d86ef']
  ],
  apex:[
    ['wave','Mar de Japón',7,'07479c','ff492f','fff7dd','29cfee'],
    ['kitsune','Zorro de Inari',23,'d82c42','ffa527','ffce39','eb394a'],
    ['oni','Oni de medianoche',66,'291e56','ef3056','0deace','28dcd6'],
    ['koi','Koi de fuego',18,'f6efd2','ef4023','e43425','0b8a9a'],
    ['ryu','Dragón de jade',88,'055649','f9b622','ffba29','26ca86'],
    ['shogun','Guardia imperial',11,'181c35','e53238','ffa921','f9ba29'],
    ['neko','Siete vidas',77,'f7ba26','e43742','100f26','26c7cc'],
    ['tora','Tigre de neón',46,'c82177','ffc321','88ffe2','3ebccb'],
    ['tsuru','Grulla del alba',39,'c4eced','ed2b3e','d72e44','166c8c'],
    ['shinobi','Sombra de Osaka',4,'412f96','4eead8','39dfd6','f84849']
  ],
  stratos:[
    ['falcon','Halcón alpino',1,'007054','e82433','efe9cd','f5b727'],
    ['wolf','Loba de Roma',14,'9b142c','f59028','ffaf37','827fa1'],
    ['scorpio','Picadura',8,'f78c26','a8162b','222331','ffc72a'],
    ['centurion','Centurión',16,'162940','e03c31','cfa04e','e4af55'],
    ['bull','Novillo de fuego',22,'d7321c','ffc024','171b2a','86372e'],
    ['ibex','Paso de montaña',31,'e1e6d2','165f57','ad362a','db552d'],
    ['swallow','Viento del sur',55,'1984ba','ff6344','ffe6bc','115081'],
    ['sol','Sol de Sicilia',90,'ebc029','ee4a28','f45722','13526a'],
    ['rose','Rosa salvaje',27,'064b47','fa3f64','f4d7ab','88bc3f'],
    ['kraken','Abismo',54,'131f49','ad6ce1','1ccee8','24cacd']
  ],
  velo:[
    ['cobra','Mordedura',42,'483799','ffd739','ebbd2b','97ce43'],
    ['shark','Aleta roja',58,'2177b0','ee3849','f8f2dc','51cee7'],
    ['skull','Calavera ardiente',13,'17182a','f23d22','fe7c36','ffcc24'],
    ['panther','Pantera de asfalto',69,'f5a42a','da283b','1b2037','5150a3'],
    ['orbit','Órbita lunar',61,'122850','f86a28','ece7df','38d7dd'],
    ['bolt','Alta tensión',99,'fecb1f','1472dc','2a52ca','ff6626'],
    ['cherry','Doble explosión',2,'ffcccb','f12040','d92332','24b588'],
    ['piston','Pistón alado',53,'be2435','faaa2e','fff4d8','91bdcc'],
    ['ghost','Fantasma fugaz',0,'2b2342','9befcf','92f4cf','ba68d9'],
    ['hare','Liebre de Bonneville',36,'059a90','fa3631','f8eed5','fdbc2b']
  ],
  raptor:[
    ['mesa','Sol de Sonora',21,'d65c24','ffca31','ffdd51','0b8c79'],
    ['howl','Luna del coyote',17,'213e68','f2af39','fe772c','718eaa'],
    ['bison','Bisonte',45,'392e37','eb792b','f8c14a','b97242'],
    ['lucha','Máscara de oro',91,'c81a3d','ffc42c','ffcf41','27bfbd'],
    ['gecko','Gecko ácido',63,'12615c','d4ed23','cfea21','ed5d33'],
    ['runner','Correcaminos',28,'169db4','ff5a24','ffc522','ffcd25'],
    ['lynx','Lince del cañón',5,'eeac38','dc3d2d','24324b','90593a'],
    ['condor','Cóndor andino',80,'3b285f','f34e36','e65743','e6ae31'],
    ['visitor','Área prohibida',51,'2c1851','40dfab','42dfb1','e94892'],
    ['bear','Oso de la sierra',74,'8f392b','ffb236','ffbd45','196457']
  ]
}
// Rotate the graphic plates, keep each driver's twenty finishes local.
const origins=['c992','s15','apex','stratos','velo','raptor','c7-sport']
for(const [i,c] of series.entries()){
  const key=origins[i%origins.length],art=collection[key],race=racing[key]
  collection[c.id]=art.map((_,j)=>{
    const [motif,title,n,ink,accent,rim,foil]=art[(j+i)%10]
    return [motif,title,(n+i*7)%99+1,j===0?c.paint.slice(1):ink,accent,rim,foil]
  })
  racing[c.id]=race.map((r,j)=>({...r,car:c.id,id:c.id+'-racing-'+r.motif,number:String(1+(+r.number+i*3)%99).padStart(2,'0'),layout:(j+i)%10}))
}
export const skins=Object.fromEntries(Object.entries(collection).map(([car,list])=>[car,
  list.map(([motif,name,n,paint,accent,rim,foil],i)=>({
    id:car+'-'+motif,car,motif,name,number:String(n).padStart(2,'0'),layout:i%5,
    paint:'#'+paint,accent:'#'+accent,rim:'#'+rim,foil:'#'+foil
  })).concat(racing[car])
]))
// Previous award bodies. Preserve the selected finish by collection and index.
export const priorBody={
 julia:'stratos',vier:'apex',classic:'raptor',buggy:'apex',titan:'apex',s15:'velo',c992:'velo',vector:'apex',nord:'stratos',jag:'raptor',stern:'raptor',
 woking:'raptor',miura:'stratos',cuneo:'apex',testa:'velo',
 'c7-sport':'apex',delta:'apex',turbine:'stratos',hakone:'stratos',aichi:'velo',rotor:'raptor',
 midori:'apex',mustang:'velo',charger:'apex',viper:'apex',superbird:'apex',dune:'raptor',
 trailmaster:'velo',borough:'velo',kafer:'raptor',hachiro:'stratos',rosso:'raptor',enduro:'velo',volt:'raptor'
}
export function fittedSkin(model,value){
  const prior=priorBody[model]
  if(!prior||typeof value!=='string'||!value.startsWith(prior+'-'))return value
  const index=skins[prior].findIndex(item=>item.id===value)
  return skins[model][index]?.id??value
}

const K='#101328',W='#fff5db',R='#f03b32',Y='#ffbf29',C='#39d7df',N='#32405c'
const tau=Math.PI*2
// Fill, keyline and reflection helpers keep each insignia editable. Positive
// angles go clockwise. Emblems use a 100-unit square with a 4-unit bleed.
function emblem(ctx,s){
  const A=s.accent,B=s.foil
  const p=(color,d,width=0,line=K)=>{
    const path=new Path2D(d)
    if(width){ctx.strokeStyle=line;ctx.lineWidth=width;ctx.stroke(path)}
    if(color){ctx.fillStyle=color;ctx.fill(path)}
  }
  const l=(color,d,w=2)=>p(null,d,w,color)
  const e=(color,x,y,rx,ry=rx,w=0,stroke=K)=>{
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,tau)
    if(w){ctx.lineWidth=w;ctx.strokeStyle=stroke;ctx.stroke()}
    ctx.fillStyle=color;ctx.fill()
  }
  const at=(x,y,angle,draw)=>{ctx.save();ctx.translate(x,y);ctx.rotate(angle);draw();ctx.restore()}
  const pair=draw=>{draw();ctx.save();ctx.translate(100,0);ctx.scale(-1,1);draw();ctx.restore()}
  const spin=(count,draw,r=0)=>{for(let j=0;j<count;j++)at(50,50,r+j*tau/count,()=>draw(j))}
  const star=(x,y,r,color=W)=>at(x,y,0,()=>{
    ctx.scale(r/10,r/10);p(color,'M0-12Q1-1 9 0Q1 1 0 12Q-1 1-9 0Q-1-1 0-12')
  })
  const disc=(color=A,x=50,y=50,r=41)=>{
    e(color,x,y,r,r,8,W);e(color,x,y,r,r,4)
  }
  const fang=(x,y,r=1)=>at(x,y,0,()=>{ctx.scale(r,r);p(W,'M0 0L8 0L4 12Z')})
  const eye=(color=Y)=>{p(color,'M20 42L43 51Q27 59 20 42Z',4);e(K,33,49,2,4)}
  switch(s.motif){
    case 'sakura':
      disc(B)
      spin(5,()=>{
        p(A,'M0 4Q-26 -18 -9 -40L0 -33L9 -40Q26 -18 0 4Z',5)
        p(W,'M-2 -9Q-16 -17 -9 -31Q-9 -21 -2 -9Z')
        l(K,'M0 -5V-18',2);e(Y,0,-18,3)
      },.1)
      e(Y,50,50,9,9,5);star(50,50,6);star(82,18,9);star(12,57,6);break
    case 'tanuki':
      disc(B)
      pair(()=>{e(K,24,31,14);e(A,24,31,8)})
      p(A,'M50 22Q79 21 88 61Q74 85 50 86Q26 85 12 61Q21 21 50 22Z',7)
      pair(()=>{p(K,'M17 56Q21 30 47 48L47 60Q38 73 17 56Z');e(W,35,52,6);e(K,37,53,3)})
      e(W,50,67,18,10);e(K,50,61,7,5)
      p(B,'M45 24Q47 3 77 9Q71 30 45 24Z',5)
      l(K,'M48 23L63 16M50 63V68Q58 76 61 67M50 68Q42 76 39 67',2);break
    case 'ramen':
      disc(A)
      l(K,'M50 51L87 7M57 56L97 19',6)
      l(Y,'M26 46C12 24 37 18 41 30S51 41 51 29S64 18 70 25',6)
      p(W,'M9 43H91Q87 70 63 78V85H37V78Q13 70 9 43Z',7)
      e(Y,52,44,36,7,3);e(W,42,41,13,9,4);e(R,42,41,6)
      p(B,'M16 54H84L79 63H21Z');l(K,'M30 69Q50 80 70 69',3);star(23,15,8);break
    case 'moon':
      disc(A)
      e(K,59,36,29);e(W,53,28,18);e(K,61,23,17)
      p(K,'M3 75L17 51L24 62L44 36L68 63L83 46L98 75L52 94Z')
      p(B,'M22 73L44 40L65 65L44 53L49 68L39 59Z')
      l(W,'M7 76H53M41 83H79M59 70H94',4);star(21,36,9);star(73,34,6);break
    case 'lantern':
      disc(B)
      p(K,'M37 9H63V21H37ZM35 72H65V81H35ZM43 81H57L60 97L50 92L40 97Z')
      e(A,50,47,31,29,7)
      for(let j=-2;j<=2;j++)l(K,'M23 '+(46+j*8)+'Q50 '+(53+j*7)+' 77 '+(46+j*8),1.7)
      e(W,50,47,17,20,4)
      p(R,'M48 31L39 51H48L44 63L61 43H52L57 31Z');star(13,38,8);star(86,62,8);break
    case 'fold':
      disc(B)
      p(A,'M6 50L94 15L68 85L46 65L31 82L32 60Z',7)
      p(K,'M92 18L32 61L32 80L46 64L68 83L46 59Z')
      p(C,'M41 64L72 39L40 70Z');p(Y,'M9 51L32 54L60 36Z')
      l(W,'M7 73L23 64M20 88L28 81M41 93L54 80',4);star(30,21,10);break
    case 'mount':
      disc(B)
      e(Y,66,29,14)
      p(K,'M-1 75Q19 68 38 26H57Q76 66 101 75L50 91Z',4)
      p(W,'M26 53L41 29H55L71 55L55 44L53 52L46 43L37 56L38 45Z')
      p(A,'M17 71L41 56L34 70L57 55L52 66L69 63L86 72L51 87Z')
      l(W,'M4 67Q17 61 35 69M40 78Q60 68 91 78M10 34H31M64 39H91',4);break
    case 'vinyl':
      disc(A)
      e(K,46,51,34)
      for(const r of [18,23,28])l(B,'M'+(46-r)+' 51Q'+(46-r)+' '+(51-r)+' 46 '+(51-r),2)
      e(R,46,51,13);e(W,46,51,5)
      p(B,'M60 45V20L95 12V30L73 35V58Q73 69 57 69C37 67 43 45 60 45Z',6)
      star(23,66,9);star(43,14,6);star(80,75,12);break
    case 'maple':
      disc(B)
      p(A,'M48 75L16 79L25 66L2 47L20 49L16 27L36 41L36 18L43 24L50 3L57 24L64 18L64 41L84 27L80 49L98 47L75 66L84 79L52 75L50 98Z',6)
      l(K,'M50 82V31M50 70L26 46M50 70L74 46M28 68H72',3)
      p(Y,'M44 44L50 18L52 38L48 35Z');star(79,14,7);break
    case 'golden-buddha': {
      // Embossed portrait, concentric aureole and lacquered sun.
      const deep='#431e23',gold='#ffcf60',shine='#ffefac',shade='#a95419'
      const tone=ctx.createLinearGradient(19,15,71,83)
      for(const [t,c] of [[0,shade],[.24,shine],[.46,gold],[.78,'#ec9326'],[1,shine]])tone.addColorStop(t,c)
      e(K,50,50,47,47,2,gold);e(B,50,50,41,41,2,gold)
      spin(24,j=>{p(j%2?gold:shine,'M-1 -40L0 -30L1 -40Z')})
      e(deep,50,50,33,33,2,gold)
      pair(()=>{
        p(tone,'M49 60Q43 74 29 75L17 84Q28 91 50 94Z',3,deep)
        p(gold,'M32 43C18 34 23 53 26 62Q28 70 34 63Z',3,deep)
        l(shade,'M27 47L29 56',2)
      })
      p(tone,'M50 21Q27 20 31 49L34 62Q37 69 47 73H53Q63 69 66 62L69 49Q73 20 50 21Z',4,deep)
      p('#e79322','M57 31Q69 40 62 59L54 69Q69 65 68 38Z')
      p(shine,'M34 42Q39 34 50 34L41 32L34 35Z')
      e(deep,50,17,9,9,2,gold)
      p(deep,'M29 44C24 8 76 8 71 44L63 34Q50 29 37 34Z',2,gold)
      for(const [y,n] of [[17,2],[23,4],[28,5]])for(let j=0;j<n;j++)
        e(tone,50+(j-(n-1)/2)*6.8,y,2.3)
      pair(()=>{
        l(deep,'M34 44Q40 39 47 46',2.1)
        p(deep,'M34 48Q40 51 46 49Q40 55 34 48Z')
        l(shine,'M36 55L41 56',1.3)
        l(deep,'M22 83Q34 85 41 76',1.7)
      })
      e(B,50,39,2.3);l(shade,'M50 47L47 56Q50 59 53 56',1.9)
      p(deep,'M42 61Q50 65 58 61Q50 70 42 61Z')
      l(shine,'M47 67L53 67',1.6)
      l(deep,'M29 80Q50 89 70 75M45 92Q66 88 76 80',2.4)
      star(15,32,6,shine);star(84,68,7,shine)
      break
    }
    case 'golden-lotus':
      e(K,50,50,45,45,2,A);e(B,50,50,39,39,1.4,A)
      spin(8,()=>{
        p(A,'M0 -36Q15 -20 0 -4Q-15 -20 0 -36Z',3,K)
        p(W,'M0 -32Q9 -21 0 -11Z')
      })
      spin(8,()=>p(A,'M0 -45L3 -34L0 -29L-3 -34Z'),Math.PI/8)
      e(K,50,50,10,10,2,A);star(50,50,7,W);break
    case 'ray':
      disc(B)
      p(K,'M48 58Q70 74 53 97Q63 78 44 69Z')
      p(A,'M4 24Q24 29 37 25L45 18L50 24L56 18L63 25Q76 30 96 24Q88 51 59 61L50 75L41 61Q10 50 4 24Z',7)
      pair(()=>{
        p(W,'M11 30Q24 38 39 31Q27 45 47 60Q25 55 11 30Z')
        p(K,'M24 34L46 37Q32 45 24 34Z');e(Y,36,37,2)
        l(K,'M22 44L33 50M29 52L38 56',2)
      })
      star(73,72,8);break
    case 'helmet':
      disc(B)
      p(W,'M15 48C15 4 75 5 81 45L72 51L87 67L83 79H29L20 68Z',8)
      p(A,'M19 39Q23 13 56 17L37 31L63 29L48 38Z')
      p(K,'M36 43L84 40L79 56L44 64Z');p(B,'M45 47L79 44L72 52L56 56Z')
      p(A,'M26 59L34 62L47 74H30Z');l(K,'M62 68H76M66 72H80',3)
      e(Y,35,51,8,8,5);e(K,35,51,4);star(64,29,9)
      break
    case 'jet':
      disc(B)
      p(Y,'M14 87L28 58L43 75L10 95L20 81Z',6)
      p(A,'M23 52L11 56Q16 38 39 36L65 62Q64 79 42 89L46 73Z',6)
      p(W,'M23 57Q35 17 87 10Q83 64 43 76Z',7)
      p(A,'M57 21Q74 14 84 13L78 39Z')
      e(K,54,44,13);e(C,54,44,8);star(50,40,6);star(20,22,9);star(80,72,10)
      break
    case 'burn':
      p(A,'M11 74Q3 50 35 25L35 45L56 6L62 35L90 11L83 49Q99 82 54 93Z',9,W)
      p(B,'M19 64L33 39L43 55L57 27L61 51L82 34L80 62Z',4)
      e(K,47,62,31,31,5);e(W,47,62,22)
      at(47,62,0,()=>{
        for(let i=0;i<6;i++)at(0,0,tau*i/6,()=>p(K,'M-3-5L-8-19L5-18L3-5Z'))
        e(A,0,0,7,7,4)
      })
      star(68,48,9);break
    case 'owl':
      disc(A)
      p(N,'M10 16L39 29L50 24L64 29L90 16L84 61L50 88L15 60Z',6)
      pair(()=>{
        p(W,'M16 36Q35 36 48 50L46 70Q25 67 16 36Z')
        e(B,33,51,12,12,4);e(K,35,50,7);e(W,32,47,3)
        p(K,'M13 31L49 47L48 51L20 40Z')
      })
      p(Y,'M42 62L50 54L58 62L50 74Z',4);star(48,15,9)
      break
    case 'gator':
      disc(A)
      p(B,'M9 55L16 30L25 34L27 18L40 29Q57 20 61 44L82 43L89 36L96 57L84 73L39 80L11 68Z',7)
      p(K,'M21 49Q50 61 93 52L81 69L37 70Z')
      for(let i=0;i<5;i++)fang(33+10*i,54+Math.sin(i)*2,.86)
      e(W,45,39,10,10,4);e(K,49,39,3,6);e(K,84,47,3)
      l(K,'M17 59L25 63M22 65L29 68',3);star(73,25,9)
      break
    case 'tide':
      disc(A)
      p(B,'M7 75Q24 68 30 43Q43 7 80 30L92 47L73 41L79 53Q62 39 57 55Q50 73 89 65L79 79Q48 99 7 75Z',7)
      p(W,'M31 48Q44 17 77 32L85 42L72 37L69 45L62 40L57 47L49 43L49 55L41 50L36 62Z')
      p(K,'M20 76Q42 72 47 58Q46 76 74 79Q53 87 20 76Z')
      for(const [x,y,r] of [[21,32,5],[13,44,3],[72,58,4]])e(W,x,y,r,r,3)
      star(62,17,9);break
    case 'orbit7':
      disc(K)
      for(const [x,y] of [[27,21],[66,17],[28,82],[79,64]])star(x,y,6)
      e(A,50,50,28,28,5,W)
      l(B,'M28 47Q47 54 71 39M34 63L60 68',5)
      p(B,'M20 49Q-18 83 50 54Q112 27 75 35L73 29Q127 17 56 62Q-23 99 18 43Z',4)
      star(49,32,9);star(81,44,8);break
    case 'cruise':
      disc(A)
      e(B,55,42,26)
      for(let i=0;i<4;i++)l(A,'M23 '+(42+i*6)+'h60',2+i*.6)
      p(K,'M16 67Q46 78 85 58L80 77Q55 93 32 82ZM21 75Q40 58 34 33L38 32Q46 59 30 77Z')
      p(K,'M36 33Q20 15 8 41L26 32L16 49L37 37Q60 44 56 55L62 42L45 32L64 31Q51 14 37 29Q37 13 23 13Z')
      l(W,'M63 20L68 23L75 18M49 79L68 75',3);star(75,47,7)
      break
    case 'spark':
      disc(B)
      pair(()=>{
        p(W,'M11 27L41 20L47 44L17 53Z',6)
        l(K,'M14 34L43 27M15 41L44 34',3)
        l(K,'M30 46L56 76',13);l(W,'M30 46L56 76',6)
        e(A,30,44,5,5,3)
      })
      p(Y,'M56 8L31 54H48L41 92L70 40L53 43Z',6);star(80,64,9)
      break
    case 'wave':
      disc(A,55,47,38)
      p(Y,'M20 56L43 42L49 43L63 35L92 57Z')
      p(W,'M42 48L62 35L78 47L66 43L64 48L59 43L52 47L54 43Z')
      p(K,'M2 71C27 73 28 55 30 41C35 10 83 6 86 43C58 18 40 63 68 69L96 53L87 78L47 94Z',7,W)
      p(B,'M5 69C41 62 20 14 65 19C37 26 41 63 64 72C37 71 45 53 40 40Q31 72 5 69')
      p(W,'M23 56Q32 51 31 34Q37 34 37 24C55 3 87 14 89 42L83 37L83 49L74 38L67 44L69 34L57 41L61 31L46 42L50 30L39 41Z',3)
      p(B,'M5 71C43 81 25 59 40 55C51 83 68 80 89 58L77 82L48 91Z')
      p(W,'M5 70Q32 79 38 61Q38 85 5 70M34 80Q67 88 72 62L78 68L94 52L87 73L83 68L76 78L78 71Q64 92 34 80')
      e(W,57,46,3);e(W,63,52,2);e(W,26,32,3);e(B,72,34,2)
      break
    case 'kitsune':
      disc(A)
      p(W,'M9 7L39 25Q50 22 61 25L91 7L87 48L92 61L81 62L83 71L60 82L50 94L40 82L17 71L19 62L8 61L13 48Z',7)
      pair(()=>{
        p(B,'M15 16L34 29L23 44ZM17 58L30 59L41 69L17 65L31 64ZM21 48L28 35L44 45L30 41Z')
        p(K,'M18 45Q23 52 43 51Q28 65 18 45Z')
        l(K,'M33 68L42 74L50 70',2.4)
        p(A,'M46 59L40 66L45 64Z')
      })
      p(B,'M50 25L55 37L50 47L45 37ZM44 80H56L50 88Z')
      p(K,'M43 64Q50 60 57 64L50 71Z')
      break
    case 'oni':
      disc(B)
      p(A,'M10 42L26 25L47 32L67 23L90 42L83 74L66 77L62 92L38 92L34 77L17 74Z',7)
      pair(()=>{
        p(Y,'M32 36Q10 29 15 3L38 31Z',4)
        p(K,'M7 28L39 43L48 56L38 61L18 55Z')
        eye(B)
        p(K,'M21 65Q41 59 50 70L50 86L33 80Z')
        p(W,'M26 78L22 57L36 74Z',3)
        fang(36,67,.78)
        l(K,'M40 59L45 63L50 61',3)
      })
      p(Y,'M50 26L55 37L50 48L45 37Z')
      break
    case 'koi':
      disc(B)
      p(K,'M21 19Q55 8 74 37L92 40L80 50Q83 64 62 74L74 97L50 83L28 92L38 71Q15 58 31 40L8 35Z')
      p(W,'M24 19Q52 14 66 34C92 70 33 64 53 82L34 89L45 75C29 56 64 53 46 41L24 39Z')
      p(A,'M19 14Q62 16 66 36Q53 48 32 38L24 43L21 27L14 22Z',3)
      e(W,31,26,5);e(K,30,26,3)
      p(A,'M55 46L74 37L73 54L83 63L61 60L49 68L45 58ZM46 74L54 73L61 87L50 82L39 85Z')
      l(W,'M50 25Q60 28 60 35M15 48Q6 73 29 77M77 21Q88 24 91 31',3)
      l(K,'M54 48Q60 51 61 45Q66 50 68 44M51 55Q55 59 58 53Q63 59 66 51')
      e(W,23,58,4);e(W,74,75,3)
      break
    case 'ryu':
      disc(Y)
      p(K,'M7 50L22 37L10 27L38 27L51 16L49 4L61 13L89 7L75 23L98 28L77 40L92 58L68 52L69 77L55 63L47 76L17 69L34 59L15 59Z',5,W)
      p(B,'M8 50L26 38L21 32L44 32L62 18L85 14L63 29L83 31L63 39L79 49L58 43L43 57L18 55Z')
      p(K,'M20 48L17 43L29 45ZM33 34L61 31L44 46Z')
      p(W,'M33 33L53 34L44 39ZM30 60L47 60L37 71Z')
      e(K,44,35,2.3)
      p(B,'M58 52C94 79 53 104 19 76C41 86 70 82 53 64L78 67L64 64Z',5)
      l(W,'M23 53C1 75 6 19 47 15M26 55Q18 81 49 79')
      break
    case 'shogun':
      disc(A)
      p(K,'M13 56Q10 22 49 17Q89 20 87 56L98 75L74 71L79 83L50 95L21 83L26 71L2 75Z',5,W)
      pair(()=>{
        p(B,'M45 40Q24 40 7 10Q12 53 47 49Z',3)
        p(W,'M21 52L46 58L35 63Z')
        p(A,'M16 63L29 66L12 68ZM31 73L44 67L50 73L50 85L38 81Z')
        l(K,'M38 75L45 77M23 23L29 28')
      })
      p(Y,'M50 4L59 27L50 43L41 27Z',5)
      e(R,50,27,4)
      l(W,'M28 32Q50 44 72 32',2)
      break
    case 'neko':
      disc(B)
      p(W,'M13 16L33 29L50 27L68 13L72 41Q82 55 63 66L69 86L16 82L23 65Q3 53 14 37Z',5)
      p(A,'M17 22L28 29L19 34ZM49 28L65 20L67 42Z')
      l(K,'M23 49Q26 38 32 46M49 44Q55 35 60 45M33 54Q37 61 42 52Q46 59 51 52M39 51H44',3)
      l(A,'M21 64Q46 73 63 62',7)
      e(Y,44,69,6,6,3)
      p(W,'M61 53Q77 61 73 39Q61 12 81 14Q98 14 91 43Q96 76 60 80Z',5)
      l(K,'M72 19L74 28M79 17L81 26M87 18L88 28M9 50L21 52M12 58L22 56')
      l(A,'M73 37L93 34',6)
      star(79,64,10,Y)
      break
    case 'tora':
      disc(A)
      pair(()=>{e(K,22,28,15);e(R,22,28,9)})
      p(A,'M10 41Q50-4 90 41L84 63L91 69L63 84L50 93L37 84L9 69L16 63Z',6)
      pair(()=>{
        p(K,'M14 35L45 45L39 56L11 53L25 48ZM19 29L43 39L34 25ZM12 57L34 61L18 67Z')
        eye(B)
        p(W,'M50 56Q23 49 25 70Q27 82 50 75Z')
        e(K,35,66,1.5);e(K,39,71,1.5)
      })
      p(K,'M41 21L59 21L50 39ZM38 56H62L50 68ZM30 74L50 70L70 74L50 89Z')
      fang(35,74,.77);fang(59,74,.77)
      break
    case 'tsuru':
      disc(A)
      p(W,'M4 24L46 46Q53 14 75 17L96 26L71 24Q54 26 60 47L96 35L85 67L60 70L54 91L40 73L19 67Z',5)
      p(K,'M4 22L44 50L12 40L35 55L16 50L31 61L21 60L47 67L54 89L57 65L73 60L91 44L73 50L96 33L61 50L50 57ZM72 17L96 26L69 24Z')
      p(B,'M3 32L28 58L9 54L34 70ZM93 52L70 71L62 68Z')
      e(A,68,18,5);e(K,67,22,1.7)
      star(26,19,9)
      break
    case 'shinobi':
      disc(B)
      spin(4,()=>p(K,'M-8 0L-20-12L-7-16L3-47L15-15L29-17L11 3Z',3,W),.28)
      e(K,50,50,28,28,4,A)
      p(A,'M25 38L75 42L64 56L30 53ZM41 67L55 62L63 68L47 76Z')
      p(K,'M21 37L46 46L39 50ZM76 39L54 46L58 51Z')
      e(W,38,46,1.9);e(W,60,46,1.9)
      l(A,'M30 30Q43 17 57 24',4)
      break
    case 'falcon':
      disc(B)
      p(K,'M3 41L35 13L78 15L62 27L95 23L79 41L98 46L64 55L78 62L58 73L59 94L30 78L18 58L3 61Z',5,W)
      p(W,'M12 40L35 18L66 18L49 29L83 28L52 43L66 44L39 59L44 73L29 62L22 44Z')
      p(B,'M7 66Q5 38 28 42L41 54Q15 48 7 66Z',4)
      p(K,'M22 33L57 25L34 43Z');e(Y,34,35,4);e(K,33,34,2)
      p(A,'M52 63L76 53L57 72Z')
      break
    case 'wolf':
      disc(A)
      p(K,'M7 9L38 27L50 23L62 27L93 9L85 42L93 69L74 64L50 94L26 64L7 69L15 42Z',6,W)
      pair(()=>{
        p(B,'M14 17L39 34L50 29L50 74L36 56L14 62L21 39Z')
        p(W,'M18 26L33 39L24 37ZM21 56L38 57L49 67L37 46L50 51L50 82Z')
        p(K,'M17 37L44 48L45 58L23 49Z')
        eye(A)
      })
      p(K,'M39 69L50 65L61 69L50 79Z')
      break
    case 'scorpio':
      disc(Y)
      l(K,'M52 67C19 101 93 108 84 66C77 35 62 22 56 32',10)
      l(A,'M53 69C22 102 92 103 84 66L77 52',4)
      p(K,'M49 24L75 21L60 30L67 42L46 36Z')
      p(A,'M39 68L25 34L10 24L19 6L22 20L32 21L28 11L45 25L37 39L55 53L58 72Z',5)
      l(K,'M37 44L20 42L7 50M39 51L24 53L11 62M43 61L25 65L19 77',5)
      p(W,'M32 30L44 45L33 39ZM39 49L54 58L43 59Z')
      break
    case 'centurion':
      disc(B)
      p(A,'M14 46Q5 8 49 5Q93 5 95 61L75 74C84 25 37 9 27 49Z',5)
      spin(7,()=>l(K,'M0-37L0-44',2),.45)
      p(B,'M9 44Q49 4 73 43L68 79L49 94L36 86L27 59L13 65Z',6)
      p(K,'M8 49L49 39L33 58L48 88L30 79L23 61L14 76L13 55Z')
      p(W,'M17 51L38 46L23 55ZM56 47L67 42L64 74L56 82Z')
      e(A,52,38,5,5,3)
      break
    case 'bull':
      disc(A)
      p(K,'M15 43L37 31L50 34L63 31L85 43L72 64L70 86L50 94L30 86L28 64Z',5)
      pair(()=>{
        p(W,'M32 47Q-2 42 7 7Q11 30 36 33Z',5)
        p(B,'M29 32L49 41L40 58L22 44Z')
        p(R,'M25 44L44 51L35 55Z')
        p(W,'M37 64L50 57L50 79L31 75Z')
        e(K,40,70,3.4,5)
      })
      l(Y,'M44 73C34 91 66 91 56 73',4)
      break
    case 'ibex':
      disc(A)
      p(W,'M10 35L37 46L50 36L63 46L90 35L77 69L51 95L23 69Z',5)
      pair(()=>{
        p(B,'M35 55C-3 28 9-5 44 12C24 13 17 28 43 41Z',5)
        l(K,'M16 21L23 24M16 32L27 29M21 39L30 35M30 47L35 42',2)
        p(K,'M15 41L34 54L45 68L24 59Z')
        p(Y,'M25 51L38 58L29 58Z')
        p(B,'M35 64L50 82L37 78Z')
      })
      p(K,'M40 77Q50 70 60 77L50 86Z')
      break
    case 'pass':
      disc(A)
      p(B,'M8 63L35 23L45 32L62 9L98 63L68 87L26 86Z',6)
      p(W,'M11 62L35 23L45 32L62 9L86 45L66 32L58 46L51 34L30 57L35 38Z')
      p(K,'M4 60L51 48L34 61L77 50L94 62L57 93L22 83Z')
      p(W,'M20 80Q18 69 65 58Q66 53 47 54Q99 52 61 66Q33 74 44 90Z')
      l(B,'M31 84Q24 74 62 63',3);star(14,31,8,Y)
      break
    case 'stallion':
      disc(B)
      p(K,'M67 12L71 32L91 55L83 66L68 61L60 55Q50 66 64 81L40 94L16 81L31 70L9 72L28 49L7 52L29 28L48 23L41 9L58 20Z',6,W)
      p(A,'M17 46L35 30L54 26L35 35ZM20 65L39 42L52 34L36 58Z')
      p(W,'M62 36L72 43L63 42ZM65 50L81 56L80 59Z')
      l(B,'M72 41L62 50L49 56L42 66L43 80',3)
      star(19,19,8);break
    case 'comet':
      disc(K)
      p(B,'M5 71Q10 35 95 9L67 30L90 25L55 48L89 41L51 75Z',4)
      p(A,'M10 67Q16 43 74 23L44 47L72 39L32 77Z')
      e(W,33,64,22,22,4);e(A,33,64,15);e(W,28,58,5)
      l(W,'M6 82Q32 97 78 60',4)
      star(68,62,10,Y);star(27,25,9);break
    case 'swallow':
      disc(A)
      p(K,'M2 40L35 39L16 8Q49 16 58 36L94 14L67 54L96 87L51 64L54 94L28 55Z',6,W)
      p(B,'M28 15L50 36L37 32ZM64 40L83 25L68 48Z')
      p(W,'M19 41Q44 20 47 48L82 31L54 57L40 51L47 75Z')
      p(R,'M21 46L42 46L38 57Z');e(K,31,39,3)
      star(66,16,9);star(22,73,12,Y)
      break
    case 'sol':
      spin(12,i=>p(i%2?B:W,'M-8-28L5-49L7-28Z',3),.24)
      disc(A,50,50,31)
      p(Y,'M52 23A27 27 0 0 0 52 77Q42 66 52 58L44 53Z')
      pair(()=>{l(K,'M27 41Q33 34 45 42',3);p(K,'M26 43L44 46Q33 58 26 43');e(W,34,47,1.7)})
      l(K,'M52 43L48 54L54 54M36 60Q50 68 64 60',2.7)
      break
    case 'rose':
      disc(B)
      pair(()=>p(B,'M44 62L7 37L14 77L43 90L37 72L9 44Z',5))
      p(A,'M7 39L23 25L26 14L57 9L82 21L93 49L74 55L76 73L50 93L21 71L25 52Z',6)
      p(K,'M21 31L48 18L77 29L54 29L37 38L56 52L61 39L48 39L60 34L75 39L54 62L36 53L49 82L26 64L27 47L15 39L48 51Z')
      l(W,'M23 26L44 15L53 15M77 28L86 45L75 50M34 70L51 86L68 69',3)
      break
    case 'kraken':
      disc(B)
      pair(()=>{
        l(K,'M46 49C25 93 3 47 16 39M48 57Q10 98 9 66M49 58Q18 98 42 91',11)
        l(A,'M46 49C25 93 3 47 16 39M48 57Q10 98 9 66M49 58Q18 98 42 91',5)
      })
      p(A,'M29 53Q9 13 48 7Q91 9 71 53L62 65L37 65Z',6)
      l(W,'M30 28Q33 15 45 16',4)
      pair(()=>{p(K,'M24 36L47 45L41 55L27 49Z');eye(Y)})
      e(K,50,58,5);e(W,49,57,2)
      break
    case 'cobra':
      disc(A)
      p(B,'M48 90C30 63 0 61 11 32Q16 15 49 16Q83 15 89 32C99 60 68 65 52 90Z',7)
      pair(()=>{
        p(K,'M34 26Q9 38 26 53L39 65L36 52Q23 44 28 38ZM17 30L22 29L16 38Z')
        p(W,'M17 37L31 23L19 29Z')
      })
      p(K,'M27 25Q50 1 73 25L67 59L50 78L33 59Z')
      pair(()=>{p(A,'M30 26L46 38L36 38Z');fang(36,47,1.2)})
      p(B,'M39 20L50 14L61 20L50 33ZM42 40L58 40L50 46Z')
      p(R,'M48 61H52L53 80L66 90L50 85L35 95L47 78Z',3)
      break
    case 'shark':
      disc(A)
      p(B,'M6 47Q15 32 44 30L54 9L67 36L72 45L95 27L87 54L96 73L68 63L46 82L48 66L23 72Z',7)
      p(W,'M8 46Q33 47 57 51L72 61L43 63L25 71Z')
      p(K,'M11 49Q35 56 54 47Q31 72 22 70Z')
      for(let j=0;j<5;j++)fang(15+6*j,52-j*.3,.68)
      p(K,'M24 35L44 38Q30 49 24 35ZM52 36L55 48L49 42ZM61 39L64 50L58 44Z')
      e(W,32,39,1.8);l(C,'M7 74Q27 84 40 75M64 71L86 70',3)
      break
    case 'skull':
      p(A,'M30 83C4 76 3 38 17 22Q13 45 28 41Q18 26 47 4Q41 19 56 28Q73 18 67 8Q98 28 78 43L94 33Q98 69 69 82Z',7,W)
      p(B,'M18 48L35 55L30 36L44 22L54 44L69 28L65 51L84 50L69 80L29 78Z')
      p(W,'M20 54C18 23 82 23 80 54L74 70L66 74L64 90H36L34 74L26 70Z',6)
      pair(()=>p(K,'M25 50L45 56Q44 65 34 64Q25 62 25 50Z'))
      p(K,'M44 72L50 62L56 72Z');l(K,'M42 90V80M50 90V79M58 90V80',4)
      break
    case 'panther':
      disc(A)
      p(K,'M16 39C-2 12 23 0 37 22H63C77 0 102 12 84 39L94 61L78 60L82 76L50 93L18 76L22 60L6 61Z',5,W)
      pair(()=>{
        e(B,23,27,8)
        p(K,'M16 39L30 22L37 42Z')
        p(B,'M18 46L42 37L24 30L48 33L44 46L36 58L16 58L28 55Z')
        eye(Y);fang(32,71,1.15)
        l(W,'M27 68Q34 73 50 64',3)
      })
      p(A,'M39 60Q50 55 61 60L50 67ZM44 82Q50 76 56 82L50 87Z')
      break
    case 'orbit':
      disc(A)
      pair(()=>p(W,'M9 55L17 45H24V72H13Z',5))
      p(W,'M17 52C8-2 78-6 83 40L79 62L65 86H38L21 66Z',7)
      e(K,49,45,29,23);p(B,'M22 44Q43 58 74 38Q69 63 44 64Z')
      p(N,'M27 39Q44 16 66 36L49 31L35 43Z')
      l(K,'M35 73L59 76L71 69',4)
      l(W,'M5 72Q22 87 73 58Q107 36 85 27',3)
      star(64,36,10);star(15,24,6);star(83,77,8)
      e(A,55,80,2.4)
      break
    case 'bolt':
      disc(A,50,50,32)
      pair(()=>{
        p(W,'M42 41L3 25L9 45L16 46L19 54L23 55L29 63H42Z',6)
        p(K,'M10 39L40 48L13 44L16 49L39 54L23 54Z')
      })
      p(B,'M56 5L21 59H44L29 96L82 36H58L78 5Z',9,W)
      p(Y,'M56 5L21 59H44L29 96L82 36H58L78 5Z',5)
      p(B,'M27 55L55 45L45 53L65 47L36 85L46 56Z')
      break
    case 'cherry':
      disc(W)
      p(B,'M52 27Q41 5 10 12Q30 38 52 27Z',5)
      l(K,'M31 56Q43 18 61 18L68 55',6)
      e(A,29,63,22,22,6);e(A,69,63,22,22,6)
      p(Y,'M65 11L73 18L85 5L82 21L97 23L82 31L87 42L71 34L67 41L69 28L51 21L66 21Z',4)
      pair(()=>{l(W,'M13 61Q14 52 22 50',4);l(K,'M23 58L36 69M36 58L23 69',4);l(K,'M21 72Q29 81 38 72',3)})
      break
    case 'piston':
      disc(A)
      pair(()=>{
        p(W,'M36 39C16 38 11 24 4 15Q1 54 34 68L46 64Z',5)
        p(K,'M7 34L32 45V50L14 44L35 58L20 54Z')
      })
      p(B,'M30 15H70V56H58V74L66 82L59 93H41L34 82L42 74V56H30Z',6)
      e(K,50,81,8);e(W,50,81,4);e(K,50,44,6);e(W,49,43,2)
      l(W,'M36 34V51M48 61V69',4)
      l(K,'M30 24H70M30 31H70',4)
      star(67,15,10)
      break
    case 'ghost':
      disc(B)
      p(W,'M6 45C2 4 63-6 69 39Q71 51 95 30Q96 60 75 65L94 64Q78 88 52 75L54 91Q22 80 17 65Q0 77 10 56Z',7)
      p(A,'M15 48Q33 72 61 48Q72 67 86 48L67 67L78 70L48 68L46 81L22 64Z')
      e(K,25,38,5,10);e(K,44,37,5,10)
      p(K,'M25 53Q38 58 49 50Q37 73 25 53Z')
      star(79,20,10);star(17,78,6)
      break
    case 'hare':
      disc(B)
      p(W,'M35 48C65 33 74 9 88 7Q94 22 63 40Q82 35 97 43L70 56L67 73L43 88Q10 80 14 60Z',6)
      p(A,'M51 42L82 18L67 36ZM65 49L89 43L67 53Z')
      p(K,'M8 63L22 60L14 70ZM21 50L40 39L67 51L53 65L29 60Z')
      p(C,'M27 50L40 44L56 52L35 56Z')
      l(W,'M44 47L37 55',3)
      l(K,'M19 70Q41 76 52 66',3)
      p(W,'M32 73H43L39 82H32Z',3)
      break
    case 'mesa':
      disc(A)
      p(R,'M11 38H90V43H9ZM7 48H93V53H7ZM8 59H92L82 76H18Z')
      p(K,'M8 72L21 60L23 48H32L34 68L45 70L66 64L71 40L80 38L85 39L90 61L96 69L57 90H36Z')
      p(B,'M42 80V57Q18 56 19 31Q19 20 29 24Q33 25 32 36Q32 44 42 44V16C42 4 58 4 58 16V33Q65 33 65 25C65 15 76 16 76 24Q76 48 58 48V80Z',6)
      l(W,'M47 17V68M26 33V36',2.3)
      p(Y,'M14 78Q45 70 90 80L51 93Z',4)
      break
    case 'howl':
      disc(A)
      e(W,40,39,26)
      p(K,'M14 84L29 62L22 64L46 36L48 12L59 15L61 36L71 24L75 48L68 59L84 74L73 72L79 87L48 94Z',5,W)
      p(B,'M20 81L45 53L52 36L45 70L65 55L51 80L67 86L39 88Z')
      p(K,'M48 21L42 14L39 18L47 45Z')
      p(A,'M55 40L62 39L57 44Z')
      l(W,'M52 7L50 2M40 10L36 6M65 12L68 8',3)
      star(24,36,8,A);star(84,29,7)
      break
    case 'bison':
      disc(A)
      pair(()=>p(W,'M33 46Q4 59 4 18Q12 36 35 28Z',6))
      p(K,'M13 46L21 27L40 18L44 12L50 17L63 11L84 30L87 50L77 47L82 65L72 60L70 79L65 77L50 96L34 80L32 84L26 60L17 70L23 47Z')
      pair(()=>{eye(A);p(B,'M22 36L34 26L46 21L38 30L43 38L33 33ZM22 57L31 62L36 72L26 68Z')})
      e(B,50,68,17,11,5)
      pair(()=>e(K,43,66,4,3))
      p(W,'M39 71H61L50 75Z')
      break
    case 'lucha':
      disc(B)
      p(A,'M16 51C12-6 88-6 84 51L78 77L50 95L22 77Z',6)
      p(R,'M50 11L64 23L50 42L36 23ZM31 70L50 56L69 70L50 89Z')
      pair(()=>{
        p(K,'M14 28L46 43L41 56L21 53L9 41L22 43Z')
        p(W,'M23 42L40 47L29 49Z')
        p(B,'M19 55L38 60L23 72Z',3)
      })
      p(K,'M36 72Q50 63 64 72L53 80L45 80Z')
      l(W,'M42 72H58',3);star(50,25,7)
      break
    case 'gecko':
      disc(B)
      l(K,'M52 43Q17 55 28 76C42 103 86 84 81 66Q75 55 65 72',18)
      l(A,'M52 43Q17 55 28 76C42 103 86 84 81 66Q75 55 65 72',11)
      p(A,'M41 33L45 11L67 6L85 28Q83 52 61 53Z',6)
      e(W,56,25,10,10,5);e(K,59,26,5);e(W,61,24,1.7)
      l(K,'M63 39Q74 42 83 32',3)
      l(A,'M39 54L24 48L17 36M27 69L13 78M36 62L50 64L58 55',7)
      for(const [x,y] of [[17,36],[13,78],[58,55]]){
        e(A,x-6,y,4);e(A,x,y-5,4);e(A,x+6,y-3,3.8)
      }
      e(B,42,46,3);e(B,32,59,2);e(B,34,77,3)
      break
    case 'runner':
      disc(A)
      p(C,'M31 48Q18 25 49 28L80 6L68 26L93 20L68 39L95 37L65 56L90 78L63 72L70 87L33 70Z',6)
      p(W,'M30 40L60 41L47 51L60 68L77 74L50 76L32 64Z')
      p(K,'M26 33L62 34L41 48H28ZM56 43L75 32L62 45L74 44L55 54Z')
      e(W,36,39,4);e(K,34,39,2)
      p(B,'M3 65L30 45L42 58L31 65Z',5)
      p(K,'M4 64L43 56L29 62Z')
      l(Y,'M43 77L21 81M48 84L34 88',4)
      break
    case 'lynx':
      disc(A)
      p(B,'M11 4L37 29L63 29L89 4L85 46L96 61L84 62L86 78L72 74L50 92L28 74L14 78L16 62L4 61L15 46Z',6)
      pair(()=>{
        p(K,'M12 9L3 3L13 6L16 4L19 15L30 30L17 40ZM25 38L43 31L39 42ZM9 54L25 57L29 63Z')
        eye(Y);p(W,'M16 61L28 66L23 63L37 60L50 66L50 88L31 70L20 72Z')
        l(K,'M37 77L50 72',2)
      })
      p(K,'M42 65H58L50 73ZM46 30H54L50 46Z')
      break
    case 'condor':
      disc(B)
      pair(()=>{
        p(K,'M47 36L4 12L12 25L3 22L14 36L5 34L23 56L44 62Z',5,W)
        p(W,'M42 39L17 24L29 39L17 34L32 49L45 52Z')
        p(A,'M43 51L10 36L33 57L18 56L45 71Z')
      })
      p(K,'M38 38L50 30L63 38L58 69L70 82L50 94L29 82L42 69Z',4)
      p(W,'M35 37L45 23L60 23L65 37L59 48L64 53L52 51L44 57L39 41Z',4)
      p(A,'M33 27L43 20L58 23L44 27L34 41Z',3)
      e(K,48,32,3);p(B,'M43 74L50 64L57 74L50 87Z')
      break
    case 'visitor':
      disc(K)
      p(A,'M41 53H59L78 85L51 96L23 85Z')
      p(W,'M46 66H55L62 89L49 93L38 89Z')
      e(B,50,49,45,13,6,W)
      p(A,'M26 44Q23 11 50 10Q77 11 74 44Q50 52 26 44Z',5)
      pair(()=>p(K,'M33 26Q43 27 47 39Q34 39 33 26Z'))
      l(W,'M39 22L45 17L54 17',3)
      for(let i=0;i<5;i++)e(W,16+i*17,55-(2-i)**2*1.5,3)
      star(17,25,7);star(82,23,5);star(76,70,6)
      break
    case 'bear':
      disc(A)
      pair(()=>{e(K,23,29,14,14,5,W);e(B,23,29,8)})
      p(K,'M12 52L23 28L50 18L77 28L88 52L82 74L50 95L18 74Z')
      pair(()=>{eye(A);p(B,'M17 59L33 68L24 55L37 58L34 76L19 68ZM22 36L44 26L39 40Z')})
      p(W,'M31 67Q50 37 69 67L63 77L50 86L37 77Z')
      p(K,'M38 59Q50 55 62 59L50 69ZM38 72Q50 63 62 72L50 82Z')
      fang(42,70,.56);fang(54,70,.56)
      break
  }
}

// Custom stencil numerals are identical on WebKit, Chromium and exports.
const figures=[
  'M4 2H14V22H4Z','M3 6L9 2V22M4 22H14','M2 2H14V12H2V22H14',
  'M2 2H14V22H2M5 12H14','M3 2V13H15M12 2V22','M14 2H2V12H14V22H2',
  'M14 2H2V22H14V12H2','M2 2H14L6 22','M2 2H14V22H2ZM2 12H14','M14 12H2V2H14V22H2'
]
function raceNumber(ctx,s,x,y,k){
  ctx.save()
  ctx.translate(x,y);ctx.scale(k,k);ctx.transform(1,0,-.16,1,0,0)
  ctx.fillStyle=K;ctx.fillRect(-24,-19,48,38)
  ctx.fillStyle=W;ctx.fillRect(-22,-17,44,34)
  ctx.fillStyle=s.accent;ctx.fillRect(-22,-17,44,3)
  ctx.translate(-17,-11)
  ctx.strokeStyle=K;ctx.lineWidth=4.4;ctx.lineJoin='bevel';ctx.lineCap='square'
  for(const digit of s.number){ctx.stroke(new Path2D(figures[Number(digit)]));ctx.translate(18,0)}
  ctx.restore()
}

function body(ctx,s,face,engine){
  const A=s.accent,B=s.foil,P=s.paint,v=s.layout
  function draw(c,d){ctx.fillStyle=c;ctx.fill(new Path2D(d))}
  const box=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  function stamp(x,y,width,tilt=0,motif=s.motif){
    ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(width/100,width/100);ctx.translate(-50,-50)
    emblem(ctx,motif===s.motif?s:{...s,motif});ctx.restore()
  }
  if(s.motif==='golden-buddha'){
    // The ink changes with the panel. Keep the open lotus on the roof so
    // the chase view reads as one mark, even at a few dozen pixels.
    const foil=ctx.createLinearGradient(0,0,face==='side'?365:100,56)
    for(const [t,c] of [[0,'#d88a22'],[.3,'#fff2a0'],[.55,A],[.82,'#c67b25'],[1,'#ffda62']])
      foil.addColorStop(t,c)
    function wave(x,y,r){
      ctx.save();ctx.translate(x,y);ctx.scale(r,r)
      draw(foil,'M-9 0C-15 -4 -7 -13 -2 -9C3 -22 19 -7 10 -1C16 -4 21 3 12 4H-25Q-26 0 -9 0Z')
      draw(P,'M3 -3C11 -5 7 -12 2 -10C13 -14 15 -1 3 -3ZM-15 1H5L-7 2Z')
      ctx.restore()
    }
    if(face==='side'){
      draw(B,'M0 32Q92 7 150 54Q205 91 259 48Q322 -7 400 16L400 51Q346 12 275 61Q184 116 113 61Q54 25 0 69Z')
      draw(foil,'M0 28Q79 6 151 46Q84 15 0 37ZM158 63Q217 91 280 37Q325 -4 400 6Q337 2 287 39Q212 104 158 63Z')
      draw(foil,'M0 47Q60 24 113 52Q22 36 0 79ZM252 67Q324 17 398 34L400 63Q334 23 252 67Z')
      box(foil,0,90,400,5);box(B,0,96,400,4);box(A,0,86,400,1)
      wave(139,34,.87);wave(278,42,.85);wave(177,77,.52)
      raceNumber(ctx,s,162,55,.69)
      stamp(218,46,82)
    }else if(face==='top'){
      for(let k=0;k<2;k++){
        ctx.save()
        if(k){ctx.translate(100,0);ctx.scale(-1,1)}
        draw(B,'M0 0Q26 44 10 102Q4 122 31 200H12L0 164Z')
        draw(foil,'M2 0Q31 35 16 105Q12 144 45 200H32Q11 151 13 106Q26 38 0 13Z')
        draw(foil,'M11 0Q27 32 23 63Q24 29 9 4ZM0 31Q12 54 4 94Z')
        ctx.restore()
      }
      box(A,0,189,100,2)
      if(engine)for(const x of [19,81])stamp(x,32,23,0,'golden-lotus')
      else stamp(50,32,57,Math.PI)
      stamp(50,119,43,0,'golden-lotus')
      wave(29,172,.5);wave(68,174,.67)
    }else stamp(50,50,98)
    return
  }
  // Panels share a palette. The break in each graphic lands at a door seam
  // or glass edge, away from the wheel cutouts.
  if(face==='side'){
    const side=[
      'M0 68L144 57L216 16L400 0V49L276 43L235 81L104 92L0 79Z',
      'M0 34L162 54L229 29L268 61L400 0V50L270 93L219 61L160 81L0 55Z',
      'M0 56Q86 80 169 43Q272-6 400 29V67Q271 35 165 75Q69 100 0 71Z',
      'M0 13L147 47L274 24L400 72V99L280 58L139 88L0 42Z',
      'M0 70L169 36L200 62L263 23L295 47L400 0V38L284 81L258 54L194 99L160 70L0 94Z'
    ][v]
    ctx.save();ctx.translate(0,7);draw(W,side);ctx.restore()
    draw(A,side)
    box(K,0,91,400,9);box(B,0,86,400,4)
    if(s.car==='c992'){
      draw(K,'M0 69Q96 86 163 72Q221 64 258 39Q291 21 400 21L400 37Q321 25 283 48Q222 90 122 83L0 78Z')
      draw(B,'M0 86Q210 92 262 57L305 43Q250 90 153 90L0 88Z')
      for(let i=0;i<5;i++)draw(i%2?W:A,'M'+(243+i*10)+' 62l19 -16h6l-16 16Z')
    }else if(s.car==='s15'){
      draw(K,'M0 68L107 76Q215 68 295 29L400 11L400 24Q290 29 242 84L133 82Z')
      draw(B,'M28 77Q173 81 339 32L304 51Q198 78 119 83Z')
      for(let i=0;i<4;i++)draw(i%2?W:B,'M'+(257+i*13)+' 72l19 -19h7l-16 19Z')
    } else if(s.car==='c7-sport'){
      draw(K,'M3 76L159 62L293 26L396 8L225 68L132 74Z')
      draw(B,'M81 91L193 61L366 29L308 49L212 61Z')
      for(let j=0;j<3;j++)draw(j===1?W:B,'M'+(245+j*16)+' 84l39 -25h10l-34 25Z')
    } else if(s.car==='apex'){
      draw(K,'M63 76L176 55L292 10L239 46L354 30L185 76Z')
      draw(B,'M180 66L290 11L268 31L386 9L236 55Z')
      for(let i=0;i<5;i++)draw(i%2?W:K,'M'+(265+i*11)+' 14l11 -9h7l-11 9Z')
    } else if(s.car==='stratos'){
      draw(B,'M0 35Q114 73 243 36Q331 10 400 21V42Q312 28 247 56Q118 94 0 44Z')
      draw(W,'M0 40Q113 74 240 45Q328 17 400 29V33Q331 20 241 50Q110 77 0 42Z')
    } else if(s.car==='velo'){
      draw(K,'M1 45Q59 70 120 51Q194 27 271 45L399 26L276 61L215 52Q62 84 1 45Z')
      draw(B,'M225 50Q258 12 342 13Q304 18 300 31Q316 38 387 19Q355 51 251 56Z')
    } else{
      draw(K,'M64 88L232 33L294 48L398 17V48L292 69L231 58L138 89Z')
      for(let j=0;j<3;j++)for(let i=0;i<11;i++)box((i+j)%2?B:K,251+i*7+j*3,24+j*6,7,6)
    }
    for(let i=0;i<3;i++)draw(i===0?A:i===1?W:K,'M'+(98+i*13)+' 31l15 -14h9l-15 14Z')
    if(s.car==='s15'||s.car==='c992'){
      raceNumber(ctx,s,163,47,.74)
      stamp(218,49,79,-.055)
    }else if(s.car==='c7-sport'){
      raceNumber(ctx,s,172,49,.67)
      stamp(221,49,70,-.055)
    }else{
      raceNumber(ctx,s,151,47,.84)
      stamp(211,s.car==='velo'?43:48,s.car==='velo'?81:91,-.055)
    }
    draw(W,'M255 65L302 61L288 66L254 69Z')
    draw(K,'M254 71L286 68L278 73L253 75Z')
  } else if(face==='top'){
    const inset=s.car==='c7-sport'?18:s.car==='velo'?31:s.car==='apex'?13:s.car==='stratos'?21:8
    for(const sign of [-1,1]){
      ctx.save();if(sign<0){ctx.translate(100,0);ctx.scale(-1,1)}
      box(W,inset,0,11,200);box(A,inset+2,0,7,200);box(B,inset-4,0,3,200)
      if(v===0||v===3)draw(K,'M0 0L23 58L12 42L29 110L0 66Z')
      else if(v===1||v===4)draw(B,'M1 2L42 58L30 64L0 33ZM1 109L42 141L0 126Z')
      else draw(A,'M0 0Q32 32 18 54Q6 90 37 141L0 126Z')
      draw(A,'M0 151L28 173L11 134L47 191L1 176Z')
      ctx.restore()
    }
    // Real panel extents, in hundredths of the top texture width.
    // Bonnet reads from the front. Roof and tonneau read from chase view.
    const layouts={
      apex:   [29,50,116,55], stratos:[32,50,105,37],
      velo:   [35,56,165,47], raptor: [28,49,102,42], 'c7-sport':[51,38,128,39],s15:[33,47,119,40],c992:[33,43,113,34]
    }
    const [bonnet,size,roof,roofSize]=layouts[s.car]??[29,42,110,39]
    if(engine>=2 && s.car==='stratos'){
      // Stay in front of the scoop and between the retractable lamp hinges.
      stamp(50,18,30,Math.PI)
    } else if(engine>=2 || (engine===1 && (s.car==='apex'||s.car==='c7-sport'||s.car==='s15'||s.car==='c992'))){
      // The blower and its support displace the artwork onto both fenders.
      const width=s.car==='raptor'?23:25
      for(const x of [20,80])stamp(x,bonnet-2,width,Math.PI)
    } else if(engine===1 && s.car!=='stratos'){
      stamp(50,bonnet-5,27,Math.PI)
    } else stamp(50,bonnet,size,Math.PI)
    stamp(50,roof,roofSize)
    if(s.car==='stratos')raceNumber(ctx,s,50,174,.77)
    if(s.car==='apex')raceNumber(ctx,s,50,184,.48)
  } else {
    draw(A,'M0 80L100 10V32L0 92Z')
    draw(B,'M0 94L100 35V41L0 100Z')
    stamp(50,50,96)
  }
}

// Separate from the numbered shop set so saved livery indices stay stable.
export const foundersSkin=Object.freeze({id:'apex-founders',car:'apex',name:'Founders Edition',
  number:'01',paint:'#fcfaf4',accent:'#da0029',rim:'#e7ba62',foil:'#005ce4'})
function founderPrint(ctx,face){
  const red='#ed0030',blue='#005fe9',navy='#071936',gold='#ecb74a'
  function stripe(color,path){ctx.fillStyle=color;ctx.fill(new Path2D(path))}
  function mark(x,y,width){
    ctx.save();ctx.translate(x,y);ctx.scale(width/1320,width/1320);ctx.transform(1,0,-.375,1,210,0)
    // Official PRL signature, without the small baseline on the paintwork.
    stripe('#fff','M-2 0H43V51H-2ZM43 51H62V102H42Z M61 0H282Q343 0 373 29L341 68Q325 47 277 47H61Z M373 360V184L429 128V360Z M630.5 207.5L667 193L694 194L747 240Q765 253 765 232V0H827V245C827 306 747 326 687 267Z M757 360L876 309H1105L1080 360Z M-104 0H-53V51H-104ZM-53 51H-2V102H-53Z M61 58H276Q357 58 357 121Q357 166 234 156C259 156 264 150 264 128Q264 102 238 102H61Z M74 338V245Q74 217 105 217H253Q392 216 430 117C427 225 365 264 269 264H140V317Z M441 360V137Q441 117 463 117H506V360Z M340 67Q362 0 440 0H633Q738 0 738 108C738 188 716 217 655.5 233.5L630.5 207.5Q622 199 635 196Q683 184 683 114Q683 47 616 47H439Q379 47 364 99Q355 78 340 67Z M572 228Q537 188 632 184Q598 198 620 217L674 273C740 344 839 322 839 246V0H901V257H1130L1109 298H891Q854 360 758 360C680 360 651 321 572 228Z')
    ctx.restore()
  }
  function text(label,x,y,size,color='#fff'){
    ctx.fillStyle=color;ctx.textAlign='center';ctx.font='italic 1000 '+size+'px Arial,sans-serif';ctx.fillText(label,x,y)
  }
  if(face==='side'){
    stripe(blue,'M0 10L230 100H0ZM247 100L339 0H400V100Z')
    stripe(navy,'M0 47L304 0L216 100H0Z')
    stripe(red,'M0 37L315 -12L304 0L0 47ZM236 100L326 0H351L262 100Z')
    stripe(gold,'M0 51L293 5L289 9L0 55ZM274 100L362 0H367L280 100Z')
    mark(154,31,96);text('FOUNDERS EDITION',199,72,8,gold)
    stripe('#fff','M115 38H148L143 71H110Z');text('01',129,64,24,navy)
  }else{
    stripe(navy,'M0 0H100V200H0Z')
    stripe(red,'M0 0H58L0 29ZM100 47V80L0 125V95Z')
    stripe(blue,'M0 56L100 12V24L0 68ZM100 87V200H0V135Z')
    stripe(gold,'M0 33L73 0H78L0 35ZM0 128L100 82V84L0 130Z')
    if(face==='top'){
      ctx.translate(0,200);ctx.scale(1,-1)
      mark(12,151,76);text('FOUNDERS EDITION',50,180,5,gold)
      stripe('#fff','M28 71H76L69 114H21Z')
      text('01',49,105,37,navy);text('FOUNDERS',47,122,6)
      mark(19,23,63)
    }else{mark(7,29,86);text('FOUNDERS',50,69,11)}
  }
}
export function drawLivery(ctx,skin,face,engine=0){
  ctx.save()
  try {
    const {width,height}=ctx.canvas
    const w=face==='side'?400:100,h=face==='top'?200:100
    ctx.setTransform(width/w,0,0,height/h,0,0)
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
    ctx.fillStyle=skin.paint;ctx.fillRect(0,0,w,h)
    ctx.lineJoin='round';ctx.lineCap='round'
    if(skin.id===foundersSkin.id)founderPrint(ctx,face)
    else if(skin.collection==='racing')drawRacing(ctx,skin,face,engine)
    else body(ctx,skin,face,engine)
  } finally {ctx.restore()}
}
