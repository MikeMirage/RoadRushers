import * as T from 'three';
import {frondMaterial,broadleafGeometry,islandFoliage} from './biome-foliage.js';
import {bindRallyPiece,rallyAnchor} from './rally-anchors.js';
import {brasilSites,brasilSection} from './brasil-stage.js';

// A hanging loop with shorter tendrils and alternating pairs of leaves.
// Built once, stretched between trunks. Only the free ends catch the wind.
function cipo(u){
  const pos=[],rgb=[],sway=[];
  function tri(a,b,c,tint){
    for(const p of [a,b,c]){
      pos.push(...p);rgb.push(...tint);sway.push(Math.min(1,Math.max(0,-p[1]*.2)));
    }
  }
  function strand(f,n){
    const bark=[.052,.078,.016],leaf=[.17,.37,.042];
    for(let i=0;i<n;i++){
      const a=f(i/n),b=f((i+1)/n),v=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
      v.set(-v.y,v.x,0).normalize().multiplyScalar(.048);
      const q=[a[0]+v.x,a[1]+v.y,a[2]+.061],r=[b[0]+v.x,b[1]+v.y,b[2]+.061];
      tri(a,b,q,bark);tri(b,r,q,bark);
      if(i%2===0)for(const d of [-1,1]){
        const t=[a[0]+d*.39,a[1]-.35,a[2]+.31];
        tri(a,t,[a[0]+d*.34,a[1]-.07,a[2]+.09],leaf);
        tri(a,t,[a[0]+d*.11,a[1]-.25,a[2]+.19],[.065,.18,.036]);
      }
    }
  }
  const stem=t=>[8*t-4,-2.9*Math.sin(t*Math.PI),Math.sin(5*t)*.27];
  strand(stem,25);
  for(const i of [.11,.25,.67,.75,.91]){
    const [x,y,z]=stem(i);
    strand(t=>[x+.094*Math.sin(15*t),y-t*(2.2+1.4*Math.cos(i*15)),z+.23*t],11);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('sway',new T.Float32BufferAttribute(sway,1));
  g.computeVertexNormals();
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  mat.onBeforeCompile=s=>{
    s.uniforms.cipoClock=u.skogTime;
    s.vertexShader='attribute float sway; uniform float cipoClock;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.z+=sway*.25*sin(1.7*cipoClock+instanceMatrix[3].z+position.y*.5);');
  };
  return [g,mat];
}

function outcrop(){
  const g=new T.DodecahedronGeometry(1,0),v=g.attributes.position,colors=[];
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
    v.setXYZ(i,x+.12*y,y*.89+.087*Math.sin(12*z+7*x),z-.08*x);
    colors.push(...(y+.26*z>.31?[.53,.86,.24]:[.51,.49,.49]));
  }
  g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return [g,new T.MeshLambertMaterial({vertexColors:true})];
}

