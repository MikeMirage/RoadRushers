import * as T from 'three';
import {rallyAnchor} from './rally-anchors.js';
import {formentorSection} from './mallorca-formentor.js';
import {capeCliffs} from './formentor-cliffs.js';
import {arrival} from './formentor-arrival.js';

// Smaller fragments of the same tilted strata line the road cuts.
function headland(){
  const g=new T.CylinderGeometry(1,1,1,10,6),v=g.attributes.position;
  const tint=new T.Color(),colour=[];
  const dark=new T.Color(0x938786),light=new T.Color(0xfff0de),green=new T.Color(0x617540);
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),z=v.getZ(i),a=Math.atan2(x,z),t=v.getY(i)+.5;
    const teeth=.124*Math.sin(6*a+.83*t)+.132*Math.cos(3*a+.36*t);
    const r=(1.01-.19*t-.16*t**5+teeth)*(.981+.067*Math.sin(13*t));
    const top=.96+.096*x+.052*Math.sin(7*a+1)+.045*Math.sin(3*a);
    v.setXYZ(i,x*r+.19*t*t,t*top-.116,z*r-.18*t);
    tint.copy(dark).lerp(light,.27+.55*t+.139*Math.cos(a*9));
    if(t<.02)tint.multiplyScalar(.66);
    if(t>.88)tint.lerp(green,.48+.34*Math.cos(a*3));
    colour.push(tint.r,tint.g,tint.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colour,3));
  const flat=g.toNonIndexed();flat.computeVertexNormals();
  return flat;
}

function calcaire(){
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  mat.customProgramCacheKey=()=>'formentor-marges';
  mat.onBeforeCompile=shader=>{
    const vary='varying vec3 vLedge; varying float vFacingUp;\n';
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vLedge=(instanceMatrix*vec4(position,1.)).xyz;
      vFacingUp=normal.y;
    `);
    shader.fragmentShader=vary+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float fold=vLedge.y-.39*vLedge.x+.136*vLedge.z+.38*sin(dot(vLedge.xz,vec2(.43,.28)));
      float split=sin(1.47*fold)+.28*cos(5.73*fold);
      float fault=sin(vLedge.x*1.97+vLedge.y*.76+vLedge.z*1.45+sin(fold));
      float detail=1.-smoothstep(.17,1.34,fwidth(fold));
      float stain=sin(vLedge.x*1.29+.17*fold)+cos(vLedge.z*1.37+.23*fold);
      float etch=.22*smoothstep(.85,1.4,split)*smoothstep(.36,.82,fault);
      vec2 vein=vLedge.xz+vec2(.19,-.28)*vLedge.y;
      float karst=sin(.41*vein.x+.23*vein.y+.48*sin(.54*vein.y))+.62*cos(.63*vein.y-.49*vein.x);
      float caliche=.076*karst-.17*smoothstep(.89,1.6,karst)+.08*cos(.55*fold-.35*karst);
      diffuseColor.rgb*=1.+.069*stain-etch*detail+caliche;
      float ledge=smoothstep(.46,.94,vFacingUp);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.38,.54,.23),ledge*smoothstep(-.4,1.3,karst));
      diffuseColor.rgb*=1.+detail*(.079*split+.06*fault-.134*smoothstep(.91,1.2,split));
    `);
  };
  return mat;
}

