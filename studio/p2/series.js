// P1, P3, P4–P7. Body coordinates in P2 metres, +Z forward.
// Each car has an independent loft, glass footprint, axles and trim layout.
// Length and axle centres are fixed first, followed by the sheet-metal stations.
import {coupes} from './cupes.js'
import {saloons} from './berlinas.js'
import {sportUtilities} from './suv.js'
import {vintage} from './clasicos.js'
import {electricCars} from './electricos.js'
import {smallClassics} from './europa.js'
import {muscleCars} from './america.js'
import {stageCars} from './tramo.js'
import {jdmCars} from './japon.js'
import {grandCars} from './turismo.js'
import {asiaCars} from './oriente.js'
import {paddockCars} from './paddock.js'
import {conceptCars} from './laboratorio.js'
import {compactCars} from './compactos.js'
import {registerRecords} from './records.js'
const descriptions={
  tridente:'Nariz en flecha, ópticas verticales y dos grandes pilotos anulares.',
  p1:'Cabina de cristal oscuro, branquias de carbono y un escape central elevado.',
  spyder:'Biplaza abierto con dos jorobas y escapes orientados hacia arriba.',
  zen:'Filo de aluminio, diez proyectores y un puente rojo sobre la zaga.',
  woking:'Biplanos en las puertas, toma de admisión sobre el puesto central y ala negra.',
  stern:'Cuatro faros ovalados, techo con toma de aire y ala envolvente de una pieza.',
  jag:'Cúpula alargada, tapas de faro descendentes y llantas de disco ventiladas.',
  nord:'Aletas altas, faros de doble lóbulo y zaga elevada sobre el difusor.',
  miura:'Aletas redondeadas, faros ovalados y dos franjas marfil sobre la carrocería verde.',
  cuneo:'Morro en cuña, tomas de aire detrás de las puertas y un gran alerón en delta.',
  testa:'Cinco lamas por costado conducen el aire a los radiadores laterales.',
  vector:'Cabina acristalada, llantas de turbina y tomas triangulares en los flancos.',
  julia:'Berlina de cuatro puertas con escudo central y tres arcos de luz por faro.',
  vier:'Cupé de morro largo con doble parrilla vertical y techo oscuro.',
  delta:'Cuatro faros redondos, pasos de rueda cuadrados y alerón sobre el portón.',
  turbine:'Compacto de motor central con tomas laterales y ala de Grupo B.',
  hakone:'Gran turismo de capó plano y cuatro pilotos circulares.',
  aichi:'Faros de tres lupas bajo una sola cubierta y alerón en arco.',
  rotor:'Cupé rotativo con doble proyector en cada faro escamoteable.',
  midori:'Cabina adelantada, motor central y una franja roja bajo el alerón.',
  mustang:'Fastback con persianas laterales y tres pilotos verticales por lado.',
  charger:'Muscle car de cintura estrecha y pilotos horizontales estriados.',
  viper:'Roadster con branquias en el capó y escapes laterales.',
  superbird:'Morro alargado y ala alta para los óvalos americanos.',
  buggy:'Buggy con jaula tubular y motor bóxer a la vista.',
  titan:'Camión de raid con faros protegidos y una batería de luces sobre la cabina.',
  dune:'Cupé de raid con pasos de rueda elevados y alerón envolvente.',
  trailmaster:'Todoterreno corto con cabrestante y rueda de repuesto en el portón.',
  borough:'Clásico de rally con techo blanco, bisagras vistas y parrilla cromada.',
  kafer:'Perfil redondeado y rejillas traseras para refrigerar el motor.',
  classic:'Pickup de época con estribos y parrilla de cuatro barras.',
  hachiro:'Cupé de portón en cuña, molduras oscuras y faros escamoteables.',
  rosso:'Cuña italiana con tomas laterales y un alerón integrado en la carrocería.',
  enduro:'Prototipo de resistencia con cabina baja y ópticas bajo cúpulas.',
  volt:'Deportivo eléctrico con ópticas matriciales y difusor de nueve aletas.'
}
const workshop=[]
function model(id,name,type,colors,plate,dims,axles,points,glass,options={}){
  const [paint,accent,rim,detail]=colors.split(' ').map(c=>'#'+c)
  const [back,nose,h,radius,width,axle,base=.147]=dims
  const [rear,front]=axles
  const [a,b,w,A,B,W,bow=.042,roof=.058]=glass
  const arch=radius+(options.raid?.064:.035)
  const cabin={low:[a,b,w],high:[A,B,W],bow,roof,
    frontBend:[options.round?.192:options.square?.041:.103,options.round?.132:.054],
    rearBend:[options.square?.042:.128,.061]}
  if(options.bend){
    cabin.frontBend=options.bend.slice(0,2)
    cabin.rearBend=options.bend.slice(2)
  }
  const hull=points.map(([z,w,y,o=y])=>[z,w,y,o])
  if(hull[0][0]!==back||hull.at(-1)[0]!==nose)throw Error(id+' endpoints')
  if(options.street)options={rearArch:arch,...options}
  const maxW=Math.max(...hull.map(p=>p[1]))
  workshop.push({id,name,type,description:descriptions[id],paint,accent,rim,detail,plate,hull,cabin,back,nose,base,h,radius,width,axle,
    arch,front,rear,spokes:6,bank:[4,1],shell:true,plateY:.431,outletY:base+.092,
    scale:Math.min(.955,3.58/(nose-back)),wrap:[nose,-back,maxW,base,hull.find(p=>p[0]>=0)[2]],
    ...options})
}
// Europa. Ratios of wheelbase to overall length, scaled for the P2 camera.
model('julia','Júlia QV','Berlina italiana','087250 fff3d0 bd8c4d c72627','JUL510',
 [-2.18,2.18,1.365,.355,.267,.824],[-1.218,1.432],
 [[-2.18,.783,.914,.924],[-2.10,.848,.949,.956],[-1.91,.91,.968,.983],[-1.66,.945,.969,1.01],[-1.26,.952,.955,1.012],[-.65,.912,.939,.978],[.05,.898,.924,.949],[.74,.914,.897,.942],[1.32,.942,.844,.941],[1.68,.937,.779,.901],[1.968,.887,.726,.844],[2.119,.817,.694,.791],[2.18,.761,.688,.767]],
 [-1.736,.864,.788,-.757,.298,.657,.034,.059],{doors:4,round:true,spokes:5,bank:[6,1.04],plateY:.516})
