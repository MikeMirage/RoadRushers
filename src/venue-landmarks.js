// Small, local dioramas. All pieces feed the same instancing batches as the
// rest of the track. x points away from the road; z runs along the verge.
const chalk='#fff3da', tar='#172c40', steel='#486177', rust='#c24b32';
const ochre='#ffae33', teal='#18a7a3', red='#db3736', wood='#985037';
const tau=2*Math.PI;

function lookout(f,accent){
  for(const x of [-1.1,1.1])for(const z of [-1.5,1.5])f(x,.64,z,.18,2.16,.18,wood);
  f(0,1.51,0,3.65,.2,4.5,chalk);
  f(.36,2.06,0,2.25,1.1,3.27,teal);
  f(.36,2.68,0,2.24,.86,3.2,'#214359');
  for(const z of [-1.57,0,1.57])f(-.78,2.75,z,.09,1.14,.09,chalk);
  f(.15,3.26,0,3.08,.23,3.9,accent,'box',0,.1);
  for(let i=0;i<5;i++)f(-1.05,.17+i*.28,3.51-i*.32,1.23,.14,.39,wood);
  // Rescue boards, a white cross and a triangular wind sock.
  for(const i of [-1,1])f(-1.44,.82,i*.62,.21,2.35,.52,i<0?ochre:red,'crown',0,-.18);
  f(-.82,2.05,0,.06,.68,.21,chalk);f(-.83,2.05,0,.06,.21,.68,chalk);
  f(.4,3.94,1,.08,1.73,.08,tar);
  f(.4,4.54,1.54,.42,1.26,.42,red,'trunk',1.38);
}

function jetty(f,accent){
  f(0,.04,0,5.9,1.09,5.7,'#614636');
  for(let i=-3;i<=3;i++)f(0,.65,i*.82,6,.14,.77,i%2?'#be855c':'#cc9268');
  for(const z of [-2.36,2.36])for(const x of [-2.48,2.48]){
    f(x,.4,z,.41,2.54,.41,wood,'trunk');f(x,1.56,z,.39,.32,.39,chalk,'disc');
  }
  f(-.74,1.24,0,1.38,1.1,2,accent);
  f(-.74,1.82,0,1.53,.16,2.1,chalk);
  for(const z of [-.68,.68])f(-1.44,1.24,z,.06,1.14,.12,tar);
}

function crane(f,accent){
  // Port crane's lattice frame, trolley and suspended cargo.
  f(0,-.45,0,4.7,1.5,8.7,steel);
  for(const x of [-1.5,1.5]){
    for(const i of [-1,1])f(x,3.52,i*2.55,.51,6.9,.53,ochre,'box',-i*.19);
    f(x,6.92,0,.62,.72,7.86,ochre);
    f(x,7.4,0,.64,.18,7.93,tar);
    f(x,1.48,0,.27,.25,6.2,rust);
  }
  f(0,6.42,-.53,4.2,.35,1.19,tar);
  f(1.32,5.74,-1.27,1.29,1.26,1.38,accent);
  f(1.3,5.88,-1.27,1.32,.62,1.42,tar);
  for(const z of [-1.55,.55])f(0,4.93,z,.08,2.98,.08,tar);
  f(0,2.68,-.5,2.03,1.54,3.84,teal);
  for(let i=0;i<6;i++)f(-1.04,2.68,i*.62-2.05,.1,1.41,.17,'#146c76');
}

function mill(f){
  f(0,-.38,0,3.19,1.18,6.83,'#604e3a');
  for(const s of [-1,1])f(0,.31,s*1.68,3.37,.24,.37,wood);
  for(let row=0;row<3;row++)for(let i=0;i<4-row;i++){
    const x=(i-1.5+row*.5)*.76, y=.8+.66*row;
    f(x,y,0,.78,5.68,.78,row%2?'#5f3624':'#80422d','disc',Math.PI/2);
    for(const end of [-1,1])f(x,y,end*2.84,.65,.06,.65,'#efb568','disc',Math.PI/2);
  }
  for(const x of [-1.6,1.6])for(const z of [-2,2]){
    f(x,1.05,z,.16,2.38,.16,steel);f(x,2.16,z,.21,.32,.21,ochre);
  }
}

function standOfBirch(f,accent){
  for(let i=-1;i<=1;i++){
    const h=i===0?5.2:3.7,x=i===0?1:-.55,z=i*2.58;
    f(x,h*.38,z,.46,h,.49,'#fbdfb7','trunk');
    for(let k=0;k<3;k++)f(x,.53+k*.76,z,.49,.16,.5,'#593631','trunk');
    f(x,h-.64,z,3.33,3.01,3.37,'#327046','crown');
    f(x-.19,h+.3,z-.25,2.73,2.4,2.81,i===0?'#87ac3b':'#baca46','crown');
    f(x-.96,.15,z,.48,.46,.56,accent,'crown');
  }
}

