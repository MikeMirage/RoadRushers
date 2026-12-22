// Character rig for Lince 27. Helmet, goggles, gloves and suit are geometry,
// including both eyes and the back of each ear for chase-camera readability.
import * as T from 'three'
import {mix,ease} from './shape.js'
const {PI,abs,sin,cos,sqrt,max,min}=Math
const V=(...a)=>new T.Vector3(...a)
export function lynx(c){
  const {body,finish,group,sides,ball,panel,ring,sweep,mesh,surface,bar,box,
    mint,trim,accent,metal,paint,ink,gold,voidM,opt}=c
  const cream=finish('Pelaje crema','#fff2d5',.89)
  const ginger=finish('Pelaje de azafrán','#f89830',.89)
  const blush=finish('Interior oreja','#e15f42',.82)
  const coffee=finish('Chocolate','#391f2c',.81),dark=finish('Tinta de ojos','#1a1728',.61)
  const fur=finish('Jaspeado','#ffffff',.89)
  fur.vertexColors=true
  const ivory=finish('Blanco cálido','#fff7e3',.45)
  const iris=finish('Jade','#00aca6',.376,.05)
  const gleam=finish('Destello','#fff7ef',.3,0,'#fffce4')
  const leather=finish('Cuero de carreras','#102237',.71)
  const head=group(body,'Cabeza',0,1.244,-.185)
  const driver=group(body,'Mono')
  // The wheel and both mitts share one frame. Sleeves follow the grips as
  // they turn so neither hand slides across the face of the steering wheel.
  const column=group(body,'Columna',0,.778,.26)
  column.rotation.x=-.435
  const steering=group(column,'Volante')
  const anchors=[head,steering],arms=[],ears=[],eyes=[]
  ball('Torso',trim,0,.691,-.207,.283,.338,.214,driver)
  ball('Peto',cream,0,.683,-.077,.201,.287,.11,driver)
  bar('Cuello',gold,[0,.879,-.21],[0,.97,-.211],.189,driver)
  for(const s of sides){
    ball('Botín',leather,s*.146,.55,.175,.107,.108,.192,driver)
    box('Arnés',paint,s*.138,.732,-.017,.077,.361,.046,.019,driver,-.138,0,s*.25)
    box('Hebilla',gold,s*.13,.707,.019,.086,.061,.028,.013,driver,-.138,0,s*.25)
  }
  bar('Columna de dirección',metal,[0,.589,.41],[0,.778,.26],.029)
  ring('Aro',leather,0,0,0,.217,.03,steering)
  box('Testigo de centro',mint,0,.217,0,.053,.063,.063,.014,steering)
  bar('Centro',gold,[0,0,-.039],[0,0,.051],.054,steering,18)
  const sleeve=(label,m,r,length)=>{
    const o=group(body,label)
    anchors.push(o)
    bar('Manga',m,[0,0,0],[0,1,0],r,o,14,r*.91)
    if(length){
      bar('Puño',leather,[0,.637,0],[0,.93,0],r*1.039,o)
      bar('Ribete',mint,[0,.663,0],[0,.782,0],r*1.057,o)
    }else bar('Banda',accent,[0,.19,0],[0,.412,0],r*1.057,o)
    return o
  }
  for(const s of sides){
    bar('Radio',c.rotor,[0,0,0],[s*.213,.053,0],.019,steering,8,.029)
    const glove=group(steering,'Guante',s*.207,.063,0)
    ball('Dorso del guante',leather,0,0,0,.079,.089,.076,glove,16)
    ball('Protector',paint,s*.025,.009,.033,.064,.076,.061,glove,16)
    ball('Pulgar',cream,-s*.049,.028,-.011,.039,.054,.046,glove,12)
    for(let j=0;j<3;j++)ball('Dedo',cream,-s*.009,-.043+.035*j,.069,.047,.018,.038,glove,10)
    const shoulder=V(s*.237,.809,-.175)
    ball('Hombrera',paint,...shoulder,.118,.115,.126,driver,16)
    const elbow=group(body,'Codo');anchors.push(elbow)
    ball('Coderas',trim,0,0,0,.088,.091,.092,elbow,14)
    arms.push({s,glove,shoulder,elbow,upper:sleeve('Manga',trim,.095,false),lower:sleeve('Puño',accent,.081,true)})
  }

  // Countershading and the pointed brow follow the underlying skull.
  const g=new T.SphereGeometry(1,opt.lod?32:64,opt.lod?20:36)
  const p=g.attributes.position,rgb=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const cheek=ease((-.208-y+.148*abs(x)-.047*cos(11*x))/.083)
    const blaze=ease((.119+.059*y-abs(x))/.063)*ease((z-.3)*3)
    const f=ginger.color.clone().lerp(blush.color,.273*ease((abs(x)-.6)*3))
    f.lerp(cream.color,max(cheek,blaze)).toArray(rgb,i*3)
    p.setXYZ(i,.461*x*(1-.132*y),y*.414,z*.404*(1-.097*y))
  }
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  g.computeVertexNormals()
  mesh('Cara',g,fur,head)
  // The open-face shell covers the back of the skull. Front edge, rolled
  // rubber bead, pinstripes and the broad helmet stripe use this same seam.
  const shell=(u,v,r=0)=>{
    const a=PI*2*u
    const b=v*(1.605+.522*max(0,cos(a))-.327*max(0,-cos(a)))
    const y=sin(b)*cos(a)
    return [(.494+r)*sin(b)*sin(a)*(1-.089*y),(.449+r)*y,-(.448+r)*cos(b)]
  }
  surface('Casco',trim,52,24,(u,v)=>shell(u,v),null,head)
  for(const [start,end,m,r] of [[.869,.91,mint,.004],[.91,.986,paint,.003],[.985,1,leather,.004]]){
    surface('Ribete del casco',m,52,3,(u,v)=>shell(u,mix(start,end,v),r),null,head)
  }
  const helmet=(u,v,d)=>{
    const a=-1.152+v*3.228,x=.155*(2*u-1)
    const r=sqrt(1-x*x)
    return [(.494+d)*x*(1-.089*r*sin(a)),(.449+d)*sin(a)*r,-(.448+d)*cos(a)*r]
  }
  surface('Franja central',accent,7,36,(u,v)=>helmet(u,v,.006),null,head)
  surface('Filete central',paint,3,36,(u,v)=>helmet(.394+.212*u,v,.009),null,head)

  // Sculpt each ear in its own frame so the tufts lag a turn at speed.
  for(const s of sides){
    const ear=group(head,'Oreja de lince',s*.249,.167,-.064)
    ears.push({ear,s});anchors.push(ear)
    const pt=(u,v,d=0)=>{
      const a=u*PI*2,t=v**1.17
      const w=.171*(1-t)**.891+.005
      return [s*.167*v+w*sin(a),.436*v-.041*sin(a)*s*(1-v),-.102*v+.137*(1-t)*cos(a)+d]
    }
    surface('Oreja',coffee,20,13,(u,v)=>pt(u,v),null,ear)
    surface('Oreja interior',ginger,12,8,(u,v)=>pt(.324*(u-.5),.81*v,.005),[0,0,1],ear)
    surface('Interior',blush,12,8,(u,v)=>pt(.239*(u-.5),.684*v,.009),[0,0,1],ear)
    surface('Ojo de nuca',cream,12,7,(u,v)=>pt(.404+.192*u,.248+.185*v-.084*(2*u-1)**2,-.007),[0,0,-1],ear)
    for(let i=0;i<2;i++)sweep('Penacho',dark,[[s*.114,.305,-.067],[s*.169,.428,-.105],[s*(.209-i*.074),.537-.055*i,-.212-.034*i]],t=>.05*(1-t)**1.348+.001,ear,9,8)
    for(let j=0;j<2;j++){
      const y=j?-.187:-.083
      const whisker=(u,v,d=0)=>{
        const r=(j?.139:.133)*(1-v**2)**1.21+.001
        return [s*(.249+(.32-j*.059)*v),y-.054*sin(v*PI*.93)+(.082-.079*j)*v*v+r*sin(u*2*PI),
          .204+.015*sin(v*PI)-.105*v*v+1.126*r*cos(u*PI*2)+d]
      }
      surface('Patilla',j?cream:ginger,22,16,(u,v)=>whisker(u,v),null,head)
      if(j===0)for(const k of [0,1])surface('Marcas del lince',coffee,4,12,(u,v)=>{
        const t=.426+k*.199+v*.238
        return whisker((k?.098:.08)-.084*v+(u-.5)*.064*sin(PI*v),t,.006)
      },[0,0,1],head)
    }
    const eye=group(head,'Ojo',s*.192,-.003,.359)
    eye.rotation.y=s*.42
    eyes.push({eye,s});anchors.push(eye)
    // Keep irises and the two highlights on a common corneal surface, even
    // in profile or with closed eyelids. The outer lid is thicker at the top.
    const shade=(m,x,y,w,h,d,n)=>{
      surface('Córnea',m,n,7,(u,v)=>{
        const a=2*PI*u,j=x+w*v*cos(a),k=y+h*v*sin(a)
        const depth=.063-.037*((j/.126)**2+(k/.144)**2)
        return [j,k,depth+d]
      },[0,0,1],eye)
    }
    ball('Contorno',dark,0,.006,-.003,.126,.136,.066,eye)
    shade(ivory,0,-.006,.114,.119,.003,28)
    shade(iris,-s*.011,-.001,.084,.111,.006,28)
    shade(dark,-s*.012,.014,.068,.091,.009,28)
    shade(gleam,-.032,.054,.025,.026,.013,14)
    shade(gleam,.019,-.017,.011,.011,.013,12)
    sweep('Ceja',coffee,[[s*.053,.097,.399],[s*.158,.161,.36],[s*.276,.173,.271],[s*.344,.155,.179]],t=>.007+.031*sin(PI*t)**.76,head)
    ball('Bigotera',cream,s*.086,-.138,.358,.127,.076,.092,head)
    for(let j=0;j<3;j++){
      const x=.123+j*.024,y=-.123-.022*(j%2)
      const z=.358+.092*sqrt(1-((x-.086)/.127)**2-((y+.138)/.076)**2)
      ball('Peca',coffee,s*x,y,z,.008,.008,.006,head,8)
    }
  }
  ball('Mentón',cream,0,-.216,.313,.181,.097,.092,head)
  ball('Sonrisa',coffee,0,-.197,.389,.099,.043,.028,head)
  ball('Lengua',blush,.013,-.219,.411,.042,.014,.009,head,16)
  ball('Trufa',coffee,0,-.104,.432,.064,.04,.039,head,24)
  ball('Brillo de nariz',ginger,-.013,-.086,.466,.018,.006,.007,head,12)
  for(const s of sides)sweep('Sonrisa',coffee,[[0,-.155,.429],[s*.063,-.182,.435],[s*.138,-.159+.023*s,.443]],t=>.009*(1-.59*t),head,10,7)
  // Amber driving goggles parked on the brow. Twin curved lenses reflect
  // the same studio lights as the body, with a warm lower edge.
  const amberGlass=finish('Cristal ámbar','#ec7414',.167,.48,'#56110a')
  amberGlass.emissiveIntensity=.26
  for(const s of sides){
    const strap=(v,u,d=0)=>{
      const a=.643+1.28*v
      return [s*(.456+d)*sin(a),.16+.109*u-.167*v,(.441+d)*cos(a)]
    }
    surface('Cinta',leather,18,4,(u,v)=>strap(u,v),null,head)
    surface('Vivo',mint,18,2,(u,v)=>strap(u,.26+.195*v,.005),null,head)
    const goggles=group(head,'Gafas',s*.188,.277,.313)
    goggles.rotation.order='YXZ';goggles.rotation.set(-.473,s*.458,s*.026)
    ball('Goma',dark,0,0,0,.217,.131,.071,goggles)
    ball('Montura',gold,0,0,.021,.199,.113,.073,goggles)
    ball('Lente',amberGlass,0,0,.034,.179,.094,.074,goggles)
    sweep('Reflejo',ivory,[[-.119,.039,.082],[-.065,.063,.081],[.047,.071,.077]],t=>.009*sin(PI*t)+.001,goggles,10,6)
    bar('Auricular',trim,[s*.393,-.005,-.008],[s*.506,-.005,-.008],.099,head,24)
    bar('Radio',gold,[s*.504,-.005,-.008],[s*.523,-.005,-.008],.072,head,24)
    bar('Aislante',ink,[s*.522,-.005,-.008],[s*.526,-.005,-.008],.048,head,24)
  }
  box('Puente',leather,0,.263,.394,.093,.066,.062,.027,head,-.46)
  // Pivoting upper arms and forearms hold the wheel through its full range.
  const up=V(0,1,0),grip=V(),el=V(),q=V(),iv=new T.Matrix4()
  function link(part,a,b){
    q.subVectors(b,a)
    part.scale.y=q.length();part.position.copy(a)
    part.quaternion.setFromUnitVectors(up,q.normalize())
  }
  function update(time=0,turn=0,speed=0){
    const sprint=ease(speed/15)
    const yaw=min(.98,max(-.98,turn*1.69))
    head.rotation.set(.043+.069*sprint+.013*sin(8*time),.283*yaw+.054*sin(2.4*time)*(1-sprint),-.118*yaw+.018*sin(4*time))
    head.position.y=1.244+.008*sin(5*time)+.006*sprint*sin(23*time)
    const blink=1-.96*ease((.088-abs((time+.35)%3.78-3.59))/.069)
    for(const {eye} of eyes)eye.scale.y=blink
    for(const {ear,s} of ears)ear.rotation.set(-.143*sprint+.034*sin(time*12+s),.13*s,.032*sin(7*time+s)-.078*yaw)
    steering.rotation.z=yaw
    column.updateMatrix()
    steering.updateMatrix()
    iv.multiplyMatrices(column.matrix,steering.matrix)
    for(const {s,glove,shoulder,elbow,upper,lower} of arms){
      grip.copy(glove.position).applyMatrix4(iv)
      el.set(s*.344,.656+.416*(grip.y-.808),.032-.011*s*yaw)
      elbow.position.copy(el)
      link(upper,shoulder,el);link(lower,el,grip)
    }
  }
  update()
  return {anchors,head,eyes,ears,steering,arms,update}
}
