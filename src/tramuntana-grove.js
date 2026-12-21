import * as T from 'three';
import {frondMaterial,islandFoliage,woodlandTree,broadleafGeometry} from './biome-foliage.js';
import {rallyAnchor} from './rally-anchors.js';

const tau=Math.PI*2;
const umber=[0xc46131,0xde8735,0xc56523,0xd29a39,0xa95b30,0xd69c3b];
const sage=[0x738159,0x9aab7b,0x657952,0x829161,0x889774];
const silver=[0x97a389,0x7e8d7a,0xa6ad94,0x899c87];
const pick=(list,rand)=>list[Math.floor(rand()*list.length)];

// Reuse the game's botanical atlas. Tint only leaves, keeping the bare
// wood distinct on ochre planes, silver olives and the evergreen skyline.
function plantMaterial(u){
  const mat=frondMaterial(false,true),before=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>'tramuntana-grove';
  mat.onBeforeCompile=s=>{
    before(s);
    s.uniforms.isWind=u.isWind;s.uniforms.skogTime=u.skogTime;
    s.vertexShader='uniform vec2 isWind;uniform float skogTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float wave=sin(skogTime*1.81+instanceMatrix[3].z*.27)+.31*sin(skogTime*4.+position.x);
      transformed.xz+=isWind*wave*.00042*pow(max(position.y,0.),1.61);
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float bark=diffuseColor.r;
      if(vMapUv.y<.25)diffuseColor.rgb=vec3(.27+1.43*diffuseColor.g);
    `).replace('#include <color_fragment>',`
      #include <color_fragment>
      if(vMapUv.y>.75&&vMapUv.x<.25)
        diffuseColor.rgb=vec3(.18,.114,.074)*(.46+2.28*bark);
    `);
  };
  return mat;
}

// The pollarded crowns are separate from the framework of branches.
// A few bare planes still show the radial forks above the village.
function treeModel(olive,bare){
  const pos=[],norm=[],uv=[],color=[],idx=[];
  function vertex(p,n,u,v,light){
    pos.push(...p);norm.push(...n);uv.push(u,v);color.push(light,light,light);
  }
  function branch(a,b,r1,r2,n=4){
    const dir=new T.Vector3().subVectors(b,a).normalize();
    const x=new T.Vector3(0,0,1).cross(dir).normalize();
    const z=dir.clone().cross(x);
    for(let i=0;i<=n;i++){
      const k=pos.length/3,t=tau*i/n;
      const normal=x.clone().multiplyScalar(Math.cos(t)).addScaledVector(z,Math.sin(t));
      vertex(a.clone().addScaledVector(normal,r1),normal,.02+.21*i/n,.76,.72);
      vertex(b.clone().addScaledVector(normal,r2),normal,.02+.21*i/n,.99,1.1);
      if(i)idx.push(k-2,k,k-1,k-1,k,k+1);
    }
  }
  // Bent, intersecting leaf sprays with skylight-biased normals.
  function crown(center,a,r,h){
    for(let j=0;j<(olive?3:6);j++){
      const t=a+j*2.4,s=Math.sin(t),c=Math.cos(t),lz=j===0?-.51:-.21;
      for(let i=0;i<3;i++){
        const k=pos.length/3,y=h*(i===1?.49:i===0?-.33:-.51),d=r*(lz+i*.58);
        for(const sign of [-1,1]){
          const w=r*.71*sign;
          vertex([center.x+s*d+c*w,center.y+y+.11*j,center.z+c*d-s*w],
            [.32*s+.16*c*sign,.87,.32*c-.16*s*sign],
            .625+.116*sign,.011+.114*i,(.75+.087*j)*(i===1?1.07:.74));
        }
        if(i)idx.push(k-2,k,k-1,k-1,k,k+1);
      }
    }
  }
  const base=new T.Vector3(0,-.75,0),knee=new T.Vector3(olive?.29:-.09,olive?.82:1.84,.14);
  const fork=new T.Vector3(-.1,olive?1.83:3.41,-.05);
  branch(base,knee,olive?.63:.34,olive?.44:.31,olive?5:7);
  branch(knee,fork,olive?.45:.33,olive?.34:.24,olive?5:6);
  if(olive)for(let i=0;i<4;i++){
    branch(new T.Vector3(.87*Math.sin(1.6*i),-.3,.84*Math.cos(i*1.6)),knee,.24,.13,3);
  }
  function end(v,a,r,h){
    return v.clone().add(new T.Vector3(Math.sin(a)*r,h,Math.cos(a)*r));
  }
  for(let i=0;i<6;i++){
    const a=i*2.4,mid=end(fork,a,.92+.33*Math.cos(i),olive?.54+.22*i:1.11+.36*i);
    branch(fork,mid,olive?.255:.155,olive?.148:.091,olive?3:4);
    const tip=end(mid,a+.52,.66+.27*Math.sin(i),olive?.41:.83);
    branch(mid,tip,olive?.157:.094,.068,olive?3:4);
    if(!bare)crown(tip,a,olive?1.84:2.14,olive?1.42:1.77);
    for(const sign of olive?[i%2?1:-1]:[-1,1]){
      const twig=end(tip,a+sign*.92,.73,olive?.36:.96);
      branch(tip,twig,.068,.026,3);
      if(!olive){
        branch(twig,end(twig,a-.6,.45,.74),.032,.011,3);
        branch(twig,end(twig,a+.87,.69,.41),.031,.009,3);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  for(const [field,data,stride] of [['position',pos,3],['normal',norm,3],['color',color,3],['uv',uv,2]])
    geometry.setAttribute(field,new T.Float32BufferAttribute(data,stride));
  geometry.setIndex(idx);geometry.normalizeNormals();return geometry;
}

// A windswept crown for the ridges. The bole and forks use three sides
// and the leaf fans share the near trees' atlas. These silhouettes cost
// under half as many triangles as the rounded broadleaf at the roadside.
function ridgePine(){
  const pos=[],uv=[],norm=[],idx=[],light=[];
  function vertex(p,u,v,n,k){
    pos.push(p.x,p.y,p.z);uv.push(u,v);norm.push(...n);light.push(k,k,k);
  }
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  function branch(a,b,w,h){
    const axis=b.clone().sub(a).normalize();
    const u=v(0,0,1).cross(axis).normalize(),z=axis.clone().cross(u);
    for(let i=0;i<=3;i++){
      const l=pos.length/3,t=tau*i/3;
      const n=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(z,Math.sin(t));
      vertex(a.clone().addScaledVector(n,w),.02+.07*i,.76,n.toArray(),.76);
      vertex(b.clone().addScaledVector(n,h),.02+.07*i,.99,n.toArray(),1.17);
      if(i)idx.push(l-2,l,l+1,l-2,l+1,l-1);
    }
  }
  const fork=v(-.23,2.91,.05);
  branch(v(.36,-3.94,-.31),fork,.39,.21);
  for(let i=0;i<3;i++){
    const a=tau*i/3,r=1.17+.21*i;
    const tip=v(r*Math.sin(a),4.13+.42*i,r*Math.cos(a));
    branch(fork,tip,.18,.081);
    for(let j=0;j<5;j++){
      const l=pos.length/3,t=a+j*2.4+.31;
      const s=Math.sin(t),c=Math.cos(t),w=1.46+.22*Math.cos(j+i);
      const d=1.51+.31*Math.sin(i+t);
      const low=tip.clone().add(v(d*s,-.68+.23*Math.cos(t+i),d*c));
      const top=tip.clone().add(v(-.48*s,1.29+.47*Math.sin(i+t),-.48*c));
      for(const q of [-1,1]){
        const n=[.51*s+.27*c*q,.86,.51*c-.27*s*q];
        const d=v(w*c*q,0,-w*s*q),u=.625+.116*q;
        vertex(low.clone().add(d),u,.24,n,.42+.061*i);
        vertex(top.clone().add(d),u,.01,n,.96+.167*i);
      }
      idx.push(l,l+1,l+2,l+1,l+3,l+2);
    }
  }
  const g=new T.BufferGeometry();
  for(const [key,data,size] of [['position',pos,3],['uv',uv,2],['normal',norm,3],['color',light,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,size));
  g.setIndex(idx);g.normalizeNormals();
  return g;
}

// Wide, trailing sprays of lentisk. The lowest row enters the soil,
// including the downhill side of a cut. Keep the leaf fans on the
// same atlas as the ridge pines and olive trees.
function lentisk(){
  const pos=[],uv=[],norm=[],idx=[],light=[];
  for(let j=0;j<7;j++){
    const a=j*2.4,s=Math.sin(a),c=Math.cos(a),r=.69+.28*Math.cos(1.8*j);
    const w=.52+.21*Math.sin(j*.92),h=.79+.31*Math.sin(j*2.71);
    for(let i=0;i<3;i++){
      const k=pos.length/3,t=i*.5;
      const y=i===2?-.43:h*(1-.51*t);
      const d=r*(i===2?.84:t*1.35-.17);
      const shade=(i===2?.15:i===0?1.43:.83)*(1+.21*Math.sin(j*.93));
      for(const side of [-1,1]){
        pos.push(d*s+side*w*c,y+.072*side,d*c-side*w*s);
        norm.push(.39*s+.23*side*c,.94,.39*c-.23*side*s);
        uv.push(.625+.116*side,.011+.115*i);
        light.push(shade,shade,shade);
      }
      if(i)idx.push(k-2,k,k-1,k-1,k,k+1);
    }
  }
  const g=new T.BufferGeometry();
  for(const [key,data,size] of [['position',pos,3],['uv',uv,2],['normal',norm,3],['color',light,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,size));
  g.setIndex(idx);g.normalizeNormals();
  return g;
}

export function grove(kit,s,rand,u){
  const wind=new T.Vector2();
  const {c,terrain,types}=kit,L=c.length,mat=plantMaterial({isWind:{value:wind},skogTime:u.skogTime});
  types.olivera=[treeModel(true,false),mat];
  types.platan=[treeModel(false,false),mat];
  types.sec=[treeModel(false,true),mat];
  types.palmera=[islandFoliage('palm'),mat];
  types.alzina=[woodlandTree(false),mat];
  types.bosc=[broadleafGeometry(),mat];
  types.pi=[ridgePine(),mat];
  // Extend the distant trunks into the ground on the steep cut side.
  const trunks=types.bosc[0].attributes;
  for(let i=0;i<trunks.position.count;i++)if(trunks.uv.getY(i)>.75&&trunks.position.getY(i)<.1)
    trunks.position.setY(i,-2.24);
  types.brolla=[lentisk(),mat];
  for(let start=20;start<L-24;start+=124){
    const b=kit.batch('arbres',{reach:176}),brush=kit.batch('matoll',{reach:78});
    const end=Math.min(start+124,L-24);
    function plant(m,x,kind,r,h,color){
      const p=c.at(m/L,x),g=terrain(p.x,p.z);
      if(g.d<1.15||g.d<Math.abs(x)-8.2||g.height<-.53)return;
      const low=kind==='brolla',palm=kind==='palmera',olive=kind==='olivera';
      if(g.d>10){
        const next=c.at((m+3)/L),k=Math.sin(next.heading-p.heading)/3;
        if(x*k>(g.d>20?.56:.8))return; // compressed inner skirt of a switchback
      }
      p.y=g.height-(low?.22:Math.min(1.3,.086+g.d*.037));
      // The rendered skirt caps road banking outside 11 m. Farther
      // out the slope also begins to sink towards the next contour.
      if(g.d>10){
        const bank=Math.tan(p.bank)*Math.sign(x);
        p.y-=Math.max(0,Math.abs(x)-11)*Math.max(0,bank);
        p.y-=Math.max(0,Math.abs(x)-31)*.15;
      }
      const baseRadius=(palm?.2:olive?.54:.31)*r;
      const a=!low&&g.d<13?rallyAnchor(palm?'palm':'tree',p.x,p.y,p.z,baseRadius,h*(olive?4.12:6.3)):null;
      (low?brush:b).place(kind,p,r,h,r,color,0,0,rand()*tau,a);
    }
    for(const side of [-1,1]){
      for(let m=start+2+rand()*4;m<end;m+=6.34+rand()*3.19){
        const half=c.widthAt(m/L)*.5;
        const shore=m>s.miramar-21&&m<s.marges-172;
        const town=m<309||m>s.soller-51&&m<s.soller+245;
        const port=m>s.port-39;
        if(m>s.soller+83&&m<s.soller+149)continue;
        if(port){
          if(side===1&&m>s.port+4&&m<L-52)
            plant(m,half+1.91,'palmera',.98+rand()*.22,1.29+rand()*.36,0xf7f3aa);
          continue;
        }
        if(town){
          if(side===-1&&Math.abs(m-s.cartoixa)<20)continue;
          if(rand()<.63)plant(m,side*(half+1.44),rand()<.36?'sec':'platan',.67+.31*rand(),.87+.35*rand(),pick(umber,rand));
          continue;
        }
        if(shore&&side>0)continue;
        const orchard=m>s.marges-179&&m<s.soller-48;
        for(const d of [4.35,9.7,17,24,30]){
          if(orchard&&side>0&&d>=17&&m<s.marges+131)continue;
          if(d<6&&shore||m>s.coll-114&&m<s.port-41&&side>0&&rand()<.61)continue;
          const x=side*(half+d+.47+rand()*1.68),r=.71+rand()*.4;
          const olive=orchard&&d<13||!shore&&d<12&&rand()<.36;
          if(olive)plant(m,x,'olivera',r*1.04,r*.92+.14*rand(),pick(silver,rand));
          else{
            const warm=rand()<(orchard?.12:shore?.09:.4);
            const kind=d<16?'alzina':shore||orchard?'pi':'bosc';
            plant(m,x,kind,r*1.39,r*(1.11+.68*rand()),warm?pick(umber,rand):pick(sage,rand));
          }
        }
      }
      for(let m=start;m<end;m+=1.15+rand()*1.42){
        if(m<311||m>s.soller-53&&m<s.soller+255||m>s.port-41)continue;
        if(side>0&&m>s.miramar&&m<s.marges-165)continue;
        const d=(m>s.marges-186&&m<s.soller-52?3.85:2.34)+rand()**2*2.21;
        plant(m,side*(c.widthAt(m/L)*.5+d),'brolla',.72+rand()*.99,.51+rand()*.69,sage[Math.floor(m)%5]);
      }
    }
    b.done();brush.done();
  }
  return fx=>fx?wind.copy(u.isWind.value):wind.set(0,0);
}
