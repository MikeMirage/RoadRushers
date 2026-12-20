import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

const V=T.Vector3,up=new V(0,1,0),PI=Math.PI
const carbon=0x161c2c,liner=0x0e1422,steel=0x556174,chrome=0xc2cbd1,bronze=0xb77a46
const sides=[-1,1]

// All dimensions in body metres. The steering knuckle, not the rotating
// rim, carries the lower ball joint and damper eye.
export function installChassis(car,back,nose,batch,roof){
  const {root,body,wheels,materials,opt:o}=car
  const truck=o.id==='raptor',roadster=o.id==='velo',mid=o.mid||o.id==='stratos'||o.id==='c992'
  const full=car.serviceable!==false
  const material=materials.Bastidor=new T.MeshStandardMaterial({
    name:'Bastidor',vertexColors:true,roughness:.48,metalness:.26})
  const accents={apex:0xffb82f,stratos:0xff4145,velo:0xffc82d,raptor:0x1abed4,'c7-sport':0xffda23,s15:0xc58952,c992:0x5d94ff}
  const spring=accents[o.id]??o.detail
  const g=new T.Group()
  g.name='Suspensión independiente'
  root.add(g)
  const pieces=[]
  function add(geo,tint,name){
    if(!geo.index){const original=geo;geo=mergeVertices(geo);original.dispose()}
    const colors=new Float32Array(geo.attributes.position.count*3),c=new T.Color(tint)
    for(let i=0;i<colors.length;i+=3)c.toArray(colors,i)
    geo.setAttribute('color',new T.BufferAttribute(colors,3))
    geo.name=name
    pieces.push(geo)
  }
  function flush(parent,name,rigid=true){
    function part(geo,label){
      const mesh=new T.Mesh(geo,material)
      mesh.name=label;mesh.castShadow=mesh.receiveShadow=true
      parent.add(mesh)
      return mesh
    }
    if(!batch&&rigid){
      for(const geo of pieces)part(geo,geo.name)
      pieces.length=0
      return
    }
    const combined=mergeGeometries(pieces)
    for(const geo of pieces)geo.dispose()
    pieces.length=0
    return part(combined,name)
  }
  function box(name,tint,x,y,z,w,h,d,r=0){
    const geo=full&&r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)
    add(geo.translate(x,y,z),tint,name)
  }
  function rod(name,tint,a,b,r,n=full?10:5){
    const delta=new V(...b).sub(new V(...a)),middle=new V(...a).addScaledVector(delta,.5)
    const cyl=new T.CylinderGeometry(r,r,delta.length(),n)
    cyl.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,delta.normalize())).translate(...middle.toArray())
    add(cyl,tint,name)
  }
  const {base:b,radius:r,front:f,rear:z,axle}=o
  const y=b+(truck?.025:.042)
  const bubble=o.id==='burbuja',compact=o.street==='europe'&&o.id!=='d21'
  const rail=o.formula?.126:bubble?.291:compact?.359:truck?.484:.445
  const pod=o.id==='neyo'?.135:o.street==='paddock'&&!o.formula?.128:0
  const rearBeam=a=>bubble&&a===z
  const wellX=a=>o.formula?.129:rearBeam(a)?.081:bubble?.314:.398+pod
  const strutX=a=>o.rideOn?.375:o.orb?.616:o.formula?.167:rearBeam(a)?.129:compact?.436:.541+pod
  const length=nose-back
  // Clear the lowest point over the entire part, including the curved
  // bonnet, the rear deck and the floors of the open cockpit and bed.
  function clearance(x,z,w,d){
    let height=Infinity
    for(let i=0;i<=6;i++)for(let j=0;j<=12;j++)
      height=Math.min(height,roof(x+w*(i/6-.5),z+d*(j/12-.5)))
    return height-.052
  }
  // The low prototype has room for the strut under its raised pods,
  // outside the central cooling ducts. Keep the cap and linkage together.
  const mounting=a=>Math.min(o.orb?.318:r+(truck?.32:.277),clearance(strutX(a)-.015,a,.285,.27)-(o.formula?.13:.082))
  const diffY=truck?r+.02:r-(o.id==='neyo'||o.id==='sangue'?.062:o.id==='vantor'||o.id==='kaze240'?.06:.074)
  // A shallow centre floor with an open bay on either side of each axle.
  function floorPanel(name,tint,centre,z,w,h,d,edge){
    // Keep the lower face fixed. Low noses and open footwells set the upper face.
    const bottom=centre-h*.5
    const cap=o.shell?clearance(0,z,w,d):Infinity
    const height=Math.min(h,cap-bottom)
    if(height>0)box(name,tint,0,bottom+height*.5,z,w,height,d,Math.min(edge,height*.45))
  }
  if(o.orb){
    // Two independent crossmembers and a pair of curved sills leave the
    // centre open, including the bottom of the rotating pressure shell.
    for(const a of [z,f]){
      const k=Math.sign(a)
      box('Motor de eje',steel,0,r+.021,a,.407,.122,.208,.037)
      box('Protector de eje',carbon,0,b+.006,a+ k*.053,.758,.059,.237,.018)
      rod('Travesaño de eje',steel,[-.61,r,a],[.61,r,a],.045)
      for(const s of sides){
        rod('Soporte de trapecio',steel,[s*.329,.234,a-.218],[s*.329,.234,a+.218],.035)
        box('Pasarruedas',liner,s*.477,.28,a,.057,.161,.131,.014)
        box('Torretas',steel,s*.556,mounting(a)-.024,a,.153,.091,.139,.011)
        const path=[]
        for(let i=0;i<=10;i++){
          const t=(PI*.5-.287)*i/10
          path.push(new V(s*1.085*Math.cos(t),b+.004,k*1.085*Math.sin(t)))
        }
        add(new T.TubeGeometry(new T.CatmullRomCurve3(path),17,.029,8,false),chrome,'Cuna giroscópica')
      }
    }
  }else if(o.rideOn){
    // The saddle and battery fit between the moving feet. No full-width
    // undertray, exhaust or side rails extending into their stroke.
    floorPanel('Tapa de batería',carbon,b+.011,-.038,.478,.069,1.175,.02)
    for(const s of sides){
      rod('Larguero de sillín',steel,[s*.185,b+.019,z],[s*.185,b+.019,f],.028)
      for(const a of [z,f]){
        rod('Soporte de brazo',steel,[s*.31,y+.053,a-.215],[s*.31,y+.053,a+.215],.032)
        box('Torretas',steel,s*.365,(mounting(a)+y)*.5,a-.051,.093,mounting(a)-y,.119,.02)
        box('Pasarruedas',liner,s*.413,y+.105,a,.034,.196,.197,.013)
      }
    }
    rod('Cremallera',steel,[-.331,r-.036,f-.18],[.331,r-.036,f-.18],.026)
    for(const a of [z,f]){
      box(a===f?'Cuna delantera':'Motor eléctrico',steel,0,y+.063,a,.376,.154,.276,.026)
      rod('Puente de eje',steel,[-.393,diffY+.024,a+.051],[.393,diffY+.024,a+.051],.042)
    }
  }else if(o.pram){
    // Rigid crossed rails carry the basket. The four short outboard
    // dampers articulate independently with the steering knuckles.
    floorPanel('Bandeja del capazo',carbon,b-.014,.074,.798,.058,1.575,.021)
    box('Cárter',steel,0,.448,z,.386,.192,.466,.044)
    for(const a of [z,f]){
      const low=a===f?.295:.372
      rod('Travesaño de eje',steel,[-.446,low,a],[.446,low,a],.035)
      box(a===f?'Cuna de dirección':'Diferencial',steel,0,low,a,.29,.137,.191,.022)
      if(a===f)rod('Cremallera',steel,[-.346,r-.036,a-.18],[.346,r-.036,a-.18],.023)
    }
    for(const s of sides){
      rod('Tubo de escape',bronze,[s*.148,.438,z],[s*o.outletX,o.outletY,back+.026],.029)
      rod('Tijera anterior',chrome,[s*.468,.301,f],[s*.468,b+.015,z-.109],.029)
      rod('Tijera posterior',chrome,[s*.414,.385,z],[s*.414,b+.018,f+.122],.029)
      rod('Pivote de tijera',bronze,[s*.382,.477,-.187],[s*.509,.477,-.187],.045)
      for(const a of [z,f]){
        const low=a===f?.295:.372
        box('Pasarruedas',liner,s*.421,(low+b)*.5,a,.056,b-low+.023,.153,.011)
        box('Torretas',steel,s*.479,mounting(a)-.023,a,.163,.085,.124,.015)
        rod('Pivote de trapecio',steel,[s*.31,low,a-.228],[s*.31,low,a+.228],.031)
      }
    }
  }else if(o.tricycle){
    floorPanel('Piso de pasajeros',carbon,y+.028,-.196,.741,.088,1.429,.018)
    box('Motor trasero',steel,0,y+.094,z,.451,.201,.374,.032)
    rod('Eje trasero',steel,[-.492,r,z],[.492,r,z],.042)
    for(const s of sides){
      rod('Larguero',steel,[s*.322,y+.045,z-.322],[s*.322,y+.045,.49],.027)
      rod('Columna',steel,[s*.322,y+.045,.49],[s*.166,.671,.922],.027)
      rod('Cuna del manillar',carbon,[s*.166,.671,.922],[s*.166,.673,f+.012],.031)
      rod('Torreta',steel,[s*.35,y+.105,z],[s*.331,.489,z-.067],.044)
      rod('Escape trasero',chrome,[s*.188,y+.081,z],[s*o.outletX,o.outletY,back+.038],.029)
    }
  }else if(o.formula){
    // The chassis is a narrow safety cell. Both pairs of dampers pivot
    // inboard, with links running out to the exposed steering carriers.
    floorPanel('Suelo del habitáculo',carbon,y+.059,.045,.48,.105,1.341,.022)
    for(const s of sides){
      rod('Larguero',steel,[s*.102,y+.03,z-.28],[s*.102,y+.03,f+.424],.032)
      rod('Tubo de escape',bronze,[s*.107,y+.072,z+.512],[s*.118,o.outletY,back+.027],.033)
    }
    for(const a of [f,z]){
      box('Subchasis',steel,0,y+.041,a,.371,.083,.452,.013)
      if(a===z)box('Diferencial',steel,0,diffY,a,.281,.174,.326,.042)
      if(!full){
        const reach=a===z?o.rearAxle:axle
        for(const s of sides)for(const dir of sides){
          rod('Trapecio',carbon,[s*.134,y+.063,a+dir*.18],[s*(reach-.16),r-.056,a],.023)
        }
      }
      for(const s of sides){
        box('Pasarruedas',liner,s*wellX(a),y+.102,a,.051,.147,.372,.01)
        box('Torretas',steel,s*.136,mounting(a)-.021,a-.048,.09,.091,.155,.016)
      }
    }
  }else{
  floorPanel('Suelo del habitáculo',carbon,y+.116,(z+f)/2,bubble?.922:compact?1.139:1.46,.19,f-z-o.arch*(compact?2.064:1.87),.032)
  floorPanel('Túnel de transmisión',liner,y+.18,(back+nose)/2,o.id==='cyber'||o.street==='jdm'&&o.open?.684:.82,.207,length-(pod?.581:.43),.037)
  for(const s of sides){
    box('Larguero',steel,s*rail,y+.075,(back+nose)/2,.095,truck?.177:.104,length-.384,.015)
    for(const a of [f,z]){
      const sport=o.street==='paddock'
      const high=Math.min(mounting(a)+.012,clearance(wellX(a),a,.116,sport?.421:bubble?.416:.743))
      const low=sport?Math.min(high-.062,r-.04):r+.036
      box('Pasarruedas',liner,s*wellX(a),(low+high)/2,a,bubble?.065:.096,high-low,sport?.421:bubble?.416:.743,pod?Math.min(.012,.43*(high-low)):.012)
      // Centre the cap on the offset strut, clear of the Mirai's hood duct.
      const offset=o.id==='zen'&&a===f
      box('Torretas',steel,s*(strutX(a)-(bubble?.017:.051)),mounting(a)+.012,a-(offset?.067:0),bubble?.12:.214,.093,offset?.135:.194,.021)
    }
    if(full){
      box('Perfil del estribo',steel,s*(bubble?.436:compact?.551:.707),y+.041,(f+z)/2,.068,.08,f-z-1.05,.012)
      for(let j=0;j<5;j++){
        const p=z+.53+(f-z-1.06)*j/4
        rod('Remache',chrome,[s*rail,y+.03,p],[s*rail,y+.004,p],.021,6)
      }
    }
  }
  for(const a of [f,z]){
    const sign=Math.sign(a)
    const guard=a+sign*.25,edge=(a>0?nose:back)-sign*.145
    if(o.poster)floorPanel('Cierre del faldón',carbon,y+(o.id==='serpe'?.148:.158),(edge+guard)/2,bubble?.741:compact?.913:1.214,.174,Math.max(.092,Math.abs(edge-guard)-.05),.034)
    else box('Cierre del faldón',carbon,0,y+.158,(edge+guard)/2,1.214,.174,Math.abs(edge-guard)-.05,.034)
    box('Subchasis',steel,0,y+.048,a,rearBeam(a)?.278:compact?.707:.974,.076,.163,.014)
    if(!full){
      const halfTrack=a===z?o.rearAxle??axle:axle
      rod('Semiejes',steel,[-halfTrack+.09,r,a],[halfTrack-.09,r,a],.044)
    }
    box('Diferencial',steel,0,diffY,a,.318,.218,.297,.067)
    if(full){
      for(const s of sides){
        rod('Travesaño',steel,[0,y+(o.sculpted?.085:.063),a],[s*(rearBeam(a)?.119:rail),y+.053,a-sign*.318],.046)
        for(let k=0;k<3;k++)box('Nervio',carbon,s*(.045+k*.036),diffY-(o.id==='iska'||o.id==='rocoso'||o.id==='ingol-s'?.114:.109),a,.017,.035,.19)
      }
    }
  }
  if(full){
    if(!mid&&!o.electric)rod('Árbol longitudinal',chrome,[0,y+.027,z],[0,y+.027,f],.047,14)
    for(const a of [z+.32,f-.32]){
      rod('Cardán',steel,[0,y+.028,a-.082],[0,y+.028,a+.082],.073)
      box('Anclaje del túnel',steel,0,y+.113,a,bubble?.717:1.012,.044,.094,.011)
    }
    if(roadster){
      for(const s of sides){
        rod('Cruceta tubular',steel,[s*.62,y-.023,-.61],[-s*.62,y-.023,.63],.045)
        rod('Colector lateral',bronze,[s*.231,y+.032,.81],[s*.87,y+.083,.57],.056)
      }
      box('Cárter V8',chrome,0,y,.87,.374,.103,.56,.034)
    }else if(o.id==='spyder'){
      // Short upward primaries terminate below the two engine-deck chimneys.
      for(const s of sides){
        rod('Colector corto',bronze,[s*.19,y+.02,-.903],[s*.403,y+.13,-1.163],.046)
        rod('Subida de escape',steel,[s*.403,y+.13,-1.163],[s*.402,.819,-1.296],.059)
      }
    }else if(o.id==='burbuja'){
      box('Cárter lateral',steel,.196,y+.022,-.401,.251,.142,.309,.035)
      rod('Colector de motor',bronze,[.238,y,-.523],[.151,o.outletY,back+.09],.025)
    }else if(o.electric||o.id==='volt'&&!car.kit?.exhaust){
      box('Bandeja de batería',liner,0,y-.019,.015,1.423,.088,1.566,.026)
      for(let i=-4;i<=4;i++)box('Nervio de bandeja',steel,i*.141,y-.071,.015,.026,.023,1.467)
    }else{
      // Two different exhaust routes for the transverse rear engine and
      // for the longitudinal front engine. Exit at the rear valance.
      for(const s of sides){
        const run=mid?-.78:1.04
        const c7=o.id==='c7-sport'
        const splits=c7||o.street&&o.id!=='boxer-s'&&!car.kit?.exhaust||car.kit?.exhaust>1||(!car.kit?.exhaust&&mid)
        const join=s<0&&!splits
        const spread=c7?(car.kit?.exhaust===1?.036:car.kit?.exhaust===2?.114:.16):truck?.692:o.homologation||o.sculpted||o.street?o.outletX:o.shell?.467:o.id==='c992'?(car.kit?.exhaust===3?.484:.467):mid?.478:.536
        const path=[[.165,run],[.27,run-.212],[.263,-1.18],[.31,-1.53]]
        if(join)path.push([.16,-1.648],[-.316,-1.68])
        else path.push([spread,back+.035])
        const points=path.map(([u,w],i)=>new V(s*u,y+.016+(i>3&&!join?.026:0),w))
        if(c7){
          points.at(-1).y=.234
          if(!car.kit?.exhaust||car.kit.exhaust===3)for(const n of sides)
            rod('Bifurcación central',steel,points.at(-1).toArray(),[s*spread+n*.08,.234,back-.054],.037)
        }
        if((o.id==='c992'||o.shell)&&!join)points.at(-1).y=o.outletY??.272
        if(o.street&&!car.kit?.exhaust&&!join){
          const h=o.outletY
          points.at(-1).z=back+.076
          if(o.id==='stern-a'||o.street==='saloon'&&o.id!=='boxer-s'||o.street==='suv'&&o.id!=='cayen')for(const j of sides)
            rod('Bifurcación lateral',steel,[s*spread,h,back+.177],[s*(spread+j*.063),h,back+.047],.037)
          if(o.id==='suzuka'&&s>0)
            rod('Derivación central',steel,[s*spread,h,back+.207],[0,h,back+.041],.038)
        }
        if(o.sculpted&&!join){
          points.at(-1).z+=.143
          points.splice(-1,0,new V(s*spread,y+.037,back+.321))
        }
        if(truck&&!join)points.at(-1).y=car.kit?.exhaust?.27:.318
        add(new T.TubeGeometry(new T.CatmullRomCurve3(points),22,.042,9,false),bronze,'Línea de escape')
        const resonator=o.id==='montane-110'?-.275:mid?-1.46:-.39
        rod('Silencioso',chrome,[s*.26,y+.022,resonator-.236],[s*.26,y+.022,resonator+.236],.083,14)
        for(const h of sides)rod('Abrazadera',steel,[s*.26,y+.022,resonator+h*.128],[s*.26,y+.022,resonator+h*.158],o.sculpted||o.street?.09:.086,o.sculpted||o.street?14:10)
      }
      if(mid){
        box('Cárter transversal',steel,0,y-.02,-.842,.887,.114,.405,.044)
        for(let i=-4;i<=4;i++)box('Canal de ventilación',chrome,i*.083,y-.079,-.85,.032,.02,.28)
      }
      const skid=o.id==='paris-2'?.839:mid?.76:truck?1.37:1.195
      box('Protector de aluminio',steel,0,y-.051,skid,mid?.68:.899,.053,.665,.022)
      for(let i=-2;i<=2;i++)box('Aleta del cubrecárter',chrome,i*.119,y-.079,skid,.037,.025,.409,.011)
      if(truck){
        for(const x of [-.42,.42])rod('Refuerzo de larguero',carbon,[x,y-.025,-1.14],[x,y-.025,1.1],.044)
        for(const a of [-.81,.13,.76])box('Traviesa de escalera',steel,0,y-.05,a,1.04,.09,.082,.016)
      }
    }
    if(!truck&&o.street!=='classic'&&o.street!=='europe'){
      for(const side of sides)for(let i=0;i<3;i++)
        box('Aleta del difusor',carbon,side*(.102+i*.138),b+.013,back+.202,.025,.109,.356,.009)
    }
  }
  }
  flush(body,'Bastidor · '+o.name)
  const links=[]
  for(const {pivot,front,s} of wheels){
    const label=(front?'D':'T')+(s>0?'I':'D')
    const a=front?f:z,knuckle=.5*(front?o.width:o.rearWidth??o.width)+(o.id==='hako71'?.048:.04)
    // Offset the inboard strut behind the upright on the mid-engine hybrids.
    // The eye still meets the knuckle without running through the CV joint.
    const top=[s*strutX(a),mounting(a),a-(o.orb?.023:o.sculpted||o.street?.067:0)]
    const foot=[-s*(knuckle+.018),o.orb?-.115:-.092,o.orb?-.073:o.sculpted||o.street?-.123:0]
    function link(name,from,to,style){
      const mount=new V(...from),hub=new V(...to)
      const span=mount.distanceTo(hub.clone().add(pivot.position))
      const segment=(color,lo,hi,radius)=>rod(name,color,[0,lo*span,0],[0,hi*span,0],radius)
      if(style==='damper'){
        segment(chrome,0,1,.026)
        if(full){
          segment(steel,.39,.93,.05)
          segment(carbon,.13,.19,.092)
          segment(carbon,.78,.84,.087)
          segment(bronze,.85,.92,.064)
          const points=[]
          for(let i=0;i<=84;i++){
            const u=i/84,t=u*Math.PI*(truck?14:11)
            points.push(new V(.077*Math.cos(t),(.18+.61*u)*span,.077*Math.sin(t)))
          }
          add(new T.TubeGeometry(new T.CatmullRomCurve3(points),84,.0125,6,false),spring,'Muelle')
        }else segment(spring,.2,.82,.057)
      }else{
        segment(style==='shaft'?steel:chrome,full?.078:0,full?.92:1,style==='tie'?.013:.026)
        if(full){
          segment(carbon,0,.14,.048)
          segment(carbon,.87,1,.042)
          if(style==='shaft')for(let i=.58;i<.85;i+=.082)segment(carbon,i,i+.056,.053)
        }
      }
      const mesh=flush(g,name+' '+label,false)
      links.push({mount,hub,pivot,span,mesh})
    }
    if(o.tricycle&&front){
      for(const k of sides)link('Horquilla',[k*.166,.672,a-.045],[k*.166,0,0],'damper')
      rod('Eje de horquilla',steel,[-.188,0,0],[.188,0,0],.034)
      flush(pivot,'Portamangueta central')
      continue
    }
    link('Amortiguador',o.tricycle?[s*.331,.489,z-.067]:top,foot,'damper')
    if(full){
      link('Palier',[s*.11,o.pram?pivot.position.y:diffY,a],[-s*(knuckle-.045),0,0],'shaft')
      for(const side of sides)link('Brazo inferior',[s*(o.formula?.132:rearBeam(a)?.109:.31),o.pram?pivot.position.y:y+.053,a+side*.204],[-s*knuckle,-.134,o.street?side*.024:0],'control')
      if(front)link('Dirección',[s*(o.formula?.16:.31),r-.036,a-.18],[-s*knuckle,-.025,-.09],'tie')
      box('Mangueta',steel,-s*knuckle,-.045,0,.081,.225,.093,.026)
      if(o.sculpted||o.street)box('Horquilla',steel,-s*(knuckle+.018),-.107,-.084,.064,.057,.132,.012)
      rod('Buje',steel,[-s*(o.id==='buggy'?.115:.03),0,0],[-s*knuckle,0,0],.055)
      flush(pivot,'Portamangueta '+label)
    }
  }
  const inv=new T.Matrix4(),baseMatrix=new T.Matrix4(),direction=new V()
  function update(){
    g.updateMatrix();body.updateMatrix()
    // The 992 has less spare travel above the tyres. Its bump stops arrest
    // the visible shell before the turned shoulder breaks through the wing.
    // Hub positions, ground contact and driving input are left intact.
    if(o.id==='c992'||o.street==='paddock'&&!o.formula){
      inv.copy(body.matrix).invert()
      let excess=0
      for(const {pivot,front} of wheels){
        direction.copy(pivot.position).applyMatrix4(inv)
        const steer=front?Math.abs(Math.sin(pivot.rotation.y)):0
        const reserve=.008+.019*steer
        excess=Math.max(excess,direction.y-(front?o.arch:o.rearArch)+reserve)
      }
      if(excess>1e-6&&inv.elements[5]>.1){
        body.position.y+=excess/inv.elements[5]
        body.updateMatrix()
      }
    }
    inv.copy(g.matrix).invert();baseMatrix.multiplyMatrices(inv,body.matrix)
    for(const {pivot} of wheels)pivot.updateMatrix()
    for(const {mount,hub,pivot,span,mesh} of links){
      mesh.position.copy(mount).applyMatrix4(baseMatrix)
      direction.copy(hub).applyMatrix4(pivot.matrix).applyMatrix4(inv).sub(mesh.position)
      mesh.scale.y=direction.length()/span
      mesh.quaternion.setFromUnitVectors(up,direction.normalize())
    }
  }
  update()
  car.suspension={update,links,roof}
}
