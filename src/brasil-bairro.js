import * as T from 'three';
import {crowdModel} from './rally-camp.js';
import {supporterMaterial,roadsideFans} from './rally-fans.js';
import {makeFeatherFlags} from './feather-flags.js';
import {kit} from './sweden-landmarks.js';
import {rallyAnchor} from './rally-anchors.js';
import {brasilSites} from './brasil-stage.js';

const colors=[0xc35b38,0x33a596,0xeeb951,0xc96854,0xecc494,0x85b4b7,0x63949e,0xb85134];
const ink=0x29304a,stucco=0xffe6b6,slate=0x546373;

// Derive metre-space courses from the rigid house instances. Small trim,
// tanks and shutters keep their flat paint and all share the same draw.
function masonry(mat){
  mat.customProgramCacheKey=()=>'morro-masonry';
  mat.onBeforeCompile=s=>{
    const vary='varying vec3 vBrick;\n';
    s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 local=position*size;
      float wall=step(4.,size.x)*step(4.,size.z)*step(3.,size.y);
      vBrick=vec3(mix(local.x,local.z,abs(normal.x)),local.y+.5*size.y-2.4,wall);
    `);
    s.fragmentShader=vary+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 uvBlock=vBrick.xy*vec2(2.1,4.41);
      vec2 px=clamp(fwidth(uvBlock),vec2(.015),vec2(.56));
      uvBlock.x+=.5*mod(floor(uvBlock.y),2.);
      vec2 dist=abs(fract(uvBlock)-.5);
      vec2 seam=smoothstep(.464-px,.464+px,dist);
      float brick=fract(dot(floor(uvBlock),vec2(.3971,.7269)));
      float row=fract(vBrick.y/2.72);
      float ledge=.36*smoothstep(.75,1.,row)+.24*(1.-smoothstep(.0,.14,row));
      float pattern=(.18*brick-.09+.31*max(seam.x,seam.y))*(1.-smoothstep(.21,.55,px.y));
      float terracotta=step(diffuseColor.g*2.,diffuseColor.r);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.96+pattern*(.21+.79*terracotta))
        -vec3(1.,.92,.73)*(ledge+.31*(1.-smoothstep(.0,1.51,vBrick.y))),vBrick.z);
    `);
  };
}

// The stairs fit only in the wider gaps left by the curve on the hillside.
function steps(c,b,m,side,probe){
  const base=side*(.5*c.widthAt(m/c.length)+2.14);
  const end=c.at(m/c.length,base+side*7.4);
  const rise=probe.contactHeight(end.x,end.z)-c.at(m/c.length,base).y;
  if(rise<.61||rise>3.1)return;
  b.frame(m,base);
  for(let j=0;j<16;j++){
    const h=(j+1)*rise/16;
    b.box(m,base+side*(j+.5)*.462,h*.5-.44,.47,h+.88,1.65,j%2?0xb59984:0xd2b79b);
  }
  for(const d of [-1,1])b.box(m+d*.88,base+side*3.69,rise*.5+.15,Math.hypot(7.4,rise),.38,.16,stucco,side*Math.atan2(rise,7.4));
  b.frame();
}

function balcony(b,m,face,side,depth,y){
  const {box}=b;
  const corner=m-depth*.301;
  box(corner,face-side*.61,y+.9,.46,.32,.98,0xb95a36);
  for(let j=-1;j<=1;j++){
    box(corner+j*.25,face-side*.63,y+1.13,.39,.47,.29,j?0x3c873c:0x639637,.27*j,0,.43*j);
    if(j)box(corner+j*.29,face-side*.81,y+1.29,.19,.17,.21,0xff3652);
  }
  if(Math.cos(m)>.38)return;
  // A short line of drying clothes below the ceiling.
  const x=face-side*.47;
  box(m,x,y+2.18,.04,.04,depth*.79,ink);
  for(let j=0;j<3;j++){
    const z=m+depth*(j*.132-.068),h=j===1?.75:.59;
    const cloth=[0xfbd74c,0x1e3054,0xeee1d2,0x188f99,0xbf3946][(Math.floor(m)+j)%5];
    box(z,x,y+2.18-.5*h,.05,h,.54,cloth,.08);
    if(j!==1)box(z,x,y+2.04,.07,.23,.78,cloth,.08);
  }
}

