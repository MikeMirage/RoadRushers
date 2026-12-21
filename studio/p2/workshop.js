import {skins,drawLivery} from './liveries.js'
import {validateKit,options,findSkin,palette,installation,confirmInstallation,studioSlot,readKit} from './fitment.js'

import {teamName} from '../../src/team-liveries.js'
import {visorFields,visorExtras,visorEnabled,visorModes,visorSettings,visorText} from './windscreen.js'
import {inkColor,inscription} from './sidewall.js'
import {plateInput,plateColors} from './plate.js'
import {flameSwatches,allowsPart} from './power.js'

const $=id=>document.getElementById(id)
const groups={
  Exterior:['bodykit','wing','neon','plateStyle','visorMode'],
  Ruedas:['rims','brakes','tires','lettering'],
  Motor:['engine','turbo','exhaust','flame']
}
function groupsFor(id){
  if(allowsPart(id,'engine'))return groups
  return {Exterior:groups.Exterior,Ruedas:groups.Ruedas,Escape:groups.Motor.filter(k=>allowsPart(id,k))}
}
const titles={visorMode:'Parasol',plateStyle:'Matrícula',lettering:'Letras',flame:'Fuego',bodykit:'Carrocería',wing:'Alerón',neon:'Neones',rims:'Llantas',brakes:'Frenos',tires:'Neumáticos',engine:'Motor',turbo:'Turbo',exhaust:'Escape'}
const signs={
  visorMode:'M2 18 5 6q7-2 14 0l3 12q-10-2-20 0ZM4 10q8-2 16 0M9 8l1-2m2 2 1-2',
  lettering:'M3 13a9 9 0 0 1 18 0m-17 5 2-7 2 7m-3-2h2m5-5v7h2a1.75 1.75 0 0 0 0-3.5H12h2a1.75 1.75 0 0 0 0-3.5zm9 0q-4 0-4 3.5t4 3.5',
  plateStyle:'M2 6h20v12H2zM5 6v12m3-8 1-1v6m3-6h3l-3 6m5-6h2v6h-2z',
  flame:'M12 2q6 4 4 10l4-4c3 9-2 14-8 14S1 17 5 10l2 4Q7 8 12 2ZM10 21q-2-4 2-7 5 5 1 7',
  wing:'M2 7l2 4h16l2-4H2ZM8 11v6m8-6v6M4 18h16',
  rims:'M12 2a10 10 0 1 1-.1 0M12 5v7l-7 2m7-2 7 2m-7-2-4 6m4-6 4 6m-6-6a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
  tires:'M12 2a10 10 0 1 1-.1 0M12 6a6 6 0 1 1-.1 0M8 3l1 2m6-2-1 2m5 5 2-1M3 15l2-1m14 1 2 1M3 8l2 1M9 19l-1 2m7-2 1 2',
  brakes:'M12 2a10 10 0 1 0 9.8 12M9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0m5-10 1 5 2 3 5 1a10 10 0 0 0-8-9M6 11h.5M11 6h.5M15 17h.5M9 17h.5',
  bodykit:'M2 11l4-5h12l4 5v6H2v-6Zm0 0h20m-19 2 4 1m14-1-4 1m-7 1h4M2 20h20',
  neon:'M2 15l5-9h10l5 9H2Zm3-5h14M3 19h18M1 22h22',
  engine:'M2 10v8m0-4h3m0-5h3l2-3h5l2 4h3v7h-3l-2 2H8l-3-3V9ZM9 3h7M12 3v3M12 9l-2 4h4l-2 3',
  turbo:'M21 21h-9A9.5 9.5 0 1 1 21 9h-5m5 12v-6h-6m-3-8a5 5 0 1 0 .1 0M12 7v5l-4 2m4-2 4 2',
  exhaust:'M3 8h11l7 2v8H10L3 15Zm14 1c-4 0-4 9 0 9s5-9 0-9ZM2 5l6-2m9 3 3-2'
}
const glyph=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+signs[k]+'"/></svg>'
const builds={
  'Rally':{lettering:1,flame:0,wing:2,rims:1,brakes:1,tires:3,bodykit:2,engine:1,turbo:1,exhaust:1,neon:0},
  'Noche':{lettering:2,flame:2,wing:1,rims:3,brakes:2,tires:1,bodykit:1,engine:2,turbo:2,exhaust:2,neon:2},
  'Circuito':{lettering:3,flame:1,wing:3,rims:2,brakes:3,tires:2,bodykit:3,engine:2,turbo:3,exhaust:3,neon:1}
}
const kitKeys=Object.keys(builds.Rally)
const fields=['skin','plate','label',...visorFields,...Object.keys(options)]
const same=(a,b)=>fields.every(k=>a[k]===b[k])
const swatches=['transparent','#3ddfff','#fe418c','#a2fd4b','#ffb11a','#ae74ff','linear-gradient(110deg,#ff4182,#9862ff,#37eafc,#b1ff2a)']
function marker(key,i,accent){
  const color=key==='flame'?flameSwatches[i]:key==='neon'?swatches[i]:key==='plateStyle'?plateColors[i]:null
  if(color)return '<i style="background:'+color+'"></i>'
  if(key==='visorMode')return ''
  if(key==='lettering')return '<strong data-ink="'+i+'" style="color:'+(inkColor(i,accent)||'#848899')+'">'+(i?'GT':'–')+'</strong>'
  return '<b>0'+i+'</b>'
}

