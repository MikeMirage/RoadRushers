import * as T from 'three';
import {nauRelief,nauFooting} from './formentor-nau.js';
import {SEA} from './rally-water.js';
import {formentorSection} from './mallorca-formentor.js';

// In the peninsula, limestone thrust sheets run out into the sea. Long
// dipping backs end in broken scarps, interrupted by small stacks. All
// points below are in the same metre grid as the two roads of Albercutx.
const inland=[
  [-98,962,31,26,168,-.19],[-116,967,13,18,158,.27],
  [-103,983,23,15,145,-.24],[-96,991,19,16,129,-.33],
  [-94,1007,19,13,98,-.12],[-98,1027,11,11,25,-.31],
  [-115,990,9,12,126,.23],[-122,980,7,12,144,-.26],
  [-124,967,8,17,139,-.35],[-137,962,8,14,120,.15],
  [-113,1002,10,12,116,.34],[-122,1009,6,8,96,-.09],
  [-104,1011,10,13,107,.12],[-119,1026,7,8,28,.27],
  [-121,991,5,7,131,.45,1],[-132,979,6,8,126,.14],
  [-108,1006,9,9,113,-.16],[-116,1015,8,13,102,-.37,1]
];
const inlet=[
  [-179,1173,49,33,134,.66],[-147,1186,35,27,126,-.35],
  [-129,1180,19,17,114,-.15],[-105,1174,14,20,101,.19],
  [-99,1187,14,17,88,-.21],[-95,1170,12,12,78,-.43],
  [-89,1163,9,10,55,.17],[-81,1162,7,10,31,.51],
  [-129,1162,13,17,107,.29],[-146,1161,15,11,96,-.22],
  [-108,1154,9,6,52,-.33],[-90,1159,8,7,36,.27],
  [-82,1150,6,5,22,.17,1],[-69,1150,9,6,23,-.28,1],
  [-111,1144,7,6,20,.9,1],[-87,1139,6,3,13,.41,1],
  [-142,1097,19,18,97,-.27],[-132,1092,11,14,79,.36],
  [-119,1098,9,9,73,-.18,1],[-110,1089,8,8,69,.58,1],
  [-108,1084,9,13,66,-.17],[-103,1079,9,8,64,-.31,1],
  [-96,1074,5,8,58,.14,1],[-89,1071,6,8,34,.77,1],
  [-101,1087,10,14,58,.51],[-99,1091,11,10,71,-.22,1],
  [-123,1084,7,11,73,.69],[-126,1085,8,12,78,.18,1],
  [-112,1084,10,12,71,-.41],[-113,1081,6,8,76,.63,1]
];
const stacks=[
  [391,1401,42,18,21,.4],[394,1421,39,31,58,.54,1],
  [403,1420,17,14,51,-.11,1],[393,1408,19,15,50,.21,1],
  [381,1411,19,19,42,.11,1],[373,1432,14,14,14,-.33,1],
  [364,1458,23,19,39,-.51,1],[355,1463,21,16,25,.27,1],
  [348,1472,13,13,22,.82,1],[339,1475,12,16,16,.34,1],
  [324,1495,10,12,8,.19,1],[377,1377,13,9,12,.35,1],
  [337,1461,4,6,4,.38,1],[322,1502,4,5,3,.7,1]
];
const far=[
  [1389,2286,375,331,79,.45],[1610,2405,252,279,86,-.72],
  [1634,2563,231,193,85,-.31],[1615,2618,144,175,76,.04],
  [1578,2682,168,138,90,.73],[1600,2711,88,64,74,.79],
  [1444,2761,49,48,43,.27,1],[1428,2767,29,42,25,-.84,1]
];
const west=[
  [-737,734,108,111,154,-.3],[-651,712,82,74,162,.66],
  [-611,719,62,62,127,.36],[-555,737,44,41,113,.66],
  [-512,742,27,23,82,.37],[-487,753,13,11,57,-1.31,1],
  [-493,741,7,9,26,-.21,1],[-478,774,12,10,49,.23,1]
];
// Individual ribs under the widened viewing terrace. Their toes run
// through the same bedding as the steep face beneath the two pines.
const turnout=[
  [145,717,6.2,6.6,78,.23],[139,713,5.2,5.8,77,.47],
  [137,709,3.8,4.3,74,-.39],[134,709,3.2,3.6,76,.13],
  [142,709,4.7,5.2,72,.18],[149,717,5.7,5.9,75,-.76],
  [150,711,6.5,4.3,64,.31],[153,718,6.1,6.7,63,.82],
  [141,703,4.4,4.8,60,.23],[144,706,5.3,3.8,67,.82],
  [135,706,3.4,3.6,74,.53,1],[146,710,5.1,4.3,71,.41]
];
// The seaward spurs are shorter than the main ridges. Their steep
// faces break into scree on one side and lead to ledges on the other.
const spurs={
  talaia:[
    [-552,960,42,36,122,.35],[-512,957,16,24,102,.58],
    [-527,932,23,25,121,.8],[-516,915,17,13,95,.77],
    [-541,907,25,24,107,1.08],[-560,885,21,26,87,1.4],
    [-530,895,10,19,79,1.1],[-503,938,13,20,74,.42],
    [-507,922,8,12,88,.51],[-492,927,13,14,52,.19],
    [-485,912,9,12,37,.73],[-475,929,8,14,21,.43],
    [-514,884,9,13,31,.83],[-510,869,4,8,11,.65]
  ],
  torrent:[
    [-78,989,18,15,64,-.21],[-73,1007,14,16,46,.53],
    [-79,1025,14,12,29,.26],[-76,1034,7,13,14,-.31],
    [-65,1032,5,8,12,.18],[-69,1018,12,9,35,.41],
    [-61,1010,6,11,36,-.82],[-58,1024,6,5,13,-.28],
    [-64,995,10,10,41,-.39],[-65,982,14,11,59,-.11],
    [-58,988,6,8,34,-.71],[-59,977,8,14,32,-.76],
    [-60,959,17,18,43,-.6],[-48,949,21,16,38,-1.12],
    [-32,936,21,19,47,-1.44],[-12,924,14,19,50,-1.33],
    [-14,945,11,16,27,-1.71],[-28,950,11,13,23,-1.26],
    [-31,961,6,8,16,-1.79],[-44,963,10,9,21,-1.34],
    [-25,970,4,8,7,-1.48],[-45,974,6,10,11,-1.17]
  ],
  pinar:[
    [86,922,14,19,61,2.62],[91,937,15,14,56,-3.04],
    [97,953,13,19,67,2.86],[100,971,14,14,52,3.34],
    [91,985,19,18,60,3.54],[94,1006,21,16,38,3.81],
    [95,1024,13,15,54,-3.06],[96,1043,17,18,38,-2.62],
    [84,1045,11,14,23,-2.28],[81,1025,11,15,28,3.21],
    [83,962,12,14,37,3.77],[79,947,10,9,31,2.98],
    [74,980,10,17,44,2.89],[66,990,7,10,29,2.83],
    [63,971,5,6,18,3.34],[58,965,5,7,10,2.53],
    [58,949,12,17,21,3.14],[49,949,8,10,15,3.38],
    [41,955,5,8,8,2.97]
  ],
  badia:[
    [-207,1162,21,25,92,2.76],[-182,1149,26,23,61,1.87],
    [-161,1139,14,23,69,2.08],[-151,1133,18,17,43,2.12],
    [-202,1133,12,19,37,2.17],[-196,1126,8,11,19,2.45],
    [-221,1149,21,11,49,2.91],[-232,1141,11,8,21,2.59],
    [-243,1150,14,12,17,2.3],[-237,1125,9,7,8,2.42],
    [-48,1213,5,8,10,1.18],[-58,1222,7,5,9,2.31],
    [-62,1225,6,8,7,1.48],[-32,1206,5,7,10,1.62],
    [-40,1205,9,6,11,1.37],[-49,1206,6,7,5,1.78]
  ],
  oest:[
    [-607,716,37,32,169,-.43],[-563,711,25,17,133,-.29],
    [-539,689,19,23,143,-.48],[-540,671,23,14,102,-.61],
    [-518,699,18,12,91,-.61],[-564,657,23,14,129,-.31],
    [-541,752,31,17,101,-.63],[-558,737,19,25,127,-.81],
    [-601,767,21,34,122,-.56],[-634,776,31,29,133,-.41],
    [-615,783,19,23,81,-.73],[-600,782,15,13,86,-.88],
    [-301,768,14,21,24,-.23],[-323,769,19,16,13,-.63],
    [-313,789,8,14,11,-.79],[-328,795,9,8,7,-.58]
  ]
};

