import { sandProfile } from './road-relief.js';
import { rallyAnchor } from './rally-anchors.js';
import { addTrestle,bridgeSite,timberCrossing,DECK_TOP } from './sahara-bridge.js';
import { winterSites,springSnow,powderAt } from './winter-pass.js';
import { dressPass } from './fjord-scenery.js';
import { copperCanyon } from './copper-canyon.js';
import { stageType, venueId, bankHeight } from './rally-stage.js';
import * as THREE from 'three';
import { buildLandmarks, dressVerge } from './venue-landmarks.js';
import { TIME_ATTACK_GATES } from './time-attack-splits.js';

// Visual presets are addressed by race identity. The playground replaces the
// biome with "workshop" and gives width variants a different public id.
const locations = {
  'ta-oval':         ['lagoon',   '#53ac55','#90c951','#f2cf83','#0a8aac','#c2fb42','#1663ac'],
  'ta-esses':        ['marina',   '#45965b','#92c859','#edc198','#1370a4','#ff7060','#174484'],
  'ta-hairpin':      ['cape',     '#88934f','#dcc15e','#e5ae68','#1f8390','#ffb02b','#563783'],
  puerto:            ['harbor',   '#5ea24e','#acd75f','#f7c680','#0783a5','#ff5934','#1b4c98'],
  aserradero:        ['sawmill',  '#488253','#99b946','#b58954','#225956','#ffb730','#193e50'],
  faro:              ['sunset',   '#759342','#d9b252','#dc8856','#295990','#ff725c','#51346b'],
  brasil:            ['jungle',   '#134b39','#89ac48','#c57630','#12899e','#ffee3a','#de3729'],
  fuji:              ['forest',   '#24493d','#699251','#c37649','#427cb3','#f7a324','#ab2424'],
  'sweden-skog':     ['forest',   '#405e34','#98af50','#96714c','#287b89','#ffc36a','#8b3933'],
  'world-woodland':  ['forest',   '#39844f','#a1be40','#926938','#266763','#ffc043','#244450'],
  'world-grandprix': ['speedway', '#509e54','#93ce4d','#e0b779','#326c79','#a4f74b','#195791'],
  'world-sahara':    ['desert',   '#ce7644','#ffc776','#f9db87','#009db7','#29ebe2','#17415c'],
  'world-norway':    ['fjord',    '#93b5cc','#f0f5fd','#c0e2ea','#236285','#ff6240','#204d8b'],
  'world-amalfi':    ['amalfi',   '#7fa145','#b2c84c','#f7cc8e','#1566aa','#ff7552','#235a9d'],
  'world-tokyo':     ['tokyo',    '#38435b','#505775','#646275','#203957','#40efff','#c02575'],
  'world-bund':      ['bund',     '#495478','#71678c','#735778','#3c416e','#ffb825','#813556'],
  'world-pyrenees':  ['pass',     '#7c8e3c','#d7a53e','#97744a','#197f8e','#ffe04f','#7a3446'],
  'world-reunion':   ['jungle',   '#174537','#80ae3b','#608333','#098375','#fcad32','#114849'],
};

export function rallyLocation(config) {
  const id=venueId(config);
  if(!Object.hasOwn(locations,id))return null;
  const [kind,base,top,sand,water,accent,team]=locations[id];
  return {id,kind,base,top,sand,water,accent,team,
    coastal:['lagoon','marina','cape','harbor','sunset','amalfi'].includes(kind),
    forest:['sawmill','forest','pass','fjord','jungle'].includes(kind),
    city:kind==='tokyo'||kind==='bund'};
}

// A single directional shadow and a cool bounce. Leave authored circuits,
// the kit and the editor's own lighting alone, even after a themed race.
export function setRallyLight(world,weather) {
  const {sun,hemisphere,renderer,scene}=world;
  if(!sun||!hemisphere||!renderer)return;
  const place=world.environment.getObjectByName('basic-grid')&&rallyLocation(world.circuit.config);
  const {kind,forest,city}=place||{};
  const gold=weather==='sunset'||kind==='sunset'||kind==='pass'||kind==='cape';
  const snow=weather==='snow'||kind==='fjord';
  const haze=weather==='fog', overcast=weather==='rain'||haze;
  const dunes=kind==='desert',pines=kind==='forest',jungle=kind==='jungle';
  // The far field falls out of focus but the car and the next apex stay sharp.
  world.renderPipeline?.setLens(pines?1.86:jungle?1.16:dunes?1.12:kind==='fjord'?1.06:0);
  world.penumbra=pines?.245:jungle?.29:dunes?.104:kind==='fjord'?.118:0;
  // A comparison with a night or volcanic study may have changed the bias.
  sun.shadow.radius=1;sun.shadow.normalBias=.035;sun.shadow.bias=-.00015;
  Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,far:230});
  sun.shadow.camera.updateProjectionMatrix();
  // Sun, upper and lower hemisphere, haze, key strength, fill, X/Y/Z, exposure.
  const [key,sky,bounce,mist,power,fill,x,y,z,exposure]=
    !place ? [0xffe3b2,0xe2f5ff,0x768254,0x8faaa1,3.1,2.6,-65,100,45,1.15] :
    world.circuit?.config?.brasil==='quedas' ? [0xdfeafa,0xd2eff3,0x558479,0xa2beb5,2.14,2.42,-49,81,23,1.03] :
    world.circuit?.config?.brasil ? [0xffdfac,0xc4f2ff,0x968470,0xffddbb,3.81,2.07,-76,67,41,1.06] :
    world.circuit?.config?.japan==='lake' ? [0xffdba7,0xd4e5ff,0xc78986,0xffd2b1,3.98,2.06,-79,45,61,1.08] :
    world.circuit?.config?.japan==='pass' ? [0xffebd3,0xc0d5ff,0x8094a2,0x9faebe,1.93,2.14,-68,83,39,1.04] :
    world.circuit?.config?.japan==='train' ? [0xa3baff,0x8baaff,0xb38592,0x546a98,1.31,1.3,-59,52,72,1.08] :
    world.circuit?.config?.sweden ? [0xffdfae,0xc0d8ff,0x849578,0xf2d9a7,3.83,2.23,-72,74,51,1.06] :
    world.circuit?.config?.spring ? [0xffbb7a,0xa5c4ff,0xb48187,0xffccae,4.32,2.09,-82,46,52,1.06] :
    city ? [kind==='tokyo'?0xaccdff:0xffbdd8,0x9cc7ff,0xb76f93,kind==='tokyo'?0x273759:0x60456c,2.5,1.85,-86,68,41,1.08] :
    jungle&&!haze ? [0xffedc1,0xb6d7ec,0x78a685,0xffedbd,3.95,1.94,-47,74,84,1.09] :
    overcast ? [0xdeecff,0xd1e8ff,0x869ea4,haze?0xc9d6da:0x819ea9,2.05,2.66,-53,90,35,1.04] :
    kind==='fjord' ? [0xffefdb,0x99c9ff,0x8c97c4,0xc6daef,3.35,2.38,-85,72,44,1.04] :
    snow ? [0xffdcc2,0x99c9ff,0x8c97c4,0xc6daef,3.57,2.38,-102,53,38,1.04] :
    dunes ? [0xffdaac,0x928bf6,0xff845b,0xffbc89,4.78,1.49,47,69,84,1.12] :
    pines?[0xffe1ac,0x87c7ff,0x8fae75,0xffe4ad,4.72,1.59,-76,59,65,1.09]:
    gold ? [0xffb670,0xb9d2ff,0xb07883,0xffbe97,4.45,2.18,-97,52,57,1.16] :
    forest ? [0xffdf9c,0xbadfff,0x659665,0x9fcbb9,4.25,1.9,-82,81,48,1.12] :
      [0xffe3b4,0xc4ebff,0x74a995,0x97d7ea,3.72,2.08,-71,88,56,1.12];
  sun.color.setHex(key);sun.intensity=power;sun.shadow.intensity=!place ? .65 : jungle&&!haze ? .78 : overcast ? .44 : pines?.895:dunes?.94:kind==='fjord'?.90:.79;
  hemisphere.color.setHex(sky);hemisphere.groundColor.setHex(bounce);hemisphere.intensity=fill;
  renderer.toneMappingExposure=exposure;
  scene.background=new THREE.Color(mist);
  scene.fog=place?new THREE.Fog(mist,65,182):null;
  world.sunOffset=new THREE.Vector3(x,y,z);sun.position.copy(sun.target.position).add(world.sunOffset);
  world.mistDepth=haze?58:pines?155:jungle?157:overcast?85:city?100:forest?153:135;
  world.shadowReady=false;
}

const sat=t=>Math.min(1,Math.max(0,t));
function ramp(a,b,x){const t=sat((x-a)/(b-a));return t*t*(3-2*t);}
const tau=2*Math.PI;
const sea=-1.02;

// Signed clearance is sampled only within a local strip around each section.
// This keeps generation bounded, including hairpins and alternate road widths.
function groundField(circuit,stage,viaduct) {
  const relief=stage==='sand'?sandProfile(circuit):null;
  const box=new THREE.Box3().setFromPoints(circuit.samples).expandByScalar(64);
  const {x:x0,z:z0}=box.min;
  // Sample the tyre path finely enough to resolve the short dune crests.
  const mountain=circuit.config.saharaRoute==='cumbre';
  const spring=circuit.config.spring&&winterSites(circuit);
  const step=viaduct?1.28:spring?1.89:circuit.config.nord?1.63:mountain?2.06:circuit.config.saharaRoute?1.55:Math.max(2.15,(box.max.x-x0)/142,(box.max.z-z0)/142);
  const w=Math.ceil((box.max.x-x0)/step)+1,h=Math.ceil((box.max.z-z0)/step)+1;
  const clear=new Float32Array(w*h).fill(46);
  const shelf=mountain?new Float32Array(w*h):null;
  const thaw=spring?new Float32Array(w*h*3):null;
  const passSide=!spring&&circuit.config.nord?new Float32Array(w*h):null;
  const trail=stage?new Float32Array(w*h*3):null;
  const heights=stage?new Float32Array(w*h):null;
  const dunes=circuit.config.saharaRoute?circuit.layout.sections.filter(s=>s.spec.id==='bumps'):[];
  const wind=dunes.length?new Float32Array(w*h):null;
  for(let k=0;k<circuit.count;k+=3) {
    const p=circuit.samples[k],half=circuit.widthAt(k/circuit.count)*.5;
    const end=circuit.samples[Math.min(k+3,circuit.count)];
    const dx=end.x-p.x,dz=end.z-p.z,len=Math.hypot(dx,dz)||1;
    const slope=stage?Math.tan(circuit.at(k/circuit.count).bank||0):0;
    const m=k*circuit.length/circuit.count;
    // The upper road is its own mesh. Never imprint it in the lower bed.
    if(viaduct&&m>viaduct.span.from&&m<viaduct.span.to)continue;
    const rough=dunes.reduce((value,s)=>Math.max(value,ramp(s.from-8,s.from+1,m)*(1-ramp(s.to-1,s.to+8,m))),0);
    const gx=(p.x-x0)/step,gz=(p.z-z0)/step,r=(half+46)/step;
    const endX=Math.min(w-1,Math.floor(gx+r)),endZ=Math.min(h-1,Math.floor(gz+r));
    for(let j=Math.max(0,Math.ceil(gz-r));j<=endZ;j++){
      const dz2=(j-gz)*(j-gz);
      for(let i=Math.max(0,Math.ceil(gx-r));i<=endX;i++){
        const index=i+j*w;
        if(!stage){
          clear[index]=Math.min(clear[index],Math.sqrt(dz2+(i-gx)*(i-gx))*step-half);
          continue;
        }
        const x=(i-gx)*step,z=(j-gz)*step;
        const t=sat((x*dx+z*dz)/(len*len));
        const d=Math.sqrt((x-t*dx)**2+(z-t*dz)**2)-half;
        if(d>=clear[index])continue;
        clear[index]=d;
        if(wind)wind[index]=rough;
        const side=(x*dz-z*dx)/len;
        if(passSide)passSide[index]=Math.sign(side)*dz/len;
        if(shelf){
          // The slope faces the central ridge on the ascent and switches
          // aspect across the pass. Blend through the hairpins.
          const face=(2*ramp(.48,.56,m/circuit.length)-1)*dz/len;
          shelf[index]=face*Math.sign(side);
        }
        trail[index*3]=side;trail[index*3+1]=half;
        const metres=(k+3*t)*circuit.length/circuit.count;
        if(thaw){
          thaw[index*3]=metres;
          // 0..1 is snow coverage, 1..2 adds depth on fully covered sections.
          thaw[index*3+1]=springSnow(spring,metres)+powderAt(spring,metres);
          thaw[index*3+2]=ramp(spring.tunel-2,spring.tunel+5,metres)*(1-ramp(spring.rampa-6,spring.rampa+2,metres));
        }
        heights[index]=p.y+t*(end.y-p.y)+slope*side+bankHeight(stage,d,metres);
        if(relief&&d<-.35)heights[index]+=relief(metres,side,d,(end.y-p.y)/len);
      }
    }
  }
  return {x0,z0,w,h,step,clear,trail,heights,wind,shelf,passSide,thaw};
}

