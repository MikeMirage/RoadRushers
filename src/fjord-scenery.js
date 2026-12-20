import {dressSunrise} from './sol-scenery.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {firGeometry,frondMaterial} from './biome-foliage.js';
import {placeLandmarks} from './biome-landmarks.js';
import {rallyAnchor,bindRallyPiece} from './rally-anchors.js';
import {stoneFootprint} from './rally-boulders.js';
import {winterSites} from './winter-pass.js';
import {markPlayerOccluder} from './local-occlusion.js';

const sides=[-1,1],snow=0xf2fcff,segments=14;

// Rows run from the buried skirt up to a rolled lip of snow. Duplicate
// positions at the snowline separate the two materials without a second draw.
function granite(){
  const xyz=[],rgb=[],indices=[],c=new T.Color();
  const rings=[
    [-.71,.93,0x354761],[.02,1,0x475b74],[.23,.98,0x5c7389],[.31,.91,0x405674],
    [.35,.95,0x647690],[.65,.85,0x728aa1],[.73,.80,0x495975],[.73,.80,0x9cbada],
    [.79,.875,0xd1eeff],[.87,.80,0xe4f6ff],[.96,.54,snow],[1,0,snow]
  ];
  for(const [j,[h,r,tint]] of rings.entries()){
    for(let i=0;i<segments;i++){
      const a=i*Math.PI*2/segments;
      const radius=r*(1+.076*Math.sin(3*a+.85*h)+.046*Math.cos(5*a-h));
      const n=xyz.length/3;
      xyz.push(Math.cos(a)*radius+.095*h,h+r*(.052*Math.cos(2*a)+.031*Math.sin(5*a+h)),Math.sin(a)*radius);
      c.setHex(tint).multiplyScalar(1+.095*r*Math.cos(a*4));
      rgb.push(c.r,c.g,c.b);
      if(j){
        const k=i===segments-1?n+1-segments:n+1;
        indices.push(n-segments,n,k,k,k-segments,n-segments);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

// Each tile shares GPU resources with its neighbours but has its own bounds.
// A bend hides most of the forest, even on the widest replay cameras.
function batches(root){
  const groups=new Map(),o=new T.Object3D(),c=new T.Color();
  function add(style,x,y,z,w,h,l,tint=0xffffff,yaw=0,anchor=null,roll=0){
    const key=style.name+' '+Math.floor(x/64)+' '+Math.floor(z/64);
    if(!groups.has(key))groups.set(key,{style,instances:[]});
    o.position.set(x,y,z);o.rotation.set(roll,yaw,0,'YXZ');o.scale.set(w,h,l);o.updateMatrix();
    groups.get(key).instances.push([o.matrix.clone(),tint,anchor]);
    return o.matrix;
  }
  function finish(){
    for(const {style:{geometry,material,name,glow},instances} of groups.values()){
      const mesh=new T.InstancedMesh(geometry,material,instances.length);
      mesh.name=name;mesh.castShadow=mesh.receiveShadow=!glow;
      instances.forEach(([matrix,tint,anchor],i)=>{
        mesh.setMatrixAt(i,matrix);
        if(tint!==0xffffff)mesh.setColorAt(i,c.setHex(tint));
        bindRallyPiece(mesh,i,anchor);
      });
      mesh.computeBoundingSphere();root.add(mesh);
    }
  }
  return {add,finish};
}

// Fake the lantern spill with a very soft additive billboard and a second,
// horizontal footprint. No local shadow maps or dynamic lights per lamp.
function lanternGlow(){
  const geometry=new T.PlaneGeometry(1,1);
  const material=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec2 v;
      void main(){
        v=uv-.5;
        vec4 centre=modelViewMatrix*instanceMatrix[3];
        if(instanceMatrix[1].y<.1){
          centre.xy+=position.xy*instanceMatrix[0].x;
        }else{
          centre=modelViewMatrix*instanceMatrix*vec4(position.x,0.,position.y,1.);
        }
        gl_Position=projectionMatrix*centre;
      }`,
    fragmentShader:`
      varying vec2 v;
      void main(){
        float a=max(0.,1.-2.*length(v));
        gl_FragColor=vec4(1.,.56,.19,.64*a*a);
      }`
  });
  return {name:'fjord-halo',geometry,material,glow:true};
}

function snowDeck(root,bridge){
  const {p,edge,half,width,height}=bridge;
  const road=new T.PlaneGeometry(2*edge,half*2,12,16);
  road.rotateX(-Math.PI/2);road.rotateY(p.heading);road.translate(p.x,height,p.z);
  const trail=[],rgb=[],positions=road.attributes.position;
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),z=positions.getZ(i),lateral=(x-p.x)*p.normal.x+(z-p.z)*p.normal.z;
    trail.push(lateral,width/2,Math.abs(lateral)-width/2);
    rgb.push(.8,.91,1);
    road.attributes.uv.setXY(i,(x*.86-z*.51)/11,(z*.86+x*.51)/11);
  }
  road.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  road.setAttribute('aTrail',new T.Float32BufferAttribute(trail,3));
  const deck=new T.Mesh(road,root.getObjectByName('rally-terrain').material);
  deck.name='fjord-viaduct';deck.receiveShadow=true;root.add(deck);
  return deck;
}

function architecture(add,point,ground,root,sites,end,random,tree){
  const stone={name:'fjord-masonry',geometry:new RoundedBoxGeometry(1,1,1,1,.093),material:new T.MeshLambertMaterial()};
  const bulb={name:'fjord-lantern',geometry:new T.BoxGeometry(),material:new T.MeshBasicMaterial({color:0xffe496}),glow:true};
  const halo=lanternGlow();
  const iron=0x293448;
  function lantern(x,y,z,h){
    add(stone,x,y+h/2,z,.113,h,.113,iron);
    add(stone,x,y+.31,z,.27,.82,.27,iron);
    add(stone,x,y+h,z,.44,.09,.44,iron);
    add(bulb,x,y+h+.28,z,.34,.51,.34);
    add(stone,x,y+h+.56,z,.55,.14,.55,iron);
    add(stone,x,y+h+.69,z,.52,.15,.52,snow);
    add(halo,x,y+h+.3,z,3.8,.01,1);
    add(halo,x,y+.062,z,6,1,6);
  }
  const [wood,bridge]=ground.bridges;
  for(const sign of sides){
    for(let i=0;i<=7;i++)add(stone,wood.p.x+sign*(wood.edge-.06),wood.height+1.13,wood.p.z-wood.half+2*wood.half*i/7,.355,.115,.39,snow);
  }

  const {p,edge,half,height}=bridge;
  // The stone viaduct crosses the second channel. Three voussoir arches
  // reach the water. The same deck height is used by wheel contact.
  function block(x,y,z,w,h,l,tint,roll=0,anchor=null){
    add(stone,p.x+x,height+y,p.z+z,w,h,l,tint,0,anchor,roll);
  }
  snowDeck(root,bridge);
  const span=2*half/3;
  block(0,-1.02,0,2*edge,2.01,half*2,0x53637c);
  for(let i=0;i<=3;i++)block(0,-5.4,span*i-half,edge*2+.66,10,2.15,0x506079);
  for(let i=0;i<3;i++)for(let j=0;j<17;j++){
    const a=(j+.5)*Math.PI/17;
    block(0,-7.43+6.37*Math.sin(a),span*(i+.5)-half+6.37*Math.cos(a),edge*2+.08,1.62,1.39,0x75869a,Math.PI/2-a);
  }
  for(const sign of sides){
    const x=sign*(edge-.25);
    block(x,.095,0,.73,.28,2*half,0x64718a);
    for(let i=0;i<30;i++){
      const z=(i+.5)*2*half/30-half;
      const parapet=rallyAnchor('rock',p.x+x,height,p.z+z,.91,1.19);
      block(x,.58,z,.58,.89,2*half/30-.018,i%3===0?0x8698ae:0x778aa2,0,parapet);
      block(x,1.09,z,.65,.225,2*half/30+.07,snow);
    }
    for(let i=0;i<=6;i++){
      const z=(i-3)*span*.5;
      block(x,.58,z,.96,1.8,.91,0x566880);
      block(x,1.43,z,1.08,.19,1.05,snow);
      if(i%2===0)lantern(p.x+x,height,p.z+z,2.52);
    }
  }

  const houses=[];
  function house(m,side,d,scale){
    const p=point(m,side,d);
    const angle=p.heading+(side<0?Math.PI:0)+.11*Math.sin(7*m);
    if(p.d<3*scale+.45||p.y<-.5)return;
    houses.push([p,angle,scale]);ground.shade(p.x,p.z,5*scale,.41);
    add(halo,p.x-2.54*scale*Math.cos(angle),p.y+1.85*scale,p.z+2.54*scale*Math.sin(angle),3.3,.01,1);
  }
  house(96,1,5.7,1.06);house(132,-1,6.2,1.09);
  for(const sign of sides){
    let n=0;
    for(let m=sites.pueblo+(sign+1)*2.8;m<end-27;m+=11.5+random()*2,n++){
      house(m,sign,4.36+random()*1.79,.88+random()*.36);
      const q=point(m+5.92,sign,3.92+random());
      tree(q,.58+.32*random());
      const post=point(m+2.88,sign,1.22);
      if(n%2===0)lantern(post.x,post.y-.23,post.z,3.49);
      else{
        // Interrupted split rails keep the gate to each cabin open.
        for(let j=-1;j<=1;j++){
          const a=point(m+2.88+j*1.75,sign,1.22);
          add(stone,a.x,a.y+.41,a.z,.145,1.18,.145,0x84413a,a.heading);
          add(stone,a.x,a.y+1.046,a.z,.195,.104,.195,snow);
        }
        for(const y of [.34,.78])add(stone,post.x,post.y+y,post.z,.085,.128,4.61,0x924c3c,post.heading);
      }
    }
  }
  // Continue the village beyond the timing gate, clear of the spectator
  // platforms and the area used by the finish camera.
  for(const sign of sides)for(let i=0;i<4;i++)house(end-7-i*11,sign,16+3*(i%2),1.06);
  cabins(root,houses);
}

function cabins(root,houses){
  placeLandmarks(root,houses);
  const mesh=root.getObjectByName('botany-cabins');
  for(const [i,[p,angle,scale]] of houses.entries()){
    mesh.setColorAt(i,new T.Color([0xffffff,0xffe2cc,0xbad6ff,0xfbdad3][i%4]));
    const anchor=rallyAnchor('rock',p.x,p.y,p.z,3.6*scale,5.2*scale);
    anchor.hull=sides.flatMap(a=>[-a,a].map(b=>({
      x:p.x+scale*(2.31*a*Math.cos(angle)+2.89*b*Math.sin(angle)),
      z:p.z+scale*(2.89*b*Math.cos(angle)-2.31*a*Math.sin(angle))
    })));
    anchor.hull.forEach((a,i,hull)=>{
      const b=hull[(i+1)%4],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      a.nx=dz/len;a.nz=-dx/len;
    });
    bindRallyPiece(mesh,i,anchor);
  }
}

// Corrugated ice draped over two ledges with translucent-looking blue cores,
// white lips and hanging needles. Each ribbon flares out into the lake.
function waterfall(ground,add,rock,random){
  const {x,z}=ground.lake;
  const glaze=new T.MeshPhongMaterial({shininess:35,specular:0xc7f7ff,emissive:0x0a293a,vertexColors:true});
  const cylinder=new T.CylinderGeometry(.91,1,1,10,8);
  const white=new T.Color(snow),c=new T.Color(),colors=[],pos=cylinder.attributes.position;
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i)+.5;
    const r=1+Math.pow(1-y,6)*.55+Math.pow(y,10)*.15;
    pos.setXYZ(i,pos.getX(i)*r,y,pos.getZ(i)*r-Math.pow(1-y,4)*1.5);
    c.setHex(0x51c7ea).lerp(white,Math.pow(Math.abs(2*y-1),2));
    colors.push(c.r,c.g,c.b);
  }
  cylinder.computeVertexNormals();
  cylinder.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const flow={name:'fjord-icefall',geometry:cylinder,material:glaze};
  const spike={name:'fjord-icicles',geometry:new T.CylinderGeometry(1,.04,1,7),material:new T.MeshPhongMaterial({emissive:0x185371})};
  // The outside of the bend opens to the lake. The lower curtain is close
  // to the inside edge of the water, deliberately in view from gameplay.
  for(let i=-3;i<=3;i++){
    const dx=i*4.4;
    rock(x+dx,z+23+Math.abs(i)*.45,4.2+random(),10+5*random());
    rock(x+dx,z+17+Math.abs(i)*1.6,3.41+random(),5.7+random()*2.3);
  }
  for(const [dx,dz,y,h,w] of [[-3,18,5.09,7.49,7.1],[-5,13,-.72,6.89,7.8],[1.4,14.6,-.7,6.34,2.72]]){
    for(let u=-w/2;u<w/2;u+=.37){
      const a=x+dx+u,b=z+dz+.23*Math.sin(u*3)+.5*random(),drop=random()*.87;
      const size=.24+.26*random(),v=h+.18*Math.sin(u*2.1);
      add(flow,a,y,b,size,v,size+.4,random()<.47?0x8bd9ff:snow);
      add(flow,a,y+v-.41,b-.23,.51,.64,.59,snow);
      add(spike,a,y+v-.39-drop,b-.96,.14+random()*.14,1+drop*2,.195,0xe6ffff);
      add(flow,a,y,b-1.02,.34,.4+.74*random(),.45,snow);
    }
  }
  for(let i=0;i<26;i++){
    const a=i*.195;
    if(Math.cos(a)>-.68)rock(x+Math.cos(a)*11.7,z+Math.sin(a)*24,.41+random()*1.17,.28+random()*1.85);
  }
}

// The trellis and parapets are one batch. Each pier has a separate footprint
// so a car on the lower road can drive between them in either direction.
function steelCrossing(circuit,root,bridge,add){
  const {p,height,half,edge}=bridge,{upperProgress}=circuit.layout.crossings[0];
  markPlayerOccluder(snowDeck(root,bridge),upperProgress);
  const steel={name:'fjord-truss',geometry:new T.BoxGeometry(),material:new T.MeshLambertMaterial()};
  const red=0xc62d31,iron=0x263754,rust=0x701c2b;
  const beam=(u,y,v,l,h,w,color,angle=0,anchor=null)=>
    add(steel,p.x-u,height+y,p.z+v,w,h,l,color,-Math.PI/2,anchor,angle);
  beam(0,-.38,0,half*2,.74,edge*2,iron);
  for(const sign of sides){
    const v=sign*(edge-.12);
    beam(0,-.4,v,half*2,.73,.36,red);
    beam(0,-2.05,v,half*2,.24,.36,rust);
    beam(0,-1.92,v,half*2,.16,.39,red);
    beam(0,.34,v,half*2,.13,.18,iron);
    beam(0,.86,v,half*2,.23,.24,red);
    beam(0,1.03,v,half*2,.14,.29,snow);
    for(let i=0;i<=20;i++){
      const u=half*(i/10-1);
      beam(u,.45,v,.19,1.18,.24,iron);
      if(i%2===0){
        beam(u,1.13,v,.24,.51,.28,0xffad25);
        beam(u,1.43,v,.28,.11,.3,snow);
      }
      if(i===20)continue;
      beam(u+1.5,-1.27,v,3.34,.21,.21,red,i%2?.44:-.44);
      beam(u,-1.27,v,.15,1.45,.18,rust);
      // Flat-bottomed barriers are only solid at deck level.
      const x=p.x-u-1.5,z=p.z+v;
      const rail=rallyAnchor('rock',x,height,z,1.52,1.11);
      rail.clearance=height-.1;
      rail.hull=[[-1.5,-.14,0,-1],[1.5,-.14,1,0],[1.5,.14,0,1],[-1.5,.14,-1,0]]
        .map(([dx,dz,nx,nz])=>({x:x+dx,z:z+dz,nx,nz}));
      beam(u+1.5,.06,v,3,.18,.33,iron,0,rail);
    }
    for(const end of sides){
      const u=13.5*end,z=sign*(edge-1.37);
      const pier=rallyAnchor('rock',p.x-u,height-9,p.z+z,1.08,7.48);
      beam(u,-5.9,z,1.64,8.1,1.7,0x75839b,0,pier);
      beam(u,-6.96,z,1.77,.42,1.83,0xffac27);
      beam(u,-7.39,z,1.77,.42,1.83,iron);
      beam(u,-2.24,z,2.41,.91,2.12,0x485671);
    }
  }
  for(let i=-4;i<=4;i++)beam(3*i,-1.04,0,.38,.71,edge*2-.3,rust);
}

function dressLoop(circuit,root,ground,random,add,point,rocks,tree){
  const houses=[];
  steelCrossing(circuit,root,ground.viaduct,add);
  for(const sign of sides){
    for(let m=48;m<circuit.length-46;m+=3.65+random()*2.25){
      if(m>84&&m<138||m>935&&m<1005)continue;
      const village=m>381&&m<467||m>1477&&m<1562;
      const crag=sign===1&&m>494&&m<646||sign===-1&&m>1231&&m<1412;
      if(village){
        if(Math.floor(m/7)%2===0){
          const p=point(m,sign,5.8+random()*1.75);
          if(p.d>4&&houses.every(([q])=>Math.hypot(p.x-q.x,p.z-q.z)>10)){
            houses.push([p,p.heading+(sign<0?Math.PI:0),.87+.24*random()]);
            ground.shade(p.x,p.z,5,.4);
          }
        }
      }else if(crag){
        const r=1.8+random()*2.86;
        rocks(m,sign,r+1.6,r,4.5+random()*5);
        rocks(m+2,sign,11+random()*3,5.32,8.9+random()*8.8);
      }else if(random()<.64)tree(point(m,sign,3.1+random()*2.85),.65+random()*.61);
      else if(random()<.75)rocks(m,sign,3.6,1.4,1.26+random()*1.31);
      for(const d of [9,15,21,29]){
        if((!village||d>10)&&(!crag||d>14)&&random()<(m>1012&&m<1226?.97:.67))
          tree(point(m+random()*3,sign,d+random()*3.9),.74+random()*.7);
      }
      if(random()<.31)rocks(m,sign,27+8*random(),4+random()*4.5,7+random()*12);
    }
  }
  cabins(root,houses);
}

export function dressPass(circuit,root,ground,random){
  const {at,shade,lake}=ground,sites=winterSites(circuit),end=circuit.length;
  const {add,finish}=batches(root);
  const spruce={name:'botany-spruce',geometry:firGeometry(true),material:frondMaterial()};
  const stone={name:'fjord-granite',geometry:granite(),material:new T.MeshLambertMaterial({vertexColors:true})};
  function point(m,sign,d){
    const u=m/end,p=circuit.at(u,sign*(circuit.widthAt(u)/2+d));
    const hit=at(p.x,p.z);
    p.y=hit.height;p.d=hit.d;
    return p;
  }
  function tree(p,s){
    if(p.d<s*1.6+.54||p.y<-.45||ground.isWet(p.x,p.z))return;
    if(lake&&Math.hypot((p.x-lake.x)/15,(p.z-lake.z)/31)<1.1)return;
    add(spruce,p.x,p.y-.12,p.z,s,s,s,random()<.48?0xcce5fd:0xffffff,random()*6.28);
    if(p.d<15)shade(p.x,p.z,2.6*s,.36);
  }
  function rock(x,z,r,h){
    const {height:y,d}=at(x,z);
    if(d<1.08*r+.58||ground.isWet(x,z))return;
    const anchor=rallyAnchor('rock',x,y,z,r,h);
    const matrix=add(stone,x,y,z,r,h,r*(.8+random()*.19),random()<.48?0xc8daef:0xffffff,random()*6.28,anchor);
    if(r>=.83)anchor.hull=stoneFootprint(stone.geometry,matrix,segments,y,anchor);
    shade(x,z,1.55*r,.43);
  }
  function rocks(m,side,d,r,h){
    const p=point(m,side,d);
    rock(p.x,p.z,r,h);
  }
  if(circuit.config.spring){
    dressSunrise(circuit,root,ground,sites,random,{point,rocks,tree,cabins,add,finish});
    return;
  }
  if(ground.viaduct){
    dressLoop(circuit,root,ground,random,add,point,rocks,tree);
    finish();
    const progress=circuit.layout.crossings[0].upperProgress;
    for(const mesh of root.children)if(mesh.name==='fjord-truss')markPlayerOccluder(mesh,progress);
    return;
  }
  for(const side of sides){
    // Gaps between clusters leave the apex readable and frame the lake.
    for(let m=49;m<sites.piedra;m+=3.2+2.65*random()){
      if(m>sites.madera+45&&m<sites.madera+125)continue;
      if(side>0&&m>sites.cascada-18&&m<sites.cascada+136)continue;
      if(m>sites.garganta+26&&m<sites.garganta+212){
        const r=1.95+random()*1.5;
        rocks(m,side,r+1.38+random(),r,3.31+random()*4.78);
        rocks(m+1.73,side,9.6+2*random(),4.51+random()*1.3,7.8+random()*7);
        if(random()<.36)tree(point(m+2,side,3.1),.6);
        continue;
      }
      if(m>sites.subida+70&&m<sites.bosque-92){
        const p=circuit.at(m/end);
        const uphill=(p.x>-505?-1:1)*p.normal.x*side;
        if(uphill>.25){
          const r=2.2+random()*3.1;
          if(random()>.18)rocks(m,side,1.78+1.25*r,r,r*(1.35+random()));
          if(random()<.45)tree(point(m+2,side,2.6+random()),.74);
        }else if(random()<.42){
          rocks(m,side,2.32,.5+random(),.59+random());
        }
        if(random()<.62)tree(point(m,side,9.5+random()*9.3),.72+random()*.48);
        if(random()<.78)rocks(m,side,19+random()*13,4.4+random()*4.7,6.6+random()*14);
        continue;
      }
      const dense=m>sites.bosque-100;
      if(!dense&&random()<.25){
        const r=1.05+random()*2.23;
        rocks(m,side,r+1.45,r,r*(.8+random()));
      }else if(random()<(dense?.95:.56)){
        tree(point(m,side,2.42+random()*2.85),.69+random()*.5);
      }
      for(const d of [7,12,18,25]){
        if(random()<(dense?.95:.53))tree(point(m+random()*3,side,d+random()*3),.71+random()*.66);
      }
      if(!dense&&random()<.3)rocks(m,side,18+13*random(),3.5+random()*4.7,4+random()*10.1);
    }
    for(let m=sites.piedra;m<end-18;m+=4.7){
      for(const d of [11,17,24])tree(point(m,side,d+random()*3),.7+random()*.72);
    }
  }
  waterfall(ground,add,rock,random);
  architecture(add,point,ground,root,sites,end,random,tree);
  finish();
}