function house(c,b,m,x,h,depth,side,front,rand){
  const {box,rod,glow}=b;
  const width=4.7+rand()*.89,face=x-side*(width*.5);
  const paint=colors[Math.floor(rand()*colors.length)],floors=1+Math.floor(rand()*(front?2.6:3.8));
  const roof=2.72*floors;
  b.frame(m,x,(rand()-.5)*.13,h-c.at(m/c.length,x).y);
  box(m,x,roof/2-1.2,width,roof+2.4,depth,paint,0,0,0,front?rallyAnchor('rock',0,0,0,2.33,roof):null);
  box(m,x,roof,width+.41,.23,depth+.45,0xd4b7a3);
  box(m,x,roof+.13,width,.09,depth,0xa07d68);
  if(rand()<.68){
    rod(m+.91,x+.37,roof+.77,1.62,1.28,1.62,0x305898);
    rod(m+.91,x+.37,roof+1.42,1.72,.17,1.72,0x5b83b1);
  }else{
    box(m-.29,x,roof+.62,width*.64,1.12,depth*.54,0xbd5f3b);
    box(m-.29,x,roof+1.24,width*.7,.19,depth*.62,slate,.11);
  }
  for(let i=0;i<floors;i++){
    const y=i*2.72;
    box(m,face,y+.1,.19,.18,depth+.08,0xecc5a0);
    for(const d of [-1,1]){
      const door=i===0&&d===-1,z=m+depth*.231*d;
      const k=y+(door?1.08:1.51),ht=door?2.13:1.19;
      box(z,face,k,.16,ht+.23,1.55,stucco);
      const light=rand()<.24;
      (light?glow:box)(z,face-side*.12,k,.14,ht,1.33,light?0xffc15b:ink);
      if(!door&&front)box(z,face-side*.224,k,.06,1.21,.08,0xb58773);
    }
    if(front&&i===1){
      balcony(b,m,face,side,depth,y);
      box(m,face-side*.39,y,.89,.15,depth*.83,stucco);
      box(m,face-side*.82,y+.84,.09,.08,depth*.8,ink);
      for(let j=-2;j<3;j++)box(m+depth*.186*j,face-side*.82,y+.42,.074,.85,.071,ink);
    }
    box(m-depth*.5,x,y+1.45,2,1.27,.14,ink);
    if(front){
      box(m-depth*.5,x,y+2.13,2.32,.12,.5,stucco);
      box(m-depth*.5-.083,x,y+1.45,.075,1.3,.069,0x765342);
      box(m-depth*.5-.061,x,y+.82,2.12,.11,.31,0xf4cc9a);
    }
  }
  if(front&&rand()<.62){
    const accent=rand()<.5?0x0da094:0xfd5a35;
    for(let j=-3;j<4;j++)box(m+depth*.13*j,face-side*.71,2.36,1.67,.14,depth*.131,j%2?accent:stucco,.29*side);
  }
  b.frame();
}