model('vier','Vier M4','Cupé bávaro','ddd925 1c2232 303342 15b3fa','VIER04',
 [-2.234,2.234,1.332,.355,.282,.831],[-1.284,1.379],
 [[-2.234, .842,.914,.938],[-2.05,.934,.966,.957],[-1.4,.977,1,.994],[-.71,.911,.958,.949],[.06,.897,.938,.936],[.83,.935,.9,.93],[1.38,.967,.856,.925],[1.879,.946,.775,.858],[2.234,.814,.711,.812]],
 [-1.846,.827,.788,-.756,.209,.664,.048,.061],{round:true,spokes:10,pairs:true,blackTop:true,bank:[6,.99],plateY:.556})
model('delta','Valle HF','Rally integral','f9ecda b51d36 f7faf3 382456','HF1988',
 [-1.844,1.844,1.476,.363,.283,.816],[-1.147,1.144],
 [[-1.844,.827,.953,.968],[-1.73,.898,.987,.999],[-1.2,.926,1.012,1.022],[-.7,.846,.976,.959],[0,.856,.994,.976],[.721,.872,.96,.993],[1.19,.94,.942,1.018],[1.66,.913,.876,.928],[1.844,.862,.843,.857]],
 [-1.787,.963,.81,-1.461,.312,.735,.009,.028],{square:true,doors:4,spokes:14,plateY:.632})
model('turbine','Turbine 205','Grupo B','1649bf ffdf2a e1ad44 ffffff','T16185',
 [-1.811,1.811,1.453,.379,.304,.841],[-1.155,1.194],
 [[-1.811,.863,.915,.977],[-1.63,.947,.969,1],[-1.16,.965,1.016,1.053],[-.73,.899,.99,1.015],[0,.861,.976,.969],[.835,.91,.933,.984],[1.204,.957,.903,1],[1.672,.93,.857,.908],[1.811,.855,.819,.832]],
 [-1.754,.991,.792,-1.369,.363,.703,.011,.035],{square:true,mid:true,spokes:9,plateY:.485})
// Japón
model('hakone','Hakone R34','GT de tracción integral','1959cf c6cfde b7bdd2 233152','R34002',
 [-2.19,2.19,1.328,.352,.271,.824],[-1.227,1.311],
 [[-2.19,.858,.924,.937],[-1.981,.92,.978,.952],[-1.24,.933,.973,.971],[-.78,.904,.959,.944],[0,.878,.939,.943],[.718,.901,.92,.928],[1.31,.934,.881,.953],[1.927,.91,.801,.815],[2.19,.839,.731,.797]],
 [-1.448,.817,.778,-.778,.241,.668,.029,.041],{square:true,spokes:6,bank:[6,1.12],plateY:.519})