function pits(f,accent,team){
  f(0,.7,0,4.08,2.9,9,tar);
  f(0,2.18,0,4.6,.29,9.3,chalk);
  f(.42,2.94,0,3.51,1.4,8.94,'#204062');
  f(.05,3.83,0,4.85,.31,9.54,chalk);
  f(-2.43,3.73,0,.19,.47,9.57,accent);
  for(let i=-1;i<=1;i++){
    f(-2.03,.94,i*3,.28,1.83,2.62,team);
    f(-2.22,1.74,i*3,.24,.16,2.58,accent,'light');
    f(-1.39,2.92,i*3,.19,1.19,.18,chalk);
    f(-2.29,.36,i*3,.55,.61,1.72,i===0?red:ochre);
  }
}

function mesa(f){
  // Wind-cut sandstone pillars beside a stone lintel.
  for(const s of [-1,1]){
    const z=s*3.18;
    f(0,.22,z,5.37,4.86,4.52,'#a34a2b','trunk',s*.12);
    f(0,2.65,z,4.17,1.4,3.58,'#da7838','trunk',s*.15);
    f(0,4.02,z,3.26,1.45,3.18,'#b2502d','trunk',-s*.17);
    f(0,4.93,z*.8,3.58,.81,4.11,'#ec9143','trunk');
  }
  f(0,5.45,0,3.39,1.23,10.1,'#b6532a','box',.05);
  f(0,6.1,0,3.45,.48,10.22,'#f5ad61','box',.05);
  f(0,6.49,1.2,3.3,1.53,7.4,'#da7838','crown');
}

function cabins(f,accent){
  for(const i of [-1,1]){
    const z=i*2.13;
    f(0,.15,z,3.5,1.41,3.68,'#5a4b42');
    f(0,1.72,z,3.38,2.15,3.49,i===1?'#be3330':'#d3972c');
    f(-1.71,1.56,z,.09,1.77,1.14,tar);
    f(-1.76,1.89,z,.09,.49,.83,'#ffc66b','light');
    f(0,2.95,z,3.21,1.04,1.98,accent);
    for(const s of [-1,1])f(0,3.12,z+s*.9,3.89,.34,2.56,chalk,'box',s*.62);
    f(.92,3.63,z+.69,.48,1.91,.57,steel);
  }
}

function campanile(f){
  f(0,2.25,0,2.84,7.9,2.84,'#ffbc69');
  f(0,5.93,0,3.32,.37,3.32,chalk);
  f(0,6.92,0,2.5,1.78,2.5,tar);
  for(const x of [-1.23,1.23])for(const z of [-1.23,1.23])f(x,7,z,.4,1.91,.4,chalk);
  f(0,7.98,0,3.23,.33,3.23,chalk);
  f(0,9.26,0,3.19,2.55,3.19,'#148990','pine');
  f(0,10.67,0,.21,.83,.21,ochre);
  for(const i of [-1,1]){
    f(.19,1.21,i*3.12,4.75,4.22,3.27,i===1?'#ff9065':'#ffdfae');
    f(.19,3.52,i*3.12,5.1,.38,3.49,'#b34026');
    f(-2.23,1.82,i*3.12,.17,1.55,.99,teal);
  }
}

function tokyoSign(f,accent,team){
  // Layered shopfronts with lit soffits and backlit horizontal louvres.
  f(.23,1.43,0,3.07,4.04,6.69,'#121530');
  f(-1.3,1.15,0,.11,2.25,5.86,'#314669');
  for(let z=-2.44;z<2.7;z+=1.22)f(-1.42,1.27,z,.14,2.51,.11,tar);
  f(-1.53,2.79,0,.95,.33,6.87,team,'light');
  f(-1.89,2.53,0,.17,.12,6.68,chalk,'light');
  f(-1.2,3.52,-1.65,.72,3.64,1.03,accent,'light');
  for(let i=0;i<4;i++)f(-1.59,2.31+i*.77,-1.65,.14,.47,.58,tar);
  for(let i=0;i<3;i++)f(-1.37,3.23,1+i*.75,.16,.52,.36,accent,'light',0,.32);
  for(const z of [-3.15,3.15])f(-.7,3.67,z,.75,.76,.84,steel);
}

