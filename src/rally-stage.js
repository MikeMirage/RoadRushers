// Route identity survives width changes and the playground's "basic" preset.
// Weather alone never changes the rules of a sealed circuit.
export const OFF_COURSE_LIMIT=3;
export const REVIVE_SECONDS=1;
export const CRASH_SECONDS=10;
export const WATER_SECONDS=3;
export const HOLD_SECONDS=2;
export const SETTLE_SECONDS=.45;

let reducedMotion;

// Three short pulses, starting and ending visible. Pause and replay use simulation time.
export function reviveHidden(left){
  if(!(left>0))return false;
  reducedMotion??=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  if(reducedMotion?.matches)return false;
  const phase=(1-left/REVIVE_SECONDS)*3%1;
  return phase>=.36&&phase<.64;
}

// An overturned car can bounce again after first contact. Require continuous
// rest before releasing it, or end the entire incident at the safety timeout.
export function crashRecovery(car,dt){
  const s=car.rally,roll=s.roll;
  const falling=!s.sink&&!car.grounded&&car.airTime>.28&&car.y-car.road.y>1.25;
  if(!roll&&!falling&&!s.crashTime)return false;
  s.crashTime=(s.crashTime||0)+dt;
  const quiet=roll
    ?roll.gap<.045&&Math.abs(roll.vy)<.6&&(roll.spinRate??Math.abs(roll.omega))<.45&&car.speed<.75
    :car.grounded;
  s.stillTime=quiet?(s.stillTime||0)+dt:0;
  return s.crashTime>=CRASH_SECONDS-1e-9||s.stillTime>=SETTLE_SECONDS-1e-9;
}

export function stageType(config){
  const id=venueId(config);
  if(id==='sweden-skog'||id==='fuji'||id==='brasil'||id==='mallorca'||id==='iceland')return 'forest';
  if(id==='world-sahara')return 'sand';
  if(id==='world-norway')return 'snow';
  if(id==='world-reunion')return 'mud';
  return null;
}

// The Sahara's on-road physics use the asphalt table and the loose tyre
// compound. Only the mixed rally stages use this substitution. The separate
// legacy mud study (Reunion) keeps its original off-road recovery physics.
export function rallyDrivingSurface(type,id){
  return type==='forest'&&(id==='dirt'||id==='gravel'||id==='mud')?'asphalt':id;
}

// Never pair an older ghost with a faster surface or clear its saved lap.
export function rallyTimingRevision(circuit,type,override,homologated){
  if(homologated)return 1;
  if(type==='snow')return 2;
  const changed=id=>rallyDrivingSurface(type,id)!==id;
  if(override!=='track')return changed(override)?2:1;
  const {config,layout}=circuit;
  return changed(config.surface)||config.zones?.some(z=>changed(z.surface))||
    layout?.sections.some(s=>changed(s.spec.surface))?2:1;
}

export function venueId(config){
  if(config?.mallorca||config?.raceBaseConfig?.mallorca)return 'mallorca';
  if(config?.iceland||config?.raceBaseConfig?.iceland)return 'iceland';
  if(config?.brasil||config?.raceBaseConfig?.brasil)return 'brasil';
  if(config?.japan||config?.raceBaseConfig?.japan)return 'fuji';
  if(config?.sweden||config?.raceBaseConfig?.sweden)return 'sweden-skog';
  if(config?.nord||config?.raceBaseConfig?.nord||config?.nordLoop||config?.raceBaseConfig?.nordLoop)return 'world-norway';
  if(config?.saharaRoute||config?.raceBaseConfig?.saharaRoute)return 'world-sahara';
  const theme=config?.editorEnvironment?.theme||config?.raceBaseConfig?.editorEnvironment?.theme;
  return theme?'world-'+theme:(config?.raceBaseId||config?.id);
}

export function smoothStep(a,b,n){
  const t=Math.max(0,Math.min(1,(n-a)/(b-a)));
  return t*t*(3-2*t);
}

