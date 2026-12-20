// Cosmetic only. Dust is indexed by the owned vehicle slot, not the body,
// paint or livery. It stays in the same profile transaction as the wallet.
export const WASH_PRICE=5;
const clamp=x=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const coating={asphalt:.000092,wood:.000065,gravel:.00048,dirt:.00068,
  sand:.00076,mud:.00165,snow:.00032,ice:.000078};
export const dustLevel=(profile,id)=>clamp(profile?.carDust?.[id]);

// Dose per metre, with heavier spray in the wet and on a slide. The player
// drive is sampled after each fixed physics step, never during a replay.
export function dustDose(car,dt,surface,weather){
  const r=car.rally;
  if(!car.grounded||car.respawned||r?.roll||r?.sink||r?.penaltyLeft>0||
      car.road?.supported===false||!Number.isFinite(car.speed)||car.speed<.45)return 0;
  const material=car.road?.wood?'wood':surface;
  const spray=weather==='rain'?(material==='asphalt'?2.6:1.32):weather==='snow'?1.24:1;
  const verge=r?.offTime>0?1.44:1;
  return car.speed*dt*(coating[material]??coating.asphalt)*spray*verge*(1+.58*clamp(car.slip));
}

export class RaceDust{
  constructor(league){this.league=league;}
  attach(id,model,persist=true){
    this.id=id;this.model=model;
    this.owned=persist&&this.league.owns(id);
    this.reload();
  }
  reload(){
    this.start=this.level=this.owned?dustLevel(this.league.state,this.id):0;
    this.model?.setDust?.(this.level);
  }
  step(car,dt,settings){
    if(!this.id||this.level>=1)return;
    const surface=settings.surface==='track'&&car.rally?.type||
      car.circuit.surfaceAt(car.road.progress,settings.surface);
    const dose=dustDose(car,dt,surface,settings.weather);
    if(!dose)return;
    this.level=Math.min(1,this.level+dose*(1-.84*this.level));
    this.model?.setDust?.(this.level);
  }
  // One write at a race boundary. No wallet mutation, even on a failed save.
  flush(){
    if(!this.owned)return true;
    const value=Math.round(this.level*10000)/10000;
    if(value<=this.start)return true;
    const league=this.league;
    if(league.readOnly)return false;
    try{
      league.transaction(s=>{
        if(!s.owned.includes(this.id)||dustLevel(s,this.id)!==this.start)
          throw Error('El estado del coche cambió.');
        s.carDust={...s.carDust,[this.id]:value};
      });
      this.start=value;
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
