// Team registry. Every row describes a works entry, in order of appearance.
// Lettering, race numbers and partner marks below are entirely vector drawn.
const entries={
  c992:[
    ['Nord','Eifel',92,'f6f4ea','143794','ee2f30','383548'],
    ['Adler','Weissach',33,'1a477f','feefca','db3838','c3cbd6'],
    ['Alpen','Cup',12,'ff6620','182244','feefcb','33364e'],
    ['Berg','Tirol',46,'d8e341','287249','192c45','f9efdf'],
    ['Komet','Berlin',7,'44126d','ed3d77','fcdf51','eaba62'],
    ['Silber','Hockenheim',68,'a7b0c7','f12e35','273473','323446'],
    ['Blau','Spa',21,'39bddd','ed5724','fff3e7','e77122'],
    ['Vektor','Sprint',28,'d72d44','ecad2b','f5ead9','342f42'],
    ['Brix','Enduro',54,'114e4d','ffaa37','d6e8d6','e8b148'],
    ['Nacht','24 H',99,'17182b','f7ca45','ff584c','35364c']
  ],
  s15:[
    ['Hoshi','Suzuka',15,'f7f5e6','c61638','16366e','b47841'],
    ['Kaido','Tokio',43,'2f2942','1cdfc0','fb476c','f2dc81'],
    ['Kumo','Fuji',68,'1a64c1','16bed1','f9bc16','f5e4cb'],
    ['Shima','Sprint',51,'fa6324','242637','fff0d8','313448'],
    ['Asahi','Nikko',32,'fad534','33487a','e33b3d','d93753'],
    ['Akari','Tsukuba',87,'da1949','f9eaad','1f2345','e3c076'],
    ['Aoba','Motegi',24,'155346','f8f0d1','55d284','e9c581'],
    ['Kirin','Sugo',39,'45357e','fd68a3','89eff8','27e5d1'],
    ['Mori','Otari',73,'568dae','24244c','f9f8de','362c41'],
    ['Sekai','Nocturna',99,'1b192d','d78a46','f8e8cb','cb8044']
  ],
  'c7-sport':[
    ['Argent','Endurance',73,'ffce12','1a1c32','f73329','232338'],
    ['Ventor','Sebring',29,'f5eee3','1d4896','ed3333','d5d8cf'],
    ['Pelton','Oval',12,'2256bc','6fecc3','efffea','ffc640'],
    ['Brant','Florida',65,'53d7e5','ec4c18','1d2943','fc6725'],
    ['Caston','24 H',48,'99152a','f9eec8','e1a437','d2a44b'],
    ['Sentry','Sprint',27,'172237','ff5226','8bcedc','ff5025'],
    ['Vextor','Coast',81,'eee8e7','063e39','67c463','25564b'],
    ['Lumex','Pacific',36,'44258a','f82f72','f7b02d','fff3dd'],
    ['Roxen','Detroit',54,'242436','aee935','f2eeed','dce14e'],
    ['Radian','Indy',97,'df2439','211f37','fff4dd','272332']
  ],
  apex:[
    ['Kozan','Grupo A',12,'f3f3eb','ec1b30','101f40','f2ece1'],
    ['Veltra','Monte',32,'082c82','ffe41c','16aaf6','ffc133'],
    ['Norex','Ártico',19,'08bba6','17263a','f9faff','d1d3d2'],
    ['Hibari','Sprint',86,'fcfcf5','e80661','332184','fff6df'],
    ['Metrik','Safari',25,'db231a','ffb626','182c35','161925'],
    ['Okaido','Kit Car',37,'f9bb0d','0e2140','f34021','172839'],
    ['Tirano','Tour',57,'0c2927','92da35','f8ecd4','dac282'],
    ['Havik','Nórdico',62,'d1dbe0','174a9b','ff632b','eeeeeb'],
    ['Brava','Grava',29,'442281','ff6835','18dec9','f0e9ce'],
    ['Renko','Asfalto',95,'181f2c','e52728','faefdd','cca657']
  ],
  stratos:[
    ['Ferlio','Corsa',34,'eb201a','ffe6af','15223a','f9dcad'],
    ['Veltis','Giro',76,'f7f2da','066c67','d62d32','bf3034'],
    ['Cartel','Costa',51,'00acce','faeece','ea4618','f2e4cb'],
    ['Ardeno','Rallye',24,'213e8b','eeeeea','fcad0b','f8ba4d'],
    ['Sorino','Alpi',49,'faa324','a20d28','341b46','e2d9bf'],
    ['Luvato','Targa',44,'244739','e3b84e','eae3ca','e1b953'],
    ['Embera','Florio',67,'750e24','ffeed7','ef722f','f1dfaa'],
    ['Novaro','Garda',83,'fbf8e8','174c9e','009eca','e5e5df'],
    ['Sette','Prova',72,'e7ce0e','1b2644','f44031','1a2335'],
    ['Valoro','Notte',63,'151c32','c1984d','f3e6bf','d99b48']
  ],
  velo:[
    ['Hillrun','Club',43,'163775','fff2cf','bf1e33','d6d7d6'],
    ['Arkwell','Six Hours',10,'114a35','f0d590','ebeee1','b1b8bd'],
    ['Fasten','Milla',89,'f8f7ed','e6312a','24283b','ca212b'],
    ['Dunley','Marina',20,'74c4d8','ef491b','0d2741','9babb6'],
    ['Winton','Gran Sport',71,'711d34','f2ced0','d7983a','d9b881'],
    ['Harton','Canal',64,'eec433','283647','f2e9d7','253348'],
    ['Basalt','Speedway',33,'252631','e0a143','d52e20','e5b258'],
    ['Lionel','Laguna',56,'024caf','e6eafd','03bad7','f1eee6'],
    ['Carrex','Road Cup',16,'de2e22','f1e7d5','171c2a','b1b1b1'],
    ['Pendry','Enduro',92,'f7ecda','17473f','ca971b','183d35']
  ],
  raptor:[
    ['Trakker','Baja',38,'fa5618','101829','eeeede','1a1924'],
    ['Surex','Dakar',73,'eee5d2','c32826','0a3852','ca3322'],
    ['Nevik','Glaciar',55,'181d2c','22c6f7','d7f635','2bbbe8'],
    ['Driftor','Nomad',81,'a68257','163840','ff771c','ed6a19'],
    ['Vulkra','Trophy',52,'8c1025','ff4122','ffcf2c','27282c'],
    ['Horizon','Dunas',87,'1559b6','ffda25','ee452b','dcd9ce'],
    ['Dustel','Cobre',30,'1c2934','da8556','a8d2c6','d17e4e'],
    ['Voltex','Mojave',46,'dff422','152930','208272','172736'],
    ['Tundrix','Polar',97,'e5e6e8','412583','ed3972','391f75'],
    ['Terrax','Atlas',68,'08644e','fbba26','15322d','d5a53b']
  ]
}
export const racing=Object.fromEntries(Object.entries(entries).map(([car,rows])=>[car,rows.map(
  ([team,event,n,base,accent,foil,rim],layout)=>{
    const motif=team.toLowerCase()
    return {
      car,motif,id:car+'-racing-'+motif,collection:'racing',layout,team:team.toUpperCase(),
      name:team+' '+event,number:String(n),paint:'#'+base,accent:'#'+accent,foil:'#'+foil,rim:'#'+rim
    }
  }
)]))

