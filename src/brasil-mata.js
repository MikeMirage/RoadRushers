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

// Folded banana leaves with a raised midrib. The red bracts and their
// leaves share one pivot, so a crushed heliconia never leaves flowers afloat.
function rosette(flower){
  const pos=[],rgb=[],indices=[];
  function point(x,y,z,c){
    pos.push(x,y,z);rgb.push(...c);
    return pos.length/3-1;
  }
  for(let j=0;j<(flower?4:6);j++){
    const a=j*2.4,s=Math.sin(a),c=Math.cos(a);
    const reach=(flower?.72:1.19)*(.83+.31*Math.cos(j*7.8));
    const peak=(flower?.43:.83)+.21*Math.sin(j*9.7);
    let k;
    for(let i=0;i<=3;i++){
      const t=i/3,d=t*reach,h=t*peak+.44*Math.sin(Math.PI*t);
      const radius=[.012,.263,.28,.006][i]*(flower?.64:1.);
      const v=.22+t*.73+.17*Math.cos(j*4.43);
      const first=pos.length/3;
      for(const side of [-1,0,1]){
        const w=side*radius,f=v*(side===1?.6:side===0?1.21:.94);
        point(c*d-s*w,h-(side?.53*radius:0),s*d+c*w,
          [.159*f*f,.49*f,.173*f]);
      }
      if(i)for(let b=k;b<k+2;b++)indices.push(b,b+1,b+3,b+3,b+1,b+4);
      k=first;
    }
  }
  if(flower){
    for(let j=0;j<7;j++){
      const y=.56+.115*j,side=j%2?1:-1;
      const k=point(0,y-.08,0,[.47,.018,.025]);
      point(side*.17,y+.11,-.088,[1.1,.023,.051]);
      point(side*(.315-.017*j),y+.28,.032,[1.75,.33,.017]);
      point(-side*.013,y+.126,.085,[1.,.034,.021]);
      indices.push(k,k+1,k+3,k+1,k+2,k+3);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

// The foot of each shaft stays in its clearing. Face the thin cross-section
// towards the camera, leaving solid tree trunks to occlude it via depth.
function sunbreaks(c,root,u,limit){
  const at=root.userData.rallyAt,spots=[],matrix=new T.Matrix4();
  for(let m=44;m<limit;m+=37+11*Math.sin(m*.29)){
    if(Math.sin(m*.066)>.74)continue;
    const s=brasilSection(c,m);
    if(s.plunge||s.river||s.village)continue;
    const p=c.at(m/c.length,Math.sin(m*3.81)*4.16);
    spots.push([p.x,at.contactHeight(p.x,p.z),p.z]);
  }
  const material=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
    vertexShader:`
      uniform vec3 mataSun,skogFocus;
      varying vec2 vCone;
      varying float energy;
      void main(){
        vec3 foot=instanceMatrix[3].xyz;
        float t=uv.y;
        vec3 axis=normalize(mataSun);
        vec3 eye=normalize(cameraPosition-foot);
        vec3 crossDir=cross(eye,axis);
        float len=length(crossDir);
        vec3 ray=foot+axis*(t*18.-.6)+crossDir/max(len,.01)*position.x*(10.8-6.6*t);
        vCone=uv;
        energy=(1.-smoothstep(42.,83.,length(foot-skogFocus)))*smoothstep(.17,.8,len);
        gl_Position=projectionMatrix*viewMatrix*vec4(ray,1.);
      }`,
    fragmentShader:`
      varying vec2 vCone;
      varying float energy;
      uniform float skogRain,skogTime,mataPower;
      void main(){
        float x=vCone.x+.012*sin(.67*skogTime+1.3*vCone.y);
        float mask=smoothstep(0.,.19,vCone.y)*(1.-smoothstep(.68,1.,vCone.y));
        float bands=.33+.67*(1.-smoothstep(.0,.17,abs(x-.53)))+.32*(1.-smoothstep(.0,.047,abs(x-.285)));
        float beam=(1.-smoothstep(.0,.49,abs(x-.5)))*bands*mask;
        gl_FragColor=vec4(1.,.71,.27,.197*beam*energy*mataPower*(1.-.88*skogRain));
      }`});
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,spots.length);
  for(let j=0;j<spots.length;j++)mesh.setMatrixAt(j,matrix.makeTranslation(...spots[j]));
  mesh.name='mata-luz';mesh.computeBoundingSphere();mesh.boundingSphere.radius+=20;
  root.add(mesh);
  return mesh;
}

