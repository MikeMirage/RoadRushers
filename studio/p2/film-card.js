import {profileStorage} from '../../src/test-profile.js'
import {playerIdentity} from '../../src/player-banner.js'
import {paintTeam} from '../../src/team-art.js'
// The badge is painted once per edit, then used by both the live overlay and
// the local encoder. The profile belongs to League. Cinema never writes to it.
const preference='prl.cinema.v1'
export const locations=['garaje','dia','noche','pollenca']
export const badges=['Rayo','Alas','Cumbre','Bandera']
const clean=(s,n)=>typeof s==='string'?Array.from(s.replace(/[\u0000-\u001f\u007f]/g,'').trim()).slice(0,n).join(''):''
function read(key){
  try{return JSON.parse(profileStorage().getItem(key))||{}}catch{return {}}
}
export function filmPrefs(requested){
  const saved=read(preference)
  const state=read('prl.league.v2')
  const identity=playerIdentity(state)
  const pilot=clean(identity.pilot,20)
  return {
    location:locations.includes(requested)?requested:locations.includes(saved.location)?saved.location:'garaje',
    pilot:pilot||clean(saved.alias,20)||'Piloto',
    profile:!!pilot,identity,motion:state.animations!==false,team:identity.team.name||clean(saved.team,24),
    badge:Number.isInteger(saved.badge)&&badges[saved.badge]?saved.badge:0,
    signature:saved.signature==='left'?'left':'bottom',
    visible:saved.visible!==false,blur:saved.blur!==false,monitor:saved.monitor!==false,music:saved.music===true
  }
}
export function saveFilmPrefs({location,pilot,profile,team,badge,visible,blur,monitor,music,identity,signature}){
  try{
    if(identity?.team.name)team=clean(read(preference).team,24)
    profileStorage().setItem(preference,JSON.stringify({location,alias:profile?'':pilot,team,badge,visible,blur,monitor,music,signature}))
    return true
  }catch{return false}
}
const red='#F01832',blue='#008DF0',navy='#102542'
function polygon(ctx,color,...coords){
  ctx.fillStyle=color
  ctx.beginPath()
  for(let i=0;i<coords.length;i+=2)ctx.lineTo(coords[i],coords[i+1])
  ctx.closePath();ctx.fill()
}
export function crest(c,x,y,size,index){
  c.save()
  c.translate(x,y);c.scale(size/60,size/60)
  polygon(c,red,30,0,58,7,55,36,47,48,30,59,13,48,5,36,2,7)
  polygon(c,navy,30,3,55,9,52,35,45,46,30,55,15,46,8,35,5,9)
  polygon(c,blue,30,3,55,9,52,35,45,46,30,55)
  if(index===1){
    for(let i=0;i<3;i++)polygon(c,i===2?red:'white',7+i*5,14+i*9,30,21+i*9,53-i*5,14+i*9,48-i*5,21+i*9,30,28+i*9,12+i*5,21+i*9)
  }else if(index===2){
    polygon(c,'white',8,36,25,12,32,22,37,15,52,36,43,36,37,25,33,31,25,22,17,36)
    polygon(c,red,19,40,25,30,31,40,29,37,42,37,30,47)
  }else if(index===3){
    c.transform(1,-.08,-.15,1,18,15)
    c.fillStyle='#fff'
    for(let i=0;i<4;i++)for(let j=0;j<3;j++)if((i+j)%2===0)c.fillRect(8*i,8*j,8,8)
    c.fillStyle=red;c.fillRect(-1,0,3,31)
  }else{
    polygon(c,red,29,11,46,11,32,25,45,25,18,50,26,32,14,32)
    polygon(c,'white',29,11,46,11,24,27,19,27)
  }
  c.restore()
}


export const cardHeight=62
const cardWidth=300,quality=3