// A tiny seamless tile adds directional wind ripples on dunes and broken
// flecks on turf. It's shared across the entire terrain with mip filtering.
function grit(random,sand) {
  const n=128,data=new Uint8Array(n*n*4);
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
    const u=tau*i/n,v=tau*j/n;
    const wave=Math.sin(v*13+Math.sin(2*u+v)*1.6+Math.sin(3*u-v)*.44);
    const value=sand?221+wave*17+random()*14:204+random()*47;
    data[k++]=value;data[k++]=value;data[k++]=value;data[k++]=255;
  }
  const map=new THREE.DataTexture(data,n,n);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

// Mild, depth-coloured water. The foam follows the actual triangles of the
// beach. This is a single opaque pass with no screen copy or reflection probe.
function waterSheet(root,position,index,place,land) {
  const points=position.slice(),depth=new Float32Array(points.length/3),triangles=[],exposed=[];
  for(let i=0;i<depth.length;i++){
    depth[i]=sea-points[i*3+1];points[i*3+1]=sea;
  }
  for(let k=0;k<index.length;k+=3){
    if(depth[index[k]]>0||depth[index[k+1]]>0||depth[index[k+2]]>0)
      triangles.push(index[k],index[k+1],index[k+2]);
    if(depth[index[k]]<.04||depth[index[k+1]]<.04||depth[index[k+2]]<.04)
      exposed.push(index[k],index[k+1],index[k+2]);
  }
  if(!triangles.length)return;
  land.setIndex(exposed);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(points,3));
  g.setAttribute('shoreDepth',new THREE.BufferAttribute(depth,1));
  g.setIndex(triangles);g.computeVertexNormals();
  const mat=new THREE.MeshLambertMaterial({color:place.water});
  if(place.kind==='bund')mat.defines={RIVER_LIGHTS:1};
  if(place.kind==='desert'&&place.bankRelief!==false)mat.defines={OASIS:1};
  const clock=root.userData.clock;mat.userData.waveTime=clock;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.waveTime=clock;
    shader.vertexShader='attribute float shoreDepth; varying vec3 vBay;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vBay=vec3(position.xz,shoreDepth);');
    shader.fragmentShader='varying vec3 vBay; uniform float waveTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>
      // Break up the wave fronts in both axes. Fine ripples disappear in
      // the distance instead of aliasing into an ordered grid of dots.
      vec2 bay=vBay.xy;
      float t=waveTime;
      float bend=sin(dot(bay,vec2(.38,-.21))+.49*t)+.46*sin(dot(bay,vec2(.71,.54))-.37*t);
      float smallWave=sin(bay.x*.61+bay.y*2.42+bend*2.52+t*1.72);
      float swell=sin(bay.y*.97-bay.x*.17+1.52*bend-t*.89);
      float grain=sin(bay.y*6.8+bay.x*.86+3.1*smallWave+swell*2.8+t*2.35);
      float depth=vBay.z+.054*swell+.035*smallWave;
      float shore=1.-smoothstep(.0,1.66,depth);
      float foam=1.-smoothstep(.025,.116+.042*grain,depth);
      foam+=.34*(1.-smoothstep(0.,.053,abs(depth-.26-.044*swell)))*smoothstep(-.63,.9,bend);
      float shine=smoothstep(1.98,2.91,grain+swell+smallWave)*(1.-smoothstep(.13,.52,fwidth(bay.y)));
      diffuseColor.rgb*=.72+.084*swell+.062*smallWave+.028*grain;
      diffuseColor.rgb+=vec3(.028,.28,.17)*shore+vec3(.68,.89,.85)*(foam*.87+shine*.54);
      #ifdef OASIS
        // Moving facets in clear, shallow turquoise water. Pace each
        // crest separately; fine foam thins to glints out in the bay.
        float shoal=1.-smoothstep(.04,1.09,depth);
        float caustic=abs(.53*swell+.35*smallWave+.27*grain);
        float gleam=(1.-smoothstep(.0,.13+.19*fwidth(caustic),caustic))*smoothstep(.32,.86,bend);
        vec3 lake=mix(vec3(.002,.292,.51),vec3(.018,.64,.7),shoal+.027*grain);
        lake*=.94+.081*swell+.054*smallWave+.033*grain;
        lake+=vec3(.12,.32,.25)*gleam*(.17+.45*shoal)+vec3(.77,.83,.79)*(.03*foam+.26*shine);
        diffuseColor.rgb=lake;
      #endif
      #ifdef RIVER_LIGHTS
        float tower=sin(bay.x*.64+swell*.39+smallWave*.18);
        vec3 colour=mix(vec3(.06,.52,.89),vec3(1.,.18,.32),smoothstep(-.75,.7,tower));
        diffuseColor.rgb+=colour*smoothstep(.42,.98,abs(tower))*(.12+.12*grain)*(.62+.38*smallWave);
      #endif`);
  };
  const water=new THREE.Mesh(g,mat);water.name='rally-water';water.receiveShadow=true;
  root.add(water);
}


// Dry, windward banks. The small features are described in ground metres,
// with a cast length proportional to the height of the local lip. The sign
// of the derivative follows the outside of each bend, independently of view.
const canyonFloor=`
  vec2 uvx=dFdx(q),uvy=dFdy(q);
  vec2 slopeDir=vec2(uvy.y,-uvy.x)*dFdx(vTrail.z)-vec2(uvx.y,-uvx.x)*dFdy(vTrail.z);
  float direct=dot(normalize(slopeDir+vec2(.000001)),vec2(.488,.873))*sign(uvx.x*uvy.y-uvx.y*uvy.x);
  float sandGrain=texture2D(map,vMapUv*vec2(2.33,1.75)).g-.89;
  float ripple=sin(dot(q,vec2(3.12,4.91))+.67*wind+1.36*waves);
  float ledges=sin(q.y*2.04-q.x*1.29+.58*wind)+.55*sin(q.y*3.7+q.x*2.33+waves);
  float erosion=.185*waves+.099*breath+.048*wind+.036*ledges+sandGrain*.56;
  float edge=vTrail.z+erosion;
  float ridge=smoothstep(-.9,.92,ledges+.38*waves);
  float height=.485+.43*breath+.32*ridge+.26*waves;
  float sunward=max(0.,direct);
  float foot=edge+.06+sunward*clamp(height,.048,1.37)*.76+.064*ledges;
  float lipShade=smoothstep(-.158,.092,foot)*(1.-smoothstep(-.07,.26,edge));
  float stepFace=smoothstep(-.26,.03,edge)*(1.-smoothstep(.13,.42,edge));
  float shoulder=smoothstep(.014,.35,edge)*(1.-smoothstep(.44,1.37,edge));
  float shelf=edge-1.59-.27*waves-.09*ledges;
  float scarp=smoothstep(.07,1.,.24+ledges*.44+.49*wind)*smoothstep(-.83,-.29,shelf)*(1.-smoothstep(-.15,.17,shelf));
  float lower=smoothstep(.36,1.82,edge);
  float lee=smoothstep(-.86,.0,ripple)*(.5+.5*wind);
  float folds=(.048*ripple+.028*wind+.046*waves+.069*(lee-.5))*lower;
  vec3 looseSurface=diffuseColor.rgb*vec3(1.08,.823,.67)*(1.+folds+.15*sandGrain);
  looseSurface*=1.+shoulder*(.057+.2*max(-direct,0.)+.068*ridge);
  looseSurface+=vec3(.065,.032,.013)*ridge*(1.-smoothstep(.0,.32,abs(shelf-.19)));
  float scatter=smoothstep(.027,.081,sandGrain)*smoothstep(.1,.83,ledges);
  float cuts=1.-smoothstep(.0,.36,abs(edge+.075));
  // Loose grains collapse into the grooves. Use a broad, shallow depression
  // and a soft raised shoulder, with patchy wind erosion along the track.
  float drag=clamp(.63+.21*waves+.23*breath+.048*wind+.065*ledges,.14,1.);
  float speck=texture2D(map,vMapUv*vec2(1.24,2.3)).r-.89;
  float wobble=.027*ledges+.129*sandGrain+.071*speck+.06*breath;
  float r1=a+wobble,r2=b-wobble,r3=c+.56*wobble;
  float grooves=doubleRut(r1,.135)+doubleRut(r2,.112)*.77+doubleRut(r3,.183)*.79;
  float lighter=doubleRut(r1+.142,.107)+doubleRut(r2+.135,.105)*.76+doubleRut(r3+.17,.123)*.82;
  float shoulderCut=1.-smoothstep(-1.52,-.12,edge);
  float imprint=clamp((.381*grooves+.084*lines+.107*brushed)*(drag+.42*speck),0.,.54)*shoulderCut;
  vec3 bed=bedTint*(1.113+.035*waves+.023*breath+.38*sandGrain);
  bed=bed*(1.+.176*lighter*drag*shoulderCut)*mix(vec3(1.),vec3(.37,.112,.13),imprint);
  vec3 dry=mix(bed,looseSurface,smoothstep(-.077,.394,edge));
  dry*=1.+vOchre.x*vec3(.038,.30,.49);
  // Wind-scoured, lighter sand intrudes onto the washboard in partial fans.
  float windrow=sin(dot(q,vec2(1.21,3.53))+.98*breath+1.09*waves+.21*ripple);
  float duneWash=vOchre.y*smoothstep(-.45,.9,breath+.5*waves+.17*wind);
  dry*=1.+duneWash*(.12*windrow+.038*ledges+.051);
  float ao=clamp(cuts*.29+(.32+.38*sunward)*stepFace+.38*scarp+.23*scatter*(cuts+shoulder),0.,.87);
  dry=mix(dry,dry*vec3(.215,.106,.28),ao);
  float bankShadow=clamp(sunward*(.81*lipShade+.48*stepFace+.58*scarp),0.,.95);
  dry=mix(dry,vec3(.105,.027,.098)*(.86+.21*ridge+.17*waves),bankShadow);
  // A continuous contour over the coarse bank triangles keeps the edge
  // rounded. It meets the physical water surface just below the wave lip.
  float inlet=length(vCove.xy)+.028*sin(5.8*vCove.y-3.1*vCove.x)+.016*waves;
  float shore=inlet+.007*wind+.039*sandGrain+.013*sin(q.x*1.7+q.y*.83+waterTime*1.88);
  float tintMask=smoothstep(.97,1.,vCove.z)*smoothstep(.41,1.47,vTrail.z);
  float wetSand=tintMask*(1.-smoothstep(1.13,1.28,shore));
  dry=mix(dry,dry*vec3(.74,.59,.63),wetSand*.46);
  float tide=tintMask*(1.-smoothstep(1.08,1.106,shore));
  float foam=(1.-smoothstep(.003,.026,abs(shore-1.069)))*(.46+.15*wind+.07*waves);
  worn=dry;
  wear=1.;slope=0.;
`;

