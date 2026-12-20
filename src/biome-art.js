import { placeLandmarks, riverRocks, woodlandDetails } from './biome-landmarks.js';
import * as T from 'three';
import { frondMaterial, firGeometry, palmGeometry, broadleafGeometry, undergrowthGeometry, woodlandTree, woodlandFloor, islandFoliage } from './biome-foliage.js';

const TAU=Math.PI*2;
const random=n=>()=>((n=Math.imul(1664525,n)+1013904223|0)>>>0)/4294967296;

// The height and occlusion samples use the actual render grid, including the
// art study's extra displacement. Never introduce a collider with scenery.
function sampler(terrain){
  const pts=terrain.getAttribute('position'),rgb=terrain.getAttribute('color');
  let nx=1;
  while(nx<pts.count&&pts.getZ(nx)===pts.getZ(0))nx++;
  const nz=pts.count/nx,step=pts.getX(2)-pts.getX(1),x0=pts.getX(1)-step,z0=pts.getZ(nx)-step;
  function height(x,z){
    const u=(x-x0)/step,v=(z-z0)/step,i=Math.floor(u),j=Math.floor(v);
    if(i<=0||i>=nx-2||j<=0||j>=nz-2)return -100;
    const k=i+j*nx,a=u-i,b=v-j;
    return a+b<1?pts.getY(k)*(1-a-b)+pts.getY(k+1)*a+pts.getY(k+nx)*b:
      pts.getY(k+nx+1)*(a+b-1)+pts.getY(k+nx)*(1-a)+pts.getY(k+1)*(1-b);
  }
  function shade({x,z},r,strength){
    const u=(x-x0)/step,v=(z-z0)/step,d=r/step;
    for(let j=Math.max(0,Math.floor(v-d));j<=Math.min(nz-1,v+d);j++){
      for(let i=Math.max(0,Math.floor(u-d));i<=Math.min(nx-1,u+d);i++){
        const t=1-Math.max(0,1-((u-i)**2+(v-j)**2)/(d*d))*strength,k=i+nx*j;
        rgb.setXYZ(k,rgb.getX(k)*t,rgb.getY(k)*t,rgb.getZ(k)*(.81*t+.19));
      }
    }
  }
  return {height,shade};
}

function retire(root,test){
  const old=new Set(),geometries=new Set();
  for(const node of [...root.children])if(test(node.name)){
    old.add(node.material);geometries.add(node.geometry);node.dispose?.();root.remove(node);
  }
  for(const g of geometries)if(!root.children.some(n=>n.geometry===g))g.dispose();
  for(const mat of old)if(!root.children.some(n=>n.material===mat))mat.dispose();
}

// Compact only the matching instances. Other props share a draw call with
// the trees on some tracks (for example lift pylons and roadside poles).
function compact(mesh,keep){
  if(!mesh)return;
  const m=new T.Matrix4(),c=new T.Color(),scale=new T.Vector3(),p=new T.Vector3();
  let count=0;
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);mesh.getColorAt(i,c);
    if(!keep(c,scale.setFromMatrixScale(m),p.setFromMatrixPosition(m)))continue;
    if(count!==i){mesh.setMatrixAt(count,m);mesh.setColorAt(count,c)}
    count++;
  }
  mesh.count=count;mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  mesh.computeBoundingSphere();
}

function batch(root,name,geometry,material,items){
  if(!items.length){geometry.dispose();return}
  const mesh=new T.InstancedMesh(geometry,material,items.length),pivot=new T.Object3D(),col=new T.Color();
  for(const [i,[p,s,a,tint,lum]] of items.entries()){
    pivot.position.set(p.x,p.y,p.z);
    pivot.scale.set(s,s*(p.stretch||1),s);pivot.rotation.y=a;pivot.updateMatrix();
    mesh.setMatrixAt(i,pivot.matrix);mesh.setColorAt(i,col.set(tint).multiplyScalar(lum));
  }
  mesh.name='botany-'+name;mesh.castShadow=mesh.receiveShadow=true;
  mesh.computeBoundingSphere();root.add(mesh);
}

function smoothRocks(root) {
  const rock=root.getObjectByName('venue-crown');
  if(!rock)return;
  const g=rock.geometry,arr=g.getAttribute('position');
  const normal=new T.BufferAttribute(arr.array.slice(),3);
  g.setAttribute('normal',normal);g.normalizeNormals();
  const prior=rock.material;
  rock.material=new T.MeshLambertMaterial({side:T.DoubleSide});
  if(!root.children.some(o=>o.material===prior))prior.dispose();
}