// Project a larger piece of fabric through the trimmed broadcast graphic.
// Even the most distant rib has to cover both edges, including its stitched hem.
export function flagRib(u,time,width=134){
  const phase=u*8.6-time*2.65
  const bend=Math.sin(phase)+.18*Math.sin(2*phase+.7)
  const depth=-29*u+u*9*bend
  const scale=240/(240-depth)
  const slope=(-29+9*bend+77.4*u*(Math.cos(phase)+.36*Math.cos(2*phase+.7)))/width
  const light=(.94+.35*slope)/Math.hypot(1,slope)
  const center=cardHeight/2+scale*u*(2.6*Math.sin(phase-.9)-.35)
  const height=84*scale
  return {x:width*u*scale,y:center-height/2,height,light}
}

const flags=new WeakMap()
export function animateFilmFlag(card,time){
  const state=flags.get(card)
  if(!state||Math.abs(time-state.last)<1/31)return
  state.last=time
  const {texture,width}=state
  const ctx=card.getContext('2d')
  ctx.save()
  ctx.beginPath()
  ctx.lineTo(0,0);ctx.lineTo(84,0);ctx.lineTo(68,cardHeight);ctx.lineTo(0,cardHeight)
  ctx.closePath();ctx.clip()
  const shade=ctx.createLinearGradient(0,0,84,0)
  const count=120,step=texture.width/count
  let left=flagRib(0,time,width)
  for(let i=0;i<count&&left.x<84;i++){
    const right=flagRib((i+1)/count,time,width)
    const x=Math.round(left.x*quality)/quality
    ctx.drawImage(texture,i*step,0,step,texture.height,x,left.y,Math.round(right.x*quality)/quality-x,left.height)
    if(i%3===0)shade.addColorStop(left.x/84,'rgba(0,5,23,'+Math.max(0,.93-left.light)+')')
    left=right
  }
  ctx.fillStyle=shade;ctx.fillRect(0,0,84,cardHeight)
  ctx.restore()
}

function racingEdge(c,x){
  polygon(c,blue,x-14,0,x-7,0,x-23,cardHeight,x-30,cardHeight)
  polygon(c,'#fff',x-8,0,x-6,0,x-22,cardHeight,x-24,cardHeight)
  polygon(c,red,x-6,0,x,0,x-16,cardHeight,x-22,cardHeight)
}

// Evaluate against film time, including the closing credits. Pausing, seeking
// and recording from the beginning must produce the same title on each frame.
const transitions=new WeakMap()
export function filmCardFrame(card,time,duration,motion=true){
  if(!card)return null
  const exit=time-duration/2
  if(!motion)return exit>0?null:card
  const lead=.12,sweep=.68,leave=.42
  if(time<=lead||exit>=leave)return null
  if(time>=lead+sweep&&exit<=0)return card

  // Keep the master untouched for stills. Only the two short transitions
  // need a second surface, shared by the live nameplate and the recorder.
  let layer=transitions.get(card)
  if(!layer){
    layer=card.ownerDocument.createElement('canvas')
    layer.className='film-card'
    layer.width=card.width;layer.height=card.height
    transitions.set(card,layer)
  }
  const c=layer.getContext('2d')
  c.clearRect(0,0,layer.width,layer.height)
  if(exit>0){
    const t=exit/leave
    c.drawImage(card,-Math.round(card.width*t*t*(2-t)),0)
  }else{
    // The slanted PRL stripes sweep across the flag, pilot and rank, then
    // become the permanent end of the bar without a cut or a second border.
    const t=(time-lead)/sweep
    const edge=cardWidth*t*t*(3-2*t)
    c.save()
    c.scale(layer.width/cardWidth,layer.height/cardHeight)
    c.beginPath()
    c.moveTo(0,0);c.lineTo(edge,0);c.lineTo(edge-16,cardHeight);c.lineTo(0,cardHeight)
    c.closePath();c.clip()
    c.drawImage(card,0,0,cardWidth,cardHeight)
    const shine=c.createLinearGradient(edge-58,0,edge-14,44*16/cardHeight)
    shine.addColorStop(0,'rgba(255,255,255,0)')
    shine.addColorStop(1,'rgba(255,255,255,'+(.22*Math.sin(Math.PI*t))+')')
    c.fillStyle=shine;c.fillRect(edge-74,0,74,cardHeight)
    racingEdge(c,edge)
    c.restore()
  }
  return layer
}