model('aichi','Aichi A80','Gran turismo japonés','fd6016 fff4ea bfc4c9 202339','A80093',
 [-2.26,2.26,1.275,.326,.235,.76,.137],[-1.28,1.27],
 [[-2.26,.841,.854,.844],[-2.19,.863,.91,.909],[-2.01,.88,.938,.953],[-1.76,.888,.94,.973],
  [-1.33,.892,.926,.977],[-.965,.868,.901,.939],[-.602,.845,.873,.904],[0,.84,.841,.856],
  [.557,.857,.826,.85],[.889,.873,.814,.869],[1.26,.88,.782,.872],[1.538,.874,.756,.845],
  [1.759,.858,.716,.777],[1.945,.84,.66,.703],[2.124,.819,.568,.601],[2.219,.796,.518,.539],[2.26,.781,.478,.493]],
 [-1.859,.914,.752,-.801,.163,.61,.039,.065],
 {round:true,spokes:5,bank:[6,.94],plateY:.412,rearWidth:.255,rearAxle:.753,tip:[.204,.246],bend:[.172,.108,.174,.106]})
model('rotor','Rotor FD','Cupé rotativo','ffce18 161725 242333 ed3035','FD130B',
 [-2.063,2.063,1.216,.341,.271,.814],[-1.129,1.191],
 [[-2.063,.782,.756,.772],[-1.87,.882,.827,.865],[-1.44,.947,.86,.937],[-1.18,.956,.858,.958],[-.462,.863,.871,.892],[.284,.854,.866,.855],[.876,.902,.802,.891],[1.227,.943,.731,.94],[1.62,.922,.621,.798],[1.97,.85,.521,.568],[2.063,.707,.486,.493]],
 [-1.733,.728,.743,-.674,.135,.601,.066,.054],{round:true,spokes:5,popup:true,bank:[4,1.37],plateY:.422})
model('midori','Midori NA1','Motor central','e62f2a fff4e6 faf3de 181b28','NA1090',
 [-2.125,2.125,1.154,.331,.255,.807,.133],[-1.272,1.169],
 [[-2.125,.859,.808,.835],[-1.839,.92,.86,.855],[-1.23,.933,.883,.926],[-.807,.931,.873,.908],[-.32,.874,.843,.843],[.3,.865,.812,.809],[.981,.921,.722,.83],[1.255,.927,.667,.888],[1.782,.901,.554,.649],[2.125,.793,.45,.465]],
 [-1.173,1.236,.754,-.604,.408,.622,.042,.052],{mid:true,blackTop:true,popup:true,spokes:5,bank:[6,1.2],plateY:.436})
// América
model('mustang','Stallion 67','Fastback V8','13523d f6eac6 b9bdc2 d3b65a','V80167',
 [-2.17,2.17,1.311,.369,.271,.813],[-1.189,1.38],
 [[-2.17,.858,.884,.902],[-1.98,.918,.922,.931],[-1.42,.938,.98,1.011],[-1.074,.945,.964,.989],[-.39,.87,.925,.926],[.366,.868,.916,.947],[1.352,.917,.87,.97],[1.91,.911,.808,.887],[2.17,.84,.79,.827]],
 [-1.959,.681,.766,-.779,.056,.622,.015,.052],{spokes:5,bank:[8,.72],plateY:.372})
model('charger','Outlaw 69','Muscle car','773060 f9d441 9a90a0 f49930','HEM069',
 [-2.294,2.294,1.344,.367,.291,.854],[-1.287,1.371],
 [[-2.294,.866,.916,.937],[-2.093,.96,.936,.972],[-1.317,.994,.983,1.051],[-.771,.942,.975,.991],[-.079,.871,.915,.936],[.64,.918,.916,.944],[1.375,.961,.9,.963],[2.071,.949,.861,.884],[2.294,.881,.818,.826]],
 [-1.562,.724,.791,-.998,.144,.686,.017,.035],{square:true,spokes:5,bank:[8,.68],plateY:.374})
model('viper','Venom 92','Roadster V10','bd0c28 ffe3ac b6ac9e 292536','V10092',
 [-2.127,2.127,1.2,.357,.314,.867,.161],[-1.196,1.324],
 [[-2.127,.817,.772,.822],[-1.87,.959,.875,.951],[-1.31,1,.916,1.005],[-.932,.956,.901,.938],[-.476,.851,.869,.879],[0,.862,.828,.843],[.54,.918,.842,.872],[1.302,1.002,.814,1.002],[1.811,.94,.698,.82],[2.127,.817,.543,.616]],
 [-1.013,.328,.737,-.944,-.116,.677],{open:true,spokes:3,bank:[10,.79],plateY:.413})
model('superbird','Supraero 70','Óvalo americano','10bacc ff7110 272833 ffeaaa','AERO70',
 [-2.356,2.356,1.354,.366,.294,.826],[-1.245,1.27],
 [[-2.356,.86,.875,.928],[-2.127,.926,.944,.969],[-1.263,.959,.982,1.009],[-.763,.924,.958,.963],[.178,.896,.935,.929],[.675,.901,.922,.939],[1.27,.931,.898,.97],[1.799,.905,.768,.837],[2.16,.832,.593,.628],[2.356,.752,.439,.521]],
 [-1.843,.686,.786,-.828,.123,.664,.023,.044],{square:true,spokes:8,bank:[8,.76],plateY:.409})
