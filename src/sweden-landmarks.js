import * as T from 'three';
import {markPlayerOccluder} from './local-occlusion.js';
import {bindRallyPiece,rallyAnchor} from './rally-anchors.js';
import {forestSites,forkOffset} from './sweden-stage.js';
import {SEA} from './rally-water.js';

// One batch per shape per landmark. Positions are specified in the local
// road frame (longitudinal metre, cross-track metre, height above the bed).
function iceFloe(){
  const outline=new T.Shape();
  outline.moveTo(-.54,-.18);
  for(const [x,z] of [[-.35,-.5],[.31,-.42],[.49,-.29],[.44,.24],[.13,.52],[-.46,.25]])
    outline.lineTo(x,z);
  const g=new T.ExtrudeGeometry(outline,{depth:1,bevelEnabled:false});
  return g.translate(0,0,-.5).rotateX(-Math.PI/2);
}

export function kit(c,root,name,cut=false){
  const part=new T.Object3D(),groups=new Map();
  const paint=new T.MeshLambertMaterial();
  const lit=new T.MeshBasicMaterial({toneMapped:false});
  // Buildings and machinery need a rigid local frame even on curved roads.
  let basis;
  function frame(m,x,turn=0,y=0){
    if(m==null){basis=null;return;}
    const p=c.at(m/c.length,x);
    const heading=p.heading+turn;
    basis={m,x,p,y,heading,cos:Math.cos(heading),sin:Math.sin(heading)};
  }
  function at(m,x){
    if(!basis)return c.at(m/c.length,x);
    const {p,y,heading,cos,sin}=basis,dx=x-basis.x,dz=m-basis.m;
    return {x:p.x+dx*cos+dz*sin,z:p.z-dx*sin+dz*cos,y:p.y+y,heading};
  }
  function put(type,m,x,y,w,h,d,color,roll=0,pitch=0,turn=0,anchor=null){
    const p=at(m,x);
    part.position.set(p.x,p.y+y,p.z);
    part.rotation.set(pitch,p.heading+turn,roll,'YXZ');
    part.scale.set(w,h,d);part.updateMatrix();
    if(!groups.has(type))groups.set(type,[]);
    if(anchor)Object.assign(anchor,{x:p.x,y:p.y,z:p.z});
    groups.get(type).push([part.matrix.clone(),color,anchor]);
  }
  const box=(...args)=>put('box',...args),glow=(...args)=>put('glow',...args),rod=(...args)=>put('rod',...args);
  function done(){
    const tint=new T.Color();
    for(const [type,list] of groups){
      const geometry=type==='ice'?iceFloe():type==='rod'?new T.CylinderGeometry(.5,.5,1,12):new T.BoxGeometry();
      const mesh=new T.InstancedMesh(geometry,type==='glow'?lit:paint,list.length);
      mesh.castShadow=mesh.receiveShadow=type!=='glow';
      mesh.name=name+'-'+type;
      list.forEach(([matrix,color,a],i)=>{
        mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint.set(color));bindRallyPiece(mesh,i,a);
      });
      if(cut)markPlayerOccluder(mesh);
      root.add(mesh);
    }
  }
  return {box,rod,glow,at,frame,put,done};
}

