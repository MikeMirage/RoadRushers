import {drivePanel} from './testroad.js'
import {schemes} from './surface.js'
import {animeDefaults} from './anime.js'

const path={
  drive:'M4 17a9 9 0 1 1 16 0l-2 3H6l-2-3ZM12 15l5-7M8 10l-1-1m5-2V5m6 8h2M4 13h2',
  save:'M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM7 3v6h9V3M7 21v-7h10v7',
  undo:'M3 4v6h6M3 10a9 9 0 1 1 2 9',
  camera:'M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  compare:'M9 4H4v16h5M15 4h5v16h-5M12 2v20M6 7v10M18 7v10',
  expand:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
  shrink:'M3 9h6V3M15 3v6h6M21 15h-6v6M9 21v-6H3',
  rotate:'M7 8H3V4M3 8a9 9 0 1 1 1 10M8 12h8m-2-2 2 2-2 2',
  minus:'M5 12h14',plus:'M5 12h14M12 5v14',close:'M5 5l14 14M19 5 5 19',
  split:'M8 7l-5 5 5 5M16 7l5 5-5 5',
  paint:'M12 2C10 5 5 10 5 14a7 7 0 0 0 14 0c0-4-5-9-7-12ZM8 14c0 2 1 3 3 4',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  spring:'M6 2h12M6 22h12M12 2v3L6 7l12 3-12 4 12 3-6 2v3',
  impact:'m14 2-9 12h6l-1 8 10-13h-7l1-7ZM4 4l2 2M18 18l2 2',
  download:'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',upload:'M12 15V3m-5 5 5-5 5 5M3 16v5h18v-5',
  target:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5M11 12h2',
  trash:'M4 6h16m-4 0V3H8v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  brake:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 8v5m0 3v.1'
}
export const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path[name]}"/></svg>`
export function putIcons(){
  for(const e of document.querySelectorAll('[data-icon]'))e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon))
}

const f={label:'Satinado',roughness:51,metal:7,coat:9,flakes:0}
export const paints={
  soft:{label:'Mate',roughness:88,metal:0,coat:0,flakes:0},
  satin:f,
  shine:{label:'Brillo',roughness:21,metal:26,coat:86,flakes:21},
  alloy:{label:'Metal',roughness:24,metal:87,coat:43,flakes:60}
}
export const zones={front:{label:'Frente'},side:{label:'Lado'},back:{label:'Cola'},point:{label:'Punto'}}
const unlabeled=({label,...values})=>values
const fields={
  roughness:['Rugosidad',4,100],metal:['Metalizado'],coat:['Barniz'],flakes:['Partículas de pintura'],alloy:['Metal de las llantas'],
  tint:['Opacidad',15,100],gleam:['Reflejo'],
  sun:['Dirección',0,360,'°'],power:['Intensidad',0,160],sky:['Luz ambiente',0,140],shadow:['Sombra proyectada'],
  celStrength:['Mezcla'],bands:['Tonos',2,7,''],vertical:['Luz vertical'],ink:['Tinta exterior'],
  rimSize:['Grosor',1,100],rimHard:['Dureza'],rimTurn:['Dirección del filo',0,360,'°'],animeGain:['Intensidad anime',0,140],
  limb:['Intensidad del contorno',0,160],rimPower:['Contraluz',0,160],reflections:['Reflejos del estudio',0,180],
  intensity:['Potencia de los faros',0,250],glow:['Halo luminoso'],tilt:['Desenfoque del entorno'],motes:['Polvo en los haces'],
  speed:['Velocidad',0,180,' km/h'],steer:['Dirección',-29,29,'°'],height:['Altura',-5,18,' cm'],
  spring:['Rigidez'],damping:['Amortiguación'],damage:['Abolladura'],area:['Radio del impacto',30,200,' cm'],
  crack:['Grietas en cristales'],dust:['Barro y polvo'],detach:['Piezas sueltas']
}
const colors={
  paint:'Carrocería',accent:'Franjas',rim:'Llantas',glass:'Color del cristal',beam:'Color de los faros',
  rimPink:'Filo de luz',rimBlue:'Luz de sombra',key:'Luz principal',edge:'Color del contorno',floor:'Fondo'
}
const switches={cel:'Sombreado anime',anime:'Rim light anime',lights:'Faros',brakes:'Frenos',blink:'Intermitentes',sweep:'Reflejo en movimiento',idle:'Motor al ralentí',bumps:'Carretera irregular',popup:'Faros escamoteables',highBeam:'Luces largas',fogLamps:'Antinieblas'}
const rigValues=({label,rim,...other})=>({...other,rimPower:rim,limb:rim===34?12:Math.round(rim*.91)})
export const pristine={damage:0,area:112,crack:0,dust:0,detach:0,zone:'front',hitX:0,hitY:0,hitZ:0,hitPane:-1,hitU:.5,hitV:.5}
const baseFloor=({id})=>({apex:'#7d606e',stratos:'#725568',velo:'#735664',raptor:'#7c5f6c','c7-sport':'#705567',s15:'#69576b',c992:'#57566b'})[id]
export function defaultState(car){
  const c=car.opt
  return {
    ...animeDefaults,
    ...unlabeled(f),...rigValues(schemes.photo),...pristine,
    paint:c.paint,accent:c.accent,rim:c.rim,alloy:34,glass:'#'+car.materials.Cristal.color.getHexString(),
    floor:baseFloor(c)??'#5c566d',beam:'#ffef9c',tint:100,gleam:23,shadow:98,lights:true,intensity:96,glow:58,tilt:64,motes:68,
    ...(c.shell?{beam:c.square?'#fff5cb':'#d6eeff',intensity:64,glow:22,metal:14,roughness:38,coat:47,flakes:13,alloy:41,gleam:16}:{}),
    ...(c.id==='c992'?{beam:'#d6edff',glow:13,intensity:61,metal:18,roughness:39,coat:43,flakes:14,alloy:37,gleam:15}:{}),
    ...(c.id==='s15'?{beam:'#d8ebff',glow:24,intensity:69,metal:15,roughness:37,coat:54,flakes:13,alloy:32}:{}),
    ...(c.poster?{beam:'#fff1bc',intensity:73,glow:25,coat:54,roughness:35}:{}),
    ...(c.poster&&c.popup&&!c.covers?{highBeam:false}:{}),...(c.id==='cuneo'?{fogLamps:false}:{}),
    brakes:false,blink:false,popup:c.id!=='testa',sweep:false,speed:0,steer:0,height:0,spring:42,damping:52,idle:false,bumps:false
  }
}

