import {playerIdentity} from '../../src/player-banner.js'
import {paintTeam} from '../../src/team-art.js'
// The badge is painted once per edit, then used by both the live overlay and
// the local encoder. The profile belongs to League. Cinema never writes to it.
const preference='prl.cinema.v1'
export const locations=['garaje','dia','noche']
export const badges=['Rayo','Alas','Cumbre','Bandera']
const clean=(s,n)=>typeof s==='string'?Array.from(s.replace(/[\u0000-\u001f\u007f]/g,'').trim()).slice(0,n).join(''):''
function read(key){
  try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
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
    visible:saved.visible!==false,blur:saved.blur!==false,monitor:saved.monitor!==false,music:saved.music===true
  }
}
export function saveFilmPrefs({location,pilot,profile,team,badge,visible,blur,monitor,music,identity}){
  try{
    if(identity?.team.name)team=clean(read(preference).team,24)
    localStorage.setItem(preference,JSON.stringify({location,alias:profile?'':pilot,team,badge,visible,blur,monitor,music}))
    return true
  }catch{return false}
}
const red='#f71535'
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
  polygon(c,'#132448',30,3,55,9,52,35,45,46,30,55,15,46,8,35,5,9)
  polygon(c,'#2255cb',30,3,55,9,52,35,45,46,30,55)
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

// A ruled cloth surface with the hoist fixed at x=0. Each vertical rib is
// projected from camera space. Reuse the film clock, no extra WebGL context.
export function flagRib(u,time,width=134){
  const phase=u*8.6-time*2.65
  const bend=Math.sin(phase)+.18*Math.sin(2*phase+.7)
  const depth=-29*u+u*9*bend
  const scale=240/(240-depth)
  const slope=(-29+9*bend+77.4*u*(Math.cos(phase)+.36*Math.cos(2*phase+.7)))/width
  const light=(.94+.35*slope)/Math.hypot(1,slope)
  const center=42+scale*u*(4*Math.sin(phase-.9)-3)
  return {x:width*u*scale,y:center-40*scale,height:80*scale,light}
}

const flags=new WeakMap()
export function animateFilmFlag(card,time){
  const state=flags.get(card)
  if(!state||Math.abs(time-state.last)<1/31)return
  state.last=time
  const {texture,overlay,width}=state
  const ctx=card.getContext('2d')
  ctx.save()
  ctx.beginPath();ctx.rect(0,0,120,84);ctx.clip()
  ctx.fillStyle='#0a1730'
  ctx.fillRect(0,0,120,84)
  const shade=ctx.createLinearGradient(0,0,120,0)
  const count=120,step=texture.width/count
  let left=flagRib(0,time,width)
  for(let i=0;i<count;i++){
    const right=flagRib((i+1)/count,time,width)
    // Snap shared boundaries to the supersampled pixel grid to avoid seams.
    const x=Math.round(left.x*3)/3
    ctx.drawImage(texture,i*step,0,step,texture.height,x,left.y,Math.round(right.x*3)/3-x,left.height)
    if(i%3===0)shade.addColorStop(Math.min(1,left.x/120),'rgba(0,5,23,'+Math.max(0,.94-left.light)+')')
    left=right
  }
  ctx.fillStyle=shade
  ctx.fillRect(0,0,120,84)
  ctx.drawImage(overlay,0,0,360,252,0,0,120,84)
  ctx.restore()
}

export function paintCard(canvas,model,prefs,rankImage,countryImage){
  const {pilot,identity:id,badge}=prefs
  canvas.width=900;canvas.height=252
  const c=canvas.getContext('2d')
  c.scale(3,3)
  // Use the same cloth as the grid. Fade to opaque before its right edge,
  // including when a white national flag is selected.
  flags.delete(canvas)
  const national=countryImage?.naturalWidth
  const cloth=national||id?.team.name
  if(!cloth){
    polygon(c,'#102748',0,0,119,0,119,84,0,84)
    crest(c,19,12,60,badge)
  }
  const end=national?96:114
  const panel=c.createLinearGradient(0,0,300,0)
  panel.addColorStop(0,'#09142a00')
  panel.addColorStop(.21,'#09142a00')
  panel.addColorStop(.29,'#09142ac9')
  panel.addColorStop(end/300,'#09142a')
  panel.addColorStop(.71,'#09142afa')
  panel.addColorStop(1,'#142949f0')
  polygon(c,panel,0,0,300,0,284,84,0,84)
  // Echo the PRL header keyline without interrupting the livery.
  polygon(c,red,88,82,186,82,185.5,84,87.5,84)
  polygon(c,'#fff',186,82,191,82,190.5,84,185.5,84)
  polygon(c,'#079fff',191,82,215,82,214.5,84,190.5,84)
  const title=pilot.toUpperCase()
  const left=92,space=id?123:175
  const line=(text,y)=>{
    const m=c.measureText(text)
    const scale=Math.min(1,space/Math.max(1,m.width))
    c.fillText(text,left+(m.actualBoundingBoxLeft||0)*scale,y,space)
  }
  c.fillStyle='#fff'
  const display='px Display, "Barlow Condensed", Arial, sans-serif'
  c.font='italic 800 36'+display
  const size=Math.max(23,Math.min(36,Math.floor(36*space/Math.max(1,c.measureText(title).width))))
  c.font='italic 800 '+size+display
  line(title,43)
  c.fillStyle='#b1d5f5'
  c.font='700 15px Interfaz, "DM Sans", Arial, sans-serif'
  line(model.name,65)
  if(id){
    if(rankImage?.naturalWidth)c.drawImage(rankImage,221,3,58,58)
    c.textAlign='center'
    c.fillStyle=id.rank.tint
    c.font='italic 800 17'+display
    c.fillText('NV. '+id.level,250,76,50)
  }
  if(cloth){
    const texture=canvas.ownerDocument.createElement('canvas')
    texture.width=600;texture.height=400
    const t=texture.getContext('2d')
    if(national)t.drawImage(countryImage,0,0,600,400)
    else paintTeam(t,id.team,76,0,400,true,48)
    const overlay=canvas.ownerDocument.createElement('canvas')
    overlay.width=360;overlay.height=252
    overlay.getContext('2d').drawImage(canvas,0,0)
    flags.set(canvas,{texture,overlay,width:national?114:134,last:-Infinity})
    animateFilmFlag(canvas,0)
  }
  return pilot+' · '+model.name+(id?' · '+id.rank.title+' · Nivel '+id.level:'')
}

export function composeFrame(target,canvas,card){
  const {width:w,height:h}=target
  const c=target.getContext('2d',{alpha:false})
  c.drawImage(canvas,0,0,w,h)
  if(card){
    const width=Math.min(w*.733,h*.35)
    const margin=Math.min(w,h)*.04
    c.drawImage(card,margin,margin,width,width*card.height/card.width)
  }
}