export function createShop({model,notify,edit,focus,rev,style,draw,team}){
  let mode='skins',key='bodykit'
  let collection='racing',previousModel='',previousSkin=''
  const rack=$('rack'),modes=$('workModes')
  function updatePit(valid=true){
    const {kit,opt}=model()
    const saved=readKit(opt.id),picked=same(kit,saved)
    const fresh=!picked&&installation(studioSlot(opt.id),opt.id,saved,kit,key).piece
    $('applyKit').textContent=valid?(picked?'Equipado':fresh?'Instalar gratis':'Equipar'):'6 caracteres'
    $('applyKit').disabled=!valid||picked
    $('trackKit').disabled=!valid
    $('undoKit').disabled=valid&&picked
  }
  function face(part){
    const id=model().opt.id
    if(!allowsPart(id,part))part='exhaust'
    if(!Object.values(groupsFor(id)).some(list=>list.includes(part)))return
    key=part
    show('tune');rack.scrollTop=0;focus(key)
    if(key==='flame'&&model().kit.exhaust)rev()
  }
  function show(next=mode){
    if(!allowsPart(model().opt.id,key))key='exhaust'
    const changed=next!==mode
    if(team.active)team.stop()
    if($('markText')?.getAttribute('aria-invalid')==='true')model().printPlate()
    mode=next
    for(const b of modes.children)b.setAttribute('aria-pressed',b.dataset.pane===mode)
    $('custom').hidden=mode==='studio'||mode==='team'
    $('team').hidden=mode!=='team'
    $('engineering').hidden=mode!=='studio'
    if(mode==='studio')return
    if(mode==='team')return team.show()
    const old=rack.scrollTop
    const car=model(),{opt,skin,kit}=car
    if(opt.id!==previousModel||previousSkin!==kit.skin){
      if(skin)collection=skin.collection==='racing'?'racing':'art'
      previousModel=opt.id;previousSkin=kit.skin
    }
    if(mode==='skins'){
      const rows=skins[opt.id],sport=rows.filter(s=>s.collection==='racing')
      const art=rows.filter(s=>s.collection!=='racing')
      if(!sport.length)collection='art'
      rack.innerHTML='<div class="collections">'+[['racing','Competición',sport],['art','Ilustradas',art]].map(([id,name,list])=>
        '<button data-collection="'+id+'" aria-pressed="'+(collection===id)+'">'+name+' <span>'+list.length+'</span></button>').join('')+
        '</div><div class="rackTitle"><h3>'+ (skin?.name||'Diseño de serie')+'</h3><button data-skin="" aria-pressed="'+!skin+'">De serie</button></div><div id="decals"></div>'
      for(const row of collection==='racing'?sport:art){
        const b=document.createElement('button')
        b.dataset.skin=row.id
        b.setAttribute('aria-pressed',row.id===kit.skin)
        b.style.setProperty('--ink',row.paint)
        b.innerHTML='<canvas width="256" height="256"></canvas><small>'+row.number+'</small><span>'+row.name+'</span>'
        drawLivery(b.querySelector('canvas').getContext('2d'),row,'badge')
        $('decals').append(b)
      }
    }else{
      const groups=groupsFor(opt.id)
      const group=Object.keys(groups).find(k=>groups[k].includes(key))
      const tier=kit[key]
      const groupBar=Object.entries(groups).map(([name,items])=>'<button data-group="'+name+'" aria-pressed="'+(name===group)+'">'+name+'</button>').join('')
      const choices=groups[group].map(k=>'<button data-piece="'+k+'" aria-pressed="'+(key===k)+'">'+glyph(k)+titles[k]+'</button>').join('')
      const visor=key==='visorMode'
      const list=(visor?visorModes:options[key]).map((name,i)=>'<button data-fix="'+i+'" aria-pressed="'+(i===tier)+'">'+marker(key,i,skin?.accent||opt.accent)+'<span>'+name+'</span></button>').join('')
      const presets=Object.entries(builds).map(([name,pack])=>'<button data-build="'+name+'" aria-pressed="'+kitKeys.every(k=>!allowsPart(opt.id,k)||pack[k]===kit[k])+'">'+name+'</button>').join('')
      const plate=key==='plateStyle',letter=key==='lettering',fire=key==='flame'
      const field=plate||letter&&tier?
        '<label class="customText">'+(plate?'Matrícula':'Flanco')+'<input id="markText" type="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" maxlength="'+(plate?6:12)+'" placeholder="'+(plate?'ABC123':'De serie')+'"><output id="remaining"></output></label>':''
      const help=fire&&!kit.exhaust?'<p class="hint">Elige un color para montar el escape de titanio y probarlo.</p>':''
      const controls='<div class="rpm"><button id="rev">Dar gas</button><button data-build="stock">Quitar piezas</button></div>'
      const names=visor?'<div class="visor-edit">'+
        [['visorPilot','Piloto',1],['visorTeam','Escudería',2]].filter(([,label,flag])=>tier&flag).map(([k,label])=>
          '<label class="customText">'+label+'<input data-visor="'+k+'" type="text" maxlength="20" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done"></label>').join('')+
        visorExtras(kit,'data-visor-style')+'<p>Deja el campo vacío para usar el nombre del perfil.</p></div>':''
      rack.innerHTML='<div class="family">'+groupBar+'</div><div class="pieces'+(group==='Exterior'?' exterior':'')+'">'+choices+'</div>'+
        field+help+(fire?controls:'')+'<div class="variants'+(fire?' flames':visor?' visor-options':'')+'">'+list+'</div>'+
        names+(fire?'':controls)+'<small>KITS COMPLETOS</small><div class="bundles">'+presets+'</div><p>Las piezas cambian el aspecto. Todos compiten en igualdad de condiciones.</p>'
      if(names){
        for(const field of rack.querySelectorAll('[data-visor-style]')){
          field.oninput=()=>{
            const next={...kit,[field.dataset.visorStyle]:field.value}
            if(visorEnabled(next)!==visorEnabled(kit)){edit(next);return}
            Object.assign(kit,visorSettings(next))
            car.printVisor?.();updatePit();draw()
          }
        }
        const fromProfile=visorText({visorMode:3})
        for(const input of rack.querySelectorAll('[data-visor]')){
          const k=input.dataset.visor
          input.value=kit[k]
          input.placeholder=fromProfile[k==='visorPilot'?0:1]
          input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)input.blur()}
          input.oninput=()=>{
            kit[k]=teamName(input.value)
            car.printVisor?.()
            updatePit();draw()
          }
          input.onblur=()=>{input.value=kit[k]}
        }
      }
      if(field){
        const box=$('markText'),count=$('remaining')
        box.value=plate?kit.plate:kit.label
        const counter=()=>{count.textContent=box.value.length+' / '+box.maxLength}
        counter()
        box.onfocus=()=>box.select()
        box.onkeydown=e=>{if(e.key==='Enter')box.blur()}
        box.oninput=()=>{
          const value=plate?plateInput(box.value):inscription(box.value)+(box.value.endsWith(' ')&&box.value.length<12?' ':'')
          if(box.value!==value)box.value=value
          counter()
          const valid=!plate||value.length===6
          if(plate){
            if(valid)kit.plate=value
            car.printPlate(value)
          }else{
            kit.label=inscription(value)
            car.printTires()
          }
          box.setAttribute('aria-invalid',!valid)
          updatePit(valid);draw()
        }
      }
    }
    rack.scrollTop=changed?0:old
    updatePit()
  }

  modes.onclick=e=>{
    const b=e.target.closest('[data-pane]')
    if(!b)return
    show(b.dataset.pane)
    if(mode!=='studio'&&mode!=='team')focus(mode==='skins'?'hero':key)
    if(mode==='studio'&&$('stage').dataset.fromTeam)focus('hero')
    $('stage').dataset.fromTeam=mode==='team'?'1':''
  }
  rack.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const {opt,kit}=model(),d=b.dataset
    if(d.collection){
      collection=d.collection
      show();rack.scrollTop=0
    }else if('skin' in d){
      if(kit.skin===d.skin)return
      const next=validateKit(opt.id,{...kit,skin:d.skin})
      edit(next,palette(opt.id,next))
    }else if(d.group||d.piece){
      face(d.piece||groupsFor(opt.id)[d.group]?.[0])
    }else if('fix' in d){
      const n=Number(d.fix)
      const mount=key==='flame'&&!kit.exhaust
      if(n!==kit[key]||mount)edit({...kit,[key]:n,...(mount?{exhaust:1}:{})})
      if(key==='engine'||key==='turbo'||key==='exhaust'||key==='flame')rev()
    }else if(d.build){
      const next=validateKit(opt.id,{skin:kit.skin,plate:kit.plate,plateStyle:kit.plateStyle,label:kit.label,...visorSettings(kit),...builds[d.build]})
      edit(next);rack.scrollTop=0;focus('hero')
    }else if(b.id==='rev')rev()
  }
  $('undoKit').onclick=()=>{
    const {opt}=model(),next=readKit(opt.id)
    edit(next,palette(opt.id,next))
  }
  $('applyKit').onclick=()=>{
    const {opt,kit}=model()
    const previous=readKit(opt.id)
    const modeKey=mode==='tune'?key:'hero'
    const receipt=confirmInstallation(studioSlot(opt.id),opt.id,previous,kit,modeKey)
    if(!receipt.saved)return notify('Este navegador no permite guardar. Usa Exportar JSON.')
    show()
    const settled=completed=>{
      updatePit()
      if(completed)notify('Equipado en '+opt.name)
    }
    if(receipt.piece&&team.fit(previous,kit,modeKey,receipt.piece,settled)){
      $('applyKit').textContent='Instalando…'
      $('applyKit').disabled=true
    }else settled(true)
  }
  $('trackKit').onclick=()=>{
    const {opt,kit}=model()
    const source=location.pathname
    const test=new URL(source.includes('/studio/p2/')?'../atlas/conducir.html':'./conducir.html',location.href)
    test.search=new URLSearchParams({tipo:'sahara',v:'b',ver:'motor',coche:opt.id,taller:JSON.stringify(kit),panel:mode,pieza:mode==='tune'?key:'',estilo:style(),regreso:source.endsWith('coches.html')?'coches':'index'})
    location.href=test.href
  }
  return {show,face,get piece(){return key},get mode(){return mode}}
}
