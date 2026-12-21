import {catalogSlot,slotKeys} from './catalog-slot.js';
import {workshopSave,workshopThumb,workshopLiveryThumb,resolveWorkshopSkin} from './workshop-thumbs.js';
import {workshopStorage} from './test-profile.js';

// Yaw desde +Z, elevación, inclinación, focal en mm y giro de las ruedas delanteras.
export const poses={
 portada:    [45,   1,    0, 55,   0],
 ataque:     [-32, -2,   -6, 39,  18],
 recta:      [90,  -1,    0, 92,   0],
 fuga:       [142,  2,    0, 54,   0],
 vertice:    [54,  25,   -6, 55,   9],
 horquilla:  [-60,  6,   10, 42, -26],
 salida:     [-126,14,    4, 57,  -8],
 pole:       [4,   -3,    0, 35,   0]
};

// The same editorial shot follows an event from the list to its detail.
// The choice never depends on the chassis, the driver's rank or a random seed.
const competition={
  club:'portada',sport:'horquilla',pro:'fuga',
  'club-open':'ataque','sport-open':'salida','masters-open':'pole',
  'crono-oasis':'recta','crono-fiordo':'vertice','crono-macizo':'fuga',
  'suzuka-record':'salida',roadster:'ataque'
};
const stages={
  duel:'ataque',grid:'salida',cup1:'portada',cup2:'horquilla',upgrade:'recta',
  invite:'fuga',challenge:'pole',open1:'ataque',open2:'vertice',open3:'pole',done:'portada'
};
const locations={
  'world-sahara':'horquilla','fuji-train':'recta','world-norway':'ataque',
  'sweden-mill':'salida','brasil-lama':'vertice','sahara-macizo':'fuga','norway-eight':'pole'
};
const pick=(map,key,otherwise)=>Object.hasOwn(map,key)?map[key]:otherwise;
export const eventAngle=e=>pick(competition,e.id,e.kind==='tournament'?'salida':e.kind==='challenge'?'recta':'portada');
export const welcomeAngle=step=>pick(stages,step,'portada');
export const dailyAngle=track=>pick(locations,track,'portada');
export function homeAngle(plan,track){
  if(plan.kind==='event')return eventAngle({id:plan.ref});
  if(plan.kind==='week')return plan.ref==='today'?dailyAngle(track):pick({short:'vertice',sprint:'salida',final:'pole'},plan.ref,'ataque');
  return pick({school:'ataque',quick:'horquilla',trials:'recta',collect:'vertice',target:'fuga',unlock:'pole'},plan.kind,'portada');
}

const base=import.meta.env?.BASE_URL??'/';
const catalog=new Set(slotKeys);
function asset(id,angle,mask=false){
  const slot=catalogSlot(id);
  if(!catalog.has(slot.id)||!Object.hasOwn(poses,angle))return workshopLiveryThumb(slot.model,0,'meta');
  return base+'assets/prl/shots/'+slot.model+'/'+angle+(mask?'-mask':'')+'.webp';
}
// Timed events have no opposition. Their profile and overhead shots need no masks.
export const paintedAngles=['portada','ataque','horquilla','salida','fuga','pole'];
export function gridMask(id,angle){
  if(!paintedAngles.includes(angle))throw new RangeError('Missing paint mask');
  return asset(id,angle,true);
}
// These starters use full-width art in the welcome tour and first week.
export const heroModels=['fairwind','borough','coda'];
export const factoryShot=(id,angle='portada')=>asset(id,angle);

// Keep a fitted livery even in the flat renderer. Never read local equipment
// for a loaner, a rival or a factory prize, even with the same save ID.
export function carPhoto(id,angle='portada',stock=false,hero=false){
  const slot=catalogSlot(id);
  const pose=Object.hasOwn(poses,angle)?angle:'portada';
  const url=asset(slot.id,pose);
  const source=hero&&heroModels.includes(slot.id)?url.replace(/\.webp$/,'-hd.webp'):url;
  if(stock||!catalog.has(slot.id))return `src="${source}"`;
  const kit=workshopSave(slot.id);
  if(!kit&&!savedPaint(slot.id))return `src="${source}"`;
  const preview=resolveWorkshopSkin(slot,kit)?workshopThumb(slot.id,'meta'):source;
  return `src="${preview}" data-studio-car="${slot.id}" data-studio-angle="${pose}"`;
}

