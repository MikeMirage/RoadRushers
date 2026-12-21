import {Vector3} from 'three';
import {AutoBox} from '../studio/p2/gearbox.js';
import {FINISH_CROSS,FINISH_CUT,FINISH_DURATION,slideToBoard,finishCamera} from './rally-finish.js';
import {HelicopterCamera} from './helicopter-camera.js';
import {portHouseMetres} from './mallorca-formentor.js';
import {GhostGrid} from './ghost-grid.js';
import {RallyTape} from './rally-tape.js';
import {flareBeats} from './rally-jets.js';
import {rallyFestival} from './rally-festival.js';
import {smoothStep} from './rally-stage.js';

const mix=(a,b,t)=>a+(b-a)*t;
const label=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');

// Anchor the two pre-start shots to the field, not whichever lane the
// player was awarded. Keep the front camera inside the gantry opening.
export function frameRallyGrid(racers,shot,aspect,zoom,pos,look){
  const lead=racers.find(r=>r.slot===0).drive,other=racers.find(r=>r.slot===1).drive;
  const f=Math.sin(lead.heading),g=Math.cos(lead.heading);
  if(shot===3){
    const x=(lead.x+other.x)/2,z=(lead.z+other.z)/2;
    const span=Math.max(11,8.3/Math.max(.34,aspect));
    pos.set(x+span*f,lead.y+3.15,z+span*g);
    look.set(x,lead.y+2.18,z);
    return mix(62,54,zoom);
  }
  // A higher rear shot lets a player starting mid-pack see both rows.
  look.set(0,0,0);
  for(const {drive} of racers)look.add(drive);
  look.multiplyScalar(1/racers.length);
  const rows=racers.length/2;
  const distance=Math.max(9,7.9/Math.max(.34,aspect))+(rows-1)*1.9;
  pos.set(look.x-distance*f,look.y+(rows===1?3.4:6+rows*2.5),look.z-distance*g);
  look.y+=rows===1?1.9:.7;
  return mix(59,52,zoom);
}

export function finishCelebration(first,elapsed,crossing){
  if(!Number.isFinite(first))return crossing;
  const age=elapsed-first;
  // The main shot is unique. Late arrivals see the tail of the rolling
  // confetti and spark waves rather than another winner's blast.
  return age<0?-1:age<2.5?age:.76+(age-2.5)%1.74;
}

