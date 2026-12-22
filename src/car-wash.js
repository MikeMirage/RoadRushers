import {dents,recordDent} from './garage-repair.js';
import {brasilWeather} from './brasil-stage.js';

// Cosmetic only. Dust is indexed by the owned vehicle slot, not the body,
// paint or livery. It stays in the same profile transaction as the wallet.
export const WASH_PRICE=5;
const clamp=x=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const coating={asphalt:.000092,wood:.000065,gravel:.00048,dirt:.00068,
  sand:.00076,mud:.00165,snow:.00114,ice:.00026};
export const dustLevel=(profile,id)=>clamp(profile?.carDust?.[id]);
// Snow is part of the existing dirt meter, so a mixed coating still takes
// one wash. Profiles saved before winter have only the earth component.
export const snowLevel=(profile,id)=>Math.min(dustLevel(profile,id),clamp(profile?.carSnow?.[id]));

// Dry pavement deposits a translucent film. Keep it inside the same meter
// as snow and mud so old saves, wash eligibility and pricing stay unchanged.
export const fineLevel=(profile,id)=>Math.min(dustLevel(profile,id)-snowLevel(profile,id),clamp(profile?.carFineDust?.[id]));

// Dose per metre, with heavier spray in the wet and on a slide. The player
// drive is sampled after each fixed physics step, never during a replay.
export function dustDose(car,dt,surface,weather){
  const r=car.rally;
  if(!car.grounded||car.respawned||r?.roll||r?.sink||
      car.road?.supported===false||!Number.isFinite(car.speed)||car.speed<.45)return 0;
  const material=car.road?.wood?'wood':surface;
  const spray=weather==='rain'?(material==='asphalt'?2.6:1.32):weather==='snow'?1.24:1;
  const verge=r?.offTime>0?1.44:1;
  const rate=material==='snow'?coating.snow+(coating.ice-coating.snow)*clamp(r?.snow?.ice)
    :coating[material]??coating.asphalt;
  return car.speed*dt*rate*spray*verge*(1+.58*clamp(car.slip));
}

export class RaceDust{
  constructor(league){this.league=league;}
  attach(id,model,persist=true){
    if(this.model){delete this.model.onPanelHit;delete this.model.gridPanels;}
    this.id=id;this.model=model;
    this.owned=persist&&this.league.owns(id);
    this.reload();
    this.prepareGrid();
    if(this.owned&&model)model.onPanelHit=d=>{this.panels=recordDent(this.panels,d);};
  }
  // Immutable for this start and its replays. New hits replace the array.
  prepareGrid(){
    if(this.model)this.model.gridPanels=this.panels;
  }
  reload(){
    this.initialPanels=this.panels=this.owned?dents(this.league.state,this.id):[];
    this.start=this.level=this.owned?dustLevel(this.league.state,this.id):0;
    this.startSnow=this.snow=this.owned?snowLevel(this.league.state,this.id):0;
    this.startFine=this.fine=this.owned?fineLevel(this.league.state,this.id):0;
    this.model?.setDust?.(this.level,this.snow,this.fine);
  }
  step(car,dt,settings){
    if(!this.id)return;
    const surface=settings.surface==='track'&&!(car.road?.packed<.5)&&
      (car.road?.forest?(car.road.edgeDistance>0?'dirt':car.road.forest.surface):car.rally?.type)||
      car.circuit.surfaceAt(car.road.progress,settings.surface);
    const {sweden,brasil}=settings.track??{},time=car.rally?.forestTime??0;
    const rain=sweden&&time>60||brasil&&brasilWeather(brasil,time,car.road?.progress).rain>.2;
    const material=car.road?.wood?'wood':car.road?.forest?.beach>.5?'sand':surface;
    const weather=rain?'rain':settings.weather;
    const dose=dustDose(car,dt,material,weather);
    if(!dose)return;
    const winter=material==='snow'||material==='ice';
    const dry=(material==='asphalt'||material==='wood')&&weather!=='rain'&&weather!=='snow'&&!(car.rally?.offTime>0);
    const previous=this.level;
    this.level=Math.min(1,this.level+dose*(1-.84*this.level));
    // Fresh powder can cover a muddy car even at 100% total dirt.
    // On dry roads the tread progressively sheds it as new dirt sticks.
    this.snow=winter?Math.min(this.level,this.snow+dose*(1-.84*this.snow)):
      this.snow*Math.exp(-dose*4);
    // Asphalt cannot turn old mud into clean paint. Other deposits
    // progressively cover the film even when the total has saturated.
    this.fine=dry?this.fine+(this.level-previous):Math.min(this.level-this.snow,this.fine*Math.exp(-dose));
    this.model?.setDust?.(this.level,this.snow,this.fine);
  }
  // One write at a race boundary. No wallet mutation, even on a failed save.
  flush(){
    if(!this.owned)return true;
    const value=Math.round(this.level*10000)/10000;
    const snow=Math.round(this.snow*10000)/10000;
    const fine=Math.min(value-snow,Math.round(this.fine*10000)/10000);
    if(this.initialPanels===this.panels&&value===this.start&&snow===this.startSnow&&fine===this.startFine)return true;
    const league=this.league;
    if(league.readOnly)return false;
    try{
      league.transaction(s=>{
        if(!s.owned.includes(this.id)||dustLevel(s,this.id)!==this.start||snowLevel(s,this.id)!==this.startSnow||fineLevel(s,this.id)!==this.startFine)
          throw Error('El estado del coche cambió.');
        if(this.panels!==this.initialPanels){
          if(JSON.stringify(dents(s,this.id))!==JSON.stringify(this.initialPanels))throw Error('Han cambiado los daños.');
          s.carDents={...s.carDents,[this.id]:this.panels};
        }
        s.carDust={...s.carDust,[this.id]:value};
        if(fine)s.carFineDust={...s.carFineDust,[this.id]:fine};
        else if(s.carFineDust)delete s.carFineDust[this.id];
        if(snow)s.carSnow={...s.carSnow,[this.id]:snow};
        else if(s.carSnow)delete s.carSnow[this.id];
      });
      this.initialPanels=this.panels;this.start=value;this.startSnow=snow;this.startFine=fine;
      return league.saved;
    }catch{return false;}
  }
}

export function washCar(league,id,revision){
  return league.execute(async()=>{
    const before=league.state;
    if(!league.saved||league.readOnly||!league.storage)throw Error('No se puede guardar el lavado.');
    if(before.revision!==revision)throw Error('Ha cambiado el taller. Revisa el coche.');
    if(!league.owns(id))throw Error('El coche aún no es tuyo.');
    if(!dustLevel(before,id))throw Error('El coche ya está limpio.');
    if(before.credits<WASH_PRICE)throw Error('Créditos insuficientes.');
    const payment=league.transaction(s=>{
      delete s.carDust[id];
      if(s.carSnow)delete s.carSnow[id];
      if(s.carFineDust)delete s.carFineDust[id];
      s.credits-=WASH_PRICE;
      return league.receipt(s,{id:'wash-'+(revision+1),type:'workshop',part:'wash',
        vehicleId:id,credits:-WASH_PRICE,balanceAfter:s.credits});
    });
    if(!league.saved){
      league.state=before;league.saved=true;
      throw Error('No se pudo guardar. No se han cobrado créditos.');
    }
    return payment;
  });
}