function pearl(f){
  for(let j=0;j<3;j++){
    const a=tau*j/3;
    f(Math.cos(a)*1.51,7.75,Math.sin(a)*1.51,1.06,16.6,1.06,'#cab7bf','trunk');
  }
  for(const [h,r] of [[5.8,7.3],[15.4,5.55]]){
    f(0,h,0,r,r*.92,r,'#bf316d','crown');
    f(0,h,0,r*.92,.69,r*.92,'#ff9053','light');
    f(0,h+.73,0,r*.93,.67,r*.93,'#462c66','disc');
  }
  f(0,20.3,0,.67,9,.67,'#d55678','trunk');
  f(0,22.37,0,2.56,2.81,2.56,'#ffbb56','crown');
  f(0,24.76,0,.45,.44,.45,'#fb618d','light');
}

function gondola(f,accent){
  f(.15,1.86,0,.66,6.74,.66,steel);
  f(.15,5.19,0,3.91,.31,.37,tar);
  for(const s of [-1,1])f(.15+1.58*s,5.43,0,.11,.12,11.4,tar);
  for(const s of [-1,1]){
    const x=.15+s*1.58,z=s*2.1;
    f(x,4.7,z,.13,1.56,.14,tar);
    f(x,3.63,z,1.91,1.29,1.93,tar);
    f(x,3.11,z,2.03,.75,2.14,s===1?red:accent);
    f(x,4.28,z,2.04,.24,2.12,chalk);
    f(x,3.78,z,2.01,.73,.15,steel);
  }
}

function cascade(f){
  for(let i=-2;i<=2;i++){
    const h=i%2?6:5;
    f(1,h*.34,i*1.83,4.66,h*1.42,3.18,'#354948','trunk');
    f(.87,h*.93,i*1.85,4.7,1.53,3.36,'#489533','crown');
  }
  f(-1.73,0,0,5.17,.43,7.84,'#168489','disc');
  for(let j=-1;j<=1;j++){
    f(-1.12,2.64,j*1.17,.32,5.28,1.34,j?'#30c8c0':'#8af7f0','falls',0,-.15);
    f(-1.59,.33,j*1.36,2,.63,1.81,'#d6fbee','crown');
  }
}

function seaStack(f,accent){
  for(let i=-1;i<=1;i++){
    const h=i?3.34:5.71;
    f(0,h*.22,i*2.28,4.88,h*1.42,3.46,'#604454','trunk',i*.11);
    f(0,h*.69,i*2.28,4.09,h*.51,3.18,'#be7044','trunk',i*.11);
    f(0,h*.97,i*2.28,4.16,.59,3.32,accent,'crown');
  }
}

// Minimum clearance from the closest segment, footprint radius, stable
// interval. Keep big silhouettes out of switchbacks and reserve their
// footprint before filling the clipped roadside vegetation.
const landmarks={
  lagoon:[lookout,6.6,4.1,123], marina:[jetty,9,4.5,96], cape:[seaStack,9,4.8,138],
  harbor:[crane,8,5,131], sawmill:[mill,5.7,3.6,79], sunset:[seaStack,8,5.4,144],
  forest:[standOfBirch,6.8,4.7,57],speedway:[pits,7.2,5.5,91],
  desert:[mesa,13,6,155],fjord:[cabins,11,5.1,127],amalfi:[campanile,10.2,5.6,167],
  tokyo:[tokyoSign,6.3,3.93,47],bund:[pearl,19,6,400],pass:[gondola,8.6,6.5,102],
  jungle:[cascade,12,5.52,138]
};

export function buildLandmarks({circuit,root,place,model,verge,ground,free,reserved,sea}){
  const {kind,accent,team}=place, [draw,distance,radius,interval]=landmarks[kind];
  const features=root.userData.features=[];
  const count=Math.min(12,Math.max(1,Math.round(circuit.length/interval)));
  for(let n=0;n<count;n++){
    for(const step of [0,7,-8,16,-16,25,-23]){
      const meters=25+step+circuit.length*n/count;
      if(meters>circuit.length-4||!circuit.hasRoad(meters/circuit.length))continue;
      let placed=false;
      for(const side of (n%2?[-1,1]:[1,-1])){
        const p=verge(meters,side,distance);
        if(!free(p,radius)||p.d<distance-1.2)continue;
        if(p.height<sea+.2&&kind!=='bund')continue;
        if(kind==='bund')p.height=Math.max(p.height,sea);
        const heading=p.heading+(side<0?Math.PI:0);
        const f=model(p,heading);
        draw(f,kind==='sunset'||kind==='cape'?'#b5ae43':accent,team);
        // Record only garages that survived placement and terrain checks.
        // Their service doors face local -X, even on the opposite verge.
        if(kind==='speedway'){
          (root.userData.pitBays??=[]).push({x:p.x,z:p.z,ground:p.height,heading,side,meters});
        }
        reserved.push({...p,r:radius});
        ground.shade(p.x,p.z,radius*1.23,.58);
        features.push({kind,x:p.x,z:p.z,d:p.d,radius,meters});
        placed=true;break;
      }
      if(placed)break;
    }
  }
}

