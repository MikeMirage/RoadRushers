import * as T from 'three';
import {woodlandTree,woodlandFloor,frondMaterial,swedishSpruce,swedishFern} from './biome-foliage.js';
import {forestSites,forestSection,forestGround} from './sweden-stage.js';
import {bindRallyPiece,rallyAnchor} from './rally-anchors.js';

const tau=2*Math.PI;
const paint=(geo,key,size,data)=>geo.setAttribute(key,new T.Float32BufferAttribute(data,size));

// A tuft has a rooted heel and a flexible tip. Keep contact and wind in
// world space so neighbouring instances move in the same passing gust.
export function meadow(u,random){
  const geometry=new T.BufferGeometry(),pos=[],col=[],indices=[],norm=[];
  for(let j=0;j<25;j++){
    const angle=j*2.4,x=random()*1.16-.58,z=random()*.88-.44;
    const w=.029+.025*random(),a=Math.cos(angle)*w,b=Math.sin(angle)*w;
    const h=.29+.42*random(),k=pos.length/3;
    pos.push(x+a,-.11,z+b,x-a,-.11,z-b,x-b*1.8,h,z+a*2.4);
    col.push(.048,.087,.019,.036,.082,.016,.27+.15*random(),.40+.24*random(),.083);
    for(let i=0;i<3;i++)norm.push(a*7,1,b*7);
    indices.push(k,k+1,k+2);
  }
  paint(geometry,'position',3,pos);paint(geometry,'color',3,col);paint(geometry,'normal',3,norm);
  geometry.setIndex(indices);
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  mat.customProgramCacheKey=()=>'skog-grass';
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u);
    s.vertexShader='uniform vec2 skogCar;uniform float skogTime,skogRain;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec4 blade=instanceMatrix*vec4(transformed,1.);
      vec2 delta=blade.xz-skogCar;
      float tip=clamp(position.y*2.,0.,1.);
      float gust=sin(dot(blade.xz,vec2(.68,.37))+skogTime*2.4)+.38*sin(blade.z*1.73+skogTime*4.2);
      float flatten=(1.-smoothstep(.54,2.15,length(delta)))*tip;
      float farBlade=smoothstep(26.,54.,length(delta));
      blade.xz+=vec2(.09,.041)*gust*(.7+skogRain)*tip+
                delta/max(.2,length(delta))*.38*flatten;
      blade.y-=flatten*.36+tip*(farBlade*.88+.065*skogRain);
      vec4 mvPosition=modelViewMatrix*blade;
      gl_Position=projectionMatrix*mvPosition;
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal*=faceDirection;');
  };
  return [geometry,mat];
}

function birch(){
  const tree=woodlandTree(false);
  const {position,uv,color}=tree.attributes;
  for(let i=0;i<position.count;i++){
    if(uv.getY(i)>.75){
      // Atlas corner is replaced with pale, scarred silver bark below.
      position.setX(i,position.getX(i)*.66);position.setZ(i,position.getZ(i)*.66);
      if(position.getY(i)>0)position.setY(i,5.84);
      color.setXYZ(i,.79,.77,.72);
    }else color.setXYZ(i,1.03,1.02,.82);
  }
  return tree;
}
function moss(){
  const geo=new T.IcosahedronGeometry(1,2);
  const p=geo.attributes.position,colors=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const lump=.07*Math.sin(x*4.2+z*2)+.08*Math.cos(y*4.7-z*3);
    p.setXYZ(i,x*(1+lump),y*.88+lump,z*(1-.77*lump));
    const m=T.MathUtils.smoothstep(y+lump*1.9,.34,.64);
    const light=.82+.18*y;
    colors.push((.165+.011*m)*light,(.185+.078*m)*light,(.237-.19*m)*light);
  }
  paint(geo,'color',3,colors);
  geo.computeVertexNormals();
  return geo;
}

