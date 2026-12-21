import {SEA} from './rally-water.js';

// Cross sections for the view from the Punta de la Nau. The two sides of
// each ridge meet at a spine and close below sea level. Coordinates in m,
// along/across the bay from the outer terrace, then crest height and run.
// The small saddle, sea channel, stepped west face and pine-covered near
// spur are deliberately at different depths for the moving cameras.
const island=[
  [932,-194,-3,6],[930,-192,12,7],[925,-190,46,9],[916,-185,57,12],
  [915,-179,62,17],[918,-172,65,19],[925,-163,60,14],[928,-159,55,12],
  [921,-153,53,13],[927,-145,35,12],[931,-141,8,7],[938,-139,-4,4]
];
const head=[
  [949,-123,-6,9],[948,-121,17,11],[930,-115,18,11],[937,-109,70,21],
  [936,-105,88,23],[926,-96,102,39],[948,-92,96,44],[964,-89,118,49],
  [955,-80,143,69],[949,-74,155,76],[948,-65,161,78],[927,-57,165,87],
  [922,-45,164,86],[942,-36,162,79],[925,-27,157,83],[915,-18,152,84],
  [898,-8,144,90],[916,7,130,86],[879,22,126,104],[868,28,130,105],
  [832,39,119,129],[850,46,117,127],[821,52,111,125],[788,66,103,136],
  [773,84,100,140],[689,97,86,149],[664,104,75,165],[672,126,71,173],
  [621,136,68,186],[595,152,72,194],[626,179,93,207],[632,214,105,233],
  [608,230,92,205],[604,258,109,166],[599,305,96,148],[589,340,65,144],
  [525,419,19,80],[548,460,-6,19]
];
const east=[
  [1190,41,-5,18],[1166,63,56,52],[1137,94,81,62],[1097,127,99,69],
  [1069,162,100,93],[1058,192,117,104],[1065,218,122,105],[1091,235,114,106],
  [1130,254,92,104],[1120,270,99,113],[1062,303,125,94],[1039,343,129,130],
  [1058,380,153,126],[1082,392,155,130],[1065,439,168,135],[1017,465,170,149],
  [980,487,190,154],[1002,506,185,182],[1040,540,216,148],[1060,569,221,130],
  [1050,613,203,136],[1001,625,148,160],[934,661,130,151],[928,690,117,122],
  [911,718,101,70],[890,749,32,28],[876,818,-5,21]
];
const shore=[
  [737,76,-4,25],[695,89,13,16],[640,95,24,27],[581,103,29,53],
  [572,111,35,62],[521,119,39,85],[463,124,39,116],[430,131,41,134],
  [395,135,45,165],[399,141,52,154],[367,150,49,141],[374,164,68,134],
  [363,182,76,151],[310,191,82,164],[321,215,91,178],[278,222,102,192],
  [243,256,123,185],[237,281,122,183],[259,306,134,170],[247,341,106,140],
  [246,363,90,120],[267,401,61,97],[316,435,35,66],[376,473,-7,42]
];
const spur=[
  [179,-35,-5,5],[175,-33,6,6],[172,-31,10,7],[165,-29,33,9],
  [164,-26,39,11],[163,-23,41,12],[161,-21,42,14],[162,-16,41,13],
  [158,-11,39,15],[151,-8,38,19],[157,-4,36,24],[151,0,35,23],
  [145,5,32,25],[142,9,30,27],[140,13,30,29],[136,16,30,34],
  [131,20,31,34],[125,25,32,35],[114,28,32,37],[105,33,33,41],
  [91,45,35,46],[83,53,39,50],[72,66,43,59],[68,74,47,63],
  [61,82,49,61],[51,98,57,77],[47,109,59,84],[50,129,53,96],
  [51,146,52,106],[61,166,35,91],[72,185,20,70],[86,212,-7,44]
];

