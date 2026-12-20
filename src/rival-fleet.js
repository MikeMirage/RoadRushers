import { placeWreck } from './rally-roll.js';
import { animateVehicle,bindRideOn } from './vehicle-pose.js';
import * as THREE from 'three';
import { buildVehicle } from './vehicles.js';
import { RivalDetail } from './rival-detail.js';
import { ProductionRivalFleet } from './production-rival-fleet.js';

/** All opponents share geometry: one instanced draw per car part, rather than per rival. */
export class RivalFleet {
  constructor(scene,session,glowTexture){
    const groups=new Map();
    for(const rival of session.rivals){const id=rival.drive.vehicle.id;if(!groups.has(id))groups.set(id,[]);groups.get(id).push(rival);}
    if(groups.size>1||[...groups.keys()][0]!==session.vehicle.id){
      this.session=session;this.fleets=[...groups.values()].map(rivals=>new RivalFleet(scene,{...session,vehicle:rivals[0].drive.vehicle,rivals},glowTexture));
      return;
    }
    const source=buildVehicle(session.vehicle,{quality:'rival'}),count=session.rivals.length,ghost=session.interaction==='ghost';
    if(source.representations)return new ProductionRivalFleet(scene,session,glowTexture,source);
    this.scene=scene;this.session=session;this.group=new THREE.Group();this.group.name='rival-fleet';scene.add(this.group);
    (source.wheels||[]).forEach((o,i)=>o.userData.raceRoll=i);(source.frontWheels||[]).forEach((o,i)=>o.userData.raceSteer=i);
    this.source=source;this.parts=[];this.materials=new Set();this.brakes=new THREE.InstancedBufferAttribute(new Float32Array(count),1).setUsage(THREE.DynamicDrawUsage);
    const sources=[];source.group.traverse(o=>{if(o.isMesh)sources.push(o);});
    const materialCache=new Map();
    for(const part of sources){
      const wrap=part.material.userData.workshopWrap;
      const paint=!wrap&&part.material.name==='exterior-paint';
      let material=materialCache.get(part.material);
      if(!material){
        material=part.material.clone();material.transparent=ghost||material.transparent;material.opacity=ghost ? .38 : material.opacity;material.depthWrite=!ghost&&!material.transparent;material.forceSinglePass=true;
        if(paint)material.color.set('#ffffff');
        if(wrap||part.material.userData.carAnime){
          // Three drops compiler callbacks on clone. Preserve the livery
          // and lighting on instanced opponents and on translucent ghosts.
          material.onBeforeCompile=part.material.onBeforeCompile;
          material.customProgramCacheKey=part.material.customProgramCacheKey;
        }
        if((source.brakeMaterials||[]).includes(part.material)){
          material.onBeforeCompile=shader=>{
            shader.vertexShader='attribute float aBrake;\nvarying float vRaceBrake;\n'+shader.vertexShader;
            shader.vertexShader=shader.vertexShader.replace('void main() {','void main() {\nvRaceBrake=aBrake;');
            shader.fragmentShader='varying float vRaceBrake;\n'+shader.fragmentShader;
            shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(2.0,0.012,0.003)*vRaceBrake;');
          };
          material.customProgramCacheKey=()=>`race-brakes-${ghost?'ghost':'solid'}`;
        }
        materialCache.set(part.material,material);this.materials.add(material);
      }
      if((source.brakeMaterials||[]).includes(part.material))part.geometry.setAttribute('aBrake',this.brakes);
      const mesh=new THREE.InstancedMesh(part.geometry,material,count);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.receiveShadow=true;
      mesh.castShadow=!ghost&&!material.transparent;
      if(paint)for(let i=0;i<count;i++){const color=new THREE.Color(session.rivals[i].color);if(session.vehicle.id==='coda')color.lerp(new THREE.Color('#ffffff'),.1);mesh.setColorAt(i,color);}
      this.parts.push(mesh);this.group.add(mesh);
    }
    this.actors=session.rivals.map(()=>{
      const model=source.group.clone(true),pose=new THREE.Group(),wheels=[],steering=[],nodes=[];pose.add(model);
      model.traverse(n=>{if(n.isMesh)nodes.push(n);if(n.userData.raceRoll!=null)wheels[n.userData.raceRoll]=n;if(n.userData.raceSteer!=null)steering[n.userData.raceSteer]=n;});
      return {pose,model,wheels,steering,nodes,animation:{group:model,rider:source.rider&&bindRideOn(model),orb:source.orb&&model.getObjectByName(source.orb.name),bodyRig:model.getObjectByName('sprung-body'),wheels,frontWheels:steering,wheelRadius:source.wheelRadius}};
    });
    const glowMaterial=new THREE.MeshBasicMaterial({map:glowTexture,color:'#ff1305',transparent:true,opacity:ghost ? .28 : .65,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,toneMapped:false});
    this.glows=new THREE.InstancedMesh(new THREE.PlaneGeometry(3.6,4.8),glowMaterial,count);this.glows.frustumCulled=false;this.glows.renderOrder=2;this.group.add(this.glows);this.materials.add(glowMaterial);
    this.temp=new THREE.Object3D();this.color=new THREE.Color();
    this.detail=new RivalDetail(this.parts);
    this.painted=this.parts.filter(p=>p.instanceColor);
    this.colors=this.painted[0]?.instanceColor.array.slice();
    this.slots=this.actors.map((_,i)=>i);
  }
  update(dt,alpha,running,camera,height,contact,margin){
    this.drawn=this.distant=0;
    if(this.fleets){
      for(const fleet of this.fleets){
        fleet.update(dt,alpha,running,camera,height,contact,margin);
        this.drawn+=fleet.drawn??0;
        this.distant+=fleet.distant??0;
      }
      return;
    }
    const c=this.session.circuit,temp=this.temp;
    this.detail.begin(camera,height,margin);
    let count=0,glows=0;
    for(let i=0;i<this.actors.length;i++){
      const actor=this.actors[i],rival=this.session.rivals[i],drive=rival.replayPose??rival.livePose??rival.drive.interpolated(alpha);
      if(drive.offStage||!this.detail.includes(drive))continue;
      // Compact the visible poses, never the race grid. Brakes, lights and
      // per-instance paint must follow the driver when the slot changes.
      const slot=count++;
      if(this.colors&&this.slots[slot]!==i){
        this.slots[slot]=i;this.color.fromArray(this.colors,i*3);
        for(const p of this.painted){p.setColorAt(slot,this.color);p.instanceColor.needsUpdate=true;}
      }
      actor.pose.position.set(drive.x,drive.y+(contact?.loose?0:.075),drive.z);actor.pose.rotation.set(0,drive.heading,0,'YXZ');
      const pose=drive.rollover?placeWreck(actor.pose,drive,this.source):drive;
      animateVehicle(actor.animation,pose,dt,running);
      contact?.fit(actor.animation,pose,this.session.interaction==='ghost'?0:.82,this.source);
      actor.pose.updateMatrixWorld(true);actor.nodes.forEach((node,j)=>this.parts[j].setMatrixAt(slot,node.matrixWorld));
      contact?.rivals?.add(this.source,actor.animation,pose);
      const amount=(running&&drive.braking) ? .5+.5*drive.brake : 0;
      this.brakes.setX(slot,amount);
      if(!amount)continue;
      const fx=Math.sin(drive.heading),fz=Math.cos(drive.heading),rear=(this.source.brakeRearZ??-1.6)-1.9,p=c.at(drive.progress+rear/c.length);
      temp.position.set(drive.x+fx*rear,p.y+.09,drive.z+fz*rear);temp.rotation.set(-p.pitch,drive.heading,p.bank,'YXZ');temp.rotateX(Math.PI/2);
      temp.updateMatrix();this.glows.setMatrixAt(glows,temp.matrix);
      this.glows.setColorAt(glows++,this.color.setScalar(amount/(1+Math.max(0,drive.y-drive.groundY)*2)));
    }
    this.detail.finish(count);
    this.drawn=count;
    this.distant=this.detail.level==='far'?count:0;
    for(const part of this.parts){
      part.count=count;part.visible=count>0;
      if(count)part.instanceMatrix.needsUpdate=true;
    }
    if(count)this.brakes.needsUpdate=true;
    this.glows.count=glows;this.glows.visible=glows>0;
    if(glows){this.glows.instanceMatrix.needsUpdate=true;this.glows.instanceColor.needsUpdate=true;}
  }
  dispose(){
    if(this.fleets){for(const fleet of this.fleets)fleet.dispose();return;}
    this.group.removeFromParent();const geometries=new Set();this.group.traverse(n=>{if(n.geometry)geometries.add(n.geometry);if(n.isInstancedMesh)n.dispose();});geometries.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose());if(this.source.dispose)this.source.dispose();else this.source.group.traverse(n=>n.material?.dispose());
  }
}
