import { Vector3, Matrix4, MathUtils } from 'three';
import { HelicopterCamera } from './helicopter-camera.js';
import {forestSites} from './sweden-stage.js';
import {mallorcaSites} from './mallorca-stage.js';
import {icelandSites} from './iceland-stage.js';
import {brasilSites} from './brasil-stage.js';
import {winterSites} from './winter-pass.js';

const legacyZoom={'topdown-1.2':1.2,'topdown-1.4':1.4};
const OVERHEAD_OFFSET=new Vector3(24,48,24),UP=new Vector3(0,1,0),ORIGIN=new Vector3();
const CENTER_LIMIT=.16;
const motionPreference=()=>typeof globalThis.matchMedia==='function'?globalThis.matchMedia('(prefers-reduced-motion: reduce)'):null;

/** Velocity-led framing: rotating the car in a drift must not spin the view. */
export class CameraRig {
  constructor({reducedMotionQuery=motionPreference()}={}) {
    // MediaQueryList.matches stays current without change listeners. Reading it
    // on each camera update also handles a preference changed while suspended.
    this.reducedMotionQuery=reducedMotionQuery;
    this.focus = new Vector3();
    this.position = new Vector3();
    this.look = new Vector3();
    this.elevatedAim = new Vector3();
    this.travelHeading = 0;
    this.fov = 45;
    this.initialized = false;
    this.velocity = new Vector3(); this.desiredFocus = new Vector3();
    this.delta = new Vector3(); this.offset = new Vector3(); this.desiredPosition = new Vector3();
    this.car=new Vector3();this.desiredLead=new Vector3();this.lookAhead=new Vector3();this.framedLead=new Vector3();
    this.smoothedOffset=new Vector3();this.framingOffset=new Vector3();this.rotation=new Matrix4();
    this.shakenOffset=new Vector3();this.contactOffset=new Vector3();this.contactVelocity=new Vector3();this.lastEdgeHitId=0;
    this.right=new Vector3();this.up=new Vector3();this.backward=new Vector3();
  }

  update(dt, drive, mode = 'topdown', reset = false, aspect = 16 / 9, circuit, groundAt) {
    this.updateContact(dt,drive,reset);
    if(mode==='helicopter'){
      this.flight??=new HelicopterCamera();
      if(reset||this.mode!==mode)this.flight.reset();
      this.mode=mode;
      this.initialized=false;
      const flight=this.flight.update(dt,drive,aspect,groundAt,!!this.reducedMotionQuery?.matches);
      flight.contactOffset.copy(this.contactOffset).multiplyScalar(.85);
      return flight;
    }
    if(mode==='chase-rally')return this.updateRally(dt,drive,reset,aspect,circuit);
    if(mode==='chase-high'||mode==='chase-center'){
      if(this.timeAttack&&circuit&&!this.reducedMotionQuery?.matches)this.updateTimeAttack(dt,drive,reset,aspect,circuit);
      else this.updateOverhead(dt,drive,'chase-high',reset,aspect,circuit);
      // Aiming at the car rotates the elevated camera in place. Keep its original
      // aim for the next frame's suspension and for the shared impact response.
      this.elevatedAim.copy(this.look);
      if(mode==='chase-center')this.look.set(drive.x,(drive.y||0)+.5,drive.z);
      return this;
    }
    if(mode!=='chase')return this.updateOverhead(dt,drive,mode,reset,aspect,circuit);
    const initialize = reset || !this.initialized;
    const velocity = this.velocity.set(drive.vx, 0, drive.vz);
    const speed = velocity.length();
    const lead = speed > 0.01 ? velocity.multiplyScalar(Math.min(5.5, speed * 0.3) / speed) : velocity;
    const desiredFocus = this.desiredFocus.set(drive.x, (drive.y||0)+0.5, drive.z).add(lead);
    if (initialize) {
      this.focus.copy(desiredFocus);
      this.travelHeading = speed > 1 ? Math.atan2(drive.vx, drive.vz) : drive.heading;
    } else {
      this.focus.lerp(desiredFocus, 1 - Math.exp(-2.4 * dt));
      // Keep the car in a bounded area without locking it to the screen center.
      const delta = this.delta.set(drive.x, (drive.y||0)+0.5, drive.z).sub(this.focus);
      if (delta.length() > 6) this.focus.addScaledVector(delta, 1 - 6 / delta.length());
      if (speed > 1) {
        const diff = Math.atan2(Math.sin(Math.atan2(drive.vx, drive.vz) - this.travelHeading), Math.cos(Math.atan2(drive.vx, drive.vz) - this.travelHeading));
        this.travelHeading += diff * (1 - Math.exp(-1.8 * dt));
      }
    }
    // Extra distance on a narrow screen preserves room on both sides of a slide.
    const zoom = Math.max(1, Math.sqrt(1 / Math.max(0.3, aspect)));
    const offset = this.offset;
    const distance = (22 + Math.min(speed, 24) * 0.12) * zoom;
    offset.set(-Math.sin(this.travelHeading) * distance, 18 * zoom, -Math.cos(this.travelHeading) * distance);
    const fov = 51;
    const desiredPosition = this.desiredPosition.copy(this.focus).add(offset);
    const alpha = initialize ? 1 : 1 - Math.exp(-3.5 * dt);
    this.position.lerp(desiredPosition, alpha);
    this.look.lerp(this.focus, alpha);
    this.fov = initialize ? fov : MathUtils.damp(this.fov, fov, 4, dt);
    this.initialized = true;
    this.mode=mode;
    return this;
  }