const night='#0b1220',paper='#fffdf2',cream='#fff1cc'
const letters={
  A:'M0 10L2.5 0H6L8.5 10H6L5.6 8H2.9L2.5 10ZM3.3 6H5.2L4.2 2Z',
  B:'M0 0H6L8 1.4V4L6.8 5L8 6V8.5L6 10H0ZM2.6 2V4H5.3V2ZM2.6 6V8H5.3V6Z',
  C:'M8 4H5.3V2H3L2.6 2.5V7.5L3 8H5.3V6H8V8L6 10H2L0 8V2L2 0H6L8 2Z',
  D:'M0 0H5.6L8 2.4V7.6L5.6 10H0ZM2.6 2V8H4.7L5.4 7V3L4.7 2Z',
  E:'M0 0H8V2H2.6V4H7V6H2.6V8H8V10H0Z',
  F:'M0 0H8V2H2.7V4H7V6H2.7V10H0Z',
  G:'M8 3H5.4V2H2.7V8H5.4V6.4H4V4.5H8V10H2L0 8V2L2 0H6L8 1.5Z',
  H:'M0 0H2.6V4H5.4V0H8V10H5.4V6H2.6V10H0Z',
  I:'M0 0H3V10H0Z',
  J:'M5.4 0H8V8L6 10H2L0 8V5.5H2.6V8H5.4Z',
  K:'M0 0H2.6V4.2L5.3 0H8.3L5.1 4.7L8.6 10H5.4L2.6 5.6V10H0Z',
  L:'M0 0H2.7V8H8V10H0Z',
  M:'M0 0H3L4.6 4.9L6.2 0H9.2V10H6.8V4L5.3 9H3.9L2.4 4V10H0Z',
  N:'M0 0H2.7L5.5 5.4V0H8V10H5.5L2.5 4.4V10H0Z',
  O:'M0 2L2 0H6L8 2V8L6 10H2L0 8ZM2.6 2V8H5.4V2Z',
  P:'M0 0H6L8 2V5L6.3 6.8H2.7V10H0ZM2.7 2V4.7H5.4V2Z',
  Q:'M0 2L2 0H6L8 2V8L7.4 8.4L8.8 10.6H6L5.6 10H2L0 8ZM2.6 2V8H5.4V2Z',
  R:'M0 0H6L8 2V5L6.2 6.4L8.5 10H5.4L3.1 6.2H2.6V10H0ZM2.6 2V4.3H5.4V2Z',
  S:'M8 3H5.3V2H2.6V3.6L6.6 4.2L8 5.7V8.5L6.2 10H1.8L0 8.5V7H2.6V8H5.4V6.3L1.3 5.7L0 4.3V1.5L1.8 0H6.2L8 1.5Z',
  T:'M0 0H8V2H5.3V10H2.7V2H0Z',
  U:'M0 0H2.6V8H5.4V0H8V8L6 10H2L0 8Z',
  V:'M0 0H2.8L4.2 7L5.8 0H8.5L6 10H2.4Z',
  W:'M0 0H2.5L3.4 6L4.6 0H6.5L7.7 6L8.5 0H11L9.1 10H6.6L5.5 4.9L4.4 10H1.9Z',
  X:'M0 0H3L4.4 3L6 0H8.9L6 5L9 10H6L4.4 7L3 10H0L3 5Z',
  Y:'M0 0H2.9L4.2 3.9L5.7 0H8.5L5.6 6.1V10H2.9V6.1Z',
  Z:'M0 0H8V2L3 8H8V10H0V8L5 2H0Z'
}
const digits=[
  'M0 3L2.5 0H9.5L12 3V17L9.5 20H2.5L0 17ZM4 3.5V16.5H8V3.5Z',
  'M0 3L5 0H9V16.5H12V20H0V16.5H5V4.4L0 7Z',
  'M0 6V2.6L2.4 0H9.6L12 2.6V9L4 14.2V16.5H12V20H0V12L8 7V3.5H4V6Z',
  'M0 0H9.7L12 2.5V8L10 10L12 12V17.5L9.7 20H0V16.5H8V12H2V8H8V3.5H0Z',
  'M6 0H10V12H12V15.5H10V20H6V15.5H0V12ZM6 12V6L3 12Z',
  'M0 0H12V3.5H4V7H10L12 9V17.5L9.7 20H2L0 18V14H4V16.5H8V10.5H0Z',
  'M0 3L2.5 0H12V3.5H4V7H10L12 9V17.5L9.7 20H2L0 18ZM4 10.5V16.5H8V10.5Z',
  'M0 0H12V3L6 20H1.4L8 3.5H0Z',
  'M0 2.3L2 0H10L12 2.3V8L10 10L12 12V17.7L10 20H2L0 17.7V12L2 10L0 8ZM4 3.5V8.2H8V3.5ZM4 11.7V16.5H8V11.7Z',
  'M0 2.5L2.3 0H9.7L12 2.5V17L9 20H0V16.5H8V13H2L0 11ZM4 3.5V9.5H8V3.5Z'
]
const widths={I:3,M:9.2,W:11,Y:8.5,X:9,A:8.5,V:8.5}
const glyphs=new Map()
function path(data){
  if(!glyphs.has(data))glyphs.set(data,new Path2D(data))
  return glyphs.get(data)
}
function label(ctx,text,x,y,w,h,ink,slant=0,tracking=1){
  const span=Array.from(text).reduce((sum,c)=>sum+(widths[c]||8)+tracking,0)-tracking
  ctx.save()
  ctx.translate(x,y);ctx.transform(1,0,-slant,1,0,0);ctx.scale(w/span,h/10)
  ctx.translate(-span*.5,-5)
  ctx.fillStyle=ink
  for(const c of text){
    ctx.fill(path(letters[c]),'evenodd')
    ctx.translate((widths[c]||8)+tracking,0)
  }
  ctx.restore()
}

