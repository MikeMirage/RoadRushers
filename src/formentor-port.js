import * as T from 'three';
import {marina} from './pollenca-marina.js';
import {pollencaBeach} from './pollenca-beach.js';
import {waterFront} from './pollenca-moll.js';
import {portHouse} from './formentor-llotja.js';
import {SEA} from './rally-water.js';

const cream=0xfff1cd,slate=0x364453,oak=0x987657,sage=0x376d5a;
const tau=2*Math.PI;
// Keep these lamps out of the shop entrances and the view of the arches.
const streetLamps={2:68.3,10:181.24},beachLamps={3:82.25};

// The waterfront trees share this one geometry. Each pinnate frond has a
// solid spine so the crown still reads at phone resolution. Only the last
// third of each leaflet separates into a thin silhouette at street level.
export function datePalm(){
  const xyz=[],tint=[],weight=[],colour=new T.Color();
  function face(c,a,b,d,e){
    colour.set(c);
    for(const v of e?[a,b,d,a,d,e]:[a,b,d]){
      xyz.push(...v);tint.push(colour.r,colour.g,colour.b);
      weight.push(T.MathUtils.smoothstep(v[1],4.8,6.7));
    }
  }
  const point=(i,y,r)=>[.0076*y*y+Math.sin(i*Math.PI/4)*r,y,Math.cos(i*Math.PI/4)*r];
  for(let j=0;j<19;j++){
    const y=-.4+j*.38,r=.26-.006*j+(j>15?.095:0);
    for(let i=0;i<8;i++){
      const a=point(i,y,r),b=point(i+1,y,r);
      const l=point(i,y+.3,r*.91),h=point(i+1,y+.3,r*.91);
      face((i+j)%3?0xa6744e:0xbc8964,a,b,h,l);
      face(0x644436,l,h,point(i+1,y+.38,r),point(i,y+.38,r));
    }
  }
  for(let i=0;i<22;i++){
    const phi=i*2.4,t=i/22,dx=Math.sin(phi),dz=Math.cos(phi);
    const frond=u=>{
      const r=u*(3.88-2.79*t**3);
      const y=6.61+u*(1.9+2.22*t)-u*u*(4.42-3.26*t);
      return [.32+dx*r,y,dz*r];
    };
    function blade(u,s){
      const w=.45*s*Math.sin(.16+2.98*u),[x,y,z]=frond(u+.09*Math.abs(w));
      return [x-dz*w,y-.52*Math.abs(w),z+dx*w];
    }
    const green=i<4?0x827638:i%3?0x366329:0x547c37;
    for(let j=0;j<9;j++)for(const sign of [-1,1]){
      const a=j/9,b=(j+1)/9;
      const left=frond(a),right=frond(b);
      face(green,left,blade(a,.57*sign),blade(b,.59*sign),right);
      for(let k=0;k<2;k++){
        const v=a+k/18;
        const c=(i+k+j)%3?0x638838:0x92a844;
        face(i<3?0xb9a04f:c,blade(v,.23*sign),blade(v+.055,.21*sign),blade(v+.105,sign));
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  g.setAttribute('flex',new T.Float32BufferAttribute(weight,1));
  g.computeVertexNormals();
  return g;
}

function villa(b,m,i){
  const {box,rod,leaf,glow}=b.frame(m,15);
  const shutters=[sage,0x326d78,0x317260,0x556a3d][i%4];
  const stucco=[0xffe7bd,0xffd5a3,0xfbe7d8,0xfff3e0,0xe7b387][i%5];
  const floors=i%3===0?3:2,h=floors*3.36;
  box(0,h*.5-.36,0,9.1,h+.72,14.55,stucco,0,0,0,true);
  box(0,.28,0,9.3,.73,14.68,0xa98c78);
  box(0,h,0,9.61,.34,15.14,cream);
  for(let level=0;level<floors;level++){
    const y=.31+level*3.36;
    for(let j=-2;j<=2;j++){
      const z=j*2.66,door=j===0&&level===0;
      box(-4.61,y+1.4,z,.14,2.07,1.37,cream);
      box(-4.72,y+1.4,z,.11,1.89,1.18,slate);
      if(door)box(-4.77,1.35,z,.21,2.71,1.66,shutters);
      else{
        const pane=(i+j+level)%4===0?glow:box;
        pane(-4.793,y+1.4,z,.06,1.69,.96,pane===glow?0xffc46e:0x66818a);
        box(-4.84,y+1.4,z,.06,1.85,.063,cream);
        for(const sign of [-1,1])box(-4.74,y+1.39,z+sign*.899,.12,1.974,.52,shutters);
      }
      if(j%2===0){
        box(z*.69,y+1.42,-7.32,1.41,2.17,.21,cream);
        box(z*.69,y+1.42,-7.47,1.27,2,.16,shutters);
      }
    }
    if(!level)continue;
    box(-5.25,y-.23,0,1.68,.29,12.53,cream);
    for(let j=-13;j<=13;j++)box(-5.99,y+.31,j*.468,.052,.94,.047,slate);
    box(-5.99,y+.78,0,.09,.09,12.35,slate);
    for(const sign of [-1,1]){
      box(-5.86,y+.187,sign*3,.51,.41,2.46,0xa35237);
      for(let j=-3;j<=3;j++){
        leaf(-5.93,y+.44,sign*3+j*.32,.71,.54,.58,sage);
        leaf(-6.21,y+.55,sign*3+j*.32,.38,.32,.39,i%2?0xfc447b:0xe73849);
      }
    }
  }
  for(const sign of [-1,1]){
    box(2.36*sign,h+.93,0,5.44,.27,15.52,0xb76143,-sign*.29);
    box(2.36*sign,h+.79,-7.59,5.31,.28,.31,cream,-sign*.29);
    rod(-5.79,1.52,sign*5,.29,3.17,.29,cream);
    if(floors===2)rod(-5.79,4.87,sign*5,.25,3.61,.25,cream);
  }
  for(let j=0;j<8;j++)
    box(0,h+j*.18,-7.21,9.59-j*1.17,.215,.43,stucco);
  box(2.3,h+1.42,-3.55,.81,1.65,.84,cream);
  box(2.3,h+2.32,-3.55,.96,.23,.96,0xda855e);
}

// A cambered triangular sail and a narrow, flared hull. The waterline is
// independent of the promenade and the grade of the nearest road sample.
function sail(){
  const g=new T.BufferGeometry();
  const v=[0,0,0,0,.91,.15,.076,.11,.49,0,0,1];
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setIndex([0,1,2,1,3,2,2,3,0]);g.computeVertexNormals();return g;
}

function boats(kit,b,m,x,k,turn,index){
  const y=SEA-kit.c.at(m/kit.c.length,x).y;
  const {point,box,rod,angle}=b.frame(m,x,y,turn);
  const band=[0x239cb9,0xc23c39,0x235378][index%3];
  b.place('llaüt',point(0,.16*k,0),2.88*k,1.22*k,9.18*k,cream,0,0,angle);
  b.place('llaüt',point(0,.73*k,0),2.94*k,.19*k,9.19*k,band,0,0,angle);
  box(0,1.11*k,-.84*k,1.97*k,.79*k,3.19*k,0xe4dbc8);
  box(0,1.32*k,-.74*k,2.01*k,.27*k,3.23*k,slate);
  box(0,1.58*k,-.78*k,2.16*k,.16*k,3.48*k,cream);
  rod(0,6.55*k,.41*k,.124*k,11.94*k,.124*k,slate);
  box(0,2.05*k,-1.44*k,.105*k,.114*k,3.83*k,slate);
  if(index%4===1){
    b.place('vela',point(0,2.11*k,.35*k),8*k,10.98*k,3.44*k,0xfff1d4,0,0,angle+Math.PI);
    b.place('vela',point(0,2.09*k,.43*k),6*k,8.52*k,3.06*k,0xe6ecff,0,0,angle);
  }else{
    box(0,2.174*k,-1.26*k,.28*k,.29*k,3.47*k,cream);
    for(const sign of [-1,1])
      box(0,6.39*k,sign*1.81*k,.046*k,10.42*k,.042*k,0xaaa39b,0,-sign*.36);
  }
  box(0,12.13*k,-.29*k,.052*k,.57*k,1.35*k,band);
}

function jetty(b,m,x){
  const {box,rod}=b.frame(m,x);
  for(let i=0;i<25;i++)
    box(-.52*i,-.36,0,.51,.26,2.45,i%2?oak:0xb38b61);
  for(const sign of [-1,1])
    for(let i=0;i<5;i++)rod(-i*3,-1.16,1.08*sign,.29,3.08,.29,oak);
}

function parasol(){
  const g=new T.CylinderGeometry(.051,1,.53,12,1,true).toNonIndexed();
  const colors=[];
  for(let i=0;i<12;i++)for(let j=0;j<6;j++)colors.push(...(i%2?[1,.949,.78]:[.045,.411,.439]));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));return g;
}

export function portFront(kit,plant,u){
  const {c,types}=kit;
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide});
  types.vela=[sail(),mat];
  types['llaüt']=[new T.CylinderGeometry(.5,.24,1,14),mat];
  types.parasol=[parasol(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})];
  types.palm[0]=datePalm();
  const b=kit.batch('port',{reach:234});
  for(let i=0;i<8;i++)if(i!==2)villa(b,37+i*19.39,i);
  portHouse(kit,b,u.nightMix);
  const moorings=waterFront(kit,b);
  const bathingArea=pollencaBeach(kit,u);
  for(const side of [-1,1]){
    for(let i=0;i<12;i++){
      // Leave a clear sightline from the two kayaks to the three arches.
      const m=i===3?(side>0?85.1:71.22):32.8+i*14.23+(side>0?4.6:0);
      const x=side>0?8.19:-9.39;
      const p=c.at(m/c.length,x);
      const pine=i%4===0&&side<0;
      plant(b,pine?'pine':'palm',p,pine?1.48:.78+.17*Math.sin(i),0xfff0d1,m);
      const lampZ=(side>0?streetLamps:beachLamps)[i]??m+6.76;
      const lamp=b.frame(lampZ,side>0?7.59:-9.1);
      if(!pine){
        const tree=b.frame(m,x);
        tree.rod(0,.13,0,1.55,.064,1.55,0x9a8b7a);
        tree.rod(0,.171,0,1.38,.042,1.38,0x745041);
        for(let j=0;j<9;j++){
          const a=j*2.41,r=.47+.09*Math.cos(j);
          tree.leaf(r*Math.sin(a),.22,r*Math.cos(a),.45,.25,.36,0x67852a);
          if(j%2)tree.leaf(r*Math.sin(a),.33,r*Math.cos(a),.19,.15,.17,j%3?0xf94765:0xffbc45);
        }
      }
      lamp.box(0,2.37,0,.125,4.61,.142,slate);
      lamp.box(-side*.44,4.49,0,.88,.082,.21,slate);
      lamp.glow(-side*.55,4.44,0,.48,.032,.18,0xffecc0);
    }
  }
  marina(kit,u,moorings,bathingArea);
  b.done();
}