  // Low chase boom. Follow momentum through a slide and keep the chassis
  // anchored to the lower third, even when the road turns under a crest.
  updateRally(dt,drive,reset,aspect,circuit){
    const snap=reset||!this.initialized||this.mode!=='chase-rally'||drive.respawned;
    const quiet=this.reducedMotionQuery?.matches;
    const speed=Math.hypot(drive.vx,drive.vz),pace=quiet?.45:MathUtils.smoothstep(speed,2,40);
    const portrait=MathUtils.clamp((1.32-aspect)/.88,0,1);
    const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
    const slip=angle(Math.atan2(drive.vx,drive.vz)-drive.heading);
    const course=drive.heading+(drive.reversing?0:.73*MathUtils.clamp(slip,-1,1)*MathUtils.smoothstep(speed,1,6));
    const lag=angle(this.travelHeading-course);
    this.travelHeading=course+(snap?0:MathUtils.clamp(lag*Math.exp(-(quiet?12:6.4)*dt),-.56,.56));
    const sx=Math.sin(this.travelHeading),sz=Math.cos(this.travelHeading);
    const distance=6.35+2.8*portrait+pace*1.32;
    const u=drive.progress??drive.road?.progress;
    const road=circuit&&Number.isFinite(u)?circuit.at(u):null;
    const y=drive.y||0;
    const slope=road?MathUtils.clamp((road.grade||0)*Math.cos(road.heading-this.travelHeading),-.34,.34):0;
    const height=2.82+.67*portrait+.29*pace;
    const rise=Math.max(2.12,height-slope*distance*.84);
    this.boomHeight=snap?rise:MathUtils.damp(this.boomHeight,rise,8,dt);
    this.position.set(drive.x-distance*sx,y+this.boomHeight,drive.z-distance*sz);
    // Aim above the roof by an angular offset. Vertical FOV widens at speed
    // without moving the visual anchor on narrow screens.
    const aperture=50+8*portrait+8*pace;
    this.fov=snap?aperture:MathUtils.damp(this.fov,aperture,4,dt);
    const dip=Math.atan2(this.boomHeight-.66,distance)-Math.atan((.31-.06*portrait)*Math.tan(this.fov*Math.PI/360));
    this.look.set(drive.x,this.position.y-distance*Math.tan(dip),drive.z);
    this.focus.copy(this.look);
    this.mode='chase-rally';this.initialized=true;
    return this;
  }