export function forestGrove(c,root,u,random){
  const {mill,galleries}=forestSites(c);
  const fir=frondMaterial(false,true),leaves=fir.onBeforeCompile;
  fir.customProgramCacheKey=()=>'skog-canopy';
  fir.onBeforeCompile=s=>{
    leaves(s);
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(vMapUv.y<.25){
        float needle=dot(diffuseColor.rgb,vec3(.17,.67,.16));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.81,.88)*needle,.56)+vec3(.005,.014,.008);
      }
      if(vMapUv.y>.75)diffuseColor.rgb*=vec3(1.69,1.14,.96);
      if(vMapUv.x<.25&&vMapUv.y>.25&&vMapUv.y<.5){
        if(vColor.r>vColor.g*1.47)diffuseColor.rgb=vec3(1.45,.56,.083)*diffuseColor.g*5.;
      }`);
  };
  const pale=fir.clone();pale.customProgramCacheKey=()=>'skog-birch';
  pale.onBeforeCompile=s=>{
    firCompile(s);
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      if(vMapUv.y>.75){
        float scar=sin(vMapUv.y*425.+3.*sin(vMapUv.x*48.));
        diffuseColor=vec4(vec3(.91,.88,.82)*(1.-.71*smoothstep(.86,.93,scar)),1.);
      }`);
  };
  const firCompile=fir.onBeforeCompile;
  const bark=new T.MeshLambertMaterial({vertexColors:true});
  const types={
    spruce:[swedishSpruce(),fir],birch:[birch(),pale],
    moss:[moss(),bark],shrub:[swedishFern(),fir],flower:[woodlandFloor(true),fir],
    grass:meadow(u,random)
  };
  const item=new T.Object3D(),color=new T.Color(),groups=[];
  // Each sector shares a small number of draws and immutable buffers.
  // Distant trees have no individual skeletons or simulation tasks.
  for(let from=0;from<c.length;from+=72){
    const to=Math.min(c.length,from+72),lists={};
    function place(type,p,size,height,tint,anchor){
      item.position.set(p.x,p.y,p.z);
      item.rotation.set(0,random()*tau,0);
      item.scale.set(size,height,size);
      item.updateMatrix();
      (lists[type]??=[]).push({matrix:item.matrix.clone(),tint,anchor});
    }
    function position(m,x,min){
      const s=forestSection(c,m),g=forestGround(s,x);
      if(g.edge<min||s.lake> -7||m<37||m>c.length-32)return;
      if(m>mill.from-14&&m<mill.to+4&&x>0&&x<21)return;
      if(galleries.some(b=>m>b.from-5&&m<b.to+5&&Math.abs(x)<s.half+3.7))return;
      const p=c.at(m/c.length,x);
      p.y+=g.height;
      return p;
    }
    const spacing=c.config.sweden==='mill'?2.88:3.44;
    for(let side of [-1,1]){
      for(let m=from;m<to;m+=spacing*(.68+.78*random())){
        const w=c.widthAt(m/c.length)*.5;
        for(const depth of [1.8+random()*4.6,7+random()*5,13+random()*9,24+random()*12,40+random()*14]){
          if(depth<6&&Math.sin(m*.095+side)>.51&&random()<.7)continue;
          const x=side*(w+depth),p=position(m,x,1.42);
          if(!p)continue;
          if(depth>15){
            // Do not plant distant ranks in a neighbouring switchback.
            const near=root.userData.rallyAt(p.x,p.z);
            if(near.d<depth-3||near.height< -1)continue;
            p.y=near.height-.37;
          }
          const isBirch=random()<.22+.17*Math.sin(m*.04);
          const size=(1.06+random()*.72)*(depth<5?.88:1);
          const height=(1.08+random()*.91)*(depth>19?1.25:1);
          const tone=isBirch?0xced996:[0x84aaa5,0x99c0bb,0x669ca5,0xa7c6af][Math.floor(random()*4)];
          const a=depth<21?rallyAnchor('tree',p.x,p.y,p.z,size*(isBirch?.17:.26),height*6.5):null;
          place(isBirch?'birch':'spruce',p,size,height,tone,a);
        }
      }
      for(let m=from;m<to;m+=.245+.32*random()){
        const section=forestSection(c,m),w=section.half;
        const x=side*(w+.68+random()**2*3.9),p=position(m,x,.42);
        if(!p)continue;
        const h=.86+random()*.8+.18*Math.sin(m*2);
        place('grass',p,.84+random()*.5,h,random()<.55?0xe4e89f:0xaace8d);
        if(random()<.31){
          const flowers=random()<.46,d=.46+random()*.63;
          place(flowers?'flower':'shrub',p,d,d,flowers?0xfffcef:random()<.18?0xffa456:0xa2cf89,
            rallyAnchor('plant',p.x,p.y,p.z,.35,.6));
        }
        if(random()<.13){
          const q=position(m,x+side*(1.65+4*random()),1.7);
          if(!q)continue;
          const r=.36+random()**2*1.56;
          place('moss',q,r,r*.98,0xe1e1ee,rallyAnchor('rock',q.x,q.y,q.z,r*.93,r));
        }
      }
    }
    const batch=[];
    for(const [kind,list] of Object.entries(lists)){
      const mesh=new T.InstancedMesh(...types[kind],list.length);
      mesh.name='skog-'+kind;
      mesh.castShadow=kind==='spruce'||kind==='birch'||kind==='moss';
      mesh.receiveShadow=true;
      for(let i=0;i<list.length;i++){
        mesh.setMatrixAt(i,list[i].matrix);mesh.setColorAt(i,color.set(list[i].tint));
        bindRallyPiece(mesh,i,list[i].anchor);
      }
      mesh.computeBoundingSphere();
      root.add(mesh);batch.push(mesh);
    }
    groups.push({focus:c.at((from+to)*.5/c.length),batch});
  }
  return pose=>{
    for(const {focus,batch} of groups){
      const d=(pose.x-focus.x)**2+(pose.z-focus.z)**2;
      for(const mesh of batch){
        const limit=mesh.name==='skog-grass'?98:mesh.castShadow?210:122;
        mesh.visible=d<limit*limit;
      }
    }
  };
}