// Island silhouettes are fixed in world space, including the free-standing
// Colomer stack in the notch between the belvedere and the pine descent.
function horizon(c,rand){
  const groups=[
    [82,324,68,63],[234,475,171,144],[195,879,16,73],[499,851,82,88],
    [-143,496,88,113],[-354,664,84,101],[-590,982,119,68],[511,1032,72,54],
    [-264,1304,49,29],[224,1172,63,31],[116,1610,86,65],[-278,1818,111,112],
    [-338,2017,101,182],[69,1954,30,61],[-202,2198,25,79],[183,2235,91,97],
    [-234,2311,107,128],[54,2528,66,86],[-333,2579,41,72],[-107,2670,47,98]
  ];
  const samples=c.samples.filter((_,i)=>i%12===0);
  const ranges={};
  for(const [x,z,r,height] of groups){
    const stack=x===195,chain=[];
    for(let j=0;j<(stack?5:13);j++){
      const angle=j*2.4,k=Math.sqrt(j/13);
      const px=x+Math.cos(angle)*r*k,pz=z+Math.sin(angle)*r*k;
      const h=height*(j===0?1.08:(1-k*.64)*(.86+.43*rand()));
      let size=r*(j===0?.91:.33+.31*rand());
      for(const q of samples){
        const d=(q.x-px)**2+(q.z-pz)**2;
        if(d<(size*1.63+25)**2)size=(Math.sqrt(d)-25)/1.63;
      }
      if(size<4)continue;
      // A long nose and a few broken-off pillars at the foot of each
      // ridge. Keep the stage's random sequence independent of mesh LOD.
      if(j>7&&!stack)continue;
      chain.push([px,pz,size*(stack?.88:.83),size*(stack?1.32:.93),
        Math.min(h,size*(stack?5.75:2.25)),stack?.36:angle,j>3||stack&&j>0]);
    }
    ranges[stack?'colomer':'punta-'+x]=chain;
  }
  return ranges;
}

// Low, wind-shaped pines above the parapets and a fringe of scrub
// on the limestone. Use the actual terrain rather than the road height,
// as the cliff edge drops several metres across a single tree's canopy.
function ridge(kit,s,plant){
  const {c,terrain}=kit;
  const lip=kit.batch('mirador',{reach:195});
  for(const [d,e,w,h,yaw] of [
    [-12.6,2.87,.74,.93,-.21],[-9.73,3.17,.58,.69,.31],
    [23.8,7.34,.78,1.08,1.92],[27.5,10.72,1.17,1.34,2.78],[31.8,12.91,.84,.99,1.58]
  ]){
    const u=(s.colomer+d)/c.length;
    const p=c.at(u,c.widthAt(u)*.5+e);
    p.y=terrain.contactHeight(p.x,p.z);
    plant(lip,'pine',p,h,0xffde88,yaw,false,.75,[w,h,yaw]);
  }
  lip.done();
  for(const [from,to,side] of [
    [s.albercutx-46,s.baixada+33,-1],[s.albercutx-24,s.baixada+29,1],
    [s.baixada+37,s.baixada+217,-1],[s.baixada+218,s.baixada+355,-1]
  ]){
    const b=kit.batch('carena',{reach:205});
    const bay=from===s.baixada+37;
    for(let m=from;m<to;m+=2.19){
      const u=m/c.length,half=c.widthAt(u)*.5;
      const at=gap=>{
        const p=c.at(u,side*(half+gap));
        p.y=terrain.contactHeight(p.x,p.z);
        return p;
      };
      const w=.5+.5*Math.cos(.17*m+side);
      const turn=m>s.albercutx+78&&m<s.baixada+10;
      const descent=m>s.baixada+37;
      const opening=m>s.baixada+120&&m<s.baixada+163;
      if(side>0&&turn||Math.sin(.28*m)>.59)continue;
      if(Math.sin(4.17*m)>.03&&!opening&&!(side>0&&m>s.albercutx+42&&m<s.albercutx+73)){
        const gap=descent?2.95+.39*w:(turn?3.24:4.55)+4.26*w;
        const k=descent?.72+.58*w:.61+.48*w;
        const along=m-s.baixada;
        const silhouette=bay?along>179&&along<184?[1.66,1.72,.72]:
          along>=184&&along<189?[1.27,1.85,1.13]:[.57*k,.83*k,1.21+.45*w]:null;
        plant(b,'pine',at(gap),k,Math.cos(m)>0?0xe9e4ad:0xf6bf73,.79*m,true,descent?.52:1,silhouette);
      }
      if(opening)continue;
      const p=at(descent?1.93+.64*w:2.74+1.54*w);
      const r=.82+1.75*w;
      b.place('rock',p,1.58*r,1.46*r,2.15*r,Math.sin(m)>.4?0xece0c4:0xc8b395,.28,.14,m*.76);
      if(w>.37)plant(b,'scrub',at(1.99+.41*w),.88+.47*w,0xfce6ad,m);
    }
    if(bay){
      for(const [d,e,w,h,yaw] of [[140.3,3.36,1.08,1.17,.86],[142.9,3.59,.81,1.03,-.71]]){
        const u=(s.baixada+d)/c.length;
        const p=c.at(u,-c.widthAt(u)*.5-e);
        p.y=terrain.contactHeight(p.x,p.z);
        plant(b,'pine',p,h,0xffde88,yaw,false,.75,[w,h,yaw]);
      }
      for(const [d,k] of [[157,.97],[160,1.17],[163,.93]]){
        const u=(s.baixada+d)/c.length;
        const p=c.at(u,-c.widthAt(u)*.5-2.91);
        p.y=terrain.contactHeight(p.x,p.z);
        const shape=d===160?[1.47,1.4,1.03]:[.52,.63,.68];
        plant(b,'pine',p,k,0xffeba7,d,true,.49,shape);
      }
    }
    b.done();
  }
}