// Below the rock faces of the pass, two lower wooded ridges enclose the
// port. Each station gives the position and height of the crest and the
// distance to its two shores, in metres. Both ends run underwater.
const bay={
  boquer:[
    [41,308,-3,38,39],[57,304,17,60,52],[73,291,27,82,77],[94,288,34,87,95],
    [114,301,24,109,86],[145,303,35,93,92],[176,347,43,110,64],
    [197,324,36,107,98],[226,350,51,123,123],[256,320,48,116,151],
    [293,351,36,139,169],[342,389,58,182,164],[385,398,37,147,137],
    [426,448,24,159,125],[477,488,-3,93,98]
  ],
  avancada:[
    [-694,701,-3,90,72],[-592,667,23,102,110],[-484,631,39,182,124],
    [-379,594,67,238,116],[-320,522,49,176,91],[-256,451,51,104,98],
    [-201,428,64,103,107],[-156,413,72,96,153],[-124,404,49,84,148],
    [-101,428,53,116,103],[-75,427,41,89,116],[-49,438,22,94,68],
    [-32,423,13,55,61],[-20,412,-3,42,36]
  ]
};

function foothills(kit,lime,shore){
  const slopes=[[-1,0],[-.91,.075],[-.83,.217],[-.71,.268],[-.57,.467],
    [-.34,.62],[-.17,.86],[0,1],[.31,.64],[.64,.29],[1,0]];
  let seed=1452;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const [name,ridge] of Object.entries(bay)){
    const positions=[],paint=[],index=[],edge=[],cols=slopes.length;
    const end=(ridge.length-1)*4;
    for(let i=0;i<=end;i++){
      const k=Math.floor(i/4),t=(i%4)/4;
      const a=ridge[k],b=ridge[k+1]??a;
      const [x,z,h,south,north]=a.map((v,j)=>v+t*(b[j]-v));
      const spacing=(b[0]-a[0])/4;
      for(let j=0;j<cols;j++){
        const [flank,level]=slopes[j];
        const w=flank<0?south:north;
        const y=SEA-1.97+(h+3)*level*(.91+.19*rand());
        const p=[x+(rand()-.5)*Math.min(4,spacing*.56),y,z+w*(flank+.076*(rand()-.5))];
        if(j===0)edge.push(p);
        const v=positions.length/3;
        positions.push(...p);
        paint.push(.82+.31*rand(),level,2);
        if(i&&j)index.push(v-cols-1,v-cols,v-1, v-1,v-cols,v);
      }
    }
    // Plant the silhouettes on the actual facets, including the skyline.
    // The dark underside goes through the triangle at its planted point.
    const triangles=index.length;
    for(let i=0;i<triangles;i+=3){
      const a=index[i],b=index[i+1],c=index[i+2];
      const course=a%cols;
      if(course>7||rand()>(course<6?.096:.32))continue;
      const at=k=>.25*positions[3*a+k]+.41*positions[3*b+k]+.34*positions[3*c+k];
      const x=at(0),y=at(1),z=at(2);
      if(y<4.1)continue;
      const r=1.14+rand()*2.61,base=positions.length/3;
      for(let j=0;j<5;j++){
        const t=x+1.256637*j;
        positions.push(x+r*Math.cos(t),y+.27*r*rand(),z-r*Math.sin(t));
        const k=base+(j+1)%5;
        index.push(base+j,k,base+5, k,base+j,base+6);
      }
      positions.push(x+.08*r,y+r*(.48+rand()*.34),z-.19*r, x,y-r,z);
      for(let j=0;j<7;j++)paint.push(.71+.49*rand(),j===5?1:.33,3);
    }
    shore.push(edge);
    relief(kit,positions,paint,lime,name,775,true,index);
  }
}