const copperShade=`
  // Skylight reflected into the sand has a cool, plum cast, unlike the
  // strongly amber subsurface colour of the sun-facing slopes.
  float shade=1.-smoothstep(.14,.89,reflectedLight.directDiffuse.r/max(.001,diffuseColor.r));
  outgoingLight=mix(outgoingLight,outgoingLight*vec3(.61,.62,.94)+vec3(.013,.01,.048),shade);
  vec3 edgeWater=mix(vec3(.01,.66,.72),vec3(.03,.79,.93),smoothstep(.98,1.1,shore));
  vec3 shallow=edgeWater*(.95+.09*wind)+max(0.,foam)*vec3(.88,.97,.82);
  outgoingLight=mix(outgoingLight,shallow*(1.-.33*shade),tide);
  #include <opaque_fragment>`;

// A single tile packs two tangent normal channels, a soft canopy reflection
// and a signed-distance decal mask. The stamps are projected in metres onto
// the existing surface. No coplanar geometry, probes or transparent sorting.
let poolPixels;
function puddleMap(){
  const n=512,tile=28;
  if(!poolPixels){
    const pixels=poolPixels=new Uint8Array(n*n*4);
    const put=v=>Math.round(255*sat(v));
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=tau*x/n,v=tau*y/n,k=(x+y*n)*4;
      const s=Math.sin(6*u+3*v+.9*Math.sin(4*v)),t=Math.cos(2*u-5*v+.8*Math.sin(u));
      const ripples=.63*Math.sin(17*u+11*v+s*1.7)+.29*Math.cos(29*v+17*u+t);
      const swell=.64*Math.cos(12*v-5*u+t*2)+.32*Math.sin(22*v+6*u+s);
      pixels[k]=put(.5+.29*ripples+.11*s);pixels[k+1]=put(.5+.34*swell+.11*t);
      pixels[k+2]=put(.5+.23*s+.22*t+.078*ripples+.057*swell);
    }
    // Groups of overlapping prints with recessed lobes and different axes.
    const stamps=[
      [1.46,-8.62,1.07,1.37],[2.08,-7.63,.78,.82],[.51,-7.88,.67,.59],
      [-3.34,1.02,.83,.81],[-2.65,.52,.59,.86],[-3.89,1.57,.46,.69],
      [-.14,5.95,.98,.53],[.66,5.66,.52,.57],[-.89,6.24,.59,.45],
      [2.75,8.91,.42,.71],[2.59,8.54,.52,.39],
      [-2.26,13.1,.93,.79],[-1.37,12.83,.78,.66],[-.64,13.18,.45,.44],
      [-6.57,-6.06,1.02,.62],[-7.05,-6.75,.74,.76],[-8.99,-.41,.87,.65],
      [-10.25,7.3,1.58,.93],[-11.39,7.8,.7,.68],[-7.16,9.53,.65,.41],
      [6.95,1.61,.86,1.16],[6.47,2.55,.58,.71],[8.21,10.67,.86,.78],
      [10.61,-5.28,1.47,.68],[9.72,-5.84,.93,.54],[11.52,4.6,.66,1.12],
      [4.22,-3.42,.47,.5],[4.61,-3.15,.56,.42],[5.71,14.53,.77,.54]
    ];
    for(const [x,z,w,h] of stamps){
      const cx=(.5+x/tile)*n,cy=(.5+(z-3)/tile)*n,extent=Math.ceil((Math.max(w,h)+1.12)*n/tile);
      for(let j=Math.floor(cy)-extent;j<=cy+extent;j++)for(let i=Math.floor(cx)-extent;i<=cx+extent;i++){
        const k=((i&(n-1))+n*(j&(n-1)))*4;
        const dx=(i-cx)*tile/n,dz=(j-cy)*tile/n;
        const d=(1-Math.hypot((dx-.16*dz)/w,dz/h))*Math.min(w,h);
        const ink=.5+.84*d+.095*(pixels[k+2]/255-.5)+.021*Math.sin(dx*11+dz*8+x);
        pixels[k+3]=Math.max(pixels[k+3],put(ink));
      }
    }
  }
  const map=new THREE.DataTexture(poolPixels,n,n);
  map.name='reunion-ripple-normal-canopy-decals';
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;
  map.anisotropy=4;map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

const jungleFloor=`
  float margin=vTrail.z+.158*waves+.098*breath+.044*wind;
  float path=1.-smoothstep(-.121,.089,margin);
  float rising=smoothstep(-.5,.36,margin)*(1.-smoothstep(.38,1.83,margin));
  float dirt=texture2D(map,vMapUv*.89).g-.887;
  vec3 clay=bedTint*(1.031+.035*waves+.044*dirt-.092*brushed-.45*min(lines,1.05)+.155*rim);
  clay*=1.-.15*smoothstep(-1.39,.17,margin);
  clay*=1.-.28*smoothstep(-.53,.01,margin)*smoothstep(-.76,1.,waves+.62*breath);
  vec3 turf=diffuseColor.rgb/max(.55,texture2D(map,vMapUv).g);
  turf*=vec3(1.25,1.05,.898)*(1.+.051*waves+.042*breath+.127*rising+.019*dirt);
  diffuseColor.rgb=mix(turf,clay,path);
  diffuseColor.rgb*=1.-.145*(1.-smoothstep(.067,.46,abs(margin+.098)));

  // Distort the painted edge gently, separately from the moving water.
  vec2 localXZ=q-decalFrame.xy;
  vec2 tileUV=vec2(dot(localXZ,decalFrame.zw),dot(localXZ,vec2(-decalFrame.w,decalFrame.z))-3.)/28.+.5;
  vec2 poolUV=tileUV+.0031*vec2(wind,waves)+.0089*vec2(breath,waves);
  float dryPatch=smoothstep(.52,1.12,waves+.68*sin(q.y*.17+q.x*.30));
  float bank=min(texture2D(pools,poolUV).a-.5-.14*dryPatch-.044*wind,(-margin-.16)*.65);
  float px=clamp(fwidth(bank),.024,.19);
  float fill=smoothstep(-px*.58,px*.58,bank);
  float damp=smoothstep(-.16,-.028,bank);
  diffuseColor.rgb*=1.-.392*damp;
  vec2 edgeGrad=vec2(dFdx(bank),dFdy(bank));
  float rimSide=dot(edgeGrad,vec2(.59,-.81))/max(.004,length(edgeGrad));
`;

const jungleReflection=`
  float cover=1.-smoothstep(.19,.81,reflectedLight.directDiffuse.r/max(.001,diffuseColor.r));
  outgoingLight*=mix(vec3(1.),vec3(.83,.846,1.02),cover);
  if(bank>-.22){
    vec2 rippleUv=q*.075;
    vec2 perturb=texture2D(pools,rippleUv+vec2(poolTime*.008,poolTime*.013)).rg-.5;
    perturb+=.53*(texture2D(pools,rippleUv.yx*.44-vec2(poolTime*.012,0.)).gr-.5);
    vec3 waterN=normalize(vec3(perturb.x*.038,1.,perturb.y*.038));
    vec3 ray=normalize(vec3(q.x,waterY,q.y)-cameraPosition);
    vec3 refl=reflect(ray,waterN);
    float leaves=texture2D(pools,q*.019+refl.xz*.34+refl.y*.23).b;
    float canopy=smoothstep(.24,.89,leaves+.055*waves+.14*cover);
    float fresnel=pow(1.-clamp(dot(-ray,waterN),0.,1.),3.);
    vec3 sky=mix(vec3(.312,.401,.408),vec3(.59,.69,.704),fresnel+.15);
    vec3 water=mix(sky,vec3(.08,.123,.095),canopy*.89);
    water=mix(water,vec3(.098,.067,.043),.112+.32*cover+.224*smoothstep(1.25,4.54,abs(lateral)));
    float rimLight=(1.-smoothstep(.002,.056+px*.84,abs(bank-.047)));
    float glint=smoothstep(.58,.94,rimSide+.31*wind+.57*perturb.x)*smoothstep(-.65,.87,wind);
    water+=vec3(.56,.53,.47)*rimLight*(glint+.045)*(1.-cover*.51);
    float glimmer=smoothstep(.39,.62,perturb.y+.21*sin(11.*q.x+9.*q.y+poolTime*2.));
    water+=.062*glimmer*(1.-cover);
    water=mix(outgoingLight*.75,water,.51+.49*smoothstep(.0,.2,bank));
    outgoingLight=mix(outgoingLight,water,fill);
  }
  #include <opaque_fragment>`;