// Bunting has a shared sagging cable. Batch the two-sided triangles with
// one material, so a street of flags does not cost a draw per pennant.
function festa(c,root,m,rand){
  const b=kit(c,root,'brasil-festa'),pos=[],rgb=[],col=new T.Color();
  const x=c.widthAt(m/c.length)*.5+1.77;
  b.frame(m,0);
  for(const d of [-1,1]){
    b.rod(m,d*x,3.34,.18,7.61,.18,slate);
    b.box(m,d*(x-.4),6.68,1.12,.16,.2,ink);
    b.glow(m,d*(x-.86),6.51,.46,.19,.44,0xffb749);
  }
  const sag=i=>6.8-1.61*Math.sin(Math.PI*i/23);
  const step=2*x/23;
  for(let i=0;i<23;i++){
    const p=b.at(m,i*step-x),q=b.at(m,(i+1)*step-x),y=sag(i),z=sag(i+1);
    b.box(m,(i+.5)*step-x,(y+z)*.5,step+.017,.046,.046,ink,Math.atan2(z-y,step));
    pos.push(p.x,p.y+y,p.z,q.x,q.y+z,q.z,(p.x+q.x)/2,p.y+(y+z)/2-.76,(p.z+q.z)/2+.21*rand());
    col.set([0xffc028,0x14c386,0x0a82ea,0xff3e58,0xffefe3][i%5]);
    for(let k=0;k<3;k++)rgb.push(col.r,col.g,col.b);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const flags=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
  flags.name='brasil-bandeirinhas';root.add(flags);b.done();
}

// Keep the mirrored posts on the same curved shoreline as the real ones.
const markerSpacing=18;
export function beachMarkers(c){
  const s=brasilSites(c),points=[];
  if(s.praia==null)return points;
  for(let m=s.praia+17;m<c.length-34;m+=markerSpacing){
    const shore=m+8,x=c.widthAt(m/c.length)*.5+.51,p=c.at(shore/c.length,x);
    const boards=m>=s.praia+50&&(m<=s.praia+198||m>=s.praia+275);
    points.push({m,shore,x,boards,centre:new T.Vector2(p.x,p.z)});
  }
  return points;
}

// Spectators are in world space, so the same escape logic as the rally
// gates works even on a curved section of the promenade.
function beachCrowd(c,root,s,parasols,markers){
  const at=root.userData.rallyAt,clock=root.userData.clock;
  const fans=roadsideFans(at),solids=[],sites=[],seats=[[],[]],batches=[];
  const foot=(m,x)=>{
    const p=c.at(m/c.length,x);
    p.y=at.contactHeight(p.x,p.z);
    return p;
  };
  const space=(p,r)=>!solids.some(o=>(p.x-o.x)**2+(p.z-o.z)**2<(o.radius+r)**2);
  function seat(m,x){
    const p=foot(m,x);
    if(at(p.x,p.z).d<.81||!space(p,.39))return;
    const actor=new T.Object3D(),yaw=p.heading-Math.sign(x)*1.57;
    actor.position.set(p.x,p.y,p.z);
    actor.rotation.y=yaw+.29*Math.sin(m);
    actor.scale.setScalar(.86+.075*Math.sin(m*2.43));actor.updateMatrix();
    seats[Math.round(m*19)%2].push({actor,yaw});
    solids.push({x:p.x,z:p.z,radius:.35});
  }
  for(const {anchor} of parasols)solids.push({...anchor,radius:1.46});
  for(const {m,x,boards} of markers){
    solids.push({...foot(m,-x),radius:.18});
    if(boards)solids.push({...foot(m,-x-2),radius:1.01});
  }
  for(const {m,x} of parasols){
    if(m>=s.praia)continue;
    seat(m+2.22,x);seat(m+3.12,x-.45);
  }
  for(let m=s.praia+37;m<c.length-52;m+=85){
    solids.push({...foot(m,-13),radius:2.71});
    for(const [i,brand] of ['prl-blue','prl-red','prl'].entries()){
      for(const shift of [0,1.5,-1.5,3]){
        const t=m+8+i*5.61+shift,p=foot(t,-c.widthAt(t/c.length)*.5-1.39);
        if(!space(p,.5))continue;
        sites.push({...p,heading:p.heading-.36,brand,scale:1.07});
        solids.push({x:p.x,z:p.z,radius:.38});
        break;
      }
    }
    for(let j=0;j<11;j++){
      const t=m+1.58*j-6.71;
      seat(t,-c.widthAt(t/c.length)*.5-1.51-.43*Math.sin(t*11.));
    }
  }
  fans.reserve(solids);
  if(sites.length)batches.push(makeFeatherFlags(sites,clock));
  const material=supporterMaterial(clock);
  seats.forEach((list,i)=>{
    if(!list.length)return;
    const batch=new T.InstancedMesh(crowdModel(i),material,list.length);
    batch.name='brasil-torcida';batch.receiveShadow=batch.castShadow=true;
    list.forEach(({actor,yaw},j)=>{
      batch.setMatrixAt(j,actor.matrix);
      fans.add(actor,yaw,j,batch);
    });
    batch.computeBoundingSphere();batch.boundingSphere.radius+=3.6;
    batches.push(batch);
  });
  root.add(...batches);
  let previous=0;
  return (pose,time)=>{
    const dt=time-previous;
    previous=time;
    const m=pose.progress*c.length;
    for(const mesh of batches)mesh.visible=m>s.orla-156;
    if(m>s.orla-52)fans.update(pose,dt);
  };
}

function praias(c,root,s,rand,markers){
  const b=kit(c,root,'brasil-orla'),{box,rod}=b;
  const pos=[],rgb=[],color=new T.Color(),parasols=[];
  for(let m=s.orla+33;m<c.length-51;m+=9+rand()*13){
    const sand=m>s.praia;
    const x=(sand&&rand()<.83?-1:1)*(c.widthAt(m/c.length)*.5+1.85+rand()*.73);
    const f=b.at(m,x),y=root.userData.rallyAt.contactHeight(f.x,f.z)-f.y;
    parasols.push({m,x,anchor:f});
    const tint=colors[Math.floor(rand()*4)];
    rod(m,x,y+1.12,.082,2.65,.082,stucco);
    const rim=i=>[f.x+1.67*Math.cos(i*.523599),f.y+y+1.87,f.z+1.67*Math.sin(i*.523599)];
    for(let i=0;i<12;i++){
      pos.push(f.x,f.y+y+2.57,f.z,...rim(i),...rim(i+1));color.set(i%2?tint:0xfff8d7);
      for(let j=0;j<3;j++)rgb.push(color.r,color.g,color.b);
    }
    for(const d of [-1,1]){
      box(m+d*.75,x,y+.22,1.38,.123,.61,tint);
      box(m+d*.75,x-.64,y+.55,.126,.85,.61,stucco,-.41);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
  const umbrellas=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  umbrellas.castShadow=true;umbrellas.name='brasil-sombrinhas';root.add(umbrellas);
  for(let m=s.praia+37;m<c.length-52;m+=85){
    b.frame(m,-13);
    box(m,-13,2.33,3.71,2.2,4.2,0xff7642);
    box(m,-13,2.87,3.85,.82,4.32,ink);
    box(m,-13,3.56,4.75,.23,5.05,stucco,.089);
    box(m,-13,1.2,5.45,.25,5.15,0xf6bd4c);
    for(let j=-3;j<=3;j++)box(m+.62*j,-10.49,3.29,1.82,.14,.63,j%2?0xe43d2b:stucco,-.24);
    for(let j=0;j<6;j++)box(m+2.89+.38*j,-12,1.-j*.18,1.68,.15,.39,0xd28152);
    for(const d of [-1,1])for(const k of [-1,1])b.box(m+d*1.73,-13+1.46*k,.4,.29,1.87,.29,stucco);
    b.frame();
    // Low skiffs, with painted gunwales, beyond the break.
    b.frame(m+15,24,.58);
    box(m+15,24,-.79,1.92,.71,5.71,0x00868d);
    box(m+15,24,-.43,1.96,.17,5.8,stucco);
    box(m+14.8,24,-.35,1.64,.13,4.93,0x884731);
    for(const d of [-1,1])rod(m+15,24+d*.76,.48,.083,1.71,.083,0x392e38);
    box(m+15,24,1.36,2.16,.14,2.8,0xf49436);
    b.frame();
  }
  // Paired surfboards and beach course markers leave a clear strip
  // of packed sand down the middle, right up to the finish gantry.
  for(const {m,shore,x:offset,boards} of markers){
    for(const d of [-1,1]){
      const x=d*offset,t=d>0?shore:m;
      b.rod(t,x,.59,.115,1.28,.115,0x543b34);
      b.box(t,x,1.21,.41,.49,.083,d>0?0x00946b:0xffbd1e);
      b.glow(t,x,1.21,.41,.094,.09,0xffffed);
    }
    if(!boards)continue;
    const x=-(c.widthAt(m/c.length)*.5+2.5);
    for(const d of [-1,1]){
      const t=m+d*.58;
      b.box(t,x,1.03,.22,2.48,.71,d>0?0x39a4b7:0xf94724,.23,d*.28);
      b.box(t,x,1.03,.235,2.5,.12,0xffeab9,.23,d*.28);
    }
  }
  b.done();
  return beachCrowd(c,root,s,parasols,markers);
}

export function bairro(c,root,rand,markers){
  const s=brasilSites(c),probe=root.userData.rallyAt;
  if(c.config.brasil!=='costa')return;
  for(let from=s.morro+9;from<s.orla-14;from+=72){
    const b=kit(c,root,'brasil-morro',true);
    masonry(b.paint);
    for(const side of [-1,1])for(const row of [0,1,2]){
      let last;
      for(let m=from+rand()*4;m<Math.min(from+72,s.orla-14);m+=7+rand()*1.5){
        const x=side*(.5*c.widthAt(m/c.length)+5+7.39*row+rand()*.86);
        const p=c.at(m/c.length,x),g=probe(p.x,p.z);
        if(g.d<4||last&&Math.hypot(p.x-last.x,p.z-last.z)<6.5)continue;
        if(!row&&last&&Math.hypot(p.x-last.x,p.z-last.z)>9.71)steps(c,b,(last.m+m)*.5,side,probe);
        house(c,b,m,x,g.height,5.8+rand()*1.42,side,!row,rand);last={x:p.x,z:p.z,m};
      }
    }
    b.done();
  }
  for(let m=s.morro+44;m<s.orla-40;m+=78)festa(c,root,m,rand);
  return praias(c,root,s,rand,markers);
}