// Distance measured from the nominal edge, in metres. Both tyres and mesh
// use this profile, including on climbs. No abrupt step or procedural kick.
export function bankHeight(type,d,m){
  const snow=type==='snow';
  // Soft compacted bed. Reference height is the loose, undisturbed ground.
  const cut=snow?.14:type==='mud'?.085:.105;
  if(d<=-2.15)return -cut;
  const bed=cut*(smoothStep(-2.15,1.25,d)-1);
  const wave=.5+.24*Math.sin(m*.48+d*.93)+.17*Math.sin(m*1.16-d*.76)+.09*Math.cos(m*.22+d*.71);
  const lip=(snow?.27:type==='sand'?.225:.05)*smoothStep(-.41,1.35,d)*(1-smoothStep(1.65,4.6,d));
  const rise=(snow?.27:type==='mud'?.12:.18)*smoothStep(.1,4.4,d);
  return bed+(rise+lip)*(.53+.75*wave);
}

// A fresh press during a loss of control is required. Fingers already on
// steering or the brake never start a rescue. The drive owns elapsed time.
export function bindRallyRescue(target,getStage){
  let active=null,blockClick=null;
  function clear(){
    if(active&&active.stage.rescueHold===active.hold)active.stage.rescueHold=null;
    active=null;
  }
  function down(e){
    blockClick=null;
    const stage=getStage();
    if(e.button!==0||!stage||!(stage.roll||stage.sink||stage.crashTime>0))return;
    if(active&&active.stage.rescueHold===active.hold)return;
    const hold=stage.rescueHold={elapsed:0};
    const button=e.target.closest?.('button,a');
    active={id:e.pointerId,stage,hold,button};
    e.target.setPointerCapture?.(e.pointerId);
    // HUD buttons still accept taps. Don't also steer with the rescue finger.
    if(!button||button.closest('#touch-steering')){
      e.preventDefault();e.stopPropagation();
    }
  }
  function release(e){
    if(!active||active.id!==e.pointerId)return;
    if(e.type==='pointerup'&&active.button&&active.hold.elapsed>.35)blockClick=active.button;
    clear();
  }
  function click(e){
    if(blockClick?.contains(e.target)&&e.detail){
      e.preventDefault();e.stopPropagation();
    }
    blockClick=null;
  }
  const events={pointerdown:down,pointerup:release,pointercancel:release,lostpointercapture:release,click};
  for(const [name,fn] of Object.entries(events))target.addEventListener(name,fn,true);
  return {clear,dispose(){
    clear();
    for(const [name,fn] of Object.entries(events))target.removeEventListener(name,fn,true);
  }};
}

// The warning and the manual hold read the same fixed-step clocks as the car.
export function updateStageNotice(node,drive,playing){
  const stage=drive?.rally;
  const water=stage?.sink&&!stage.sink.falling;
  const crash=stage?.crashTime>0||stage?.roll;
  const incident=water||crash||stage?.sink;
  if(!playing||(!incident&&!(stage?.offTime>.15))){
    if(!node.hidden)node.hidden=true;
    return;
  }
  let mode='outside',limit=OFF_COURSE_LIMIT,left=limit-stage.offTime;
  if(water){
    mode='water';limit=WATER_SECONDS;left=limit-stage.sink.age;
  }else if(crash){
    mode='roll';limit=CRASH_SECONDS;left=limit-(stage.crashTime||0);
  }else if(stage.sink?.falling){
    // No water countdown until the splash.
    mode='fall';left=limit;
  }
  const hold=stage.rescueHold;
  if(incident&&hold&&HOLD_SECONDS-hold.elapsed<left){
    mode='hold';limit=HOLD_SECONDS;left=limit-hold.elapsed;
  }
  if(node.dataset.mode!==mode){
    node.dataset.mode=mode;
    node.querySelector('strong').textContent=noticeText[mode];
    node.querySelector('small').textContent=incident&&mode!=='hold'?'Mantén para volver':'';
  }
  node.hidden=false;
  left=Math.max(0,left);
  const number=node.querySelector('b');
  const text=mode==='fall'?'':(Math.ceil(left*10-1e-8)/10).toFixed(1).replace('.',',')+' s';
  if(number.textContent!==text)number.textContent=text;
  node.style.setProperty('--remaining',String(mode==='hold'?1-left/limit:left/limit));
}

const noticeText={
  outside:'Vuelve a pista',water:'Al agua',roll:'Accidente',fall:'Caída',
  hold:'Volviendo a pista'
};