// Tierra
model('buggy','Marea Baja','Buggy de dunas','ffbc3d 602e95 a29db3 ffecd8','BAJA77',
 [-1.775,1.775,1.562,.438,.33,.991,.332],[-1.1,1.119],
 [[-1.775,.703,.789,.894],[-1.402,.805,.856,1.025],[-1.107,.814,.916,1.097],[-.881,.759,.856,.965],[-.607,.765,.719,.678],[0,.733,.651,.667],[.453,.782,.781,.787],[1.092,.819,.836,1.07],[1.42,.792,.781,.967],[1.775,.619,.606,.736]],
 [-.9,.633,.678,-.844,.309,.619],{open:true,raid:true,spokes:6,plateY:.598})
model('titan','Titán T4','Camión de raid','1859bd ffd81e a2afbc 5aaff5','T4RAID',
 [-2.31,2.31,2.306,.478,.365,.926,.386],[-1.359,1.338],
 [[-2.31,.943,1.118,1.11],[-1.986,1.01,1.162,1.16],[-1.316,1.035,1.154,1.169],[-.204,1.005,1.169,1.151],[.689,1.018,1.204,1.222],[1.351,1.05,1.206,1.231],[1.823,.993,1.203,1.146],[2.31,.889,1.067,1.022]],
 [-.201,1.734,.959,-.169,1.498,.893,.012,.033],{square:true,raid:true,spokes:8,bank:[8,.57],plateY:.707})
model('dune','Dune 959','Raid de resistencia','eee8d7 2547a7 aab8c0 f13931','DUN959',
 [-2.064,2.064,1.365,.416,.318,.851,.267],[-1.117,1.149],
 [[-2.064,.832,.879,.891],[-1.888,.951,.928,.952],[-1.245,.982,.997,1.038],[-.761,.919,.978,.991],[0,.892,.96,.953],[.731,.902,.932,.99],[1.169,.969,.871,1.034],[1.692,.94,.739,.89],[1.965,.884,.614,.692],[2.064,.781,.616,.643]],
 [-1.829,.815,.771,-.744,.247,.646,.058,.061],{round:true,mid:true,raid:true,spokes:6,bank:[6,1],plateY:.53})
model('trailmaster','Trailmaster 40','Todoterreno corto','e57b18 0b5960 c7c8b6 ffeec2','FJ4064',
 [-1.852,1.852,1.844,.444,.321,.87,.312],[-1.081,1.123],
 [[-1.852,.894,1.069,1.064],[-1.658,.942,1.104,1.125],[-1.141,.972,1.12,1.132],[-.861,.936,1.118,1.116],[0,.913,1.11,1.106],[.627,.923,1.107,1.107],[1.128,.974,1.11,1.155],[1.619,.943,1.063,1.103],[1.852,.824,1.039,1.011]],
 [-1.828,.702,.832,-1.715,.482,.815,.014,.032],{square:true,raid:true,spokes:6,plateY:.47})
// Additional chassis from the original Light and High sheets. Coda is
// occupied by Badlands R on disk, so the older truck uses its own key.
model('borough','Borough K','Clásico de rally','df3223 204ec2 f9efd4 fff0cf','GB1963',
 [-1.635,1.635,1.456,.333,.222,.746],[-1.058,1.069],
 [[-1.635,.761,.861],[-1.499,.804,.912,.945],[-1.063,.841,.929,.94],[0,.79,.957,.944],[.742,.822,.924,.934],[1.152,.858,.874,.917],[1.47,.845,.821,.862],[1.635,.741,.733,.792]],
 [-1.523,.868,.736,-1.301,.546,.679,.013,.034],{square:true,spokes:8,plateY:.545})
// Type 1 saloon. Body ends exclude the two projecting bumper bars.
model('kafer','Käffa 63','Clásico refrigerado por aire','86c6bc eee0c7 f5e9d8 b52b1c','DE1963',
 [-1.935,1.935,1.5,.319,.157,.653,.197],[-1.137,1.263],
 [[-1.935,.309,.526,.415],[-1.876,.365,.68,.513],[-1.706,.448,.879,.656],[-1.446,.545,1.044,.835],[-1.19,.589,1.075,.928],
  [-.824,.625,1.071,.972],[-.355,.642,1.064,.981],[.257,.643,1.059,.978],[.667,.611,1.046,.963],
  [.964,.522,1.009,.879],[1.257,.427,.934,.746],[1.546,.346,.807,.566],[1.762,.302,.657,.424],[1.892,.256,.503,.362],[1.935,.226,.398,.333]],
 [-1.441,.666,.58,-.731,.381,.531,.054,.084],
 {round:true,mid:true,spokes:0,plateY:.486,outletX:.22,outletY:.209,rearAxle:.644,tip:[.067,.061],bend:[.053,.055,.105,.112]})