function workshop(b,m,x,k){
  const {box,glow}=b,red=0x9c2d30,cream=0xffe2b9,roof=0x454656;
  b.frame(m,x);
  // Red timber siding, sandstone plinth, folded sheet roof and lit mullions.
  box(m,x,1.56*k,5*k,4.8*k,8*k,red);
  box(m,x,.08*k,5.16*k,1.04*k,8.12*k,0x584d48);
  for(const sign of [-1,1]){
    box(m,x+sign*1.34*k,4.54*k,k*3.14,.21*k,8.72*k,roof,-sign*.47);
    for(let j=-4;j<=4;j++)
      box(m+j*k,x+sign*1.34*k,4.66*k,k*3.14,.068*k,.064*k,0x72717a,-sign*.47);
    box(m,x+sign*2.69*k,3.85*k,.11*k,.23*k,8.7*k,cream);
    for(const end of [-1,1])box(m+end*3.97*k,x+sign*2.48*k,2*k,.18*k,3.92*k,.2*k,cream);
  }
  for(let j=0;j<8;j++)box(m,x,(3.98+j*.15)*k,(4.96-.58*j)*k,.17*k,7.97*k,red);
  for(let j=-16;j<=16;j++)box(m+j*.24*k,x-2.5*k,2.17*k,.075*k,3.1*k,.032*k,0x772424);
  for(const j of [-2.62,2.62]){
    box(m+j*k,x-2.58*k,2.56*k,.19*k,1.52*k,1.32*k,cream);
    for(let z=-1;z<=1;z++)for(const y of [-1,1])
      glow(m+(j+.37*z)*k,x-2.7*k,(2.56+.31*y)*k,.075*k,.56*k,.32*k,0xffc06a);
  }
  box(m,x-2.55*k,1.61*k,.23*k,3.26*k,2.26*k,cream);
  box(m,x-2.61*k,1.5*k,.28*k,3.06*k,2.01*k,0x55252b);
  for(let j=0;j<3;j++)box(m,x-(2.95+.26*j)*k,(.48-.18*j)*k,.39*k,.2*k,2.4*k,0xab7343);
  glow(m,x-2.73*k,3.58*k,.31*k,.21*k,.67*k,0xffc678);
  box(m-.9*k,x+1.46*k,5.21*k,.67*k,2.16*k,.77*k,0x653e38);
  // Gable facing approaching drivers, with a loft and a loading door.
  const face=m-4.06*k;
  for(let i=-8;i<=8;i++)box(face,x+i*.26*k,2.22*k,.044*k,3.26*k,.065*k,0x7e2829);
  for(const sign of [-1,1]){
    box(face-.05*k,x+sign*1.34*k,4.53*k,k*3.14,.17*k,.14*k,cream,-sign*.47);
    box(face-.09*k,x+sign*1.03*k,1.48*k,.17*k,2.99*k,.14*k,cream);
  }
  box(face-.11*k,x,2.99*k,2.24*k,.18*k,.18*k,cream);
  box(face-.01*k,x,1.49*k,1.96*k,2.92*k,.15*k,0x602329);
  box(face-.13*k,x,1.48*k,.075*k,2.98*k,.14*k,0xb5684c);
  box(face-.04*k,x,3.87*k,1.02*k,1.01*k,.11*k,0xffdc9a);
  for(const a of [-1,1])for(const b of [-1,1])
    glow(face-.13*k,x+a*.21*k,(3.87+b*.21)*k,.35*k,.35*k,.055*k,0xffb151);
  b.frame();
}

function lanterns(c,root,site){
  const N=64,falloff=new Uint8Array(N*N*4);
  for(let i=0;i<N*N;i++){
    const x=(i%N+.5)/N*2-1,y=(Math.floor(i/N)+.5)/N*2-1;
    const t=Math.max(0,1-Math.hypot(x,y))**3;
    falloff.set([255,255,255,Math.round(240*t)],4*i);
  }
  const soft=new T.DataTexture(falloff,N,N);
  soft.magFilter=T.LinearFilter;soft.needsUpdate=true;
  const material=new T.SpriteMaterial({map:soft,blending:T.AdditiveBlending,transparent:true,opacity:.73,
    depthWrite:false,color:0xffae46,fog:true});
  material.addEventListener('dispose',()=>soft.dispose());
  const mid=(site.from+site.to)*.5;
  for(const [m,x,y,r] of [[mid-12,6.4,5.2,5],[mid,6.4,5.2,6],[mid+12,6.4,5.2,5],[mid+24,6.4,5.2,5],
    [mid-2,9.65,4.51,5.4],[mid+5.8,9.65,4.51,5.4]]){
    const sprite=new T.Sprite(material),p=c.at(m/c.length,x);
    sprite.position.set(p.x,p.y+y,p.z);
    sprite.scale.set(r,r,1);sprite.name='skog-lamplight';root.add(sprite);
  }
}

