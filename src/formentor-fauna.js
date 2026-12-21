import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {rallyAnchor} from './rally-anchors.js';
import {maskVehicle} from './gameplay-motion.js';

const up=new T.Vector3(0,1,0);

// A plant or goat is a single vertex-coloured instance. Articulation is
// baked as a per-vertex weight, so replay needs no skeletons or timers.
function model(){
  const parts=[];
  function paint(g,hex,weight=0){
    const c=new T.Color(hex),v=g.attributes.position;
    const colors=[],motion=[];
    for(let i=0;i<v.count;i++){
      colors.push(c.r,c.g,c.b);
      motion.push(typeof weight==='function'?weight(v.getY(i)):weight);
    }
    if(!g.hasAttribute('color'))g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setAttribute('flex',new T.Float32BufferAttribute(motion,1));
    g.deleteAttribute('uv');
    parts.push(g.index?g.toNonIndexed():g);
  }
  function oval(tint,x,y,z,w,h,d,roll=0,yaw=0,weight=0){
    const g=new T.IcosahedronGeometry(.5,0);
    g.scale(w,h,d).rotateZ(roll).rotateY(yaw).translate(x,y,z);
    paint(g,tint,weight);
  }
  function limb(tint,a,b,r1,r2,weight=0){
    const v=new T.Vector3(...b).sub(new T.Vector3(...a));
    const length=v.length(),g=new T.CylinderGeometry(r2,r1,length,5,1,true);
    g.translate(0,length*.5,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize())).translate(...a);
    paint(g,tint,weight);
  }
  return {paint,oval,limb,done(){return mergeGeometries(parts);}};
}

