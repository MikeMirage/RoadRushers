import {specials} from '../studio/p2/special-kits.js';
import {visorSettings} from '../studio/p2/windscreen.js';
import {allowsPart} from '../studio/p2/power.js';
import {cosmetics,auraFamily,performanceParts,tyreCompounds,equipmentPrice} from './car-progression.js';
// One selection per order. Factory exhausts support the flame effect too.
import {silverArtEnabled,installation,keyFor,palette,validateKit} from '../studio/p2/fitment.js';
import {catalogSlot} from './catalog-slot.js';
import {foundersSkin} from '../studio/p2/liveries.js';
import {resolveWorkshopKit,purchaseWorkshopKit} from './workshop-vehicle.js';
import {CUSTOMIZATION_KEY} from './vehicle-customization.js';
import {LEAGUE_KEY} from './league.js';

export const prices={
  pipeStyle:0,nitroFx:0,accessory:0,caliperColor:0,lacquer:7,sticker:4,lensTint:5,stopLed:5,wheelArt:9,
  visor:0,...(silverArtEnabled?{art:0}:{}),skin:12,neon:10,flame:6,lettering:4,plateStyle:4,
  plate:3,label:3,color:5,secondary:4,rimColor:4,glass:3,glassOpacity:2
};
export const partCurrency=key=>performanceParts[key]||key==='tires'?'credits':'gems';
export const paintKeys=['color','secondary','rimColor','glass','glassOpacity','caliperColor'];
const same=(a,b)=>Object.keys(a).every(k=>a[k]===b[k]);
export function quotePart(league,id,base,tint,key,value,aeroPrint=base.aeroPrint){
  if(!Object.hasOwn(prices,key)&&!Object.hasOwn(performanceParts,key)&&key!=='tires')throw Error('Pieza desconocida');
  const {model}=catalogSlot(id);
  const founders=key==='skin'&&value===foundersSkin.id;
  if(founders&&(id!==foundersSkin.car||!league.state.claims?.founders))throw Error('Vinilo exclusivo del Founders Pack.');
  if(key==='art'&&model!=='s15')throw Error('Edición exclusiva del Silver.');
  if(key==='caliperColor'&&(!base.brakes||!(value==='auto'||/^#[0-9a-f]{6}$/i.test(value))))throw Error('Elige unos frenos mejorados y un color válido.');
  const paint=paintKeys.includes(key);
  const draft={...base};
  if(key==='visor')Object.assign(draft,visorSettings(value));
  else if(!paint)draft[key]=value;
  if(specials[model]){
    if(key==='bodykit')draft.aeroPrint=aeroPrint;
    if(key==='skin')draft.aeroPrint=0;
  }
  if(key==='label'&&value&&!base.lettering)draft.lettering=1;
  if(!allowsPart(model,key,id))throw Error('Componente de fábrica no modificable.');
  const kit=validateKit(model,draft,id);
  const applied=paint?tint[key]===value:same(base,kit);
  const colors=palette(model,kit);
  const patch=paint?{[key]:value}:key==='skin'?{color:colors.paint,secondary:colors.accent,rimColor:colors.rim,wrap:'none'}:null;
  const unlocked=league.state.finishes?.[id]||[];
  const token=key+'='+value;
  // Cosmetic variants include any required supporting piece in the displayed price.
  const fresh=founders?false:paint?!unlocked.includes(token):!!installation(id,model,base,kit,key).piece;
  // A paid Semislick or Slick grade from the old card track also owns Slick.
  const inherited=key==='tires'&&value===2&&league.state.components?.[id]?.tires?.owned>=2;
  const included=!applied&&fresh&&!inherited&&league.state.packItems?.[key]===true;
  const currency=partCurrency(key);
  const free=applied||!fresh||included||inherited||league.storage?.testMode&&league.state.testAccess;
  const {cr:price,cards}=free?{cr:0,cards:0}:currency==='credits'?equipmentPrice(id,key,value):{cr:prices[key],cards:0};
  return {id,base,tint,key,value,kit,paint,patch,token,applied,included,currency,price,cards,revision:league.state.revision};
}

// The grid only refits owned compounds. Never spend a pack or currency here.
export function gridTyres(league,id){
  if(!league.owns(id))return [];
  const base=resolveWorkshopKit(id);
  return tyreCompounds.map((_,i)=>quotePart(league,id,base,{},'tires',i))
    .filter(q=>!q.price&&!q.included);
}
export async function refitTyres(league,id,value){
  const q=gridTyres(league,id).find(q=>q.value===value);
  if(!q)throw Error('Consigue estos neumáticos en el taller.');
  if(!q.applied)await installPart(league,q);
}

// Use the original finish for each channel. Preview does not change the save.
export function previewStyle(s,{id,key,base,tint,kit,patch}){
  const active={...s.carStyle?.[id]},defaults={...s.styleDefaults?.[id]};
  if(cosmetics.includes(auraFamily(key))){
    const before={...base,...tint},after={...kit,...tint,...patch};
    if(!Object.hasOwn(defaults,key))defaults[key]=before[key]??null;
    for(const group of cosmetics){
      const channels=Object.keys(defaults).filter(k=>auraFamily(k)===group);
      if(channels.length)active[group]=channels.some(k=>(after[k]??null)!==defaults[k]);
    }
  }
  return {active,defaults};
}

// Use the same cross-tab lock as race rewards. Write the fitment first and
// restore the original records if the wallet cannot be persisted.
export function installPart(league,order){
  return league.execute(async ()=>{
    const {id,base,tint,key,value,revision}=order;
    const storage=league.storage,prior=league.state;
    if(!league.owns(id))throw Error('Desbloquea el coche primero.');
    // Tyres may be swapped between stages. The rest of the build is locked.
    if(performanceParts[key]&&(prior.run?.vehicleId===id||league.activeRuns?.().some(r=>r.vehicleId===id)))
      throw Error('Termina la competición antes de cambiar esta pieza.');
    if(!league.saved||!storage||league.readOnly)throw Error('No se puede guardar en este dispositivo.');
    if(revision!==prior.revision||JSON.parse(storage.getItem(LEAGUE_KEY))?.revision!==revision||
      !same(base,resolveWorkshopKit(id)))throw Error('El garaje ha cambiado. Vuelve a abrirlo.');
    const next=quotePart(league,id,base,tint,key,value,order.kit?.aeroPrint);
    if(next.included!==order.included||next.currency!==order.currency||next.price!==order.price||next.cards!==order.cards||next.applied)throw Error('Selecciona la pieza de nuevo.');
    if(next.price>prior[next.currency])throw Error(next.currency==='gems'?'Gemas insuficientes.':'Créditos insuficientes.');
    if((prior.cards[id]||0)<next.cards)throw Error('Cartas del coche insuficientes.');
    const slot=keyFor(id),oldKit=storage.getItem(slot),oldColors=storage.getItem(CUSTOMIZATION_KEY);
    let receipt,colorsWritten=false;
    try{
      if(next.patch){
        const all=JSON.parse(oldColors||'{}');
        all[id]={...tint,...next.patch};
        storage.setItem(CUSTOMIZATION_KEY,JSON.stringify(all));
        colorsWritten=true;
      }
      if(!next.paint){
        receipt=purchaseWorkshopKit(id,base,next.kit,key);
        if(!receipt.saved)throw Error('No se pudo guardar la pieza.');
      }
      league.transaction(s=>{
        if(next.paint){
          s.finishes??={};
          s.finishes[id]=[...new Set([...(s.finishes[id]||[]),key+'='+tint[key],next.token])];
        }
        const style=previewStyle(s,next);
        s.carStyle??={};s.carStyle[id]=style.active;
        s.styleDefaults??={};s.styleDefaults[id]=style.defaults;
        if(next.included)delete s.packItems[key];
        if(next.cards)s.cards[id]-=next.cards;
        if(performanceParts[key]&&value){
          s.equipment??={};
          s.equipment[id]=[...new Set([...(s.equipment[id]||[]),next.token])];
        }
        s[next.currency]-=next.price;
        if(next.price)league.receipt(s,{type:'workshop',id:'fit-'+(revision+1),vehicleId:id,part:key,cardsSpent:next.cards,credits:0,gems:0,[next.currency]:-next.price,balanceAfter:s.credits,gemsAfter:s.gems});
      });
      if(!league.saved)throw Error('No se pudo guardar el saldo.');
      return receipt?.piece;
    }catch(error){
      league.state=prior;league.saved=true;
      const restore=(k,v)=>v==null?storage.removeItem(k):storage.setItem(k,v);
      if(receipt?.saved)restore(slot,oldKit);
      if(colorsWritten)restore(CUSTOMIZATION_KEY,oldColors);
      throw error;
    }
  });
}