// Approach boards sit on the outside of each tight bend. Their reflectors
// and the broken stone parapets all follow the actual grade and crossfall.
function boards(c,b,from,to){
  for(const {spec,from:a,to:z} of c.layout.sections){
    if(a<from||a>=to||spec.kind!=='curve'||spec.angle<85)continue;
    const side=spec.direction==='left'?-1:1;
    const n=spec.angle>=135?4:2;
    for(let i=0;i<n;i++){
      const m=a+(z-a)*(.15+i*.19),x=side*(c.widthAt(m/c.length)*.5+1.49);
      const {box,glow}=b.frame(m,x,0,side*.35);
      box(0,.83,0,.086,2.3,.089,0x806e5b);
      box(0,1.88,0,1.28,1.11,.094,0xe9d9b9);
      box(0,1.88,-.059,1.18,1.01,.065,0x233444);
      for(const sign of [-1,1])
        glow(0,1.88+sign*.184,-.103,.82,.19,.043,0xffe799,side*sign*.603);
    }
  }
}

// Pedra en sec. The stones have individual chipped joints and a shallow
// course under the capping flags. Measure in metres so inner and outer
// walls use the same size of stone, even around the tightest bends.
function dryStone(u){
  const material=new T.MeshLambertMaterial();
  material.customProgramCacheKey=()=>u?'formentor-pedra-blava':'formentor-pedra-seca';
  material.onBeforeCompile=s=>{
    const vary='varying vec4 vParapet;\n';
    s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 p=size*position;
      float stone=step(.51,size.x)*step(size.x,.54);
      float seed=dot(instanceMatrix[3].xz,vec2(.761,.196));
      vParapet=vec4(mix(p.x,p.z,abs(normal.x))+seed,p.y,stone,position.y);
      transformed.z*=1.+stone*.049;
    `);
    s.fragmentShader=vary+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(vParapet.z>.5){
        vec2 p=vParapet.xy*vec2(2.36,4.72);
        p.y+=.063*sin(p.x*4.5)+.032*cos(p.x*2.47+p.y*2.);
        vec2 cell=floor(p),uv=fract(p);
        vec2 near=vec2(5.);
        float tint=0.;
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
          vec2 q=vec2(float(i),float(j));
          vec2 f=fract((cell+q)*vec2(.1482,.2718));
          f+=dot(f,f.yx+31.32);
          vec2 rand=fract((f.xy+f.xx)*f.yx);
          vec2 r=q+.5+.71*(rand-.5)-uv;
          float d=dot(r,r);
          if(d<near.x){near=vec2(d,near.x);tint=rand.x;}
          else near.y=min(near.y,d);
        }
        float px=min(1.,length(fwidth(p))*.37);
        float joint=near.y-near.x;
        float seam=1.-smoothstep(.017-px,.13+px,joint);
        float relief=.37*(tint-.54)-.66*seam+.17*smoothstep(.93,.996,fract(p.y+.23*tint));
        diffuseColor.rgb*=.94+relief*(1.-smoothstep(.15,.79,px));
        diffuseColor.rgb*=1.-.47*smoothstep(.34,.487,vParapet.w)
          -.46*(1.-smoothstep(-.24,.18,vParapet.w));
      }
    `);
    if(u){
      s.uniforms.farFlash=u.bolt;
      s.fragmentShader='uniform float farFlash;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        float rim=1.-abs(dot(normalize(vViewPosition),normal));
        float bounce=smoothstep(-.33,.43,vParapet.w);
        float catchLight=.78+.22*sin(vParapet.x*1.19+vParapet.y*.33);
        vec3 edge=vec3(.155,.205,.29)*((.38+.53*rim)*(.59+.61*bounce)*catchLight+1.6*farFlash);
        outgoingLight=.56*outgoingLight+diffuseColor.rgb*(vec3(.16,.124,.103)+edge);
        #include <opaque_fragment>
      `);
    }
  };
  return material;
}

// A chamfered flag per stone, in a single instanced batch. Lifting one
// corner a few millimetres breaks the line of sunlight across the top.
function coping(){
  const points=[[-.43,-.49],[.35,-.5],[.5,-.32],[.48,.49],[-.4,.5],[-.5,.31]];
  const xyz=[];
  for(let i=0;i<points.length;i++){
    const [x,z]=points[i],[u,v]=points[(i+1)%points.length];
    const a=[x,.51+x*.08,z],b=[u,.51+u*.08,v],c=[x,-.5,z],d=[u,-.5,v];
    xyz.push(...a,0,.51,0,...b, ...c,...a,...b, ...c,...b,...d);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.computeVertexNormals();
  return g;
}

function stoneWall(kit,b,m,side,half){
  const {c,terrain}=kit;
  const x=side*(half+1.03);
  const a=c.at((m-1.05)/c.length,x),z=c.at((m+1.05)/c.length,x);
  const d=Math.hypot(z.x-a.x,z.z-a.z);
  const pitch=-Math.atan2(z.y-a.y,d);
  const width=Math.hypot(d,z.y-a.y);
  const {box,glow,point,angle}=b.frame(m,x);
  const tint=Math.sin(m*19)>.16?0xab9788:0xb39e87;
  box(0,.216,0,.53,1.03,width,tint,0,pitch,0,true);
  const length=width*1.045/5;
  for(let i=0;i<5;i++){
    const d=(i-2)*length,f=Math.cos(m*9.31+i*4.21);
    const p=point(.008*f,.753-d*Math.sin(pitch),d*Math.cos(pitch));
    b.place('coping',p,.594+.032*f,.137+.015*f,length*1.039,
      f>.3?0xe9c895:0xcaa782,.058*f,pitch,angle+.045*f);
  }
  if(Math.sin(m*2.15)>.46){
    box(-side*.281,.475,0,.05,.317,.184,0x343134,0,pitch);
    glow(-side*.307,.481,0,.013,.214,.1,side>0?0xffdc8d:0xfff4e2,0,pitch);
  }
  const tuft=Math.cos(1.97*m);
  if(tuft>.14){
    const p=point(-side*.408,0,-.75*tuft);
    p.y=terrain.contactHeight(p.x,p.z)-.028;
    b.place('thyme',p,.19+.09*tuft,.34+.35*tuft,.26,0xc2cc75,0,0,m);
  }
}

export function serra(kit,s,plant,rand,u){
  const {c,types,terrain}=kit;
  types.cape=[headland(),calcaire()];
  types.coping=[coping(),new T.MeshLambertMaterial()];
  capeCliffs(kit,u,horizon(c,rand),s);
  ridge(kit,s,plant);
  const old=types.box;
  types.box=[old[0],dryStone()];
  const size=154;
  for(let from=0;from<c.length;from+=size){
    const to=Math.min(from+size,c.length),b=kit.batch('serra',{reach:164});
    boards(c,b,from,to);
    for(let m=from+1.16;m<to;m+=2.2){
      if(m<218||m>c.length-53||m>s.fumat+51&&m<s.fumat+159)continue;
      const u=m/c.length,half=c.widthAt(u)*.5;
      const {coast,beach,summit,lookout}=formentorSection(c,m,s);
      const pinewood=m>s.pinar-65&&m<s.fumat-124;
      const cliff=m>s.fumat+151;
      if(Math.abs(coast)>.73&&beach<.23&&lookout<.18&&
        (Math.sin(m*.053)+.65*Math.cos(m*.127)>.07||summit>.6||m>s.baixada+115&&m<s.baixada+202)){
        stoneWall(kit,b,m,Math.sign(coast),half);
      }
      for(const side of [-1,1]){
        if(side*coast>.45||side>0&&lookout>.16||beach>.24&&side<0)continue;
        const rockband=.5+.5*Math.sin(.068*m+side*1.58);
        const sample=gap=>{
          const p=c.at(u,side*(half+gap)),g=terrain(p.x,p.z);
          if(g.d<gap*.71||g.height<-.2||Math.abs(p.y-g.height)>gap*1.6+3)return;
          return {x:p.x,y:g.height,z:p.z,d:g.d};
        };
        const nearby=sample(1.19+rand()*2.32);
        if(nearby){
          if(rand()<.42){
            const k=.37+.77*rand();
            plant(b,'scrub',nearby,k,rand()<.5?0xffeca8:0xbdcf99,m*2.4);
          }else{
            const r=.14+.56*rand();
            b.place('rock',nearby,2.3*r,1.66*r,1.87*r,0xceae97,.15,0,m);
          }
        }
        // Reserve a sight line to the two advance signs on the inside bank.
        if(summit>.18||side<0&&m>s.fumat+8&&m<s.fumat+45||
          side>0&&m>s.meta+42&&m<s.meta+85)continue;
        if(rand()<(pinewood?.54:.14+.29*rockband)){
          const p=sample(4.74+rand()*3.4);
          if(p){
            const r=1.33+1.79*rand();
            const scale=cliff?2.37:1.08;
            const onCrest=m>s.meta-25&&side>0;
            const h=onCrest?r*.71:r*scale*(.49+rockband);
            p.y-=.37*r;
            const anchor=rallyAnchor('rock',p.x,p.y,p.z,.86*r,h);
            b.place('cape',p,r,h+.44*r,r*.96,rand()<.54?0xe1dacc:0xd8c1a1,0,0,m,anchor);
          }
        }
        if(!pinewood&&rand()<.27){
          const p=sample(11+rand()*12);
          if(p){
            const r=4+rand()*5;
            const h=Math.min(r*2.73,(cliff?10:6)+(7+11*rand())*rockband);
            p.y-=r*.58;
            // The last ridge is bare karst. Lower only the distant unanchored
            // outcrops to open the view across the S bend from the climb.
            const lip=T.MathUtils.smoothstep(m,s.meta-72,s.meta-32);
            const opening=T.MathUtils.smoothstep(m,s.meta-47,s.meta-19)*
              (1-T.MathUtils.smoothstep(m,s.meta+31,s.meta+58));
            const top=T.MathUtils.lerp(h+.63*r,(.67-.24*opening)*r+.42,lip);
            b.place('cape',p,r,top,r*1.13,rand()<.43?0xe2d9c1:0xc3b4a8,0,0,m);
          }
        }
        if(rand()<(pinewood?.74:cliff?.068:.29)){
          const gap=4.1+rand()**1.3*(pinewood?20:13),p=sample(gap);
          if(p){
            const k=(.74+.68*rand())*(pinewood?1.28:1);
            const exposed=m>s.meta-36&&gap>=11;
            const tint=rand()<.41?0xc2dbbc:0xffebb7;
            plant(b,'pine',p,k,tint,m,gap<11,1,exposed?[k*.59,k*.41,m]:null);
          }
        }
      }
    }
    b.done();
  }
  types.quay=[old[0],dryStone(u)];
  types.box=old;
  arrival(kit,u);
  // The parapets already cast the joint silhouette. Their cap stones,
  // grass tufts, cables and reflectors don't need another shadow pass.
  for(const mesh of kit.root.children){
    if(mesh.geometry===types.coping[0]||mesh.geometry===types.thyme[0]||
      mesh.material===types.glow[1]||mesh.material===types.reef[1])mesh.castShadow=false;
  }
}