function number(ctx,s,x,y,w,style){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(w/60,w/60)
  let ink=night
  if(style==='round'){
    ctx.fillStyle=night;ctx.beginPath();ctx.arc(0,0,30,0,2*Math.PI);ctx.fill()
    ctx.fillStyle=cream;ctx.beginPath();ctx.arc(0,0,28.8,0,2*Math.PI);ctx.fill()
    ctx.scale(1.48,1.67)
  }else if(style==='raid'){
    ctx.transform(1,0,-.21,1,0,0)
    ink=paper
    ctx.scale(2.1,2.26)
  }else{
    ctx.fillStyle=night;ctx.fillRect(-30,-28,60,56)
    ctx.fillStyle=paper;ctx.fillRect(-28,-17,56,43)
    label(ctx,'PRL',0,-22,23,6,paper,.15)
    ctx.fillStyle=s.accent;ctx.fillRect(-27,-25,12,6);ctx.fillRect(15,-25,12,6)
    ctx.translate(0,4.5);ctx.scale(1.78,1.78)
  }
  for(let layer=style==='raid'?1:0;layer>=0;layer--){
    for(let j=0;j<2;j++){
      ctx.save();ctx.translate(j*14-13,-10)
      const shape=path(digits[s.number[j]])
      if(layer){ctx.lineWidth=3;ctx.strokeStyle=night;ctx.stroke(shape)}
      else{ctx.fillStyle=ink;ctx.fill(shape,'evenodd')}
      ctx.restore()
    }
  }
  ctx.restore()
}