// The worn ribbon is a field on the terrain, not a second, hard-edged mesh.
// Use world space for wind, with the lateral coordinate continuous across
// the lap seam. Separate sets of tracks wander and overlap on the same soil.
// Wet, worn tarmac under melting snow. The same route-space attributes
// place the paint through hairpins and the ceiling lamps through the bore.
const thawRoad=`
  float tarmac=(1.-smoothstep(-.26,.02,vTrail.z+.055*waves+.031*wind))*
                (1.-smoothstep(.08,.97,vThaw.y+grit+.082*waves));
  float puddles=smoothstep(.56,1.07,.72*breath+.36*waves+.36*wind+.54*grit+.09*abs(lateral));
  float mottled=texture2D(map,vMapUv*3.3).r;
  float aa=clamp(fwidth(lateral),.025,.32);
  vec3 tar=vec3(.119,.143,.175)*(.91+.076*waves+.52*grit+.33*(mottled-.83)-.096*brushed);
  vec3 reflection=mix(vec3(.22,.34,.52),vec3(.77,.61,.48),.55+.39*breath);
  tar=mix(tar,reflection,puddles*(1.-vThaw.z)*.61);
  float border=1.-smoothstep(.052,.072+aa,abs(vTrail.z+.54));
  float center=(1.-smoothstep(.051,.066+aa,abs(lateral)))*(1.-smoothstep(1.46,1.71,abs(mod(vThaw.x,7.)-3.5)));
  float opacity=clamp(.72+grit*2.4+wind*.1,.24,.91);
  tar=mix(tar,vec3(.86,.85,.79),border*opacity);
  tar=mix(tar,vec3(1.,.65,.13),center*opacity);
  float slush=smoothstep(.22,1.3,vTrail.z+1.48+.21*wind+.28*waves+.19*breath+grit);
  float driftBank=smoothstep(.36,.84,breath*.32+.36*waves+.29*wind+.37*grit);
  float verge=(1.-smoothstep(.05,1.29,vTrail.z))*max(0.,1.-vThaw.y)*(1.-vThaw.z);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.175,.16)*(.85+.21*waves),verge*.79);
  diffuseColor.rgb=mix(diffuseColor.rgb,tar,tarmac*(1.-slush*driftBank*(1.-vThaw.z)));
`;

const boreLight=`
  float falloff=abs(mod(vThaw.x,8.)-4.);
  float pool=exp(-falloff*falloff*.23)*smoothstep(.0,6.5,abs(lateral));
  outgoingLight+=vThaw.z*vec3(.49,.67,1.)*(.035+.133*pool);
  #include <opaque_fragment>`;

