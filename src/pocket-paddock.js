import * as T from 'three';
import {paintModule} from './rally-camp.js';
import {rivalTeam} from './rival-identity.js';
import {teamBands,SYMBOLS} from './team-liveries.js';
import {BAY_PITCH} from './pro-course.js';

const film=new T.Color('#937052');
export function raceGrime(color,pit){
  if(pit?.pocket)color.lerp(film,pit.dirt*.65);
}

const ink=0x172039,glass=0x265176,rubber=0x1a1c28,steel=0x9aafbe;
const white=0xfffaeb,gold=0xffc718,team=0xffffff;
const capacity=16;
const sides=[-1,1];
const {smoothstep}=T.MathUtils;

// Pure white is the team's paint channel. The visor, boots, tools, stripes
// and wheels retain their baked colours even on the darkest liveries.
function teamPaint(){
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  mat.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
      if(color.r+color.g+color.b<2.999) vColor.rgb=color.rgb;
    `);
  };
  mat.customProgramCacheKey=()=>'pocket-team-paint';
  return mat;
}

function garage(){
  return paintModule(({add,rod})=>{
    const box=(...p)=>add('box',...p);
    const pitch=BAY_PITCH;
    box(steel,-22,3.64,0,11.1,7.33,pitch-.03);
    box(ink,-16.44,2,0,.21,4,6.76);
    box(white,-16.28,4.75,0,.58,1.34,pitch);
    box(ink,-16.26,6.52,0,.7,2.12,pitch-.045);
    for(let i=-1;i<=1;i++){
      box(glass,-15.89,6.44,i*2.39,.11,1.7,2.29);
      box(0x608ca3,-15.82,7,i*2.39,.05,.37,2.29);
    }
    box(white,-21.82,7.74,0,13.1,.38,pitch);
    box(team,-15.26,7.62,0,.23,.26,pitch);
    box(team,-15.98,3.91,0,.94,.23,pitch);
    box(white,-15.94,3.75,0,.88,.09,5.89);
    box(ink,-21.33,8,0,4.62,.14,4.4);
    for(let i=0;i<5;i++)box(glass,-21.33,8.09,-1.72+i*.86,4.42,.07,.75);
    for(const side of sides){
      box(white,-16.14,2.02,3.53*side,.62,4,.28);
      box(team,-15.73,1.57,3.53*side,.3,3.14,.29);
      box(gold,-12+side*1.82,.035,0,.092,.028,5.83);
      for(const end of sides)box(gold,-12+side*1.34,.035,2.87*end,.94,.028,.095);
      // Service booms are on the garage side of the passing lane.
      box(ink,-15.56,1.74,side*3.19,.15,3.48,.13);
      box(white,-13.54,3.42,side*3.19,4.2,.12,.119);
      rod(team,.072,-15.53,2.69,side*3.19,-13.48,3.39,side*3.19);
      for(let i=0;i<4;i++)box(ink,-12.89+i*.28,3.42,side*3.19,.123,.13,.14);
      box(rubber,-11.53,2.97,side*3.19,.043,.92,.043);
      box(gold,-11.53,2.51,side*3.19,.19,.28,.13);
    }
    box(team,-14.62,.026,0,.41,.028,6.49);
    box(gold,-12,.031,0,.94,.03,.084);
    // Rolling tool cabinet, timing screens and two sets of wheels.
    box(team,-15.7,.58,.21,.72,1.04,2.01);
    box(steel,-15.7,1.11,.21,.79,.097,2.1);
    for(let j=0;j<5;j++)box(white,-15.325,.26+.16*j,.21,.032,.036,1.71);
    for(const side of sides){
      box(rubber,-15.88,1.61,.21+side*.51,.124,.65,.95);
      for(let j=0;j<3;j++)box([0x44eac9,gold,0x77aaff][j],-15.812,1.46+j*.15,.21+side*.51,.016,.053,.68-j*.13);
      for(const z of [1.83,2.57])for(let k=0;k<3;k++){
        const y=.12+k*.232;
        add('wheel',rubber,-15.64,y,z*side,.356,.227,.356);
        add('wheel',k===2?gold:steel,-15.64,y+.051,z*side,.358,.025,.358);
        if(k===2)add('wheel',steel,-15.64,y+.119,z*side,.192,.015,.192);
      }
    }
  });
}

// A shared low-poly pit crew keeps even the 16-car race to two character
// batches. The player's close-up continues to use PRL's articulated rig.
function technician(working){
  return paintModule(({add,rod})=>{
    const h=working?.51:.77,tilt=working?.52:.04;
    const f=working?.28:0;
    for(const side of sides){
      const x=side*.144,k=working?.26:.042;
      add('box',ink,x,.09,.038,.22,.17,.35);
      rod(rubber,.102,x,.13,0,x,h*.54,k);
      rod(team,.12,x,h*.54,k,x,h,0);
      rod(team,.106,x*1.75,h+.37,f*.68,x*2.29,h+.09,f+.05);
      rod(white,.083,x*2.29,h+.09,f+.05,x*1.54,h+.033,f+.3);
      add('ball',ink,x*1.54,h+.035,f+.3,.105,.106,.132);
    }
    add('box',team,0,h+.19,f*.44,.57,.58,.4,tilt);
    add('box',white,0,h+.33,f*.7,.58,.115,.412,tilt);
    add('box',ink,0,h-.031,0,.57,.139,.413);
    add('ball',team,0,h+.75,f,.324,.35,.326);
    add('ball',ink,0,h+.756,f+.11,.323,.185,.302,tilt);
    add('box',0x67c6de,0,h+.817,f+.394,.29,.033,.038);
    add('box',gold,0,h+1.067,f,.12,.052,.29);
    add('tube',ink,.19,h+.069,f+.4,.074,.36,.074,Math.PI/2);
    add('tube',gold,.19,h+.069,f+.33,.104,.19,.104,Math.PI/2);
  });
}

function pitBoards(scene,pit){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=96*capacity;
  const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const positions=[],uv=[],indices=[];
  for(let i=0;i<capacity;i++){
    const z=pit.box-i*BAY_PITCH;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      positions.push(-15.945,4.16+v*1.19,z+(1-2*u)*3.38);
      uv.push(u,1-(i+1-v)/capacity);
    }
    const j=i*4;
    indices.push(j,j+1,j+2,j,j+2,j+3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);
  const boards=new T.Mesh(g,new T.MeshBasicMaterial({map}));scene.add(boards);
  return {mesh:boards,dispose:()=>map.dispose(),label(slot,racer,tint,squad){
    const y=96*slot;
    ctx.fillStyle='#0e1a34';ctx.fillRect(0,y,512,96);
    ctx.fillStyle='#'+tint.getHexString();ctx.fillRect(0,y,122,96);
    ctx.fillStyle='#fffbe4';ctx.font='italic 900 71px Arial';ctx.textAlign='center';
    ctx.fillText(String(slot+1).padStart(2,'0'),58,y+73);
    ctx.font='italic 900 61px Arial';
    ctx.fillText(racer?.name??'PRL',270,y+72,261);
    if(squad){
      // Use the grid's actual mark and diagonal bands on one shared atlas.
      const flag=ctx.createLinearGradient(416,y+6,500,y+90);
      for(const [at,c] of teamBands(squad))flag.addColorStop(at/100,c);
      ctx.fillStyle=flag;ctx.fillRect(416,y+6,84,84);
      ctx.save();ctx.translate(426,y+16);ctx.scale(2,2);
      ctx.fillStyle='#fff';ctx.shadowBlur=4;ctx.shadowColor='#041226';
      if(squad.letter){
        ctx.font='900 30px Arial';ctx.fillText(squad.letter,16,27);
      }else{
        const mark=SYMBOLS.find(item=>item.name===squad.symbol);
        if(mark)ctx.fill(new Path2D(mark.path),'evenodd');
      }
      ctx.restore();
    }
    map.needsUpdate=true;
  }};
}

function serviceMotion(pit,i){
  const side=i%2?1:-1,end=i<2?-1:1;
  const on=pit.phase==='service',elapsed=pit.duration-pit.remaining;
  const u=on?smoothstep(Math.min(elapsed,pit.remaining),0,.61):0;
  // Walk around the nose/tail rather than through a stopped car.
  const outside=side>0;
  const x=-14.82+(2.82+side*1.46)*u;
  const start=outside?2.47:.87;
  const z=pit.bay+end*(start+(1.23-start)*u+(outside?1.03*Math.sin(Math.PI*u):0));
  const yaw=Math.PI/2-(outside?Math.PI*smoothstep(u,.54,.96):0);
  return {x,z,yaw,work:u>.91,moving:u>0&&u<=.91,wash:on&&elapsed<pit.duration*.55};
}

export function pocketPaddock(scene,pit,crew,home){
  const squads=[];
  const tint=teamPaint(),unit=new T.Object3D(),color=new T.Color();
  const batch=(name,geometry,mat,n)=>{
    const mesh=new T.InstancedMesh(geometry,mat,n);
    mesh.name=name;mesh.count=0;mesh.frustumCulled=false;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);return mesh;
  };
  const garageRow=batch('pocket-garages',garage(),tint,capacity);
  const boards=pitBoards(scene,pit);
  const standby=batch('pocket-pit-ready',technician(false),tint,4*capacity);
  const tools=batch('pocket-pit-working',technician(true),tint,4*capacity);
  const droplets=batch('pocket-rinse',new T.IcosahedronGeometry(1,0),
    new T.MeshBasicMaterial({color:0xbdf5ff,transparent:true,opacity:.72,depthWrite:false}),capacity*72);
  droplets.castShadow=droplets.receiveShadow=false;
  // The player can see the hose nozzle and impact socket at arm's length.
  const nozzle=batch('pocket-nozzles',paintModule(({add})=>{
    add('tube',ink,0,0,.19,.059,.4,.059,Math.PI/2);
    add('tube',gold,0,0,.12,.098,.21,.098,Math.PI/2);
    add('tube',steel,0,0,.36,.067,.094,.067,Math.PI/2);
    add('box',rubber,0,-.07,.07,.105,.19,.13);
  }),new T.MeshLambertMaterial({vertexColors:true}),4);
  const shadow=batch('pocket-crew-shade',new T.CircleGeometry(.42,9).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({transparent:true,opacity:.34,color:0x00051b,depthWrite:false}),capacity*4);
  shadow.castShadow=shadow.receiveShadow=false;
  const hand=new T.Vector3();
  let teamList=null,assigned;
  function assign(session){
    assigned=session;
    teamList=session?.racers??[{slot:0,isPlayer:true,name:'TÚ'}];
    for(let i=0;i<capacity;i++){
      const r=teamList.find(r=>r.slot===i);
      const squad=squads[i]=r?.isPlayer?home:r?rivalTeam(r.name):null;
      color.set(squad?.primary??'#294982');
      unit.position.set(0,0,pit.box-BAY_PITCH*i);unit.rotation.set(0,0,0);unit.scale.setScalar(1);unit.updateMatrix();
      garageRow.setMatrixAt(i,unit.matrix);garageRow.setColorAt(i,color);
      boards.label(i,r,color,squad);
    }
    garageRow.count=capacity;garageRow.instanceMatrix.needsUpdate=true;garageRow.instanceColor.needsUpdate=true;
  }
  function wash(p){
    for(let i=0;i<72;i++){
      const u=(p.time*2.87+i*.271)%1,side=i%2?1:-1;
      const jitter=Math.sin(i*17.43+p.time*11);
      unit.position.set(-12+side*(.99-u*.81),.82+u*.24+Math.sin(Math.PI*u)*.67+.17*jitter*u,
        p.bay+(i%4<2?-1:1)*(1.2-u*.86)+Math.cos(i*1.43)*u*.76);
      unit.rotation.set(0,0,0);
      unit.scale.setScalar(.024+u*.063);unit.updateMatrix();
      droplets.setMatrixAt(droplets.count++,unit.matrix);
    }
  }
  return {dispose:boards.dispose,update(d,session){
    if(!teamList||assigned!==session)assign(session);
    const near=Math.abs(d.z+55)<220&&Math.abs(d.x+16)<148;
    garageRow.visible=boards.mesh.visible=near;
    standby.count=tools.count=droplets.count=shadow.count=nozzle.count=0;
    if(!near){
      for(const actor of crew)actor.root.visible=false;
      return;
    }
    for(const r of teamList){
      const p=r.isPlayer?d.pit:r.drive.pit;
      const visible=Math.hypot(d.x+12,d.z-p.bay)<97;
      if(r.isPlayer)for(const actor of crew)actor.root.visible=visible;
      if(!visible)continue;
      if(p.phase==='service'&&p.remaining/p.duration>.45&&p.duration-p.remaining>.57)wash(p);
      if(!r.isPlayer)color.set(squads[r.slot].primary);
      for(let i=0;i<4;i++){
        const {x,z,yaw,work,moving,wash}=serviceMotion(p,i);
        unit.position.set(x,.052,z);unit.rotation.set(0,0,0);unit.scale.set(1,1,.78);
        unit.updateMatrix();shadow.setMatrixAt(shadow.count++,unit.matrix);
        const t=p.time+i+.73*r.slot;
        if(r.isPlayer){
          const {root,pose,joints}=crew[i];
          root.position.set(x,.045,z);root.rotation.y=yaw;
          root.scale.setScalar(1);
          pose(work?(wash?'wash':'tool'):moving?'run':'idle',t);
          if(work){
            joints.Grip_L.getWorldPosition(hand);
            unit.position.copy(hand);unit.scale.setScalar(1);
            unit.lookAt(pit.lane,wash?1.24:.24,z+(p.bay-z)*(wash?.6:0));
            unit.updateMatrix();nozzle.setMatrixAt(nozzle.count++,unit.matrix);
          }
        }else{
          const mesh=work?tools:standby;
          const nod=work?.064*Math.sin(t*19):.026*Math.sin(t*2.78);
          unit.position.set(x,.04,z);unit.scale.set(1,1+nod*.7,1);
          unit.rotation.set(nod,yaw+(work?0:.13*Math.sin(t*2.1)),0,'YXZ');unit.updateMatrix();
          mesh.setMatrixAt(mesh.count,unit.matrix);mesh.setColorAt(mesh.count++,color);
        }
      }
    }
    for(const mesh of [standby,tools,droplets,nozzle,shadow])if(mesh.count){
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }};
}
