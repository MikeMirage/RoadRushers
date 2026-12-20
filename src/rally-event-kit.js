import * as T from 'three';
import {paintModule,truck} from './rally-camp.js';
import {FEATHER_PRINTS,printAtlas} from './feather-flags.js';
import {ledWall} from './rally-led.js';

const blue=0x008cff,red=0xf2193a,white=0xf3f7ff,ink=0x101731,steel=0x8294ab,black=0x080d17;
const halfPi=Math.PI/2;
export const livery=side=>side===1?blue:red;

function moduleMesh(parent,name,draw,lit=false){
  const mesh=new T.Mesh(paintModule(draw),lit?new T.MeshBasicMaterial({vertexColors:true}):
    new T.MeshLambertMaterial({vertexColors:true}));
  mesh.castShadow=mesh.receiveShadow=!lit;
  mesh.name=name;parent.add(mesh);return mesh;
}

// Four chords, diagonal bracing and shoes, packed in the same draw.
function tower({rod,add},x,z,height,color){
  add('round',ink,x,.64,z,1.13,1.88,1.18);
  add('round',color,x,1.04,z,1.16,.84,1.22);
  for(const side of [-1,1]){
    for(const face of [-1,1])rod(steel,.067,x+side*.34,.95,z+face*.36,x+side*.34,height,z+face*.36);
    for(let k=0;k<8;k++){
      const a=.34*(k%2?1:-1),y=1.44+(height-1.44)*k/8,h=(height-1.44)/8;
      rod(white,.038,x+a,y,z+side*.36,x-a,y+h,z+side*.36);
      rod(steel,.037,x+side*.34,y,z+a,x+side*.34,y+h,z-a);
    }
  }
  add('box',ink,x,height,z,1.12,.16,1.14);
}

function soundStack({add},x,z){
  for(let n=0;n<4;n++){
    const y=4.73-n*.57;
    add('round',black,x,y,z,.98,.55,.66);
    for(const s of [-1,1]){
      add('tube',0x3f4962,x+s*.219,y,z+.34,.191,.04,.191,halfPi);
      add('tube',ink,x+s*.219,y,z+.369,.134,.042,.134,halfPi);
    }
  }
}

export function eventPortal(area,half,z){
  const anchor=new T.Group();anchor.position.z=z;anchor.name='PRL • Pórtico';area.add(anchor);
  const span=2*half+2.84,beam=new T.Group();anchor.add(beam);
  moduleMesh(anchor,'Torres · PA',b=>{
    for(const s of [-1,1]){
      const x=s*(half+1.31);
      tower(b,x,0,7.57,livery(s));
      soundStack(b,x+s*1.15,-.39);
      b.add('box',ink,x+s*.72,5.24,-.4,2,.26,.79);
      for(const sign of [-1,1]){
        b.add('round',livery(s),x,3.26,sign*.47,.65,3.32,.24);
        for(let j=0;j<4;j++)
          b.add('box',white,x,2.12+j*.33,sign*.606,.68,.096,.022,0,0,-s*.33);
      }
      b.add('round',ink,x,7.99,0,1.88,1.07,.43,-.17);
    }
  });
  moduleMesh(anchor,'Baterías de focos',b=>{
    for(const s of [-1,1])for(const face of [-1,1])for(let j=-1;j<2;j++)for(const h of [-.22,.22]){
      b.add('tube',0xfff0c0,s*(half+1.31)+j*.54,7.99+h,face*.235-.17*h,.184,.106,.184,halfPi-.17);
    }
  },true);
  const frame=moduleMesh(beam,'Celosía y bastidor',b=>{
    b.add('box',black,0,5.48,0,span+.27,2.57,1.08);
    for(const s of [-1,1]){
      b.add('box',ink,0,4.29,s*1.0,span+.41,.135,.77);
      b.add('box',steel,0,6.69,s*.6,span+.52,.09,.37);
      b.add('box',livery(s),s*span*.25,6.82,0,span*.5,.18,1.44);
      b.rod(steel,.062,-span/2,7.32,s*.38,span/2,7.32,s*.38);
      for(let i=0;i<24;i++){
        const x=span*(i/24-.5);
        b.rod(white,.035,x,6.88,s*.38,x+span/48,7.32,s*.38);
        b.rod(steel,.035,x+span/48,7.32,s*.38,x+span/24,6.88,s*.38);
      }
    }
  });
  const strips=moduleMesh(beam,'Focos · línea',b=>{
    for(const s of [-1,1])for(let i=-5;i<=5;i++){
      b.add('box',i===0?white:i<0?blue:red,span*i/11,4.263,s*1.393,span/11-.066,.074,.04);
      b.add('box',0xffeed6,span*i/11,4.207,s*.53,.53,.057,.4);
    }
  },true);
  const material=[frame.material,strips.material];
  const display=ledWall(beam,span,material);
  for(const m of material)m.transparent=true;
  // Project the sight line to roof height. Only the lintel dissolves.
  // Supports keep their depth even in a near-vertical phone view.
  function clearSight(camera,pose){
    const point=area.position,yaw=area.rotation.y;
    const k=(point.y+5.5-pose.y-.67)/(camera.y-pose.y-.67);
    let a=1;
    if(k>0&&k<1){
      const x=pose.x+(camera.x-pose.x)*k-point.x;
      const u=pose.z+(camera.z-pose.z)*k-point.z;
      const distance=Math.abs(x*Math.sin(yaw)+u*Math.cos(yaw)-z);
      a=T.MathUtils.smoothstep(distance,3.62,5.08);
    }
    beam.visible=a>.02;
    for(const m of material){m.opacity=a;m.depthWrite=a>.97;}
  }
  return {display,clearSight,beam};
}