function paintTrail(material,type,relief,wet,clock,ice,spring){
  const sand=type==='sand',snow=type==='snow';
  const tint=new THREE.Color(sand?'#ff9c4f':wet?'#a45f37':'#9dc1e4');
  if(sand)material.userData.bedTint=tint;
  const pools=wet&&puddleMap();
  if(wet)material.addEventListener('dispose',()=>pools.dispose());
  material.customProgramCacheKey=()=> 'rally-ground-'+type+'-'+Number(relief)+'-'+Number(!!wet)+(ice?.lake?'-lake':spring?'-spring':'');
  material.userData.thaw=!!spring;
  material.onBeforeCompile=shader=>{
    if(relief||wet)shader.uniforms.bedTint={value:tint};
    if(ice){
      shader.uniforms.iceBasin={value:new THREE.Vector4(ice.x,ice.z,ice.normal.x,ice.normal.z)};
      shader.fragmentShader='uniform vec4 iceBasin;\n'+shader.fragmentShader;
    }
    if(sand&&relief){
      shader.uniforms.waterTime=clock;
      shader.vertexShader='attribute vec3 cove; varying vec3 vCove; attribute vec2 ochre; varying vec2 vOchre;\n'+shader.vertexShader
        .replace('#include <uv_vertex>','#include <uv_vertex>\n vCove=cove; vOchre=ochre;');
      shader.fragmentShader='uniform float waterTime; varying vec3 vCove; varying vec2 vOchre;\n'+shader.fragmentShader;
    }
    if(wet){
      shader.uniforms.pools={value:pools};
      shader.uniforms.decalFrame={value:new THREE.Vector4(wet.x,wet.z,wet.normal.x,wet.normal.z)};
      shader.uniforms.poolTime=clock;
      shader.vertexShader='varying float waterY;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n waterY=position.y;');
    }
    if(spring){
      shader.vertexShader='attribute vec3 aThaw; varying vec3 vThaw;\n'+shader.vertexShader
        .replace('#include <uv_vertex>','#include <uv_vertex>\n vThaw=aThaw;');
      shader.fragmentShader='varying vec3 vThaw;\n'+shader.fragmentShader;
    }
    shader.vertexShader='attribute vec3 aTrail; varying vec3 vTrail; varying vec2 vDune;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vTrail=aTrail;
        vDune=position.xz;`);
    shader.fragmentShader=`
      ${relief||wet?'uniform vec3 bedTint;':''}
      ${wet?'uniform sampler2D pools; uniform vec4 decalFrame; uniform float poolTime; varying float waterY;':''}
      varying vec3 vTrail;
      varying vec2 vDune;
      float doubleRut(float x,float width){
        float dist=abs(abs(x)-.73);
        float aa=min(.4,fwidth(x));
        return 1.-smoothstep(width*.2,width+aa,dist);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 q=vDune;
      float lateral=vTrail.x;
      float breadth=vTrail.y;
      float waves=sin(q.x*.46+q.y*.16)+cos(q.y*.73-q.x*.27);
      float breath=sin(q.y*.23+q.x*.21+waves*.18);
      float wear=1.-smoothstep(-2.05,1.38,vTrail.z+.33*waves+.32*breath);
      float swale=1.28*sin(q.y*.11+q.x*.084)+.92*cos(q.y*.071-q.x*.15);
      float a=lateral-swale*.8;
      float b=lateral-breadth*.53+1.27*sin(q.y*.135-q.x*.101)+.11*breath;
      float c=lateral+breadth*.51+1.06*cos(q.x*.18+q.y*.16)+.16*breath;
      float lines=doubleRut(a,.22)*.93+doubleRut(b,.19)*.72+doubleRut(c,.25)*.65;
      float brushed=doubleRut(a,.71)+doubleRut(b,.65)+doubleRut(c,.77);
      float rim=doubleRut(a+.14,.13)+doubleRut(b+.18,.14)+doubleRut(c+.19,.13);
      float textureWeight=.72+.18*waves+.21*sin(q.x*1.43+q.y*.82);
      float wind=sin(q.x*2.24+q.y*1.8+.71*waves);
      float patches=.68+.15*breath+.19*sin(q.x*.55-q.y*.23)+.08*wind;
      lines*=patches;
      rim*=patches;
      brushed*=patches;
      vec3 worn=diffuseColor.rgb;
      ${wet?'':sand?`
        worn=mix(worn,vec3(.615,.264,.075),.67);
        // The bed is compacted while ripples remain on the loose sand.
        worn*=.97+.021*waves-.108*brushed;
        worn+=vec3(.016,.011,.006)*wind;
        worn+=vec3(.12,.085,.038)*rim*textureWeight;
        worn*=1.-.39*min(1.,lines)*textureWeight;
      `:snow?`
        worn=mix(worn,vec3(.31,.51,.77),.73);
        worn*=.985+.028*waves-.08*brushed;
        worn+=vec3(.11,.135,.15)*rim;
        worn*=1.-.41*min(1.,lines)*textureWeight;
      `:`
        worn=mix(worn,vec3(.173,.075,.034),.68);
        worn*=1.-.09*brushed-.34*min(1.,lines);
        worn+=vec3(.066,.034,.012)*rim;
        float puddle=smoothstep(1.58,1.81,waves+.43*breath-.62*brushed+.15*wind);
        worn=mix(worn,vec3(.22,.22,.26)+.017*sin(7.*waves+q.y*5.),puddle*.67);
      `}
      // Broad ambient occlusion in the trough, no painted outline.
      float slope=1.-smoothstep(.12,2.35,abs(vTrail.z+.27*waves+.17*breath));
      ${sand&&relief?canyonFloor:relief?`
        // Broken dune lips and powder banks. A world-space normal to the
        // footprint makes the shadow stay on the sunward side through turns.
        float grit=texture2D(map, vMapUv*vec2(1.83,1.27)).r-.886;
        float lens=sin(q.y*2.63-q.x*1.93+.85*wind);
        float eroded=.24*waves+.12*breath+.073*wind+.038*lens+grit*.76;
        float edge=vTrail.z+eroded;
        vec2 uvx=dFdx(q),uvy=dFdy(q);
        vec2 crossD=vec2(uvy.y,-uvy.x)*dFdx(vTrail.z)-vec2(uvx.y,-uvx.x)*dFdy(vTrail.z);
        float direct=dot(normalize(crossD+vec2(.000001)),vec2(-.505,.863))*sign(uvx.x*uvy.y-uvx.y*uvy.x);
        float occlusion=smoothstep(-1.18,-.14,edge)*(1.-smoothstep(-.04,.47,edge));
        float face=smoothstep(-.32,.22,edge)*(1.-smoothstep(.26,.96,edge));
        float gleam=smoothstep(.08,.69,edge)*(1.-smoothstep(.7,1.77,edge));
        float shift=.22*sin(q.y*.45+q.x*.18+waves*.27);
        float drift=doubleRut(lateral+.79*sin(q.x*.23+q.y*.076)+.22*breath,.085);
        float tracks=doubleRut(a,.11)*.67+doubleRut(b,.09)*.86+doubleRut(c,.105)*.71+.65*drift;
        float lip=doubleRut(a+.11,.08)*.6+doubleRut(b+.09,.075)*.78+doubleRut(c+.109,.085)*.71;
        float rutPatch=clamp(.68+.13*waves+shift+.07*wind+grit,0.,1.);
        float tireShade=(1.-smoothstep(-1.68,-.15,edge))*rutPatch;
        vec3 bed=bedTint*(1.04+.027*waves+.021*breath+.33*grit);
        bed*=1.+tireShade*(.32*lip-.445*min(1.46,tracks)-.124*brushed);
        float ripple=sin(dot(q,vec2(3.12,4.91))+.63*wind+1.33*waves);
        vec3 looseSurface=diffuseColor.rgb*(1.035+.052*ripple+.037*waves+.046*wind);
        vec3 ambientOcclusion=vec3(.30,.49,.76);
        ${spring?`
        float powder=clamp(vThaw.y-1.,0.,1.);
        float driftFold=sin(q.x*.64+q.y*.35+.8*breath+wind);
        bed=mix(bed,looseSurface*(1.+.032*driftFold+.065*grit),powder*(.81+.05*wind));
        occlusion*=1.-.64*powder;
        `:''}
        worn=mix(bed,looseSurface,smoothstep(-.4,.55,edge));
        worn=mix(worn,worn*ambientOcclusion,occlusion*(.24+.52*max(0.,direct)) +face*.6*max(0.,direct));
        worn*=1.+(.38*max(0.,-direct)-.055)*face+gleam*(.094+.08*breath);
        worn+=vec3(.07,.053,.036)*smoothstep(.66,.96,wind)*gleam;
        // Alpine lake or short frozen stream. Fractures follow the ice basin.
        vec2 floe=(q-iceBasin.xy)*${ice?.lake?'vec2(.080,.034)':'.29'};
        vec2 iceUV=vec2(dot(floe,iceBasin.zw),dot(floe,vec2(-iceBasin.w,iceBasin.z)));
        float distanceToSnow=length(iceUV*vec2(1.08,1.13))+.046*waves+.021*lens-.041*wind;
        float iceMask=(1.-smoothstep(.897,1.017,distanceToSnow))*smoothstep(1.01,1.41,edge);
        ${ice?.lake?`
        float cracks=0.;
        if(iceMask>0.){
          vec2 shard=iceUV*vec2(2.3,4.9)+.032*vec2(lens,wind);
          vec2 cell=floor(shard),f=fract(shard);
          float nearest=8.,second=8.;
          for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
            vec2 b=vec2(float(i),float(j)),id=cell+b;
            vec2 seed=fract(vec2(dot(id,vec2(51.37,15.91)),dot(id,vec2(35.86,73.4))));
            vec2 delta=b+.09+.82*fract(seed.yx*seed*97.83+seed*3.3)-f;
            float r=dot(delta,delta);
            second=min(second,max(r,nearest));
            nearest=min(nearest,r);
          }
          cracks=(1.-smoothstep(.0,.032,second-nearest))*smoothstep(-.39,.82,.54*waves+.46*wind+.19);
        }
        `:`
        float fracture=abs(sin(iceUV.x*5.67+iceUV.y*2.39+.19*wind+.043*lens));
        float seam=abs(sin(iceUV.x*1.45-iceUV.y*4.07+.37*waves+.11*lens));
        float cracks=1.-smoothstep(.0,.055+min(.16,fwidth(fracture))*.45,min(fracture,seam));
        `}
        float shelf=smoothstep(.41,.97,distanceToSnow);
        vec3 glacier=mix(vec3(.039,.327,.61),vec3(.38,.751,.869),shelf);
        glacier+=vec3(.17,.24,.24)*(cracks*(.63+.28*waves)+.12*wind+.063*lens+.39*grit);
        glacier*=1.-.42*smoothstep(.71,1.,distanceToSnow)*max(0.,direct);
        worn=mix(worn,glacier,iceMask);
        wear=1.;slope=0.;
      `:''}
      ${wet?jungleFloor:'diffuseColor.rgb=mix(diffuseColor.rgb,worn,wear)*(1.-slope*.052);'}
      ${spring?thawRoad:''}
    `);
    if(spring)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',boreLight);
    if(wet)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',jungleReflection);
    if(sand&&relief)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',copperShade);
  };
}

// Long stages share the vertex buffers but cull the index blocks separately.
// Keep the full position grid available to world-space props and wheel decals.
function tileGround(root,land,w){
  const g=land.geometry,src=g.index.array,blocks=new Map();
  const pos=g.attributes.position,v=new THREE.Vector3();
  for(let i=0;i<src.length;i+=3){
    const k=src[i],key=Math.floor(k/w/48)*1024+Math.floor((k%w)/48);
    let batch=blocks.get(key);
    if(!batch){batch={indices:[],bounds:new THREE.Box3()};blocks.set(key,batch);}
    for(let j=i;j<i+3;j++){
      batch.indices.push(src[j]);
      batch.bounds.expandByPoint(v.fromBufferAttribute(pos,src[j]));
    }
  }
  let first=true;
  for(const {indices,bounds} of blocks.values()){
    const geo=first?g:new THREE.BufferGeometry();
    if(!first){
      for(const [name,attr] of Object.entries(g.attributes))geo.setAttribute(name,attr);
      const tile=new THREE.Mesh(geo,land.material);
      tile.receiveShadow=true;tile.name='sahara-ground-tile';root.add(tile);
    }
    geo.setIndex(indices);geo.boundingBox=bounds;
    geo.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
    first=false;
  }
}

// Extend the very same painted asphalt, lane dashes and grit onto the
// raised deck. Its final cross-section ends exactly at the take-off line.
function addLaunchDeck(root,circuit,span,material){
  const n=Math.ceil((span.lip-span.start)/.7),pos=[],uv=[],rgb=[],trail=[],thaw=[],idx=[];
  for(let i=0;i<=n;i++){
    const m=span.start+(span.lip-span.start)*i/n,p=span.point(m),half=circuit.widthAt(m/circuit.length)/2;
    for(const j of [-1,0,1]){
      const side=j*half,x=p.x+side*p.normal.x,z=p.z+side*p.normal.z;
      pos.push(x,p.y+.008,z);uv.push((x*.86-z*.51)/11,(z*.86+x*.51)/11);rgb.push(.83,.89,1);
      trail.push(side,half,Math.abs(side)-half);thaw.push(m,0,0);
      const k=pos.length/3-1;
      if(i&&j>-1)idx.push(k-4,k-1,k-3,k-3,k-1,k);
    }
  }
  const g=new THREE.BufferGeometry();
  for(const [key,data] of Object.entries({position:pos,uv,color:rgb,aTrail:trail,aThaw:thaw}))
    g.setAttribute(key,new THREE.Float32BufferAttribute(data,key==='uv'?2:3));
  g.setIndex(idx);g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,material);
  mesh.name='sol-viaduct';mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
}

function makeTerrain(circuit,root,place,random) {
  const crossing=timberCrossing(circuit);
  const spring=circuit.config.spring&&winterSites(circuit),pass=!spring&&winterSites(circuit);
  const span=spring?.span;
  const viaduct=circuit.config.nordLoop?
    bridgeSite(circuit,circuit.layout.sections.find(s=>s.spec.kind==='bridge'),false):null;
  const bridges=crossing?[crossing]:[];
  const lake=pass&&circuit.at((pass.cascada+76)/circuit.length,18.52);
  if(pass){
    lake.lake=true;
    crossing.name='fjord-trestle';
    bridges.push(bridgeSite(circuit,circuit.layout.sections[circuit.config.nord.piedra+1],false));
  }
  const stage=stageType(circuit.config);
  const wet=stage==='mud'&&place.wetland!==false;
  const {x0,z0,w,h,step,clear,trail,heights,wind,shelf,passSide,thaw}=groundField(circuit,stage,viaduct);
  const loose=new THREE.Color(stage==='snow'?'#ecf7ff':stage==='sand'?'#ffc681':'#985532');
  const {kind,coastal,city}=place,desert=kind==='desert',fjord=kind==='fjord';
  const position=new Float32Array(w*h*3),rgb=new Float32Array(w*h*3),uv=new Float32Array(w*h*2),index=[];
  const base=new THREE.Color(place.base),ridge=new THREE.Color(place.top),sand=new THREE.Color(place.sand);
  const ridgeTint=new THREE.Color();
  const color=new THREE.Color(),cx=x0+(w-1)*step*.5,cz=z0+(h-1)*step*.5;
  const inlet=desert?circuit.at(.075,circuit.widthAt(.075)/2+23):null;
  // Sheltered coves in the sand. Project each small bay in the road's
  // tangent frame and use the same deformed vertices for depth and props.
  const coves=desert&&place.bankRelief!==false?[
    ...(circuit.config.saharaRoute==='macizo'?[[112,1,9.3,7.2,10.8]]:
      [[42,1,8.3,6.64,11.4],[78,-1,9.6,7.2,13.4],[164,-1,8.2,6.76,8.34]]),
    [353,-1,9.4,7.85,14.4],[488,1,8.2,6.5,11.9],[574,1,10.4,8.9,10.65],
    ...(crossing?[[739,-1,10,8.3,16],[808,1,8.7,7.2,10.5]]:[]),
    ...(circuit.config.saharaRoute==='macizo'?[[1139,1,11,9.7,17],[1352,-1,8.7,7.5,12],[1504,1,9,7.4,16]]:[])
  ].filter(([m])=>!crossing||m<crossing.span.from-40||m>crossing.span.to+40).map(([meters,side,d,w,l])=>{
    const t=(meters/circuit.length)%1;
    const point=circuit.at(t,side*(circuit.widthAt(t)*.5+d));
    return {...point,w,l};
  }):[];
  const cove=coves.length?new Float32Array(w*h*3):null;
  const ochre=cove?new Float32Array(w*h*2):null;
  const apron=(a,n)=>a===0?-160:a===n-1?160:0;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++) {
    const k=i+j*w,x=x0+i*step,z=z0+j*step,d=clear[k];
    const ripple=Math.sin(x*.22+z*.14+Math.sin(z*.067));
    const wave=.48+.24*ripple+.23*Math.sin(z*.19-x*.08)+random()*.055;
    const cut=ramp(step*1.46+1,10,d),rise=ramp(7,31,d);
    let y=0;
    color.copy(base).lerp(ridge,sat(wave));
    if(coastal||kind==='bund'){
      const shore=d+2.2*ripple+1.2*Math.sin(z*.41);
      y=.68*wave-(2.6+.4*wave)*ramp(8,21,shore);
      color.lerp(sand,ramp(4,10,shore));
      if(kind==='amalfi')y+=2.15*ramp(3,9,shore)*(1-ramp(10,16,shore));
    }else if(desert){
      // Asymmetric ridges and a basin, both outside the driving corridor.
      const crest=.5+.5*Math.sin(x*.15+z*.119+Math.sin(z*.078)*1.8);
      const oasis=Math.min(Math.hypot((x-inlet.x)*1.06,(z-inlet.z)*.87),Math.hypot((x-cx)/.84,(z-cz)/1.52),
        Math.hypot((x-cx-43)*1.56,(z-cz+9)*.63))+ripple*2;
      y=(.38+crest*crest*1.25+(8*crest*crest+3*wave)*rise)*ramp(17,31,oasis)-2.45*(1-ramp(13,23,oasis));
      color.copy(base).lerp(ridge,.12+crest*.77+wave*.11).lerp(sand,1-ramp(17,26,oasis));
    }else if(city||kind==='speedway'){
      y=wave*.22;
    }else {
      y=(.45+wave)*(.5+rise*(kind==='pass'||fjord?10:4));
      const river=Math.abs(x-cx+Math.sin(z*.11)*3);
      if(fjord&&!pass&&!viaduct&&!spring)y=y*ramp(12,28,river)-2.2*(1-ramp(10,22,river));
      color.lerp(sand,ramp(.55,.8,wave)*.32);
    }
    if(city){
      color.copy(base).lerp(ridge,wave*.7);
      const lit=1-ramp(1.3,8,d);
      color.lerp(sand,.12*lit);
      color.r+=lit*.11*(1-wave);color.b+=lit*.22*wave;
      color.g+=lit*(kind==='bund'?.039:.115)*wave;
    }else if(desert){
      y+=.53*Math.sin(x*.37+z*.26+ripple*1.42)*ramp(3,6,d);
      color.lerp(sand,(1-ramp(1.2,7,d))*.45);
    }else if(fjord){
      color.lerp(sand,.33*ramp(.13,.69,wave));
    }else if(kind==='speedway'){
      color.multiplyScalar(Math.floor((x*.82+z*.58)/6)%2===0?1:.8);
    }else if(kind==='jungle'){
      color.multiplyScalar(.78+.16*Math.sin(z*.33+x*.61));
      const spring=Math.abs(x-cx+Math.sin(z*.068)*7);
      y=y*ramp(4,16,spring)-1.92*(1-ramp(3,9,spring));
    }
    // Stretch only the unoccupied perimeter beyond the chase camera's far
    // sightline. The same coordinates feed both land and water at the seam.
    position[k*3]=x+apron(i,w);position[k*3+1]=-.09+y*cut;position[k*3+2]=z+apron(j,h);
    if(stage){
      trail[k*3+2]=d;
      const wild=ramp(5,17,d);
      position[k*3+1]=heights[k]*(1-wild)+position[k*3+1]*wild;
      if(viaduct){
        // Ocho boreal crosses at right angles. Join each abutment to the
        // upper straight while leaving a full-width snowy cut at grade.
        const {p,half,width,height}=viaduct;
        const u=Math.abs(x-p.x),v=Math.abs(z-p.z);
        if(u<half+3&&v<29){
          const weight=(1-ramp(half,half+3,u))*(1-ramp(13,29,v));
          const crest=ramp(12,half-.65,u);
          const lower=bankHeight('snow',u-width/2,z);
          const seat=height-.045+.17*ramp(width*.5-2,width*.5+2,v);
          const profile=THREE.MathUtils.lerp(lower,seat,crest)+wave*.14*crest*(1-crest);
          position[k*3+1]=THREE.MathUtils.lerp(position[k*3+1],profile,weight);
        }
      }
      if(spring){
        // A continuous crest below the five descending bends. The finish
        // forecourt stays level so the terraces and fan zone seat cleanly.
        const far=x<356?x*.694:x<844?255-.293*(x-356):x<1135?112:112-.147*(x-1135);
        const plaza=ramp(spring.fiesta-15,spring.fiesta+42,thaw[k*3]);
        const summit=Math.max(0,far)+10*wave+3.2*ripple;
        const apron=heights[k]+(.47*ripple+1.35*wave)*ramp(1,8,d)*(1-plaza);
        const high=thaw[k*3+2]*ramp(.7,9,d)*(1-ramp(19,38,d));
        position[k*3+1]=THREE.MathUtils.lerp(apron,summit,ramp(9+11*plaza,43,d))+high*(15+4*ripple);
        color.lerp(ridgeTint.setHex(0x415875),(.33+.24*wave)*ramp(1.4,8,d)*(1-plaza)+.3*high);
        // The snowfield carries on below the actual deck. Carve a broad
        // hollow with a rounded landing shoulder, never a vertical asphalt cut.
        const m=thaw[k*3];
        if(m>span.start&&m<span.land+6){
          const out=ramp(span.start+3,span.start+55,m);
          const depth=out*(1-ramp(span.lip-6,span.land-2,m))*(1-ramp(8,33,d));
          position[k*3+1]-=depth*(8.9+1.6*wave);
          const shadow=(1-ramp(-.6,1.4,Math.abs(trail[k*3]+out*6.4)-6.7))*out*(1-ramp(span.lip+1,span.land,m));
          color.multiplyScalar(1-.68*shadow-.21*depth*(1-ramp(0,8,d)));
          thaw[k*3+1]=Math.max(thaw[k*3+1],ramp(span.start+1,span.start+9,m));
        }
      }
      if(pass&&d>1){
        // A continuous ridge spans both switchback faces. Keep the road
        // samples intact, including the shelf on the exposed side.
        const ridgeHeight=Math.max(0,132-Math.abs(x+507)*.51);
        const crest=(ridgeHeight+13*wave+4*ripple)*ramp(0,65,z)*(1-ramp(570,663,z));
        const high=ramp(1,12,heights[k]);
        const face=passSide[k]*(x>-505?-1:1);
        const out=face*ramp(1,5,d)*(d-1)*.72+.39*ripple*ramp(2,6,d);
        const shoulder=heights[k]+high*out;
        const wildPass=ramp(7,37,d);
        const local=THREE.MathUtils.lerp(shoulder,crest,wildPass);
        position[k*3+1]=THREE.MathUtils.lerp(position[k*3+1],local,Math.max(high,ramp(1,15,ridgeHeight)));
        const rock=high*ramp(3,10,d)*(.35+.4*wave);
        color.lerp(ridgeTint.setHex(0x536c90),rock);
        // The frozen lake is flat, above the liquid water plane. The tyre
        // height query uses these very same triangles, including its shore.
        const shore=Math.hypot((x-lake.x)/12,(z-lake.z)/27)+.034*ripple;
        if(shore<1.32)position[k*3+1]=THREE.MathUtils.lerp(position[k*3+1],-.62,
          (1-ramp(.91,1.32,shore))*ramp(1,3,d));
      }
      if(shelf&&d>15){
        // Distant, wind-cut mesas are still visible down in the ravine.
        // Give adjacent slopes a common valley floor independent of the
        // nearest hairpin. A level desert backdrop would read as a void.
        const ridgeMask=ramp(115,354,-x)*(1-ramp(742,962,-x));
        const bed=wave*11+9*Math.cos(x*.054+2.5*Math.sin(z*.067))+2.4*ripple;
        const terrace=31+bed+10*ramp(1.2,5.1,bed)+12*ramp(9,11,bed);
        const weight=ridgeMask*ramp(13,38,d);
        position[k*3+1]+=weight*terrace;
        color.lerp(ridgeTint.setHex(bed<8?0x5b4270:0xb15943),weight*(.92-.2*wave));
      }
      if(shelf&&heights[k]>9&&d>.55){
        const high=ramp(9,32,heights[k]);
        const ledge=d+.44*ripple+.35*Math.sin(z*.31-x*.27);
        // A bench carved into stratified orange sandstone. The downhill
        // edge has a narrow lip, then falls away to a blue-violet gorge.
        const wall=ramp(-.32,.4,shelf[k]);
        const cut=ramp(1.45,6.7,ledge);
        const bands=.5+.5*Math.cos(.42*x+.38*z+1.7*ripple);
        const strata=(2.8+bands*2.6)*cut+11*ramp(5,15,ledge)+5*ramp(14,17,ledge);
        const drop=Math.min(heights[k]-.9,10*cut+18*ramp(5,14,ledge)+12*ramp(13,26,ledge));
        const ridge=heights[k]+wall*strata-(1-wall)*drop;
        const mix=high*(1-ramp(19,44,d));
        position[k*3+1]+=mix*(ridge-position[k*3+1]);
        const tint=wall>.5?0xbf6439:0x60405b;
        color.lerp(ridgeTint.setHex(tint),high*cut*(.89-.14*bands));
        color.multiplyScalar(1+high*cut*(.115*Math.sin(position[k*3+1]*2.31)-.09));
      }
      if(cove){
        // Long bands of iron-rich sand and pale wind deposits. Keep the
        // established oasis palette, with stronger strata on the long routes.
        const looseDune=wind?.[k]||0;
        ochre[2*k+1]=looseDune;
        ochre[2*k]=looseDune*.79+(.63*Math.sin(.057*x+.033*z+wave)+.37*Math.sin(.126*z-.042*x))*
          (circuit.config.saharaRoute?1:.36);
        for(const q of coves){
          const dx=x-q.x,dz=z-q.z;
          if(Math.abs(dx)>19||Math.abs(dz)>19)continue;
          const a=(q.normal.x*dx+q.normal.z*dz)/q.w;
          const b=(q.tangent.x*dx+q.tangent.z*dz)/q.l;
          const r=Math.sqrt(a*a+b*b)+.044*ripple+.031*Math.sin(5.8*b-3.1*a);
          if(r>1.8||cove[k*3+2]&&r>Math.hypot(cove[k*3],cove[k*3+1]))continue;
          cove[k*3]=a;cove[k*3+1]=b;cove[k*3+2]=1;
          const c=(1-ramp(.67,1.31,r))*ramp(1.16,2.42,d);
          position[k*3+1]=position[k*3+1]*(1-c)+(sea-1.27)*c;
          color.lerp(sand,.38*(1-ramp(.9,1.39,r)));
        }
      }
      for(const site of bridges){
        if(site.onDeck(x,z))position[k*3+1]=site.height-.046;
        const cut=site.channel(x,z);
        if(cut>0){
          position[k*3+1]=THREE.MathUtils.lerp(position[k*3+1],sea-1.68+.37*wave,cut);
          color.lerp(base,.69*cut);
        }
      }
      if(wet){
        color.lerp(sand,.52*(1-ramp(.6,4.9,d+.3*ripple)));
        position[k*3+1]+=.17*ramp(-.82,1.28,d)*(1-ramp(1.6,5.9,d))*(.63+.29*ripple);
      }else color.lerp(loose,1-ramp(-1,stage==='mud'?6:12,d+1.14*ripple)*.9);
      color.multiplyScalar(.94+.078*wave+random()*.047).toArray(rgb,k*3);
    }else color.multiplyScalar((.55+.55*ramp(-.2,4,d))*(.94+random()*.12)).toArray(rgb,k*3);
    uv[k*2]=(x*.86-z*.51)/11;uv[k*2+1]=(z*.86+x*.51)/11;
    if(i&&j)index.push(k-w-1,k-1,k-w,k-w,k-1,k);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(position,3));
  g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  g.setIndex(index);g.computeVertexNormals();
  const map=grit(random,desert);
  if(place.bankRelief!==false&&(desert||fjord))map.anisotropy=4;
  const mat=new THREE.MeshLambertMaterial({map,vertexColors:true});
  if(stage){
    g.setAttribute('aTrail',new THREE.BufferAttribute(trail,3));
    if(cove){
      g.setAttribute('cove',new THREE.BufferAttribute(cove,3));
      g.setAttribute('ochre',new THREE.BufferAttribute(ochre,2));
    }
    if(thaw)g.setAttribute('aThaw',new THREE.BufferAttribute(thaw,3));
    const iceU=(spring?spring.bosque+75:176.13)/circuit.length;
    const ice=lake||stage==='snow'&&place.bankRelief!==false&&circuit.at(iceU,-circuit.widthAt(iceU)*.5-3.9);
    paintTrail(mat,stage,(stage==='snow'||stage==='sand')&&place.bankRelief!==false,wet&&circuit.at(.31),root.userData.clock,ice,spring);
    mat.name='open-'+stage;
  }
  if(city){
    // A stone promenade, lit from the shop windows behind the rail.
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec2 tile=vMapUv*vec2(6.,12.);
        tile.x+=.5*mod(floor(tile.y),2.);
        vec2 e=abs(fract(tile)-.5);
        float joint=smoothstep(.434,.495,max(e.x,e.y))*(1.-smoothstep(.15,.65,fwidth(vMapUv.x)*12.));
        diffuseColor.rgb*=1.-joint*.42+.08*sin(dot(floor(tile),vec2(12.,77.)));
      `);
    };
  }
  mat.addEventListener('dispose',()=>map.dispose());
  const land=new THREE.Mesh(g,mat);
  land.name='rally-terrain';land.receiveShadow=true;root.add(land);
  waterSheet(root,position,index,place,g);
  if(crossing||viaduct||spring)tileGround(root,land,w);
  if(crossing)addTrestle(root,crossing);
  if(span)addLaunchDeck(root,circuit,span,mat);

  // Place props at the actual interpolated face, including steep dune slopes.
  function at(x,z,pigment,heightOnly=false,level) {
    if(span){
      const y=span.sample(x,z);
      if(y!==null&&(level==null||level>y-1.7))return heightOnly?y:{height:y,d:circuit.nearest(x,z).distance-span.half};
    }
    if(viaduct&&level>viaduct.height-1.5&&viaduct.onDeck(x,z)){
      return heightOnly?viaduct.height:{height:viaduct.height,d:Math.abs(z-viaduct.p.z)-viaduct.width/2};
    }
    const u=(x-x0)/step,v=(z-z0)/step,i=Math.floor(u),j=Math.floor(v);
    if(!(i>=0&&j>=0&&i<w-1&&j<h-1))return heightOnly?sea-1:{height:sea-1,d:-1};
    const a=i+j*w,s=u-i,t=v-j;
    const mix=(values,stride,offset)=>{
      const q=a*stride+offset,r=stride*w;
      return s+t<=1?values[q]*(1-s-t)+values[q+stride]*s+values[q+r]*t
        :values[q+r+stride]*(s+t-1)+values[q+stride]*(1-t)+values[q+r]*(1-s);
    };
    for(const site of bridges)if(site.onDeck(x,z))return heightOnly?site.height+(site.wood?DECK_TOP:0):{height:site.height,d:mix(clear,1,0),wood:site.wood};
    if(heightOnly)return mix(position,3,1);
    const d=mix(clear,1,0);
    if(pigment&&stage==='sand'){
      // Interpolate the same triangle as the wheels. Ignore small rut details
      // and baked lighting, which should never travel with the airborne sand.
      const mineral=ochre?mix(ochre,2,0):0;
      const tint=mat.userData.bedTint;
      const blend=ramp(-.077,.394,d);
      const shore=cove?ramp(.97,1,mix(cove,3,2))*ramp(.41,1.47,d)*
        (1-ramp(1.13,1.28,Math.hypot(mix(cove,3,0),mix(cove,3,1)))):0;
      const packed=1.113*(1-blend),looseScale=.89*blend;
      pigment.setRGB(
        (tint.r*packed+mix(rgb,3,0)*1.08*looseScale)*(1+.038*mineral)*(1-.120*shore),
        (tint.g*packed+mix(rgb,3,1)*.823*looseScale)*(1+.30*mineral)*(1-.189*shore),
        (tint.b*packed+mix(rgb,3,2)*.67*looseScale)*(1+.49*mineral)*(1-.170*shore)
      );
    }
    return {height:mix(position,3,1),d};
  }
  // Bake the soft base of trees, boulders and buildings into the same draw.
  function shade(x,z,r,strength=.4) {
    const u=(x-x0)/step,v=(z-z0)/step,n=r/step;
    for(let j=Math.max(0,Math.floor(v-n));j<=Math.min(h-1,v+n);j++)
      for(let i=Math.max(0,Math.floor(u-n));i<=Math.min(w-1,u+n);i++){
        const k=3*(i+j*w),f=1-strength*sat(1-((i-u)**2+(j-v)**2)/(n*n));
        rgb[k]*=f;rgb[k+1]*=f;rgb[k+2]*=f;
      }
  }
  if(crossing){
    at.onDeck=(x,z)=>bridges.some(b=>b.onDeck(x,z));
    at.onTimber=crossing.onDeck;
    at.overChannel=(x,z)=>bridges.some(b=>b.channel(x,z)>.01);
  }
  // Read the very same triangles and painted puddle mask as the road shader.
  // A wheel can be on wet clay while the other still runs on dry dirt.
  if(wet){
    const p=circuit.at(.31),nx=p.normal.x,nz=p.normal.z;
    at.puddle=(x,z,margin)=>{
      const waves=Math.sin(x*.46+z*.16)+Math.cos(z*.73-x*.27);
      const breath=Math.sin(z*.23+x*.21+waves*.18),wind=Math.sin(x*2.24+z*1.8+.71*waves);
      if(margin+.158*waves+.098*breath+.044*wind>=-.16)return false;
      const u=((x-p.x)*nx+(z-p.z)*nz)/28+.5+.0031*wind+.0089*breath;
      const v=(-(x-p.x)*nz+(z-p.z)*nx-3)/28+.5+.012*waves;
      const ink=poolPixels[((Math.floor(u*512)&511)+512*(Math.floor(v*512)&511))*4+3]/255;
      return ink>.5+.14*ramp(.52,1.12,waves+.68*Math.sin(z*.17+x*.30))+.044*wind;
    };
  }
  if(stage)at.contactHeight=(x,z,level)=>at(x,z,null,true,level);
  if(stage)root.userData.rallyAt=at;
  // Exclude the wet sand around the shallows from planted foliage.
  function isWet(x,z){
    if(viaduct&&Math.abs(x-viaduct.p.x)<viaduct.half+5&&Math.abs(z-viaduct.p.z)<viaduct.edge+6)return true;
    if(bridges.some(b=>b.channel(x,z)>.01||b.onDeck(x,z)))return true;
    return coves.some(q=>{
      const dx=x-q.x,dz=z-q.z;
      const a=(q.normal.x*dx+q.normal.z*dz)/q.w,b=(q.tangent.x*dx+q.tangent.z*dz)/q.l;
      return a*a+b*b<1.32;
    });
  }
  return {at,shade,cx,cz,isWet,crossing,bridges,lake,viaduct};
}

