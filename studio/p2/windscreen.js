import * as T from 'three'
import {paintTeam} from '../../src/podium-3d.js'
import {teamName,currentTeam,SYMBOLS} from '../../src/team-liveries.js'
import {filmPrefs} from './film-card.js'

// Free lettering, separate from acquired parts and from the transferable film card.
export const visorModes=['Sin texto','Piloto','Escudería','Ambos']
export const visorColors={visorBand:'#17192a',visorInk:'#f8fafc',visorAccent:'#ffbe3d'}
export const visorFields=['visorMode','visorPilot','visorTeam','visorBadge',...Object.keys(visorColors)]
export const visorEnabled=k=>!!(k.visorMode||k.visorBadge||k.visorBand&&k.visorBand!==visorColors.visorBand)
export function visorExtras(kit,attr){
  const badges=[['','Sin emblema'],['team','Mi escudo'],...SYMBOLS.map(({name})=>[name,name])]
  const options=badges.map(([id,name])=>'<option value="'+id+'"'+(id===kit.visorBadge?' selected':'')+'>'+name+'</option>').join('')
  return '<label class="customText">Emblema<select '+attr+'="visorBadge">'+options+'</select></label>'+
    Object.keys(visorColors).map((key,i)=>'<label class="customText">'+['Banda','Texto','Detalles'][i]+'<input type="color" '+attr+'="'+key+'" value="'+kit[key]+'"></label>').join('')
}
export function visorSettings(kit){
  const mode=kit?.visorMode,badge=kit?.visorBadge
  const colors={...visorColors}
  for(const key in colors){
    const value=kit?.[key]
    if(typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value))colors[key]=value.toLowerCase()
  }
  return {visorMode:Number.isInteger(mode)&&mode>0&&mode<visorModes.length?mode:0,
    visorPilot:teamName(kit?.visorPilot),visorTeam:teamName(kit?.visorTeam),...colors,
    visorBadge:badge==='team'||SYMBOLS.some(s=>s.name===badge)?badge:''}
}
export function visorText(kit){
  const {visorMode:mode,visorPilot,visorTeam}=visorSettings(kit)
  if(!mode)return []
  const prefs=filmPrefs()
  const pilot=visorPilot||teamName(prefs.pilot)||'Piloto'
  const team=visorTeam||teamName(prefs.team)||'Independiente'
  return [mode&1?pilot:'',mode&2?team:''].filter(Boolean).map(t=>t.toLocaleUpperCase('es'))
}

// Reuse the curved glass UVs. Visera is also used by some sidelights and
// small windows, so isolate only this mesh before the static batches merge.
export function fitVisor(car){
  if(!visorEnabled(car.kit))return
  const strip=car.body.getObjectByName('Banda solar')
  if(!strip)return
  const m=new T.MeshBasicMaterial({name:'Parasol',color:'#17192a',toneMapped:false})
  strip.material=car.materials.Parasol=m
  const {position:p,uv}=strip.geometry.attributes
  let mid=0
  while(uv.getX(mid)<.499)mid++
  const a=new T.Vector3().fromBufferAttribute(p,mid)
  const b=new T.Vector3().fromBufferAttribute(p,p.count-1-mid)
  const width=p.getX(p.count-1)-p.getX(0)
  car.visorAspect=width/Math.max(.04,Math.abs(b.y-a.y)+.34*Math.abs(b.z-a.z))
}

export function paintVisor(c,aspect,lines,kit){
  const {visorBand,visorInk,visorAccent,visorBadge}=visorSettings(kit)
  const {width:w,height:h}=c.canvas
  c.fillStyle=visorBand
  c.fillRect(0,0,w,h)
  const badge=visorBadge?Math.min(w*.16,w*.81/Math.max(3,aspect)):0
  if(badge){
    c.save()
    c.translate(lines.length?w*.055:w/2-badge/2,h*.095)
    c.scale(badge/100,h*.81/100)
    if(visorBadge==='team')paintTeam(c,currentTeam(),0,0,100)
    else{
      c.scale(100/32,100/32)
      c.fillStyle=visorAccent
      c.fill(new Path2D(SYMBOLS.find(s=>s.name===visorBadge).path),'evenodd')
    }
    c.restore()
  }
  if(!lines.length)return
  c.save()
  c.translate((w+badge)/2,h*.51)
  // Normalise each model's rake. Leave headroom for accented capitals.
  const size=100
  c.font='italic 800 '+size+'px Display, "Barlow Condensed", "Arial Narrow", sans-serif'
  const metrics=lines.map(t=>c.measureText(t))
  const widths=metrics.map(m=>m.width)
  const ascent=Math.max(70,...metrics.map(m=>m.actualBoundingBoxAscent||0))
  const descent=Math.max(0,...metrics.map(m=>m.actualBoundingBoxDescent||0))
  const baseline=(ascent-descent)/2
  const gap=lines.length>1?85:0
  const run=widths.reduce((a,b)=>a+b,0)+gap
  const sx=Math.min((w*.85-badge)/run,w/Math.max(4,aspect)*.0094)
  const sy=Math.min(h*.0094,h*.81/(ascent+descent),sx*h*aspect*1.45/w)
  c.scale(sx,sy)
  let x=-run/2
  c.fillStyle=visorInk
  c.fillText(lines[0],x,baseline)
  if(gap){
    x+=widths[0]
    c.save()
    c.transform(1,0,-.25,1,x+gap/2,0)
    c.fillStyle=visorAccent
    c.fillRect(-15,-34,12,69)
    c.fillRect(3,-34,12,69)
    c.restore()
    c.fillText(lines[1],x+gap,baseline)
  }
  c.restore()
}

export function mountVisor(car,scale){
  const m=car.materials.Parasol
  if(!m||typeof document==='undefined')return
  const canvas=document.createElement('canvas')
  canvas.width=scale<1?512:1024
  canvas.height=scale<1?80:160
  const c=canvas.getContext('2d')
  const map=new T.CanvasTexture(canvas)
  map.name='Rotulación del parasol'
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  m.map=map;m.color.set(0xffffff);m.needsUpdate=true
  const print=()=>{
    paintVisor(c,car.visorAspect,visorText(car.kit),car.kit)
    map.needsUpdate=true
  }
  print()
  car.printVisor=print
  if(document.fonts?.status==='loading')document.fonts.ready.then(()=>{if(car.printVisor===print)print()})
  return ()=>{
    delete car.printVisor
    m.map=null
    map.dispose()
  }
}