// Lift through the scree, near-vertical clefts, then the inclined back.
// Each successive section shares its edge with the previous one.
const profile=[
  [-.06,-.02],[0,0],[.072,.078],[.19,.137],[.25,.25],[.265,.39],
  [.38,.473],[.39,.67],[.52,.724],[.62,.84],[.86,.952],[1,1],
  [1.32,.90],[1.68,.74],[2.12,.49],[2.35,.17],[2.63,0],[2.67,-.05]
];
export function nauRelief(emit,foam){
  let seed=3656;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const sin=Math.sin,cos=Math.cos,az=38.5*Math.PI/180,co=cos(az),si=sin(az);
  function ridge(name,sections,step,reach,wooded){
    const xyz=[],tone=[],index=[],front=[],back=[];
    function vertex(x,y,z,shade,t,kind){
      // Turn the landward end of the spurs back behind the return leg.
      const bend=sections===spur?Math.max(0,z-53)*.48:Math.max(0,z-270)*.32;
      xyz.push(159+x*co-z*si+bend,y,770+x*si+z*co);
      tone.push(shade,t,kind);
    }
    const pines=[];
    const stride=profile.length;
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i];
      const n=Math.max(2,Math.ceil(Math.hypot(b[1]-a[1],b[0]-a[0])*.52/step));
      for(let j=i===1?0:1;j<=n;j++){
        const [toe,r,h,depth]=a.map((v,k)=>v+(b[k]-v)*j/n);
        const scale=Math.min(1,Math.max(0,h/24));
        const crack=(.57*sin(1.33*r/step)+.4*sin(3.1*r/step)+.7*rand()-.38);
        const base=xyz.length/3;
        for(let l=0;l<stride;l++){
          const [run,t]=profile[l];
          const noise=scale*(rand()-.5),f=scale*sin(t*Math.PI);
          const cut=scale*crack+noise*.52+f*.27*sin(23*t+.33*r);
          const x=toe+depth*run+step*((.59+f*.63)*cut+f*.37*sin(r/step+t*3));
          const y=t>0?SEA+(h-SEA)*t+step*(.77*noise+cut*.51+f*sin(r/step+t*2.7)*.53)
            :SEA+(t<0?-.64:0);
          const z=r+step*(noise*.23+.57*f)-(wooded?0:scale*t*h*.138);
          vertex(x,y,z,.94+.15*noise-.155*cut,t,4);
          if(l===1||l===stride-2)(l===1?front:back).push(xyz.slice(-3));
          if(base&&l){
            const u=base+l,v=u-stride;
            index.push(v-1,u-1,u, v-1,u,v);
          }
          if(wooded&&y>9&&l>=9&&l<=13&&rand()<(l===11?.9:.39))
            pines.push([x,y,z,step*(.79+.97*rand())]);
        }
      }
    }
    // Silhouette clumps break up the pine line without individual trees.
    for(const [x,y,z,s] of pines){
      const start=xyz.length/3;
      for(let k=0;k<5;k++){
        const a=k*1.256637;
        vertex(x+s*cos(a),y+s*(.04+.26*rand()),z+.86*s*sin(a),.73+.39*rand(),.32,3);
        const i=start+k,j=start+(k+1)%5;
        index.push(j,i,start+5, i,j,start+6);
      }
      vertex(x-.21*s,y+.57*s,z+.26*s,.78+.23*rand(),1,3);
      vertex(x,y-1.6*s,z,.6,.1,3);
    }
    foam.push([...front,...back.reverse(),front[0]]);
    emit(name,xyz,tone,index,reach);
  }
  ridge('colomer',island,2.1,1710,false);
  ridge('cap',head,4.2,1890,false);
  ridge('llevant',east,8,1930,false);
  ridge('cala',shore,6,1420,true);
  ridge('espero',spur,1.9,590,true);
}