model('classic','Truck Classic','Pickup de época','ffc225 ff6417 c5bfb3 192e60','USA055',
 [-2.114,2.114,1.696,.391,.295,.859,.226],[-1.23,1.294],
 [[-2.114,.896,1.019,1.046],[-1.814,.921,1,1.03],[-1.23,.979,.991,1.087],[-.77,.93,.997,1.049],[-.38,.9,1.03,1.026],[.492,.873,1.062,1.071],[1.24,.987,1.046,1.13],[1.729,.956,.994,1.088],[2.114,.835,.896,.967]],
 [-.647,.922,.806,-.531,.627,.724,.027,.068],{bed:true,square:true,bank:[8,.73],spokes:6,plateY:.586})
model('hachiro','Hachiro 86','Derrape','eee9de b61184 f42887 582775','AE1986',
 [-1.937,1.937,1.282,.342,.245,.784],[-1.086,1.167],
 [[-1.937,.815,.826,.888],[-1.75,.854,.886,.891],[-1.128,.901,.913,.926],[-.561,.868,.9,.894],[.273,.839,.896,.877],[.742,.865,.842,.884],[1.158,.88,.769,.862],[1.646,.874,.649,.721],[1.937,.809,.555,.567]],
 [-1.839,.862,.751,-.862,.219,.652,.009,.028],{square:true,popup:true,spokes:6,plateY:.476})
model('rosso','Rosso 40','Cuña italiana','ea2220 20212b c7933c fff5e8','ITA040',
 [-2.162,2.162,1.171,.342,.299,.871,.128],[-1.146,1.236],
 [[-2.162,.937,.809,.843],[-1.894,.973,.882,.912],[-1.17,1.003,.89,.965],[-.709,.962,.879,.908],[-.173,.908,.824,.833],[.623,.92,.742,.812],[1.24,.989,.659,.921],[1.711,.96,.561,.703],[2.162,.867,.414,.438]],
 [-1.654,1.154,.776,-.638,.231,.63,.023,.044],{mid:true,popup:true,spokes:5,bank:[8,1.06],plateY:.396})
model('enduro','Enduro 40','Resistencia clásica','7dcdf3 ff7226 ff7226 eef6f3','LM1966',
 [-2.089,2.089,1.029,.314,.256,.73,.11],[-1.171,1.242],
 [[-2.089,.863,.718,.715],[-2.012,.886,.735,.758],[-1.754,.915,.731,.822],
  [-1.4,.938,.731,.852],[-1.167,.943,.736,.856],[-.929,.931,.743,.827],[-.689,.897,.747,.781],
  [-.406,.861,.742,.714],[.055,.851,.728,.691],[.505,.853,.697,.714],[.85,.871,.649,.784],
  [1.207,.885,.573,.815],[1.38,.882,.535,.8],[1.595,.873,.48,.717],[1.833,.85,.415,.569],
  [1.992,.811,.372,.43],[2.089,.762,.337,.352]],
 [-1.166,1.017,.687,-.569,.29,.546,.061,.041],
 {mid:true,round:true,spokes:6,bank:[8,.84],plateY:.249,rearWidth:.355,rearAxle:.743,rearRadius:.336,rearArch:.373,
  tip:[.092,.228],bend:[.249,.108,.223,.118],outletX:.467,outletY:.221})
model('volt','Volt N','Hipereléctrico','125454 aaf4de 20b7bc 192138','EV0001',
 [-2.21,2.21,1.199,.342,.31,.865,.139],[-1.271,1.286],
 [[-2.21,.815,.742,.832],[-2.081,.906,.776,.831],[-1.593,.997,.817,.921],[-1.219,.999,.834,.972],[-.821,.928,.841,.899],[.031,.857,.826,.811],[.691,.868,.761,.819],[1.287,.974,.684,.926],[1.751,.947,.583,.777],[2.21,.754,.445,.543]],
 [-1.749,1.211,.772,-.752,.341,.617,.072,.056],{mid:true,round:true,blackTop:true,spokes:10,pairs:true,plateY:.405})
