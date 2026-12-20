import * as T from 'three';
import {woodlandTree,frondMaterial,swedishSpruce,swedishFern} from './biome-foliage.js';
import {meadow} from './sweden-grove.js';
import {bindRallyPiece,rallyAnchor} from './rally-anchors.js';
import {fujiSites,fujiSection} from './fuji-stage.js';

// Keep the stems and the relief of the leaf clusters in the same draw.
// A tree's colour comes from the instance, its dark bark is independent.
function deciduous(autumn){
  const mat=frondMaterial(false,true),compile=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>autumn?'fuji-acer':'fuji-sakura';
  mat.onBeforeCompile=s=>{
    compile(s);
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      if(vMapUv.y<.75){
        float leaf=texture2D(map,vMapUv).g;
        float value=smoothstep(.036,.65,leaf);
        vec3 light=${autumn?'vec3(1.,.22,.018)':'vec3(1.,.82,.79)'};
        diffuseColor.rgb=mix(vColor.rgb,light,.26*value)*(.65+value*.79);
      }else{
        float scar=texture2D(map,vMapUv).r;
        diffuseColor.rgb=vec3(.098,.048,.045)*(.38+2.6*scar);
      }
    `);
  };
  return [woodlandTree(false),mat];
}

export function plantFuji(c,root,u,rand){
  const lake=c.config.japan==='lake',fall=c.config.japan==='pass',sites=fujiSites(c);
  const green=frondMaterial(false,true);
  const types={cedar:[swedishSpruce(),green],crown:deciduous(!lake),
    fern:[swedishFern(),green],grass:meadow(u,rand)};
  const colors=lake?[0xfa82aa,0xffb4c8,0xf591b1,0xffced7]:
    fall?[0xd64019,0x913026,0xe96e1a,0xb52214,0xe9a23b]:[0xb04726,0xbd2d32,0xee8326];
  const groups=[],object=new T.Object3D(),color=new T.Color(),probe=root.userData.rallyAt;
  for(let from=0;from<c.length;from+=78){
    const to=Math.min(c.length,from+78),items={};
    const put=(type,p,size,h,tint,anchor)=>{
      object.position.set(p.x,p.y,p.z);object.scale.set(size,h,size);
      object.rotation.set(0,6.283*rand(),0);object.updateMatrix();
      (items[type]??=[]).push([object.matrix.clone(),tint,anchor]);
    };
    for(const side of [-1,1]){
      for(let m=from;m<to;m+=2.55+rand()*2.2){
        const sec=fujiSection(c,m),start=m<43||m>c.length-44;
        if((sec.shore>.01&&side>0)||Math.abs(m-sites.estacion-79)<6)continue;
        if(lake&&side===1&&m>sites.santuario-6&&m<sites.santuario+63)continue;
        for(const depth of [2.05+rand()*3.7,7+rand()*6,15+rand()*6,22+rand()*11,36+rand()*13]){
          if((start&&depth<12)||(sec.village>.05&&depth<15))continue;
          if(lake&&depth<7&&m<sites.santuario&&side===-1&&rand()<.22)continue;
          const x=side*(sec.half+depth),p=c.at(m/c.length,x);
          const sample=probe(p.x,p.z);
          if(sample.d<Math.max(1.68,depth-3)||sample.height<-.65)continue;
          if(!lake&&!fall&&depth>12&&Math.abs(p.z-144)<5)continue;
          p.y=sample.height-(depth>22?.35:.08);
          const crown=rand()<(depth<7?(lake?.91:fall?.73:.36):depth<18?.4:.13);
          const size=(.97+rand()*.49)*(crown?1.12:1);
          const h=crown?.89+rand()*.45:(1.17+rand()*.83)*(depth<6?.78:1);
          const tint=crown?colors[Math.floor(rand()*colors.length)]:rand()<.5?0x619a9b:0x9fccbc;
          const a=depth<19?rallyAnchor('tree',p.x,p.y,p.z,.27*size,h*6.2):null;
          put(crown?'crown':'cedar',p,size,h,tint,a);
        }
      }
      for(let m=from;m<to;m+=.34+rand()*.45){
        const sec=fujiSection(c,m);
        if(sec.village>.03||sec.shore>.07&&side>0||m<26||m>c.length-22)continue;
        const p=c.at(m/c.length,side*(sec.half+.75+rand()**2*3.6));
        p.y=probe.contactHeight(p.x,p.z);
        const shrub=rand()<.24;
        put(shrub?'fern':'grass',p,1.2,.77+rand()*.74,shrub&&fall?0xff7134:0xbbdd87,
          shrub?rallyAnchor('plant',p.x,p.y,p.z,.4,.6):null);
      }
    }
    const centre=c.at((from+to)*.5/c.length);
    for(const [kind,list] of Object.entries(items)){
      const mesh=new T.InstancedMesh(...types[kind],list.length);
      mesh.name='fuji-'+kind;mesh.castShadow=kind==='cedar'||kind==='crown';
      mesh.receiveShadow=true;
      list.forEach(([mat,tint,a],i)=>{
        mesh.setMatrixAt(i,mat);mesh.setColorAt(i,color.set(tint));bindRallyPiece(mesh,i,a);
      });
      mesh.computeBoundingSphere();
      root.add(mesh);groups.push({mesh,centre,d:mesh.castShadow?(fall?163:190):96});
    }
  }
  return pose=>{
    for(const {mesh,centre,d} of groups)
      mesh.visible=(pose.x-centre.x)**2+(pose.z-centre.z)**2<d*d;
  };
}

// Camera-local lattice, anchored in world space. Petals near the back axle
// rise and fan out as the vehicle passes, then settle back into the wind.
export function leafSwirl(u,random,fall){
  const g=new T.BufferGeometry(),data=[];
  for(let i=0;i<660;i++)data.push(random()*35,random()*9,random()*35);
  g.setAttribute('position',new T.Float32BufferAttribute(data,3));
  u.petalTravel={value:new T.Vector3()};
  const material=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float skogTime;
      uniform vec3 skogFocus,petalTravel;
      varying vec2 tilt;
      varying float light;
      void main(){
        float seed=position.y*7.14+position.x;
        float t=skogTime,phase=2.25*t+seed;
        vec2 wrap=vec2(35.);
        vec2 d=mod(position.xz-skogFocus.xz+vec2(.84*t+sin(phase)*.38,.31*t)+.5*wrap,wrap)-.5*wrap;
        float dy=mod(position.y-.97*t,9.);
        float tail=-dot(d,petalTravel.xy);
        vec2 right=vec2(petalTravel.y,-petalTravel.x);
        float across=dot(d,right);
        float wake=petalTravel.z*smoothstep(0.,2.,tail)*(1.-smoothstep(4.,10.,tail))*
          (1.-smoothstep(1.,3.,abs(across)));
        dy+=wake*(1.6+.9*sin(seed+tail));
        d+=wake*right*sign(across)*1.5;
        vec3 p=skogFocus+vec3(d.x,dy-.24,d.y);
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(${fall?'139.':'125.'}/max(1.,-view.z),${fall?'1.8,15.':'2.2,18.'});
        tilt=vec2(sin(phase),cos(phase));
        light=(.72+.23*sin(seed))*(1.-smoothstep(12.,17.5,length(d)))*smoothstep(0.,.55,dy)*(1.-smoothstep(7.,9.,dy));
      }`,
    fragmentShader:`
      varying vec2 tilt;
      varying float light;
      void main(){
        vec2 xy=gl_PointCoord-.5;
        float x=dot(tilt,xy),y=dot(vec2(-tilt.y,tilt.x),xy);
        float edge=length(vec2(x*1.28,y*(1.9+.63*tilt.x)));
        gl_FragColor=vec4(${fall?'1.,.27,.042':'1.,.76,.84'},light*(1.-smoothstep(.31,.51,edge)));
      }`
  });
  const petals=new T.Points(g,material);
  petals.name='fuji-petals';petals.frustumCulled=false;
  return petals;
}
