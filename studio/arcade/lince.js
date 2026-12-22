// Lince 27. Mid-engine open prototype, staggered slicks and a separate pilot.
// A local P2 study, deliberately absent from the player catalogue and saves.
import * as T from 'three'
import {buildCar} from '../p2/cars.js'
import {fitLettering,mountLettering} from '../p2/sidewall.js'
import {fitPlate,mountPlate} from '../p2/plate.js'
import {tools,mix,ease} from './shape.js'
import {lynx} from './lynx.js'
const {PI,sin,cos,abs,sqrt}=Math

export const lince={
  id:'lince27',name:'Lince 27',type:'Kart prototipo',plate:'LIN027',
  description:'V4 central, doble ala y dos conductos de admisión tras el asiento.',
  paint:'#f83b1b',accent:'#fff2ce',rim:'#ffb32f',detail:'#23e1d1',
  shell:true,open:true,formula:true,street:'paddock',mid:true,bank:[4,1],
  base:.113,h:1.935,front:.955,rear:-1.005,axle:.875,rearAxle:.88,
  radius:.35,width:.361,arch:.39,rearRadius:.434,rearWidth:.483,rearArch:.474,
  back:-1.614,nose:1.758,plateY:.36,outletY:.376,outletX:.333,tip:[.04,.07],
  spokes:8,scale:1,wrap:[1.758,1.614,1.074,.113,.74],
  // Chassis keep-out envelope. The curved carbon covers are built below.
  hull:[[-1.614,.276,.45,.36],[-1.005,.364,.6,.55],[-.54,.42,.665,.577],[0,.41,.597,.432],[.4,.4,.678,.482],[.955,.34,.568,.409],[1.42,.31,.378,.305],[1.758,.254,.24,.214]],
  assemble
}
export function makeKart({batch=true,detail=true}={}){
  const opt=detail?lince:{...lince,lod:true}
  const car=buildCar(opt,{batch,prepare(c){
    c.kit={lettering:1,label:'LINCE',tires:0,plate:opt.plate,plateStyle:2}
    fitLettering(c)
    fitPlate(c)
    for(const a of [c.plateMount.face,c.body.getObjectByName('Portamatrícula')]){
      a.scale.set(.603,.647,1);a.position.z+=.048
    }
    Object.assign(c.plateMount,{w:.306,h:.099,z:c.plateMount.face.position.z})
  }})
  const release=typeof document!=='undefined'?mountLettering(car,detail?1:.5):null
  const plate=typeof document!=='undefined'?mountPlate(car,detail?1:.5):null
  car.releaseKart=()=>{
    plate?.()
    release?.()
    const all=new Set(Object.values(car.materials))
    car.root.traverse(o=>{if(o.isMesh){all.add(o.material);all.add(o.geometry)}})
    for(const a of all)a.dispose()
    car.root.removeFromParent()
  }
  return car
}
function assemble(c){
  const {body,sides,box,bar,surface,light,pipe,stops,detachable,finish,group,
    paint,accent,metal,voidM,rotor,ink,seat,lamp,guide,ruby,tail,repeater,opt}=c
  const trim=finish('Petróleo','#07333e',.32,.21)
  const mint=finish('Turquesa','#21dfc3',.31,.14)
  const gold=finish('Latón','#efa02e',.32,.48)
  const {ball,ring,sweep,loft,panel,stripe,bib}=tools(c)
  const pilot={...c,trim,mint,gold,ball,ring,sweep,loft,panel,stripe}
  // Carbon tray and venturi. The forward third of either side is left
  // clear for the inner shoulder of a fully turned front slick.
  panel('Bandeja de carbono',ink,t=>[0,.159+.022*(1-t)**8,-1.55+t*3.117,
    .298+.114*sin(PI*t)+.422*ease((t-.322)/.119)*ease((.658-t)/.109),.054],body,.38,28,36)
  panel('Célula',trim,t=>[0,.291+.028*sin(PI*t),-1.44+t*2.503,.249+.113*sin(PI*t),.119+.057*sin(PI*t)],body,.64)
  panel('Bañera',voidM,t=>[0,.48,-.735+t*1.31,.35+.021*sin(PI*t),.094+.064*(1-t)],body,.72)
  box('Respaldo',seat,0,.705,-.577,.639,.835,.138,.063,body,-.188)
  for(const s of sides){
    sweep('Arco de seguridad',trim,[[s*.32,.44,-.53],[s*.333,.871,-.602],[s*.236,1.063,-.624],[0,1.062,-.624]],.042)
    sweep('Borde del asiento',ink,[[s*.294,.573,.328],[s*.328,.557,-.193],[s*.314,.726,-.464],[s*.246,.936,-.55]],.058)
    panel('Larguero de cabina',paint,t=>[s*(.343+.039*sin(PI*t)),.435+.058*cos(2*PI*t),-.864+1.565*t,.105,.138+.041*cos(2*PI*t)],body,.63,22,22)
  }
  // A single swept nose is the datum for the number and the lamps.
  const bonnet=panel('Morro',paint,t=>[0,.482-.206*t**1.43,.368+1.3*t,
    .392-.112*t+.04*sin(PI*(t+.083)*1.72),.208-.117*t**1.61,-.054*(1-t)],body,.676)
  stripe('Carrera',accent,bonnet,.033,.968,[-.451,.451],[-.388,.388],.004)
  for(const s of sides){
    stripe('Filete',trim,bonnet,.018,.95,[s*.511,s*.562],[s*.441,s*.505],.005)
    stripe('Filete fino',mint,bonnet,.046,.905,[s*.561,s*.61],[s*.503,s*.543],.005)
    stripe('Corte de pintura',trim,bonnet,.104,.802,[s*1.527,s*2.66],[s*1.986,s*2.475],.004)
    for(let j=0;j<3;j++){
      const a=.147+j*.052
      stripe('Salida de aire',ink,bonnet,a,a+.027,[s*.729,s*1.391],[s*.693,s*1.25],.007,body,3)
    }
    const lens=(u,v,d)=>{
      const t=.596+.33*u-.018*v
      const a=.671+.53*u**2+(.736-.441*u)*v-.138*sin(PI*u)
      return bonnet(s*a,t,d)
    }
    for(const [m,d,e] of [[trim,.007,0],[voidM,.011,.041]])surface('Cazoleta óptica',m,16,5,(u,v)=>lens(e+(1-2*e)*u,e+(1-2*e)*v,d),[s,1,1])
    for(let i=0;i<2;i++){
      const o=light(surface('Cuchilla LED',lamp,14,2,(u,v)=>lens(.087+.83*u-i*.036,.158+i*.373+v*.167,.016),[s,1,1]),s,i?.36:.71)
      o.userData.runningStrip=true
    }
  }
  bib(trim,(x,y)=>bonnet((x-.5)*.603,.362+.308*y,.011))
  panel('Abertura frontal',trim,t=>[0,.273,1.661+.017*t,.199,.051],body,.71,28,2)
  panel('Canal frontal',voidM,t=>[0,.273,1.677+.007*t,.173,.032],body,.631,26,1)
  box('Canto de toma',mint,0,.24,1.682,.26,.013,.009,.004)
  // Split S-section ground wing. The carbon edge goes all the way to
  // the endplates, and its blend line carries on up the painted fence.
  const splitter=detachable('Ala de ataque',0,.152,1.605)
  const blade=(a,t,offset=0)=>{
    const x=2*t-1
    return [1.066*x,.039*x*x+(.042+offset)*sin(a)-.039*cos(a),.007-.049*x*x+(.143+offset)*cos(a)]
  }
  loft('Perfil de ataque',trim,blade,splitter,22,28)
  surface('Labio',mint,26,4,(u,v)=>blade(-.74+v*.806,u,.004),[0,1,1],splitter)
  for(const s of sides){
    const lip=(a,t,d=0)=>{
      const x=.316+.749*t
      return [s*x,.066+.033*t+.038*t*t+(.026+d)*sin(a)-.048*cos(a),-.026-.058*t+(.109+d)*cos(a)]
    }
    loft('Flap curvo',paint,lip,splitter,20,16)
    for(const a of [.586,.706])surface('Marca del ala',accent,4,12,(u,v)=>lip(-.12+3.16*v,a+.069*u+.045*v,.004),[0,1,0],splitter)
    panel('Deriva delantera',paint,t=>[s*1.048,.119-.087*t,-.213+t*.326,.032,.123-.065*t,-.047],splitter,.465,16,7)
    for(const x of [.354,.712,1.01])bar('Soporte de flap',ink,[s*x,.018,-.04],[s*x,.092,-.063],.019,splitter)
  }
  // The two sidepods have a rolled leading edge and recessed radiators.
  for(const s of sides){
    const side=panel('Pontón',paint,t=>[s*(.589+.082*sin(t*PI*.71)),.397+.012*cos(PI*t),-.481+.909*t,
      .197+.139*sin(t*PI*.775),.154+.067*sin(t*PI*.823),.058],body,.493,32,22)
    stripe('Cuña',accent,side,.128,.928,[s*.466,s*1.831],[s*.871,s*2.355],.006)
    stripe('Umbral',trim,side,.021,.963,[s*1.842,s*2.921],[s*2.355,s*2.842],.006)
    stripe('Filete del pontón',mint,side,.085,.975,[s*.273,s*.399],[s*.718,s*.8],.005)
    bib(trim,(x,y)=>side(s*(.997+.747*y),.512-s*(x-.5)*.392,.012))
    for(const [m,x,w,h,d] of [[trim,.65,.274,.168,.443],[voidM,.65,.237,.142,.455]]){
      panel('Entrada de freno',m,t=>[s*x,.384,d-.037+t*.05,w,h,.05],body,.487,24,2)
    }
    for(let i=-2;i<=2;i++)box('Lama de admisión',rotor,s*(.649+i*.078),.38,.479,.019,.231,.017,.005,body,.344)
    panel('Patín lateral',trim,t=>[s*.756,.184-.019*t,-.457+.911*t,.278,.053,.009],body,.464,18,6)
    box('Canto de suelo',mint,s*1.031,.188,.001,.015,.029,.854,.007,body,.012)
  }
  rear(pilot)
  const cockpit=lynx(pilot)
  cockpit.conform=wishbones(c,cockpit.anchors)
  cockpit.conform()
  return cockpit
}
// Upper links follow the steering knuckles independently of the pitching tub.
// Each rigid link spans the inboard mount and the hub at every steering angle.
function wishbones(c,anchors){
  const {group,body,wheels,bar,ink,gold}=c
  const links=[]
  for(const {s,front,pivot,width} of wheels){
    if(!front)continue
    for(const dir of [-1,1]){
      const arm=group(body,'Brazo superior',s*.258,.411,.956+dir*.203)
      anchors.push(arm)
      bar('Tirante',ink,[0,0,0],[0,1,0],.021,arm,10)
      bar('Collar',gold,[0,.746,0],[0,.807,0],.029,arm,10)
      links.push({arm,pivot,x:-s*(width*.5+.069)})
    }
  }
  const up=new T.Vector3(0,1,0),end=new T.Vector3(),inverse=new T.Matrix4()
  return ()=>{
    body.updateMatrix()
    inverse.copy(body.matrix).invert()
    for(const {arm,pivot,x} of links){
      pivot.updateMatrix()
      end.set(x,.046,0).applyMatrix4(pivot.matrix).applyMatrix4(inverse).sub(arm.position)
      arm.scale.y=end.length();arm.quaternion.setFromUnitVectors(up,end.normalize())
    }
  }
}
// Rear drivetrain. V4 intake bells feed a common crankcase. Both pairs of
// headers merge above the diffuser, just inside the rear slicks.
function rear(c){
  const {body,box,bar,ball,ring,loft,panel,pipe,surface,detachable,
         paint,mint,trim,accent,guide,ruby,tail,repeater,stops,metal,ink,voidM,rotor,gold,finish,sides}=c
  const hot=finish('Colectores','#ad7773',.37,.64)
  box('Bloque motor',rotor,0,.474,-1.031,.562,.439,.818,.062)
  box('Plenum',trim,0,.694,-1.019,.302,.113,.74,.048)
  box('Quilla',ink,0,.202,-1.324,1.039,.069,.432,.016,body,.192)
  for(let i=-2;i<=2;i++)box('Canal de difusor',trim,i*.241,.184,-1.41,.035,.16,.373,.016,body,.14)
  const wing=detachable('Ala de carga',0,1.042,-1.384)
  function foil(a,v,d=0){
    const x=2*v-1
    return [1.026*x,.044*x*x+.072*sin(a)*.59-.038*cos(a)+d*sin(a),.036*x*x+(.151+d)*cos(a)]
  }
  loft('Plano de cola',trim,foil,wing,22,22)
  for(const s of sides){
    box('Culata',metal,s*.237,.634,-1.02,.202,.167,.546,.037,body,0,0,-s*.463)
    box('Tapa de leva',paint,s*.285,.686,-1.022,.119,.122,.571,.023,body,0,0,-s*.55)
    for(let i=0;i<6;i++)box('Aleta disipadora',rotor,s*.295,.672,-1.25+.09*i,.137,.173,.037,.006,body,0,0,-s*.463)
    for(const z of [-.875,-1.123]){
      bar('Trompeta',rotor,[s*.167,.694,z],[s*.218,.909,z],.075,body,22,.089)
      bar('Boca de admisión',gold,[s*.209,.879,z],[s*.224,.941,z],.093,body,28,.111)
      bar('Venturi',voidM,[s*.222,.94,z],[s*.225,.947,z],.09,body,26)
      bar('Banda de inyector',mint,[s*.192,.799,z],[s*.198,.823,z],.092,body,20)
      pipe('Colector',hot,[[s*.298,.587,z],[s*.45,.591,z-.066],[s*.451,.48,z-.165],[s*.32,.472,-1.401]],.042)
    }
    bar('Silencioso',rotor,[s*.349,.482,-1.311],[s*.352,.591,-1.562],.092,body,24,.111)
    bar('Cola de escape',metal,[s*.352,.583,-1.536],[s*.352,.601,-1.597],.119,body,32,.116)
    bar('Cerámica negra',voidM,[s*.352,.591,-1.561],[s*.352,.604,-1.601],.093,body,32,.099)
    ring('Anillo térmico',gold,s*.352,.605,-1.602,.102,.009).rotation.x=.292
    // Bracing clears both the air stacks and the driver's ears.
    box('Pilar de ala',trim,s*.541,.764,-1.274,.065,.659,.148,.021,body,.325,0,s*.134)
    bar('Anclaje dorado',gold,[s*.466,.969,-1.345],[s*.563,.969,-1.345],.042)
    surface('Punta',paint,16,12,(u,v)=>foil(u*PI*2,.5+s*(.323+v*.173),.003),null,wing)
    for(const a of [.266,.303])surface('Garra',accent,12,4,(u,v)=>foil(-.061+u*3.36,.5+s*(a+v*.021-.045*u),.006),[0,1,0],wing)
    panel('Deriva',paint,t=>[s*1.015,.096-.063*t,-.213+.397*t,.041,.171-.089*t,-.044],wing,.462,16,6)
    box('Canto dorsal',mint,s*1.053,.077,-.063,.015,.045,.246,.005,wing,.133)
  }
  box('Gurney',paint,0,.077,-.158,2.016,.046,.055,.011,wing)
  box('Luz de lluvia',repeater,0,.032,-.156,.314,.047,.024,.009,wing)
  box('Carcasa',trim,0,.547,-1.466,.404,.195,.137,.037)
  for(let i=0;i<4;i++)box('Rejilla',rotor,0,.487+i*.039,-1.537,.327,.018,.026,.005)
  box('Traviesa',trim,0,.387,-1.465,1.183,.211,.165,.048)
  for(const s of sides){
    box('Cerco rubí',ruby,s*.377,.394,-1.552,.39,.119,.046,.018,body,0,0,s*.076)
    for(let j=0;j<3;j++){
      const x=.262+.115*j
      box('Piloto',tail,s*x,.399+.009*(j-1),-1.581,.079,.068,.017,.007,body,0,0,s*.256)
    }
    box('Guía de luz',guide,s*.378,.323,-1.573,.386,.019,.026,.007,body,0,0,s*.076)
    stops.push([s*.381,.401,-1.6])
  }
  box('Soporte de placa',ink,0,.362,-1.571,.34,.147,.039,.013)
}
