import * as T from 'three';
import {bindRallyPiece,rallyAnchor} from './rally-anchors.js';
import {icelandSites,icelandSection,icelandWind} from './iceland-stage.js';
import {stoneFootprint} from './rally-boulders.js';
import {SEA} from './rally-water.js';

function stone(ice,moss){
  // Flatten the cut basalt, reserve the rounded upper faces for the moss.
  const g=new T.DodecahedronGeometry(1,moss?1:0),v=g.attributes.position,colors=[];
  const dark=new T.Color(ice?0x397286:0x373443);
  const light=new T.Color(ice?0xe3f4fa:moss?0xa0ab64:0x817c7b);
  const tint=new T.Color();
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
    const upper=y+.16*Math.sin(x*7+z*4)+.08*Math.sin(z*9);
    v.setY(i,ice?y+.28*x:Math.min(y,.61+.07*x+.07*z));
    tint.copy(dark).lerp(light,T.MathUtils.smoothstep(upper,moss?.11:-.91,moss?.36:.87));
    if(moss)tint.multiplyScalar(.87+.13*Math.cos(x*19+z*7));
    colors.push(tint.r,tint.g,tint.b);
  }
  g.computeVertexNormals();
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return g;
}

// Isolated sea stacks have a wider wave-cut base, a stepped shoulder
// and a fractured tip. Reuse the same silhouette at different rotations.
function seaStack(){
  const geo=new T.CylinderGeometry(1,1,1,9,8,false),v=geo.attributes.position;
  for(let i=0;i<v.count;i++){
    const t=v.getY(i)+.5,theta=Math.atan2(v.getX(i),v.getZ(i));
    const r=(1.01-.48*t-.32*t**4)*(.94+.16*Math.cos(theta*4+t*2)+.11*Math.sin(theta*7+t));
    const rim=.06*Math.sin(theta*3+t*5)+.043*Math.cos(theta*8-t*6);
    v.setXYZ(i,r*v.getX(i)+.29*t*t,t-.1+rim,r*v.getZ(i)-.36*t);
  }
  geo.computeVertexNormals();return geo;
}

// Jagged glacial faces with pale snow ledges and deep, blue fractures.
// Their footprint shrinks with height to keep the inside line in sight.
function iceSpire(){
  const geo=new T.CylinderGeometry(.63,1,1,7,6),v=geo.attributes.position,colors=[];
  const c=new T.Color(),deep=new T.Color(0x376272),blue=new T.Color(0xa6dcdd),snow=new T.Color(0xf6ffff);
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),z=v.getZ(i),t=v.getY(i)+.5;
    const wave=Math.sin(2.9*x+z*6.3+t*.65);
    v.setXYZ(i,x+.13*t,t*(.92+.21*x+.12*wave)+.021*Math.cos(t*11.+x),z+.07*wave);
    c.copy(deep).lerp(blue,.71*t+.19+.19*wave).lerp(snow,T.MathUtils.smoothstep(t,.55,.86));
    c.multiplyScalar(.89+.13*Math.sin(4*x+t*12.+2*z)+.25*t*t);
    colors.push(c.r,c.g,c.b);
  }
  geo.computeVertexNormals();geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));return geo;
}