const marks=[
  'M0 10L4 0H7L3 10ZM5 10L9 0H12L8 10Z',
  'M0 10L5 0H9L5 7H10L8 10Z',
  'M0 3L6 0L12 3L6 6ZM0 5L6 8L12 5V8L6 11L0 8Z',
  'M0 4H5V0H8V4H12V7H8V10H5V7H0Z',
  'M0 0H12L10 3H0ZM0 4H9L7 7H0ZM0 8H6L5 10H0Z',
  'M0 10L4 0H7L3 10ZM5 10L9 0L12 10Z',
  'M0 5L5 0H10L5 5L10 10H5Z',
  'M0 0H5V5H0ZM5 5H10V10H5Z',
  'M0 10L5 0H11L7 4H11L3 10L5 6Z',
  'M0 0H11L8 3H3V10H0ZM5 5H10L5 10Z'
]
const partners=['TEXAL','DUROX','NARIX','HELTO','AXOIL','KORVA','EXERA','VORIX','KYNAX','COFRA']

export function drawRacing(ctx,s,face,engine){
  const {car,layout:v,accent:A,foil:B,paint:P,team}=s
  const rs=car==='c992',sil=car==='s15'||rs,c7=car==='c7-sport',raid=car==='raptor',gt=car==='velo',hf=car==='stratos'
  const style=raid?'raid':gt||hf&&v%3!==1?'round':'square'
  const W=gt?cream:paper
  const fill=(c,d)=>{ctx.fillStyle=c;ctx.fill(new Path2D(d))}
  const box=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  const line=(c,d,w)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke(new Path2D(d))}
  const disk=(c,x,y,r)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()
  }
  const placed=(x,y,angle,fn)=>{ctx.save();ctx.translate(x,y);ctx.rotate(angle);fn();ctx.restore()}
  const badge=(c,x,y,w)=>{
    placed(x,y,0,()=>{ctx.scale(w/12,w/12);ctx.translate(-6,-5);fill(c,marks[v])})
  }
  const checker=(c,x,y,n,m,b,skew=0)=>placed(x,y,0,()=>{
    ctx.transform(1,0,skew,1,0,0)
    for(let j=0;j<m;j++)for(let i=j%2;i<n;i+=2)box(c,i*b,j*b,b,b)
  })
  const bands=(d,a,b,c,w)=>{line(a,d,w);line(b,d,w*.79);line(c,d,w*.18)}
  const slash=(c,x,y,n,span,thick,step,angle=-.7)=>placed(x,y,0,()=>{
    ctx.transform(1,0,angle,1,0,0)
    for(let i=0;i<n;i++)box(c,step*i,0,thick,span)
  })
  // Different letter spacing, mounting plaques and icon proportions give
  // the teams their own wordmarks even when the same font is used.
  const word=(x,y,w,h,compact=false)=>{
    ctx.save();ctx.translate(x,y)
    const variant=(v+(hf?2:gt?3:raid?4:0))%5
    const light=variant===1||variant===4
    const bg=light?W:night,ink=light?night:W
    const mark=light?night:W
    const symbol=!compact&&(variant===1||variant===2||variant===3)
    const skew=gt?0:variant===1?.07:.18
    ctx.transform(1,0,-skew,1,0,0)
    if(variant===3){
      box(ink,-w*.5-.7,-h*.5-.7,w+1.4,h+1.4)
      box(bg,-w*.5,-h*.5,w,h)
    }else if(variant===4){
      ctx.beginPath();ctx.ellipse(0,0,w*.54,h*.68,0,0,2*Math.PI)
      ctx.strokeStyle=night;ctx.lineWidth=h*.17;ctx.stroke()
      ctx.fillStyle=bg;ctx.fill()
    }else{
      box(bg,-w*.5,-h*.5,w,h)
      if(variant===0)box(A,-w*.5,h*.42,w,h*.12)
    }
    if(symbol)badge(mark,-w*.39,0,w*.14)
    const height=variant===4?.54:.63
    label(ctx,team,symbol?w*.086:0,0,w*(symbol?.736:variant===4?.8:.91),h*height,ink,0,variant===4?2:.92)
    ctx.restore()
  }
  const partner=(index,x,y,w,h,inverse=false)=>{
    const bg=inverse?W:night,fg=inverse?night:W
    box(bg,x-w*.5,y-h*.5,w,h)
    label(ctx,partners[(v+index)%10],x,y,w*.89,h*.69,fg,.13,1.2)
  }
  // Keep all essential information inside the 128..269 door aperture.
  // Lines and two-tone paint can continue through the wheel openings.
  const sidePaint=()=>{
    if(car==='apex'||c7||sil){
      switch(v){
        case 0:
          fill(A,'M0 8L140 80L282 0H400L243 100H0Z')
          fill(B,'M0 23L157 90L308 0H343L223 89H400V100H0Z')
          slash(W,329,0,4,37,3,10,-1.6)
          break
        case 1:
          fill(B,'M0 8Q198 100 298 27L355 0H400L294 69Q177 105 0 25Z')
          fill(A,'M0 26Q135 103 271 26L226 60L391 3Q126 154 0 26Z')
          slash(A,316,0,7,20,5,9,-1.2)
          break
        case 2:
          box(B,0,0,400,10)
          fill(A,'M0 100V21L121 77H235L306 0H400V100Z')
          slash(P,342,0,4,57,9,15,-.92)
          line(B,'M98 100L162 70H247L392 21',4)
          break
        case 3:
          disk(A,287,12,82);disk(B,287,12,64);disk(P,287,12,46)
          box(B,0,74,400,16);box(A,0,92,400,8);checker(A,36,4,10,3,10,-.72)
          break
        case 4:
          fill(B,'M0 0H114L198 100H0ZM400 0H261L188 100H400Z')
          slash(A,266,0,3,100,9,17,-.75)
          fill(W,'M89 0H116L194 100H185Z')
          break
        case 5:
          fill(A,'M0 21L140 37L241 0H400V41L254 89L0 44Z')
          fill(B,'M0 15L166 25L306 0L212 29L340 3L222 54Z')
          box(A,0,88,400,12);box(B,0,81,400,4)
          break
        case 6:
          fill(B,'M0 76H208Q245 76 291 24L316 0H400L306 100H0Z')
          line(A,'M0 88H216Q250 88 300 29L349 -10',13)
          checker(A,32,0,10,2,11,.6)
          break
        case 7:
          fill(A,'M0 0H150L92 100H0ZM400 0H353L173 100H400Z')
          fill(B,'M53 0H84L134 100H76ZM165 100L323 0H343L191 100Z')
          line(night,'M0 47L188 89L400 14',4)
          break
        case 8:
          fill(A,'M0 4L225 68L206 37L400 5V30L274 51L324 100L0 66Z')
          fill(B,'M0 32L265 82L239 47L400 10L269 50L311 100Z')
          slash(B,112,0,5,28,5,13,.42)
          break
        case 9:
          box(B,0,19,400,45)
          fill(A,'M0 84L188 69L297 0H400L218 93H0Z')
          checker(P,279,10,14,3,8,-1.4)
          break
      }
    }else if(hf){
      switch(v){
        case 0:
          bands('M0 65H189Q275 65 325 -15',B,A,B,42)
          line(A,'M0 89H200Q280 89 353 -7',3)
          break
        case 1:
          fill(A,'M0 0H123L226 100H0ZM400 0H281L224 100H400Z')
          fill(B,'M0 0H86L176 100H148ZM400 0H335L260 100H304Z')
          break
        case 2:
          box(A,0,28,400,48);box(B,0,36,400,10);box(B,0,56,400,10)
          box(A,0,82,400,3);box(B,0,87,400,13)
          break
        case 3:
          disk(A,132,45,114);disk(P,132,45,75)
          slash(B,309,0,3,100,16,22,-1.07);box(B,0,87,400,8)
          break
        case 4:
          fill(B,'M0 3L147 83Q266 86 400 0V100H0Z')
          line(A,'M0 4Q229 167 400 -36',20);line(W,'M0 18Q223 181 400 -19',3)
          break
        case 5:
          box(A,0,75,400,14);box(B,0,80,400,4)
          line(A,'M0 23Q87 40 140 14L237 5Q329 36 400 9',2)
          break
        case 6:
          fill(A,'M0 3L196 32L400 3V72L196 57L0 72Z')
          line(B,'M0 64L200 43L400 64',7)
          break
        case 7:
          box(A,0,0,400,19);box(B,0,23,400,5)
          checker(A,0,73,35,3,12,.13)
          break
        case 8:
          fill(A,'M0 0L278 90L400 0V100H0Z')
          fill(B,'M0 22L291 88L400 21V44L286 95Z')
          slash(W,140,0,4,30,4,8,-1.3)
          break
        case 9:
          line(A,'M0 65L196 24L400 65',26)
          line(B,'M0 80L196 39L400 80',3)
          box(A,0,92,400,3)
          break
      }
    }else if(gt){
      // Historic race numbers float on roundels. Pair thin coach lines
      // with separate nose paint rather than a full modern door wrap.
      switch(v){
        case 0:
          box(A,0,56,400,10);box(A,0,69,400,3);box(B,0,74,400,3)
          break
        case 1:
          box(A,0,60,400,2);box(A,0,66,400,2)
          fill(B,'M0 0H69L37 100H0Z');slash(A,74,0,2,100,6,10,-.32)
          break
        case 2:
          box(A,0,48,400,25);box(B,0,77,400,4)
          checker(P,276,48,18,2,12)
          break
        case 3:
          bands('M0 55Q176 95 400 12',B,A,A,20)
          break
        case 4:
          fill(A,'M0 60Q217 120 349 3L400 19V100H0Z')
          line(B,'M0 60Q217 120 349 3L400 19',4)
          break
        case 5:
          disk(A,78,90,99);disk(P,78,90,84)
          line(A,'M0 73H251L364 -4',7);line(B,'M0 81H251L364 4',4)
          break
        case 6:
          box(A,0,40,400,16);box(B,0,56,400,14);box(A,0,73,400,3)
          slash(P,300,40,7,31,5,12,-.9)
          break
        case 7:
          fill(B,'M0 0H400V18L198 37L0 18Z')
          line(A,'M0 6L198 27L400 6',6)
          break
        case 8:
          box(B,0,0,78,100);box(A,0,0,59,100)
          box(A,0,57,400,6);box(A,0,68,400,6)
          break
        case 9:
          fill(A,'M0 39L209 57L400 4V45L209 67Z')
          line(B,'M0 39L209 69L400 47',4)
          break
      }
    }else{
      switch(v){
        case 0:
          fill(A,'M0 0L198 79L400 0V100H0Z')
          fill(B,'M0 0L184 87L348 0H378L220 96Z')
          slash(P,304,38,8,46,7,10,-.53)
          break
        case 1:
          fill(B,'M0 100V12L234 85L343 0H400V100Z')
          fill(A,'M0 17L217 51L362 0L251 79L0 24Z')
          checker(B,103,0,9,2,9,-.6)
          break
        case 2:
          fill(A,'M0 0L194 32L166 64L400 0L268 100H0Z')
          fill(B,'M183 0L134 37L400 8L144 94L247 42L54 76Z')
          slash(P,355,0,5,32,3,8,-.8)
          break
        case 3:
          fill(A,'M0 55L60 20L87 34L121 15L196 61L286 12L311 21L354 4L400 33V100H0Z')
          fill(B,'M0 48L118 80L258 60L400 8V27L283 81L141 96Z')
          break
        case 4:
          fill(A,'M0 0H114L301 71L400 40V100H0Z')
          fill(B,'M0 100L120 63L152 80L277 28L226 57L398 0L247 87Z')
          slash(P,328,35,6,65,6,12,-.96)
          break
        case 5:
          bands('M0 18H136Q162 18 189 50T242 82H400',B,A,A,42)
          checker(B,280,0,10,3,12,.66)
          break
        case 6:
          slash(A,111,0,4,100,14,18,-.89)
          fill(B,'M0 94L256 55L400 0V20L248 91Z')
          slash(A,342,0,6,100,4,11,-.82)
          break
        case 7:
          box(A,0,45,400,55);checker(B,0,30,28,4,15,-.46)
          fill(A,'M400 0L103 85L400 64Z')
          break
        case 8:
          fill(A,'M0 6H400V100H255L131 48L0 80Z')
          fill(B,'M0 0L132 42L129 24L280 86L400 36L289 100L138 66Z')
          slash(W,326,6,4,29,6,12,-1.15)
          break
        case 9:
          fill(B,'M0 0H97L248 88L352 0H400V100H0Z')
          bands('M0 20L230 71L400 -4',W,A,B,28)
          break
      }
    }
  }
  const topPaint=()=>{
    const stripe=(x,w,c=A)=>box(c,x,0,w,200)
    const twin=(x,w,c=A)=>{stripe(x,w,c);stripe(100-x-w,w,c)}
    const mirror=draw=>{
      ctx.save();ctx.translate(100,0);ctx.scale(-1,1);draw();ctx.restore()
      draw()
    }
    if(gt){
      switch(v){
        case 0:twin(32,16);twin(27,2,B);break
        case 1:box(B,0,0,100,23);box(A,0,23,100,3);stripe(68,6);stripe(77,2);break
        case 2:stripe(24,22);stripe(17,4,B);checker(W,24,143,4,11,5.5);break
        case 3:stripe(35,30,B);stripe(38,24);break
        case 4:twin(3,9);twin(15,2,B);stripe(45,10,B);break
        case 5:stripe(29,42);twin(39,3,B);box(A,0,0,100,19);break
        case 6:stripe(66,9);stripe(75,8,B);stripe(61,2);break
        case 7:stripe(25,50,B);stripe(36,28);stripe(48,4,P);break
        case 8:box(B,0,0,100,39);box(A,0,0,100,29);twin(41,7);break
        case 9:stripe(42,16);twin(37,2,B);break
      }
      return
    }
    if(hf){
      switch(v){
        case 0:twin(20,21,B);twin(22,17);twin(12,3);break
        case 1:mirror(()=>{fill(A,'M0 1L50 75L0 200Z');fill(B,'M0 17L37 75L0 147Z')});break
        case 2:twin(18,15);twin(21,5,B);stripe(47,6,B);break
        case 3:disk(A,52,9,39);stripe(48,8,B);twin(5,6);break
        case 4:mirror(()=>{fill(B,'M0 0L31 0L9 77L30 200H0Z');line(A,'M32 0L11 77L32 200',9)});break
        case 5:twin(31,5);twin(28,1,W);box(A,0,0,100,5);break
        case 6:fill(A,'M14 0H86L55 76L76 200H24L45 76Z');stripe(46,8,B);break
        case 7:twin(5,12);twin(20,4,B);checker(A,34,151,4,7,8);break
        case 8:mirror(()=>{fill(A,'M0 0L50 49L0 92Z');fill(B,'M0 0L50 42L0 20Z')});stripe(25,15);break
        case 9:twin(0,16);twin(19,2,B);stripe(47,6);break
      }
      return
    }
    if(raid)box(B,0,54,100,86)
    switch(v){
      case 0:mirror(()=>{fill(A,'M0 0L36 0L17 66L38 200H0Z');line(B,'M30 -6L12 66L30 200',8)});break
      case 1:fill(B,'M0 9Q67 47 100 7V41L0 82Z');fill(A,'M0 32L100 0L26 41L100 23L0 76Z');twin(10,6);break
      case 2:fill(A,'M0 5L100 38V89L0 65Z');line(B,'M0 14L100 48',6);stripe(14,10);slash(A,79,0,3,39,4,9,-.42);break
      case 3:disk(A,27,12,53);disk(B,27,12,39);disk(P,27,12,26);stripe(67,12,B);break
      case 4:mirror(()=>{fill(B,'M0 0L48 59L0 165Z');slash(A,0,0,2,60,4,8,.69)});twin(7,12,B);break
      case 5:twin(8,19);twin(13,5,B);fill(B,'M0 58L49 19L100 58L49 39Z');break
      case 6:bands('M0 16L100 62',W,A,B,21);stripe(73,6);checker(A,0,137,10,7,10);break
      case 7:stripe(15,23);stripe(40,6,B);stripe(78,13);checker(B,70,0,5,5,6);break
      case 8:fill(A,'M0 6L67 38L28 48L100 85V40L36 0Z');slash(B,50,0,5,49,4,10,-.72);stripe(14,5);break
      case 9:stripe(21,58,B);stripe(26,48);checker(B,26,150,6,7,8);break
    }
    if(raid){
      // Bed rails and front outer fenders carry the same strong secondary hue.
      twin(0,6);box(B,0,0,100,4)
    }
  }

  if(face==='side'){
    sidePaint()
    const y=gt?40:raid?43:45
    if(gt){
      // Vintage panels carry the race roundel at the centre of the door.
      number(ctx,s,196,y,62,style)
      word(241,38,34,10,true)
      partner(2,149,39,28,9,v%2===0)
      partner(0,149,50,25,7,v%2!==0)
    }else{
      const rearPlate=[3,5,8].includes(v)
      const x=c7||sil?(rearPlate?227:173):rearPlate?234:158,t=c7||sil?(rearPlate?175:225):rearPlate?164:229
      number(ctx,s,x,y,c7||sil?42:raid?55:hf?55:54,style)
      word(t,y-4,c7||sil?51:raid?68:71,c7||sil?16:raid?23:20)
      partner(1,t-(c7?12:15),y+14,c7?23:29,9,true)
      partner(4,t+(c7?12:16),y+14,c7?23:29,9)
      partner(7,108,12,29,8,true)
      partner(3,291,10,26,7)
      if(!hf){
        box(night,0,86,400,14)
        for(let j=0;j<3;j++)label(ctx,partners[(v+3+j)%10],154+j*44,92,33,6,W,.18)
        if(raid)slash(A,275,86,6,14,5,9,-.85)
      }
    }
    return
  }

  if(face==='top'){
    // The 3D projector stores +X at texture right. In chase view +X is
    // screen left, so reflect once here before composing oriented lettering.
    ctx.translate(100,0);ctx.scale(-1,1)
    topPaint()
    const y=rs?113:c7?128:gt?165:hf?105:raid?103:119
    number(ctx,s,50,y,rs?33:c7||sil?38:gt?43:hf?35:raid?39:47,style)
    const cut=engine!==0
    placed(50,cut?(gt?18:14):sil?33:c7?53:gt?34:hf?31:27,Math.PI,()=>{
      if(gt&&!cut){
        number(ctx,s,0,0,45,style)
      }else{
        const w=rs?48:c7?44:hf?43:cut?47:66
        word(0,0,w,w*.24)
        if(!cut){
          partner(1,-9,12.8,16,5,true)
          partner(4,9,12.8,16,5)
        }
      }
    })
    if(hf||car==='apex')word(50,hf?175:182,43,10,true)
    if(!gt&&!c7)for(const x of [10,90]){
      placed(x,hf?41:26,x===10?-Math.PI/2:Math.PI/2,()=>partner(v+2,0,0,hf?16:24,5,true))
    }
    return
  }

  // A crop of the actual paint arcs makes the thumbnail match its bodywork.
  ctx.save();ctx.translate(-133,-1);ctx.scale(1.12,1.08);sidePaint();ctx.restore()
  number(ctx,s,50,37,54,style)
  word(50,76,82,19)
}