// An asymmetric ribbed section, with two weathering benches and a folded
// cap. Each course shares positions with its neighbour all the way down
// to the sea. The irregular waterline is also the source of the surf.
function outcrop(spec,seed,position,paint,index,remote,spur,bayFace){
  const [x,z,r,d,peakHeight,a,spire]=spec;
  const h=peakHeight*(bayFace?.64:1);
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const cs=Math.cos(a),sn=Math.sin(a);
  const xyz=(u,v,y)=>[x+u*r*cs+v*d*sn,y,z+v*d*cs-u*r*sn];
  const count=spur?8:remote?9:spire?11:17,rings=[],bays=[];
  const salt=.87+.21*rand(),slip=.08+.21*rand();
  for(let i=0;i<count;i++){
    const angle=(i+.28*rand())*2*Math.PI/count;
    const c=Math.cos(angle),s=Math.sin(angle);
    const rib=i%3===1?-.094:.057;
    const relief=.91+rib+.15*rand();
    bays.push({
      u:Math.sign(c)*Math.abs(c)**.76*relief,
      v:Math.sign(s)*Math.abs(s)**.79*relief,
      height:spur?.935-.05*c+.034*s+.064*rand():.94+.043*c-.041*s+.038*rand()+.042*rib,
      vein:.71+.29*rand()+rib
    });
  }
  const tiers=spur?[0,.24,.34,.61,.68,.89,1]:remote?[0,.29,.54,.79,1]:[0,.095,.24,.296,.535,.612,.85,1];
  for(const t of tiers){
    const ring=[];
    const slope=bayFace?1-.68*t:spur?1-.49*t:spire?1-.83*t**1.15:1-.27*t-.069*Math.sin(t*5.3)-.11*t**4;
    const bedding=spur?.13*Math.sin(t*15.4):t===.296||t===.612?-.047:t===.535?.035:0;
    const drift=spur?.17-.4*t+.11*Math.sin(t*11):slip*t+.07*Math.sin(7*t);
    for(const {u,v,height,vein} of bays){
      const k=slope+bedding+(spur?.179:.045)*(rand()-.5);
      const y=SEA-1+(h+2)*t*(height+(rand()-.5)*.026);
      const p=xyz(u*k+drift,v*k-.137*t,y);
      ring.push({p,c:[salt*vein*(.75+.25*t),t,0]});
    }
    rings.push(ring);
  }
  function triangle(a,b,c,grass=0){
    // Side walls share all their vertices. Keep a sharp edge between
    // the rock, grass cap and roots even when they meet at one point.
    for(const v of [a,b,c]){
      const cap=grass>0&&grass<1;
      let id=cap?undefined:v.index;
      if(id===undefined){
        id=position.length/3;
        if(!cap)v.index=id;
        position.push(...v.p);
        paint.push(v.c[0],v.c[1],grass);
      }
      index.push(id);
    }
  }
  const peak={p:xyz(spur?-.31:slip+.04,-.17,h),c:[salt,1,0]};
  for(let i=0;i<count;i++){
    const j=(i+1)%count;
    for(let layer=1;layer<rings.length;layer++){
      const lo=rings[layer-1],hi=rings[layer];
      triangle(lo[i],hi[i],lo[j]);
      triangle(lo[j],hi[i],hi[j]);
    }
    const top=rings.at(-1);
    triangle(top[i],peak,top[j],spire?0:.63+.35*rand());
  }
  // Wind-pruned scrub hugs the uphill edge of exposed ledges. The
  // underside of each crown penetrates its own cap triangle.
  if(!remote&&!spire&&h>(spur?17:48)){
    const crest=rings.at(-1);
    for(let i=0;i<count;i+=2){
      if(rand()<.29)continue;
      const a=crest[i].p,b=crest[(i+1)%count].p;
      const q=a.map((v,k)=>.33*v+.31*b[k]+.36*peak.p[k]);
      const r=Math.min(spur?2.65:4.8,Math.min(spec[2],spec[3])*.24)*(.71+.64*rand());
      const berry=(x,y,z)=>({p:[q[0]+x*r,q[1]+y*r,q[2]+z*r],c:[.72+.41*rand(),y,1.4]});
      const crown=berry(.13,.41+.29*rand(),-.05),root=berry(0,-.59,0);
      const ring=Array.from({length:6},(_,j)=>berry(1.14*Math.sin(j*1.047),.43*rand(),.73*Math.cos(j*1.047)));
      for(let j=0;j<6;j++){
        const a=ring[j],b=ring[(j+1)%6];
        triangle(a,b,crown,1.4);
        triangle(b,a,root,1.4);
      }
    }
  }
  const edge=rings[0].map(v=>v.p);
  edge.push(edge[0]);
  return edge;
}

