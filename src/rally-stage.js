// Route identity survives width changes and the playground's "basic" preset.
// Weather alone never changes the rules of a sealed circuit.
export const OFF_COURSE_LIMIT=3;
export const RECOVERY_SECONDS=3;
export const CRASH_SECONDS=10;
export const SETTLE_SECONDS=.45;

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
  if(id==='world-sahara')return 'sand';
  if(id==='world-norway')return 'snow';
  if(id==='world-reunion')return 'mud';
  return null;
}

export function venueId(config){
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

// A countdown in simulation time. Pause, backgrounding and dropped frames
// never consume the driver's remaining time.
export function updateStageNotice(node,drive,playing){
  const stage=drive?.rally;
  const penalty=stage?.penaltyLeft>0, warning=stage?.offTime>0;
  if(!playing||(!penalty&&!warning)){
    if(!node.hidden)node.hidden=true;
    return;
  }
  node.hidden=false;
  const overturned=stage.crashTime>0;
  const limit=penalty?RECOVERY_SECONDS:overturned?CRASH_SECONDS:OFF_COURSE_LIMIT;
  const outsideLeft=OFF_COURSE_LIMIT-stage.offTime;
  const left=penalty?stage.penaltyLeft:Math.max(0,overturned?limit-stage.crashTime:outsideLeft);
  const mode=penalty?'penalty':stage.sink?'water':overturned?'roll':'outside';
  if(node.dataset.mode!==mode){
    node.dataset.mode=mode;
    node.querySelector('strong').textContent=penalty?'Penalización +'+RECOVERY_SECONDS+' s':stage.sink?'¡Al agua!':overturned?'¡Accidente!':'Vuelve a la pista';
    node.querySelector('small').textContent=penalty?'Salida automática':overturned?'Rescate al detenerse · Máx.':stage.sink?'Rescate automático':'Regresa antes de que se agote el tiempo';
  }
  const number=node.querySelector('b');
  const text=(Math.ceil(left*10-1e-8)/10).toFixed(1).replace('.',',')+' s';
  if(number.textContent!==text)number.textContent=text;
  node.style.setProperty('--remaining',String(left/limit));
}
