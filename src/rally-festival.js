import {stageType} from './rally-stage.js';
import * as T from 'three';
import {makeFeatherFlags} from './feather-flags.js';
import {crowdModel} from './rally-camp.js';
import {supporterMaterial,roadsideFans} from './rally-fans.js';
import {eventPortal,eventPrints,grandstand,servicePark,inflatable,launchers} from './rally-event-kit.js';
import {skiParty} from './ski-party.js';
import {raceMessage} from './rally-led.js';
import {resultWall} from './rally-finish.js';
import {eventJets} from './rally-jets.js';
import {disposeSceneGroup} from './basic-scene.js';

function flashMap(){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d'),grad=g.createRadialGradient(64,64,0,64,64,64);
  for(const [d,a] of [[0,1],[.08,.92],[.24,.32],[.48,.12],[1,0]])grad.addColorStop(d,'rgba(255,255,255,'+a+')');
  g.fillStyle=grad;g.fillRect(0,0,128,128);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}

export function rallyFestival(world,circuit){
  const scene=new T.Group(),clock={value:0},map=flashMap();
  scene.name='rally-festival';world.scene.add(scene);
  const venue=world.environment.getObjectByName('time-attack-venue');
  const terrain=venue?.userData.rallyAt;
  const own=[],models=new Map(),local={};
  let party;
  function glow(parent,color){
    const sprite=new T.Sprite(new T.SpriteMaterial({map,color,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
    parent.add(sprite);return sprite;
  }
  function site(p,finish){
    const area=new T.Group();area.position.set(p.x,p.y,p.z);area.rotation.y=p.heading;scene.add(area);
    const half=circuit.widthAt(finish?1:0)/2;
    const gateZ=finish?0:6.6,gate=eventPortal(area,half,gateZ);
    const prints=eventPrints(area);
    const sample=(x,z)=>{
      const point=terrain?.(p.x+x*p.normal.x+z*p.tangent.x,p.z+x*p.normal.z+z*p.tangent.z);
      return {height:Number.isFinite(point?.height)?point.height-p.y:0,d:point?.d??Math.abs(x)-half};
    };
    const floor=(x,z)=>sample(x,z).height;
    if(finish&&circuit.config.spring)party=skiParty(world,area,half);
    const fans=roadsideFans(sample),solids=[];
    const sites=[],crowd=Array.from({length:6},()=>[]),cams=[],balloons=[];
    function seat(x,y,z,yaw,n,loose=false,photo=false){
      const actor=new T.Object3D();
      actor.position.set(x,y,z);actor.rotation.y=yaw+.16*Math.cos(8*n);
      actor.scale.setScalar((loose?.86:.81)+.092*Math.cos(n*2.1)**2);actor.updateMatrix();
      crowd[photo?5:(n*3+Math.round(z*15)+5000)%5].push({actor,loose,yaw,photo});
      if(loose)solids.push({x,z,radius:.35});
      if(photo){
        const spot=glow(area,0xffffff),flare=glow(area,0x8adfff);
        cams.push({actor,spot,flare});
      }
    }
    for(const s of [-1,1]){
      if(finish&&party){
        for(let i=0;i<7;i++){
          const z=-12.5-i*1.15,x=s*(half+1.92+.44*Math.sin(i*9.2)**2);
          seat(x,floor(x,z),z,-s*Math.PI/2,i+55,true,i===1);
        }
      }
      solids.push({x:(half+1.31)*s,z:gateZ,radius:1});
      for(const [i,z] of (finish?(party?[-5.6]:[-10,-1]):[-5,6]).entries()){
        // Keep a short gap behind the front row. The local relief test
        // also excludes the inside of hairpins and wet shoulders.
        const x=s*(half+3.86),h=floor(x,z);
        const suitable=[-4,0,4].every(k=>[x-.49*s,x+3.05*s].every(a=>{
          const q=sample(a,z+k);
          return q.d>.45&&q.height+p.y> -1&&Math.abs(q.height-h)<.82;
        }));
        if(!suitable)continue;
        const fill=finish&&party?(x,y,z,yaw,n)=>{if((n*7)%10<5)seat(x,y,z,yaw,n);}:seat;
        grandstand(area,prints,s,x,h,z,i===0,fill);
        for(let j=-4;j<=4;j++)solids.push({x,z:z+j,radius:.81});
      }
      const truckX=s*(half+9),truckZ=finish?-3:1;
      if(Math.abs(floor(truckX,truckZ))<1.08&&sample(truckX,truckZ).d>1.7)
        servicePark(area,prints,s,truckX,floor(truckX,truckZ),truckZ);
      const bx=s*(half+4.27),bz=finish?6.35:13.35;
      if(Math.abs(floor(bx,bz))<1.2&&sample(bx,bz).d>1.5)
        balloons.push({mesh:inflatable(area,s,bx,floor(bx,bz),bz),s});
      for(let i=0;i<6;i++){
        const z=(finish?-17.8:-13.7)+i*6.2,x=(half+2.78)*s,y=floor(x,z);
        if(Math.abs(y)>1.5||sample(x,z).d<.61||Math.abs(z-gateZ)<1.6)continue;
        sites.push({x,y,z,heading:-s*1.12,brand:['prl','pulsora','prl-red','zumvia','prl-blue','gripzen'][i],scale:.93});
        solids.push({x,z,radius:.14});
      }
      for(let i=0;i<(finish&&party?9:23);i++){
        const z=finish&&party?-10.4+i*1.7:(finish?-15:-11.3)+i*1.16,x=(half+1.43+.49*Math.sin(i*12.64)**2)*s,y=floor(x,z);
        if(Math.abs(y)>1.3||sample(x,z).d<.49||Math.abs(z-gateZ)<1.32||
          solids.some(f=>Math.hypot(x-f.x,z-f.z)<f.radius+.39))continue;
        seat(x,y,z,-s*Math.PI/2,i+(s===1?2:0),true,i%6===1);
      }
    }
    if(sites.length)area.add(makeFeatherFlags(sites,clock));
    prints.finish();
    const mat=supporterMaterial(clock);
    crowd.forEach((entries,i)=>{
      if(!entries.length)return;
      if(!models.has(i))models.set(i,crowdModel(i,stageType(circuit.config)==='snow'||!!circuit.config.iceland));
      const batch=new T.InstancedMesh(models.get(i),mat,entries.length);
      batch.name=i===5?'Fotógrafos':'Afición';
      entries.forEach(({actor,loose,yaw},j)=>{
        batch.setMatrixAt(j,actor.matrix);
        if(loose)fans.add(actor,yaw,j,batch);
      });
      batch.receiveShadow=true;batch.computeBoundingSphere();batch.boundingSphere.radius+=3.6;
      area.add(batch);
    });
    const ports=launchers(area,half,gateZ,floor,finish);
    for(const tip of ports)solids.push({...tip,radius:.36});
    fans.reserve(solids);
    const jets=eventJets(area,ports,glow,finish);
    // At Formentor the last straight is exposed for 160 m. Bring the gate
    // and both stands into view while the saddle still hides the finish.
    const reach=finish&&circuit.config.mallorca==='formentor'?192:94;
    own.push({finish,area,gate,fans,jets,cams,balloons,p,half,reach});
  }
  site(circuit.at(0),false);
  if(!circuit.closed)site(circuit.at(1),true);
  let showResult;
  function hideResult(){
    showResult?.dispose();showResult=null;
    own.at(-1).gate.beam.parent.visible=true;
  }
  function prepareResult(report){
    hideResult();
    showResult=resultWall(own.at(-1).area,report,world.weatherId==='night');
    showResult(-1);
    return showResult;
  }
  function update(pose,dt,arrival,countdown=0,elapsed=-1,reduced=false,screenAge=-1,launchHeight=0,partyAge=arrival){
    if(showResult){
      showResult(screenAge);
      own.at(-1).gate.beam.parent.visible=screenAge<0;
    }
    if(!reduced)clock.value+=dt;
    for(const {finish,area,gate,fans,jets,cams,balloons,p,half,reach} of own){
      const x=pose.x-p.x,z=pose.z-p.z;
      area.visible=x*x+z*z<reach*reach;
      if(!area.visible)continue;
      const atEnd=finish||circuit.closed;
      const fx=atEnd&&!reduced?arrival:-1;
      const grid=finish?0:countdown,run=finish?-1:elapsed;
      const card=!finish&&arrival<0&&!world.rallyFilm?.mode&&world.rallyFilm?.challenge?.board(grid,run,pose.progress);
      gate.display(raceMessage(finish,grid,run,atEnd&&(arrival>=0||run>6&&pose.progress>.88)),clock.value,card);
      local.x=x*p.normal.x+z*p.normal.z;local.z=x*p.tangent.x+z*p.tangent.z;
      const cheering=finish&&party&&!reduced&&local.z>=-41&&local.z<0&&arrival<0;
      jets(reduced?0:grid,reduced||grid>0?-1:run,atEnd&&!reduced?partyAge:-1,launchHeight,cheering?half:0,clock.value);
      local.vx=pose.vx*p.normal.x+pose.vz*p.normal.z;local.vz=pose.vx*p.tangent.x+pose.vz*p.tangent.z;
      local.y=pose.y-p.y;local.sink=pose.sink;local.recovering=pose.recovering;
      if(finish)party?.update(pose,local.z,fx,dt,reduced,screenAge);
      fans.update(local,dt);
      for(const {mesh,s} of balloons)mesh.rotation.z=.071*Math.sin(2.8*clock.value+s);
      cams.forEach(({actor,spot,flare},i)=>{
        spot.visible=flare.visible=fx>=0&&fx<2.75;
        if(!spot.visible)return;
        const age=(fx+7-.23*i)%1.34;
        const a=Math.min(1,age*48)*Math.exp(-age*13);
        spot.position.set(0,1.62,.76).applyMatrix4(actor.matrix);flare.position.copy(spot.position);
        spot.material.opacity=Math.min(1,1.9*a);flare.material.opacity=a;
        spot.scale.setScalar(3.8);flare.scale.set(8,.39,1);
      });
    }
  }
  const projected=new T.Vector3();
  function updateGrid(camera){
    if(world.rallyFilm?.grid&&typeof document!=='undefined'){
      const site=own[0];
      projected.set(0,5.49,6.6).applyQuaternion(site.area.quaternion).add(site.area.position).project(camera);
      const readable=site.area.visible&&site.gate.beam.visible&&Math.abs(projected.x)<.75&&
        Math.abs(projected.y)<.8&&projected.z<1&&projected.z>0;
      const grid=readable?'led':'1';
      if(document.body.dataset.rallyGrid!==grid)document.body.dataset.rallyGrid=grid;
    }
  }
  return {update,updateGrid,prepareResult,hideResult,broadcast:party?.broadcast,dispose(){party?.dispose();map?.dispose();disposeSceneGroup(scene);}};
}