function sawmill(c,root,site){
  const b=kit(c,root,'skog-mill'),{box,rod,glow}=b;
  const mid=(site.from+site.to)*.5;
  workshop(b,mid+2,13.7,1.49);
  lanterns(c,root,site);
  for(const base of [mid-13,mid-3,mid+9]){
    const w=c.widthAt(base/c.length)*.5;
    b.frame(base,w+2);
    const slope=Math.atan(c.at(base/c.length).grade);
    for(let tier=0;tier<4;tier++)for(let i=0;i<6-tier;i++){
      const x=w+1.68+(i+tier*.5)*.56,y=.31+tier*.48;
      const length=7.42+.38*Math.sin(i+tier*7);
      rod(base,x,y,.55,length,.55,[0x663728,0x7c4628,0x5d3822][(tier+i)%3],0,Math.PI*.5-slope,0,
        i===0&&tier===0?rallyAnchor('rock',0,0,0,1.04,1.74):null);
      for(const s of [-1,1]){
        const end=s*length*.5;
        rod(base+end*Math.cos(slope),x,y+end*Math.sin(slope),.495,.076,.495,0xffcc7a,0,Math.PI*.5-slope);
      }
    }
    b.frame();
  }
  // Small articulated wheel loader.
  const m=mid+18,x=11.6;
  b.frame(m,x,1.11,.025);
  box(m,x,1.14,2.25,1.14,4.8,0xeaa532);
  box(m+.9,x,1.88,2.13,.56,2.55,0xffc249);
  box(m-.35,x,2.58,1.98,1.73,1.8,0x243848);
  box(m-.35,x,3.48,2.24,.16,2.03,0xffc249);
  for(const sign of [-1,1]){
    box(m-.35,x+sign*.96,2.61,.1,1.79,.19,0xffb931);
    box(m-2.4,x+sign*.78,1.2,.28,.38,2.85,0x49404a,0,-.36);
    for(const dz of [-1.5,1.55]){
      rod(m+dz,x+sign*1.18,.91,1.75,.72,1.75,0x26212a,Math.PI*.5);
      rod(m+dz,x+sign*1.56,.91,.96,.084,.96,0xe4a535,Math.PI*.5);
    }
  }
  box(m-3.9,x,.53,3.32,.16,1.18,0x45434a);
  box(m-3.43,x,1.02,3.32,.98,.16,0x4d4d54,0,.15);
  rod(m+1.33,x-.86,2.67,.15,1.31,.15,0x383840);
  for(const s of [-1,1]){
    glow(m-1.31,x+s*.71,3.39,.43,.16,.1,0xffde8a);
    box(m+.34,x+s*.97,2.57,.11,1.74,.11,0xfec039);
    box(m-1.16,x+s*.97,2.57,.11,1.74,.11,0xfec039);
    box(m-3.97,x+s*1.61,.87,.15,.74,1.09,0x383944,0,0);
  }
  b.frame();
  for(let j=-1;j<=2;j++){
    const z=mid+12*j,side=6.72;
    rod(z,side,2.53,.113,5.3,.113,0x353541);
    box(z,side,5.26,.36,.56,1.09,0x332d2b);
    glow(z,side-.21,5.22,.08,.36,.91,0xffc871);
  }
  // Two marshals in waterproof overalls under a yellow umbrella.
  const post=mid-7,s=-c.widthAt(post/c.length)*.5-1.27;
  rod(post,s,1.34,.043,2.5,.043,0x292634);
  for(let i=0;i<6;i++)rod(post,s,2.19+.076*i,2.58-.37*i,.095,2.58-.37*i,0xe8ae29);
  for(const sign of [-1,1]){
    const t=post+sign*.72;
    for(const d of [-.12,.12]){
      box(t+d,s,.45,.17,.78,.16,0x173151);
      box(t+d,s-.09,.13,.21,.18,.32,0x21212a);
      rod(t+d*2,s,1.16,.135,.57,.135,0x145377);
    }
    rod(t,s,1.13,.54,.65,.54,0xebb531);
    rod(t,s,1,.56,.076,.56,0xffefb8);
    rod(t,s,1.61,.37,.33,.37,0xba7452);
    rod(t,s,1.82,.46,.17,.46,0xffbd33);
  }
  b.done();
}