export function checked(values,base){
  const result={...base}
  for(const [key,val] of Object.entries(base)){
    const v=values?.[key]
    if(key in fields){
      const [,min=0,max=100]=fields[key]
      if(Number.isFinite(v))result[key]=Math.max(min,Math.min(max,Math.round(v)))
    }else if(key in colors){
      if(typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v))result[key]=v
    }else if(key==='zone'){
      if(Object.hasOwn(zones,v))result.zone=v
    }else if(key==='hitPane'){
      if(Number.isInteger(v)&&v>=-1&&v<20)result[key]=v
    }else if(key==='hitU'||key==='hitV'){
      if(Number.isFinite(v)&&v>=0&&v<=1)result[key]=v
    }else if(key.startsWith('hit')){
      if(Number.isFinite(v)&&Math.abs(v)<4)result[key]=v
    }else if(typeof val==='boolean'&&typeof v==='boolean')result[key]=v
  }
  return result
}

const heading=(name,content)=>`<section class="group"><h2>${name}</h2>${content}</section>`
const row=items=>'<div class="row">'+items+'</div>'
const btn=(name,label,i)=>`<button type="button" data-do="${name}">${icon(i)}${label}</button>`
const toggle=key=>`<label class="toggle">${switches[key]}<input type="checkbox" role="switch" data-key="${key}"></label>`
const chip=(key,box=false)=>`<label class="chip"><span>${colors[key]}</span><input type="color" data-key="${key}" aria-label="${colors[key]}">${box?'<i data-hex="'+key+'"></i>':''}</label>`
const range=key=>{
  const [label,min=0,max=100]=fields[key]
  return `<label class="range"><span class="label">${label}<output for="set-${key}"></output></span><input type="range" id="set-${key}" data-key="${key}" min="${min}" max="${max}" aria-label="${label}"></label>`
}
const knobs=(...list)=>list.map(id=>fields[id]?range(id):colors[id]?chip(id):toggle(id)).join('')
const sets={scheme:schemes,finish:paints,zone:zones}
function choices(kind){
  return '<div class="choices">'+Object.entries(sets[kind]).map(([k,v])=>
    `<button type="button" data-set="${kind}" value="${k}" aria-pressed="false">${v.label}</button>`
  ).join('')+'</div>'
}
const layout={
  finish:()=>heading('Colores','<div class="colors">'+['paint','accent','rim'].map(k=>chip(k,true)).join('')+'</div>')+
    heading('Acabado',choices('finish')+knobs('roughness','metal','coat','flakes','alloy'))+
    heading('Lunas y cristales',knobs('glass','tint','gleam','sweep')),
  drive:()=>drivePanel()+heading('Suspensión',knobs('spring','damping','height','bumps')),
  light:car=>heading('Anime',toggle('cel')+toggle('anime')+'<div id="celParams">'+knobs('vertical','bands','celStrength','ink')+'</div>'+'<div id="animeParams">'+knobs('rimPink','rimBlue','rimSize','rimHard','animeGain','rimTurn')+'</div>')+heading('Ambiente',choices('scheme')+knobs('floor','key','sun','power','sky','shadow'))+
    heading('Perfil y reflejos',knobs('edge','limb','rimPower','reflections'))+
    heading('Taller',knobs('tilt','motes'))+
    heading('Ópticas',knobs('lights')+(car.flaps.length?toggle('popup'):'')+
      (car.opt.poster&&car.opt.popup&&!car.opt.covers?toggle('highBeam'):'')+(car.opt.id==='cuneo'?toggle('fogLamps'):'')+knobs('beam','intensity','glow','blink','brakes')),
  ride:()=>heading('Banco de pruebas',knobs('idle','speed','steer')+row(btn('brake','Frenazo','brake')+btn('bump','Bache','spring')))+
    heading('Suspensión',knobs('height','spring','damping','bumps')+'<small>Mueve la dirección con las ruedas en marcha para ver la transferencia de peso.</small>'),
  hit:()=>heading('Impacto',choices('zone')+'<small>Pulsa Punto y toca la carrocería o un cristal para dirigir el impacto.</small>'+
    row(btn('impact','Golpear','impact')+btn('repair','Reparar','undo'))+knobs('damage','area','detach'))+
    heading('Superficies',knobs('crack','dust'))
}
function getSet(b,option){
  const type=b.dataset.set, value=b.value,record=sets[type][value]
  return type==='scheme'?{...rigValues(record),floor:value==='photo'?baseFloor(option):record.floor}:type==='zone'?{zone:value}:unlabeled(record)
}
export function inspector({state,car,change,trigger}){
  const panel=document.getElementById('controls'),tabs=document.getElementById('sections')
  let active='finish'
  function sync(){
    const s=state()
    const cel=panel.querySelector("#celParams");if(cel)cel.hidden=!s.cel
    const anime=panel.querySelector("#animeParams");if(anime)anime.hidden=!s.anime
    for(const field of panel.querySelectorAll('[data-key]')){
      const k=field.dataset.key
      if(field.type==='checkbox'){field.checked=s[k];continue}
      if(field.value!==String(s[k]))field.value=s[k]
      if(field.type==='range'){
        const [,min=0,max=100,suffix=' %']=fields[k]
        field.style.setProperty('--fill',((s[k]-min)/(max-min)*100)+'%')
        const label=(k==='detach')?Math.round(car().loose.length*s[k]/100)+' / '+car().loose.length:s[k]+suffix
        field.parentElement.querySelector('output').textContent=label
        field.setAttribute('aria-valuetext',label)
      }else{
        const t=field.parentElement.querySelector('[data-hex]')
        if(t)t.textContent=s[k]
      }
    }
    for(const b of panel.querySelectorAll('[data-set]')){
      b.setAttribute('aria-pressed',Object.entries(getSet(b,car().opt)).every(([k,v])=>s[k]===v))
    }
  }
  function render(section=active){
    active=section
    for(const b of tabs.children)b.setAttribute('aria-pressed',b.dataset.tab===active)
    panel.innerHTML=layout[active](car());panel.scrollTop=0;sync()
  }
  panel.addEventListener('input',({target:b})=>{
    const key=b.dataset.key
    if(!key)return
    const value=b.type==='range'?b.valueAsNumber:b.type==='checkbox'?b.checked:b.value
    change({[key]:value})
  })
  tabs.addEventListener('click',e=>{
    const b=e.target.closest('[data-tab]')
    if(!b)return
    if(b.dataset.tab==='drive'){trigger('drive');return}
    trigger('cancel');render(b.dataset.tab)
  })
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b||b.closest('.driveBench'))return
    if(b.dataset.do)trigger(b.dataset.do)
    else if(b.value==='point')trigger('target')
    else{trigger('cancel');change(getSet(b,car().opt))}
  })
  return {render,sync}
}