// Smaller details are intentionally inside the framing of a phone, even on
// long straights. Leave openings around gates and alternate feature clusters.
export function dressVerge({circuit,place,model,verge,ground,random,free,sea}){
  const {kind,accent,team,city,coastal}=place;
  const step=Math.max(city?12:9,circuit.length/90);
  for(let i=0,m=3;m<circuit.length;i++,m+=step){
    const sign=i%2?1:-1;
    const u=m/circuit.length;
    if(!circuit.hasRoad(u))continue;
    const p=verge(m,sign,3.03+random()*.64);
    if(p.height<sea+.1||p.d<2.85||!free(p,1.46))continue;
    const f=model(p,p.heading+(sign<0?Math.PI:0));
    if(city){
      const tone=kind==='bund'?'#ff9b41':i%4<2?accent:'#ff339f';
      f(0,1.72,0,.14,3.71,.14,tar);
      f(-.46,3.52,0,1.22,.15,.24,steel);
      f(-.9,3.41,0,.6,.12,.23,'#fff8dd','light');
      if(kind==='bund'){
        f(-.8,2.88,0,.67,.91,.67,tone,'disc');
        f(-.8,2.41,0,.47,.09,.47,red);
      }else{
        f(-.12,2,0,.24,1.86,.63,tone,'light');
        for(let j=0;j<3;j++)f(-.26,1.45+j*.5,0,.1,.19,.32,tar);
      }
      f(0,.16,0,.79,.48,1.64,steel);
      f(-.41,.26,0,.06,.07,1.54,tone,'light');
    }else if(kind==='desert'){
      for(const z of [-1.3,1.3]){
        f(0,.59,z,.13,1.48,.13,'#723f31');
        f(0,1.18,z,.16,.22,.16,chalk);
      }
      f(0,1,0,.06,.07,2.6,wood);
      for(const z of [-.83,0,.83])f(0,.79,z,.11,.42,.53,z?accent:ochre,'pine',Math.PI);
    }else if(kind==='fjord'||kind==='pass'||kind==='sawmill'){
      for(const z of [-1.25,1.25])f(0,.52,z,.23,1.43,.23,wood);
      f(0,.86,0,.16,.22,3.31,wood);
      f(0,.4,0,.16,.2,3.31,wood);
      if(kind==='fjord'){
        f(0,1,0,.27,.12,3.41,'#edfcff');
        f(.26,.03,0,1.71,1.11,4.08,'#dfedff','crown');
      }
    }else if(kind==='speedway'){
      f(0,.48,0,.79,1.11,2.6,team);
      f(0,1.08,0,.81,.15,2.65,accent);
      for(let j=-1;j<=1;j++)f(-.42,.57,j*.45,.11,.58,.23,chalk,'box',.38);
    }else if(coastal&&(kind==='lagoon'||kind==='marina')){
      f(0,.87,0,.085,1.89,.085,chalk);
      const color=i%4<2?'#ed523a':'#ffa429';
      f(0,1.99,0,2.62,.69,2.62,color,'pine');
      f(0,2.07,0,1.82,.59,1.82,chalk,'pine');
      f(0,2.19,0,1.09,.43,1.09,color,'pine');
      f(.51,.12,.66,1.03,.19,1.59,teal);
    }else if(kind==='harbor'){
      f(0,.45,0,1.05,1,2.63,wood);
      f(0,.95,0,1.08,.16,2.69,'#e6b36a');
      for(const z of [-.93,.12,.93])f(-.55,.46,z,.09,1,.13,tar);
      f(0,1.16,0,.95,.29,2.54,i%4<2?red:ochre);
    }else if(kind==='amalfi'){
      f(0,.27,0,.98,.89,3.71,'#f0bb84');
      f(0,.78,0,1.17,.18,3.87,chalk);
      for(let j=-1;j<=1;j++)f(0,1,j,1,.86,1.27,j?'#d23d71':'#ff8855','crown');
    }else if(kind==='jungle'||kind==='forest'){
      for(let j=0;j<5;j++){
        const a=j*tau/5;
        f(.6*Math.cos(a),.62+random()*.47,.7*Math.sin(a),.83,1.8,.79,j%2?'#3d9c39':'#99c733','crown',-.56*Math.sin(a),.57*Math.cos(a));
      }
      f(0,1.38,0,.37,.78,.43,kind==='jungle'?'#fc5c21':'#ffca48','crown');
    }else{
      for(const z of [-1,1])f(0,.5,z,.18,1.25,.23,wood);
      f(0,.67,0,.14,.31,2.71,accent);
    }
    ground.shade(p.x,p.z,2.3,.48);
  }
}
