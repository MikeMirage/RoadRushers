import * as T from 'three';
import {rallyAnchor} from './rally-anchors.js';
import {dryStone} from './tramuntana-pedra.js';

const signs=[-1,1],stone=[0xb89b80,0xae927d,0xbbaa96,0xccb5a1,0xd1bb9b];
const pick=(list,rand)=>list[Math.floor(rand()*list.length)];

// Walk along the actual edge, using each pair of verge points to find the
// grade and bearing. The collision footprint follows each stone course.
function wall(kit,b,from,to,side,depth,h,rand,quay=false){
  const {c,terrain}=kit,L=c.length;
  const steps=Math.ceil((to-from)/3.45);
  function endpoint(i){
    const m=from+(to-from)*i/steps;
    const x=side*(c.widthAt(m/L)*.5+depth);
    const p=c.at(m/L,x);
    if(!quay&&depth>1.6)p.y=terrain.contactHeight(p.x,p.z);
    return p;
  }
  let p=endpoint(0);
  for(let i=1;i<=steps;i++){
    const q=endpoint(i),dx=q.x-p.x,dz=q.z-p.z,dy=q.y-p.y;
    const yaw=Math.atan2(dx,dz),pitch=-Math.atan2(dy,Math.hypot(dx,dz));
    const len=Math.hypot(dx,dy,dz);
    const center={x:(q.x+p.x)/2,z:(q.z+p.z)/2,y:(q.y+p.y)/2};
    const thick=quay?1:.68,base=quay?2.83:1.09;
    const fill=h+base;
    b.place(quay?'box':'pedra',{...center,y:center.y+h-fill*.5},thick,fill,len+.136,pick(stone,rand),0,pitch,yaw,depth<4);
    b.place(quay?'box':'pedra',{...center,y:center.y+h},thick+.13,.18,len+.14,quay?0xe9d3a2:0xd3c1a8,0,pitch,yaw);
    if(!quay&&depth<1.6&&i%4===2){
      b.place('pedra',{...center,y:center.y+h+.14},.37,.34,.45,0x635649,0,pitch,yaw);
      const f={x:center.x-.236*Math.sin(yaw),y:center.y+h+.19,z:center.z-.236*Math.cos(yaw)};
      b.place('glow',f,.27,.1,.055,side===1?0xffbc55:0xfff5cf,0,0,yaw);
    }
    p=q;
  }
}

export function quayWall(kit,s,rand){
  for(let m=s.port+6;m<kit.c.length-62;m+=106){
    const b=kit.batch('moll');
    wall(kit,b,m,Math.min(m+106,kit.c.length-62),1,3.51,.22,rand,true);
    b.done();
  }
}

function terraces(kit,s,rand){
  kit.types.pedra=[kit.types.box[0],dryStone()];
  const b=kit.batch('marges');
  for(const a of [-161,-56,49]){
    for(const depth of [7.32,13.58])wall(kit,b,s.marges+a,s.marges+a+98,1,depth,.6,rand);
    if(a<0)wall(kit,b,s.marges+a,s.marges+a+99,-1,1.61,.98,rand);
  }
  for(const [a,z] of [[-15,124],[144,229],[245,333],[337,391]]){
    wall(kit,b,s.marges+a,s.marges+z,-1,1.99,1.07,rand);
    wall(kit,b,s.marges+a,s.marges+z,-1,7.88,.94,rand);
    wall(kit,b,s.marges+a,s.marges+z,-1,14.01,.8,rand);
    wall(kit,b,s.marges+a,s.marges+z-11,1,1.6,.71,rand);
  }
  b.done();
  for(let m=s.miramar+27;m<s.marges-16;m+=125){
    const b=kit.batch('cornisa');
    wall(kit,b,m,Math.min(m+121,s.marges-15),1,1.26,.69,rand);
    b.done();
  }
  for(let m=s.coll-78;m<s.port-118;m+=118){
    const b=kit.batch('coll');
    wall(kit,b,m,Math.min(m+106,s.port-108),-1,1.43,1.21,rand);
    if(rand()<.76)wall(kit,b,m+12,Math.min(m+98,s.port-106),1,1.39,.64,rand);
    b.done();
  }
}