function galleries(c,root,sites){
  for(const site of sites){
    const {box,glow,done}=kit(c,root,'skog-arcade',true);
    const count=Math.ceil((site.to-site.from)/4.7),step=(site.to-site.from)/count,s=site.side;
    for(let j=0;j<count;j++){
      const m=site.from+step*(j+.5),half=c.widthAt(m/c.length)*.5;
      const k=.5+.5*Math.cos(j*.55),reach=half*(1.32+.45*k);
      const high=5.8+k*.91,angle=s*(.095+.09*k);
      const peg=s*(half+1.51);
      const foot=rallyAnchor('rock',0,0,0,.89,high);
      box(m,peg,1.05,1.4,2.18,1.43,0x87837b,0,0,0,foot);
      box(m,peg+s*.43,high*.5,.68,high+.35,.72,0x363b47,-s*.17,j%2?.2:-.2);
      box(m,peg-s*.79,high-1.45,.51,3.25,.49,0xb17242,-s*.95);
      const center=peg+s*(1-reach*.5);
      box(m,center,high-.27,reach,.55,.49,0xdca96a,angle);
      box(m,center,high,reach+.4,.17,step*.82,0x334853,angle);
      for(const side of [-1,1]){
        const x=center+s*side*(reach*.5-.1),y=high+side*reach*.5*Math.sin(Math.abs(angle));
        box(m,x,y,.24,.39,step*1.16,0xb2c6c9);
        glow(m,x,y-.14,.29,.068,step*1.04,side===1?0xffc061:0x99faff);
      }
      for(const rib of [-1,1])box(m+rib*step*.29,center,high+.147,reach,.1,.09,0x54818b,angle);
    }
    done();
  }
}