export function paintCard(canvas,model,prefs,rankImage,countryImage){
  const {pilot,identity:id,badge}=prefs
  canvas.width=cardWidth*quality;canvas.height=cardHeight*quality
  const c=canvas.getContext('2d')
  c.scale(quality,quality)
  flags.delete(canvas)
  const national=countryImage?.naturalWidth
  const cloth=national||id?.team.name
  const panel=c.createLinearGradient(0,cardHeight,275,0)
  panel.addColorStop(0,'#091326fa')
  panel.addColorStop(.67,navy)
  panel.addColorStop(1,'#102f56ef')
  polygon(c,panel,0,0,300,0,284,62,0,62)
  // Keep the original parallel racing slashes at both ends of the bar.
  polygon(c,blue,0,0,84,0,68,62,0,62)
  polygon(c,'#007EDB',0,52,81,13,68,62,0,62)
  polygon(c,'#fff',83,0,86,0,70,62,67,62)
  polygon(c,blue,85.5,0,89,0,73,62,69.5,62)
  racingEdge(c,cardWidth)
  if(cloth){
    const texture=canvas.ownerDocument.createElement('canvas')
    texture.width=600;texture.height=400
    const t=texture.getContext('2d')
    // Keep the symbol centred on the visible panel, away from the slanted cut.
    if(national)t.drawImage(countryImage,-65,0,600,400)
    else paintTeam(t,id.team,-16,0,400,true,51)
    flags.set(canvas,{texture,width:national?114:134,last:-Infinity})
    animateFilmFlag(canvas,0)
  }else crest(c,14,6,50,badge)
  const title=pilot.toUpperCase()
  const left=92,space=id?126:174
  const line=(text,y)=>{
    const m=c.measureText(text)
    const scale=Math.min(1,space/Math.max(1,m.width))
    c.fillText(text,left+(m.actualBoundingBoxLeft||0)*scale,y,space)
  }
  c.fillStyle='#fff'
  const display='px Display, "Barlow Condensed", Arial, sans-serif'
  c.font='italic 800 33'+display
  const size=Math.max(22,Math.min(33,Math.floor(33*space/Math.max(1,c.measureText(title).width))))
  c.font='italic 800 '+size+display
  line(title,32)
  c.fillStyle='#c5e7ff'
  c.font='700 15px Interfaz, "DM Sans", Arial, sans-serif'
  line(model.name,52)
  if(id){
    if(rankImage?.naturalWidth)c.drawImage(rankImage,222,1,48,48)
    c.textAlign='center'
    c.fillStyle='#fff'
    c.font='italic 800 15'+display
    c.fillText('NV. '+id.level,246,59,50)
  }
  return pilot+' · '+model.name+(id?' · '+id.rank.title+' · Nivel '+id.level:'')
}

export function filmLayout(w,h,position,location){
  // Keep social overlays clear of the header and captions. The shot itself
  // stays full bleed. Photos retain the workshop's original narrow inset.
  const portrait=Math.min(1,Math.max(0,(h/w-1)/.65))
  const inset=Math.round(Math.min(w,h)*(position ? .052 : .04))
  // The daytime flag starts at the frame edge when the signature sits below.
  const edgeCard=location==='dia'&&position==='bottom'
  const top=edgeCard ? .06+.04*portrait : .07+.05*portrait
  const y=position?Math.round(h*top):inset
  const bottom=Math.round(h*((location==='pollenca'?.025:.10)+.11*portrait))
  const beside=position==='left'||position==='right'
  const width=Math.round(Math.min(w*(beside ? .627 : .733),h*.35))
  const height=Math.round(width*cardHeight/cardWidth)
  const logoWidth=Math.round(Math.min(w*(beside ? .224 : .28),h*.155))
  const logoHeight=Math.round(logoWidth*494/1178)
  const logoX=beside?(position==='left'?inset:w-inset-logoWidth):Math.round((w-logoWidth)/2)
  const logoY=beside?y+Math.round((height-logoHeight)/2):h-logoHeight-bottom
  const x=edgeCard ? 0 : inset+(position==='left'?logoWidth+Math.round(width*.06):0)
  return {x,y,width,height,logoX,logoY,logoWidth,logoHeight}
}