// Printed modules share the eight PRL/sponsor designs used by the flags.
// Accumulate all boards (including truck vinyls) into one atlas draw.
export function eventPrints(area){
  const xyz=[],uv=[],indices=[];
  const p=new T.Vector3();
  function sign(parent,brand,x,y,z,w,h,ry=0,rx=0){
    const index=Math.max(0,FEATHER_PRINTS.indexOf(brand));
    const offset=xyz.length/3;
    parent.updateMatrix();
    for(const b of [0,1])for(const a of [0,1]){
      p.set((a-.5)*w,(b-.5)*h,0).applyEuler(new T.Euler(rx,ry,0,'YXZ'));
      p.x+=x;p.y+=y;p.z+=z;p.applyMatrix4(parent.matrix);
      xyz.push(p.x,p.y,p.z);uv.push((index%4+.01+.98*a)/4,(1-(index>>2)+.02+.96*b)/2);
    }
    indices.push(offset,offset+1,offset+2,offset+2,offset+1,offset+3);
  }
  function finish(){
    if(!indices.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);g.computeVertexNormals();
    const map=printAtlas(),mat=new T.MeshLambertMaterial({map});
    mat.addEventListener('dispose',()=>map?.dispose());
    const signs=new T.Mesh(g,mat);signs.name='Patrocinadores PRL';area.add(signs);
  }
  return {sign,finish};
}

export function grandstand(area,prints,side,x,y,z,roof,seat){
  const stand=new T.Group(),paint=livery(side);
  stand.position.set(x,y,z);stand.rotation.y=-side*halfPi;
  stand.name='Tribuna PRL';area.add(stand);
  moduleMesh(stand,'Grada modular',b=>{
    for(let i=0;i<4;i++){
      b.add('box',ink,0,i*.35-.24,-i*.93,8.34,1.36,.98);
      b.add('box',steel,0,i*.35+.46,-i*.93,8.4,.118,1.01);
    }
    for(const s of [-1,1]){
      b.rod(steel,.066,s*4.12,-.42,-3.19,s*4.12,4.56,-3.19);
      b.rod(white,.043,s*4.12,1.27,.5,s*4.12,2.4,-3.1);
      b.rod(steel,.058,s*4.12,.2,.5,s*4.12,1.27,.5);
    }
    b.add('box',paint,0,.79,.59,8.44,.83,.18);
    b.rod(white,.047,-4.13,1.266,.55,4.13,1.266,.55);
    if(roof){
      for(const s of [-1,1]){
        b.rod(steel,.08,s*4.09,4.45,-3.2,s*4.09,4.88,.37);
        b.rod(steel,.062,s*4.09,3.18,-3.2,s*4.09,4.69,-1.15);
      }
      b.add('round',paint,0,4.78,-1.48,8.82,.26,4.05,-.119);
      for(let j=-1;j<=1;j++)b.add('box',white,2.9+j*.41,4.943,-1.48,.23,.02,4.04,-.119);
      b.add('box',ink,0,4.822,.53,8.82,.341,.134);
    }
  });
  for(let j=-1;j<=1;j++)prints.sign(stand,j===0?'prl':j<0?'pulsora':'gripzen',j*2.77,.804,.694,2.69,.745);
  if(roof)prints.sign(stand,'prl',-.82,4.936,-1.43,4.28,1.31,0,-halfPi-.119);
  for(let row=0;row<4;row++)for(let i=0;i<10;i++){
    const n=i+row*10+(side===1?11:0);
    if(n%17===6)continue;
    seat(x+side*row*.93,y+.52+row*.35,z+side*((i-4.5)*.812+.109*Math.cos(n*31)),
      -side*halfPi,n);
  }
}