export function port(kit,s,plant,u){
  portFront(kit,plant,u);
  const {c,terrain}=kit;
  const beach=kit.batch('platja',{reach:259});
  for(let i=0;i<12;i++){
    const m=s.platja+9+i*11.15,x=-12.7-1.56*Math.sin(i*.81);
    if(i===7||i===8)continue;
    const p=c.at(m/c.length,x),h=terrain.contactHeight(p.x,p.z)-p.y;
    const f=beach.frame(m,x,h);
    f.rod(0,1.31,0,.084,2.81,.084,oak);
    beach.place('parasol',f.point(0,2.48,0),1.77,1.31,1.77,0xffffff,0,0,i*tau/12);
    for(const sign of [-1,1]){
      f.box(-.61,.29,sign*.78,1.86,.22,.67,cream);
      f.box(.34,.56,sign*.78,.85,.13,.67,0x629ea5,.75);
      for(const x of [-1.22,.33])f.box(x,.124,sign*.78,.11,.39,.57,oak);
    }
    if(i>0&&i%3===0){
      const t=c.at(m/c.length,-8.75);
      t.y=terrain.contactHeight(t.x,t.z);
      plant(beach,'pine',t,1.11,0xfffbd9,i);
    }
  }
  jetty(beach,s.platja+93,-16);
  for(let i=0;i<4;i++)boats(kit,beach,s.platja+20+i*38,-39.18+7*Math.sin(i),.89,.62+i,i+1);
  beach.done();
}