// The road is cut across the beds, with a narrow shelf at the top. Follow
// the actual lip and step out from it in ledges, leaving all four tyres'
// contact surface alone. At a switchback the toe tucks back underground
// before the neighbouring road. Each strip ends beneath the sea or soil.
function scarps(kit,sites,lime,shore){
  const {c,terrain}=kit;
  const profile=[[0,0],[1.63,.008],[3.45,.024],[5.1,.088],[7.69,.136],
    [8.35,.242],[10.3,.269],[13.18,.428],[15.4,.473],[15.9,.582],
    [18.3,.65],[19.1,.797],[22.4,.853],[25.73,1]];
  const clip=x=>Math.max(0,Math.min(1,x));
  function station(m){
    const {coast,lookout,summit,beach,mountain,finish}=formentorSection(c,m,sites);
    const side=Math.sign(coast),u=m/c.length,h=c.widthAt(u)*.5;
    const land=c.at(u).y;
    if(Math.abs(coast)<.79||beach>.08||mountain>.19||finish>.27||land<6)return;
    const fade=clip(Math.min((Math.abs(coast)-.79)*6.15,(.08-beach)*14,
      (.19-mountain)*7,(.27-finish)*4,(land-6)*.25));
    const lip=h+1.59+(side>0?Math.max(lookout,summit)*16:0);
    const rim=c.at(u,side*lip);
    const y=terrain.contactHeight(rim.x,rim.z)-.19;
    if(y<4)return;
    // A folded bed dips across the face. Shift fissures sideways with
    // depth so that the same spot does not repeat down the whole cliff.
    const rake=Math.sin(.096*m)+.6*Math.cos(.21*m);
    const twist=8.21*Math.sin(.046*m)+4.91*Math.cos(.12*m);
    const apron=.55+.45*clip((y-6)/41);
    const row=[];
    for(const [gap,v] of profile){
      const a=m+v*twist;
      const ledge=Math.sin(a*.22+4.7*v)+.52*Math.cos(a*.43-5.69*v);
      const block=Math.cos(.83*a+14*v)+.62*Math.sin(2.73*a-28*v);
      const shelf=.76+.24*Math.sin(m*.137-3*v);
      const bulge=2.11*ledge+.93*block+v*(3.8*rake+8*shelf);
      const offset=lip+apron*(gap+clip(gap*.128)*bulge);
      const p=c.at(u,side*offset),ground=terrain(p.x,p.z);
      const t=v+(.097*rake+.018*block)*Math.sin(v*Math.PI);
      const height=y*(1-t)+(SEA-2.78)*t;
      const margin=fade*clip((ground.d-1.59)/Math.max(.12,offset-h-1.59));
      const anchor=gap<1?y:Math.min(height,ground.height-1.21);
      row.push({
        p:[p.x,anchor+(height-anchor)*margin,p.z],
        c:[.79+.14*ledge+.113*block,1-t,gap<4?-.71-.1*block:-.16]
      });
    }
    return {row,side};
  }
  const step=2.58,perMesh=64;
  let previous;
  for(let start=0;start*step<c.length;start+=perMesh){
    const xyz=[],shade=[],index=[],stones=[];
    function append(row){
      const start=xyz.length/3;
      for(const point of row){
        xyz.push(...point.p);
        shade.push(...point.c);
      }
      return start;
    }
    let edge=[];
    for(let i=0;i<perMesh;i++){
      const m=(start+i)*step;
      const sample=station(m);
      if(sample&&previous&&sample.side===previous.side){
        if(!edge.length){
          append(previous.row);
          edge.push(previous.row.at(-1).p);
          shore.push(edge);
        }
        const right=append(sample.row),left=right-profile.length;
        const [a,b]=sample.side>0?[left,right]:[right,left];
        for(let j=1;j<profile.length;j++)
          index.push(a+j-1,b+j-1,a+j, a+j,b+j-1,b+j);
        // The vegetation roots and small fragments are on the ledge's
        // own vertices. No additional batches or road obstacles.
        if(m>sites.ramal&&m<sites.platja&&Math.sin(m*.51)+Math.cos(1.03*m)>.13)
          stones.push([m,sample.row[Math.cos(m)>.32?1:2].p]);
        if(m>sites.colomer-23&&m<sites.colomer+101&&Math.cos(m*.81)>.04){
          // The terrace widens abruptly below the pines. Cluster small
          // chips around a ledge stone, with scrub rooting in the seam.
          const a=Math.cos(m*2),p=sample.row[a>.21?1:2].p;
          const r=.81+.36*Math.sin(m*1.44);
          stones.push([m,p,r,false]);
          for(const sign of [-1,1]){
            const [x,y,z]=p;
            const near=[x+.42*a*r,y+.09*sign*r,z+sign*.63*r];
            stones.push([m+sign*.31,near,r*(.75+.19*sign*a),sign===1||a<0]);
          }
        }
        edge.push(sample.row.at(-1).p);
      }else edge=[];
      previous=sample;
    }
    if(!xyz.length)continue;
    for(const [m,[x,y,z],s=.67+.35*Math.cos(m*2.7),grass=Math.sin(m*4.63)>.18] of stones){
      const base=xyz.length/3;
      for(let i=0;i<5;i++){
        const a=m+i*1.256637;
        xyz.push(x+s*Math.sin(a),y+.15*s*Math.cos(a*2),z+.73*s*Math.cos(a));
        const j=base+(i+1)%5;
        index.push(base+i,j,base+5, j,base+i,base+6);
      }
      xyz.push(x+.19*s,y+.81*s,z-.07*s, x,y-s,z);
      for(let i=0;i<7;i++)shade.push(i===5?1.13:.71,i===5?1:.41,grass?1.4:-.16);
    }
    relief(kit,xyz,shade,lime,'tall-'+start,237,true,index);
  }
}

