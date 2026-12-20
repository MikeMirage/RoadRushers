import {workshopStorage} from './test-profile.js';
import {catalogSlot} from './catalog-slot.js';
import {skins,fittedSkin} from '../studio/p2/liveries.js';

function stored(id){
  try{
    const kit=JSON.parse(workshopStorage()?.getItem('prl.p2.garage.1.'+id)??'null');
    if(kit&&typeof kit==='object'&&!Array.isArray(kit))return kit;
  }catch{/* Private browsing and malformed saves use the awarded finish. */}
  return null;
}

// Older editions of the workshop saved the pickup under its model name.
// That same key is now a progression slot for a different chassis.
export function workshopSave(id){
  const current=stored(id);
  if(id!=='raptor'&&id!=='coda')return current;
  if(id==='coda'&&current)return current;
  const kit=id==='raptor'?current:stored('raptor');
  const hf=kit?.model==='stratos'||kit?.plate==='HF1975'||
    typeof kit?.skin==='string'&&kit.skin.startsWith('stratos-');
  return (id==='raptor')===hf?kit:null;
}

// The factory finish is also a deliberate choice, even on a slot awarded
// with a painted livery. An unknown livery belongs to another chassis.
export function resolveWorkshopSkin(slot,saved){
  const choices=skins[slot.model];
  const value=fittedSkin(slot.model,saved?.skin);
  if(value===''||choices.some(item=>item.id===value))return value;
  return choices[slot.skin-1]?.id||'';
}

export function workshopThumb(id,view='garage'){
  const slot=catalogSlot(id);
  const skin=resolveWorkshopSkin(slot,workshopSave(slot.id));
  const index=skins[slot.model].findIndex(item=>item.id===skin)+1;
  return workshopLiveryThumb(slot.model,index,view);
}

export function workshopLiveryThumb(model,index,view='garage'){
  if(!Object.hasOwn(skins,model)||!Number.isInteger(index)||index<0||index>skins[model].length)
    throw new RangeError('Librea desconocida.');
  const file=model+'-'+index+(view==='top'?'-top':view==='mask'?'-mask':view==='meta'?'-meta':'');
  return new URL(`./workshop-thumbs/${file}.webp`,import.meta.url).href;
}

// Each alpha mask contains the two studio views. It was rendered by
// subtracting the same car in black paint from white, so the glass,
// lettering, racing stripes and wheels keep their own finishes.
export function workshopImage(id,view,onTintReady){
  const image=document.createElement('img');
  image.src=workshopThumb(id,view);
  const top=view==='top';
  let mask,tinted,lastColor;
  function paint(color){
    if(!color||!image.naturalWidth)return image;
    if(lastColor===color)return tinted;
    if(!mask){
      mask=document.createElement('img');
      if(onTintReady)mask.onload=onTintReady;
      mask.src=workshopThumb(id,'mask');
    }
    if(!mask.naturalWidth)return image;
    tinted??=document.createElement('canvas');
    const w=tinted.width=image.naturalWidth,h=tinted.height=image.naturalHeight;
    const ctx=tinted.getContext('2d');
    ctx.drawImage(mask,top?208:0,0,top?96:208,top?192:125,0,0,w,h);
    ctx.globalCompositeOperation='source-in';
    ctx.globalAlpha=.87;ctx.fillStyle=color;ctx.fillRect(0,0,w,h);
    ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-over';
    ctx.drawImage(image,0,0,w,h);
    lastColor=color;
    return tinted;
  }
  return {image,paint};
}