// P8. Fix axle/length ratios before the toy-scale changes in stance and track.
// Measured references and choices are recorded in studio/vehiculos/parrilla.
model('miura','Míura SV','Gran turismo italiano','a8cf23 fff1c6 c59141 b98138','SV1971',
 [-2.157,2.157,1.149,.327,.228,.765,.151],[-1.196,1.265],
 [[-2.157,.74,.696,.691],[-2.09,.817,.753,.767],[-1.908,.898,.799,.841],[-1.601,.953,.812,.899],[-1.247,.969,.819,.929],[-.883,.938,.824,.903],[-.449,.868,.804,.804],[.083,.837,.756,.757],[.661,.881,.706,.794],[1.008,.905,.659,.835],[1.296,.923,.627,.849],[1.517,.908,.595,.806],[1.746,.884,.558,.724],[1.965,.832,.494,.61],[2.102,.757,.445,.49],[2.157,.682,.416,.45]],
 [-1.496,.998,.77,-.714,.319,.604,.053,.046],
 {poster:true,round:true,mid:true,spokes:8,bank:[12,.91],plateY:.498,rearRadius:.35,rearWidth:.31,rearArch:.384,rearAxle:.802})
model('cuneo','Cuneo 84','Cuña italiana','eeeae0 d91e28 f7f6ee 34313a','QV5000',
 [-2.067,2.067,1.086,.322,.254,.806,.125],[-1.294,1.153],
 [[-2.067,.878,.741,.752],[-1.921,.959,.824,.848],[-1.71,.98,.88,.881],[-1.268,.995,.929,.91],[-.853,.974,.931,.899],[-.631,.941,.914,.866],[-.338,.918,.853,.837],[.073,.901,.79,.8],[.569,.891,.716,.785],[1.169,.928,.615,.789],[1.477,.916,.548,.701],[1.76,.882,.477,.567],[1.993,.842,.396,.437],[2.067,.807,.373,.386]],
 [-.982,1.147,.803,-.678,.126,.646,.009,.021],
 {poster:true,square:true,mid:true,popup:true,spokes:5,bank:[12,1.02],plateY:.414,rearRadius:.353,rearWidth:.34,rearArch:.389,rearAxle:.844})
model('testa','Testa 84','Doce cilindros opuestos','ee261f fff0bf d0d1d2 282635','TR1984',
 [-2.225,2.225,1.16,.342,.256,.797,.132],[-1.27,1.26],
 [[-2.225,.899,.749,.763],[-2.09,.965,.839,.824],[-1.759,.998,.863,.876],[-1.328,1.009,.897,.927],[-.952,.997,.898,.893],[-.631,.969,.875,.853],[-.279,.91,.819,.796],[.217,.873,.784,.784],[.619,.891,.739,.798],[1.09,.911,.677,.823],[1.331,.924,.649,.821],[1.636,.913,.593,.729],[1.994,.883,.526,.605],[2.154,.82,.498,.534],[2.225,.785,.482,.483]],
 [-1.061,.987,.759,-.756,.291,.615,.022,.036],
 {poster:true,square:true,mid:true,popup:true,spokes:5,bank:[12,.95],plateY:.361,rearRadius:.35,rearWidth:.31,rearArch:.385,rearAxle:.846})
model('vector','Vektor W8','Prototipo americano','322360 ff3d8f bfc5df ff8737','V8W091',
 [-2.189,2.189,1.094,.323,.253,.794,.128],[-1.349,1.273],
 [[-2.189,.886,.778,.76],[-2.048,.95,.813,.833],[-1.774,.961,.892,.896],[-1.34,.973,.925,.932],[-1.009,.968,.926,.924],[-.716,.931,.906,.896],[-.448,.878,.862,.853],[.004,.875,.793,.804],[.532,.899,.73,.803],[.969,.909,.632,.783],[1.315,.926,.557,.794],[1.631,.923,.487,.688],[1.94,.887,.411,.519],[2.128,.862,.362,.408],[2.189,.833,.346,.366]],
 [-1.587,1.194,.799,-.72,.161,.632,.014,.024],
 {poster:true,square:true,mid:true,blackTop:true,spokes:14,bank:[8,.94],plateY:.477,rearRadius:.357,rearWidth:.316,rearArch:.392,rearAxle:.823})
// P09. Longitudinal hard points in metres. See the dated road specs and FIA
// sheets in the package. The final scale is set once per car, never per axle.
const gt={homologation:true,poster:true,round:true,mid:true}
model('woking','Woking F1','Triplaza de resistencia','ff790b 242430 626370 ffd577','LM1995',
 [-2.1825,2.1825,1.163,.332,.258,.803,.108],[-1.5835,1.1345],
 [[-2.1825,.837,.822,.792],[-2.106,.907,.844,.835],[-1.915,.963,.853,.889],[-1.581,.978,.855,.924],[-1.208,.936,.838,.882],[-.975,.909,.819,.858],[-.673,.895,.776,.82],[-.314,.879,.722,.765],[.227,.88,.692,.749],[.661,.931,.69,.78],[1.126,.956,.618,.844],[1.399,.949,.55,.787],[1.697,.935,.493,.667],[1.917,.906,.443,.564],[2.083,.836,.394,.49],[2.1825,.735,.365,.399]],
 [-1.708,1.119,.779,-.597,.248,.604,.051,.039],
 {...gt,spokes:5,bank:[12,1],plateY:.57,outletY:.209,outletX:.115,rearRadius:.354,rearWidth:.326,rearArch:.388,rearAxle:.794,seat:[1.747,.612,.48,.038,.544,1.197,.249],tip:[.112,.273],arc:.052})
