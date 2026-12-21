import * as T from 'three';
import {surface} from './tramuntana-relleu.js';
import {SEA} from './rally-water.js';

const {sin,cos}=Math;
const {smoothstep,lerp}=T.MathUtils;
const tint=(hex,k=1)=>new T.Color(hex).multiplyScalar(k);
const vertex=(x,y,z)=>new T.Vector3(x,y,z);

// The roughness map used on the Sóller masonry also breaks up the
// calcarenite. Positions are in metres so the grain continues over the
// seams between an anchored rock, a loose slab and the cliff underneath.
function stone(map,blocks){
  const mat=blocks?new T.MeshLambertMaterial():
    new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  mat.customProgramCacheKey=()=>blocks?'tramuntana-parets':'tramuntana-litoral';
  mat.onBeforeCompile=s=>{
    s.uniforms.grain={value:map};
    const v='varying vec3 vStone;\n';
    const world=blocks?'(instanceMatrix*vec4(position,1.)).xyz':'position';
    s.vertexShader=v+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvStone='+world+';');
    s.fragmentShader=v+'uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=vStone;
      float h=p.y-.16*p.x+.23*p.z;
      vec2 uv=vec2(.76*p.x+.81*p.z+.16*p.y,h);
      vec4 bed=texture2D(grain,uv*.044);
      vec4 dust=texture2D(grain,vec2(.81*p.x-.74*p.z,h)*.125);
      float age=bed.g+.23*(dust.a-.5);
      float lip=fract(.38*h+.88*age+.29*bed.b+.113*dust.r);
      float fault=1.-smoothstep(.018,.095,abs(lip-.12));
      float lichen=smoothstep(.66,.89,.77*age+.37*bed.b+.14*(dust.g-.5));
      float relief=.94+.42*(dust.r-.5)+.85*(age-.5)+.41*(bed.b-.5)+.31*(dust.g-.5);
      relief+=.15*lip-.29*fault;
      vec3 oxide=mix(vec3(.54,.68,.86),vec3(1.12,.99,.82),bed.g);
      diffuseColor.rgb*=max(.28,relief)*mix(oxide,vec3(.31,.43,.28),lichen);
    `);
  };
  return mat;
}

// Broken tufts cling to the shoulder or the sunlit ledge of a fault.
// These are part of the limestone batch, including their contact shade.
function tuft(mesh,p,w,r,seed){
  const tip=p.clone().add(vertex(-.16*w,r,.12*w));
  const foot=p.clone().add(vertex(0,-r-.47,0));
  const ring=[];
  for(let i=0;i<6;i++){
    const t=i*1.047+seed,k=1+.27*sin(t*2+seed);
    ring.push(p.clone().add(vertex(k*w*cos(t),.22*r*sin(t*3),k*w*sin(t))));
  }
  const low=tint(0x20261b),sun=tint(0x8c9249,.91+.29*cos(seed));
  for(let i=0;i<6;i++){
    const a=ring[i],b=ring[(i+1)%6];
    const hue=tint(i%2?0x414931:0x565b25,.82+.29*cos(seed+i));
    mesh.tri(foot,a,b,low,low,hue);
    mesh.tri(tip,b,a,sun,hue,hue);
  }
}

// Follow the verge around each headland. The upper two rows form a
// level shelf beneath Son Marroig, while the lower shelves break into
// separated faces at the tide line. The road and its contacts stay put.
function profile(kit,s,m){
  const {c}=kit,t=m/c.length,half=c.widthAt(t)*.5;
  const orchard=smoothstep(m,s.marges-247,s.marges-176);
  const mirador=s.miramar+297;
  const prom=1-smoothstep(Math.abs(m-mirador),8.5,22);
  const q=c.at(t,half+1.61+14*orchard);
  const rim=q.y-6.35*orchard;
  const crown=lerp(rim,c.at(mirador/c.length).y-.33,prom);
  const h=crown-SEA;
  const fissure=.49*sin(m*.29)+.36*sin(m*.91)+.21*cos(m*1.91);
  const outcrop=1.94*cos(m*.182)+1.27*sin(m*.094)+1.74*fissure;
  const swell=1.04*cos(m*.32)+.44*sin(m*.59);
  const lift=(.35+.65*orchard)*swell;
  // Tuck the ends into the hillside, then recess the lip underneath
  // the cape rather than terminating the cliff with a vertical seam.
  const cape=1-smoothstep(Math.abs(m-s.foradada-70),22,47);
  const fade=smoothstep(m,s.miramar+20,s.miramar+47)*(1-smoothstep(m,s.marges-19,s.marges+30));
  const offset=(d,y,w=0)=>{
    d*=lerp(.44,1,fade)*(1-.29*cape);
    const drop=(1-fade)*7+cape*(1.31+d*.41);
    return vertex(q.x+q.normal.x*d+q.tangent.x*w,y-drop,q.z+q.normal.z*d+q.tangent.z*w);
  };
  const head=prom*14.27;
  return [
    offset(-.18,rim-.46),
    offset(head*.43+1.43+.51*swell,crown-.14+lift*.51),
    offset(head+3.33+.81*fissure,crown-1.16-.72*swell,.62*fissure),
    offset(head+4.78+1.45*fissure,crown-1.51+lift,.57*swell),
    offset(head+6.8+1.47*swell+.51*outcrop,crown-h*(.18+.061*fissure),.94*swell),
    offset(head+9.53+outcrop,crown-h*(.23+.052*fissure),1.33*fissure),
    offset(.87*head+10.53+.79*outcrop,crown-h*(.47-.048*swell),-.95*swell),
    offset(.83*head+14.62+outcrop,crown-h*(.52-.05*swell),-.77*fissure),
    offset(.71*head+15.79+.68*outcrop,crown-h*(.81+.076*fissure),.53*swell),
    offset(.65*head+19.51+outcrop,crown-h*(.87+.063*fissure),-.81*swell),
    offset(.64*head+22.73+1.17*outcrop,SEA-2.15)
  ];
}

const highlights=[0x54532e,0x948557,0xc9ad82,0xac906f,0xd5b58b,0xb18e6b,0xc7a073,0x8b7058,0x887362,0x504843];
const shadows=[0x213221,0x38422b,0x7a794f,0x5e5b56,0x8e7f66,0x454755,0x6c6c67,0x383c4c,0x555670,0x263342];
function joint(mesh,row,next,i){
  for(let j=0;j<row.length-1;j++){
    const a=row[j],b=next[j],c=next[j+1],d=row[j+1];
    const normal=b.clone().sub(a).cross(d.clone().sub(a)).normalize();
    const sunlight=Math.min(1,Math.max(0,.24-.69*normal.z+.44*normal.y+.13*normal.x));
    const color=tint(shadows[j]).lerp(tint(highlights[j]),sunlight);
    const k=.89+.13*sin(i*2.76+j*.86)+.11*sin(i*.74-j*1.42);
    const rim=color.clone().multiplyScalar(k*1.19),shade=color.clone().multiplyScalar(k*.71);
    mesh.tri(a,b,d,rim,rim,shade);
    mesh.tri(d,b,c,shade,color,color);
    if((j===3||j===5||j===7)&&sin(i*1.32+j*.78)>.19){
      const breakage=.13+.09*cos(i*2.21+j);
      const lip=a.clone().lerp(b,breakage).addScaledVector(normal,.074);
      mesh.tri(a,lip,d,shade,tint(0x3a3538),shade);
    }
    const bearing=2.37*i+1.68*j;
    if(j<7&&j%2===0&&cos(bearing+.41*cos(.67*i))>.58){
      const p=a.clone().lerp(b,.38).lerp(d,.43);
      const size=(.72+.32*sin(i*2.17+j))*(j===0?.42:1);
      tuft(mesh,p,size*1.6,size*.94,bearing);
      if(size>.78)tuft(mesh,b.clone().lerp(a,.21),size,size*.72,bearing*.87);
    }
  }
}

// The coast turns away from the road at the olive terraces. Sculpt the
// last inlet in plan, in front of the feet of the two valley walls.
function inlet(kit,material){
  const mesh=surface(p=>p),line=[];
  const lip=[[15,1374,15],[21,1388,14],[20,1394,19],[23,1401,21],[28,1412,17],
    [29,1421,18],[34,1428,13],[32,1435,12],[39,1440,14],[42,1448,9],
    [47,1450,8],[52,1455,7],[58,1461,6],[69,1461,6.4],[73,1459,12],
    [75,1451,14],[83,1448,17],[92,1453,19],[104,1452,16],[111,1445,19],
    [117,1441,17],[123,1432,11],[130,1419,12],[139,1416,13],[148,1426,11],
    [153,1436,6],[156,1443,3],[160,1459,-3]];
  let last;
  for(const [i,[x,z,h]] of lip.entries()){
    const angle=1.45*smoothstep(i,1,14)+.3*cos(i*2.21);
    const row=(d,y,a=0)=>vertex(x-d*cos(angle)+a*sin(angle),y,z+d*sin(angle)+a*cos(angle));
    const k=1.26*sin(i*1.74);
    const rim=[row(0,-3),row(.43,1.3),row(2+k,h*.36),row(3.2+k,h*.49,.61),
      row(4.13+k,h*.78,-.8),row(5.19,h),row(8.31,h-.66,k),
      row(14.8,h+.74*k),row(24,h*.83),row(31,-5)];
    line.push(row(.31,SEA));
    if(last){
      const colors=[0x342e2b,0x8d7666,0xc7a682,0x675c55,0xc3a880,0x716944,0x696533,0x545332,0x454730];
      for(let j=0;j<colors.length;j++){
        const light=tint(colors[j],.93+.32*sin(i*2.34+j*.54));
        const dark=light.clone().multiplyScalar(.54);
        mesh.quad(last[j],rim[j],rim[j+1],last[j+1],dark,light);
      }
    }
    if(h>4){
      tuft(mesh,rim[5],2.61+.44*k,2.19,i);
      tuft(mesh,rim[6],3.36,2.88,i+1);
      tuft(mesh,rim[7],4.29,3.44,i+4);
    }
    last=rim;
  }
  kit.distant(mesh.mesh('cala-deia',material),323);
  return line;
}

export function litoral(kit,s,map){
  const material=stone(map,false);
  kit.types.rock[1]=stone(map,true);
  const start=s.miramar+20,end=s.marges+30,count=Math.ceil((end-start)/3.54);
  const foam=[[],[]];
  let prev;
  for(let from=0;from<count;from+=48){
    const mesh=surface(p=>p);
    for(let i=from+(prev?1:0);i<=Math.min(count,from+48);i++){
      const m=start+i*(end-start)/count;
      const row=profile(kit,s,m);
      if(prev)joint(mesh,prev,row,i);
      const section=m<s.foradada+27?0:m>s.foradada+118?1:-1;
      if(section>=0&&m>start+34&&m<end-52){
        const a=row[9],b=row[10];
        foam[section].push(a.clone().lerp(b,(a.y-SEA)/(a.y-b.y)));
      }
      prev=row;
    }
    kit.distant(mesh.mesh('litoral',material),312);
  }
  foam.push(inlet(kit,material));
  return foam;
}
