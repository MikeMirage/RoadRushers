import * as T from 'three';
import {makeFeatherFlags} from './feather-flags.js';
import {crowdModel} from './rally-camp.js';
import {disposeSceneGroup} from './basic-scene.js';

const colors=[0x018eea,0xf42742,0xffcf38,0xf9fcff,0x1251c5,0xff572d];
function texture(width,height,paint){
  const c=document.createElement('canvas');c.width=width;c.height=height;
  paint(c.getContext('2d'));
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}
function arch(width,title){
  const gate=new T.Group(),span=width+2.2;
  const fabric=texture(1536,160,g=>{
    g.fillStyle='#0b1938';g.fillRect(0,0,1536,160);
    g.textBaseline='middle';g.textAlign='center';g.fillStyle='#ffffff';
    g.font='italic 1000 116px system-ui';g.fillText(title,768,75,610);
    for(const x of [0,1176]){
      g.fillStyle=x?'#f22438':'#0079ed';g.fillRect(x,0,360,160);
      g.fillStyle='white';g.font='italic 1000 88px system-ui';g.fillText('PRL',x+180,78);
    }
    for(const x of [365,1051])for(let i=0;i<3;i++)for(let j=0;j<4;j++)if((i+j)%2===0)g.fillRect(x+i*40,j*40,40,40);
  });
  const dark=new T.MeshStandardMaterial({color:0x17223f,roughness:.5});
  const board=new T.MeshBasicMaterial({map:fabric});
  board.addEventListener('dispose',()=>fabric.dispose());
  const box=new T.BoxGeometry();
  function block(x,y,z,w,h,l,mat){
    const m=new T.Mesh(box,mat);m.position.set(x,y,z);m.scale.set(w,h,l);
    gate.add(m);
  }
  block(0,5.15,0,span+.7,1.4,.52,[dark,dark,dark,dark,board,board]);
  for(const sign of [-1,1]){
    const x=sign*span/2;
    block(x,1.9,0,.62,5.7,.62,dark);
    block(x,.64,0,.96,1.78,.96,new T.MeshLambertMaterial({color:colors[sign===1?0:1]}));
    block(x,3.82,0,.7,.13,.7,board);
  }
  return gate;
}
function flashMap(){
  return texture(128,128,g=>{
    const grad=g.createRadialGradient(64,64,0,64,64,64);
    for(const [d,a] of [[0,1],[.08,.92],[.24,.32],[.48,.12],[1,0]])grad.addColorStop(d,'rgba(255,255,255,'+a+')');
    g.fillStyle=grad;g.fillRect(0,0,128,128);
  });
}
// Every crowd variant is instanced across both banks. Only the two small
// event areas and the pooled burst take part in rendering near the line.
export function rallyFestival(world,circuit){
  const scene=new T.Group(),clock={value:0};
  scene.name='rally-festival';world.scene.add(scene);
  const terrain=world.environment.getObjectByName('time-attack-venue')?.userData.rallyAt;
  const own=[];
  function site(p,finish){
    const area=new T.Group();area.position.set(p.x,p.y,p.z);area.rotation.y=p.heading;scene.add(area);
    const half=circuit.widthAt(finish?1:0)/2;
    const gate=arch(2*half,circuit.closed?'PRL RALLY':finish?'META':'SALIDA');
    gate.position.z=finish?-1:-4;
    area.add(gate);
    const floor=(x,z)=>{
      const h=terrain?.(p.x+x*p.normal.x+z*Math.sin(p.heading),p.z+x*p.normal.z+z*Math.cos(p.heading))?.height;
      return Number.isFinite(h)?h-p.y:0;
    };
    const sites=[],crowd=Array.from({length:6},()=>[]),cams=[];
    for(const sign of [-1,1]){
      for(let i=0;i<5;i++){
        const z=(finish?-18:-11)+i*6.6,x=(half+2)*sign;
        const y=floor(x,z);
        if(Math.abs(y)<2)sites.push({x,y,z,heading:-sign*1.05,brand:['prl','pulsora','prl-red','zumvia','gripzen'][i],scale:.93});
      }
      for(let i=0;i<22;i++){
        const z=(finish?-15:-11)+i*1.22,x=(half+1.65+.58*Math.sin(i*12.64)**2)*sign;
        const y=floor(x,z);
        if(Math.abs(y)>1.45||Math.abs(z-gate.position.z)<1.12||sites.some(f=>Math.hypot(x-f.x,z-f.z)<.59))continue;
        const photo=i%6===1;
        const actor=new T.Object3D();
        actor.position.set(x,y,z);actor.rotation.y=-sign*Math.PI/2+Math.cos(8*i)*.26;
        actor.scale.setScalar(.85+.12*Math.cos(i*2.1)**2);actor.updateMatrix();
        crowd[photo?5:(i*3+(sign===1?2:0))%5].push(actor.matrix);
        if(photo)cams.push(new T.Vector3(x-sign*.57,y+1.31,z));
      }
    }
    if(sites.length)area.add(makeFeatherFlags(sites,clock));
    const mat=new T.MeshLambertMaterial({vertexColors:true});
    crowd.forEach((entries,i)=>{
      if(!entries.length)return;
      const batch=new T.InstancedMesh(crowdModel(i),mat,entries.length);
      batch.name=i===5?'Fotógrafos':'Afición';
      entries.forEach((m,j)=>batch.setMatrixAt(j,m));area.add(batch);
    });
    own.push(area);
    return {area,cams,half};
  }
  const start=site(circuit.at(0),circuit.closed);
  const end=circuit.closed?start:site(circuit.at(1),true);
  const fx=new T.Group();end.area.add(fx);
  const map=flashMap();
  function glow(color){
    const obj=new T.Sprite(new T.SpriteMaterial({map,color,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
    fx.add(obj);return obj;
  }
  const cameras=end.cams.map(pos=>{
    const spot=glow(0xffffff),flare=glow(0x8adfff);spot.position.copy(pos);flare.position.copy(pos);
    return {spot,flare};
  });
  const brands=[-1,1].flatMap(side=>[0,1,2].map(k=>({side,k,fire:glow(side===1?0x63ceff:0xff6232)})));
  const chips=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),240);
  chips.frustumCulled=false;fx.add(chips);
  const tint=new T.Color(),part=new T.Object3D();
  for(let i=0;i<chips.count;i++)chips.setColorAt(i,tint.setHex(colors[i%colors.length]));
  function update(pose,dt,t){
    clock.value+=dt;
    for(const group of own)group.visible=Math.hypot(group.position.x-pose.x,group.position.z-pose.z)<82;
    fx.visible=t>=0&&t<3.4;
    if(!fx.visible)return;
    cameras.forEach(({spot,flare},i)=>{
      const age=(t+7-.23*i)%1.34;
      const a=Math.min(1,age*48)*Math.exp(-age*13);
      spot.material.opacity=Math.min(1,1.9*a);flare.material.opacity=a;
      spot.scale.setScalar(3.8);flare.scale.set(8,.39,1);
    });
    for(const {side,k,fire} of brands){
      const age=Math.max(0,t-.28*k);
      fire.position.set(side*(end.half+.75+age*.92),.7+age*(11-4.9*age),-5+k*5);
      fire.scale.setScalar(2.95+.4*Math.sin(31*t));
      fire.material.opacity=age>0?Math.max(0,Math.min(1,2.25-age)):0;
    }
    for(let i=0;i<chips.count;i++){
      const age=t-(i%13)*.063,side=(i&1)?1:-1;
      const launch=Math.max(0,age),drag=1-Math.exp(-launch*1.38);
      const y=1+(4+3*Math.sin(i*1.62))*drag+2.8*drag-2.18*launch;
      part.position.set(side*(end.half+.58-(i*13%41)*.32*drag),y,(i%19)-10+launch*1.33);
      part.rotation.set(i+8*age,4*age+i,7*age);
      part.scale.set(.21,.038,.11).multiplyScalar(age>0&&y>0?Math.min(1,(3.4-t)*3):0);
      part.updateMatrix();chips.setMatrixAt(i,part.matrix);
    }
    chips.instanceMatrix.needsUpdate=true;
  }
  return {update,dispose(){map.dispose();disposeSceneGroup(scene);}};
}