model('stern','Stern GTR','Gran turismo V12','bec4cd 3a63a2 e0e4e7 20bcc4','STR098',
 [-2.427,2.427,1.22,.349,.28,.838,.107],[-1.208,1.462],
 [[-2.427,.87,.789,.76],[-2.319,.953,.828,.806],[-2.117,.999,.874,.855],[-1.773,1.008,.9,.886],[-1.261,1.025,.91,.956],[-.862,1,.889,.925],[-.511,.963,.822,.872],[.215,.942,.756,.821],[.752,.948,.738,.819],[1.189,.99,.697,.877],[1.464,1.003,.663,.886],[1.729,.999,.643,.845],[2.038,.98,.593,.773],[2.266,.946,.515,.67],[2.369,.91,.435,.538],[2.427,.848,.368,.394]],
 [-1.723,1.165,.779,-.624,.359,.578,.056,.068],
 {...gt,spokes:15,bank:[12,.86],plateY:.562,outletY:.313,outletX:.459,rearRadius:.362,rearWidth:.331,rearArch:.395,rearAxle:.846,seat:[2.228,.62,.829,.069,.557,1.712,.075],tip:[.145,.158],arc:.069})
model('jag','Fiera 220','Biplaza británico','075343 ffd87b ccd3d2 43654c','XJ0220',
 [-2.467,2.467,1.19,.337,.268,.827,.139],[-1.292,1.344],
 [[-2.467,.772,.798,.79],[-2.384,.903,.845,.835],[-2.191,.982,.861,.862],[-1.767,1.019,.886,.921],[-1.317,1.038,.902,.986],[-1.009,1.014,.867,.946],[-.78,.979,.821,.884],[-.39,.944,.769,.817],[.228,.931,.731,.774],[.75,.941,.716,.801],[1.097,.984,.684,.857],[1.358,.994,.627,.877],[1.58,.989,.565,.824],[1.884,.969,.504,.723],[2.104,.946,.474,.645],[2.287,.896,.435,.572],[2.399,.838,.427,.5],[2.467,.746,.401,.438]],
 [-1.81,1.292,.771,-.646,.208,.581,.081,.071],
 {...gt,popup:true,covers:true,spokes:6,bank:[6,.82],plateY:.48,outletY:.298,outletX:.647,rearRadius:.367,rearWidth:.35,rearArch:.4,rearAxle:.837,seat:[2.024,.673,.431,.102,.587,1.461,.184],tip:[.257,.346],arc:.061})
model('nord','Nord GT1','Homologación alemana','fff3dc e42639 cf1933 172155','EVO097',
 [-2.355,2.355,1.198,.351,.285,.824,.102],[-1.27,1.23],
 [[-2.355,.82,.803,.823],[-2.265,.928,.831,.854],[-2.131,.981,.851,.882],[-1.815,1.012,.849,.908],[-1.349,1.026,.89,.976],[-1.083,1.011,.886,.95],[-.8,.974,.836,.893],[-.422,.935,.753,.844],[.131,.921,.729,.787],[.667,.962,.712,.826],[1.012,.986,.691,.856],[1.269,.999,.629,.884],[1.458,.995,.555,.867],[1.763,.993,.451,.765],[1.959,.968,.405,.647],[2.158,.924,.379,.512],[2.281,.853,.333,.416],[2.355,.74,.311,.373]],
 [-1.605,1.009,.738,-.48,.241,.596,.049,.062],
 {...gt,spokes:16,pairs:true,bank:[6,1],plateY:.32,outletY:.299,outletX:.39,rearRadius:.369,rearWidth:.342,rearArch:.406,rearAxle:.843,seat:[1.909,.676,.613,.179,.558,1.45,.196],tip:[.189,.29],arc:.045})
// Production is kept in its original order. Candidates use the same builder
// and liveries but get no award slot until approved.
// P10. References and approximate split of the overhangs in P10.md.
// Longitudinal coordinates in metres. The third and fourth heights define
// independent centreline and wing curves, leaving room for real wheel travel.
const hybrid={sculpted:true,hybrid:true,poster:true,round:true,mid:true,rearArch:.404,
 rearRadius:.369,rearWidth:.336,blackTop:true,spokes:10,pairs:true}
