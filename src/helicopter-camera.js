import {MathUtils,Vector3} from 'three';

const {clamp,smoothstep}=MathUtils;
const angle=d=>Math.atan2(Math.sin(d),Math.cos(d));
const blend=(rate,dt)=>1-Math.exp(-rate*dt);

// The aircraft follows the line of travel. The camera operator can pan
// independently, so a drift or a spin doesn't swing the whole horizon.
export class HelicopterCamera {
  position=new Vector3();
  look=new Vector3();
  subject=new Vector3();
  lead=new Vector3();
  aim=new Vector3();
  contactOffset=new Vector3();
  reset(){this.ready=false;}

  update(dt,p,aspect,groundAt,quiet=false){
    const x=p.x,y=p.y||0,z=p.z;
    const vx=p.vx||0,vz=p.vz||0,speed=Math.hypot(vx,vz);
    this.aim.set(x,y,z);
    const snap=!this.ready||p.respawned||this.subject.distanceToSquared(this.aim)>22*22;
    const step=clamp(dt||0,0,.12);
    if(!snap&&!step&&this.aspect===aspect)return this;
    const moving=speed>3&&!p.rollover&&!p.sink;
    if(snap){
      this.ready=true;
      this.age=0;
      this.yaw=moving?Math.atan2(vx,vz):p.heading||0;
      this.bank=0;
      this.lead.set(0,0,0);
    }else this.age+=step;
    this.subject.copy(this.aim);
    this.aspect=aspect;
    const t=this.age;
    const turn=moving?angle(Math.atan2(vx,vz)-this.yaw):0;
    if(!quiet)this.yaw+=clamp(turn*blend(1.18,step),-.77*step,.77*step);
    const sway=quiet?0:.87*Math.cos(.29*t)+.10*Math.sin(.73*t);
    const bearing=this.yaw+sway;
    const boom=quiet?26:25+4.2*Math.cos(.38*t);
    const drift=quiet?0:2.5*Math.sin(.46*t)+.38*Math.sin(1.73*t);
    const clearance=32+drift;
    const travel=moving?Math.min(.45,14/speed):0;
    this.aim.set(x-boom*Math.sin(bearing)+vx*travel,y+clearance,z-boom*Math.cos(bearing)+vz*travel);
    if(snap)this.position.set(x-boom*Math.sin(bearing),y+clearance,z-boom*Math.cos(bearing));
    else this.position.lerp(this.aim,blend(1.78,step));
    // Probe the sight line over ridges. Rise quickly when necessary and
    // release height with the normal flight damping after crossing the crest.
    const eye=this.position;
    let floor=y+23;
    if(groundAt){
      for(const k of [.25,.5,.75,1]){
        const h=groundAt(x+(eye.x-x)*k,z+(eye.z-z)*k,null,false,y)?.height;
        if(Number.isFinite(h))floor=Math.max(floor,y+(h-y)/k+6);
      }
    }
    eye.y=Math.max(eye.y,floor);
    const ahead=moving?Math.min(.18,4.6/speed):0;
    this.aim.set(vx*ahead,0,vz*ahead);
    this.lead.lerp(this.aim,snap?1:blend(3.2,step));
    const bob=quiet?0:.15*Math.sin(t*1.9)+.05*Math.cos(t*3.9);
    this.look.set(x+this.lead.x,y+.65+bob,z+this.lead.z);
    const lean=quiet?0:.068*clamp(turn*1.24,-1,1)+.018*Math.sin(t*1.11)+.009*Math.sin(t*2.4);
    this.bank=quiet?0:this.bank+(lean-this.bank)*blend(2.25,step);
    // Frame in world metres on the short edge. A gentle optical push,
    // brief hold and pull-back also work on a portrait phone.
    const phase=t%11;
    const zoom=quiet?0:smoothstep(phase,.5,4.2)*(1-smoothstep(phase,5.7,10.4));
    const span=this.halfSpan=13.8-5.2*zoom;
    const lens=2*Math.atan2(span/Math.max(.3,Math.min(1,aspect)),eye.distanceTo(this.look))*180/Math.PI;
    this.fov=snap||!step?lens:this.fov+(lens-this.fov)*blend(5,step);
    return this;
  }
}