// A stage's artwork is taken from its actual location. Several desert layouts
// share the same panorama. Unknown layouts keep the team colours.
const scenery=new Set(['world-sahara','world-norway','norway-eight','norway-cascade','norway-sunrise','brasil-costa','brasil-lama','brasil-quedas','sweden-skog','sweden-mill','fuji-pass','fuji-lake','fuji-train']);
// Keep the hero and the field on one lens. Only secondary cars get an AI
// colour, applied through the mask for this view, never the player's finish.
function companion({id,paint},angle,index){
  const tint=/^#[\da-f]{6}$/i.test(paint)&&paintedAngles.includes(angle)
    ?` style="--team-paint:${paint};--team-mask:url('${gridMask(id,angle)}')"`:'';
  return `<span class="event-rival rival-${index}"${tint}><img src="${factoryShot(id,angle)}" loading="lazy" decoding="async" alt=""></span>`;
}
export function eventArt(event,id,{stock=false,track=event.tracks?.[0],rivals=[]}={}){
  if(!id)return '';
  const angle=eventAngle(event);
  const scene=track?.startsWith('sahara-')?'world-sahara':track;
  const field=rivals.slice(0,event.kind==='tournament'?2:event.kind==='cup'||event.kind==='duel'?1:0);
  const hero=`<img class="event-machine" ${carPhoto(id,angle,stock)} loading="lazy" decoding="async" alt="">`;
  return `<i class="event-art" data-angle="${angle}" data-cars="${1+field.length}" aria-hidden="true">
    ${scenery.has(scene)?`<img class="event-scenery" src="${base}assets/prl/courses/${scene}.webp" loading="lazy" alt="">`:''}
    ${field.length?`<span class="event-field">${field.map((r,i)=>companion(r,angle,i)).join('')}${hero}</span>`:hero}
  </i>`;
}

function savedPaint(id){
  try{return JSON.parse(workshopStorage()?.getItem('roadrushers.customization.v1')||'{}')?.[id];}
  catch{return null;}
}

// Stock cards are complete on first paint. Only a personalised car needs
// the studio, after its lazy placeholder loads. Never render during a race.
export function enhanceGaragePhotos(canRender){
  const photos=new Map();
  let revision=0;
  let studio,timeout;
  function release(){
    clearTimeout(timeout);
    studio?.dispose();studio=null;
  }
  function enhance(img){
    const {studioCar:id,studioAngle:angle}=img.dataset;
    if(!catalog.has(id)||!Object.hasOwn(poses,angle))return;
    const before=revision;
    const ready=()=>revision===before&&img.isConnected&&canRender()&&img.clientWidth>0;
    if(!ready())return;
    const key=JSON.stringify([id,angle,workshopSave(id),savedPaint(id)]);
    if(photos.has(key)){img.src=photos.get(key);return;}
    const render=async()=>{
      if(!ready())return;
      try{
        const {createStudio}=await import('./car-shot-studio.js');
        if(!ready())return;
        if(!photos.has(key)){
          studio??=createStudio({live:true});
          const [frame]=studio.photograph(id,[angle]);
          photos.set(key,frame.url);
          if(photos.size>24)photos.delete(photos.keys().next().value);
        }
        img.src=photos.get(key);
      }catch{/* Flat mode and low-memory devices retain the garage preview. */}
      finally{clearTimeout(timeout);timeout=setTimeout(release,6000);}
    };
    if(window.requestIdleCallback)window.requestIdleCallback(render,{timeout:1300});
    else setTimeout(render,40);
  }
  document.addEventListener('load',({target})=>{
    if(target instanceof HTMLImageElement&&target.dataset.studioCar&&!target.src.startsWith('data:'))enhance(target);
  },true);
  window.addEventListener('pagehide',release);
  return ()=>{revision++;photos.clear();};
}
