import {gpHeight} from './pocket-gp.js';
import {Circuit} from './circuit.js';

// Keep the certified time-trial sampler independent from the high-density
// projection used on long professional courses. The driving surface and the
// scenery share the same (estimated) northward grade.
class ProCircuit extends Circuit {
  constructor(config){
    super(config);
    this.gp=config.pro.pocket;
    for(const p of this.curve.points)p.y=this.gp?gpHeight(this.gp,p.x,p.z):-p.z*config.pro.slope;
    this.curve.arcLengthDivisions=8192;
    this.curve.updateArcLengths();
    this.length=this.curve.getLength();
    this.count=Math.ceil(this.length/1.25);
    this.samples=this.curve.getSpacedPoints(this.count);
  }
  at(progress,offset=0){
    const a=super.at(progress,offset);
    if(this.gp){
      const {x,z,normal:n}=a;
      a.y=gpHeight(this.gp,x,z);
      a.bank=Math.atan(gpHeight(this.gp,x+n.x*.5,z+n.z*.5)-gpHeight(this.gp,x-n.x*.5,z-n.z*.5));
      return a;
    }
    a.y=-a.z*this.config.pro.slope;
    a.bank=Math.atan(-a.normal.z*this.config.pro.slope);
    return a;
  }
  nearest(x,z,options={}){
    // A fixed physics tick covers less than one sample. Search a local
    // 70 m interval, with the full sampler for initial picks and relocations.
    const hint=options.progress;
    let road;
    if(hint!=null&&options.window==null&&options.exclude==null){
      const center=Math.round(hint*this.count);
      let best=25**2;
      for(let j=center-28;j<center+28;j++){
        const i=(j+this.count)%this.count,a=this.samples[i],b=this.samples[i+1];
        const dx=b.x-a.x,dz=b.z-a.z,len2=dx*dx+dz*dz;
        const v=Math.min(1,Math.max(0,((x-a.x)*dx+(z-a.z)*dz)/len2));
        const px=a.x+v*dx,pz=a.z+v*dz,d2=(px-x)**2+(pz-z)**2;
        if(d2>=best)continue;
        best=d2;
        road={x:px,z:pz,dx,dz,progress:(i+v)/this.count};
      }
      if(road){
        const len=Math.hypot(road.dx,road.dz);
        const tx=road.dx/len,tz=road.dz/len;
        road={x:road.x,z:road.z,tx,tz,nx:tz,nz:-tx,distance:Math.sqrt(best),
          offset:(x-road.x)*tz-(z-road.z)*tx,progress:road.progress,supported:true,gap:null};
      }
    }
    road??=super.nearest(x,z,options);
    if(this.gp){
      const h=gpHeight(this.gp,x,z);
      const dx=gpHeight(this.gp,x+.5,z)-gpHeight(this.gp,x-.5,z);
      const dz=gpHeight(this.gp,x,z+.5)-gpHeight(this.gp,x,z-.5);
      road.y=h;road.grade=dx*road.tx+dz*road.tz;
      road.bank=Math.atan(dx*road.nx+dz*road.nz);
      return road;
    }
    const slope=this.config.pro.slope;
    road.grade=-road.tz*slope;
    road.bank=Math.atan(-road.nz*slope);
    road.y=-z*slope;
    return road;
  }
}

export const raceCircuit=config=>config.pro?new ProCircuit(config):new Circuit(config);