// Small models share the venue's primitives, including trim and window lights.
// A roadside anchor keeps the pieces of each tree and outcrop together.
export function furnishLandscape(circuit,root,place,random,add,stands) {
  const stage=stageType(circuit.config);
  const ground=makeTerrain(circuit,root,place,random);
  if(circuit.config.nord||ground.viaduct)return dressPass(circuit,root,ground,random);
  const {kind,accent,team,coastal,city,forest}=place;
  const desert=kind==='desert',snow=kind==='fjord',autumn=kind==='pass'||kind==='cape';
  const white='#fff5dc',ink='#172739',red='#d74632',timber='#905129';
  const pick=colors=>colors[Math.floor(random()*colors.length)];
  const reserved=stands.map(p=>({...p,r:8.5}));
  const free=(p,r)=>p.d>r+(stage?4:1)&&reserved.every(other=>(p.x-other.x)**2+(p.z-other.z)**2>(other.r+r)**2);
  function verge(m,sign,offset){
    const u=m/circuit.length,p=circuit.at(u,sign*(circuit.widthAt(u)/2+offset));
    return {...p,...ground.at(p.x,p.z)};
  }

  // Local coordinates for roadside dioramas. The long axis runs along the road.
  function model(p,angle=p.heading,y=p.height,anchor) {
    const c=Math.cos(angle),s=Math.sin(angle);
    return (x,h,z,w,b,d,color,shape='box',tilt=0,roll=0)=>{
      add(shape,p.x+c*x+s*z,y+h,p.z-s*x+c*z,w,b,d,color,angle,tilt,roll,anchor);
    };
  }
  function rock(p,size){
    const color=snow?pick(['#718295','#a0abba']):desert?pick(['#ac5231','#d6763c','#8b4632']):
      coastal?pick(['#917f78','#a89985','#655d62']):pick(['#61635b','#868575','#656469']);
    const anchor=stage&&rallyAnchor('rock',p.x,p.height,p.z,.61*size,.74*size);
    const chunk=model(p,random()*tau,p.height,anchor);
    chunk(0,.19*size,0,1.52*size,size,1.14*size,color,'crown',.13);
    if(snow||desert)chunk(0,.46*size,0,1.33*size,.56*size,1.01*size,snow?'#ffffff':'#ed9d5c','crown',.13);
    ground.shade(p.x,p.z,size+1.2,.31);
  }

  function palm(p,size){
    const h=size*(3.75+random()),yaw=random()*tau;
    const anchor=stage&&rallyAnchor('palm',p.x,p.height,p.z,.27*size,h+.51*size);
    add('trunk',p.x,p.height+h*.44,p.z,.53*size,h*1.12,.53*size,timber,yaw,0,0,anchor);
    for(let i=0;i<7;i++){
      const l=size*(2.18+random()*.8);
      add('leaf',p.x,p.height+h,p.z,l,l,l,['#176c55','#4c9c3a','#7ebf38','#2b8743'][i%4],yaw+i*tau/7,i%2?.14:-.12,0,anchor);
    }
    add('crown',p.x,p.height+h,p.z,.81*size,.79*size,.78*size,'#a1bc34',0,0,0,anchor);
    ground.shade(p.x,p.z,size*2.65);
  }

  function pine(p,s){
    const warm=autumn&&random()>.48;
    const colors=snow?['#0e4154','#93b6cd','#f5fdff']:warm?['#97422e','#de6e25','#ffb12e']:
      random()>.47?['#10534a','#21734e','#57a147']:['#134b41','#1c6850','#36844c'];
    const yaw=random()*tau;
    add('trunk',p.x,p.height+s*.5,p.z,.53*s,2.04*s,.53*s,timber);
    for(let i=0;i<3;i++){
      const w=s*(4.83-i*.88);
      add('pine',p.x,p.height+s*(2.14+i*1.14),p.z,w,s*(3.45-i*.26),w,colors[i],yaw+i*.7);
    }
    ground.shade(p.x,p.z,s*3.25,.47);
  }

  function bush(p,size) {
    const anchor=stage&&rallyAnchor('plant',p.x,p.height,p.z,.68*size,.82*size);
    const f=model(p,random()*tau,p.height,anchor);
    const colors=desert?['#82642e','#b8a33e','#d8c94d']:snow?['#385c6c','#e5f2ff','#ffffff']:
      autumn?['#876023','#ca7026','#efaa32']:['#1b6045','#448d36','#90b33b'];
    for(let i=0;i<3;i++){
      const w=size*(1.28-i*.15);
      f((i-1)*size*.6,w*.25,0,w,w*.83,w,colors[i],'crown');
    }
  }

  function lighthouse(p){
    const f=model(p);
    f(0,0,0,6,2,5,'#726d66','crown');
    f(0,.89,0,4.1,.28,4.1,ink,'disc');
    for(let i=0;i<4;i++){
      const d=3.12-i*.29;
      f(0,1.66+1.28*i,0,d,1.29,d,i%2?red:white,'disc');
    }
    f(0,6.19,0,3.4,.33,3.4,ink,'disc');
    f(0,6.91,0,1.62,1.22,1.62,'#ffe07b','light');
    for(const i of [-1,1])for(const j of [-1,1])f(i*.84,6.94,j*.84,.16,1.28,.16,ink);
    f(0,8.11,0,3.33,1.24,3.33,red,'pine');
    f(0,8.87,0,.1,.74,.1,ink);
    for(let i=0;i<4;i++)f(1.58-i*.145,1.61+i*1.28,0,.05,.57,.41,ink);
  }

  function chalet(p,wood) {
    const f=model(p),wall=wood?'#b75432':pick(['#f0c274','#eb9374','#ffe3ab']);
    f(0,.12,0,6.5,2.32,8.5,'#83726b');
    f(0,2.5,0,5.9,2.72,8.2,snow?'#b33428':wall);
    f(0,4,0,4.4,1,8.1,wall);
    f(0,4.54,0,2,.68,8.1,wall);
    for(const side of [-1,1]){
      f(side*1.66,4.38,0,3.93,.29,9.3,snow?'#fffcf6':wood?'#284352':'#c34823','box',0,-side*.44);
      for(let i=-1;i<=1;i++){
        f(side*2.97,2.55,i*2.68,.12,1.48,1.49,white);
        f(side*3.05,2.55,i*2.68,.09,1.13,1.16,wood?'#ffc84e':'#265560',wood?'light':'box');
      }
      f(0,2.41,side*4.12,2.21,2.53,.11,wood?timber:team);
    }
    f(1.88,5.09,2.37,.82,2.09,.85,wood?red:white);
    f(1.88,6.18,2.37,.96,.19,.97,ink);
    if(wood){
      for(let i=0;i<3;i++)for(let j=0;j<3-i;j++){
        const x=(j+.5*i-1)*.67,y=1.39+i*.59;
        f(x,y,-6.11,.7,3.54,.7,timber,'disc',Math.PI/2);
        f(x,y,-7.89,.6,.04,.6,'#f1b568','disc',Math.PI/2);
      }
      f(0,.33,-6.12,3.21,1.39,3.9,'#7a6547');
    }
  }

  function tower(p,h,signal){
    const f=model(p),side=signal?6:4+random()*4;
    const light=pick([accent,'#ffe0a3','#91d9ff','#f672bb']);
    f(0,h*.5-1,0,side,h+2,side,pick(['#233147','#324360','#2f314f']));
    const n=Math.floor(h/2);
    for(let i=1;i<n;i+=2){
      f(0,i*2,0,side+.04,.43,side+.04,random()>.4?light:'#516383','light');
    }
    f(0,h+.11,0,side+.33,.42,side+.33,light,'light');
    f(0,h+.61,0,side*.58,1,side*.48,ink);
    if(signal){
      f(0,h+4,0,.33,7,.33,ink);
      f(0,h+7.5,0,.5,.5,.5,red,'light');
      f(-side*.5,h*.51,-side*.5,.26,h*.84,.26,light,'light');
    }
  }

  function market(p){
    const f=model(p);
    f(0,.06,0,5.55,1.1,8.51,timber);
    for(const x of [-2,2])for(const z of [-3.5,3.5])f(x,1.75,z,.16,3.41,.16,ink);
    for(let i=0;i<9;i++)for(const side of [-1,1]){
      f(side*1.32,3.55,(i-4)*.94,2.86,.17,.96,i%2?white:accent,'box',0,-side*.3);
    }
    f(0,1.04,0,3.46,.86,7.29,team);
    for(let i=0;i<5;i++)f(0,1.62,(i-2)*1.37,3,.37,1.23,pick([red,'#83b236','#ffaa19']));
  }

  function boat(p) {
    const f=model(p,p.heading,sea);
    f(0,.21,0,2.1,.69,5.5,white);
    f(0,.57,0,2.22,.22,5.65,team);
    f(0,.78,-.18,1.82,.26,3.59,timber);
    f(0,1.16,.54,1.55,.64,1.64,'#3d6679');
    f(0,1.56,.54,1.82,.14,1.9,white);
    f(0,2.11,.54,.07,1.02,.07,ink);
    f(0,2.46,.89,.08,.42,.65,accent);
    if(kind==='marina'||kind==='lagoon'){
      f(0,3.6,-.62,.11,6.1,.11,ink);
      f(0,1.64,-.56,.04,4.84,2.73,white,'sail');
      f(0,1.64,-.68,.04,3.11,1.63,accent,'sail',Math.PI,Math.PI);
    }
  }

  const props={circuit,root,place,model,verge,ground,random,free,reserved,sea};
  if(desert&&place.bankRelief!==false){
    copperCanyon(root,circuit,ground,model=>buildLandmarks({...props,model}));
    return;
  }
  buildLandmarks(props);

  // Signature landmarks frame the opening turn and repeat only where the
  // route calls for a village, skyline or spectator paddock.
  function landmark(m,side,offset,r,make) {
    const p=verge(m,side,offset);
    if(!free(p,r)||p.height<sea+.21)return;
    make(p);reserved.push({...p,r});ground.shade(p.x,p.z,r+1);return true;
  }
  if(kind==='sunset'||kind==='cape'){
    for(const meters of [32,53,87,137])if(landmark(meters,-1,9.5,5,lighthouse))break;
  }
  else if(forest)landmark(30,kind==='forest'?1:-1,8.8,7,p=>chalet(p,true));
  else if(kind==='harbor'||kind==='marina')landmark(30,-1,7,5.4,market);
  if(city) {
    for(let m=0;m<circuit.length;m+=12)for(const side of [-1,1]){
      const h=6+random()*4;
      landmark(m,side,11.4,4.2,p=>tower(p,h,false));
    }
    for(let m=0;m<circuit.length;m+=15){
      const h=12+random()*10;
      const p=verge(m,-1,27);
      if(p.d<21||!free(p,4.66))continue;
      if(kind==='bund')p.height=sea;
      tower(p,h,true);
    }
  }
  if(kind==='amalfi'||kind==='harbor'||kind==='marina') {
    for(let m=79;m<circuit.length;m+=52) {
      landmark(m,random()>.5?1:-1,8,5.5,kind==='amalfi'?p=>chalet(p,false):market);
    }
  }
  if(desert){
    // Date palms and sunlit sandstone at the water's rim.
    for(let n=0;n<20;n++){
      const a=n*tau/20,r=21+random()*5,x=ground.cx+Math.cos(a)*r*.8,z=ground.cz+Math.sin(a)*r*1.52;
      const p={x,z,...ground.at(x,z)};
      if(p.d>10&&p.height>sea+.1)palm(p,.88+random()*.6);
    }
    for(let m=25;m<90;m+=5.5){
      const p=verge(m,m<54?1:-1,6.2+random()*3.2);
      if(free(p,2.9)&&p.height>sea+.2)palm(p,.7+random()*.36);
    }
    for(let m=0;m<circuit.length;m+=39){
      const p=verge(m,-1,22+random()*10);
      if(p.d<14)continue;
      const f=model(p),n=2+Math.floor(random()*3);
      for(let i=0;i<n;i++){
        const w=14-i*2;
        f(0,i*2.23-1,0,w,3.01,w,i%2?'#dd8050':'#ae5531','trunk');
      }
      f(0,n*2.23-1.81,0,15-n*2,.92,15-n*2,'#efb46c','trunk');
    }
  }

  if(!stage)dressVerge(props);
  for(let m=0;m<circuit.length;m+=Math.max(5.1,circuit.length/150))for(const side of [-1,1]){
    if(stage&&random()<(desert?.68:.33))continue;
    const p=verge(m+random()*2,side,stage?5.7+random()*9:3.95+random()*4.7);
    if(!free(p,1.3)||p.height<sea+.15)continue;
    const t=random(),size=.62+random()*.53;
    if(city)continue;
    if(t<(forest ? .12 : .24)||p.d<4.32||desert||city){
      if(t<.16||desert)rock(p,size*1.56);
      else bush(p,size);
    }else if(t<.9){
      const scale=Math.min(size,p.d*.131);
      if(kind==='jungle'||coastal&&!autumn)palm(p,scale);
      else pine(p,scale);
    }else bush(p,size);
  }
  if(forest||autumn||kind==='speedway'){
    for(const offset of (kind==='speedway'||kind==='jungle'?[11,22,35]:[9,14,22,35]))for(let m=0;m<circuit.length;m+=Math.max(7.7,circuit.length/95)){
      const p=verge(m,random()>.46?-1:1,offset+random()*3.3);
      if(p.height<sea+.1||p.d<7.5||!free(p,2))continue;
      const size=Math.min(p.d*.12,.75+random()*.86);
      if(random()<.23)rock(p,3.38*size);
      else if(kind==='jungle')palm(p,size);
      else pine(p,size);
    }
  }
  if(coastal||kind==='bund'){
    for(let m=0;m<circuit.length;m+=Math.max(15,circuit.length/56)){
      const p=verge(m,-1,18+random()*8);
      if(p.height>sea-.46||p.d<15)continue;
      if(random()>.48)boat(p);
      else{
        add('disc',p.x,sea+.28,p.z,.9,.66,.9,red);
        add('disc',p.x,sea+.69,p.z,.55,.33,.55,white);
      }
    }
  }
  if((snow&&place.bankRelief!==false)||(kind==='jungle'&&place.wetland!==false)){
    // Short groups of stone exposed by the plough or washed out around
    // the waterfall. Leave long stretches of clear shoulder between them.
    const banks=snow?[
      [12,-1,.71],[61,1,1.08],[84,-1,.83],[137,-1,.72],[159,1,.88],
      [165,-1,1.07],[174,-1,.74],[181,1,.65],[204,-1,.88],[246,1,.94],
      [275,-1,.76],[318,1,.81],[366,-1,.93],[417,-1,.72],[458,1,.82]
    ]:[
      [9,1,.91],[24,1,1.11],[32,-1,.86],[43,1,.74],[75,-1,.85],
      [102,1,1.04],[142,-1,.83],[152,1,.91],[165,1,1.18],[173,-1,.88],
      [220,-1,.84],[264,1,.9],[310,-1,1.12],[335,1,.84],[365,-1,.87],
      [394,1,1.2],[432,-1,.76],[452,1,.87]
    ];
    for(const [m,side,s] of banks){
      for(const [offset,d,k] of [[0,1.75,1],[.87,1.46,.51],[-.83,2.15,.47]]){
        if(offset<0&&m%3===0)continue;
        const p=verge(m+offset,side,d+.18*Math.cos(m+offset*.81));
        if(p.d<1.15||p.height<sea+.17)continue;
        const size=s*k;
        if(snow)rock(p,size);
        else{
          const anchor=rallyAnchor('rock',p.x,p.height,p.z,size*.61,size*.67);
          add('basalt',p.x,p.height+size*.16,p.z,1.58*size,size,1.22*size,
            m%2?'#fffde8':'#cadfad',m+offset*2.1,.1,0,anchor);
          ground.shade(p.x,p.z,size+1,.36);
        }
      }
    }
  }
  if(stage)return;
  // Signs face the approaching driver and point through the bend. Skip the
  // immediate surroundings of the split gates to avoid competing markers.
  for(let m=13;m<circuit.length-7;m+=7.5){
    const h=circuit.at((m+5)/circuit.length).heading-circuit.at((m-5)/circuit.length).heading;
    const turn=Math.atan2(Math.sin(h),Math.cos(h));
    if(Math.abs(turn)<(desert ? .14 : .22)||TIME_ATTACK_GATES.some(u=>Math.abs(m-u*circuit.length)<4.5))continue;
    const dir=Math.sign(turn),p=verge(m,-dir,1.68);
    if(p.d<1.4)continue;
    const f=model(p,p.heading-dir*.53,p.y);
    f(0,.64,0,.16,1.42,.16,ink);
    f(0,1.49,0,1.59,1.23,.15,ink);
    for(const side of [-1,1])f(0,1.49+side*.21,-.1,.93,.26,.08,city?accent:'#ffcc46','light',0,-side*dir*.56);
  }
  // A small moving-pace reference at the edge of the road. These posts
  // sit outside both curbs, never on a racing line or above the vehicle.
  for(let m=3;m<circuit.length;m+=11)for(const side of [-1,1]){
    const p=verge(m,side,1.29);
    if(p.d<.74)continue;
    const f=model(p,p.heading,p.y);
    const pennant=m<17||m%67<5;
    const h=pennant?3.45:1.05;
    f(0,h*.5,0,.14,h,.17,ink);
    f(0,h-.23,0,.19,.43,.21,accent,'light');
    if(pennant){
      f(0,h-.57,.68,.09,1.07,1.22,team);
      f(0,h-.22,.68,.12,.33,1.26,accent);
      f(0,h-1.03,.68,.12,.16,1.26,white);
    }
  }
}
