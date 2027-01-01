// Presentation-only automatic gearbox. Metres per second at the upshift
// point for each ratio. There is deliberately no torque output.
const standard=[8.3,14.1,19.4,24.8,30.8,40]
// Road speed at the shift point as a fraction of the normal game
// ceiling. Space the low gears further apart, leave an overdrive.
const ratios={
  1:[1.22],
  3:[.53,.85,1.23],
  4:[.43,.71,.94,1.24],
  5:[.39,.63,.82,.96,1.22],
  6:[.345,.56,.74,.875,.965,1.21],
  7:[.335,.53,.69,.82,.94,1.11,1.31],
  8:[.32,.51,.675,.80,.89,.96,1.115,1.32],
  9:[.302,.47,.615,.75,.853,.94,1.04,1.15,1.30]
}
const sat=x=>Math.max(0,Math.min(1,x))
const fade=x=>{const t=sat(x);return t*t*(3-2*t)}

export class AutoBox {
  constructor(spec){
    // Keep the pre-scored cinema track and stock trials on their own ratios.
    this.points=spec?(spec.shiftPoints??ratios[spec.gears]).map(k=>k*spec.top/3.6):standard
    this.limit=spec?.limit??7460
    this.electric=spec?.engine==='EV'
    this.idle=this.electric?0:this.limit<4000?600:920
    this.rpm=this.idle
    this.cut=spec?.gears>=7?.14:spec?.gears<=4?.245:.198
  }
  gear=1
  shiftId=0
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
    const redline=this.points,count=redline.length
    this.speed=v
    this.shiftAge+=dt
    this.popAge+=dt
    if(prev==null&&v>2){
      // Joining a flying lap or switching a car must not play every gear.
      while(this.gear<count&&v>=redline[this.gear-1])this.gear++
      this.pedalMean=this.pedal=load
      this.rpm=this.idle+(this.limit-this.idle-240)*sat(v/redline[this.gear-1])
      this.surgeReady=false
    }
    const a=Math.max(-18,Math.min(18,(v-(prev??v))/dt))
    this.acceleration+=(a-this.acceleration)*(1-Math.exp(-dt*14))
    if(this.electric){
      this.load=this.pedal=load
      this.rpm=this.limit*sat(v/redline[0])
      return this
    }
    let pop=0
    if(this.shiftAge>Math.max(.24,this.cut+.09)){
      const up=this.gear<count&&v>=redline[this.gear-1]&&!brake
      const down=this.gear>1&&v<redline[this.gear-2]*.776
      if(up||down){
        this.gear+=up?1:-1
        this.shiftId++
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
    const t=this.shiftAge*.198/this.cut
    this.clutch=fade(t/.036)*(1-fade((t-.083)/.115))
    this.load=load*(1-.93*this.clutch)
    const ratio=sat(v/redline[this.gear-1])
    const bite=this.points===standard?0:load*this.limit*.23*(1-fade(ratio/.67))
    const target=this.idle+(this.limit-this.idle-240)*ratio+load*240+bite+
      (this.up?-.076:.087)*this.limit*this.clutch
    this.rpm+=(Math.min(this.limit,target)-this.rpm)*(1-Math.exp(-dt*(this.clutch?38:16)))
    const age=this.popAge
    this.flash=this.popLevel*Math.max((1-fade((age-.061)/.134)),.54*(1-fade(Math.abs(age-.19)/.089)))
    return this
  }
}
