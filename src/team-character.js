import * as T from 'three';

const {sin,cos,PI}=Math, tau=2*PI, sides=[-1,1];
const {clamp,smoothstep}=T.MathUtils;
const ramp=(v,a,b)=>smoothstep(v,a,b);
const clamp01=v=>clamp(v,0,1);
const v3=(...q)=>new T.Vector3(...q);

// Y up, +Z faces camera. Metres, straight bind pose. All vertices carry
// normalized influences. The skeleton works without the showroom or car.
export function createCharacter({mechanic=false,simple=false,paint='#1652b5',accent='#ffbb13',
  foil='#f5f5ed',number='01',team='PRL',trophy=!mechanic}={}){
  const root=new T.Group();
  root.name=mechanic?'PRL_Crew':'PRL_Driver';
  const size=mechanic?.84:1;
  root.scale.setScalar(size);
  const bones=[],joints={};
  function joint(name,parent,x,y,z=0){
    const bone=new T.Bone();
    const at=v3(x,y,z);
    bone.name=name;
    bone.userData.rest=at.toArray();
    bone.position.copy(at);
    if(parent)bone.position.sub(v3(...bones[parent-1].userData.rest));
    (parent?bones[parent-1]:root).add(bone);
    joints[name]=bone;
    return bones.push(bone);
  }
  const pelvis=joint('Hips',0,0,.754),spine=joint('Spine',pelvis,0,.858);
  const chest=joint('Chest',spine,0,1.06),neck=joint('Neck',chest,0,1.216);
  const head=joint('Helmet',neck,0,1.276);
  const arms=sides.map(s=>{
    const side=s>0?'L':'R';
    const shoulder=joint('Clavicle_'+side,chest,s*.095,1.165);
    const arm=joint('UpperArm_'+side,shoulder,s*.246,1.141);
    const elbow=joint('Forearm_'+side,arm,s*.246,.892);
    const hand=joint('Hand_'+side,elbow,s*.246,.671);
    const grip=joint('Grip_'+side,hand,s*.246,.593,.029);
    const hip=joint('Thigh_'+side,pelvis,s*.115,.754);
    const knee=joint('Shin_'+side,hip,s*.115,.441);
    const foot=joint('Foot_'+side,knee,s*.115,.128);
    return {s,arm,elbow,hand,grip,shoulder,hip,knee,foot};
  });
  // The thumb sits towards +Z in bind space, the palm faces inwards.
  // Each metacarpal has its own length, fan angle and three driven joints.
  for(const limb of arms){
    const {hand,s,grip}=limb,x=s*.246,side=s>0?'L':'R';
    const fingers=[];
    const rows=[
      ['Index', .059,.579,.021,.051,.039,.029,-.14],
      ['Middle',.018,.570,.022,.054,.042,.031,-.035],
      ['Ring',-.023,.573,.021,.05,.039,.028,.074],
      ['Pinky',-.061,.585,.018,.041,.032,.023,.22],
      ['Thumb', .048,.642,.025,.043,.035,.03,-.8]
    ];
    for(const [name,z,y,w,a,b,c,fan] of rows){
      const thumb=name==='Thumb',dx=x-(thumb?.022:0)*s;
      const first=joint(name+'1_'+side,hand,dx,y,z);
      const mid=joint(name+'2_'+side,first,dx,y-a,z);
      const tip=joint(name+'3_'+side,mid,dx,y-a-b,z);
      fingers.push({first,mid,tip,fan,thumb,rad:w,length:c});
    }
    limb.fingers=fingers;
    const at=bones[grip-1];
    at.position.set(-s*.067,-.084,.01);
    at.userData.rest=[x-s*.067,.587,.01];
  }
  const surfaces=new Map();
  const make=(name,metalness,roughness)=>{
    const material=new T.MeshStandardMaterial({name,vertexColors:true,roughness,metalness,side:T.DoubleSide});
    surfaces.set(material,{pos:[],nor:[],col:[],idx:[],bone:[],weight:[],uv:[]});
    return material;
  };
  const cloth=make('Nomex',.035,.61),shell=simple?cloth:make('Shell',.18,.245);
  const lens=simple?cloth:make('Visor',.26,.155);
  const A=new T.Color(paint),B=new T.Color(accent),F=new T.Color(foil);
  const white=new T.Color('#fff9ed'),ink=new T.Color('#12162c'),rubber=new T.Color('#25283d');
  // The team foil is intentional even on a dark livery. Do not replace it
  // with white on shadows or black on light cars.
  const sideColor=F;
  const trim=(Math.abs(B.r-A.r)+Math.abs(B.g-A.g)+Math.abs(B.b-A.b)<.33?sideColor:B);
  const steel=new T.Color('#becce4');
  const n=simple?10:16,N=simple?16:40;
  const blend=(a,b,t)=>[a,b,clamp01(t)];
  const bodyWeight=y=>y<.906?blend(pelvis,spine,ramp(y,.778,.896)):blend(spine,chest,ramp(y,.945,1.104));
  function grid(mat,uCount,vCount,at,skin,color,reverse=false){
    const g=surfaces.get(mat),base=g.pos.length/3;
    const a=new T.Vector3(),b=new T.Vector3(),normal=new T.Vector3();
    for(let j=0;j<=vCount;j++)for(let i=0;i<=uCount;i++){
      const u=i/uCount,v=j/vCount,xyz=at(u,v);
      // Numerically differentiate the same profile on both sides of a seam.
      const d=.0004;
      const x0=at(u-d,v),x1=at(u+d,v),y0=at(u,Math.max(0,v-d)),y1=at(u,Math.min(1,v+d));
      a.set(x1[0]-x0[0],x1[1]-x0[1],x1[2]-x0[2]);
      b.set(y1[0]-y0[0],y1[1]-y0[1],y1[2]-y0[2]);
      normal.crossVectors(a,b).normalize();
      if(reverse)normal.negate();
      const tint=typeof color==='function'?color(u,v,xyz):color;
      const bone=typeof skin==='function'?skin(xyz[1],u,v):skin;
      const [first,second,t]=Array.isArray(bone)?bone:[bone,bone,0];
      g.pos.push(...xyz);g.nor.push(...normal.toArray());g.col.push(tint.r,tint.g,tint.b);
      g.bone.push(first-1,second-1,0,0);g.weight.push(1-t,t,0,0);g.uv.push(u,v);
      if(!i||!j)continue;
      const k=base+j*(uCount+1)+i,l=k-uCount-1;
      if(reverse)g.idx.push(l-1,k,l,l-1,k-1,k);
      else g.idx.push(l-1,l,k,l-1,k,k-1);
    }
  }
  // Rows are [height, half width, depth, Z shift, X shift].
  function surface(rows,x=0,z=0,low=-PI,high=PI){
    return (u,v)=>{
      const h=v*(rows.length-1),i=Math.min(rows.length-2,Math.floor(h)),t=h-i;
      const a=rows[i],b=rows[i+1],ang=low+(high-low)*u;
      const mix=(k,f=0)=>(a[k]??f)*(1-t)+(b[k]??f)*t;
      return [x+mix(4)+sin(ang)*mix(1),mix(0),z+mix(3)+cos(ang)*mix(2)];
    };
  }
  function lathe(bone,color,rows,x=0,z=0,mat=cloth,steps=n,low=-PI,high=PI){
    grid(mat,steps,rows.length-1,surface(rows,x,z,low,high),bone,color);
  }
  function band(bone,color,x,y,z,rx,rz,h,material=cloth){
    lathe(bone,color,[[y-h*.5,rx*.95,rz*.95],[y-h*.41,rx,rz],[y+h*.41,rx,rz],[y+h*.5,rx*.95,rz*.95]],x,z,material);
  }
  function egg(bone,color,x,y,z,rx,ry,rz,mat=cloth,steps=simple?8:10){
    grid(mat,steps,Math.ceil(steps*.625),(u,v)=>{
      const a=tau*u,b=(v-.5)*(PI-.001);
      return [x+rx*sin(a)*cos(b),y+ry*sin(b),z+rz*cos(a)*cos(b)];
    },bone,color);
  }
  // Overalls with a standing collar, belt, contrast panels and side piping.
  const torso=[[.669,.116,.088],[.69,.18,.133],[.747,.22,.158],[.798,.215,.154],
    [.861,.197,.142],[.936,.2,.154],[1.014,.224,.161],[1.105,.245,.169],
    [1.146,.246,.151],[1.181,.223,.127],[1.207,.141,.108],[1.212,.106,.096]];
  lathe(bodyWeight,A,torso);
  band(neck,ink,0,1.228,0,.127,.123,.119);
  band(chest,trim,0,1.207,0,.155,.145,.052);
  band(pelvis,ink,0,.821,0,.217,.16,.065);
  band(pelvis,trim,0,.845,0,.221,.164,.012);
  if(!simple){
    band(pelvis,rubber,0,.814,0,.221,.164,.021);
    const front=surface(torso,0,0,-.031,.031);
    grid(cloth,2,9,(u,v)=>{
      const [x,y,z]=front(u,.372+v*.57);
      return [x,y,z+.005];
    },bodyWeight,ink);
  }
  for(const s of sides){
    const panel=(u,v)=>{
      const t=.367+.52*v,a=s*(.94+.86*u-.33*v);
      const [x,y,z]=surface(torso,0,0,a,a)(.5,t);
      return [x*1.021,y,z*1.033];
    };
    grid(cloth,6,9,panel,bodyWeight,mechanic?trim:sideColor,s<0);
    if(!simple)grid(cloth,2,10,(u,v)=>{
      const [x,y,z]=panel(.09*u-.085,v);
      return [x*1.008,y,z*1.008];
    },bodyWeight,trim,s<0);
  }
  // Diagonal yoke follows the actual curvature of the chest.
  for(const [low,hi,color] of [[.40,.477,trim],[.478,.525,sideColor]]){
    grid(cloth,n,3,(u,v)=>{
      const [x,y,z]=surface(torso)(u,low+(hi-low)*v+.118*(.5+.5*sin(tau*(u-.5))));
      return [x*1.077,y,z*1.071];
    },bodyWeight,color);
  }
  for(const limb of arms){
    const {s,arm,elbow,hand,hip,knee,foot}=limb;
    const x=s*.115,r=s*.246;
    // One continuous tube from the outsole to the upper thigh. Each cuff
    // ring is shared by shoe and cloth. The ankle rotates through six rings.
    const legSkin=y=>y<.34?blend(foot,knee,ramp(y,.136,.273)):blend(knee,hip,ramp(y,.374,.517));
    const leg=[[0,.093,.15,.048],[.013,.107,.163,.052],[.034,.108,.164,.052],
      [.036,.108,.164,.052],[.056,.107,.162,.052],[.058,.107,.162,.052],[.095,.102,.156,.052],
      [.119,.098,.14,.046],[.15,.09,.112,.013],[.17,.092,.094],[.178,.093,.094],
      [.181,.096,.097],[.206,.096,.097],[.209,.099,.099],[.225,.099,.099],
      [.228,.096,.096],[.23,.085,.085],[.237,.087,.089],[.248,.092,.093],
      [.275,.094,.097],[.301,.095,.099],[.303,.095,.099],[.321,.096,.101],[.323,.096,.101],
      [.369,.096,.104],[.419,.101,.108,.006],[.469,.10,.102],[.591,.108,.119],
      [.697,.114,.128],[.744,.11,.123],[.78,.089,.1]];
    const panelColor=(u,v,[,y])=>y>=.248&&y<=.697&&Math.abs(2*PI*(u-.5)-s*1.57)<.32?trim:y<.035?ink:y<.057?sideColor:y<.18?trim:y<.208?ink:
      y<.229?trim:y<.237?rubber:y>.302&&y<.322?sideColor:A;
    lathe(legSkin,panelColor,leg,x);
    if(!simple){
      egg(legSkin,rubber,x,.427,.074,.077,.09,.045);
      for(let j=0;j<3;j++)egg(legSkin,ink,x,.128+j*.012,.15-j*.02,.056,.008,.013);
    }
    const sleeve=y=>blend(elbow,arm,ramp(y,.833,.952));
    lathe(sleeve,mechanic?sideColor:A,[[.646,.063,.067],[.73,.072,.073],[.81,.086,.083],
      [.881,.079,.08],[.93,.081,.084],[1.043,.094,.092],[1.12,.099,.101],
      [1.167,.091,.094],[1.194,.067,.07],[1.207,.023,.025],[1.21,.001,.001]],r);
    band(arm,trim,r,1.042,0,.096,.097,.084);
    band(arm,ink,r,1.083,0,.101,.1,.017);
    if(!simple)band(arm,sideColor,r,.981,0,.093,.094,.034);
    band(elbow,ink,r,.73,0,.079,.081,.104);
    band(elbow,trim,r,.767,0,.084,.084,.024);
    // Elastic wrist seal, thenar pad, knuckle guard and a leather palm.
    const seam=y=>blend(hand,elbow,ramp(y,.653,.713));
    band(seam,rubber,r,.684,0,.074,.075,.049);
    lathe(seam,ink,[[.551,.012,.033],[.559,.028,.071],[.58,.043,.086],
      [.615,.048,.084],[.648,.051,.069],[.679,.054,.063],[.705,.055,.064]],r);
    egg(hand,trim,r-s*.019,.625,.039,.042,.054,.048);
    const glovePanel=[[.574,.044,.073],[.592,.05,.085],[.625,.053,.081]];
    if(!simple)glovePanel.push([.634,.054,.078],[.636,.054,.077],[.642,.054,.075],[.644,.054,.074],
      [.647,.054,.073],[.649,.054,.072],[.654,.055,.07],[.656,.055,.069]);
    glovePanel.push([.658,.055,.068],[.679,.059,.061]);
    lathe(seam,(u,v,[,y])=>u>.14&&u<.86&&((y>=.636&&y<=.642)||(y>=.649&&y<=.654))?sideColor:trim,
      glovePanel,r,0,cloth,simple?5:12,s*1.57-1.32,s*1.57+1.32);
    for(const {first,mid,tip,thumb,rad,length} of limb.fingers){
      const [x0,y0,z0]=bones[first-1].userData.rest;
      const y1=bones[mid-1].userData.rest[1],y2=bones[tip-1].userData.rest[1];
      const fingerSkin=y=>y<y2+.014?blend(tip,mid,ramp(y,y2-.011,y2+.012)):
        y<y1+.016?blend(mid,first,ramp(y,y1-.013,y1+.014)):
        blend(first,hand,ramp(y,y0-.017,y0+.018));
      const f=y2-length;
      const shape=[[f,.04],[f+.004,.59],[f+.01,.81],[y2-.003,.88],[y2+.002,.816],
        [y2+.009,.933],[y1-.004,.966],[y1+.002,.89],[y1+.009,1.02],[y0-.01,1.04],[y0+.007,1.02],[y0+.018,.46]];
      const tube=shape.map(([y,w])=>[y,w*rad*1.13,w*rad]);
      lathe(fingerSkin,(u,v)=>v<.26?trim:Math.abs(u-.5*s*.5-.5)<.235?trim:rubber,tube,x0,z0,cloth,simple?5:10);
      if(!simple&&!thumb){
        egg(fingerSkin,trim,x0+s*.024,y0+.006,z0,.019,.023,rad*.84,cloth,8);
        egg(fingerSkin,sideColor,x0+s*.041,y0+.006,z0,.006,.009,rad*.62,cloth,8);
      }
    }
  }
  // Integral helmet, chin spoiler, rolled lip, smoked half-wrap visor.
  const cap=[[1.235,.132,.144,.039],[1.247,.228,.244,.047],
    [1.276,.273,.293,.049],[1.308,.284,.322,.045],[1.349,.291,.32,.03],
    [1.432,.302,.32,.011],[1.565,.314,.325],[1.636,.302,.309,-.003],
    [1.704,.273,.278,-.009],[1.761,.217,.225,-.012],[1.802,.146,.148,-.015],
    [1.825,.083,.085,-.016],[1.833,.001,.001,-.016]];
  lathe(head,mechanic?sideColor:A,cap,0,0,shell,N);
  lathe(head,ink,[[1.224,.133,.149,.04],[1.238,.223,.243,.046],[1.256,.253,.273,.05]],0,0,shell);
  // From the visor brow over the crown to the back of the helmet.
  for(const [l,r,color] of [[-.216,.216,trim],[-.427,-.254,mechanic?A:sideColor],[.254,.427,mechanic?A:sideColor]]){
    grid(shell,4,20,(u,v)=>{
      const at=(.40+.6*(1-Math.abs(2*v-1)));
      const a=(l+u*(r-l))*(v<.5?1:-1)+(v<.5?0:PI);
      const [x,y,z]=surface(cap,0,0,a,a)(0,at);
      return [x*1.017,y+.003,z*1.017];
    },head,color);
  }
  for(const s of sides){
    // Sweep a paired ribbon from cheek to rear spoiler.
    for(const [off,height,color] of [[0,.058,trim],[.064,.037,mechanic?A:sideColor]]){
      grid(shell,simple?8:28,2,(u,v)=>{
        const a=s*(.29+2.86*u);
        const h=1.293+.146*ramp(u,.12,.78)+off+height*v;
        let i=2;
        while(cap[i+1][0]<h)i++;
        const t=(i+(h-cap[i][0])/(cap[i+1][0]-cap[i][0]))/12;
        const [x,y,z]=surface(cap,0,0,a,a)(0,t);
        return [x*1.018,y,z*1.018];
      },head,color,s<0);
    }
    if(!simple){
      egg(head,ink,s*.31,1.505,.02,.023,.053,.05,shell);
      egg(head,steel,s*.329,1.505,.02,.012,.035,.036,shell);
      egg(head,rubber,s*.339,1.505,.02,.008,.014,.014,shell);
      for(let i=0;i<3;i++){
        const a=.266-.008*i;
        egg(head,ink,s*a,1.711+.009*i,-.043+.035*i,.009,.006,.019,shell);
      }
    }
    if(mechanic){
      egg(head,ink,s*.312,1.504,.002,.062,.108,.105,shell);
      egg(head,A,s*.344,1.499,.005,.048,.085,.079,shell);
      egg(head,trim,s*.386,1.499,.005,.012,.052,.05,shell);
    }
  }
  function screen(u,v,border){
    const a=(u*2-1)*(1.492+.066*border-.095*(v-.5)**2-.025*(1-v));
    const rx=.324+.004*(1-border)-.018*(v-.46)**2;
    const y=1.426+.186*v+(v*2-1)*border*.016+.047*sin(a)**2*(1-v);
    return [rx*sin(a),y,(rx+.023+.027*(1-v))*cos(a)+.008];
  }
  grid(shell,N,4,(u,v)=>screen(u,v,1),head,ink);
  const blue=new T.Color('#37466a'),sky=new T.Color('#596d95'),deep=new T.Color('#090c22');
  grid(lens,N,simple?4:12,(u,v)=>screen(u,v,0),head,(u,v)=>{
    const t=v-.12*cos((u-.5)*4.6);
    return deep.clone().lerp(blue,.38*(1-v)).lerp(sky,.72*ramp(t,.5,.72))
      .lerp(trim,.26*(1-ramp(u,.02,.25))+.14*ramp(u,.82,.99));
  });
  if(!simple){
    for(const [a,b,y,h] of [[.157,.364,.78,.033],[.433,.475,.825,.018],[.79,.884,.654,.019]]){
      grid(lens,9,3,(u,v)=>{
        const [x,j,z]=screen(a+u*(b-a),y+u*.03+h*v,0);
        const offset=1.008-.032*(2*v-1)**6;
        return [x*offset,j,z*offset];
      },head,steel);
    }
    for(let i=0;i<2;i++)egg(head,ink,0,1.317+i*.035,.364-i*.012,.076-i*.011,.009,.005,shell);
  }
  const textures=[];
  // A small chest bib and a large back number share one printed texture.
  if(!simple&&typeof document!=='undefined'){
    const bib=make('Bib',0,.55);
    const c=document.createElement('canvas');c.width=256;c.height=224;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#fff9ed';ctx.fillRect(0,0,256,224);
    ctx.fillStyle='#11152b';ctx.fillRect(0,0,256,64);
    ctx.textAlign='center';
    ctx.font='italic 900 47px Arial, sans-serif';ctx.fillStyle='#fff9ed';
    ctx.fillText(team||'PRL',126,50,220);
    ctx.fillStyle='#10152b';ctx.font='italic 900 176px Arial, sans-serif';
    ctx.fillText(String(number).padStart(2,'0'),122,203,230);
    bib.map=new T.CanvasTexture(c);bib.map.colorSpace=T.SRGBColorSpace;bib.map.anisotropy=4;
    textures.push(bib.map);
    for(const rear of [true,false]){
      grid(bib,12,10,(u,v)=>{
        const a=rear?PI+(u-.5)*1.15:(u-.5)*.656;
        const f=rear?.505+v*.271:.599+v*.169;
        const [x,y,z]=surface(torso,0,0,a,a)(0,f);
        const backing=1.104-.15*(2*v-1)**32;
        return [x*backing,y,z*backing];
      },bodyWeight,white);
    }
  }
  // One skeleton and one draw for the circuit LOD. The close-up shares
  // skeleton and clips, adding a separate visor, decal and enamel finish.
  root.updateMatrixWorld(true);
  const skeleton=new T.Skeleton(bones),geometries=[];
  for(const [m,g] of surfaces){
    const geom=new T.BufferGeometry();
    for(const [name,arr,k] of [['position',g.pos,3],['normal',g.nor,3],['uv',g.uv,2],
      ['color',g.col,3],['skinIndex',g.bone,4],['skinWeight',g.weight,4]]){
      geom.setAttribute(name,name==='skinIndex'?new T.Uint16BufferAttribute(arr,k):new T.Float32BufferAttribute(arr,k));
    }
    geom.setIndex(g.idx);
    const mesh=new T.SkinnedMesh(geom,m);
    mesh.name=m.name;mesh.castShadow=true;mesh.receiveShadow=true;
    mesh.bind(skeleton,root.matrixWorld);
    mesh.boundingSphere=new T.Sphere(v3(0,1,0),1.46);
    geometries.push(geom);root.add(mesh);
  }
  for(const m of surfaces.keys())surfaces.set(m,null);
  const cup=trophy?createCup():null;
  if(cup)joints.Grip_L.add(cup);
  function pose(action='idle',time=0,amount=1){
    const t=time,run=action==='run',wave=action==='wave',win=action==='win';
    const working=action==='tool'||action==='wash'||action==='paint'||action==='lights';
    const stride=run?sin(t*13.7):0,beat=sin(3.05*t);
    const crouch=working?(action==='tool'?.189:.066)+.016*sin(7*t):0;
    const windup=win?Math.exp(-((t-.48)**2)/.058):0;
    const raise=win?ramp(t,.46,1.22)+.065*Math.exp(-((t-1.28)**2)/.036):0;
    const celebrate=win?raise*(.5+.5*sin((t-1.35)*5.15)):0;
    const bob=run?.04*stride**2:0;
    const base=.734-.076*windup-crouch*amount+.005*beat+bob+.007*celebrate;
    joints.Hips.position.y=base;
    joints.Spine.rotation.set(working?.29:run?.184:.028+.115*windup-.067*raise,win?-.2+.32*raise:.073*sin(t*1.7),.016*beat);
    joints.Chest.rotation.set(.017*beat,(run?stride*.243:.076*cos(t*2.6)),win?.08*raise:0);
    joints.Neck.rotation.x=working?.155:0;
    joints.Helmet.rotation.set(.036*cos(t*3.4)+.14*windup-.157*raise,win?.24*raise+.13*beat:working?.064*beat:.24*sin(t*1.55),-.044*beat-.16*raise);
    for(const {s,arm,elbow,hand,grip,hip,knee,foot,shoulder,fingers} of arms){
      const left=s===1;
      const angle=Math.acos(clamp((base-.128)/(.626*cos(.126)),.2,1));
      const strideAngle=stride*s;
      const kneeAngle=run?.47+.94*Math.max(0,-strideAngle):2*angle;
      const leg=run?-.82*strideAngle-.26:-angle;
      bones[hip-1].rotation.set(leg,0,s*(run?.064:.126),'ZXY');
      bones[knee-1].rotation.x=kneeAngle;
      bones[foot-1].rotation.set(-leg-kneeAngle+(run?.22:0),s*.132,-s*(run?.064:.126),'XZY');
      let x=-.08+.056*beat*s,bend=-.247,z=.248+.043*beat*s,twist=0;
      if(run){x=.93*strideAngle+.18;bend=-1.22;z=.22}
      if(working){
        const cycle=t*(action==='tool'?23:7.4)+s;
        x=-.62+.19*sin(cycle);bend=-.975+.265*cos(cycle);z=.144+.156*sin(t*3.5);
        if(action==='lights'){x-=.19+.086*cos(t*6);bend-=.083;twist=.56*sin(t*13)}
        if(action==='paint'){x=-.85+.093*sin(t*5);z=.043+.373*sin(t*3.68);bend=-1.03}
        if(action==='wash'){x-=.23*cos(t*7);z=.29*sin(t*7);bend=-1.12+.27*sin(t*7)}
        if(!left){x=-.58+.09*beat;bend=-.899;z=-.15}
      }
      if(wave&&left){x=-.193;z=1.912+.14*beat;bend=-.31;twist=1.053+.159*sin(t*8.4)}
      if(win){
        if(left){
          z=.538+1.717*raise+.062*celebrate;x=-.802*(1-raise)-.278;bend=-.95+.723*raise;
        }else{
          x=.005-.64*windup;bend=-.52-.26*celebrate;z=.35+1.02*raise+.067*beat;
        }
      }
      const armQ=bones[arm-1],elbowQ=bones[elbow-1],wrist=bones[hand-1];
      bones[shoulder-1].rotation.z=s*(win&&left?.081*raise:.008*sin(t*3));
      armQ.rotation.set(x,0,s*z,'ZXY');
      elbowQ.rotation.set(bend,0,twist);
      wrist.rotation.set(0,0,twist*.52);
      // Cupped relaxed hand, splayed salute, or a full wrap around the
      // trophy stem and the impact wrench. Thumb angles oppose the fingers.
      const salute=wave&&left,grasp=(win||working)&&left;
      const close=grasp?1:salute?.024:run?.77:working?.64:win?.106:.264+.04*beat;
      if(grasp||salute){
        const parent=elbowQ.getWorldQuaternion(temp).invert();
        const facing=salute
          ?orientation.setFromEuler(order.set(0,PI*.5,PI+.324*sin(t*8),'ZYX'))
          :orientation.setFromEuler(order.set(-PI*.51,win?.354+raise*.716:.1,0,'YXZ'));
        wrist.quaternion.copy(parent).multiply(root.getWorldQuaternion(rootFrame)).multiply(facing);
      }
      for(const [j,{first,mid,tip,fan,thumb}] of fingers.entries()){
        if(thumb){
          bones[first-1].rotation.set(-.975+.493*close,0,-s*(.477+.99*close),'ZXY');
          bones[mid-1].rotation.x=.196+.908*close;
          bones[tip-1].rotation.x=.129+.309*close;
        }else{
          const k=close*(.994+.03*j);
          bones[first-1].rotation.set(fan*(1.55-1.47*close),0,-s*(.042+k*.964),'ZXY');
          bones[mid-1].rotation.z=-s*(.026+k*.938);
          bones[tip-1].rotation.z=-s*(.021+k*.88);
        }
      }
      if(left&&cup){
        // Counter-rotate the trophy in hand space, keeping the bowl upright.
        const hold=bones[grip-1];
        wrist.updateWorldMatrix(true,false);
        hold.quaternion.copy(wrist.getWorldQuaternion(temp)).invert().multiply(root.getWorldQuaternion(temp));
        hold.rotateZ(-.038-.123*raise);
      }
    }
    if(cup)cup.visible=win;
    root.updateMatrixWorld(true);
  }
  const temp=new T.Quaternion(),orientation=new T.Quaternion(),rootFrame=new T.Quaternion(),order=new T.Euler();
  // A short two-link IK pass for the service tools. The pole follows the
  // outer elbow, the grip keeps its authored orientation at full reach.
  const pole=v3(),p0=v3(),p1=v3(),p2=v3(),p3=v3(),dir=v3(),to=v3(),elbowAt=v3();
  const correction=new T.Quaternion(),parentQ=new T.Quaternion(),wristQ=new T.Quaternion();
  function aim(bone,child,destination,weight){
    bone.getWorldPosition(p0);
    child.getWorldPosition(p1).sub(p0).normalize();
    to.copy(destination).sub(p0).normalize();
    bone.parent.getWorldQuaternion(parentQ).invert();
    correction.setFromUnitVectors(p1.applyQuaternion(parentQ),to.applyQuaternion(parentQ));
    correction.multiply(bone.quaternion);
    bone.quaternion.slerp(correction,weight);
    bone.updateWorldMatrix(false,false);
  }
  function reach(target,weight=1,side='L'){
    const arm=joints['UpperArm_'+side],elbow=joints['Forearm_'+side],wrist=joints['Hand_'+side];
    wrist.getWorldQuaternion(wristQ);
    joints['Grip_'+side].getWorldPosition(p2);
    wrist.getWorldPosition(p3).sub(p2).add(target);
    arm.getWorldPosition(p0);
    const scale=arm.getWorldScale(p2).x,a=.249*scale,b=.221*scale;
    dir.subVectors(p3,p0);
    const d=clamp(dir.length(),Math.abs(a-b)+.001,a+b-.002);
    dir.normalize();
    const along=(a*a-b*b+d*d)/(2*d);
    pole.set(side==='L'?1:-1,-1.25,-.42).applyQuaternion(root.getWorldQuaternion(temp));
    pole.addScaledVector(dir,-pole.dot(dir)).normalize();
    elbowAt.copy(p0).addScaledVector(dir,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
    p3.copy(p0).addScaledVector(dir,d);
    aim(arm,elbow,elbowAt,weight);
    aim(elbow,wrist,p3,weight);
    wrist.quaternion.copy(elbow.getWorldQuaternion(parentQ)).invert().multiply(wristQ);
    wrist.updateWorldMatrix(false,true);
  }
  function dispose(){
    root.removeFromParent();skeleton.dispose();
    for(const m of surfaces.keys())m.dispose();
    for(const g of geometries)g.dispose();
    for(const texture of textures)texture.dispose();
    if(cup){
      const used=new Set();
      cup.traverse(m=>{if(m.isMesh){used.add(m.material);m.geometry.dispose()}});
      for(const m of used)m.dispose();
    }
  }
  pose('idle',0);
  return {root,pose,reach,skeleton,joints,cup,dispose};
}

function createCup(){
  const group=new T.Group();group.name='Trophy';
  const gold=new T.MeshStandardMaterial({color:0xffbb2a,metalness:.64,roughness:.24,emissive:0x542302,emissiveIntensity:.32});
  const glint=new T.MeshStandardMaterial({color:0xffeb8a,metalness:.53,roughness:.19});
  const base=new T.MeshStandardMaterial({color:0x181734,roughness:.43});
  function add(g,m){
    const mesh=new T.Mesh(g,m);
    mesh.castShadow=true;group.add(mesh);return mesh;
  }
  const turn=(mat,rows)=>add(new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(r,y)),32),mat);
  turn(base,[[.0001,-.174],[.112,-.174],[.112,-.12],[.091,-.102],[.0001,-.099]]);
  turn(gold,[[.095,-.105],[.11,-.099],[.11,-.087],[.078,-.082],[.037,-.05],[.027,.063],[.094,.103],
    [.137,.146],[.167,.211],[.178,.298],[.152,.297],[.141,.21],[.113,.163],[.001,.131]]);
  turn(glint,[[.166,.267],[.187,.28],[.188,.307],[.18,.316],[.15,.31],[.15,.289]]);
  for(const s of sides){
    const pts=[[.164,.252],[.238,.255],[.249,.207],[.225,.151],[.146,.096],[.082,.093]];
    add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x,y])=>v3(x*s,y,0))),16,.016,7,false),gold);
  }
  return group;
}