export class RallyFilm{
  constructor(world,circuit,race,onFlare){
    this.onFlare=onFlare;this.volley=0;
    this.world=world;this.circuit=circuit;this.race=race;
    this.rivals=race?.rivals||[];
    this.tape=new RallyTape();
    this.reduced=world.cameraRig.reducedMotionQuery?.matches;
    this.festival=rallyFestival(world,circuit);
    this.eye=new Vector3();this.target=new Vector3();
    const panel=document.createElement('aside');
    this.panel=panel;panel.className='rally-screen';panel.setAttribute('aria-label','Retransmisión del rally');panel.hidden=true;
    panel.innerHTML='<div><b></b><time></time><button type="button" data-film="camera" aria-label="Fijar cámara de helicóptero" aria-pressed="false">Helicóptero</button></div><footer><progress max="1"></progress><button type="button" data-film="pause">Pausa</button><button type="button" data-film="close">Ver resultados</button></footer>';
    this.meter=panel.querySelector('progress');
    this.resume=panel.querySelector('[data-film=pause]');
    this.cameraButton=panel.querySelector('[data-film=camera]');
    this.cameraButton.onclick=()=>this.toggleFlight();
    this.timer=panel.querySelector('time');
    this.resume.onclick=()=>this.toggle();
    panel.querySelector('[data-film=close]').onclick=()=>this.stop();
    document.body.append(panel);
  }
  get foreground(){return !!this.mode&&this.mode!=='backdrop';}
  backdrop(){
    this.mode='backdrop';this.arrival=false;this.paused=false;this.anchor=null;
    this.time=Math.min(this.tape.duration*.17,2.32);
    this.world.resetDrivingEffects();this.world.cameraReady=false;
  }
  capture(t,drive,force=false){this.tape.record(t,drive,this.rivals,force);}
  setChallenge(challenge){
    this.challenge=challenge;
    if(challenge&&this.world.ghost&&!this.ghostGrid)this.ghostGrid=new GhostGrid(this.world,this.circuit);
  }
  start(drive){this.volley=0;this.tape.clear();this.capture(0,drive);}
  play(mode,onEnd,report){
    if(!this.tape.duration||mode==='arrival'&&this.reduced){onEnd?.();return;}
    this.mode=mode;this.time=0;this.paused=false;this.done=onEnd;this.anchor=null;
    this.arrival=mode==='arrival';this.panel.hidden=false;
    this.panel.querySelector('b').textContent=this.arrival?'META':'REPETICIÓN';
    this.aerial=false;
    this.flight?.reset();
    this.cameraButton.hidden=this.arrival||!!this.reduced;
    this.cameraButton.setAttribute('aria-pressed','false');
    this.timer.textContent=this.arrival?'':label(0);
    this.meter.hidden=this.arrival;this.resume.textContent='Pausa';
    document.body.dataset.rallyFilm=mode;
    this.world.cameraReady=false;
    // Discard the live trail from beyond the cut, keeping existing damage
    // for the short finish shot. A full replay starts from a clean grid.
    this.screenAge=-1;
    if(this.arrival){
      this.end=this.circuit.at(1);
      this.wall=this.festival.prepareResult(report??{totalTime:this.tape.duration});
      this.world.driftEffects?.reset();
    }else this.world.resetDrivingEffects();
    this.panel.querySelector('[data-film=close]').focus({preventScroll:true});
  }
  toggleFlight(){
    if(this.mode!=='replay'||this.reduced)return;
    this.aerial=!this.aerial;
    this.cameraButton.setAttribute('aria-pressed',String(this.aerial));
  }
  toggle(){
    if(!this.mode)return;
    this.paused=!this.paused;this.resume.textContent=this.paused?'Seguir':'Pausa';
  }
  stop(silent=false){
    if(!this.mode)return;
    this.screenAge=-1;this.slideBox=null;this.wall=null;this.festival.hideResult();
    this.mode=null;this.panel.hidden=true;delete document.body.dataset.rallyFilm;
    for(const rival of this.rivals)delete rival.replayPose;
    this.world.cameraReady=false;
    const done=this.done;this.done=null;
    if(!silent){
      if(!this.reduced)this.backdrop();
      document.querySelector('#result-content h2')?.focus({preventScroll:true});
      done?.();
    }
  }
  dispose(){this.stop(true);this.ghostGrid?.dispose();this.festival.dispose();this.panel.remove();delete document.body.dataset.rallyGrid;}
  frame(dt,normal,countdown,raceClock){
    const duration=this.tape.duration;
    this.grid=!this.reduced?countdown:0;
    let pose=normal,fx=-1;
    this.delta=dt;
    if(this.mode){
      this.delta=this.paused?0:dt*(this.foreground?1:.82);
      this.time+=this.delta;
      if(this.time>=(this.arrival?(this.wall?.duration??FINISH_DURATION):duration)){
        if(this.foreground)this.stop();
        else{
          this.time%=duration;this.anchor=null;
          this.world.resetDrivingEffects();this.world.cameraReady=false;
        }
      }
      if(this.mode){
        const t=this.time;
        const motion=this.arrival?duration+(Math.min(t,FINISH_CUT)-FINISH_CROSS)*.48:t;
        const sample=Math.min(duration,Math.max(0,motion));
        pose=this.tape.sample(sample,this.rivals);
        if(this.arrival){
          fx=t-FINISH_CROSS;
          if(t>=FINISH_CUT){
            if(this.screenAge<0){
              this.world.driftEffects?.reset();
              // Release the pedal and downshift independently of the recorded
              // crossing. Never leave the engine at the finish-line RPM.
              this.slideBox=Object.assign(new AutoBox(),pose.transmission);
            }
            this.screenAge=t-FINISH_CUT;
            // The hero shot is a separate take. A paused last tape sample must
            // never park a competitor in the player's braking area.
            for(const r of this.rivals??[])r.replayPose={offStage:true};
            pose=slideToBoard(this.end,pose,this.screenAge);
            pose.transmission=this.slideBox.step(this.delta,pose.speed,0,pose.braking);
          }else{
            // Continue the recorded crossing just beyond the timing line.
            this.delta*=.48;
            const coast=Math.max(0,motion-duration);
            for(const p of [pose,...this.rivals.map(r=>r.replayPose)]){
              if(p&&!p.offStage){p.x+=p.vx*coast;p.z+=p.vz*coast;}
            }
          }
        }else if(this.foreground){
          this.meter.value=t/duration;
          this.timer.textContent=label(t)+' / '+label(duration);
          fx=t-duration+.22;
        }
      }
    }
    const elapsed=this.mode==='backdrop'?-1:this.mode&&!this.arrival?this.time:raceClock??(this.tape.duration||-1);
    if(!this.mode&&!this.reduced&&raceClock>=0){
      while(this.volley<flareBeats.length&&raceClock>=flareBeats[this.volley]){
        if(raceClock-flareBeats[this.volley]<.28)this.onFlare?.(this.volley);
        this.volley++;
      }
    }
    this.opening=!this.mode&&!this.reduced&&(!pose.progress||pose.progress<.06||pose.progress>.91)
      ?countdown?1:elapsed>=0?1-smoothStep(.85,2.98,elapsed):0:0;
    // A group finish has one celebration clock. Intervals are timed separately.
    const first=this.race&&!this.race.qualifying?this.race.finishers?.[0]?.finishTime:null;
    const party=finishCelebration(first,this.arrival?duration+fx:elapsed,fx);
    this.festival.update(pose,this.delta,fx,countdown,elapsed,this.reduced,this.screenAge,this.launchHeight,party);
    return pose;
  }
  camera(normal,p,aspect){
    if(this.reduced)return normal;
    if(!this.mode||this.time<.15)this.launchHeight=normal.position.y-p.y;
    // Keep the crowd and jets in frame for the first few metres only.
    const launchFov=normal.fov*(1+.35*(this.opening||0)*smoothStep(1.06,.44,aspect));
    if(this.grid&&this.ghostGrid?.motion)return this.ghostGrid.camera({...normal,fov:launchFov},aspect,this.grid);
    if(!this.mode&&!this.grid)return launchFov===normal.fov?normal:{...normal,fov:launchFov};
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
      if(shot>=2&&this.race?.racers?.length>=2&&!this.race.qualifying){
        fov=frameRallyGrid(this.race.racers,shot,aspect,zoom,pos,look);
      }else if(shot===3){
        move(pos,4.7*portrait,3.32,17.4*portrait);
        move(look,0,2.32,1.9);
        fov=mix(61,51,zoom);
      }else if(shot===2){
        move(pos,-1.44*portrait,1.58,-6.61*portrait);
        move(look,0,2.36,.39);
        fov=mix(57,50,zoom);
      }else{
        // Pull back along the selected gameplay optical axis. Both
        // framing and its derivative match the playing camera at GO.
        pos.copy(normal.position);
        look.copy(normal.look);
        fov=mix(.84*normal.fov,launchFov,smoothStep(0,.36,u));
      }
    }else if(this.arrival){
      const t=this.time;
      if(this.screenAge>=0)fov=finishCamera(this.end,this.screenAge,aspect,pos,look);
      else{
        const end=this.circuit.at(1,Math.min(5,this.circuit.widthAt(1)*.37));
        pos.set(end.x+end.tangent.x*6.5,end.y+1.9,end.z+end.tangent.z*6.5);
        fov=46+7*smoothStep(0,1.65,t);
      }
    }else{
      const t=this.time,index=Math.floor(t/3.8),u=t/3.8-index;
      // Two beats give the aircraft room to arc through the bend. The
      // operator can lock this view at any point without seeking the tape.
      const slot=index%6;
      // Stay between the palms as the car passes the three arches.
      if(this.mode==='replay'&&!this.aerial&&this.circuit?.config?.mallorca==='formentor'&&
          !p.rollover&&!p.sink&&!p.recovering&&Math.abs(p.x)<7.5){
        const dz=p.z-portHouseMetres;
        if(dz>-32&&dz<24&&p.progress*this.circuit.length<105){
          const narrow=smoothStep(1.48,.5,aspect);
          // The two boats frame the middle arch. Ease back onto the sand,
          // then pick up the car again as it exits past the first cafés.
          const lane=smoothStep(-7,-1,p.x),span=9+12*lane;
          const reveal=1-smoothStep(1+3.25*lane,span,Math.abs(dz));
          // Let the car cross the central arch while the camera steadies
          // for a beat. Resume following it before it reaches the edge.
          const pan=1-(.68+.115*lane)*(1-smoothStep(2,5.95+3.6*lane,Math.abs(dz)));
          const pullback=13.91-.97*narrow;
          pos.set(-8.5-pullback*reveal,1.39+.43*narrow+.43*reveal,portHouseMetres-(.82-.43*lane)*dz*reveal*pan);
          look.set(p.x,p.y+1.06+(.37+.21*narrow)*reveal,portHouseMetres+dz*pan+.23*(1-reveal));
          fov=32+19*reveal+(19-12*reveal)*narrow;
          return {position:pos,look,fov,contactOffset:normal.contactOffset};
        }
      }
      if(this.mode==='replay'&&(this.aerial||slot===2||slot===3)){
        this.flight??=new HelicopterCamera();
        if(this.time<this.lastFlight||this.time-this.lastFlight>.25)this.flight.reset();
        this.lastFlight=this.time;
        return this.flight.update(this.paused?0:this.delta,p,aspect,this.world.rally?.at);
      }
      const shot=this.mode==='replay'?(slot>=4?slot-2:slot):index%5;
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
        if(this.mode==='backdrop')move(pos,(4.65-4.5*u)*portrait,3.6+1.38*u,(-6.2-3*u)*portrait);
        else move(pos,(3.2-4*u)*portrait,2.12+1.72*u,(-6.2-3*u)*portrait);
        move(look,0,.84,1.1);fov=51;
      }
    }
    if(this.mode==='backdrop'){
      // Hold the action clear of the lower result rail. A higher lens also
      // keeps the crest of a dune from masking the tyres in the opening cut.
      pos.y=Math.max(pos.y,p.y+3.22);
      look.y-=.44;
      if(aspect<.71)fov=Math.min(64,fov*1.09);
    }
    const ground=this.world.rally?.at?.(pos.x,pos.z)?.height;
    if(Number.isFinite(ground))pos.y=Math.max(pos.y,ground+.78);
    return {position:pos,look,fov,contactOffset:normal.contactOffset};
  }
}