// The viewing side of a hairpin gets a rhythm of blue direction boards.
// Only the legs go into the verge. Keep line of sight to the inside apex.
function chevrons(kit){
  const {c}=kit;
  for(const {spec,from,to} of c.layout.sections){
    if(!(spec.angle>=101))continue;
    const b=kit.batch('revolt',{reach:123});
    const side=spec.direction==='left'?-1:1;
    const n=spec.angle>130?4:2;
    for(let i=0;i<n;i++){
      const m=from+(to-from)*(.2+.54*i/n),x=side*(c.widthAt(m/c.length)*.5+1.96);
      const {box}=b.frame(m,x,.06,side*.56);
      for(const q of signs)box(q*.61,1.21,0,.091,2.71,.096,0x737675);
      box(0,2.22,0,2.27,1.1,.095,0xfffdef);
      box(0,2.22,-.057,2.16,1.01,.066,0x11569b);
      for(let j=-1;j<=1;j++)for(const q of signs)
        box(j*.657,2.22+q*.21,-.111,.22,.58,.07,0xffffff,q*-side*.737);
    }
    b.done();
  }
}

function mirador(kit,s){
  const b=kit.batch('son-marroig');
  const m=s.miramar+297;
  const {box,rod,cone,rock}=b.frame(m,14.11);
  const cream=0xfff0d0;
  rock(0,-29,0,14,66,15,0xb69979);
  rod(0,-4.1,0,10.68,10.22,10.68,0xb99672);
  for(let i=0;i<3;i++)rod(0,1+i*.23,0,9.69-.72*i,.31,9.69-.72*i,cream);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,n=3.19,x=n*Math.sin(a),z=n*Math.cos(a);
    rod(x,3.91,z,.42,4.92,.42,0xfff2dc);
    for(const y of [1.73,5.94,6.24])box(x,y,z,.71,.29,.71,cream,0,0,a);
  }
  rod(0,6.56,0,8.46,.57,8.46,cream);
  rod(0,6.93,0,9.19,.18,9.19,0xe3d6b8);
  cone(0,7.96,0,9.12,2.01,9.12,0xf9ede3);
  rod(0,9.25,0,.32,.97,.32,cream);
  b.done();
}

// A real opening through the rock, seen against the sky and water on
// approach to the first left. The long submerged roots hide the sea seam.
function foradada(kit,s){
  const base=kit.c.at(s.foradada/kit.c.length,104);
  const shape=new T.Shape();
  const outline=[[-46,-7],[-43,9],[-35,19],[-33,28],[-23,34],[-20,47],[-11,51],[-3,56],[11,52],
    [19,48],[28,35],[31,23],[39,13],[42,2],[45,-7]];
  outline.forEach(([x,y],i)=>shape[i?'lineTo':'moveTo'](x,y));shape.closePath();
  const hole=new T.Path();
  for(let i=0;i<17;i++){
    const t=i*Math.PI*2/17,r=1+.09*Math.cos(5*t);
    hole[i?'lineTo':'moveTo'](14.5*r*Math.cos(t)+3,30+11.7*r*Math.sin(t)+1.5*Math.cos(t));
  }
  hole.closePath();shape.holes.push(hole);
  const g=new T.ExtrudeGeometry(shape,{depth:18,bevelEnabled:true,bevelSize:2.1,bevelThickness:3.2,bevelSegments:2});
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    p.setXYZ(i,x-.24*y,y+.055*z,z+2.71*Math.sin(x*.17+y*.11)+.18*y);
  }
  g.computeVertexNormals();
  const b=kit.batch('foradada',{reach:355});
  kit.types.arc=[g,kit.types.rock[1]];
  const site={x:base.x+73,y:-1.5,z:base.z+82};
  b.place('arc',site,.89,1.31,.93,0xd5ac88,0,0,.78);
  // A crumbling spur runs down to the low reef, leaving the eye open.
  for(let i=-6;i<=4;i++){
    const x=site.x+10.3*i,z=site.z-8.1*i,h=(17+4*Math.sin(i*2))*(1-.016*i*i);
    b.place('rock',{x,z,y:0},29,h*2,35+9*Math.cos(i),stone[(i+6)%5],.14,.17,.52*i);
  }
  for(const [a,h,w] of [[-48,19,26],[-36,31,23],[-29,45,18],[30,25,13],[37,22,21]]){
    const x=site.x+.71*a,z=site.z-.71*a;
    b.place('rock',{x,z,y:h*.47},w,h*1.17,31,0xc9a788,.18*Math.sign(a),-.21,.65);
    for(let i=0;i<3;i++){
      const q={x:x-i*1.2,y:h*.89-i*.19,z:z+i*1.43};
      b.place('brolla',q,4.8,4.47,4.68,0x899463,0,0,i*1.14);
    }
  }
  b.done();
}

