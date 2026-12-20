import * as T from 'three'

// A single cylindrical strip is shared by the four tyres and the spare.
// It lives in the rubber material, so steering, deformation, shadows and
// rolling never have to synchronize a second, coplanar decal.
export const flanks=['Sin rótulo','Blanco GP','Contorno','Rally oro','Sprint rojo','Equipo']
export const inkColor=(i,accent)=>[null,'#fffefa','#f7f5e6','#ffd432','#ff4639',accent][i]
export const inscription=s=>typeof s==='string'?s.normalize('NFD').toUpperCase()
  .replace(/[^A-Z0-9 -]/g,'').replace(/ +/g,' ').trim().slice(0,12).trimEnd():''

function print(ctx,kit,accent){
  const {lettering:style,tires,label}=kit
  const chalk='#fffefa',gold='#ffcb28',red='#ff4331',rubber='#1c1a2b'
  const ink=inkColor(style,accent)
  const line=style===1?gold:style===2?chalk:ink
  ctx.fillStyle=rubber;ctx.fillRect(0,0,2048,128)
  function bar(x,y,width,height,c){
    ctx.fillStyle=c;ctx.fillRect(x,y,width,height)
  }
  // Fine witness marks preserve the tyre's own compound indication.
  if(tires===1)bar(0,9,2048,6,'#ffe6c5')
  if(tires===2)bar(0,9,2048,5,gold)
  if(style===4||style===5)bar(0,113,2048,5,ink)
  function word(text,x,y,w,h,color,outline=false){
    ctx.save()
    ctx.font='900 108px Arial, sans-serif'
    ctx.textBaseline='alphabetic'
    const size=ctx.measureText(text)
    ctx.translate(x,y+h*.5)
    ctx.scale(w/size.width,h/(size.actualBoundingBoxAscent||76))
    ctx.transform(1,0,-.205,1,-7,0)
    ctx.fillStyle=ctx.strokeStyle=color
    ctx.lineWidth=outline?4:6
    ctx.lineJoin='round'
    ctx.strokeText(text,-size.width*.5,0)
    if(!outline)ctx.fillText(text,-size.width*.5,0)
    ctx.restore()
  }
  function slashes(x,y,h,c,n=3){
    ctx.save()
    ctx.translate(x,y)
    ctx.transform(1,0,-.31,1,0,0)
    for(let j=0;j<n;j++)bar((j-(n-1)*.5)*24-8,-h*.5,16,h,c)
    ctx.restore()
  }
  const title=label||(style===3?'GRAVEL':style===4?'SPEED':'RUSH')
  for(const base of [0,1024]){
    const top=base===0
    // Two different logotypes and a short compound code across the seam.
    const text=top?title:(style===3?'RALLY':style===5?'PRL SPORT':style===4?'SLICK':'RACING')
    // Leave room on both ends for the italic strokes, bars and code.
    const width=Math.min(650,Math.max(212,text.length*110))
    const y=tires===1||tires===2?67:63
    const color=style===4||style===5?chalk:ink
    word(text,base+512,y,width,text.length>9?72:81,color,style===2)
    for(const sign of [-1,1]){
      const edge=base+512+sign*(width*.5+71)
      if(style===1||style===3||style===5)slashes(edge,y,65,style===3?chalk:line)
      else{
        const l=404-width*.5
        bar(base+512+sign*(width*.5+32)-(sign<0?l:0),y-10,l,style===4?21:7,line)
        if(style===2)bar(base+512+sign*(width*.5+32)-(sign<0?l:0),y+5,l,4,line)
      }
    }
    if(top){
      bar(968,40,112,49,style===4?red:line)
      word(['GP','GT','S1','AT'][tires],1024,65,80,35,rubber)
    }else{
      slashes(33,64,38,style===4?red:chalk,2)
      slashes(2015,64,38,style===4?red:chalk,2)
    }
  }
}

// Preserve the duplicated angular seam of LatheGeometry. atan2 alone would
// interpolate the entire word backwards through the last triangle.
function project(mesh,mat,phase,direction,axis,inner,outer){
  mesh.material=mat
  const {position:p,uv}=mesh.geometry.attributes
  // The studio spare is a torus in local XY, laid flat by its mesh
  // rotation. The race replacement is already lathed around local Y.
  const torus=mesh.geometry.type==='TorusGeometry'
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const r=axis?Math.hypot(y,z):Math.hypot(x,torus?y:z)
    // Clamp both shoulders of the torus to the adjacent edge of the
    // strip. Resetting the inner shoulder to 0 prints a second mirrored arc.
    const outward=axis?x*axis>=0:torus||y>0
    const v=outward?T.MathUtils.clamp((outer-r)/(outer-inner),0,1):0
    uv.setXY(i,phase+direction*uv.getX(i),v)
  }
}

export function fitLettering(car){
  const {kit,opt,materials:m,body}=car
  if(!kit.lettering)return
  const mat=m.Rotulo=m.Caucho.clone()
  mat.name='Tinta sobre caucho'
  const truck=opt.id==='raptor'||opt.raid
  const low=truck?.604:opt.id==='velo'?.69:.725
  const high=kit.tires===3?.909:!kit.tires&&truck?.907:.951
  const profiles=new Set(['Neumático','Balón clásico','Banda blanca','Talón','Semislick',
    'Testigo de compuesto','Talón deportivo','Carcasa de tierra'])
  for(const {spin,s,radius} of car.wheels){
    for(const piece of spin.children)if(profiles.has(piece.name)){
      // The original stock lathe is mirrored in X, the aftermarket ones
      // are rotated as solids. Distinguish these for left-hand lettering.
      project(piece,mat,s<0?.5:0,s<0&&!kit.tires?1:-1,s,low*radius,high*radius)
    }
  }
  const spare=body.getObjectByName('Flanco')
  if(spare&&truck){
    // Only the flat pair of rings on top of the six-sided sidewall is
    // fully exposed above the tyre body. Fit the print to that span.
    const {radius,tube}=spare.geometry.parameters
    project(spare,mat,.5,1,0,radius-tube*.5,radius+tube*.5)
  }
}

// The lighter chase model replaces the truck's carrier after studio fitting.
export function markRaceSpare(mesh,materials){
  if(materials.Rotulo)project(mesh,materials.Rotulo,.75,-1,0,.284,.426)
}

export function mountLettering(car,scale){
  const mat=car.materials.Rotulo
  if(!mat)return
  const canvas=document.createElement('canvas')
  canvas.width=2048*scale;canvas.height=128*scale
  const ctx=canvas.getContext('2d')
  ctx.scale(scale,scale)
  const map=new T.CanvasTexture(canvas)
  map.name='Flanco · '+car.opt.name
  map.colorSpace=T.SRGBColorSpace
  map.flipY=false;map.anisotropy=4;map.wrapS=T.RepeatWrapping
  mat.color.set(0xffffff);mat.map=map;mat.needsUpdate=true
  car.printTires=()=>{
    print(ctx,car.kit,car.skin?.accent||car.opt.accent)
    map.needsUpdate=true
  }
  car.printTires()
  return ()=>{delete car.printTires;mat.map=null;map.dispose()}
}