  // Keep the next bend in shot even if a wall contact spins the car around.
  // The vehicle stays low in the frame, leaving road visible above the thumbs.
  updateTimeAttack(dt,drive,reset,aspect,circuit){
    const initialize=reset||!this.initialized||this.mode!=='chase-high';
    const speed=Math.hypot(drive.vx,drive.vz);
    const pace=Math.min(1,speed/26);
    const u=drive.progress??drive.road?.progress??0;
    const road=circuit.at(u+(2+pace*3)/circuit.length);
    const slip=Math.atan2(drive.vx,drive.vz)-road.heading;
    const correction=MathUtils.clamp(Math.atan2(Math.sin(slip),Math.cos(slip)),-.75,.75);
    const desired=road.heading+correction*.32*Math.min(1,speed/6);
    const turn=desired-this.travelHeading;
    this.travelHeading=initialize?desired:this.travelHeading+Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-6*dt));
    const pass=circuit.config?.nord&&winterSites(circuit);
    let lake=0,overlook=0,stone=0,bore=0,launch=0;
    if(pass){
      const m=u*circuit.length;
      const vista=(start,peak,leave,end)=>MathUtils.smoothstep(m,start,peak)*(1-MathUtils.smoothstep(m,leave,end));
      if(circuit.config.spring){
        bore=vista(pass.tunel-62,pass.tunel-9,pass.rampa+11,pass.rampa+65);
        launch=vista(pass.rampa+28,pass.rampa+96,pass.span.lip,pass.esqui+46);
        overlook=vista(pass.rampa+14,pass.rampa+88,pass.esqui+665,pass.fiesta);
        stone=.34*vista(pass.fiesta-30,pass.fiesta+60,pass.fiesta+119,pass.fiesta+181);
      }else{
        lake=vista(pass.cascada-33,pass.cascada+34,pass.cascada+75,pass.cascada+122);
        overlook=vista(pass.balcon-80,pass.balcon+65,pass.cima+52,pass.bajada+125);
        stone=vista(pass.piedra-39,pass.piedra+32,pass.piedra+61,pass.piedra+122);
      }
    }
    let mill=0,boat=0;
    if(circuit.config.sweden){
      const sites=forestSites(circuit),m=u*circuit.length;
      const view=(site,a,b)=>MathUtils.smoothstep(m,site.from-a,site.from-6)*
        (1-MathUtils.smoothstep(m,site.to-24,site.to+b));
      mill=view(sites.mill,65,26);
      boat=view(sites.lake,39,10);
    }
    // Reveal the lake through the gap in the blossom. Return to the high
    // view before the second apex so the exit stays legible on a phone.
    const m=u*circuit.length;
    const reveal=(a,b,c,d)=>MathUtils.smoothstep(m,a,b)*(1-MathUtils.smoothstep(m,c,d));
    const fuji=circuit.config.japan==='lake'?reveal(30,88,139,214):0;
    const rail=circuit.config.japan==='train'?reveal(26,65,122,164):0;
    let sea=0,falls=0,vent=0,downhill=0;
    if(circuit.config.iceland){
      const {agujas,espuma,laguna,luces,pozas,geyser,vapor,puente,crater,glaciar,puerto,descenso,salto,lengua,caida,fuente}=icelandSites(circuit);
      const vista=at=>reveal(at-63,at+8,at+103,at+179);
      if(agujas)sea=.92*vista(agujas)+.64*vista(espuma);
      if(laguna)sea=1.02*vista(laguna)+1.04*vista(luces);
      if(pozas)sea=.36*(vista(pozas)+vista(geyser)+vista(vapor));
      if(puente){
        sea=.21*vista(puente);
        vent=reveal(crater-66,crater-3,crater+40,crater+101);
      }
      if(glaciar)sea+=.25*reveal(glaciar-25,glaciar+14,puerto-38,puerto+12);
      const drop=descenso??caida??fuente,exit=salto??lengua??espuma??vapor;
      downhill=reveal(drop-40,drop+41,exit-69,exit);
    }
    if(circuit.config.brasil){
      const {orla,catarata,velo,rapidos}=brasilSites(circuit);
      const cascade=at=>reveal(at-51,at+16,at+71,at+137);
      if(orla){sea=reveal(orla-55,orla+65,circuit.length-62,circuit.length);falls=cascade(catarata);}
      if(velo)falls=cascade(rapidos)-cascade(velo);
    }
    // Tilt down only on approaches with a long sightline. Stay above the
    // car in hairpins, and follow it inside both covered passages.
    let pan=0,wide=0;
    if(circuit.config.mallorca){
      const s=mallorcaSites(circuit);
      if(s.seu){
        const cathedral=reveal(s.seu-66,s.seu+20,s.seu+56,s.seu+151);
        const stream=reveal(s.riera+12,s.riera+83,s.riera+202,s.baluard-31);
        const port=reveal(0,43,96,181);
        sea=1.11*cathedral+0.967*port+.43*stream+.57*reveal(s.born-35,s.born+50,s.born+107,s.born+205);
        pan=-.17*stream-0.112*port;
        wide=14*cathedral+13*port+3*stream;
      }else if(s.soller){
        const tram=reveal(s.soller-53,s.soller+31,s.soller+78,s.soller+136);
        const cove=reveal(s.foradada-85,s.foradada,s.foradada+84,s.foradada+157);
        const olives=reveal(s.marges-221,s.marges-132,s.marges+46,s.marges+157);
        const chapel=reveal(circuit.length-157,circuit.length-93,circuit.length,circuit.length+33);
        sea=.47*olives+.91*reveal(0,40,70,130)+1.043*tram+.62*cove+.68*reveal(s.port-32,s.port+36,s.port+93,s.port+176)+.94*chapel;
        bore=reveal(s.soller+67,s.soller+96,s.soller+148,s.soller+207);
        downhill=.63*reveal(s.cim-55,s.cim+38,s.cim+92,s.cim+157);
        wide=9*olives+10*tram+7*chapel+10*cove+6*reveal(s.coll-69,s.coll+43,s.port-183,s.port-60);
        pan=.092*cove-.093*tram;
      }else{
        // In the port, leave room for the façades first, then the beach.
        const moll=reveal(4,38,64,119),shore=reveal(68,119,147,204);
        const tower=reveal(s.albercutx-91,s.albercutx-22,s.albercutx+61,s.albercutx+118);
        const inlet=reveal(s.baixada+61,s.baixada+121,s.baixada+170,s.baixada+235);
        const cape=reveal(s.meta-73,s.meta+10,circuit.length,circuit.length+53);
        const sunset=reveal(s.platja-92,s.platja+42,s.platja+95,s.platja+196);
        const cliffs=reveal(s.colomer-80,s.colomer+5,s.colomer+65,s.colomer+141);
        sea=.804*inlet+.72*reveal(7,46,123,203)+.69*cliffs+1.018*tower+.83*sunset+1.065*cape;
        bore=reveal(s.fumat-4,s.fumat+51,s.fumat+168,s.fumat+234);
        wide=13*moll+12*shore+14*inlet+9*tower+12*cape+8*sunset+8*cliffs;
        pan=.182*moll-.143*shore-.264*inlet-.12*cape-.08*tower+.075*cliffs-.13*reveal(7,46,123,203)-.10*sunset;
      }
    }
    const yaw=this.travelHeading+pan-.29*stone+.324*launch+.16*mill-.11*boat+.056*fuji+.132*sea+.195*falls;
    const sin=Math.sin(yaw),cos=Math.cos(yaw);
    const distance=MathUtils.clamp(33*Math.sqrt(.95/Math.max(.3,aspect)),31,52)*(1+.32*lake+.18*overlook+.1*stone+.173*mill+.04*boat);
    const lead=distance*(.133+.026*pace+.069*fuji+.03*rail+.054*sea+.049*downhill);
    this.focus.set(drive.x+sin*lead,(drive.y||0)+.45,drive.z+cos*lead);
    this.focus.x+=3.87*lake;
    if(mill||boat||sea||falls){
      const shift=8.9*pan+2.73*mill-1.46*boat+1.37*sea+2.86*falls;
      this.focus.x+=cos*shift;this.focus.z-=sin*shift;
    }
    this.look.copy(this.focus);
    const back=.793-.244*fuji-.12*rail-.206*sea-.051*Math.abs(falls)-.19*vent;
    this.position.set(-back*sin,.61-.477*fuji-.267*rail-.493*sea-.17*Math.abs(falls)-.54*vent,-back*cos).multiplyScalar(distance).add(this.look);
    // Drop inside the tunnel before the portal fills the chase view. The
    // exit climbs back out in time to see the broken bridge and landing.
    this.position.y-=(launch*.139+mill*.084+boat*.045+.19*downhill)*distance;
    this.look.y+=distance*(.054*vent-.025*downhill);
    if(bore){
      this.position.x+=bore*(drive.x-sin*8.7-this.position.x);
      this.position.y+=bore*((drive.y||0)+3.61-this.position.y);
      this.position.z+=bore*(drive.z-cos*8.7-this.position.z);
      this.look.y+=.28*bore;
    }
    const aperture=46+4*pace+11*bore+wide;
    this.fov=initialize?aperture:MathUtils.damp(this.fov,aperture,4,dt);
    this.mode='chase-high';this.initialized=true;
    return this;
  }

  drivingOffset(drive,running,impact){
    const damage=drive.wear?.severity;
    if(!running||!damage||drive.speed<1||drive.grounded===false||drive.rollover||drive.sink||
       drive.recovering||this.reducedMotionQuery?.matches)return impact;
    // The same distance phase as steering shake, plus a quicker chassis
    // harmonic. Never integrate the rattle into the collision spring.
    const t=drive.damageTravel??0;
    const k=.018*damage*MathUtils.smoothstep(drive.speed,1,24);
    const lateral=k*(.79*Math.sin(t*1.19)+.27*Math.sin(t*1.99));
    const h=drive.heading;
    return this.shakenOffset.set(lateral*Math.cos(h),.62*k*Math.sin(1.63*t),-lateral*Math.sin(h)).add(impact);
  }

  queueContact(nx,nz,strength){
    if(!this.pendingContact||strength>this.pendingContact.strength)this.pendingContact={nx,nz,strength};
  }

  updateContact(dt,drive,reset){
    const event=drive.edgeHitId||0, bump=drive.contactPulse;
    const hit=event>0&&event!==this.lastEdgeHitId;
    let fresh=this.pendingContact;
    if(bump&&bump!==this.lastPulse&&(!fresh||bump.strength>fresh.strength))fresh=bump;
    this.lastEdgeHitId=event;this.lastPulse=bump;this.pendingContact=null;
    const x=this.contactOffset,v=this.contactVelocity;
    if(reset||this.reducedMotionQuery?.matches===true){
      x.set(0,0,0);v.set(0,0,0);this.trunkRattle=false;return;
    }
    // Exact damped oscillation. Decay the previous hit before applying the new
    // displacement, including on a render frame with no elapsed time.
    const t=MathUtils.clamp(dt,0,.25),w=this.trunkRattle?50:57,k=this.trunkRattle?8:14,fade=Math.exp(-k*t);
    const s=fade*Math.sin(w*t)/w,c=fade*Math.cos(w*t);
    this.delta.copy(x);
    x.multiplyScalar(c+k*s).addScaledVector(v,s);
    v.multiplyScalar(c-k*s).addScaledVector(this.delta,-(k*k+w*w)*s);
    if(!hit&&!fresh){
      if(x.lengthSq()+v.lengthSq()<1e-12){x.set(0,0,0);v.set(0,0,0);}
      return;
    }
    const edge=hit?(drive.edgeImpact||0):0;
    const usePulse=fresh&&fresh.strength>edge;
    const strength=MathUtils.clamp(usePulse?fresh.strength:edge,0,1);
    const nx=usePulse?fresh.nx:drive.edgeNormalX||0,nz=usePulse?fresh.nz:drive.edgeNormalZ||0;
    // One short, cross-axis rattle as the trunk breaks, even on a small hop.
    const trunk=this.trunkRattle=!!fresh?.trunk;
    const kick=trunk?.043+.13*strength:.019+.078*strength;
    const cross=kick*(trunk?33:16);
    x.x-=nx*kick;x.z-=nz*kick;x.y+=kick*(trunk?.58:.23);
    x.clampLength(0,trunk?.19:.10);
    v.set(-nz*cross,kick*(trunk?27:20),nx*cross);
  }

  limitLead(lead,offset,fov,aspect){
    // Use the same camera basis and perspective division as the rendered view.
    this.rotation.lookAt(offset,ORIGIN,UP);
    this.right.setFromMatrixColumn(this.rotation,0);this.up.setFromMatrixColumn(this.rotation,1);this.backward.setFromMatrixColumn(this.rotation,2);
    const distance=offset.length(),depth=lead.dot(this.backward),vertical=Math.tan(MathUtils.degToRad(fov/2))*CENTER_LIMIT;
    const horizontal=vertical*aspect,x=Math.abs(lead.dot(this.right))-horizontal*depth,y=Math.abs(lead.dot(this.up))-vertical*depth;
    let scale=1;
    if(x>0)scale=Math.min(scale,horizontal*distance/x);
    if(y>0)scale=Math.min(scale,vertical*distance/y);
    return lead.multiplyScalar(scale);
  }

  updateOverhead(dt,drive,mode,reset,aspect,circuit){
    const initialize=reset||!this.initialized||this.mode==='chase-rally',velocity=this.velocity.set(drive.vx,0,drive.vz),speed=velocity.length(),raisedChase=mode==='chase-high';
    this.car.set(drive.x,(drive.y||0)+.5,drive.z);
    const distance=Math.min(12,speed*.45);
    this.desiredLead.copy(velocity).multiplyScalar(speed>.01?distance/speed:0);
    const progress=drive.progress??drive.road?.progress;
    if(circuit&&Number.isFinite(progress)&&speed>1){
      const road=circuit.at(progress),along=velocity.x*Math.sin(road.heading)+velocity.z*Math.cos(road.heading);
      const anticipation=MathUtils.clamp((Math.abs(along)/speed-.35)/.5,0,1)*.65;
      const ahead=circuit.at(progress+Math.sign(along)*distance/circuit.length);
      this.delta.set(ahead.x-road.x,(ahead.y||0)-(road.y||0),ahead.z-road.z);
      this.desiredLead.lerp(this.delta,anticipation);
    }
    if(initialize||this.mode==='chase')this.lookAhead.copy(this.desiredLead);
    else this.lookAhead.lerp(this.desiredLead,1-Math.exp(-3.5*dt));
    if(initialize)this.travelHeading=speed>1?Math.atan2(drive.vx,drive.vz):drive.heading;
    else if(speed>1){
      const turn=Math.atan2(Math.sin(Math.atan2(drive.vx,drive.vz)-this.travelHeading),Math.cos(Math.atan2(drive.vx,drive.vz)-this.travelHeading));
      this.travelHeading+=turn*(1-Math.exp(-1.8*dt));
    }
    const zoom=Math.max(1,Math.sqrt(1/Math.max(.3,aspect)));
    if(raisedChase)this.offset.set(-Math.sin(this.travelHeading)*24,36,-Math.cos(this.travelHeading)*24).multiplyScalar(zoom);
    else this.offset.copy(OVERHEAD_OFFSET).multiplyScalar(zoom/(legacyZoom[mode]||1));
    if(initialize)this.smoothedOffset.copy(this.offset);
    else this.smoothedOffset.copy(this.position).sub(this.mode==='chase-high'?this.elevatedAim:this.look).lerp(this.offset,1-Math.exp(-3.5*dt));
    const fov=raisedChase?48:45;
    this.fov=initialize?fov:MathUtils.damp(this.fov,fov,4,dt);
    // The three zooms share their target; the closest one sets the safe lead.
    if(raisedChase)this.framingOffset.copy(this.offset);
    else this.framingOffset.copy(OVERHEAD_OFFSET).multiplyScalar(zoom/1.4);
    this.limitLead(this.framedLead.copy(this.lookAhead),this.framingOffset,fov,aspect);
    this.limitLead(this.framedLead,this.smoothedOffset,this.fov,aspect);
    this.focus.copy(this.car).add(this.framedLead);this.look.copy(this.focus);
    // Follow translation and elevation immediately. Only anticipation and zoom lag.
    this.position.copy(this.look).add(this.smoothedOffset);
    this.initialized=true;this.mode=mode;
    return this;
  }
}

// Work on the rendered camera only. Feeding adjustments back into the follow
// rig would accumulate them and alter the next frame's suspension and aim.
export function applyCameraProfile(camera,drive,autoFov,profile){
  const fov=profile?.fov??autoFov,zoom=(profile?.zoom??100)/100;
  if(camera.fov!==fov||camera.zoom!==zoom){
    camera.fov=fov;camera.zoom=zoom;camera.updateProjectionMatrix();
  }
  if(!profile)return;
  const {height,distance,tilt}=profile;
  if(height!==100||distance!==100){
    const eye=camera.position,y=drive.y||0;
    const dx=eye.x-drive.x,dz=eye.z-drive.z,dy=eye.y-y;
    const range=Math.hypot(dx,dz),scale=distance/100;
    const raised=dy*height/100;
    eye.set(drive.x+dx*scale,y+raised,drive.z+dz*scale);
    // Keep the car at its original screen height until the player adds pitch.
    const before=Math.atan2(dy-.5,range),after=Math.atan2(raised-.5,range*scale);
    camera.rotateX(before-after);
  }
  if(tilt)camera.rotateX(-MathUtils.degToRad(tilt));
}
