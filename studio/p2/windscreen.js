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
export function fitVisor(car,player=false){
  const printed=visorEnabled(car.kit)
  if(!printed&&!player)return
  const strip=car.body.getObjectByName('Banda solar')
  if(!strip)return
  const name=printed?'Parasol':'Lámina solar'
  const m=new T.MeshStandardMaterial({name,color:visorColors.visorBand,roughness:.17,
    metalness:.055,transparent:true,depthWrite:false,side:T.DoubleSide})
  m.forceSinglePass=true
  strip.material=car.materials[name]=m
  // Some roadsters already have a full-height pane underneath the lettering.
  const wind=car.body.getObjectByName('Parabrisas')
  const overGlass=wind&&new T.Box3().setFromBufferAttribute(wind.geometry.attributes.position).max.y>
    new T.Box3().setFromBufferAttribute(strip.geometry.attributes.position).max.y-.012
  if(overGlass)strip.renderOrder=1
  // The split windshield and its tint share the same exterior specular lobe.
  // Read the active pane at draw time so Cine, parking and live tint edits agree.
  const pane=()=>car.activeGlass??car.parkedGlass??car.materials.Cristal
  m.customProgramCacheKey=()=>overGlass?'solar-overlay':'solar-laminate'
  m.onBeforeCompile=shader=>{
    shader.uniforms.uPaneOpacity={get value(){return pane().opacity}}
    shader.uniforms.uPaneTint={get value(){return pane().color}}
    shader.vertexShader='varying float vBand;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvBand=uv.y;')
    shader.fragmentShader='varying float vBand; uniform float uPaneOpacity; uniform vec3 uPaneTint;\n'+
      shader.fragmentShader.replace('#include <map_fragment>',`
        float ink=0.;
        #ifdef USE_MAP
          vec4 printColor=texture2D(map,vMapUv);
          ink=smoothstep(.35,.98,printColor.a);
          diffuseColor.rgb=printColor.rgb;
        #endif
        float edge=smoothstep(.0,.28,vBand);
        float dye=edge*(.43+.46*smoothstep(.08,.81,vBand));
        float density=${overGlass?'dye': 'mix(uPaneOpacity,1.,dye)'};
        diffuseColor.a=mix(density,1.,ink);
        diffuseColor.rgb=mix(uPaneTint,diffuseColor.rgb,max(ink,edge*.76+.22*dye));
      `).replace('#include <opaque_fragment>',`
        outgoingLight=mix(outgoingLight,diffuseColor.rgb,.84*ink);
        #include <opaque_fragment>
      `)
  }
  if(!printed)return
  const {position:p,uv}=strip.geometry.attributes
  let mid=0
  while(uv.getX(mid)<.499)mid++
  const a=new T.Vector3().fromBufferAttribute(p,mid)
  const b=new T.Vector3().fromBufferAttribute(p,p.count-1-mid)
  const width=p.getX(p.count-1)-p.getX(0)
  car.visorAspect=width/Math.max(.04,Math.abs(b.y-a.y)+.34*Math.abs(b.z-a.z))
}

export function paintVisor(c,aspect,lines,kit,laminated=false){
  const {visorBand,visorInk,visorAccent,visorBadge}=visorSettings(kit)
  const {width:w,height:h}=c.canvas
  // Encode the ink mask in alpha without allocating a second texture.
  if(laminated){c.clearRect(0,0,w,h);c.globalAlpha=.35}
  c.fillStyle=visorBand
  c.fillRect(0,0,w,h)
  if(laminated)c.globalAlpha=1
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
  c.translate((w+badge)/2,h*.46)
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
  c.scale(sx*.84,sy*.84)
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
    paintVisor(c,car.visorAspect,visorText(car.kit),car.kit,true)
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
