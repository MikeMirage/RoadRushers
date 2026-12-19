import * as THREE from 'three';

const SMOKE_COUNT = 192;
const TRAIL_COUNT = 2400;
// One emitter per rear tyre. Dust expands in place and heavier stones arc
// outwards. Each particle keeps its own tint when the car crosses a seam.
const ROOST = {
  sand: ['#ffe2a3','#b07540',1.22,.33],
  dirt: ['#edb278','#884823',1.04,.28],
  gravel: ['#d7c6a5','#615342',.8,.20],
  mud: ['#ad7950','#543120',.52,.18],
  ice: ['#e0f9ff','#acf0ff',.56,.18],
};
for(const p of Object.values(ROOST)){p[0]=new THREE.Color(p[0]);p[1]=new THREE.Color(p[1]);}
const smokeColor=new THREE.Color('#bdc3b7');


/** Pooled tire marks and smoke, using the smoke sprite from the original kit. */
export class DriftEffects {
  constructor(scene,texture = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}sprites/smoke.png`)) {
    this.trailPositions = new Float32Array(TRAIL_COUNT * 18);
    this.trailGeometry = new THREE.BufferGeometry();
    this.trailGeometry.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3).setUsage(THREE.DynamicDrawUsage));
    this.trailGeometry.setDrawRange(0, 0);
    this.trails = new THREE.Mesh(this.trailGeometry, new THREE.MeshBasicMaterial({ color: '#1d2822', transparent: true, opacity: 0.38, side: THREE.DoubleSide, forceSinglePass:true, depthWrite: false }));
    this.trails.frustumCulled = false;
    scene.add(this.trails);

    this.positions = new Float32Array(SMOKE_COUNT * 3);
    this.colors = new Float32Array(SMOKE_COUNT * 3);
    this.opacities = new Float32Array(SMOKE_COUNT);
    this.sizes = new Float32Array(SMOKE_COUNT);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('aOpacity', new THREE.BufferAttribute(this.opacities, 1).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1).setUsage(THREE.DynamicDrawUsage));
    const material = new THREE.PointsMaterial({ map: texture, vertexColors: true, size: 1, transparent: true, depthWrite: false });
    material.onBeforeCompile = shader => {
      shader.vertexShader = 'attribute float aSize;\nattribute float aOpacity;\nvarying float vOpacity;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('void main() {', 'void main() {\nvOpacity = aOpacity;');
      shader.vertexShader = shader.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;');
      shader.fragmentShader = 'varying float vOpacity;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse, opacity * vOpacity );');
    };
    this.smoke = new THREE.Points(geometry, material);
    this.smoke.frustumCulled = false;
    scene.add(this.smoke);
    this.particles = Array.from({ length: SMOKE_COUNT }, () => ({ life: 0, vx: 0, vz: 0, vy: 0, size: 0 }));
    this.lastTires = [{ x: 0, y:0, z: 0 }, { x: 0, y:0, z: 0 }];
    this.tires = [{ x: 0, y:0, z: 0 }, { x: 0, y:0, z: 0 }];
    this.reset();
  }

  bind(model) {
    const left=model.sockets?.['trail-rear-left']?.position;
    this.rearOffset=left?-left.z:.77;this.halfTrack=left?Math.abs(left.x):.57;
    this.reset();
  }

  reset() {
    this.trailIndex = 0; this.smokeIndex = 0; this.emitTime = 0; this.hasLastTires = false; this.activeCount = 0;
    this.trailGeometry.setDrawRange(0, 0);
    this.opacities.fill(0); this.sizes.fill(0);
    this.smoke.geometry.attributes.aOpacity.needsUpdate = true;
    this.smoke.geometry.attributes.aSize.needsUpdate = true;
    this.particles.forEach(p => { p.life = 0; });
    this.smoke.visible = false;
  }

  update(dt, drive, running, surface, config) {
    if (!(dt>0)) return;
    dt=Math.min(dt,.1);
    if(surface==='asphalt'&&(config?.raceBaseId||config?.id)==='world-sahara')surface='sand';
    const loose=ROOST[surface];
    if(surface!==this.surface){
      this.trails.material.color.set(surface==='ice'?'#d7eff0':'#251e19');
      this.surface=surface;
      this.emitTime=0;
    }
    const fx = Math.sin(drive.heading), fz = Math.cos(drive.heading);
    const offset=this.rearOffset??.77,track=this.halfTrack??.57;
    const backX = drive.x - fx * offset, backZ = drive.z - fz * offset;
    const tires = this.tires;
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      tires[i].y=(drive.groundY??drive.y??0)-Math.tan(drive.pitch||0)*offset+Math.tan(drive.roll||0)*side*track+.075;
      tires[i].x = backX + fz * side * track; tires[i].z = backZ - fx * side * track;
    }
    const touching=running&&drive.grounded!==false&&drive.roadSupported!==false;
    const sliding=touching&&drive.speed>4&&drive.slip>.18&&(drive.impact||0)<.3;
    const throwing=touching&&loose&&drive.speed>2.8;
    const strength=Math.min(1,Math.max(0,(drive.speed-2)/18)+(drive.slip||0)*.6);
    this.trailGeometry.attributes.position.clearUpdateRanges();
    if ((sliding||throwing) && this.hasLastTires) {
      if(sliding)for(let side=0;side<2;side++)this.mark(this.lastTires[side],tires[side]);
      this.emitTime+=dt;
      const interval=1/(loose?12+strength*23:48);
      while(this.emitTime>=interval){
        this.emitTime-=interval;
        const mix=this.emitTime/dt;
        for(let i=0;i<2;i++){
          const side=i?1:-1;
          this.emit(tires[i],this.lastTires[i],Math.min(1,mix),fx,fz,side,strength,loose,false);
          if(throwing)this.emit(tires[i],this.lastTires[i],Math.min(1,mix),fx,fz,side,strength,loose,true);
        }
      }
    } else this.emitTime=0;
    if (running) {
      for (let i = 0; i < 2; i++) { this.lastTires[i].x = tires[i].x; this.lastTires[i].z = tires[i].z; this.lastTires[i].y=tires[i].y; }
      this.hasLastTires = touching;
    }
    if (!sliding && !throwing && !this.activeCount) return;
    this.activeCount = 0;
    for (let i = 0; i < SMOKE_COUNT; i++) {
      const p = this.particles[i];
      if (p.life <= 0) continue;
      p.life = Math.max(0, p.life - dt);
      if (p.life > 0) this.activeCount++;
      const age = 1 - p.life / p.duration;
      this.positions[i * 3] += p.vx * dt;
      this.positions[i * 3 + 1] += (p.vy-.5*p.gravity*dt)*dt;
      p.vy-=p.gravity*dt;
      this.positions[i * 3 + 2] += p.vz * dt;
      this.opacities[i] = p.life > 0 ? (1-age)*p.opacity : 0;
      this.sizes[i] = p.size * (p.gravity?1:(.72 + age * 2.15));
    }
    for (const attr of Object.values(this.smoke.geometry.attributes)) attr.needsUpdate = true;
    this.smoke.visible = this.activeCount > 0;
  }

  mark(a, b) {
    const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
    if (length < 0.005 || length > 3) return;
    const nx = -dz / length * 0.11, nz = dx / length * 0.11;
    const offset = this.trailIndex % TRAIL_COUNT * 18;
    this.trailPositions.set([
      a.x - nx, a.y, a.z - nz, b.x - nx, b.y, b.z - nz, a.x + nx, a.y, a.z + nz,
      a.x + nx, a.y, a.z + nz, b.x - nx, b.y, b.z - nz, b.x + nx, b.y, b.z + nz,
    ], offset);
    this.trailIndex++;
    this.trailGeometry.attributes.position.needsUpdate = true;
    this.trailGeometry.attributes.position.addUpdateRange(offset, 18);
    this.trailGeometry.setDrawRange(0, Math.min(TRAIL_COUNT, this.trailIndex) * 6);
  }

  emit(tire,prev,mix,fx,fz,side,strength,loose,stone){
    const i=this.smokeIndex++%SMOKE_COUNT, index=i*3, p=this.particles[i];
    const rand=Math.random, spread=side*(stone?1.2+rand()*2.4:.3+rand()*1.2)*(.55+strength);
    const speed=stone?2.5+rand()*4.5:loose?.45+rand()*1.5:-.75;
    this.positions[index]=tire.x+(prev.x-tire.x)*mix+(rand()-.5)*.16;
    this.positions[index+1]=tire.y+(prev.y-tire.y)*mix+.08;
    this.positions[index+2]=tire.z+(prev.z-tire.z)*mix+(rand()-.5)*.16;
    const color=loose?loose[stone&&rand()>.3?1:0]:smokeColor;
    color.toArray(this.colors,index);
    p.vx=fz*spread-fx*speed;
    p.vz=-fx*spread-fz*speed;
    p.vy=stone?1.1+rand()*2.4:.48+rand()*.68;
    p.gravity=stone?12:0;
    p.life=p.duration=stone?p.vy/6:loose?.62+rand()*.4:1.25;
    p.size=stone?.12+rand()*.24:loose?loose[2]*(.64+rand()*.56)*(.45+.72*strength):.9+rand()*.4;
    p.opacity=stone?.94:loose?loose[3]*(.36+.72*strength):.2;
  }
}
