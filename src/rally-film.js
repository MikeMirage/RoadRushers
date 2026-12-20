import {Vector3} from 'three';
import {RallyTape} from './rally-tape.js';
import {rallyFestival} from './rally-festival.js';
import {smoothStep} from './rally-stage.js';

const mix=(a,b,t)=>a+(b-a)*t;
const label=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');

export class RallyFilm{
  constructor(world,circuit,race){
    this.world=world;this.circuit=circuit;this.race=race;
    this.rivals=race?.rivals||[];
    this.tape=new RallyTape();
    this.reduced=world.cameraRig.reducedMotionQuery?.matches;
    this.festival=rallyFestival(world,circuit);
    this.eye=new Vector3();this.target=new Vector3();
    const panel=document.createElement('aside');
    this.panel=panel;panel.className='rally-screen';panel.setAttribute('aria-label','Retransmisión del rally');panel.hidden=true;
    panel.innerHTML='<div><b></b><time></time></div><footer><progress max="1"></progress><button type="button" data-film="pause">Pausa</button><button type="button" data-film="close">Ver resultados</button></footer>';
    this.meter=panel.querySelector('progress');
    this.resume=panel.querySelector('button');
    this.timer=panel.querySelector('time');
    this.resume.onclick=()=>this.toggle();
    panel.querySelector('[data-film=close]').onclick=()=>this.stop();
    document.body.append(panel);
  }
  capture(t,drive,force=false){this.tape.record(t,drive,this.rivals,force);}
  start(drive){this.tape.clear();this.capture(0,drive);}
  play(mode,onEnd){
    if(!this.tape.duration||mode==='arrival'&&this.reduced){onEnd?.();return;}
    this.mode=mode;this.time=0;this.paused=false;this.done=onEnd;this.anchor=null;
    this.arrival=mode==='arrival';this.panel.hidden=false;
    this.panel.querySelector('b').textContent=this.arrival?'META':'REPETICIÓN';
    this.timer.textContent=this.arrival?'':label(0);
    this.resume.hidden=this.meter.hidden=this.arrival;this.resume.textContent='Pausa';
    document.body.dataset.rallyFilm=mode;
    this.world.cameraReady=false;
    // Discard the live trail from beyond the cut, keeping existing damage
    // for the short finish shot. A full replay starts from a clean grid.
    if(this.arrival)this.world.driftEffects?.reset();
    else this.world.resetDrivingEffects();
    this.panel.querySelector('[data-film=close]').focus({preventScroll:true});
  }
  toggle(){
    if(!this.mode||this.arrival)return;
    this.paused=!this.paused;this.resume.textContent=this.paused?'Seguir':'Pausa';
  }
  stop(silent=false){
    if(!this.mode)return;
    this.mode=null;this.panel.hidden=true;delete document.body.dataset.rallyFilm;
    for(const rival of this.rivals)delete rival.replayPose;
    this.world.cameraReady=false;
    const done=this.done;this.done=null;
    if(!silent){
      document.querySelector('#result-content h2')?.focus({preventScroll:true});
      done?.();
    }
  }
  dispose(){this.stop(true);this.festival.dispose();this.panel.remove();delete document.body.dataset.rallyGrid;}
  frame(dt,normal,countdown){
    const duration=this.tape.duration;
    this.grid=!this.reduced?countdown:0;
    let pose=normal,fx=-1;
    this.delta=dt;
    if(this.mode){
      this.delta=this.paused?0:dt;
      this.time+=this.delta;
      const t=this.time;
      const length=this.arrival?3.15:duration;
      if(t>=length)this.stop();
      else {
        const motion=this.arrival?duration-.65+Math.min(t,3)*.36:t;
        const sample=Math.min(duration,Math.max(0,motion));
        pose=this.tape.sample(sample,this.rivals);
        if(this.arrival){
          this.delta*=.36;
          // Coast beyond the timing line for the reverse angle. These
          // transforms exist only on copies of the rendered poses.
          const coast=Math.max(0,motion-duration);
          for(const p of [pose,...this.rivals.map(r=>r.replayPose)]){
            p.x+=p.vx*coast;p.z+=p.vz*coast;
          }
          fx=t-.47;
        }else{
          this.meter.value=t/duration;
          this.timer.textContent=label(t)+' / '+label(duration);
          fx=t-duration+1.65;
        }
      }
    }
    this.festival.update(pose,this.delta,this.reduced?-1:fx);
    return pose;
  }
  camera(normal,p,aspect){
    if(!this.mode&&!this.grid||this.reduced)return normal;
    const pos=this.eye,look=this.target;
    const f=Math.sin(p.heading),g=Math.cos(p.heading);
    const portrait=Math.max(1,Math.min(1.35,.57/aspect));
    const move=(v,side,h,along)=>v.set(p.x+side*g+along*f,p.y+h,p.z-side*f+along*g);
    move(look,0,.76,0);
    let fov=44;
    if(this.grid){
      // Each digit cuts to a locked camera. Use focal length for the
      // push-ins so there is no orbit or interpolation across an edit.
      const shot=Math.ceil(this.grid);
      const u=shot-this.grid,zoom=.64*u+.36*smoothStep(0,1,u);
      if(shot===3){
        move(pos,2.15*portrait,1.13,5.25*portrait);
        move(look,0,.69,.66);
        fov=mix(53,46,zoom);
      }else if(shot===2){
        move(pos,-3.5*portrait,1.66,-5.12*portrait);
        move(look,0,.79,-.46);
        fov=mix(55,48,zoom);
      }else{
        // Pull back along the selected gameplay optical axis. Both
        // framing and its derivative match the playing camera at GO.
        pos.copy(normal.position);
        look.copy(normal.look);
        fov=mix(.73*normal.fov,normal.fov,smoothStep(0,.99,u));
      }
    }else if(this.arrival){
      const t=this.time;
      if(t<1.65){
        const end=this.circuit.at(1,Math.min(5,this.circuit.widthAt(1)*.37));
        pos.set(end.x+end.tangent.x*6.5,end.y+1.9,end.z+end.tangent.z*6.5);
        fov=46+7*smoothStep(0,1.65,t);
      }else{
        const k=(t-1.65)/1.5;
        move(pos,(-4-k*2)*portrait,2.4+k*3,(-6-k*6)*portrait);
        move(look,0,1.08,.85);fov=48;
      }
    }else{
      const t=this.time,index=Math.floor(t/3.8),u=t/3.8-index;
      const shot=index%5;
      if(p.rollover||p.sink){
        move(pos,8*portrait,6,-10*portrait);fov=48;
      }else if(shot===1||shot===3){
        // Fixed tripod at the actual passing point. Only pan and zoom.
        if(this.anchor?.index!==index){
          const a=this.tape.sample(Math.min(this.tape.duration,(index+.5)*3.8));
          const marker=this.circuit.at(a.progress,(shot===1?-1:1)*(this.circuit.widthAt(a.progress)*.5+.65));
          this.anchor={index,marker};
        }
        const m=this.anchor.marker;
        pos.set(m.x,m.y+(shot===1?1.75:4.2),m.z);
        fov=Math.min(60,Math.max(17,2*Math.atan2(3.22/Math.min(1,aspect),pos.distanceTo(look))*180/Math.PI));
      }else if(shot===2){
        move(pos,(-2.6-3*u)*portrait,1.27+u,5.3*portrait);move(look,0,.68,.5);
      }else if(shot===4){
        move(pos,6-12*u,13+3*u,-9);move(look,0,0,3);
      }else{
        move(pos,(3.2-4*u)*portrait,2.12+1.72*u,(-6.2-3*u)*portrait);
        move(look,0,.84,1.1);fov=51;
      }
    }
    const ground=this.world.rally?.at?.(pos.x,pos.z)?.height;
    if(Number.isFinite(ground))pos.y=Math.max(pos.y,ground+.78);
    return {position:pos,look,fov,contactOffset:normal.contactOffset};
  }
}