function cuts(kit,s,rand){
  const {c,terrain}=kit;
  for(let from=s.miramar-65;from<s.port-104;from+=130){
    const b=kit.batch('cingle');
    const to=Math.min(from+130,s.port-104);
    for(let m=from;m<to;m+=4.3+rand()*4.1){
      if(m>s.marges-182&&m<s.coll-81)continue;
      const coastal=m<s.marges;
      const half=c.widthAt(m/c.length)*.5,d=coastal?7.42+rand()*2:7.1+rand()*4;
      const p=c.at(m/c.length,-half-d);
      const g=terrain(p.x,p.z);
      if(g.d<d-1)continue;
      const h=coastal?15+rand()*17:7+rand()*10;
      p.y=g.height-3.25;
      const a=coastal?rallyAnchor('rock',p.x,p.y-h*.5,p.z,3.8,h):null;
      const tilt=.29*Math.sin(.81*m),bearing=.24*Math.cos(.56*m);
      b.place('rock',p,8.76,h,9.7+rand()*6.2,pick(stone,rand),.12*rand(),rand()*.08+tilt,p.heading+bearing,a);
      if(coastal){
        const ledge=c.at(m/c.length,-half-5.48);
        const rise=5.83+3.34*Math.cos(m*1.73);
        ledge.y=Math.min(ledge.y+2.63+1.95*Math.sin(m*1.32),terrain.contactHeight(ledge.x,ledge.z)+.18*rise);
        b.place('rock',ledge,5.86,rise,9.72,stone[Math.floor(m)%5],.15,tilt,ledge.heading-bearing);
        if(tilt<.13)b.place('brolla',{...ledge,y:ledge.y+.24*rise},2.51,2.83,2.75,0x9eac7b,0,0,m);
        const q=c.at(m/c.length,half+9.33+rand()*4.29);
        q.y=p.y*.35-6;
        b.place('rock',q,10.68,p.y*.77+11,14.36,pick(stone,rand),-.08,.08,q.heading);
      }
    }
    b.done();
  }
}