function tireStack(){
  const profile=[[.45,-.16],[.45,.43],[.425,.49],[.274,.49],[.25,.41],[.25,.18],[0,.18]];
  const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),10);
  const rgb=[];
  for(let i=0;i<g.getAttribute('position').count;i++){
    const v=[.41,1,1.42,1.12,.53,.18,.04][i%profile.length];
    rgb.push(v,v,v);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  return g;
}

function raceWeekend(root,circuit,spot,plant,mat,trees,rand) {
  const tires=[],flowers=[];
  // Short stacks follow the inside of a few bends. Use the car collider's
  // actual edge plus a clear margin, independent of the selected track width.
  for(const m of [98,243,387,532]){
    for(let i=0;i<21;i++){
      const p=spot(m+1.02*i,-1,1.37,1.14);
      if(p)tires.push([p,1,p.heading,i%9===0?0x4d3c38:0x262732,1]);
    }
    for(let j=0;j<11;j++){
      const p=spot(m-12+3.81*j,j%2?1:-1,2.67+rand()*1.7,2.26);
      if(p)plant(flowers,p,.74+.66*rand());
    }
  }
  batch(root,'tire',tireStack(),new T.MeshLambertMaterial({vertexColors:true}),tires);
  batch(root,'flowers',undergrowthGeometry(false,true),mat,flowers);
  batch(root,'spruce',firGeometry(false),mat,trees);
  const stands=root.getObjectByName('study-box');
  if(!stands)return;
  // Clear the old rectangular markers from the tyre rows.
  compact(stands,(c,sz)=>sz.x>1.09||sz.x<1.05||sz.z>2.66||sz.z<2.57);
  const m=new T.Matrix4(),scale=new T.Vector3(),color=new T.Color();
  for(let i=0;i<stands.count;i++){
    stands.getMatrixAt(i,m);scale.setFromMatrixScale(m);
    if(scale.x>3.5&&scale.y<.35)stands.setColorAt(i,color.setHex(i%2?0xffefc9:0xf4e1c3));
  }
  stands.instanceColor.needsUpdate=true;
}