function tussock(){
  const xyz=[];
  for(let i=0;i<11;i++){
    const x=.34*Math.sin(i*14),z=.32*Math.cos(i*2.6);
    xyz.push(x-.052,0,z,x+.052,0,z+.07,x*1.67,.38+.29*Math.sin(i*11.3)+.27,z*1.6);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.computeVertexNormals();return g;
}

function sleeve(){
  const geo=new T.CylinderGeometry(.16,.339,2.64,10,12,true).translate(0,1.32,0);
  const v=geo.attributes.position,colors=[];
  for(let i=0;i<v.count;i++){
    const t=v.getY(i)/2.64;
    const white=(t>.15&&t<.35)||(t>.55&&t<.75);
    colors.push(1,white?.95:.099,white?.86:.016);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return geo;
}

export function islandObjects(c,root,u,random){
  const id=c.config.iceland,night=id==='aurora',lava=id==='lava',sea=id==='arenas';
  const at=root.userData.rallyAt,sites=icelandSites(c);
  const lit=new T.MeshLambertMaterial({flatShading:true});
  const facet=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
  const lamp=new T.MeshBasicMaterial({toneMapped:false});
  const grass=new T.MeshLambertMaterial({side:T.DoubleSide});
  grass.onBeforeCompile=shader=>{
    shader.uniforms.isWind=u.isWind;shader.uniforms.skogTime=u.skogTime;
    shader.vertexShader='uniform vec2 isWind;uniform float skogTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.xz+=isWind*.025*position.y*position.y*(1.+.19*sin(5.*skogTime+instanceMatrix[3].z));
    `);
  };
  const cube=new T.BoxGeometry(1,1,1),hex=new T.CylinderGeometry(.91,1,1,6);
  const types={
    basalt:[hex,lit],stack:[seaStack(),lit],crag:[stone(false,false),facet],moss:[stone(false,true),facet],
    glacier:[stone(true,false),facet],serac:[iceSpire(),facet],tuft:[tussock(),grass],post:[cube,lit],
    reflector:[cube,lamp],steel:[cube,lit],tower:[new T.CylinderGeometry(.72,1,1,12),lit]
  };
  // Face the outside markers towards the approach. Reuse the post and
  // reflector batches so even the triple hairpins add no material passes.
  const markers=[];
  for(const {from,to,spec} of c.layout.sections){
    if(spec.kind!=='curve'||spec.angle<74||spec.radius>45)continue;
    const side=spec.direction==='left'?1:-1;
    const count=spec.angle>=115?3:2;
    for(let i=0;i<count;i++){
      const m=from+(to-from)*(.17+i*.21);
      const p=c.at(m/c.length,-side*(c.widthAt(m/c.length)*.5+1.05));
      p.y=at.contactHeight(p.x,p.z);
      if(p.y>SEA)markers.push({p,m,side});
    }
  }
  const clusters=[],poles=[],obj=new T.Object3D(),color=new T.Color();
  // Draw/cull the verge by track cell, with individual physical anchors
  // only within reach of the car. One collider represents each outcrop.
  for(let from=0;from<c.length;from+=110){
    const to=Math.min(c.length,from+110),items={};
    function put(kind,p,dx,h,dz,tint,anchor=null,yaw=0,tilt=0,roll=0){
      obj.position.set(p.x,p.y,p.z);obj.rotation.set(tilt,yaw,roll,'YXZ');
      obj.scale.set(dx,h,dz);obj.updateMatrix();
      (items[kind]??=[]).push([obj.matrix.clone(),tint,anchor]);
    }
    function post(p,dy,sx,height,sz,color,kind='post'){
      put(kind,{x:p.x,y:p.y+dy,z:p.z},sx,height,sz,color,null,p.heading);
    }
    for(let m=from+1;m<to;m+=1.62+random()*.99){
      const sec=icelandSection(c,m),{half,bay,thermal,span}=sec;
      const grid=m<51||m>c.length-47;
      for(const side of [-1,1]){
        if(bay>.08&&side===1){
          if(night&&bay>.95&&random()<.45){
            const p=c.at(m/c.length,half+8+random()*53);
            if(at(p.x,p.z).height>SEA-.12)continue;
            const r=.58+random()**2*4.72;
            p.y=SEA+.13*r;
            put('glacier',p,r,r*(.48+random()*.58),r*.9,0xe4ffff,null,random()*6);
          }
          continue;
        }
        if(span>.01)continue;
        if(sec.seracs>.06){
          const ripple=.5+.5*Math.sin(.101*m+side*2.73);
          const gap=1.39+ripple*3.48+1.74*random();
          const radius=2.2+random()*1.79;
          const p=c.at(m/c.length,side*(half+gap+radius)),g=at(p.x,p.z);
          if(g.d>gap+radius*.84){
            const height=(6.1+11*ripple+5*random())*sec.seracs;
            const anchor=rallyAnchor('rock',p.x,g.height-1,p.z,radius*.88,height);
            put('serac',{...p,y:g.height-1},radius,height,radius*1.18,0xffffff,anchor,random()*6);
          }
          const b=c.at(m/c.length,side*(half+gap+.38));
          b.y=at.contactHeight(b.x,b.z);
          const r=.58+random()*.62;
          put('glacier',b,r,r,r*1.34,0xc6ecff,rallyAnchor('rock',b.x,b.y,b.z,r,r*.88),m);
          continue;
        }
        const pillars=sea&&side<0&&bay>.1||lava&&Math.sin(m*.037)>.45&&sec.caldera<.06;
        const line=Math.sin(m*.077+side*1.37);
        // Clusters with gaps that open onto the horizon.
        const distance=grid?15+random()*4:pillars?2.95+1.23*(1+line)+1.3*random():2.95+2*(1+line)+3.2*random();
        if(!grid&&random()<.62){
          const p=c.at(m/c.length,side*(half+.43+random()*2.86)),g=at(p.x,p.z);
          if(g.d>.28&&g.height>-.14){
            p.y=g.height;
            if(!sea&&!night&&random()<.65){
              const r=.56+random()*.94;
              put('tuft',p,r,r,r,random()<.5?0xf9b850:0xa4983e);
            }else{
              const size=.09+random()**2*.29;
              put('crag',p,size,size,size,0xa9aaa6,rallyAnchor('rock',p.x,p.y,p.z,size*.84,size*.87),m);
            }
          }
        }
        if(thermal>.03&&random()<.3)continue;
        for(let layer=0;layer<3;layer++){
          if(layer===2&&random()<.69||layer===1&&random()<.39)continue;
          const depth=distance+[0,8+random()*7,21+random()*17][layer];
          const p=c.at(m/c.length,side*(half+depth)),g=at(p.x,p.z);
          if(g.d<depth*.64||g.height<-.39||Math.abs(p.y-g.height)>10)continue;
          p.y=g.height;
          if(pillars&&layer<2){
            const r=1.07+random()*.72,h=(2+random()*3.15+(1+line)*1.86+layer*4)*(sea?1.34:.78);
            const a=rallyAnchor('rock',p.x,p.y,p.z,r*.93,h);
            postPillar(p,h,r,a,random()<.5?0x343443:0x505465);
            if(layer===0&&random()<.73){
              const q=c.at(m/c.length,side*(half+depth-1.46));q.y=at.contactHeight(q.x,q.z);
              postPillar(q,h*.36,r*.78,rallyAnchor('rock',q.x,q.y,q.z,r*.71,h*.36),0x686775);
            }
            continue;
          }
          const size=Math.min(g.d*.85,(layer===2?7.3:layer?3.9:1.12)*(.75+1.55*random()));
          const tall=night&&layer>0;
          if(sec.caldera>.04&&layer>0){
            if(side===-1&&layer===2)continue;
            // Obsidian ridges hide the join between the rim and the valley.
            const r=Math.min(size,depth*.47),slope=side===-1?.66:.42;
            put('crag',p,r,r*(slope+random()*.82),r*1.37,0x797f99,null,random()*6);
            continue;
          }
          const h=size*(.59+random()*.81)*(tall?1.58:1-.4*thermal);
          const kind=tall?'glacier':lava&&sec.caldera<.34&&random()<.85?'moss':'crag';
          p.y+=.13*h;
          const a=layer<2?rallyAnchor('rock',p.x,p.y-.13*h,p.z,size*.84,h*.79):null;
          put(kind,p,size,h,size*(.77+.28*random()),random()<.58?(thermal?0xb2cae8:0xe6e9e7):(thermal?0x819bbf:0xbbc0bb),a,random()*Math.PI*2);
        }
      }
    }
    function postPillar(p,h,r,a,color){
      put('basalt',{...p,y:p.y+h*.5-.5},r,h+1,r,color,a,.16);
      put('basalt',{...p,y:p.y+h},r*.9,.086,r*.9,0x85818a,a,.16);
    }
    for(const {p,m,side} of markers){
      if(m<from||m>=to)continue;
      const yaw=p.heading-side*.61,tilt=.34;
      post(p,.65,.105,1.72,.105,0x595863);
      const center=new T.Vector3(p.x,p.y+1.49,p.z);
      put('reflector',center,1.38,1.51,.09,0x191d25,null,yaw,tilt);
      const frame=obj.quaternion.clone();
      for(const sign of [-1,1]){
        const arm=new T.Vector3(0,.26*sign,-.066).applyQuaternion(frame).add(center);
        put('reflector',arm,.93,.33,.027,0xffc136,null,yaw,tilt,-side*sign*.72);
      }
    }
    for(let m=Math.ceil(Math.max(from,44)/13)*13;m<to&&m<c.length-42;m+=13){
      const section=icelandSection(c,m);
      if(section.span>.01)continue;
      for(const sign of [-1,1]){
        if(markers.some(mark=>-mark.side===sign&&Math.abs(mark.m-m)<1.73))continue;
        const p=c.at(m/c.length,sign*(section.half+.66));
        p.y=at.contactHeight(p.x,p.z);
        const bridgeApproach=lava&&m<=sites.puente&&m>sites.puente-13;
        const sock=sign===(Math.floor(m/91)%2?1:-1)&&(m%91===0||bridgeApproach);
        if(sock){
          post(p,1.96,.089,4,.089,0xc2c2b8);
          poles.push({...p,y:p.y+3.89,m});
        }else{
          post(p,.56,.14,1.22,.14,night?0x1c2329:0xffa52b);
          post(p,.92,.16,.36,.16,0x161b29);
          post(p,1.01,.17,.137,.17,night?0xffdd75:0xfff0b9,'reflector');
        }
      }
    }
    if(lava&&sites.puente>=from&&sites.puente<to){
      const start=sites.puente+12,end=start+116;
      for(const side of [-1,1]){
        const x=side*(c.widthAt(start/c.length)*.5+.24);
        for(let i=0;i<30;i++){
          // Serrated basalt abutments drop to the meltwater channel.
          const m=start+(i%2?113:3)+(i%2?-1:1)*random()*7;
          const p=c.at(m/c.length,side*(Math.abs(x)+1.6+(i>>1)*1.95));
          const h=16+random()*9;
          put('basalt',{...p,y:h*.5-2},2.38,h,1.85,random()<.5?0x454856:0x656067);
          put('moss',{...p,y:h-1.72},2.34,1.36,1.88,0xdceab6);
        }
        for(const height of [-.48,.61,3.9]){
          const p=c.at((start+58)/c.length,x);
          post(p,height,.43,.34,116,0x839aa9,'steel');
        }
        for(let j=0;j<=20;j++){
          const m=start+5.8*j,p=c.at(m/c.length,x);
          post(p,1.91,.26,4.12,.31,0x4d6b79,'steel');
          post(p,.8,.32,.63,.41,0xf9b11a);
          if(j%5===0)post(p,-10.7,1.32,22.3,1.33,0x495363,'steel');
          if(j===20)break;
          const q=c.at((m+2.9)/c.length,x);
          // A truss bay is a narrow box alongside the road. Using its
          // hull and top avoids an invisible round obstacle on the deck.
          obj.position.set(q.x,q.y+1.84,q.z);obj.rotation.set(0,q.heading,0);
          obj.scale.set(.43,4.46,5.8);obj.updateMatrix();
          const rail=rallyAnchor('rock',q.x,q.y-.39,q.z,2.91,4.46);
          rail.clearance=rail.y;
          rail.hull=stoneFootprint(cube,obj.matrix,2,q.y,rail);
          put('steel',{...q,y:q.y+2.24},.23,.24,6.66,0xa3b6bb,rail,q.heading,(j%2?1:-1)*.522);
        }
      }
    }
    if(sea){
      for(const [m,x,h] of [[sites.agujas+116,28,22],[sites.agujas+134,49,16],
        [sites.espuma+216,61,24],[sites.faro+129,49,23]]){
        if(m<from||m>=to)continue;
        const p=c.at(m/c.length,x);
        p.y=SEA;
        put('stack',p,h*.255,h*1.19,h*.27,0x383546,null,m);
        for(let k=0;k<9;k++){
          const r=k===0?0:2.5+random()*2.7,dy=h*(k===0?.52:(1-r*.115)*(.48+random()*.49));
          const q={x:p.x+Math.sin(k*2.38)*r,y:SEA+dy*.23,z:p.z+Math.cos(k*2.38)*r};
          put('crag',q,h*.152,dy*.98,h*.143,0x7c7c88,null,k*3.62);
        }
      }
      const m=sites.faro+85;
      if(m>=from&&m<to){
        const p=c.at(m/c.length,-15);p.y=at.contactHeight(p.x,p.z);
        const base=rallyAnchor('rock',p.x,p.y,p.z,3.2,14);
        for(let i=0;i<4;i++)put('tower',{...p,y:p.y+i*3+1.5},3.4-.39*i,3.08,3.4-.39*i,i%2?0xeb4126:0xf8f3d8,base);
        post(p,12,2.55,.4,2.55,0x202738,'tower');
        post(p,13,1.26,1.65,1.26,0xffe092,'reflector');
        post(p,14,1.88,.56,1.88,0xab2528,'tower');
      }
    }
    const centre=c.at((from+to)*.5/c.length);
    for(const [kind,list] of Object.entries(items)){
      const mesh=new T.InstancedMesh(...types[kind],list.length);
      mesh.name='iceland-'+kind;
      mesh.castShadow=!['reflector','tuft'].includes(kind);mesh.receiveShadow=true;
      list.forEach(([matrix,tint,a],i)=>{
        mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(tint));bindRallyPiece(mesh,i,a);
      });
      root.add(mesh);clusters.push({mesh,centre,range:kind==='steel'||kind==='stack'||sea&&kind==='crag'?279:kind==='tuft'?115:197});
    }
  }

  const socks=new T.InstancedMesh(sleeve(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),poles.length);
  socks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  socks.frustumCulled=false;socks.name='iceland-windsocks';root.add(socks);
  const wind={};
  return (pose,time,reduce)=>{
    for(const {mesh,centre,range} of clusters){
      mesh.visible=(pose.x-centre.x)**2+(pose.z-centre.z)**2<range*range;
    }
    let count=0;
    for(const p of poles){
      if((pose.x-p.x)**2+(pose.z-p.z)**2>140*140)continue;
      icelandWind(c,p.m,time,wind);
      const yaw=Math.atan2(wind.x,wind.z);
      const angle=2.71-1.13*Math.min(1,wind.speed/20)+(reduce?0:.053*Math.sin(16*time+p.m));
      obj.position.set(p.x,p.y,p.z);
      obj.rotation.set(angle,yaw,0,'YXZ');
      obj.scale.setScalar(1);obj.updateMatrix();socks.setMatrixAt(count++,obj.matrix);
    }
    socks.count=count;socks.instanceMatrix.needsUpdate=true;
  };
}