export function servicePark(area,prints,side,x,y,z){
  const team=new T.Group(),color=livery(side);
  team.name='PRL • Asistencia';team.position.set(x,y,z);team.rotation.y=side===1?0:Math.PI;area.add(team);
  moduleMesh(team,'Camión de asistencia',b=>{
    truck(b,color);
    for(const s of [-1,1]){
      b.add('box',white,s*1.289,2.16,-1.08,.024,1.34,3.71);
      b.add('tube',ink,s*.84,2.84,2.35,.111,.61,.111,0,0,halfPi);
    }
    b.add('round',white,0,3,-1.11,2.18,.12,3.52);
  });
  for(const s of [-1,1])prints.sign(team,'prl',s*1.308,2.16,-1.08,3.55,1.12,s*halfPi);
  prints.sign(team,'prl-blue',0,3.071,-1.11,3.4,1.12,-halfPi,-halfPi);
}

// Inflatable racing mascot: a stitched pressure suit with oversized gloves,
// visor, checker belt and a weighted foot. Animated as one flexible figure.
export function inflatable(area,side,x,y,z){
  const color=livery(side);
  const m=moduleMesh(area,'Piloto hinchable',b=>{
    b.add('tube',ink,0,.24,0,1.18,.74,1.18);
    for(const s of [-1,1]){
      b.rod(color,.355,s*.4,.41,0,s*.27,1.57,0);
      b.add('ball',ink,s*.4,.69,.16,.42,.27,.49);
      b.rod(color,.29,s*.45,2.19,0,s*1.08,2.7,.07);
      b.rod(white,.268,s*1.08,2.7,.07,s*1.36,3.4,.18);
      b.add('ball',color,s*1.36,3.4,.18,.339,.41,.355);
    }
    b.add('ball',white,0,1.98,0,.84,.96,.67);
    b.add('tube',color,0,1.72,0,.8,.28,.68);
    for(let i=-2;i<=2;i++)b.add('box',i%2?blue:red,i*.161,2.12,.668,.143,.149,.032);
    b.add('ball',color,0,3.5,0,1.11,1.082,1.052);
    b.add('ball',ink,0,3.51,.31,1.125,.64,.89);
    b.add('ball',0x2368ac,0,3.64,.476,1.071,.412,.746);
    b.add('ball',white,-.43,3.78,1.13,.31,.052,.054);
    b.add('ball',white,0,4.03,.09,.22,.581,1.01);
  });
  m.position.set(x,y,z);m.rotation.y=-side*1.09;m.scale.setScalar(1.32);
  return m;
}

export function launchers(area,half,z,floor,finish){
  const pairs=finish?3:4;
  const nozzles=[];
  moduleMesh(area,'Batería de color',b=>{
    for(const s of [-1,1])for(let i=0;i<pairs;i++){
      const x=(half+.79)*s,u=z+[-6,-2.2,2.8,8.6][i],y=floor(x,u);
      const tip={x:x+s*.27,y:y+1.16,z:u,s,i};nozzles.push(tip);
      b.add('round',ink,x,y+.15,u,.8,.49,.78);
      b.rod(black,.25,x,y+.31,u,tip.x,tip.y,u);
      b.rod(livery(s),.259,x+s*.152,y+.79,u,x+s*.242,y+1.064,u);
    }
  });
  return nozzles;
}