function limestone(u){
  return new T.ShaderMaterial({
    uniforms:u,
    vertexShader:`
      attribute vec3 stone;
      varying vec3 p,n,grain;
      void main(){
        p=position;
        n=normal;
        grain=stone;
        vec4 v=viewMatrix*vec4(position,1.);
        // Retain the angular extent and occlusion of distant headlands,
        // even with the 700 m far plane used on mobile.
        float extra=max(0.,-v.z-550.);
        v.xyz*=min(1.,(550.+137.*extra/(137.+extra))/max(.1,-v.z));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform float sunset,nightMix,bolt,cloud;
      uniform sampler2D field;
      uniform vec3 sunDir,horizon;
      varying vec3 p,n,grain;
      void main(){
        vec3 dir=p-cameraPosition;
        float d=length(dir);
        // Bedding planes cross mesh boundaries. The long cross-joints
        // run down at an angle and break wherever a layer slips.
        float near=1.-smoothstep(220.,520.,d);
        vec2 joint=vec2(.63*p.x+.87*p.z+.28*p.y,p.y-.34*p.x+.21*p.z);
        vec2 cut=joint*vec2(.053,.091);
        float grit=texture2D(field,cut*.29).r-.5;
        float chips=texture2D(field,cut*.93).r-.5;
        float grade=cut.y+.09*grit+.04*chips;
        float split=cut.x+.096*sin(grade*1.6)+.061*chips;
        float bed=sin(grade*5.6+.56*split)+.55*sin(3.81*split);
        float seam=fract(grade*1.26+.067*bed+.9*grit);
        float crack=abs(fract(split*1.86+.11*bed+.28*grit)-.5);
        float width=max(.003,fwidth(grade));
        float stroke=1.-smoothstep(.016,.062+width,abs(seam-.61));
        float groove=1.-smoothstep(.01,.045+fwidth(split),crack);
        float line=stroke*smoothstep(-.04,.13,grit-.63*chips)+groove*smoothstep(-.01,.27,grit+chips);
        float strata=.92+.14*seam+.052*cos(4.1*grade)+.35*grit+.31*chips;
        vec3 light=normalize(vec3(sunDir.x-.68,.43+sunDir.y*.41,sunDir.z+.32));
        vec3 facet=normalize(cross(dFdx(p),dFdy(p)));
        vec3 plane=normalize(mix(n,facet,grain.z<0.?.36:1.-.57*near));
        float rim=dot(plane,light);
        float slope=rim+near*(.51*grit+.44*chips+.128*bed);
        float face=smoothstep(-.13-.17*near,.036+.26*near,slope);
        vec3 shadow=mix(vec3(.083,.144,.226),vec3(.072,.123,.212),sunset);
        vec3 warm=mix(vec3(.874,.798,.627),vec3(1.37,.534,.236),sunset);
        vec3 chalk=mix(shadow*(.79+.41*plane.y),warm*(.73+.28*rim),face);
        chalk*=grain.x*(1.-.41*min(1.,line)*(1.-smoothstep(.07,.24,width)));
        vec3 cap=vec3(.052,.092,.028)*(.83+.28*face);
        float growth=smoothstep(.981,1.023,grain.y+.019*bed)*.34;
        if(grain.z<0.){
          // A shallow overhang casts broad shadows on the lower road.
          // Strips without one pick up a warmer bounce off the water.
          float wall=smoothstep(.03,.67,slope+.17*bed);
          vec3 earth=mix(vec3(.066,.087,.138),vec3(.43,.248,.157),wall);
          float under=.43+.51*grain.y-.14*smoothstep(.9,.995,grain.y);
          chalk=mix(chalk,earth,.61)*under;
          growth=max(growth,max(0.,-grain.z-.17)*smoothstep(-.3,.7,plane.y+.31*bed));
        }
        growth=max(growth,.79*smoothstep(.57,.98,plane.y+.89*grit+.74*chips-.23));
        chalk=mix(chalk,cap,max(grain.z*smoothstep(.67,.92,plane.y),growth));
        chalk*=mix(1.,strata,near);
        if(grain.z>3.5){
          // Exposed limestone and scrub on the shoulders of the peninsula.
          float bedrock=smoothstep(-.39,.93,rim+.69*grit+.55*chips+.16*bed);
          float cleft=smoothstep(.64,1.,grain.x+.08*grit);
          vec3 rock=mix(vec3(.063,.078,.099),vec3(.652,.522,.363),bedrock);
          float ledge=smoothstep(.31,.87,plane.y+.97*grit+.88*chips+.13*bed);
          vec3 pine=mix(vec3(.019,.032,.016),vec3(.106,.133,.043),bedrock);
          chalk=mix(rock,pine,ledge*smoothstep(1.,9.,p.y));
          chalk*=strata*mix(.65,1.,cleft)*grain.x*(1.-near*.37*min(1.,line));
        }else if(grain.z>2.5){
          float sun=smoothstep(-.31,.93,.69*plane.y+.31*rim+.46*grain.y);
          chalk=mix(vec3(.026,.047,.034),vec3(.152,.17,.064),sun)*grain.x;
        }else if(grain.z>1.7){
          vec2 soil=(p.xz+vec2(.58,.31)*p.y)*.021;
          float grove=texture2D(field,soil).r-.5;
          float crown=texture2D(field,soil*3.63).r-.5;
          float bush=smoothstep(.09,.85,plane.y+1.47*grove+.81*crown-.15*bed);
          float lift=smoothstep(-.44,1.07,rim+.91*grove+1.06*crown+.28*grit);
          vec3 pine=mix(vec3(.025,.047,.028),vec3(.175,.191,.076),lift);
          vec3 stone=mix(vec3(.087,.098,.132),vec3(.642,.541,.388),lift);
          chalk=mix(stone*strata,pine,bush*smoothstep(.63,4.,p.y))*grain.x*(1.+.49*crown);
        }else if(grain.z>1.)chalk=mix(vec3(.018,.036,.019),vec3(.137,.154,.041),
          smoothstep(.07,1.14,plane.y+.31*rim))*grain.x;
        // Blue bounce under the toe, charcoal staining at the tidal line.
        chalk=mix(chalk,vec3(.12,.24,.36),.38*exp(-max(0.,p.y)*.038));
        chalk*=.52+.48*smoothstep(.12,3.8,p.y);
        vec3 mist=mix(vec3(.332,.486,.646),vec3(.205,.343,.544),sunset);
        float aerial=.58*smoothstep(230.,1380.,d);
        if(grain.z>3.5){
          aerial*=.58;
          float foam=(1.-smoothstep(.1,1.31,abs(p.y+.51)+grit+chips))*smoothstep(644.,834.,d);
          chalk=mix(chalk,vec3(.23,.44,.53),foam);
        }
        chalk=mix(chalk,mist,aerial);
        float depth=smoothstep(1520.,2730.,d);
        vec3 haze=mix(horizon,vec3(.60,.552,.707),.28*sunset);
        chalk=mix(chalk,haze,.67*depth);
        float bay=1.-smoothstep(165.,397.,cameraPosition.z);
        chalk=mix(chalk,haze,.72*bay*smoothstep(304.,956.,d));
        chalk=mix(chalk,vec3(.023,.043,.091)+chalk*.147,cloud*.77);
        chalk=mix(chalk,vec3(.004,.011,.034)+chalk*.136,nightMix);
        chalk+=vec3(.14,.23,.46)*bolt*(.46+.61*face);
        gl_FragColor=vec4(chalk,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

// Unsigned distance from the actual rock footing. Two chamfer passes
// put all overlapping stacks into one map, so their foam never doubles.
function fringe(shore){
  const west=-324,south=708,width=1104,height=904;
  const data=new Uint8Array(width*height).fill(255);
  for(const ring of shore){
    let a=ring[0];
    for(let j=1;j<ring.length;j++){
      const b=ring[j];
      const dx=b[0]-a[0],dz=b[2]-a[2];
      const count=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))*1.8);
      for(let i=0;i<count;i++){
        const x=Math.floor(a[0]+dx*i/count-west),z=Math.floor(a[2]+dz*i/count-south);
        if(x>=0&&x<width&&z>=0&&z<height)data[z*width+x]=0;
      }
      a=b;
    }
  }
  for(let j=1;j<height;j++)for(let i=j*width+1;i<(j+1)*width-1;i++){
    data[i]=Math.min(data[i],data[i-1]+3,data[i-width]+3,data[i-width-1]+4,data[i-width+1]+4);
  }
  for(let j=height-2;j>=0;j--)for(let i=(j+1)*width-2;i>j*width;i--){
    data[i]=Math.min(data[i],data[i+1]+3,data[i+width]+3,data[i+width-1]+4,data[i+width+1]+4);
  }
  const map=new T.DataTexture(data,width,height,T.RedFormat);
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  return {map,west,south,width,height};
}

function breakers(kit,u,shore){
  const {map,west,south,width,height}=fringe(shore);
  const g=new T.PlaneGeometry(width,height,12,10).rotateX(-Math.PI/2)
    .translate(west+width*.5,SEA+.041,south+height*.5);
  const material=new T.ShaderMaterial({
    uniforms:{...u,kelp:{value:map}},transparent:true,depthWrite:false,
    // Offshore the actual 4 cm gap is below the 24-bit depth precision.
    polygonOffset:true,polygonOffsetUnits:-3,
    vertexShader:`
      varying vec3 point;
      varying vec2 coords;
      void main(){
        point=position;
        coords=vec2(uv.x,1.-uv.y);
        vec4 v=viewMatrix*vec4(point,1.);
        float extra=max(0.,-v.z-550.);
        v.xyz*=min(1.,(550.+137.*extra/(137.+extra))/max(.1,-v.z));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec3 point;
      varying vec2 coords;
      uniform sampler2D kelp;
      uniform float skogTime,nightMix,cloud,bolt;
      void main(){
        float d=texture2D(kelp,coords).r*85.;
        if(d>83.)discard;
        vec2 p=point.xz;
        float t=skogTime;
        float bay=sin(.157*p.x+cos(.19*p.y)+t*.81)+.62*cos(.56*p.y-.79*t);
        float swirl=.7*sin(.94*p.y+t*.6+bay)+.5*sin(p.x*1.34-.83*t);
        float shoal=d+.66*bay+.43*swirl;
        float surf=1.-smoothstep(1.34,3.67,abs(shoal-1.-.73*sin(.91*t)));
        float rip=1.-smoothstep(.2,1.47,abs(shoal-7.3-1.13*sin(t*.71)));
        surf=max(surf,rip*smoothstep(-.27,.85,bay)*.91);
        vec3 wash=vec3(.66,.903,1.)*(.93+.091*swirl);
        vec3 reef=mix(vec3(.012,.079,.176),vec3(.004,.47,.688),smoothstep(2.,29.,d));
        reef=mix(reef,vec3(.003,.224,.487),smoothstep(20.,74.,d));
        float fade=smoothstep(.81,.99,coords.x)+smoothstep(.92,1.,coords.y)
          +1.-smoothstep(.0,.09,coords.y)+1.-smoothstep(.0,.09,coords.x);
        vec3 c=mix(reef*(1.+.033*bay),wash,surf);
        float alpha=mix(.89*(1.-smoothstep(27.,82.,d)),1.,surf);
        c*=mix(vec3(1.),vec3(.075,.084,.16),nightMix)*(1.-.3*cloud);
        c+=vec3(.18,.31,.42)*bolt;
        gl_FragColor=vec4(c,alpha*(1.-min(1.,fade)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  material.addEventListener('dispose',()=>map.dispose());
  const foam=new T.Mesh(g,material);
  foam.name='formentor-rompiente';
  kit.distant(foam,890);
}

function relief(kit,xyz,paint,material,name,reach,cull,index){
  const g=new T.BufferGeometry();
  g.setIndex(index);
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('stone',new T.Float32BufferAttribute(paint,3));
  g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);
  mesh.name='formentor-caliza-'+name;
  mesh.frustumCulled=cull;
  kit.distant(mesh,reach);
}

// The normal road skirt stops 58 m beyond the timing line. Wrap it in
// one continuous limestone nose, traced in the frame of the last straight.
// Stations are [cross-road, along-road, breadth of the rock shelf]. The
// lower ledges dip away from the headland, never back towards the road.
function lighthouseFooting(kit,ridge){
  const f=kit.batch('punta').frame(kit.c.length);
  const outline=[
    [-14,-98,1.3],[-15,-75,4.7],[-15,-51,6.1],[-16,-30,3.8],
    [-16,-10,7.6],[-16,19,6.3],[-15,33,8.4],[-14,52,10],
    [-12,55,14],[-4,55,10],[3,55,13],[15,55,18],[22,55,13],[32,55,8],
    [36,50,16],[36,38,13.5],[36,22,12.2],[37,4,11.6],[38,-42,3]
  ];
  const path=[];
  for(let i=1;i<outline.length;i++){
    const [x,z,r]=outline[i-1],[u,v,w]=outline[i];
    const n=Math.ceil(Math.hypot(u-x,v-z)/2.41);
    for(let j=0;j<n;j++)path.push([x+(u-x)*j/n,z+(v-z)*j/n,r+(w-r)*j/n]);
  }
  path.push(outline.at(-1));
  const xyz=[],paint=[],index=[];
  for(let i=0;i<path.length;i++){
    const [x,z,r]=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
    const yaw=Math.atan2(a[1]-b[1],b[0]-a[0]);
    const v=Math.sin(yaw),w=Math.cos(yaw);
    const y=kit.c.at(1+Math.min(z,0)/kit.c.length).y;
    const seam=.72*Math.sin(i*.72)+.51*Math.sin(2.19*i);
    const drift=.85*Math.sin(i*.34)-.38*Math.cos(2.9*i);
    const heel=SEA-3.1;
    const profile=[
      [0,-.8],[.27*r,.1+.68*seam],[.85*r+drift,-1.34+.87*seam],[r+drift,-3.3+seam],
      [r+3.1+seam,-13+4*drift],[r+5.4+seam,-15.1+3.9*drift],[r+6.6+seam,-39+4*drift],
      [r+10+2*seam,-44+4*drift],[r+16+4*seam,heel-y]
    ];
    const n=profile.length;
    for(let j=0;j<n;j++){
      const [width,h]=profile[j],k=xyz.length/3;
      const p=f.point(x+v*width,y-f.p.y+h,z+w*width);
      xyz.push(p.x,p.y,p.z);
      // Share the scrub and weathered rock of the exposed peninsula.
      paint.push(.98+.163*seam+.047*Math.sin(i*3+j),1-j/(n-1),4);
      if(i&&j)index.push(k-n-1,k-n,k,k-n-1,k,k-1);
    }
  }
  ridge('punta-far',xyz,paint,index,362);
}

export function capeCliffs(kit,u,ranges,sites){
  const lime=limestone(u),shore=[];
  foothills(kit,lime,shore);
  const ridge=(name,xyz,paint,index,reach)=>relief(kit,xyz,paint,lime,name,reach,reach<700,index);
  lighthouseFooting(kit,ridge);
  nauRelief(ridge,shore);
  nauFooting(kit,sites,ridge,shore,outcrop);
  let seed=12397;
  for(const [name,group] of Object.entries({inland,inlet,stacks,far,west,...ranges,turnout,...spurs})){
    // The bay replaces the two capes (14 each) and a 16-rock shelf.
    // Keep all the other outcrops on their original procedural seeds.
    if(group===far)seed+=30*593;
    if(group===west)seed+=14*593;
    if(name==='colomer'||name==='punta-499'||name==='punta-511'){
      seed+=group.length*593;
      continue;
    }
    if(!group.length)continue;
    const remote=name.startsWith('punta');
    const bayFace=remote&&group[0][1]<680;
    const xyz=[],paint=[],index=[];
    for(const data of group){
      const edge=outcrop(data,seed+=593,xyz,paint,index,remote,!!spurs[name]||group===turnout,bayFace);
      if(group!==far)shore.push(edge);
    }
    const cull=!!spurs[name]||remote||group===inland||group===inlet||group===west||group===turnout;
    const sight=spurs[name]?371:group===far?3300:group===stacks?1380:710;
    relief(kit,xyz,paint,lime,name,sight,cull,index);
  }
  scarps(kit,sites,lime,shore);
  breakers(kit,u,shore);
}