// The ridge carrying the walk is narrow under the entrance, then turns
// into the sea. Stations are in the same local frame as the stonework:
// chainage, centre, elevation, left and right extents of the crest.
const crest=[
  [12,0,-.8,4.1,3.8],[13.46,-.39,.22,5.82,5.23],[15.37,-.42,1.14,6.8,6.94],
  [16.15,-.28,1.55,7.7,7.34],[18.26,.66,1.62,8.52,10.56],[20.33,1.78,1.67,9.52,11.06],
  [21.37,3.66,1.96,9.44,10.67],[22.87,5.43,2.67,8.73,11.52],[23.91,7.39,3.21,8.42,11.24],
  [24.95,9.18,4.11,7.43,11.45],[26.09,10.28,4.84,7.39,11.36],[27.84,11.89,5.15,8.97,11.37],
  [29.16,12.41,4.42,8.32,12.43],[30.55,13.4,3.68,9.82,13.29],[31.68,15.23,3.03,9.56,16.96],
  [32.89,17.33,2.77,10.94,15.8],[34.47,19.74,2.57,10.4,15.72],[35.42,21.64,2.54,10.34,14.45],
  [37.11,23.71,2.44,10.19,12.81],[38.93,24.29,2.37,8.45,12.28],[40.73,26.06,2.3,8.63,9.21],
  [42.18,27.83,1.87,8.25,8.62],[43.99,28.69,.55,7.16,6.87],[44.87,29.88,-1.7,6.44,6.62],
  [46.12,30.54,-6.76,6.12,5.61],[46.74,30.96,-11,5.2,5.16],[47.34,31.12,-19,4.9,4.3],
  [49.3,31,-31,4.62,4.59],[49.69,32.12,-41,3.59,4.07],[52.65,32,-54,3.13,3.32],
  [54.21,33,-69,2.82,2.74],[55,33.1,-86,2.39,2.14]
];
export function nauFooting(kit,sites,emit,foam,outcrop){
  const {point}=kit.batch('nau').frame(sites.colomer+63);
  const xyz=[],tone=[],index=[],left=[],right=[];
  const flank=[[0,0],[.6,.02],[1.3,.14],[1.6,.21],[2.8,.26],[3.32,.47],[5.41,.56],[6.2,.8],[9.2,1]];
  function vertex(x,y,z,rough,t,kind){
    const p=point(x,y,z);
    xyz.push(p.x,p.y,p.z);
    tone.push(rough,t,kind);
  }
  for(const [x,z,h,l,r] of crest){
    const row=xyz.length/3,level=point(x,h,z).y;
    for(const sign of [-1,1]){
      if(sign===1)vertex(x,h,z,.69,.79,4);
      for(let j=0;j<flank.length;j++){
        const [d,t]=flank[sign<0?flank.length-j-1:j];
        const gap=sign<0?l:r;
        const split=Math.sin(x*2.83+t*9)+.56*Math.cos(x*1.1-t*6.4);
        const offset=gap+d+(d*.18+.33)*split;
        const y=h+(SEA-2-level)*t-Math.abs(.16*split)-.14;
        vertex(x,y,z+sign*offset,.92+.126*split,1-t,4);
        if(t===1)(sign<0?left:right).push(xyz.slice(-3));
      }
    }
    const size=xyz.length/3-row;
    if(row)for(let k=row+1;k<row+size;k++)
      index.push(k-1-size,k-size,k, k-1-size,k,k-1);
  }
  foam.push([...left,...right.reverse()]);
  // Ribbed buttresses below the retaining walls. Reuse the shoreline
  // builder, including its water contact, without a separate draw call.
  let seed=1505;
  for(const [x,z,r,d,h,yaw] of [
    [23,-3.95,2.1,3.8,-7.2,.86],[26,-2.36,3.4,4.2,-4.7,.21],
    [29,1.21,3.1,4.8,-6.8,-.52],[32,3.38,4,4.61,-4.9,-.72],
    [35,5.86,2.8,4.62,-10,.54],[37,8.52,3.35,3.81,-7.8,.66],
    [38.32,11.02,2.41,3,-4.7,.78],[40,14.18,3.5,4.12,-6.1,.42],
    [43.84,18.75,2.66,3.2,-6.3,-.48],[45.32,22.64,3.25,4.4,-5.7,-.83],
    [46.79,26.01,2.96,4.31,-8.6,.41],[47.19,31.42,3.47,3.3,-7.5,.57],
    [42.12,35.63,3.66,4.22,-9.6,.89],[39.18,37.68,3.18,4.26,-5.75,-.38],
    [35.34,36.98,3.49,4.73,-4.87,.55],[32.87,35.83,2.4,3.3,-3.7,-.67],
    [30.18,32.15,3.54,4.11,-9.74,.19],[28.48,29.03,3.1,3.61,-5.29,-.83],
    [27.58,25.89,3.42,3.46,-6.42,.51]
  ]){
    const p=point(x,h,z);
    foam.push(outcrop([p.x,p.z,r,d,p.y,yaw],seed+=593,xyz,tone,index,false,true,false));
  }
  emit('nau',xyz,tone,index,293);
}
