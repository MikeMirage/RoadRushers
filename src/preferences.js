export const PREFERENCES_KEY='roadrushers.preferences.v1';
export const GRAPHICS_PRESETS={
  performance:{name:'Fluidez',maxRatio:1.5,minRatio:1,samples:0,effects:true,shadows:'medium'},
  balanced:{name:'Equilibrado',maxRatio:2,minRatio:1.5,samples:2,effects:true,shadows:'medium'},
  high:{name:'Nitidez',maxRatio:3,minRatio:2,samples:4,effects:true,shadows:'high'},
};
export const DEFAULT_PREFERENCES={quality:'balanced',resolution:'auto',samples:2,motionBlur:null,
  targetFPS:60,effects:true,shadows:'medium',showMinimap:true,showSpeed:true,showStats:false,statsDetailed:false,touchMode:'buttons',sensitivity:1,
  soundEnabled:true,hapticsEnabled:true,masterVolume:.8,musicVolume:.5,engineVolume:.8,effectsVolume:.8,ambientVolume:.6,uiVolume:.55,voiceVolume:.8};
export function normalizePreferences(input={}){
  const p={...DEFAULT_PREFERENCES},choices={quality:Object.keys(GRAPHICS_PRESETS),resolution:['auto','1','1.5','2','native'],
    samples:[0,2,4],
    targetFPS:[60,120],effects:[true,false],shadows:['off','medium','high'],showMinimap:[true,false],showSpeed:[true,false],showStats:[true,false],statsDetailed:[true,false],touchMode:['buttons','trackpad'],sensitivity:[.7,1,1.4]};
  for(const [key,values]of Object.entries(choices))if(values.includes(input?.[key]))p[key]=input[key];
  for(const key of ['soundEnabled','hapticsEnabled'])if(typeof input?.[key]==='boolean')p[key]=input[key];
  for(const key of ['masterVolume','musicVolume','engineVolume','effectsVolume','ambientVolume','uiVolume','voiceVolume'])if(typeof input?.[key]==='number'&&Number.isFinite(input[key]))p[key]=Math.round(Math.max(0,Math.min(1,input[key]))*100)/100;
  // null inherits existing track/weather settings until a global value is chosen.
  if(Number.isFinite(input?.motionBlur))p.motionBlur=Math.round(Math.max(0,Math.min(180,input.motionBlur)));
  return p;
}
export function loadPreferences(storage){
  try{
    const saved=JSON.parse(storage?.getItem(PREFERENCES_KEY)||'null');
    if(saved?.version===4)return normalizePreferences(saved.options);
    if(saved?.version===3||saved?.version===2){
      const p=normalizePreferences(saved.version===3?saved.options:
        {...saved.options,effects:true,shadows:'medium',showStats:true,statsDetailed:false});
      // Saving audio or input also persisted the old 120 Hz graphics defaults.
      // Only migrate that exact preset. A manual choice in v4 stays put.
      if(p.quality==='performance'&&p.resolution==='auto'&&p.samples===0&&p.targetFPS===120&&p.effects&&p.shadows==='medium'){
        return selectGraphicsPreset({...p,targetFPS:60},'balanced');
      }
      return p;
    }
    // v1 stored only compatible touch controls.
    return normalizePreferences({touchMode:saved?.options?.touchMode,sensitivity:saved?.options?.sensitivity});
  }catch{return {...DEFAULT_PREFERENCES};}
}
export function savePreferences(storage,options){try{storage?.setItem(PREFERENCES_KEY,JSON.stringify({version:4,options:normalizePreferences(options)}));return Boolean(storage);}catch{return false;}}
export function selectGraphicsPreset(options,id){const p=GRAPHICS_PRESETS[id];return p?normalizePreferences({...options,quality:id,resolution:'auto',samples:p.samples,effects:p.effects,shadows:p.shadows}):normalizePreferences(options);}
export function graphicsPolicy(options,deviceRatio=1){
  const p=normalizePreferences(options),preset=GRAPHICS_PRESETS[p.quality],native=Number.isFinite(deviceRatio)&&deviceRatio>0?deviceRatio:1;
  const maximum=p.resolution==='native'?native:Math.min(native,p.resolution==='auto'?preset.maxRatio:Number(p.resolution));
  return {maximum,minimum:p.resolution==='auto'?Math.min(maximum,preset.minRatio):maximum,adaptive:p.resolution==='auto',
    targetFPS:p.targetFPS,effects:p.effects,shadowSize:{off:0,medium:1024,high:2048}[p.shadows],shadowHz:p.shadows==='high'?120:60,samples:p.samples,postProcessing:false};
}

export function motionAvailability(p,{flat=false,maxSamples=4,reduced=false}={}){
  if(flat)return {reason:'El modo 2D no admite desenfoque de velocidad.'};
  if(reduced)return {reason:'El dispositivo tiene activada la reducción de movimiento. Desactívala en Accesibilidad para usar este efecto.'};
  if(maxSamples<2)return {reason:'Este dispositivo no admite el suavizado MSAA necesario para este efecto.'};
  const missing=[];
  if(!p.effects)missing.push('efectos visuales');
  if(!p.samples)missing.push('suavizado MSAA');
  return missing.length?{reason:'Necesitas activar '+missing.join(' y ')+'.',fix:true}:{reason:''};
}
