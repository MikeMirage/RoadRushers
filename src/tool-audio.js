import {ServiceFoley} from './service-foley.js';
import {toolCuts} from './tool-cuts.js';

// Service time, cut, lateral position, level and playback rate. The actual
// fit time comes from the mesh swap, including complete builds and rally lamps.
export function toolCues({job,fitAt:seat},fast=false){
  const cues=[];
  const add=(...cue)=>cues.push(cue);
  const click=(t,side,rate=1)=>add(t,'click',side,.34,rate);
  const wrench=(t,side,rate=1)=>add(t,'ratchet',side,.42,rate);
  const lock=(t,side,rate=1)=>add(t,'lock',side,.48,rate);
  const jack=()=>{
    add(.66,'air',-.18,.215,fast?1.12:.89);
    lock(1.06,-.25,.84);
    add(3.86,'air',.24,.186,1.09);
    add(4.27,'tyre',0,.55,.84);
  };
  switch(job){
    case 'rims':
    case 'tool':
    case 'brakes':
      jack();
      // Guns disappear as the crew take hold of the tyres. Only the
      // brake fitter uses a tool on the bare hub during the exchange.
      add(.915,fast?'driver':'loosen',.49,.57,.962);
      add(1.108,fast?'torque':'spin',-.42,.427,1.08);
      if(!fast)add(1.202,'driver',.19,.18,.95);
      add(1.84,'tyre',-.45,.43,1.07);
      add(2.01,'roll',-.31,.17,.94);
      if(job==='brakes'){
        wrench(2.05,.44,.96);
        add(2.48,'steel',.34,.39,1.07);
        add(2.68,'torque',-.37,.4,1.04);
      }
      if(!fast)add(2.38,'roll',.42,.19,1.14);
      add(2.77,'tyre',.4,.32,.97);
      add(seat-.075,'seat',.28,.41,1.02);
      add(seat+.021,fast?'torque':'spin',.48,.43,.96);
      add(seat+.158,fast?'driver':'loosen',-.41,.53,1.06);
      if(!fast)add(seat+.37,'torque',.32,.43,1.03);
      break;
    case 'paint':
      add(.835,'switch',-.41,.32,.97);
      // Each fan peaks mid-stroke. Adjacent passes overlap at the
      // change of direction, then the valve closes on the last pass.
      for(let n=0;n<4;n++){
        const start=(n+1.5)*Math.PI/(3.72*1.03)-.35;
        add(start,n%2?'mist':'fan',n%2?.42:-.42,.48,[1.04,.95,1.01,.98][n]);
        add(start+.16,'air',n%2?-.31:.31,.17,.94+n*.04);
      }
      add(seat-.16,'air',.12,.24,.9);
      add(4.11,'switch',.35,.31,1.12);
      break;
    case 'engine':
    case 'turbo':{
      const turbo=job==='turbo',pitch=turbo?1.13:.94;
      const stroke=Math.PI/(1.03*(turbo?8.4:10));
      click(.96,-.31,pitch);
      for(let n=0;n<(fast?4:6);n++){
        const t=1.14+stroke*n;
        add(t,n%2?'return':'ratchet',n%2?.35:-.35,n%2?.31:.43,pitch+.025*n);
      }
      add(seat-.05,'seat',.08,.51,pitch);
      if(turbo)add(3.1,'air',.2,.29,1.17);
      if(!fast)wrench(3.39,.29,pitch);
      lock(3.75,-.16,pitch);
      break;
    }
    case 'suspension':
      jack();
      add(1.39,'coil',-.45,.31,.96);
      add(2.13,'seat',.42,.39,.85);
      add(2.77,'coil',.4,.33,1.14);
      add(3.21,'torque',.35,.51,1.05);
      add(3.56,'driver',-.4,.34,.97);
      add(4.27,'coil',0,.24,fast?1.28:.91);
      break;
    case 'gears':
      jack();
      wrench(1.24,.34,.92);
      add(1.67,'shift',-.19,.52,1.05);
      add(2.44,'return',.29,.47,1.1);
      add(seat-.06,'seat',0,.53,.9);
      add(3.43,'torque',-.35,.37,.96);
      break;
    case 'wing':
    case 'plate':
    case 'bodykit':
      if(job!=='wing'){
        click(1.08,.32);
        add(1.35,job==='plate'?'steel':'driver',-.29,.34,1.12);
        add(1.96,'rub',.2,.21,.88);
      }
      add(seat-.056,job==='plate'?'steel':'seat',0,.5,job==='plate'?1.19:.84);
      add(seat+.17,'driver',-.37,.37,1.13);
      add(seat+.46,'torque',.38,.44,1);
      click(3.85,-.25,.96);
      break;
    case 'exhaust':
      add(seat-.14,'steel',-.24,.38,.82);
      add(seat,'seat',.24,.51,.91);
      add(3.02,'arc',.31,.39);
      add(3.56,'spark',-.3,.38,1.1);
      add(4.66,'puff',.09,.49,.78);
      break;
    case 'flame':
      wrench(1.04,.28,1.01);
      lock(seat,-.1,1.04);
      for(let n=3;n<=6;n++)add(n*2*Math.PI/11-.047,'puff',n%2?.27:-.27,.46,.83+.041*n);
      break;
    case 'lights':
    case 'neon':
      click(1.04,-.38);
      add(1.43,'spark',.29,.19);
      add(seat-.13,'switch',-.3,.37);
      lock(seat,.21,1.15);
      add(seat+.23,'spark',.14,.22,1.18);
      add(3.4,'switch',.3,.35,.93);
      break;
    case 'lettering':
      add(.94,'switch',.38,.29);
      for(let n=0;n<6;n++)add(1.06+n*Math.PI/(3.52*2), 'rub',n%2?-.43:.43,.35,.9+.053*n);
      add(3.86,'switch',-.34,.23,.87);
      break;
  }
  return cues.sort((a,b)=>a[0]-b[0]);
}

export class ToolPlayer extends ServiceFoley {
  step(bank,service,t,side,speed=1){
    if(this.job!==service.job||this.speed!==speed||this.fitAt!==service.fitAt){
      this.reset();
      this.job=service.job;this.speed=speed;this.fitAt=service.fitAt;
      this.cues=toolCues(service,speed>1);
    }
    this.play(bank,toolCuts,this.cues,t,side,speed);
  }
}
