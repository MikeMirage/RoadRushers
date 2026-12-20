import * as THREE from 'three';
import { setBrakeLights } from './vehicles.js';

function glowTexture() {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  // A tight reflection just behind the bumper and a short, feathered
  // wash beyond it. Keep the texture edges transparent on both axles.
  function pool(x,y,rx,ry,alpha){
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'#fff');g.addColorStop(.36,'rgba(255,255,255,.48)');
    g.addColorStop(.76,'rgba(255,255,255,.074)');g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  for(const x of [83,173]){
    pool(x,73,80,72,.38);
    pool(x,41,53,40,.77);
    pool(x,35,37,17,.45);
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}

/** Keep the projection fallback for scenes without real-time braking light. */
export class BrakeEffects {
  constructor(scene, texture=glowTexture()) {
    const geometry=new THREE.PlaneGeometry(3.6,4.8,2,6);
    this.localPositions=geometry.attributes.position.array.slice();
    geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    this.glow=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
      map:texture,color:'#ff1305',transparent:true,opacity:0,blending:THREE.AdditiveBlending,
      depthWrite:false,depthTest:true,side:THREE.DoubleSide,forceSinglePass:true,toneMapped:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    }));
    this.glow.name='brake-ground-glow';this.glow.frustumCulled=false;this.glow.visible=false;this.glow.renderOrder=2;
    scene.add(this.glow);this.materials=[];this.rearZ=-1.6;
  }
  bind(model) {setBrakeLights(this.materials,0);this.materials=model.brakeMaterials||[];this.rearZ=model.brakeRearZ??-1.6;this.reset();}
  reset() {setBrakeLights(this.materials,0);this.glow.visible=false;this.glow.material.opacity=0;}
  update(drive,circuit,running,project=true) {
    const amount=(running&&drive.braking) ? .5+.5*(drive.brake||0) : 0;
    setBrakeLights(this.materials,amount);
    const height=Math.max(0,(drive.y||0)-(drive.groundY??drive.y??0));
    this.glow.visible=project&&amount>0&&height<2.5;
    if(!this.glow.visible)return amount;
    this.glow.material.opacity=.78*amount/(1+height*2);
    const fx=Math.sin(drive.heading),fz=Math.cos(drive.heading),root=circuit.at(drive.progress||0),positions=this.glow.geometry.attributes.position;
    for(let i=0;i<positions.count;i++){
      const lx=this.localPositions[i*3],lz=this.localPositions[i*3+1]+this.rearZ-1.9;
      const x=drive.x+lx*fz+lz*fx,z=drive.z-lx*fx+lz*fz;
      const along=(x-drive.x)*Math.sin(root.heading)+(z-drive.z)*Math.cos(root.heading);
      const p=circuit.at((drive.progress||0)+along*Math.hypot(1,root.grade)/circuit.length);
      const lateral=(x-p.x)*p.normal.x+(z-p.z)*p.normal.z;
      positions.setXYZ(i,x,p.y+Math.tan(p.bank)*lateral+.085,z);
    }
    positions.needsUpdate=true;
    return amount;
  }
}