export function applyBiomeArt(root,circuit,id){
  const snow=id==='norway', jungle=id==='reunion',woods=id==='woodland';
  const gp=id==='grandprix',fall=id==='pyrenees',coast=id==='amalfi';
  if(!snow&&!jungle&&!woods&&!gp&&!fall&&!coast)return;
  const ground=root.getObjectByName('rally-terrain');
  if(!ground)return;
  const {height,shade}=sampler(ground.geometry),rand=random(8827);
  const mat=frondMaterial(fall,woods||jungle),firs=[],oak=[],shrubs=[],flowers=[],palms=[];
  const features=(root.userData.features||[]).map(f=>({...f}));
  const close=(p,rad)=>features.some(f=>(f.x-p.x)**2+(f.z-p.z)**2<(rad+f.radius)**2);
  const cottages=[44,195,308,409],buildings=[];
  const spot=(m,side,d,clear)=>{
    const u=m/circuit.length;
    if(!circuit.hasRoad(u))return;
    const p=circuit.at(u,side*(circuit.widthAt(u)*.5+d));
    p.y=height(p.x,p.z);
    if(p.y<-.45)return;
    const lane=circuit.nearest(p.x,p.z);
    if(lane.distance<circuit.widthAt(lane.progress)*.5+clear)return;
    return p;
  };
  const clearings=woods?woodlandDetails(root,circuit,spot,shade):[];
  function plant(list,p,s,tint=0xffffff,light=1){
    p.stretch=.89+.25*rand();
    const rotation=TAU*rand();
    if(clearings.some(([q,r])=>Math.hypot(q.x-p.x,q.z-p.z)<r))return;
    list.push([p,s,rotation,tint,light]);
  }
  if(coast){
    // Keep the distant sailboats but replace the chain of solid pink prisms
    // with bougainvillea, shoreline palms and isolated small blossoms.
    compact(root.getObjectByName('study-rock'),c=>c.g>=.38);
    const oldLeaves=root.getObjectByName('venue-leaf'),matrix=new T.Matrix4();
    if(oldLeaves)for(let i=0;i<oldLeaves.count;i+=7){
      oldLeaves.getMatrixAt(i,matrix);
      const p=new T.Vector3().setFromMatrixPosition(matrix);
      p.y=height(p.x,p.z);
      plant(palms,p,.89+.33*rand());
    }
    for(let m=0;m<circuit.length;m+=2.9+2.6*rand()){
      const sea=spot(m,1,3.93+rand()*1.75,3.65);
      const land=spot(m,-1,4.69+rand()*.91,4.32);
      if(sea&&rand()<.38&&![35,158,315,446].some(h=>Math.abs(h-m)<11))plant(palms,sea,1.18+.34*rand());
      if(land&&rand()<.49)plant(palms,land,1.15+.51*rand());
      for(const side of [-1,1]){
        if(rand()<.41)continue;
        const a=spot(m,side,2.18+rand()*.58,2);
        if(a)plant(flowers,a,.61+rand()*.48,0xe78aff);
      }
    }
    retire(root,n=>n==='venue-trunk'||n==='venue-leaf');
    smoothRocks(root);
    batch(root,'flowers',undergrowthGeometry(true,true),mat,flowers);
    batch(root,'palms',palmGeometry(),mat,palms);
    return;
  }
  if(snow){
    for(const h of cottages)for(const [m,d,k] of [[h,5.17,1],[h+7.61,5.7,.83]]){
      const p=spot(m,1,d,4.5);
      if(!p)continue;
      buildings.push([p,p.heading,k]);shade(p,5.2,.43);
    }
    placeLandmarks(root,buildings);
  }
  const nearPool=(m,side,radius)=>jungle&&features.some(f=>f.side===side&&Math.abs(m-f.meters)<radius);
  if(jungle){
    for(const f of features){
      const p=circuit.at(f.meters/circuit.length);
      const side=((f.x-p.x)*p.normal.x+(f.z-p.z)*p.normal.z)>0?1:-1;
      f.side=side;
      const q=spot(f.meters,side,7.18,6.9);
      if(!q)continue;
      // The pool rests just above the inner moss shoulder. The top of the
      // ravine is framed by palms and understory rather than a bare plateau.
      q.y=spot(f.meters,side,3.6,2)?.y??q.y;
      buildings.push([q,p.heading+(side<0?Math.PI:0),1.22]);
      shade(q,7.1,.41);
      for(let k=-4;k<=4;k++){
        const base=spot(f.meters+k*2.1,side,12.87+rand()*3.18,8);
        if(base)plant(palms,base,1.6+.71*rand(),0xe8ecbd);
        const bank=spot(f.meters+k*2.1,side,10.85+rand()*1.35,7);
        if(bank)plant(shrubs,bank,2.59+1.03*rand(),0x9cb279);
      }
    }
    for(const f of features)for(const sign of [-1,1])for(let i=0;i<7;i++) {
      const q=spot(f.meters+sign*(6+1.31*i),f.side,7.62+2.91*rand(),6.29);
      if(q)plant(shrubs,q,2.17+.91*rand(),0x99ba8d);
    }
    const backdrop=random(2834);
    for(const f of features)for(const sign of [-1,1])for(let j=0;j<13;j++){
      const q=spot(f.meters+sign*(8+j*1.07),f.side,10.4+backdrop()*5.72,9.14);
      if(!q)continue;
      const k=2.06+backdrop()*1.64;
      shrubs.push([q,k,TAU*backdrop(),j%2?0xbdd584:0x92b697,.93]);
      if(j%3===1)palms.push([q,k*.56,TAU*backdrop(),0xb3d59c,1]);
    }
    // Only on actual riverbanks. A few mossy outcrops tie the rectangular
    // terrain samples to the rounded foliage and leave open water behind.
    const outcrops=[];
    for(const f of features)for(const [delta,d] of [[-11,15],[-15,12],[-18,11],[-13,18]]){
      const u=(f.meters+delta)/circuit.length;
      const p=circuit.at(u,f.side*(circuit.widthAt(u)*.5+d));
      const y=height(p.x,p.z),lane=circuit.nearest(p.x,p.z);
      if(y>-.44||lane.distance<circuit.widthAt(lane.progress)*.5+6)continue;
      p.y=.33;
      outcrops.push(p);
      shrubs.push([p,2.43,TAU*backdrop(),0xaedb7a,1]);
      palms.push([p,1.08+.44*backdrop(),TAU*backdrop(),0xafe496,1]);
    }
    riverRocks(root,outcrops);
    placeLandmarks(root,buildings,true);
    const leaves=root.getObjectByName('venue-leaf'),matrix=new T.Matrix4();
    if(leaves)for(let i=0;i<leaves.count;i+=7){
      leaves.getMatrixAt(i,matrix);
      const pos=new T.Vector3().setFromMatrixPosition(matrix);
      const nearest=circuit.nearest(pos.x,pos.z);
      if(nearest.distance>16||close(pos,1.6))continue;
      pos.y=height(pos.x,pos.z);
      plant(palms,pos,.9+.89*rand(),0xd6f7cb);
    }
  }
  // Harvest the previously validated centre of each distant conifer. The
  // crown and trunk are now a single mesh, never three overlapping cones.
  const old=root.getObjectByName('venue-pine'),m4=new T.Matrix4();
  if(old)for(let i=0;i<old.count;i+=3) {
    old.getMatrixAt(i,m4);
    const p=new T.Vector3().setFromMatrixPosition(m4);
    p.y=height(p.x,p.z)-.08;
    if(snow&&buildings.some(([h])=>Math.hypot(p.x-h.x,p.z-h.z)<4.9))continue;
    const s=new T.Vector3().setFromMatrixScale(m4).x/4.83;
    if(gp||fall){
      const lane=circuit.nearest(p.x,p.z);
      if(lane.distance>circuit.widthAt(lane.progress)*.5+(gp?14:18))continue;
      if(gp)plant(firs,p,s,0xefecb1);
      else if(rand()>.54)plant(oak,p,s,0xffbb78);
      else plant(firs,p,s,0xffd596);
      continue;
    }
    plant(firs,p,s,snow?0xf7fbff:0xb8e8c8,.82+rand()*.3);
  }
  if(gp||fall){
    retire(root,n=>n==='venue-trunk'||n==='venue-pine'||fall&&(n==='study-rock'||n==='study-cylinder'));
    smoothRocks(root);
    if(gp){
      // Stratified thinning keeps both near and far trees under budget.
      const count=Math.min(102,firs.length);
      const selected=Array.from({length:count},(_,i)=>firs[Math.floor(i*firs.length/count)]);
      for(const m of [119,264,409,554])for(const [delta,d] of [[-13,10],[-3,15],[8,13],[16,10]]){
        const p=spot(m+delta,1,d,6);
        if(!p)continue;
        plant(selected,p,1.14+rand()*.47,0xfff2cd);
        shade(p,3.31,.41);
      }
      raceWeekend(root,circuit,spot,plant,mat,selected,rand);
    } else {
      for(let m=1;m<circuit.length;m+=3.94+3.05*rand()){
        const p=spot(m,1,3.84+rand()*1.91,3.61);
        if(!p||close(p,.9))continue;
        plant(oak,p,.73+.39*rand(),[0xffeb84,0xff8451,0xc1655d,0xffbd58][Math.floor(rand()*4)],.89+.51*rand());
        shade(p,2.21,.46);
      }
      batch(root,'oak',broadleafGeometry(),mat,oak);
      batch(root,'spruce',firGeometry(false),mat,firs);
    }
    return;
  }
  retire(root,name=>name==='venue-pine'||(name.startsWith('venue-')&&(jungle||snow&&name==='venue-trunk'))||
    (name.startsWith('study-')&&name!=='study-motes'));
  if(woods){
    // Remove duplicate trunks, angular seed foliage and the old bush layer.
    // Keep stones, trackside details and spectator heads in the mixed batch.
    compact(root.getObjectByName('venue-crown'),(c,scale,p)=>scale.x<.62||c.g<c.r*.98);
    retire(root,name=>name==='venue-trunk');
  }
  smoothRocks(root);
  if(snow||woods){
    for(const side of [1,-1]){
      for(let m=1;m<circuit.length;m+=snow?3.6+4.8*rand():2.76+3.15*rand()){
        if(snow&&side===1&&cottages.some(h=>m>h-4&&m<h+12))continue;
        const p=spot(m,side,snow?2.62+rand()*2.3:3.86+rand()*2.2,snow?2.4:3.41);
        if(!p||(snow&&close(p,1.24)))continue;
        const s=snow?.53+.47*rand():.63+.56*rand();
        if(snow||rand()<.36)plant(firs,p,s,snow?0xffffff:0xd0f1f8);
        else plant(oak,p,s,rand()>.51?0xfff7bc:0xc6e6eb);
        shade(p,2.53*s,.51);
      }
    }
    if(woods)for(const side of [-1,1])for(let m=0;m<circuit.length;m+=10.7+rand()*4.85){
      const p=spot(m,side,2.89+rand()*.73,2.84);
      if(!p||close(p,.32)||rand()<.38)continue;
      plant(oak,p,.65+rand()*.28,rand()>.5?0xf6f59d:0xa3e5b8);
      shade(p,2.51,.45);
    }
    if(snow)for(const h of cottages)for(let i=0;i<3;i++){
      const p=spot(h-5.5-i*1.2,1,2.0+[3.2,1,.22][i],1.93);
      if(p){plant(firs,p,[1.09,.74,.49][i]);shade(p,2.62,.32)}
    }
    batch(root,'spruce',woods?woodlandTree(true):firGeometry(snow),mat,firs);
    if(woods)batch(root,'oak',woodlandTree(false),mat,oak);
  }
  if(woods){
    // Leave grass between islands. Tiny flowers stay close to the road,
    // larger shrubs and their baked contact occlusion sit one step behind.
    const grass=random(778);
    for(const side of [-1,1]){
      for(let m=.2;m<circuit.length;m+=3.4+grass()*4.71){
        const clump=2+Math.floor(grass()*4),d=.89+grass()*.93;
        for(let k=0;k<clump;k++){
          const p=spot(m+k*(.71+.41*grass()),side,d+.71*grass(),.93);
          if(!p)continue;
          plant(flowers,p,.44+grass()*.63,grass()>.46?0xfffddd:0xffbd54,1.56);
          shade(p,1.28,.29);
        }
        const n=1+Math.floor(4*grass());
        for(let j=0;j<n;j++){
          const p=spot(m+1.44+j*1.04,side,1.82+grass()*2.04,1.59);
          if(p){
            const scale=.48+grass()*.94;
            plant(shrubs,p,scale,grass()<.57?0x90cca8:0xe5ebb1,.99);
            shade(p,scale*1.91,.61);
          }
        }
      }
    }
    // Scatter smaller tufts behind the shoulder, near the lit openings.
    for(const side of [-1,1])for(let m=.76;m<circuit.length;m+=2.28+grass()*3.64){
      const p=spot(m,side,1.66+grass()*1.32,1.42);
      if(p)plant(flowers,p,.42+grass()*.46,grass()>.65?0xffb043:0xfff3b4,1.48);
    }
    batch(root,'understory',woodlandFloor(false),mat,shrubs);
    batch(root,'flowers',woodlandFloor(true),mat,flowers);
  }
  if(jungle){
    const ferns=[];
    const rainforest=random(357841),tones=[0x98cfae,0x89bdca,0xefebb8,0x8cb798,0xc8e9df];
    for(const side of [1,-1]){
      for(let m=1;m<circuit.length;m+=2.12+rainforest()*2.1){
        if(nearPool(m,side,5.69))continue;
        const d=1.32+.69*Math.cos(m*.71)+rainforest()*.82;
        const p=spot(m,side,d,.86);
        if(p){
          if(rainforest()<.57)plant(flowers,p,.74+rainforest()*.44,rand()<.61?0xffbd9b:0xffffd5,1.12);
          else plant(ferns,p,.68+rainforest()*.33);
        }
        const stems=1+Math.floor(rainforest()*3);
        const species=rainforest()<.74?shrubs:ferns;
        for(let i=0;i<stems;i++){
          const s=spot(m+1.03+i*.68,side,1.67+rainforest()*1.64+i*.22,1.37);
          if(!s)continue;
          plant(species,s,.71+rainforest()*.63,tones[Math.floor(tones.length*rainforest())],.98);
          shade(s,2.08,.53);
        }
        const q=spot(m+.17,side,3.19+rand()*1.96,2.97);
        if(!q||nearPool(m,side,6.45))continue;
        if(rand()<.31)plant(palms,q,.93+rand()*.37);
        else plant(shrubs,q,1.18+rand()*.89,0x8aba98);
        shade(q,3.28,.56);
      }
    }
    // Frame each waterfall at two scales and leave the approach clear.
    for(const f of features)for(const [offset,side,d,kind] of [
      [-31,1,3.67,palms],[-19,-1,3.15,palms],[-20,1,1.32,ferns],
      [-34,-1,1.65,ferns],[-29,1,1.21,flowers],[-23,1,1.14,flowers],
      [-12,-1,1.41,flowers],[-33,1,1.25,ferns]
    ]){
      const p=spot(f.meters+offset,side,d,d-.17);
      if(p){plant(kind,p,kind===palms?1.19:1.02);shade(p,2.37,.46)}
    }
    // Keep the sightline to the lips of each spillway clear. Frame the
    // opening with low fronds rather than full tree canopies.
    const tall=palms.filter(([p])=>buildings.every(([q,a])=>{
      const dx=p.x-q.x,dz=p.z-q.z,along=dx*Math.sin(a)+dz*Math.cos(a);
      const inward=dx*Math.cos(a)-dz*Math.sin(a);
      return Math.abs(inward)>7||Math.abs(along+.89)>(inward<1?6.37:3.97);
    }));
    batch(root,'banana',islandFoliage('canopy'),mat,shrubs);
    batch(root,'ferns',islandFoliage('fern'),mat,ferns);
    batch(root,'flowers',islandFoliage('bloom'),mat,flowers);
    batch(root,'palm',islandFoliage('palm'),mat,tall);
  }
}

