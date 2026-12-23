import * as T from 'three';
import {registerWater,SEA,createSplash} from './rally-water.js';
import { LOOSE_RADIUS, registerBoulders, isTrunk } from './rally-boulders.js';
import { stageType } from './rally-stage.js';
import {rockFloor} from './rally-stone.js';
import { createRallyDamage } from './rally-car-damage.js';

// Legacy preview poses may still need visual alignment. Simulated cars
// already have suspension and ground heights from the fixed physics tick.
const {clamp,smoothstep}=T.MathUtils;
const CELL=9;
const cell=x=>Math.floor(x/CELL);
const key=(x,z)=>x*65536+z;
const ground=point=>Math.max(SEA,point.height);
const up=new T.Vector3(0,1,0);

function setPiece({mesh,index},matrix){
  mesh.setMatrixAt(index,matrix);
  const attr=mesh.instanceMatrix;
  // A plant can have dozens of fronds in the same batch. Bounds remain
  // conservative because all foliage falls in the immediate neighbourhood.
  if(attr.updateRanges.length<128)attr.addUpdateRange(index*16,16);
  else {attr.clearUpdateRanges();attr.addUpdateRange(0,attr.array.length);}
  attr.needsUpdate=true;
}

// One shared pool, allocated on the first contact with foliage. The shards
// tumble independently and shrink into the ground, even after a respawn.
function cuttings(root,snow){
  const tints=snow?[0xb8dcff,0xf7fdff,0x2f6358,0xd5ecff]:[0x47712e,0x9db845,0x316240,0xc0ac54];
  const count=108, temp=new T.Object3D(), colour=new T.Color();
  const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshLambertMaterial(),count);
  mesh.name='Hojas sueltas';mesh.frustumCulled=false;
  const leaves=Array.from({length:count},()=>({life:0}));
  root.add(mesh);
  let index=0;
  function scatter(prop,dx,dz){
    mesh.visible=true;
    const tall=isTrunk(prop);
    const n=tall?18:9;
    for(let i=0;i<n;i++){
      const k=index++%count,p=leaves[k],a=i*2.4+prop.z;
      const speed=1.3+i%5*.77;
      Object.assign(p,{x:prop.x,y:prop.y+prop.height*(tall?.79:.37),z:prop.z,
        vx:dx*2.1+speed*Math.cos(a),vy:2+i%4,vz:dz*2.1+speed*Math.sin(a),
        angle:a,life:(tall?1.3:.62)+i%3*.13,size:(tall?.24:.13)*(1+i%3*.18)});
      p.tint=tints[i%4];
    }

  }
  function update(dt){
    if(!mesh.visible)return;
    let n=0;
    for(const p of leaves){
      if(p.life<=0)continue;
      p.life-=dt;
      p.vy-=12*dt;
      p.x+=dt*p.vx;p.z+=dt*p.vz;p.y+=p.vy*dt;
      p.angle+=dt*5;
      const s=p.size*smoothstep(p.life,0,.36);
      temp.scale.set(s*.37,s*.105,s);
      temp.rotation.set(p.angle,p.angle*2,p.angle*.35);
      temp.position.set(p.x,p.y,p.z);temp.updateMatrix();
      // Compact live instances into one draw.
      mesh.setColorAt(n,colour.set(p.tint));
      mesh.setMatrixAt(n++,temp.matrix);
    }
    mesh.count=n;mesh.visible=n>0;
    if(n){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;}
  }
  function dispose(){mesh.removeFromParent();mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();}
  return {scatter,update,dispose};
}