model('tridente','Furia V12','Híbrido italiano','e3192b fff2ca 292b39 252331','FUR963',
 [-2.351,2.351,1.182,.347,.269,.827,.105],[-1.394,1.256],
 [[-2.351,.917,.792,.78],[-2.24,.955,.842,.851],[-2.02,.988,.862,.889],[-1.696,1.018,.875,.943],[-1.395,1.035,.887,.978],[-1.106,1.016,.884,.948],[-.751,.957,.851,.871],[-.24,.865,.797,.801],[.233,.862,.751,.794],[.704,.923,.706,.85],[1.014,.974,.665,.914],[1.275,.997,.61,.947],[1.51,.988,.547,.902],[1.804,.966,.478,.774],[2.055,.933,.425,.635],[2.218,.883,.39,.513],[2.351,.853,.349,.399]],
 [-1.806,1.082,.763,-.669,.209,.584,.064,.05],
 {...hybrid,bank:[12,1],plateY:.425,outletX:.574,outletY:.293,rearAxle:.846,tip:[.15,.207],arc:.048,channel:.103})
model('p1','PHANTOM P-One','Híbrido británico','ffcc12 181c2b 323245 fff2ce','PONE14',
 [-2.294,2.294,1.212,.344,.265,.816,.111],[-1.434,1.236],
 [[-2.294,.866,.828,.803],[-2.197,.895,.866,.854],[-1.994,.974,.893,.871],[-1.732,1.016,.925,.925],[-1.425,1.029,.953,.987],[-1.102,1.008,.931,.958],[-.789,.948,.864,.885],[-.293,.88,.824,.833],[.182,.854,.799,.805],[.607,.921,.764,.844],[.89,.963,.723,.883],[1.233,.981,.68,.919],[1.487,.975,.625,.873],[1.747,.955,.553,.748],[2.004,.917,.481,.613],[2.178,.885,.433,.505],[2.294,.854,.384,.416]],
 [-1.595,1.167,.762,-.705,.18,.566,.086,.074],
 {...hybrid,bank:[8,1],plateY:.389,outletX:.084,outletY:.624,rearAxle:.843,tip:[.165,.217],arc:.069,channel:.137})
model('spyder','Silber 18','Híbrido descapotable','c1c6cb b6ee24 373845 292f38','SLB918',
 [-2.3215,2.3215,1.196,.346,.265,.812,.115],[-1.4415,1.2885],
 [[-2.3215,.866,.788,.8],[-2.206,.906,.848,.869],[-1.987,.975,.883,.914],[-1.749,1.002,.899,.94],[-1.439,1.011,.899,.97],[-1.163,.994,.889,.941],[-.838,.95,.865,.872],[-.538,.901,.822,.812],[-.054,.86,.785,.782],[.443,.888,.734,.79],[.954,.957,.669,.866],[1.279,.984,.624,.916],[1.539,.978,.577,.87],[1.851,.958,.511,.747],[2.093,.905,.46,.612],[2.236,.843,.413,.499],[2.3215,.822,.381,.435]],
 [-.918,1.018,.749,-.653,.247,.629,.063,.061],
 {...hybrid,open:true,blackTop:false,spokes:14,bank:[8,1],plateY:.452,outletX:.402,outletY:.891,rearAxle:.827,tip:[.148,.207],arc:.056,channel:.056})
model('zen','Mirai X','Híbrido japonés','1259bc 12dfd6 fbf8ed f9f3e4','MRX573',
 [-2.236,2.236,1.239,.342,.254,.808,.12],[-1.346,1.284],
 [[-2.236,.896,.845,.842],[-2.11,.931,.887,.882],[-1.904,.969,.918,.922],[-1.631,.986,.933,.95],[-1.33,.999,.92,.975],[-1.042,.978,.885,.924],[-.664,.946,.863,.859],[-.351,.902,.848,.826],[.159,.886,.811,.817],[.577,.927,.788,.845],[.987,.963,.749,.893],[1.285,.978,.712,.912],[1.551,.975,.664,.87],[1.827,.961,.601,.789],[2.052,.925,.552,.681],[2.177,.873,.522,.599],[2.236,.855,.496,.546]],
 [-1.759,1.134,.762,-.692,.211,.609,.047,.053],
 {...hybrid,bank:[6,1],plateY:.447,outletX:.132,outletY:.237,rearAxle:.829,rearRadius:.356,rearArch:.391,rearWidth:.308,tip:[.137,.164],arc:.061,channel:.068})

registerRecords(model)
compactCars(model)
coupes(model)
saloons(model)
sportUtilities(model)
vintage(model)
electricCars(model)
smallClassics(model)
muscleCars(model)
stageCars(model)
jdmCars(model)
grandCars(model)
asiaCars(model)
paddockCars(model)
conceptCars(model)
export const series=workshop.filter(o=>!o.candidate)
export const studioSeries=workshop
export const byId=Object.fromEntries(studioSeries.map(o=>[o.id,o]))