// Share each ring across the two fluted segments at a bend. Separate
// cones show gaps against the sky when a buck raises its head.
function horn(sweep,side,radius){
  const spine=sweep.map(([x,y,z])=>new T.Vector3(x,y,z*side));
  const positions=[],colors=[],last=spine.length-1;
  let ring;
  for(let j=0;j<=last;j++){
    const axis=spine[Math.min(last,j+1)].clone().sub(spine[Math.max(j-1,0)]).normalize();
    const a=new T.Vector3(-axis.y,axis.x,0).normalize(),b=axis.clone().cross(a);
    const next=[],r=radius*(1-j/last);
    for(let i=0;i<5;i++){
      const t=2*Math.PI*i/5;
      next.push(spine[j].clone().addScaledVector(a,r*Math.cos(t)).addScaledVector(b,r*Math.sin(t)));
    }
    if(ring){
      const color=new T.Color(j===1?0x775335:j===last?0x493228:j%2?0xc1925a:0xedce97);
      for(let i=0;i<5;i++){
        const k=(i+1)%5;
        const face=[ring[i],ring[k],next[i]];
        if(j<last)face.push(ring[k],next[k],next[i]);
        for(const p of face){
          positions.push(p.x,p.y,p.z);
          colors.push(color.r,color.g,color.b);
        }
      }
    }
    ring=next;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

// The boc has a russet coat with a black cross at the withers. Its horns
// spiral back and out. The doe's follow a short arc, the kid has buds.
// One unit is one metre. Local +X points from the tail towards the muzzle.
function goat(kind){
  const {oval,limb,paint,done}=model();
  const buck=kind==='goat',kid=kind==='cabrit';
  const pelt=kid?0xffcd81:buck?0xc97537:0xe9a05c;
  const shade=kid?0xdf8c4a:buck?0x914327:0xc57032;
  const bib=kid?0xfff2cf:0xffdb92;
  const ink=0x292028,hoof=0x261d1b,eye=0x190f19;
  const rump=kid?-.31:-.354;
  oval(pelt,.012,.684,0,kid?1.01:1.154,.624,.54,.033);
  oval(shade,rump,.69,0,.51,.59,.491);
  oval(ink,-.016,.953,0,.95,.092,.125,.016);
  oval(ink,.311,.939,0,.176,.12,.31,-.01);
  oval(kid?bib:ink,-.053,.506,0,.867,.254,.432);
  oval(bib,rump-.191,.731,0,.167,.287,.34,.21);
  // Tail and white underside share a single hinge at the rump.
  limb(ink,[-.46,.829,0],[-.689,1.012,0],.08,.041,-1);
  oval(bib,-.607,.888,0,.221,.088,.098,.58,0,-1);
  oval(ink,-.682,.995,0,.135,.094,.112,.66,0,-1);
  for(const side of [-1,1]){
    const z=.151*side;
    const stagger=.037*side;
    // Rear hocks point back. The stagger of the forelegs is reversed.
    const rear=rump+stagger,front=.337-stagger;
    oval(shade,rump+.053,.562,z,.315,.445,.197,-.181);
    limb(shade,[rump+.051,.55,z],[rear-.068,.297,z],.094,.052);
    limb(ink,[rear-.068,.297,z],[rear,.068,z],.055,.034);
    oval(ink,.316,.78,z,.151,.397,.167,.06);
    limb(pelt,[.351,.71,z],[front-.025,.356,z],.105,.054);
    limb(ink,[front-.025,.356,z],[front,.065,z],.06,.037);
    for(const x of [rear,front])oval(hoof,x+.024,.057,z,.16,.119,.108,-.17);
  }
  // The throat and the neck overlap inside the shoulder in all poses.
  oval(pelt,.327,.769,0,.521,.558,.429,-.421);
  limb(pelt,[.32,.815,0],[.584,1.156,0],.225,.142,1);
  limb(shade,[.262,.916,0],[.541,1.226,0],.119,.086,1);
  limb(bib,[.436,.756,0],[.691,1.105,0],.121,.082,1);
  const head=kid?1.13:1;
  oval(pelt,.652,1.195,0,.434*head,.349*head,.345*head,-.58,0,1);
  oval(shade,.78,1.11,0,.297,.225,.236,-.61,0,1);
  oval(bib,.773,1.058,0,.215,.163,.23,-.46,0,1);
  oval(ink,.877,1.066,0,.132,.129,.184,-.53,0,1);
  if(buck){
    limb(ink,[.755,1.036,0],[.688,.803,0],.08,.013,1);
    limb(ink,[.712,1.035,0],[.623,.859,0],.065,.012,1);
  }
  for(const side of [-1,1]){
    const z=.141*side*head;
    oval(bib,.691,1.253,z,.183,.095,.055,.22,0,1);
    oval(ink,.727,1.201,z,.181,.093,.066,-.47,0,1);
    oval(eye,.706,1.226,z*1.151,.083,.077,.046,0,0,1);
    oval(0xffe7b2,.721,1.236,z*1.292,.024,.024,.011,0,0,1);
    // Long, wide ears are a much stronger cue than size for the kids.
    const scale=kid?1.46:1;
    const ez=side*(.118+.123*scale);
    oval(pelt,.525,1.226,ez,.378*scale,.137*scale,.163*scale,-.44,side*.921,2);
    oval(0xba5c42,.567,1.243,ez,.292*scale,.077*scale,.141*scale,-.39,side*.923,2);
    const sweep=buck?[
      [.582,1.292,.086],[.564,1.488,.152],[.446,1.628,.239],[.252,1.693,.309],
      [.059,1.671,.362],[-.078,1.572,.43],[-.131,1.444,.518],[-.104,1.391,.606]
    ]:kid?[[.57,1.33,.079],[.526,1.461,.111]]:
      [[.59,1.302,.081],[.55,1.476,.103],[.464,1.563,.151],[.356,1.599,.163]];
    paint(horn(sweep,side,buck?.084:.056),0xffffff,1);
  }
  return done();
}

// Joint transforms use the car's position and the replay clock, with a
// different reaction distance for every animal. No per-frame CPU changes.
const posture=`
  attribute float flex;
  uniform float skogTime;
  uniform vec3 skogFocus;
  mat2 swivel(float a){
    float c=cos(a),s=sin(a);
    return mat2(c,s,-s,c);
  }
  void poseGoat(inout vec3 p,inout vec3 n){
    if(flex==0.||skogTime==0.)return;
    vec3 at=instanceMatrix[3].xyz;
    float phase=dot(at.xz,vec2(.283,-.71));
    float tick=skogTime*1.41+phase;
    if(flex<0.){
      float flick=.24+.76*smoothstep(-.5,.71,sin(tick*1.4));
      mat2 wag=swivel(flick*sin(12.2*skogTime+phase));
      p.xz=wag*(p.xz+vec2(.46,0.))-vec2(.46,0.);
      n.xz=wag*n.xz;
      return;
    }
    vec3 car=skogFocus-at;
    float alert=1.-smoothstep(11.,32.+4.*cos(phase),length(car));
    vec2 local=vec2(dot(car,instanceMatrix[0].xyz),dot(car,instanceMatrix[2].xyz));
    float turn=clamp(atan(local.y,max(.38,local.x)),-1.09,1.09);
    float lowered=-.146-.881*smoothstep(-.47,.74,sin(tick));
    mat2 lift=swivel(mix(lowered,.17+.06*cos(tick*2.2),alert));
    mat2 look=swivel(mix(.19*sin(tick*1.3),.83*turn,alert));
    if(flex>1.){
      float side=sign(p.z);
      float twitch=.153*pow(max(0.,cos(tick*3.3+side)),6.);
      mat2 ear=swivel(side*(.22*alert+twitch));
      vec2 hinge=vec2(side*.122,1.217);
      p.zy=ear*(p.zy-hinge)+hinge;
      n.zy=ear*n.zy;
    }
    vec3 neck=p-vec3(.32,.815,0.);
    neck.xy=lift*neck.xy;
    neck.xz=look*neck.xz;
    p=neck+vec3(.32,.815,0.);
    n.xy=lift*n.xy;
    n.xz=look*n.xz;
  }
`;

function herdMaterial(u){
  const coat=new T.MeshLambertMaterial({vertexColors:true});
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  for(const mat of [coat,depth]){
    mat.customProgramCacheKey=()=>mat===coat?'formentor-boc':'formentor-boc-depth';
    mat.onBeforeCompile=shader=>{
      shader.uniforms.skogTime=u.skogTime;
      shader.uniforms.skogFocus=u.skogFocus;
      shader.vertexShader=posture+shader.vertexShader;
      if(mat===depth){
        shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          vec3 direction=normal;
          poseGoat(transformed,direction);
        `);
        return;
      }
      shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        vec3 posed=position;
        poseGoat(posed,objectNormal);
      `).replace('#include <begin_vertex>','vec3 transformed=posed;');
      shader.uniforms.nightMix=u.nightMix;
      shader.fragmentShader='uniform float nightMix;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float edge=1.-abs(dot(normalize(vViewPosition),normal));
        vec3 bounce=mix(vec3(.135,.088,.057),vec3(.23,.256,.38),nightMix);
        outgoingLight+=diffuseColor.rgb*(bounce+edge*edge*vec3(.23,.14,.095));
        #include <opaque_fragment>
      `);
    };
  }
  coat.addEventListener('dispose',()=>depth.dispose());
  return {coat,depth};
}

// Aleppo pine. The lower side of each spray stays dark, with warmer olive
// facets on top. A single bend weight shared by twigs and needles prevents
// the crowns separating from their branch tips in a gust.
function pine(exposed=false){
  const {paint,limb,done}=model();
  const forks=exposed?model():null;
  const sway=y=>Math.max(0,(y-1.4)/4);
  const bark=0x684033,twig=0x492935;
  const palette=[0x264837,0x305431,0x506a2c,0x919c32].map(v=>new T.Color(v));
  let seed=2238;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function spray(x,y,z,r,h,d,turn,finish=paint){
    const a=Math.cos(turn),b=Math.sin(turn),v=[],tint=[];
    const top=[x-.17*r,y+.57*h,z],bottom=[x,y-.29*h,z];
    const low=[],high=[],count=exposed?12:7;
    const lean=.21*(rand()-.5);
    for(let j=0;j<count;j++){
      const phi=(j+rand()*.31)*2*Math.PI/count;
      const scale=.69+.24*rand()+.13*(j%2);
      const u=r*scale*Math.cos(phi),w=d*scale*Math.sin(phi);
      const dx=u*a+w*b,dz=w*a-u*b;
      const edge=lean*dx+h*(rand()-.67)*.22;
      low.push([x+dx,y+edge,z+dz]);
      const k=.52+.31*rand();
      high.push([x+dx*k-.11*r,y+edge+h*(.27+.31*rand()),z+dz*k]);
    }
    function tri(p,q,s,key){
      v.push(...p,...q,...s);
      const k=palette[key],light=.84+.25*rand();
      for(let i=0;i<3;i++)tint.push(k.r*light,k.g*light,k.b*light);
    }
    for(let j=0;j<count;j++){
      const k=(j+1)%count;
      tri(low[j],low[k],bottom,0);
      tri(low[j],high[j],low[k],1);
      tri(high[j],high[k],low[k],j%3===0?1:2);
      tri(high[j],top,high[k],j%4===0?3:2);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));
    g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
    g.computeVertexNormals();
    finish(g,0xffffff,sway);
  }
  const trunk=exposed?[[0,-.79,0],[-.22,1.44,.05],[-.89,2.77,.11],[-.97,3.95,-.04],[-.59,4.87,.05]]:
    [[0,-.73,0],[-.09,1.74,.11],[.22,2.87,.09],[.14,3.78,.17],[-.17,4.63,.16]];
  for(let j=1;j<trunk.length;j++)
    limb(bark,trunk[j-1],trunk[j],.241-.039*j,.221-.039*j,sway);
  if(exposed){
    // Hillside specimens lean out of the cliff. Successive shelves keep
    // windows of sky between their forks, even viewed end-on.
    for(const [joint,x,y,z,k] of [
      [1,-2.21,2.74,.25,.81],[2,-1.92,3.57,-.49,.89],
      [2,.29,3.66,.64,.72],[3,.56,4.48,-.14,.76],
      [3,-2.23,4.61,.13,.92],[3,-.83,4.88,.77,.77],
      [4,-.56,5.23,.09,1.04]
    ]){
      const base=trunk[joint];
      const bend=[base[0]*.52+.48*x,y-.49*k,z*.46];
      limb(bark,base,bend,.096*k,.064*k,sway);
      for(const sign of [-1,1]){
        const tip=[x+sign*.41*k,y+sign*.129*k,z-.181*sign];
        const twigLimb=sign>0?forks.limb:limb;
        twigLimb(twig,bend,tip,.053*k,.022*k,sway);
        spray(...tip,k*(1.02+.22*rand()),.69*k,1.07*k,sign*.4,sign>0?forks.paint:paint);
      }
    }
  }else{
    for(let i=0;i<5;i++){
      const r=i===4?.32:1.26+.216*Math.sin(i*16);
      const x=r*Math.sin(i*2.47)-.23,z=r*Math.cos(i*2.47);
      const y=3.48+i*.34+.17*Math.cos(i*2.11);
      limb(bark,trunk[i<2?1:2],[x,y,z],.112,.041,sway);
      spray(x,y,z,1.62,1.02,1.33,i*.67);
    }
  }
  return exposed?[done(),forks.done()]:done();
}

function scrub(){
  const {oval,done}=model();
  for(let i=0;i<4;i++){
    const x=Math.sin(i*2.39)*.44,z=Math.cos(i*2.39)*.4;
    oval(i%2?0x92a54c:0x567239,x,.16+i*.067,z,1.28,.84,.89,.33*x,i,1);
  }
  return done();
}

function thyme(){
  const vertices=[],colours=[],flex=[];
  for(let i=0;i<13;i++){
    const a=i*2.397,dx=Math.cos(a),dz=Math.sin(a);
    const d=.42+.52*Math.abs(dx),h=.32+.51*Math.abs(dz);
    const x=dx*.26,z=dz*.29;
    vertices.push(x+.21*dz,-.08,z-.21*dx,x-.21*dz,-.08,z+.21*dx,dx*d,h,dz*d);
    colours.push(.13,.17,.03,.11,.14,.02,.42,.49,.12);
    flex.push(0,0,.9);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  g.setAttribute('flex',new T.Float32BufferAttribute(flex,1));
  g.computeVertexNormals();
  return g;
}

function animated(u,needles=false){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.customProgramCacheKey=()=>needles?'formentor-pi':'formentor-bosc';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.skogTime=u.skogTime;
    shader.uniforms.isWind=u.isWind;
    shader.vertexShader='uniform float skogTime; uniform vec2 isWind; attribute float flex;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float phase=instanceMatrix[3].x*.32+instanceMatrix[3].z*.72;
        float f=.014*flex*(.71+.29*sin(skogTime*2.31+phase));
        transformed.xz+=f*vec2(dot(instanceMatrix[0].xz,isWind),dot(instanceMatrix[2].xz,isWind));
      `);
    if(needles){
      shader.uniforms.sunDir=u.sunDir;
      shader.uniforms.sunset=u.sunset;
      shader.uniforms.nightMix=u.nightMix;
      const prefix='uniform vec3 sunDir; uniform float sunset,nightMix; varying float tip;\n';
      shader.vertexShader=prefix+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec3 face=normalize(mat3(instanceMatrix)*normal);
        float gold=max(0.,dot(face,normalize(sunDir+vec3(-.21,.81,.03))));
        tip=step(.035,color.g-color.b)*flex*gold*gold;
      `);
      shader.fragmentShader=prefix+shader.fragmentShader.replace('#include <opaque_fragment>',`
        outgoingLight+=vec3(.433,.241,.021)*tip*sunset*(1.-nightMix);
        #include <opaque_fragment>
      `);
    }
  };
  return mat;
}

export function plants(kit,u){
  const canopy=animated(u),needles=animated(u,true);
  const [leaning,forks]=pine(true);
  Object.assign(kit.types,{
    pine:[pine(),needles],llevant:[leaning,needles],forks:[forks,needles],
    scrub:[scrub(),canopy],palm:[null,canopy],thyme:[thyme(),canopy]
  });
  return (b,kind,p,k,tint,rotation,physics=true,spread=1,silhouette=null)=>{
    const [radius,height]=kind==='pine'?[.26,5.6]:kind==='palm'?[.28,7.1]:[.47,.68];
    const a=physics?rallyAnchor(kind==='pine'?'tree':kind==='palm'?'palm':'plant',p.x,p.y,p.z,radius*k*spread,height*k):null;
    if(silhouette){
      const [w,h,yaw]=silhouette;
      b.place('llevant',p,w,h,w,0xfff1cf,0,0,yaw,a);
      // Only the large foreground pines need the second spray on each
      // fork. It bends with the same gust and shares the physical pivot.
      if(w>.94)b.place('forks',p,w,h,w,0xfff1cf,0,0,yaw,a);
    }else b.place(kind,p,k*spread,k,k*spread,tint,0,0,rotation,a);
  };
}

// The centre of each shelf is level. A chipped rim sinks back into the
// slope, with a small contact shadow even when shadow maps are off.
function shelf(){
  const g=new T.CylinderGeometry(1,1,1,9,3);
  const v=g.attributes.position,colors=[];
  for(let j=0;j<v.count;j++){
    const x=v.getX(j),z=v.getZ(j),a=Math.atan2(x,z);
    const k=Math.round(3*(.5-v.getY(j)));
    const chip=.12*Math.sin(3*a+k)+.081*Math.cos(5*a-k*.56);
    const r=[.655,.93,1.12,1.32][k]+(k?chip:.48*chip);
    const y=[.5,.421,.313,-.5][k]+(k?.19*chip:0);
    v.setXYZ(j,x*r,y,z*r);
    const value=x===0&&z===0?.11:[1,.86,.65,.36][k]+.43*chip;
    colors.push(value,value*.94,value*.91);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const flat=g.toNonIndexed();
  flat.computeVertexNormals();
  return [flat,new T.MeshLambertMaterial({vertexColors:true})];
}

// All four hooves meet the same ledge. Keep the original twenty-one
// boulders and their pivots. The extra herds graze on the upper bank.
export function herds(kit,s,u){
  const {c,types,terrain,root}=kit;
  const {coat,depth}=herdMaterial(u);
  const buck='goat',doe='cabra',kid='cabrit';
  for(const kind of [buck,doe,kid])types[kind]=[goat(kind),coat];
  types.ledge=shelf();
  const first=root.children.length;
  const sizes={goat:1.27,cabra:1.07,cabrit:.788};
  function animal(b,kind,p,side,angle,tint){
    const size=sizes[kind]*(1+.047*Math.cos(p.z));
    const yaw=p.heading+(side>0?Math.PI-angle:angle);
    b.place(kind,p,size,size,size,tint,0,0,yaw);
  }
  // Local offsets at rock faces where the bank projects over the ledge.
  // Coordinates are left, forward and up from the original rock centre.
  for(const [m,side,perch] of [
    [s.creueta+58,1],[s.colomer+18,-1,{1:[.52,.04,.08]}],
    [s.albercutx+27,1,{1:[-.31,.09,.368],2:[-.09,.26,.411]}],
    [s.pinar+81,1,{0:[0,.15,.06],2:[-.17,-.28,.065]}],
    [s.fumat-35,-1],[s.ferestes+60,-1,{1:[0,-.28,.055]}],
    [s.far+71,-1,{2:[.52,.47,.043]}]
  ]){
    const b=kit.batch('cabras',{reach:98});
    const family=Math.sin(m)>0?[buck,kid,doe]:[doe,kid,buck];
    for(let i=0;i<3;i++){
      const t=(m+i*3.29)/c.length,half=c.widthAt(t)*.5;
      const p=c.at(t,side*(half+2.58+(i===2?.54:0)));
      const h=terrain.contactHeight(p.x,p.z)+.51;
      const base={x:p.x,y:h-1.45,z:p.z};
      const a=rallyAnchor('rock',p.x,h-2.9,p.z,1.21,2.9);
      b.place('ledge',base,1.41,2.9,1.36,i?0xbba18b:0xcbb8a1,0,0,p.heading+i,a);
      for(let j=-1;j<=1;j++){
        const q=c.at((m+i*3.29+j*.93)/c.length,side*(half+1.85+(i===2?.54:0)));
        q.y=terrain.contactHeight(q.x,q.z)-.29;
        b.place('rock',q,1.6,1.11+.43*Math.cos(i+j),1.55,j?0xd8c5aa:0xa5997f,.15,.26,m+j);
      }
      p.y=h;
      if(perch?.[i]){
        const [left,forward,up]=perch[i];
        p.x+=Math.cos(p.heading)*left+Math.sin(p.heading)*forward;
        p.z+=Math.cos(p.heading)*forward-Math.sin(p.heading)*left;
        p.y+=up;
        b.place('ledge',{x:p.x,y:p.y-.43,z:p.z},1.08,.86,1.03,0xb39a83,0,0,p.heading);
      }
      animal(b,family[i],p,side,.09+.44*Math.sin(m+i*1.9),[0xfff5e7,0xffead9,0xffdabe][i]);
    }
    b.done();
  }
  // Uneven spacing and mixed-age groups, with solitary bocs on ridges.
  const lighthouseGap={goat:2.73,cabrit:1.78,cabra:2.16};
  for(const [m,side,...family] of [
    [549,-1,doe,kid,kid,buck],[688.65,1,buck,doe],[981,1,buck,kid,doe],
    [1029,1,doe,kid],[1462.7,1,doe,kid,buck],[1661,-1,buck],
    [1751.47,1,buck,doe,kid,kid],[2115,1,doe,kid,doe],[2779,1,buck,doe,kid],
    [3142,1,doe,kid],[3667,-1,buck,doe],[3934,-1,doe,kid,buck],[4295,-1,doe,kid],
    [4551,1,buck,kid],[4818.5,1,buck,doe,kid],[4917,1,buck,kid,doe]
  ]){
    const b=kit.batch('cabras',{reach:94});
    const ridge=m===1661,lighthouse=m>s.meta;
    let distance=m;
    for(const kind of family){
      const t=distance/c.length,half=c.widthAt(t)*.5;
      const f=Math.sin(distance*.47),k=Math.cos(distance*.93);
      const gap=lighthouse?lighthouseGap[kind]:ridge?1.856:2.84+.58*f;
      const p=c.at(t,side*(half+gap));
      const bed=terrain.contactHeight(p.x,p.z);
      const size=kind===kid?.93:ridge?1.04:1.22;
      const angle=ridge?.57:.03+.54*k;
      const yaw=p.heading+(side>0?Math.PI-angle:angle);
      const span=sizes[kind]*.41;
      const dx=span*Math.cos(yaw),dz=span*Math.sin(yaw);
      const h=ridge?bed+.91:Math.max(bed+.13,terrain.contactHeight(p.x+dx,p.z-dz),
        terrain.contactHeight(p.x-dx,p.z+dz))+.113;
      b.place('ledge',{x:p.x,y:h-.78,z:p.z},size,1.56,size*1.08,
        f<0?0x998675:0xbcab92,0,0,p.heading+k);
      p.y=h;
      animal(b,kind,p,side,angle,f>.4?0xffebcc:0xfff9ee);
      distance+=lighthouse?5.37:m===981?3.82:kind===kid?2.06:2.81+f*.294;
    }
    b.done();
  }
  // The motion pass uses alpha for silhouettes. Direct rendering and
  // regular photo targets need opaque alpha instead, including after a
  // runtime change of graphics settings.
  function maskSilhouette(renderer){
    const lens=!!renderer.getRenderTarget()?.depthTexture;
    if(lens!==(this.material.blending===T.CustomBlending))maskVehicle(this,lens);
  }
  for(const mesh of root.children.slice(first)){
    if(mesh.material!==coat&&mesh.material!==types.ledge[1])continue;
    mesh.onBeforeRender=maskSilhouette;
    if(mesh.material===coat)mesh.customDepthMaterial=depth;
  }
}