// Fade only foreground fragments inside the line of sight to the car.
// The light's depth map stays intact and the rest of each instance is solid.
function protectView(props){
  const centre={value:new T.Vector3()},materials=new Set();
  for(const prop of props)for(const {mesh} of prop.pieces){
    const mat=mesh.material;
    if(!mat||materials.has(mat)||mat.isShaderMaterial)continue;
    materials.add(mat);
    const before=mat.onBeforeCompile,program=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>program+'-rally-cutout';
    mat.onBeforeCompile=function(shader,renderer){
      before.call(this,shader,renderer);
      shader.uniforms.rallyCar=centre;
      shader.vertexShader='varying vec3 vScenery;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vScenery=mvPosition.xyz;`);
      shader.fragmentShader='varying vec3 vScenery;uniform vec3 rallyCar;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        vec3 eyeCar=(viewMatrix*vec4(rallyCar,1.)).xyz;
        if(vScenery.z>eyeCar.z+.12){
          vec2 plane=vScenery.xy-eyeCar.xy*(vScenery.z/eyeCar.z);
          float cover=1.-smoothstep(1.48,2.62,length(plane));
          cover*=smoothstep(.12,.94,vScenery.z-eyeCar.z);
          float screen=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
          if(screen<cover*.96)discard;
        }`);
    };
    mat.needsUpdate=true;
  }
  return centre.value;
}

export class RallyInteraction {
  constructor(scene,root,circuit){
    this.circuit=circuit;
    this.scene=scene;this.root=root;this.at=root.userData.rallyAt;
    this.snow=stageType(circuit.config)==='snow';
    this.cells=new Map();this.moved=new Map();this.active=new Set();
    this.gates=[];
    this.last=null;this.touching=new Set();this.frame=new Set();
    this.transform=new T.Matrix4();this.matrix=new T.Matrix4();
    this.pose={};this.pivot=new T.Object3D();
    this.maxRadius=0;
    const props=root.userData.rallyProps||[];
    this.centre=protectView(props);
    this.falls=[];
    const trunks=new Map();
    this.unregister=registerBoulders(circuit,props,(prop,{x,z,speed,vx,vz,heading})=>{
      const item=trunks.get(prop);
      if(item)this.falls.push({item,drive:{x,z,speed,vx,vz,heading}});
    });
    this.releaseWater=registerWater(circuit,this.at);
    for(const prop of props){
      if(prop.kind==='rock'&&prop.radius>=LOOSE_RADIUS)continue;
      if(!prop.pieces.length)continue;
      const entry={prop,x:prop.x,z:prop.z,y:prop.y};
      if(prop.slalom)this.gates.push(entry);
      if(isTrunk(prop))trunks.set(prop,entry);
      this.insert(entry);
      this.maxRadius=Math.max(this.maxRadius,prop.radius);
    }
  }
  insert(item){
    const k=key(cell(item.x),cell(item.z));
    if(item.cell===k)return;
    if(item.cell!=null)this.cells.get(item.cell).delete(item);
    if(!this.cells.has(k))this.cells.set(k,new Set());
    this.cells.get(k).add(item);item.cell=k;
  }
  // Away from the racing surface the sculpted dunes and riverbanks can be
  // several metres above or below the shallow berm used by the tyre solver.
  align(drive){
    if(drive.sink?.falling)return drive;
    if(drive.sink)return Object.assign(this.pose,drive,{inWater:true,y:SEA,groundY:SEA,pitch:0,roll:0});
    if(drive.meshSupport)return drive;
    if(!this.at||drive.grounded===false||drive.roadSupported===false)return drive;
    const {x,z,heading}=drive;
    if(!drive.offRoad&&drive.edgeDistance< -1)return drive;
    const s=this.at(x,z,null,false,drive.y);
    if(s.d<.05)return drive;
    const a=smoothstep(s.d,.05,3.6),pos=Object.assign(this.pose,drive);
    const y=ground(s),fx=Math.sin(heading),fz=Math.cos(heading);
    const sample=(i,j)=>ground(this.at(x+fx*i+fz*j,z+fz*i-fx*j,null,false,drive.y));
    pos.inWater=s.height<SEA;
    pos.y=y+Math.max(0,drive.y-(drive.groundY??drive.y));pos.groundY=y;
    pos.pitch=T.MathUtils.lerp(drive.pitch||0,Math.atan((sample(1,0)-sample(-1,0))*.5),a);
    pos.roll=T.MathUtils.lerp(drive.roll||0,Math.atan((sample(0,.76)-sample(0,-.76))/1.52),a);
    return pos;
  }
  contact(item,drive){
    const {prop:p}=item;
    const speed=Math.min(34,drive.speed);
    const fx=Math.sin(drive.heading),fz=Math.cos(drive.heading);
    const dx=item.x-drive.x,dz=item.z-drive.z;
    const side=Math.sign(dx*fz-dz*fx)||1;
    const vx=drive.vx??fx*speed,vz=drive.vz??fz*speed;
    const theta=Math.atan2(vx,vz)+side*(p.kind==='rock'?.54:.34);
    const ax=Math.sin(theta),az=Math.cos(theta);
    if(speed>2&&!this.moved.has(item)&&p.kind==='rock'&&p.radius>=.3){
      const distance=Math.hypot(dx,dz)||1;
      this.onBump?.(dx/distance,dz/distance,Math.min(.31,speed*p.radius*.016));
    }
    if(p.kind==='rock'&&p.radius>=.48&&speed>3.25&&!this.moved.has(item)){
      const strength=clamp((p.radius-.28)*speed*.086,.12,.74);
      // Loose, swept rocks do not enter the rigid obstacle solver.
      this.model?.onDamageSound?.({kind:'stone',strength,pan:side*.49});
      this.damage?.hit({x:item.x,z:item.z,strength,drive});
      this.onDamage?.();
    }
    if(!this.moved.has(item)){
      item.rest=p.pieces.map(({mesh,index})=>{const m=new T.Matrix4();mesh.getMatrixAt(index,m);return m;});
      item.turn=new T.Quaternion();
      this.moved.set(item,item.rest);
    }
    item.time=0;
    item.axis=new T.Vector3().crossVectors(up,new T.Vector3(ax,0,az));
    if(p.stageProp){
      item.felled=true
      item.fold=p.kind==='tent'||p.kind==='kiosk'
      const sled=p.kind==='sled'
      const yaw=(p.yaw||0)+(sled?Math.PI/2:0)
      const x=Math.sin(yaw),z=Math.cos(yaw),sign=ax*x+az*z<0?-1:1
      item.axis.set(z*sign,0,-x*sign)
      item.shift=Math.min(.91,.03*speed)
      item.rise=sled?.47:p.kind==='barrier'?.13:0
      this.model?.onDamageSound?.({kind:sled?'metal':'plastic',strength:Math.min(.6,speed*.024),pan:side*.42})
    }else if(p.kind==='flag'){
      // A spring-loaded base gives way but never impedes a rally excursion.
      item.angle=p.slalom?1.55:Math.min(1.36,.48+speed*.046);
    }else if(p.kind==='rock'){
      const v=Math.min(13,speed*(.72-p.radius*.64));
      item.vx=ax*v;item.vz=az*v;item.vy=v*.32;
      item.spin=v/Math.max(.14,p.radius);
      item.cooldown=.19;
    }else{
      item.felled=true;
      this.leaves??=cuttings(this.root,this.snow);
      this.leaves.scatter(p,ax,az);
      if(isTrunk(p)){
        const tip=this.at?.(p.x+ax*p.height*.82,p.z+az*p.height*.82);
        item.angle=Math.acos(clamp(((tip?ground(tip):p.y)-p.y)/p.height+.075,-.38,.47));
      }
    }
    this.active.add(item);
  }
  animate(item,dt){
    const {prop:p}=item,rock=p.kind==='rock',pivot=this.pivot;
    const lift=rock?p.height*.4:0;
    item.time+=dt;
    pivot.scale.setScalar(1);
    if(item.shift!=null){
      const t=smoothstep(item.time,0,item.fold?.43:.34)
      const after=Math.max(0,item.time-(item.fold?.43:.34))
      const bounce=.12*Math.abs(Math.sin(after*14))*Math.exp(-after*6)
      const angle=item.fold?.064*t:1.55*t-bounce
      pivot.quaternion.setFromAxisAngle(item.axis,angle)
      if(item.fold)pivot.scale.y=1-.903*t+bounce*.54
      const slide=item.shift*t
      const x=-item.axis.z*slide,z=item.axis.x*slide
      const floor=p.local?0:(this.at?.(p.x+x,p.z+z)?.height??p.y)
      pivot.position.set((p.local?0:p.x)+x,floor+item.rise*Math.sin(angle)+.018*t,(p.local?0:p.z)+z)
      pivot.updateMatrix()
      this.transform.copy(pivot.matrix)
      if(!p.local)this.transform.multiply(this.matrix.makeTranslation(-p.x,-p.y,-p.z))
      for(let i=0;i<p.pieces.length;i++)setPiece(p.pieces[i],this.matrix.multiplyMatrices(this.transform,item.rest[i]))
      if(item.time>1.24)this.active.delete(item)
      return
    }
    if(rock){
      item.cooldown-=dt;
      // Substeps keep the first bounce stable if a mobile frame is long.
      for(let left=dt;left>0;){
        const step=Math.min(left,1/90);left-=step;
        item.x+=item.vx*step;item.z+=item.vz*step;
        item.vy-=13*step;item.y+=item.vy*step;
        const floor=this.at?ground(this.at(item.x,item.z)):p.y;
        if(item.y<=floor){
          item.y=floor;
          item.vy=item.vy<-.8?-item.vy*.33:0;
          const drag=Math.exp(-step*4.6);
          item.vx*=drag;item.vz*=drag;item.spin*=drag;
        }
        item.turn.premultiply(pivot.quaternion.setFromAxisAngle(item.axis,item.spin*step));
      }
      pivot.quaternion.copy(item.turn);
      this.insert(item);
      if(!item.vy&&Math.abs(item.vx)+Math.abs(item.vz)<.08)this.active.delete(item);
    }else if(p.kind==='flag'){
      // Hold while a wheel is still on the base, then damp the return.
      if(this.touching.has(item))item.time=Math.min(item.time,.14);
      const released=Math.max(0,item.time-.14);
      if(released>1.18){
        p.pieces.forEach((piece,i)=>setPiece(piece,item.rest[i]));
        this.active.delete(item);
        this.moved.delete(item);
        return;
      }
      const angle=item.angle*smoothstep(item.time,0,p.slalom?.065:.14)*Math.cos(10*released)*Math.exp(-4.6*released);
      pivot.quaternion.setFromAxisAngle(item.axis,angle);
    }else if(item.angle){
      const t=Math.min(1,item.time/.89);
      const tip=t*t*(1.52-.52*t);
      const impact=Math.max(0,item.time-.89);
      pivot.quaternion.setFromAxisAngle(item.axis,item.angle*tip-.114*Math.abs(Math.sin(impact*10))*Math.exp(-impact*4.8));
      if(item.time>=1.94)this.active.delete(item);
    }else{
      const t=smoothstep(item.time,0,.28);
      pivot.quaternion.setFromAxisAngle(item.axis,t*1.38);
      pivot.scale.setScalar(1-t);
      if(t>=1)this.active.delete(item);
    }
    pivot.position.set(item.x,item.y+lift,item.z);pivot.updateMatrix();
    this.transform.makeTranslation(-p.x,-p.y-lift,-p.z).premultiply(pivot.matrix);
    for(let i=0;i<p.pieces.length;i++)setPiece(p.pieces[i],this.matrix.multiplyMatrices(this.transform,item.rest[i]));
  }
  // Sweep a rounded car footprint between render samples. A discontinuity
  // during automatic recovery never mows down the scenery on the return.
  // Fold a gate once even if several cars pass through together. Only
  // test nearby ski gates, without touching rocks, fans or ghost runs.
  rivalGates(drive,rivals,dt){
    for(const item of this.gates){
      if(Math.abs(item.x-drive.x)>80||Math.abs(item.z-drive.z)>80)continue;
      for(const rival of rivals){
        const r=rival.replayPose??rival.drive;
        const dx=item.x-r.x,dz=item.z-r.z;
        if(Math.abs(dx)>9||Math.abs(dz)>9||!r.grounded||r.offStage||Math.abs(item.y-r.y)>2)continue;
        const fx=Math.sin(r.heading),fz=Math.cos(r.heading);
        const back=Math.max(0,Math.min(dt,-(dx*r.vx+dz*r.vz)/Math.max(1,r.vx*r.vx+r.vz*r.vz)));
        const x=dx+back*r.vx,z=dz+back*r.vz;
        const half=(rival.drive.vehicle.bodyWidth||1.7)*.5;
        if(Math.abs(x*fz-z*fx)>half+item.prop.radius||Math.abs(x*fx+z*fz)>1.88)continue;
        if(!this.touching.has(item)&&!this.frame.has(item))this.contact(item,r);
        this.frame.add(item);
        break;
      }
    }
  }
  bindDamage(model){
    if(this.model!==model){
      this.damage?.dispose();this.model=model;
      this.damage=model?createRallyDamage(this.scene,model,(p,base)=>{
        const height=this.at?.(p.x,p.z)?.height;
        if(!Number.isFinite(height))return base;
        return rockFloor(this.circuit,p.x,p.z,p.y+.35,Math.max(SEA,height)+.03);
      }):null;
      this.last=null;
    }
    return this.damage;
  }
  update(dt,drive,model,session){
    this.bindDamage(model);
    if(drive.sink)this.splash??=createSplash(this.scene);
    this.splash?.update(drive);
    if(!(dt>0))return;
    dt=Math.min(.14,dt);
    for(const fall of this.falls)if(!fall.item.felled)this.contact(fall.item,fall.drive);
    this.falls.length=0;
    const rock=drive.rockStrike;
    const strike=rock&&rock!==this.lastRock?rock:
      drive.bodyStrike!==this.lastBody?drive.bodyStrike:null;
    this.lastBody=drive.bodyStrike;
    this.lastRock=rock;
    if(strike&&strike!==this.lastStrike){
      this.damage?.hit({...strike,drive});
      this.lastStrike=strike;
      this.onDamage?.();
    }
    const {x,z,heading}=drive;
    this.root.userData.watchCar?.(x,z,drive,dt,session?.interaction==='contact'?session.rivals:null);
    const last=this.last,dist=last?Math.hypot(last.x-x,last.z-z):0;
    const contact=!drive.sink&&!drive.recovering&&drive.grounded!==false&&drive.roadSupported!==false;
    const continuous=contact&&last&&dist<Math.max(2,drive.speed*dt*1.65+.7);
    this.frame.clear();
    if(contact&&drive.speed>1.2){
      const sin=Math.sin(heading),cos=Math.cos(heading);
      const opt=model?.serviceCar?.opt;
      const scale=opt?(model.wheelRadius/opt.radius):1;
      const width=opt?(opt.axle+opt.width*.42)*scale:.83;
      const half=opt?Math.abs(model.serviceCar.plateMount.z)*scale:1.7;
      const reach=this.maxRadius+half+width+(continuous?dist:0);
      for(let u=cell(x-reach);u<=cell(x+reach);u++)for(let v=cell(z-reach);v<=cell(z+reach);v++){
        const items=this.cells.get(key(u,v));if(!items)continue;
        for(const item of items){
          if(item.felled||item.cooldown>0)continue;
          const p=item.prop;
          if(drive.sceneryPhysics&&isTrunk(p))continue;
          if((drive.y??0)>item.y+p.height+.62||p.stageProp&&item.y>(drive.y??item.y)+1.62)continue;
          const dx=item.x-x,dz=item.z-z;
          const k=continuous&&dist>.001?clamp(((last.x-x)*dx+(last.z-z)*dz)/(dist*dist),0,1):0;
          const rx=dx-k*(last?last.x-x:0),rz=dz-k*(last?last.z-z:0);
          const a=Math.max(0,Math.abs(rx*cos-rz*sin)-width+.24);
          const b=Math.max(0,Math.abs(rx*sin+rz*cos)-half+.24);
          if(a*a+b*b>(p.radius+.24)**2)continue;
          this.frame.add(item);
          if(!this.touching.has(item))this.contact(item,drive);
        }
      }
    }
    if(this.gates.length&&session?.interaction==='contact')this.rivalGates(drive,session.rivals,dt);
    const previous=this.touching;this.touching=this.frame;this.frame=previous;
    if(contact){this.last??={};this.last.x=x;this.last.z=z;}else this.last=null;
    for(const item of this.active)this.animate(item,dt);
    this.leaves?.update(dt);
    this.damage?.update(dt,drive);
  }
  reset(){
    this.unregister.reset();this.falls.length=0;
    if(this.lastStrike||this.moved.size)this.onDamage?.();
    this.splash?.dispose();this.splash=null;
    this.lastBody=this.lastRock=this.lastStrike=null;this.damage?.reset();this.last=null;
    this.leaves?.dispose();this.leaves=null;
    for(const [item,rest] of this.moved){
      item.prop.pieces.forEach((piece,i)=>setPiece(piece,rest[i]));
      for(const k of ['x','y','z'])item[k]=item.prop[k];
      item.felled=false;item.cooldown=0;
      this.insert(item);
    }
    this.active.clear();this.moved.clear();this.touching.clear();this.frame.clear();
  }
  dispose(){this.releaseWater();this.unregister();this.reset();this.damage?.dispose();}
}