export function signaturePosition(location,choice){
  return location==='noche'?'right':choice==='left'?'left':'bottom'
}

// Pick the ink once per shot instead of switching during a pan. Night always
// uses the white master. The compact preview and the encoder use the same art.
export function filmSignature(ui,canvas,film,prefs,signal,draw){
  const doc=canvas.ownerDocument
  const logo=doc.createElement('canvas')
  logo.className='film-signature'
  logo.width=589;logo.height=247
  logo.setAttribute('aria-hidden','true')
  ui.append(logo)
  const pen=logo.getContext('2d')
  const sample=doc.createElement('canvas')
  sample.width=12;sample.height=6
  const meter=sample.getContext('2d',{willReadFrequently:true})
  const white=new Image(),black=new Image()
  let position,key='',current
  function update(){
    const w=canvas.width,h=canvas.height
    position=signaturePosition(film.location,prefs.signature)
    const next=[w,h,position,film.location,film.shot].join('/')
    if(next===key||!white.naturalWidth||!w||!h)return
    key=next
    const b=filmLayout(w,h,position,film.location)
    ui.classList.toggle('is-edge-card',b.x===0)
    let darkInk=false
    if(position!=='right'&&black.naturalWidth){
      meter.drawImage(canvas,b.logoX,b.logoY,b.logoWidth,b.logoHeight,0,0,12,6)
      const rgba=meter.getImageData(0,0,12,6).data
      let light=0
      for(let i=0;i<rgba.length;i+=4)light+=.213*rgba[i]+.715*rgba[i+1]+.072*rgba[i+2]
      darkInk=light/(12*6)>168
    }
    const image=darkInk?black:white
    if(current!==image){
      pen.clearRect(0,0,logo.width,logo.height)
      // Crop only the transparent margins in the approved SVG viewBox.
      pen.drawImage(image,172,142,2356,988,0,0,logo.width,logo.height)
      current=image
    }
    logo.classList.toggle('dark-ink',darkInk)
    for(const [field,value] of Object.entries({left:b.logoX/w,top:b.logoY/h,width:b.logoWidth/w})){
      logo.style[field]=value*100+'%'
    }
    ui.style.setProperty('--film-card-x',b.x/w*100+'%')
    ui.style.setProperty('--film-card-y',b.y/h*100+'%')
    ui.style.setProperty('--film-card-w',b.width/w*100+'%')
  }
  const ready=()=>{
    if(!signal.aborted){key='';draw()}
  }
  white.addEventListener('load',ready,{once:true,signal})
  black.addEventListener('load',ready,{once:true,signal})
  white.src=new URL('../identity/PRL-Nieve.svg',import.meta.url).href
  black.src=new URL('../identity/PRL-Tinta.svg',import.meta.url).href
  return {update,get image(){return current&&logo},get position(){return position},get location(){return film.location},get darkInk(){return current===black}}
}

export function composeFrame(target,canvas,card,signature){
  const {width:w,height:h}=target
  const c=target.getContext('2d',{alpha:false})
  c.drawImage(canvas,0,0,w,h)
  const mark=signature?.image
  const layout=filmLayout(w,h,mark&&signature.position,signature?.location)
  if(card)c.drawImage(card,layout.x,layout.y,layout.width,layout.height)
  if(mark){
    c.save()
    c.shadowBlur=Math.max(2,layout.logoWidth*.04)
    c.shadowColor=signature.darkInk?'#ffffff70':'#02071999'
    c.shadowOffsetY=layout.logoHeight*.036
    c.drawImage(mark,layout.logoX,layout.logoY,layout.logoWidth,layout.logoHeight)
    c.restore()
  }
}