// The thaw leaves fractured white veins near the bank and floating shelves
// in the deep channel. SEA is shared with the out-of-road sinking solver.
function lake(c,root,site,u,random){
  if(site.from<0)return;
  const m=(site.from+site.to)*.5,w=c.widthAt(m/c.length)*.5;
  const b=kit(c,root,'skog-deck'),{box,rod}=b;
  const g=new T.PlaneGeometry(232,site.to-site.from+18);
  g.rotateX(-Math.PI/2);
  const p=c.at(m/c.length);
  const mat=new T.MeshPhongMaterial({color:0x287f8a,shininess:58,specular:0x519dba});
  mat.customProgramCacheKey=()=>'skog-thaw';
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u);
    s.vertexShader='varying vec2 lakeUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      lakeUV=position.xz;
    `);
    s.fragmentShader='varying vec2 lakeUV;uniform float skogTime;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      vec2 uvLake=lakeUV*.137+.032*sin(lakeUV.yx*1.69)+.012*sin(lakeUV*4.61);
      vec2 cell=floor(uvLake);
      float d1=8.,d2=8.;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 n=cell+vec2(float(i),float(j));
        vec2 site=n+.5+.39*sin(vec2(dot(n,vec2(42.,21.)),dot(n,vec2(15.,37.))));
        float d=length(uvLake-site);
        d2=min(d2,max(d1,d));d1=min(d1,d);
      }
      float wave=sin(lakeUV.x*3.+lakeUV.y*7.+skogTime*1.9+sin(lakeUV.y*2.+lakeUV.x*.9)*6.);
      float frosty=smoothstep(7.,18.,abs(lakeUV.x)+3.*sin(lakeUV.y*.42)+d1*4.);
      float crack=1.-smoothstep(.003,.014,abs(d1-d2+.003*wave));
      diffuseColor.rgb=mix(vec3(.008,.128,.196),vec3(.175,.49,.55),.12+.8*frosty+.19*d1);
      diffuseColor.rgb+=vec3(.52,.7,.8)*crack*(.19+.71*frosty)+.004*wave;
    `);
  };
  const water=new T.Mesh(g,mat);
  water.position.set(p.x,SEA,p.z);water.rotation.y=p.heading;water.name='skog-thaw';water.receiveShadow=true;root.add(water);
  for(const side of [-1,1]){
    box(m,side*(w+.015),-.01,.21,.36,site.to-site.from,0x996236);
    box(m,side*(w-.185),-.04,.084,.128,site.to-site.from,0x543929);
    for(let z=site.from;z<site.to;z+=4.4){
      box(z,side*(w+.05),-.78,.24,2.29,.28,0x704127);
      box(z,side*(w+.05),.38,.27,.055,.29,0xd6a76c);
    }
    for(let j=0;j<27;j++){
      const r=.34+random()**2*2.7;
      const x=side*(w+1.17*r+random()**1.53*22),z=m+(random()-.5)*75;
      b.put('ice',z,x,SEA+.024,1.45*r,.18,1.08*r,0xcdeaff,.034,.025,x);
      if(j%3===0)b.put('ice',z+r*.89,x+.37,SEA+.012,.43*r,.14,.25*r,0xddeffa,0,.04,z);
    }
  }
  for(let i=0;i<60;i++){
    const z=(i%2===0?site.from:site.to)+(random()-.5)*3,x=(random()<.5?1:-1)*(w+1+random()*11);
    const h=.54+random();
    rod(z,x,SEA+h*.5,.067,h,.067,0x5c6c32,.14*Math.sin(i));
    rod(z,x,SEA+h,.101,.32,.101,0x965029);
  }
  const shed=site.to-13;
  box(shed,-w-5,-.43,7.24,.32,8.16,0x98693d);
  for(let j=-10;j<=10;j++)box(shed+.375*j,-w-5,-.24,7.36,.1,.357,0xd4a868);
  for(const side of [-1,1])for(const end of [-1,1]){
    const x=-w-5+side*3.43,z=shed+end*3.86;
    rod(z,x,-.59,.27,1.61,.27,0x64442c);
    rod(z,x,.22,.29,.066,.29,0xc78e55);
  }
  for(const side of [-1,1])box(shed-2.3+side*.79,-w-.94,-.10,1.92,.14,.12,0x613e25,0,0,.05);
  box(shed-2.3,-w-.94,-.16,1.88,.14,1.76,0xb88051,0,0,.05);
  workshop(b,shed,-w-4.4,.77);
  b.done();
}

export function forestLandmarks(c,root,u,rand){
  const sites=forestSites(c);
  lake(c,root,sites.lake,u,rand);
  sawmill(c,root,sites.mill);
  galleries(c,root,sites.galleries);
  const {box,glow,done}=kit(c,root,'skog-markings');
  for(const f of sites.forks){
    const m=f.from+.32*(f.to-f.from),x=forkOffset(f,m)*.5;
    box(m,x,.88,.14,1.84,.15,0x423b38);
    box(m,x,1.77,2.23,1.03,.12,0x183d49);
    for(const side of [-1,1]){
      glow(m-.074,x+side*.48,1.78,.11,.78,.04,0xe7ffec,-.73*side);
      glow(m-.074,x+side*.71,2.01,.4,.10,.04,0xe7ffec);
      glow(m-.074,x+side*.86,1.85,.1,.39,.04,0xe7ffec);
    }
  }
  for(let m=53;m<c.length-32;m+=21.6){
    if(m>=sites.lake.from-3&&m<=sites.lake.to+3||sites.forks.some(f=>m>=f.from&&m<=f.to))continue;
    for(const side of [-1,1]){
      const x=side*(c.widthAt(m/c.length)*.5+.83);
      box(m,x,.48,.135,1.13,.125,0xd4d9ca);
      box(m,x,.92,.15,.29,.136,0x282b33);
      glow(m-.077,x,.935,.098,.073,.04,side>0?0xffde8e:0xff8759);
    }
  }
  done();
}
