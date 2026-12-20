const clamp=x=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const side=x=>Math.max(-.65,Math.min(.65,x||0));
/** A single collision can set the edge ID, the impact envelope, a panel
 * strike and the rollover hit together. A held contact is not a new hit. */
export class ContactAudioEvents{
  constructor(){this.lastEdge=0;this.lastImpact=0;this.lastAt=-Infinity;}
  update(s,active,time){
    const event=s.edgeHitId||0,hit=clamp(s.impact),edge=event>0&&event!==this.lastEdge;
    const strike=s.rockStrike,roll=s.rollover?.hit;
    const folded=roll&&roll!==this.lastRoll,stone=strike&&strike!==this.lastStrike;
    const generic=!s.edgeTouching&&hit>this.lastImpact+.16;
    this.lastEdge=event;this.lastImpact=hit;this.lastStrike=strike;this.lastRoll=roll;
    if(!active||!(folded||stone||edge||generic)||time-this.lastAt<=.10)return null;
    const strength=Math.max(folded?clamp(roll.strength):0,stone?clamp(strike.strength):0,
      edge?clamp(s.edgeImpact):generic?hit:0);
    if(strength<=.025)return null;
    this.lastAt=time;
    const pan=side(s.edgePan),pulse=s.contactPulse;
    const right=v=>side(.65*(v.nx*Math.cos(s.heading||0)-v.nz*Math.sin(s.heading||0)));
    if(folded)return {kind:'roll',strength,pan:stone&&strike.panel?side(strike.panel.x):pulse?right(pulse):0};
    if(stone)return {kind:'stone',strength,pan:Number.isFinite(strike.nx)?right(strike):pan};
    if(edge)return {strength,pan};
    return {kind:'car',strength,pan:pulse?right(pulse):0};
  }
}

export function bodyScrape(s){
  const spin=s.rollover;
  if(!spin||!(spin.gap<.08)||(spin.up??Math.cos(spin.angle))>=.65)return 0;
  const speed=(s.speed||0)+(spin.spinRate??Math.abs(spin.omega||0));
  return clamp((speed-2.8)/15);
}