export function plantMata(c,root,u,rand){
  const sites=brasilSites(c);
  const tangles=c.layout.sections.filter(({spec})=>spec.id==='jump').map(s=>s.from-24);
  if(sites.cipo)tangles.push(sites.cipo+17,sites.cipo+36,sites.barro+9,sites.barro+119);
  if(sites.argila)tangles.push(sites.argila+33,sites.argila+52);
  const green=frondMaterial(false,true),bark=new T.MeshLambertMaterial();
  const leaf=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  leaf.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float tip=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
      outgoingLight+=diffuseColor.rgb*(.058+.37*tip);
      #include <opaque_fragment>`);
  };
  u.mataPower={value:1};u.mataSun={value:new T.Vector3(-76,67,41)};
  const shafts=sunbreaks(c,root,u,sites.morro??c.length-45);
  const types={canopy:[broadleafGeometry(),green],palm:[islandFoliage('palm'),green],
    banana:[rosette(false),leaf],bloom:[rosette(true),leaf],
    cipo:cipo(u),stone:outcrop(),log:[new T.CylinderGeometry(.93,1,1,6),bark]};
  const groups=[],object=new T.Object3D(),color=new T.Color(),probe=root.userData.rallyAt;
  const clump=(m,side)=>T.MathUtils.smoothstep(Math.cos(m*.129+.79*side)+.56*Math.sin(m*.057),.06,1.27);
  const tint=()=>[0x6ca3ae,0x66969c,0x438884,0x47a4ae,0x97b97a][Math.floor(rand()*5)];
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
          const accent=tint(),light=clump(m,side);
          const crown=coast?size:size*(1.06-.39*light);
          put(palm?'palm':'canopy',p,crown,h,coast?0xa1c693:accent,a);
          if(!coast&&depth<6){
            for(let j=0;j<3;j++){
              const yaw=p.heading+j*2.094+m;
              const q={x:p.x+.49*Math.sin(yaw),y:p.y+.46,z:p.z+.49*Math.cos(yaw)};
              put('log',q,.146*size,1.73,0x482e23,a,yaw,-.94);
            }
            if(Math.sin(m*3.1)>.53){
              put('cipo',{...p,y:p.y+h*3.7},.72,.87,0x80a886,a,p.heading);
            }
          }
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
        const accent=flower?0xffbf91:tint();
        const lit=clump(m,side)>.64,scale=k*(lit?1.28:1.);
        put(flower?'bloom':'banana',p,scale,scale*1.41,lit&&!flower?0xfffa90:accent,
          rallyAnchor('plant',p.x,p.y,p.z,k*.36,k));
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
    // Stagger the landward palms so the intervening gaps frame the bay.
    if(sites.orla!=null)for(let m=sites.orla+29;m<sites.praia-6;m+=19+4*Math.sin(m*.38)){
      if(m<from||m>=to)continue;
      const p=c.at(m/c.length,-c.widthAt(m/c.length)*.5-3.07);
      if(items.palm?.some(([mat])=>(mat.elements[12]-p.x)**2+(mat.elements[14]-p.z)**2<16))continue;
      p.y=probe.contactHeight(p.x,p.z)-.11;
      const h=2.14+.28*Math.cos(m);
      put('palm',p,1.41,h,0xdce3bd,rallyAnchor('palm',p.x,p.y,p.z,.33,h*4.3),m);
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
          put('banana',{...crown,y:foot.y+8.45-sign*.35},1.89,1.65,0x87aa83,a);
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
  return (pose,w)=>{
    shafts.visible=w.effectsEnabled&&u.mataPower.value>.01&&u.skogRain.value<.91;
    if(w.sunOffset)u.mataSun.value.copy(w.sunOffset);
    for(const {mesh,centre,d} of groups)mesh.visible=(pose.x-centre.x)**2+(pose.z-centre.z)**2<d*d;
  };
}
