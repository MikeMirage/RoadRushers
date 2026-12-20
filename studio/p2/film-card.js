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
  const identity=playerIdentity(read('prl.league.v2'))
  const pilot=clean(identity.pilot,20)
  return {
    location:locations.includes(requested)?requested:locations.includes(saved.location)?saved.location:'garaje',
    pilot:pilot||clean(saved.alias,20)||'Piloto',
    profile:!!pilot,identity,team:identity.team.name||clean(saved.team,24),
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
const lime='#d0ff47'
function polygon(ctx,color,...coords){
  ctx.fillStyle=color
  ctx.beginPath()
  for(let i=0;i<coords.length;i+=2)ctx.lineTo(coords[i],coords[i+1])
  ctx.closePath();ctx.fill()
}
export function crest(c,x,y,size,index){
  c.save()
  c.translate(x,y);c.scale(size/60,size/60)
  polygon(c,lime,30,0,58,7,55,36,47,48,30,59,13,48,5,36,2,7)
  polygon(c,'#132448',30,3,55,9,52,35,45,46,30,55,15,46,8,35,5,9)
  polygon(c,'#2255cb',30,3,55,9,52,35,45,46,30,55)
  if(index===1){
    for(let i=0;i<3;i++)polygon(c,i===2?lime:'white',7+i*5,14+i*9,30,21+i*9,53-i*5,14+i*9,48-i*5,21+i*9,30,28+i*9,12+i*5,21+i*9)
  }else if(index===2){
    polygon(c,'white',8,36,25,12,32,22,37,15,52,36,43,36,37,25,33,31,25,22,17,36)
    polygon(c,lime,19,40,25,30,31,40,29,37,42,37,30,47)
  }else if(index===3){
    c.transform(1,-.08,-.15,1,18,15)
    c.fillStyle='#fff'
    for(let i=0;i<4;i++)for(let j=0;j<3;j++)if((i+j)%2===0)c.fillRect(8*i,8*j,8,8)
    c.fillStyle=lime;c.fillRect(-1,0,3,31)
  }else{
    polygon(c,lime,29,11,46,11,32,25,45,25,18,50,26,32,14,32)
    polygon(c,'white',29,11,46,11,24,27,19,27)
  }
  c.restore()
}

export function paintCard(canvas,model,prefs,rankImage){
  const {pilot,team,badge}=prefs
  const squad=team||'Independiente'
  canvas.width=900;canvas.height=252
  const c=canvas.getContext('2d')
  c.scale(3,3)
  const panel=c.createLinearGradient(0,84,257,0)
  panel.addColorStop(0,'#061231f7');panel.addColorStop(.65,'#0b1834ed');panel.addColorStop(1,'#132956dc')
  polygon(c,panel,0,0,300,0,279,84,0,84)
  polygon(c,'#2262e7',0,0,84,0,63,84,0,84)
  polygon(c,'#163eb7',0,69,79,20,63,84,0,84)
  polygon(c,lime,80,0,84,0,63,84,59,84)
  polygon(c,lime,295,0,300,0,279,84,274,84)
  polygon(c,'#73ccff88',286,0,291,0,270,84,265,84)
  const id=prefs.identity
  if(id?.team.name)paintTeam(c,id.team,7,13,56)
  else crest(c,9,15,53,badge)
  c.fillStyle='#fff'
  c.font='italic 800 33px Display, "Barlow Condensed", Arial, sans-serif'
  c.fillText(model.name.toUpperCase(),90,33,185)
  c.font='700 15px Interfaz, "DM Sans", Arial, sans-serif'
  c.fillText(pilot,89,54,id?112:178)
  if(id){
    if(rankImage?.naturalWidth)c.drawImage(rankImage,205,36,26,26)
    c.fillStyle=id.rank.tint
    c.font='italic 800 16px Display, "Barlow Condensed", Arial, sans-serif'
    c.fillText('NV. '+id.level,233,54,36)
  }
  c.fillStyle='#aeecff'
  c.font='700 11px Interfaz, "DM Sans", Arial, sans-serif'
  c.fillText(squad.toUpperCase(),89,73,173)
  return model.name+' · '+pilot+' · '+squad+(id?' · '+id.rank.title+' · Nivel '+id.level:'')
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
