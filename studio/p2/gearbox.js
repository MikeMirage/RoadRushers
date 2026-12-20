// Presentation-only automatic gearbox. Metres per second at the upshift
// point for each ratio. There is deliberately no torque output.
const redline=[8.3,14.1,19.4,24.8,30.8,40]
const sat=x=>Math.max(0,Math.min(1,x))
const fade=x=>{const t=sat(x);return t*t*(3-2*t)}

export class AutoBox {
  gear=1
  rpm=920
  clutch=0
  load=0
  flash=0
  shiftAge=1
  popAge=1
  popLevel=0
  speed=null
  pedal=0
  pedalMean=0
  acceleration=0
  pullTime=0
  surgeReady=true
  step(dt,speed,gas=1,brake=false){
    if(!(dt>0))return this
    const v=Math.abs(speed),prev=this.speed,load=brake?0:sat(gas)
    this.speed=v
    this.shiftAge+=dt
    this.popAge+=dt
    if(prev==null&&v>2){
      // Joining a flying lap or switching a car must not play every gear.
      while(this.gear<6&&v>=redline[this.gear-1])this.gear++
      this.pedalMean=this.pedal=load
      this.rpm=920+6300*sat(v/redline[this.gear-1])
      this.surgeReady=false
    }
    const a=Math.max(-18,Math.min(18,(v-(prev??v))/dt))
    this.acceleration+=(a-this.acceleration)*(1-Math.exp(-dt*14))
    let pop=0
    if(this.shiftAge>.33){
      const up=this.gear<6&&v>=redline[this.gear-1]&&!brake
      const down=this.gear>1&&v<redline[this.gear-2]*.776
      if(up||down){
        this.gear+=up?1:-1
        this.shiftAge=0
        this.up=up
        if(up&&load>.22)pop=.67+load*.33
        if(down&&v>4.5&&a> -15)pop=.68
      }
    }
    // A stab of the pedal or a new burst out of a slow bend. Re-arm only
    // after acceleration subsides. Sustained full throttle never loops fire.
    this.pullTime=this.acceleration>5.3?this.pullTime+dt:0
    if(this.acceleration<1.25||load<.22)this.surgeReady=true
    const stab=load-this.pedalMean>.46
    if(!pop&&this.surgeReady&&load>.62&&(stab||this.pullTime>.115)&&this.popAge>.32){
      pop=stab?.88:.73
      this.surgeReady=false
    }
    if(pop){this.popAge=0;this.popLevel=pop;this.surgeReady=false}
    this.pedalMean+=(load-this.pedalMean)*(1-Math.exp(-dt*8))
    this.pedal=load
    const t=this.shiftAge
    this.clutch=fade(t/.036)*(1-fade((t-.083)/.115))
    this.load=load*(1-.93*this.clutch)
    const target=920+6300*sat(v/redline[this.gear-1])+(this.up?-580:510)*this.clutch+load*240
    this.rpm+=(target-this.rpm)*(1-Math.exp(-dt*(this.clutch?26:13)))
    const age=this.popAge
    this.flash=this.popLevel*Math.max((1-fade((age-.061)/.134)),.54*(1-fade(Math.abs(age-.19)/.089)))
    return this
  }
}