// Z increases from the town to the harbour, but all the stacked turns at
// a given latitude need to stay in front of the same mountain. Use their
// combined envelope, with a second, more distant line of limestone peaks.
function mountains(kit,s){
  const {c}=kit;
  const key=m=>c.at(m/c.length).z;
  const seaStart=key(s.miramar),seaEnd=key(s.marges+131),finish=key(s.port),top=key(s.cim);
  const begin=key(s.coll)-165,end=finish-42;
  const {smoothstep}=T.MathUtils;
  const material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
  const chalk=new T.Color(0xbea690),scrub=new T.Color(0x52623a),tint=new T.Color();
  const span=5,rows=Math.ceil((c.at(1).z+240)/span);
  const profile=Array.from({length:rows+1},(_,i)=>{
    const z=i*span-100;
    const pass=smoothstep(z,begin,begin+127)*(1-smoothstep(z,end-127,end));
    const nearby=[];
    let left=-Infinity,right=Infinity,y=0;
    for(let k=0;k<c.samples.length;k+=8){
      const p=c.samples[k],dist=Math.abs(p.z-z);
      const d=Math.max(0,dist-48)*.39;
      left=Math.max(left,p.x-d);right=Math.min(right,p.x+d);
      y=Math.max(y,p.y-d*.77);
      if(pass&&dist<170&&k%16===0)nearby.push(p);
    }
    return {z,left,right,y,pass,nearby};
  });
  // The stock road skirt falls below sea level at its outer edge. A
  // continuous valley underneath the switchbacks closes the gap between
  // those skirts and the two ridges. Take the lowest allowable contour
  // across every nearby turn, including lower ones on the opposite flank.
  function contour(row,x,z){
    if(!row.pass)return -6;
    let low=Infinity;
    for(const p of row.nearby)
      low=Math.min(low,p.y+.23*Math.sqrt((p.x-x)**2+(p.z-z)**2));
    const roll=2.3*Math.sin(.074*z+.12*x)+1.13*Math.sin(.17*z-.25*x);
    return -6+row.pass*Math.max(7,low-6+roll);
  }
  function joinValley(from,vertices,rgb,index,b){
    const count=32;
    for(let i=from;i<=Math.min(rows,from+34);i++){
      const row=profile[i],a=row.west,h=row.east;
      for(let j=0;j<=count;j++){
        const u=j/count,x=a.x+(h.x-a.x)*u,z=a.z+(h.z-a.z)*u;
        const y=j===0?a.y:j===count?h.y:contour(row,x,z);
        const k=vertices.length/3;
        vertices.push(x,y,z);
        const patch=Math.sin(.22*x+.16*z)*Math.cos(.26*z);
        tint.copy(scrub).lerp(chalk,.24+.17*patch).multiplyScalar(.8+.16*Math.cos(.18*x-.07*z));
        rgb.push(tint.r,tint.g,tint.b);
        if(i>from&&j>0)index.push(k-count-2,k-1,k,k-count-2,k,k-count-1);
        // Only the lower glades show through the upper roads. Keep
        // their tree line below the verges and well clear of the driver.
        if(i>from&&patch<-.58&&y>1&&row.nearby.every(p=>(p.x-x)**2+(p.z-z)**2>44**2))
          b.place('bosc',{x,y:y-1,z},1.28,1.16,1.24,0x647748,0,0,x);
      }
    }
  }
  for(const side of signs){
    for(let from=0;from<rows;from+=34){
      const vertices=[],rgb=[],index=[];
      const b=kit.batch('pinars',{reach:189});
      // Embed the toes in the skirt of the terrain and stagger the cliff
      // lines. The sea-facing side recedes below the water on both coasts.
      const offsets=[30,46,54,62,72,78,89,103,112,124,143,164,174,189,214,231,260,284];
      const heights=[-.37,-.16,.01,.18,.29,.43,.54,.65,.83,.93,1,.87,.86,1,1.08,1.17,1.21,-.3];
      for(let i=from;i<=Math.min(rows,from+34);i++){
        const {z,left,right,y}=profile[i];
        const baseX=side>0?left:right,t=z+side*55;
        const sea=side<0?0:Math.max(smoothstep(z,seaStart-127,seaStart)*
          (1-smoothstep(z,seaEnd,seaEnd+127)),smoothstep(z,finish-148,finish));
        const valley=1-.38*smoothstep(z,top-290,top)*(1-smoothstep(z,top+180,top+410));
        const scale=valley*(62+19*Math.sin(t*.023)+13*Math.sin(t*.043)+5*Math.sin(t*.075));
        for(let j=0;j<offsets.length;j++){
          const q=t+j*6.5,rough=.5*Math.sin(1.47*q)+.31*Math.sin(.63*q)+.19*Math.cos(.31*q);
          const dx=offsets[j]+5*Math.cos(.059*t+j*.4)+3.31*rough;
          const x=baseX+side*dx,zz=z+1.3*Math.sin(.143*x+t);
          const n=heights[j],a=Math.max(.23,n);
          const jagged=9*rough+7*Math.cos(.071*q)+4*Math.cos(.24*q);
          const h=j===offsets.length-1?-5:y+n*scale+a*jagged;
          const row=profile[i];
          const foot=(1-smoothstep(dx,31,137))*row.pass;
          const yy=((1-sea)*h-sea*8)*(1-foot)+(foot?foot*contour(row,x,zz):0);
          if(j===0)row[side<0?'west':'east']={x,y:yy,z:zz};
          vertices.push(x,yy,zz);
          const exposure=(j===3||j===5||j===8||j===16?.73:j>5?.38:.17)+.54*rough;
          tint.copy(scrub).lerp(chalk,Math.max(0,Math.min(1,exposure)));
          tint.multiplyScalar(.72+.48*n+.17*Math.cos(q*.23));
          rgb.push(tint.r,tint.g,tint.b);
          if(i>from&&j>0){
            const k=vertices.length/3-1,r=offsets.length;
            index.push(k-r-1,k-1,k,k-r-1,k,k-r);
          }
          if(j>1&&j<8&&i>from&&yy>1&&rough<-.28){
            const r=1.18+.45*Math.sin(t*1.28+j);
            b.place('bosc',{x,y:yy-1.12,z:zz},1.41*r,1.07*r,1.44*r,rough<-.5?0x617655:0x849168,0,0,t);
          }
        }
      }
      const inland=profile[from].z<end&&profile[Math.min(rows,from+34)].z>begin;
      if(side>0&&inland)joinValley(from,vertices,rgb,index,b);
      b.done();
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.setIndex(index);
      const ridge=new T.Mesh(g,material);
      ridge.name='tramuntana-serra';ridge.receiveShadow=true;
      kit.distant(ridge,inland?478:273);
    }
  }
}

export function serra(kit,s,rand){
  mountains(kit,s);
  cuts(kit,s,rand);
  mirador(kit,s);
  foradada(kit,s);
  terraces(kit,s,rand);
  chevrons(kit);
}