export function plantMata(c,root,u,rand){
  const sites=brasilSites(c);
  const tangles=c.layout.sections.filter(({spec})=>spec.id==='jump').map(s=>s.from-24);
  if(sites.cipo)tangles.push(sites.cipo+17,sites.cipo+36,sites.barro+9,sites.barro+119);
  if(sites.argila)tangles.push(sites.argila+33,sites.argila+52);
  const green=frondMaterial(false,true),bark=new T.MeshLambertMaterial();
  const types={canopy:[broadleafGeometry(),green],palm:[islandFoliage('palm'),green],
    banana:[islandFoliage('banana'),green],bloom:[islandFoliage('bloom'),green],
    cipo:cipo(u),stone:outcrop(),log:[new T.CylinderGeometry(.93,1,1,10),bark]};
  const groups=[],object=new T.Object3D(),color=new T.Color(),probe=root.userData.rallyAt;
  const tint=()=>[0x8bd973,0xafca5d,0x70cc9c,0x4cb99c,0xd2eb84][Math.floor(rand()*5)];
  for(let from=0;from<c.length;from+=72){
    const to=Math.min(c.length,from+72),items={};
    const put=(type,p,size,h,tint,anchor,yaw=rand()*6.283,pitch=0)=>{
      object.position.set(p.x,p.y,p.z);object.scale.set(size,h,size);
      object.rotation.set(pitch,yaw,0,'YXZ');object.updateMatrix();
      (items[type]??=[]).push([object.matrix.clone(),tint,anchor]);
    };
    for(const side of [-1,1]){
      for(let m=from;m<to;m+=2.86+rand()*1.86){
        const sec=brasilSection(c,m),start=m<42||m>c.length-46;
        if(sec.river||sec.plunge*side>.01||side>0&&sec.bay>.01)continue;
        const coast=sec.bay>.02,street=sec.village>.04;
        // Open up the beach, leave isolated palms along the dunes.
        if(coast&&rand()<.6)continue;
        for(const depth of [2.15+rand()*3.2,7+rand()*5,14+rand()*6,21+rand()*9,31+rand()*6]){
          if(start&&depth<12||street&&depth<25||coast&&depth>12)continue;
          const x=side*(sec.half+depth),p=c.at(m/c.length,x),g=probe(p.x,p.z);
          if(g.d<depth-1.4||g.height<-.39||Math.abs(g.height-p.y)>11)continue;
          p.y=g.height-.17;
          if(coast&&depth<6&&rand()<.5)continue;
          const palm=coast||rand()<(depth<8?.69:.16);
          const size=(.93+rand()*.62)*(depth>12?1.48:1);
          const h=(1.18+rand()*1.23)*(depth>12?1.29:.96);
          const a=depth<20?rallyAnchor(palm?'palm':'tree',p.x,p.y,p.z,.26*size,h*(palm?4.3:6.3)):null;
          put(palm?'palm':'canopy',p,size,h,tint(),a);
          if(!coast&&depth>6&&depth<20&&rand()<.5){
            put('cipo',{...p,y:p.y+h*3.71},.81+rand()*.28,.75+rand()*.59,0xddffb7,a,p.heading+1.31);
          }
        }
      }
      for(let m=from;m<to;m+=.65+rand()*.71){
        const sec=brasilSection(c,m);
        if(sec.village>.02||sec.river||sec.plunge*side>.01||sec.bay>.01||m<32||m>c.length-30)continue;
        const x=side*(sec.half+.6+rand()**2*5),p=c.at(m/c.length,x);
        p.y=probe.contactHeight(p.x,p.z);
        const k=.57+rand()*(Math.abs(x)>sec.half+2?1.4:.49),flower=rand()<.25;
        put(flower?'bloom':'banana',p,k,k*1.34,flower?0xffcab6:tint(),rallyAnchor('plant',p.x,p.y,p.z,k*.36,k));
      }
      // Dislodge small stones at the apex, leave a two-car line through
      // the centre. Big mossy outcrops and the logs sit on the shoulder.
      for(let m=from+rand()*11;m<to;m+=8+rand()*12){
        const sec=brasilSection(c,m);
        if(sec.dry||sec.river||m<51||m>c.length-54)continue;
        const loose=rand()<.56&&sec.surface!=='asphalt';
        const off=loose?-1.94*rand():2.43+rand()*3.2;
        const rockSize=loose?.14+.28*rand():.87+1.61*rand();
        for(let j=0;j<(loose?4:2);j++){
          const p=c.at((m+j*1.08)/c.length,side*(sec.half+off+rand()));
          const k=rockSize*(j===0?1:.34+.38*rand());
          const g=probe(p.x,p.z);
          if(g.height<-.5||!loose&&g.d<k)continue;
          const a=rallyAnchor('rock',p.x,g.height,p.z,k,1.18*k);
          p.y=g.height+k*.38;
          put('stone',p,k,k,loose?0x907972:0x87847c,a);
        }
        if(loose||rand()<.49||sec.plunge*side>.03)continue;
        const p=c.at(m/c.length,side*(sec.half+1.59)),h=probe.contactHeight(p.x,p.z);
        const r=.32+rand()*.21,span=3.8+rand()*2.5,yaw=p.heading-side*.61;
        p.y=h+r*.74;
        const a=rallyAnchor('tree',p.x,h,p.z,r,2*r);
        put('log',p,r,span,0x603520,a,yaw,Math.PI/2);
        for(const d of [-1,1]){
          const q={x:p.x+d*Math.sin(yaw)*span*.5,z:p.z+d*Math.cos(yaw)*span*.5,y:p.y};
          put('log',q,r*.76,.032,0xe8ac69,a,yaw,Math.PI/2);
        }
      }
    }
    // Forked limbs stretch over each approach. The low tendrils hang
    // in the shoulder, above the clearance of the tallest pickup.
    for(const m of tangles){
      if(m<from||m>=to)continue;
      for(const d of [-1,1]){
        const x=d*(c.widthAt(m/c.length)*.5+1.51),foot=c.at(m/c.length,x);
        foot.y=probe.contactHeight(foot.x,foot.z);
        const a=rallyAnchor('tree',foot.x,foot.y,foot.z,.46,10.6);
        put('canopy',foot,1.78,2.14,0x93c77c,a);
        const limb=c.at(m/c.length,x*.59);
        const angle=foot.heading+Math.PI/2+.21*d;
        put('log',{...limb,y:foot.y+8.38},.214,Math.abs(x)*.79,0x483020,a,angle,Math.PI/2-d*.31);
        const tip=c.at((m+d*.59)/c.length,x*.36);
        put('log',{...tip,y:foot.y+8.81},.102,3.36,0x503827,a,angle-.33,Math.PI/2-d*.58);
        put('cipo',{...limb,y:foot.y+8.42},.94,1.03,0xfff794,a,foot.heading);
        for(const sign of [-1,1]){
          const crown=c.at(m/c.length,x*(.57+sign*.15));
          put('banana',{...crown,y:foot.y+8.45-sign*.35},1.89,1.65,0xbee28c,a);
        }
      }
    }
    const centre=c.at((from+to)*.5/c.length);
    for(const [kind,list] of Object.entries(items)){
      const mesh=new T.InstancedMesh(...types[kind],list.length);
      mesh.name='mata-'+kind;mesh.castShadow=['canopy','palm','stone','log'].includes(kind);
      mesh.receiveShadow=true;
      list.forEach(([mat,tint,a],i)=>{
        mesh.setMatrixAt(i,mat);mesh.setColorAt(i,color.set(tint));bindRallyPiece(mesh,i,a);
      });
      mesh.computeBoundingSphere();
      root.add(mesh);groups.push({mesh,centre,d:mesh.castShadow?159:98});
    }
  }
  return pose=>{
    for(const {mesh,centre,d} of groups)mesh.visible=(pose.x-centre.x)**2+(pose.z-centre.z)**2<d*d;
  };
}
