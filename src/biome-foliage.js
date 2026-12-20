import * as T from 'three';

const TAU=Math.PI*2;
const cells=4, tile=128, size=tile*cells;
const FIR=0,FROST=1,OAK=2,HOLLY=3,FERN=4,PALM=5,CALAD=6,BLOOM=7,
  DAISY=8,BUTTERCUP=9,PETALS=10,GRASS=11,BARK=12,BRUSH=13;
const random=n=>()=>((n=Math.imul(1664525,n)+1013904223|0)>>>0)/4294967296;
let painted,canopy;

// Tiny RGBA sheets drawn once, also available to the offline WebGL bundle.
// Each tile defines a cut-out spray. The axis from root to tip runs along v.
// Mips select a softer silhouette in the far field and in projected shadows.
function paint() {
  const rgba=new Uint8Array(size*size*4),rand=random(7235);
  let x0=0,y0=0;
  function select(s){x0=s%cells*tile+4;y0=Math.floor(s/cells)*tile+4}
  function dab(x,y,w,h,angle,hex,value=1,round=.44){
    const c=Math.cos(angle),s=Math.sin(angle),r=hex>>16,g=hex>>8&255,b=hex&255;
    const a=Math.abs(c*w)+Math.abs(s*h),d=Math.abs(c*h)+Math.abs(s*w);
    for(let j=Math.max(-2,Math.floor(y-d));j<=Math.min(121,y+d);j++) {
      for(let i=Math.max(-2,Math.floor(x-a));i<=Math.min(121,x+a);i++){
        const u=((i-x)*c+(j-y)*s)/w,v=((j-y)*c-(i-x)*s)/h;
        if(u*u+v*v>1)continue;
        const k=((j+y0)*size+i+x0)*4;
        const light=value*(1+round*(.27-.6*u+.32*v-.63*(u*u+v*v)));
        rgba[k]=Math.min(255,r*light);rgba[k+1]=Math.min(255,g*light);rgba[k+2]=Math.min(255,b*light);rgba[k+3]=255;
      }
    }
  }
  for(const snowy of [false,true]){
    select(snowy?FROST:FIR);
    dab(60,53,5,54,0,0x325845);
    for(let j=0;j<11;j++){
      const r=j/10;
      for(const side of [-1,1]){
        const dx=(40-26*r+rand()*8)*side,dy=13+rand()*14,y=5+j*8.35;
        for(let k=0;k<8;k++){
          const t=k/8;
          dab(60+dx*t,y+dy*t,2+rand()*2.7,8+rand()*9,-side*(.09+rand()*.64),snowy?0x1b4a54:0x35794c,.78+.23*rand()+.17*t);
          dab(60+dx*t,y+dy*t+2,1.6,10,-side*.93,snowy?0x34796d:0x77ae4f,.74+.22*rand());
        }
      }
    }
    if(snowy)for(let j=0;j<6;j++){
      const y=8+j*14;
      for(const side of [-1,1]){
        const width=33-j*3+rand()*6;
        dab(60+side*width*.61,y+6,width*.81,13,side*.38,0x88a8c8,1,.18);
        dab(60+side*width*.61,y+3,width*.82,13,side*.35,0xebfbff,.96+rand()*.06,.22);
      }
      dab(60,y+10,17,21,rand()*.32,0xeffbff,1,.22);
    }
  }
  for(const t of [OAK,HOLLY,BRUSH]){
    select(t);
    const light=t===OAK?0xa9ca58:t===HOLLY?0x659043:0x669335;
    dab(60,42,42,47,0,0x305727);
    for(let j=0;j<140;j++) {
      const a=j*2.4,r=1-(j/140)*.75,x=60+45*r*Math.cos(a),y=59+47*r*Math.sin(a);
      dab(x,y,6+5*rand(),9+5*rand(),a+1.4,light,.55+.36*rand()+.38*(1-r));
    }
  }
  select(FERN);
  dab(60,58,1.56,57,0,0xd7dc62);
  for(let i=0;i<11;i++)for(const side of [-1,1]){
    const w=44*(1-Math.max(0,(i-2)/10)**2)+4;
    dab(60+side*w*.5,i*8.4+12,5.4-i*.15,Math.hypot(w*.5,12),-side*Math.atan(w/24),i%2?0xa5bd50:0x74a334,.82+i*.023);
  }
  for(const t of [PALM,CALAD]){
    select(t);
    for(let j=0;j<118;j++){
      const f=j/118, split=t===PALM?Math.max(0,Math.cos(f*90+.5*Math.sin(f*13)))**5:0;
      const w=55*Math.pow(Math.sin(f*Math.PI),.67)*(1-.36*split);
      const x=60+4*Math.sin(6*f);
      for(let side of [-1,1]){
        dab(x+side*w*.46,j,Math.max(.11,w*.53),1.8,0,t===PALM?0x78b62f:0x70af51,.68+f*.31-(side===1?.14:0),.13);
      }
    }
    dab(60,53,1.5,53,0,0xb3db6d,.87);
  }
  for(const t of [BLOOM,DAISY,BUTTERCUP,PETALS]){
    select(t);
    for(let j=0;j<(t===BLOOM?4:16);j++){
      const x=26+rand()*68,y=24+rand()*70,s=(.6+rand()*.63)*(t===BLOOM?10:5);
      for(let i=0;i<6;i++){
        const a=i*TAU/6+j*.42;
        dab(x+Math.sin(a)*s,y+Math.cos(a)*s,s*.67,s*1.08,-a,
          t===BLOOM?0xff864f:t===DAISY?0xfffae8:t===BUTTERCUP?0xffd334:0xff4a28, .86+rand()*.26);
      }
      dab(x,y,s*.57,s*.57,0,0xffce49);
    }
  }
  select(GRASS);
  for(let i=0;i<55;i++){
    const x=rand()-.5;
    dab(60+52*x,39+rand()*17,1+rand()*3,36+rand()*18,-x*1.32,i%2?0x97b634:0x548a27,.84+.26*rand());
  }
  select(BARK);dab(60,60,110,110,0,0x74462b,1,.22);
  return rgba;
}

// May forest and waterfall coast. The tiles have a common root-to-tip UV
// direction. Each leaf has a broad raised midrib, a rolled highlight and
// a darker lower lobe, readable at roughly 4–8 pixels per leaf on a phone.
function paintCanopy(){
  const pixels=new Uint8Array(size*size*4),rand=random(6307);
  let ox=0,oy=0;
  function select(index){ox=index%cells*tile+4;oy=Math.floor(index/cells)*tile+4}
  function write(x,y,hex,k){
    const p=((oy+y)*size+x+ox)*4;
    pixels[p]=Math.min(255,(hex>>16)*k);
    pixels[p+1]=Math.min(255,(hex>>8&255)*k);
    pixels[p+2]=Math.min(255,(hex&255)*k);
    pixels[p+3]=255;
  }
  // Stamp a leaf around its own centre. Length and width are half-extents.
  function leaf(x,y,w,h,theta,hex,gain,shape='oval'){
    const c=Math.cos(theta),s=Math.sin(theta);
    const a=Math.abs(c*w)+Math.abs(s*h),b=Math.abs(s*w)+Math.abs(c*h);
    for(let j=Math.max(0,Math.floor(y-b));j<=Math.min(119,y+b);j++){
      for(let i=Math.max(0,Math.floor(x-a));i<=Math.min(119,x+a);i++){
        const v=((j-y)*c+(i-x)*s)/h;
        if(Math.abs(v)>=1)continue;
        let width=Math.sqrt(1-v*v);
        if(shape==='spear')width*=1-.57*Math.abs(v);
        if(shape==='blade')width*=1-.33*v;
        const u=((i-x)*c-(j-y)*s)/(width*w);
        if(Math.abs(u)>1)continue;
        // Small asymmetric tears only on the largest palm blades.
        if(shape==='blade'&&Math.abs(u)>.55){
          const tear=v-.28*Math.abs(u),edge=.018*(Math.abs(u)-.55)*3.2;
          if(Math.abs(tear+(u>0?.08:.41))<edge||Math.abs(tear-(u>0?.49:.31))<edge)continue;
        }
        const roll=.88+.23*v-.14*v*v-.218*u-.14*u*u+.077*Math.sign(u);
        const vein=Math.max(0,1-Math.abs(u)*15)*.24;
        const rim=Math.max(0,1-Math.abs(u+.88)*12)*.12;
        write(i,j,hex,gain*(roll+vein+rim));
      }
    }
  }
  for(const t of [OAK,HOLLY,BRUSH]){
    select(t);
    const light=t===OAK?0x99ae50:t===HOLLY?0x437340:0x537033;
    leaf(60,48,40,47,0,0x244633,.79);
    // The outermost leaves make the silhouette. Denser interior clumps hide
    // the crossing branches without a flat, opaque circular backing.
    for(let row=0;row<5;row++){
      const y=96-row*18,count=[3,4,5,4,3][row];
      for(let j=0;j<count;j++){
        const f=(j-(count-1)*.5),x=60+f*18+rand()*6-3;
        const a=f*.29+rand()*.18-.09,h=17+rand()*5,w=10+rand()*3.8;
        leaf(x,y-3,w+1.6,h+2,a,0x173f38,.84);
        leaf(x,y,w,h,a,light,.93+.055*row+.14*rand());
      }
    }
  }
  select(FIR);
  for(let k=0;k<3;k++){
    for(let i=-2;i<=2;i++){
      const long=43-k*5,theta=i*.196+(rand()-.5)*.12;
      leaf(60+14*i,69-k*17-6*Math.abs(i),14,long,theta,k===0?0x135843:k===1?0x1c6b51:0x5f9e45,1.16-.07*Math.abs(i),'spear');
    }
  }
  select(FERN);
  leaf(60,55,1.8,55,0,0xc5de60,1);
  for(let k=0;k<9;k++)for(const side of [-1,1]){
    const r=21.4*(1-(k/9)**2)+3;
    leaf(60+side*(r-1),11+k*10,6.35-.23*k,Math.hypot(r,11),side*Math.atan(r/11),
      k%2?0x70993b:0x89ad47,.86+k*.035);
  }
  leaf(60,107,4,12,0,0x9bbe54,1.08);
  select(PALM);leaf(60,60,53,59,0,0x779435,1.03,'blade');
  select(CALAD);leaf(60,60,55,59,0,0x387e44,1.04,'blade');
  for(const t of [BLOOM,DAISY,BUTTERCUP,PETALS]){
    select(t);
    const wild=t===DAISY||t===BUTTERCUP;
    const color=t===DAISY?0xfffcdb:t===BUTTERCUP?0xffca28:t===BLOOM?0xff8243:0xff5032;
    for(let j=0;j<(wild?13:3);j++){
      const angle=j*2.4;
      const r=wild?Math.sqrt((j+1)/13)*46:j?31:29;
      const x=60+Math.sin(angle)*r,y=60+Math.cos(angle)*r,w=wild?4.1+rand()*2.3:11+rand()*2;
      for(let i=0;i<7;i++){
        const a=i*TAU/7;
        const h=wild?w:w*1.39;
        leaf(x+Math.sin(a)*h,y+Math.cos(a)*h,w*.69,h,a,color,1.24);
      }
      leaf(x,y,w*.73,w*.74,0,0xffbc2c,1.35);
    }
  }
  select(GRASS);
  for(let i=0;i<60;i++){
    const x=rand()-.5;
    leaf(60+63*x,33+rand()*33,3+rand()*3,28+rand()*24,x*1.42,i%3?0x396126:0x7ea333,.83+.26*rand(),'spear');
  }
  select(BARK);
  for(let j=0;j<120;j++)for(let i=0;i<120;i++){
    const trace=Math.sin(i*.28+.8*Math.cos(j*.086))+.54*Math.sin(i*.76+j*.22);
    const ring=Math.abs(Math.sin(j*.09+i*.009));
    write(i,j,0x914d30,.74+.14*trace+.29*j/120-(ring<.16?.21:0));
  }
  return pixels;
}

export function frondMaterial(autumn=false,closeUp=false) {
  const pixels=closeUp?(canopy??=paintCanopy()):(painted??=paint());
  const map=new T.DataTexture(pixels,size,size,T.RGBAFormat);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.43});
  if(closeUp){
    map.anisotropy=4;
    material.customProgramCacheKey=()=>'botany-soft-canopy';
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
          if(vMapUv.y<.75)normal*=faceDirection;
        `)
        .replace('#include <opaque_fragment>',`
          // Light transmitted through thin leaves and a narrow sunlit edge.
          if(vMapUv.y<.75){
            vec3 eye=normalize(vViewPosition);
            float edge=1.-abs(dot(normal,eye));
            outgoingLight+=diffuseColor.rgb*(.064+.128*edge*edge);
            vec3 direct=reflectedLight.directDiffuse;
            outgoingLight+=direct*vec3(.32,.088,.008);
            outgoingLight+=vec3(.012,.007,.002)*smoothstep(.116,.41,direct.g);
          }
          #include <opaque_fragment>`);
    };
  }
  if(autumn){
    // Shift the needle and leaf tiles before applying instance tint, leaving
    // the trunk untouched. Coral, ochre and burgundy share the same geometry.
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        if(vMapUv.y<.25){
          float orange=diffuseColor.g;
          diffuseColor.rgb=vec3(orange*2.05,orange*.46,diffuseColor.b*.69);
        }`);
    };
  }
  material.addEventListener('dispose',()=>map.dispose());
  return material;
}

// Folded, outward-facing fronds. Normals are biased up toward skylight to
// convey the volume of a branch with many small leaves rather than a sheet.
function sprays() {
  const xyz=[],uv=[],rgb=[],n=[],index=[];
  function spray(tileNo,angle,h,r,width,drop,bow,light=1,steps=2) {
    const c=Math.cos(angle),s=Math.sin(angle),x=tileNo%cells,y=Math.floor(tileNo/cells);
    let a=xyz.length/3;
    for(let i=0;i<=steps;i++){
      const t=i/steps;
      const b=h+4*bow*t*(1-t)-drop*t,d=r*t;
      const f=.21+.35*t;
      for(const side of [-1,1]){
        const l=width*.5*side;
        xyz.push(s*d+c*l,b,c*d-s*l);
        uv.push((x+.5+side*.47)/cells,(y+.03+.94*t)/cells);
        const v=light*(.63+.49*t);
        rgb.push(v,v,v*(1.1-t*.1));
        n.push(s*f+c*side*.18,.9,c*f-s*side*.18);
      }
      if(t!==0)index.push(a-2,a,a-1,a-1,a,a+1);
      a+=2;
    }
  }
  // Tapered trunks have real cylindrical depth. The radial normal gives
  // bark a lit edge even between dark clumps and projected leaf shadows.
  function trunk(base,top,baseRadius,tipRadius,lean=0){
    const count=7,first=xyz.length/3;
    for(let i=0;i<=count;i++){
      const a=TAU*i/count,s=Math.sin(a),c=Math.cos(a);
      for(let j=0;j<2;j++){
        const r=j?tipRadius:baseRadius;
        xyz.push(s*r+lean*j,j?top:base,c*r);
        n.push(s,.07,c);
        uv.push((.04+.92*i/count)/cells,(3.04+.92*j)/cells);
        rgb.push(j?1.1:.78,j?1.1:.78,1.1);
      }
      const b=first+i*2;
      if(i!==0)index.push(b-2,b,b-1,b-1,b,b+1);
    }
  }
  // A bent spray spans a small volume of the crown. Normals sweep through
  // the arch independently of its tessellation and catch light at its tips.
  function frond(tileNo,a,y,r,w,fall,rise,light,steps=2,start=0,lean=0){
    const c=Math.cos(a),s=Math.sin(a),x=tileNo%cells,z=Math.floor(tileNo/cells);
    let k=xyz.length/3;
    for(let i=0;i<=steps;i++){
      const t=i/steps,u=4*t*(1-t),h=y-fall*t+rise*u,d=start+r*t;
      const slope=(fall+4*rise*(2*t-1))/r,f=.18+.62*slope;
      for(const side of [-1,1]){
        const lateral=side*w*.5;
        xyz.push(lean+s*d+c*lateral,h,c*d-s*lateral);
        uv.push((x+.5+side*.47)/cells,(z+.03+.94*t)/cells);
        const v=light*(.81+.36*u-.14*t);
        rgb.push(v*(1.02-.17*t),v,v*(1+.36*t));
        n.push(s*f+c*side*.42,.9,c*f-s*side*.42);
      }
      if(i)index.push(k-2,k,k-1,k-1,k,k+1);
      k+=2;
    }
  }
  function geometry(){
    const g=new T.BufferGeometry();
    for(const [attr,data,size] of [['position',xyz,3],['color',rgb,3],['uv',uv,2],['normal',n,3]])g.setAttribute(attr,new T.Float32BufferAttribute(data,size));
    g.setIndex(index);g.normalizeNormals();
    return g;
  }
  return {spray,geometry,frond,trunk};
}

export function firGeometry(snow) {
  const {spray,geometry}=sprays(),rand=random(24);
  for(let j=0;j<4;j++)spray(BARK,TAU*j/4,0,.11,.34,-4,0,.85);
  for(let k=0;k<5;k++)for(let j=0;j<7;j++){
    const t=k/4, r=(1.95-t*1.44)*(.96+.23*rand());
    const a=TAU*(j+rand()*.23)/7+k*2.29;
    spray(snow?FROST:FIR,a,2.59+t*3.74+.17*rand(),r,r*1.14,(1.33-t*.49)*(.84+.29*rand()),r*.12,.78+t*.48+.15*rand());
  }
  return geometry();
}

export function broadleafGeometry(){
  const {spray,geometry}=sprays(),rand=random(71);
  for(let j=0;j<4;j++)spray(BARK,TAU*j/4,0,.12,.42,-3.4,0);
  for(let k=0;k<3;k++)for(let j=0;j<8;j++){
    const r=2.15+.35*rand()-k*.37;
    spray(k===0?HOLLY:OAK,TAU*j/8+k*1.47,3.63+k*.97+.35*rand(),r,r*1.12,1.43+.23*rand(),.23,.82+k*.39+.16*rand());
  }
  return geometry();
}

export function undergrowthGeometry(tropic,flowers){
  const {spray,geometry}=sprays(),rand=random(21);
  if(flowers) {
    for(let j=0;j<4;j++)spray(tropic?CALAD:GRASS,j*1.56,.024,.68,.87,-.34,.28);
    for(let j=0;j<2;j++)spray(tropic?(j?BLOOM:PETALS):(j?DAISY:BUTTERCUP),j*3.2,.55,.86,1.26,-.34,.05,1.72);
  }else{
    for(let j=0;j<6;j++) {
      const t=tropic?(j%2?FERN:CALAD):(j%3===1?FERN:BRUSH);
      const r=.99+.34*rand();
      spray(t,j*TAU/6,.06,r,t===FERN?1.06:1.24,.03-.27*rand(),.34+.51*rand(),1.02+.25*rand());
    }
  }
  return geometry();
}

export function palmGeometry(){
  const {spray,geometry}=sprays();
  for(let j=0;j<4;j++)spray(BARK,TAU*j/4,-.31,.13,.37,-4.83,0);
  for(let j=0;j<9;j++){
    const a=j*2.4;
    const r=2.45+.54*Math.sin(a*.84);
    spray(j%3===1?CALAD:PALM,a,4.12,r,r*.51,.61+.73*Math.sin(a*.59),.52+.32*Math.cos(a*1.8),1.05+.25*Math.sin(j),3);
  }
  return geometry();
}

// The forest has a bespoke species mix. Keep the older silhouettes for
// snow, autumn, speedway and coast, which have their own art direction.
export function woodlandTree(evergreen){
  const {trunk,frond,geometry}=sprays(),rand=random(271);
  if(evergreen){
    trunk(-.26,5.37,.32,.13,.11);
    for(let k=0;k<5;k++)for(let j=0;j<7;j++){
      const t=k/4,angle=TAU*(j+.31*rand())/7+k*2.11;
      const r=(2.09-1.70*t)*(.87+.25*rand());
      frond(FIR,angle,3.13+4.62*t+.42*rand(),r,r*1.33,2.74-1.03*t+.31*rand(),r*.058,.78+.67*t+.13*rand(),2,0,.12*t);
    }
  }else{
    trunk(-.32,4.92,.33,.17,.19);
    for(let k=0;k<4;k++){
      const count=[7,8,7,6][k];
      for(let j=0;j<count;j++){
        const a=TAU*(j+.21*rand())/count+k*2.19;
        const r=[1.41,2.08,1.88,1.48][k]*(.89+.25*rand());
        const w=[1.96,2.21,2.03,1.96][k]*(.9+.19*rand());
        frond(k===0?HOLLY:OAK,a,3.61+k*.66+.26*rand(),r,w,[1.3,1.14,1.07,.82][k]+.24*rand(),.34,.49+.235*k+.15*rand(),3,.09,.19);
      }
    }
    for(let j=0;j<3;j++)frond(OAK,2.09*j,5.98,1.41,1.19,.31,.21,1.55,2,-.54,.08);
  }
  return geometry();
}

// Open lower trunks and irregular skirts leave glints of sky between trees.
export function swedishSpruce(){
  const {trunk,frond,geometry}=sprays(),rand=random(663);
  trunk(-.4,8.12,.244,.048,.07);
  for(let tier=0;tier<6;tier++){
    const t=tier/5;
    for(let j=0;j<6;j++){
      const angle=j*TAU/6+tier*2.69+.26*rand();
      const radius=(2.2-1.72*t)*(.78+.38*rand());
      frond(FIR,angle,3.64+t*4.48+rand()*.23,radius,radius*1.47,
        (1.98-.57*t)*(.9+rand()*.29),.06+.085*rand(),.78+.39*t,2,.01,.07);
    }
  }
  return geometry();
}

export function swedishFern(){
  const {frond,geometry}=sprays();
  for(let j=0;j<9;j++)frond(FERN,2.4*j,.06,.82+.32*Math.sin(j),.73,-.04,.35+.06*(j%4),1.11);
  return geometry();
}

export function woodlandFloor(flowers){
  const {frond,geometry}=sprays();
  if(flowers){
    for(let i=0;i<5;i++)frond(GRASS,i*2.4,.02,.63,1.08,-.34,.085,.97);
    for(let j=0;j<3;j++)frond(j===1?DAISY:BUTTERCUP,j*2.17,.31,.69+.17*j,.85,-.17,.07,1.52);
  }else{
    for(let j=0;j<5;j++)frond(BRUSH,j*TAU/5,.78,.93,1.31,.65,.13,.85);
    for(let j=0;j<3;j++)frond(HOLLY,j*TAU/3,.92,.7,1.03,.31,.14,1.36);
  }
  return geometry();
}

export function islandFoliage(kind){
  const {trunk,frond,geometry}=sprays(),rand=random(952);
  if(kind==='palm'){
    trunk(-.45,4.31,.29,.19,.4);
    for(let j=0;j<9;j++){
      const a=TAU*(j+.21*rand())/9,r=(j%2?2.57:2.36)+rand()*.44;
      frond(j%2?PALM:CALAD,a,4.25+.11*rand(),r,1.29+.21*rand(),j%2?1.52:.97,.59+.16*rand(),j%2?1.07:1.14,4,0,.4);
    }
  } else if(kind==='fern'){
    for(let j=0;j<6;j++)frond(FERN,j*TAU/6,.22,1.35+.34*rand(),.91+.13*rand(),-.16,.37+.23*rand(),1.29);
  } else if(kind==='bloom'){
    for(let j=0;j<4;j++)frond(CALAD,j*TAU/4,.09,.72,.81,-.24,.33,.96);
    for(let j=0;j<2;j++)frond(j?BLOOM:PETALS,j*3.15,.73,.76,1.04,j?-.34:.07,.19,1.63);
  } else {
    for(let j=0;j<6;j++)frond(j%3?CALAD:PALM,j*1.047,.38,.96+.51*rand(),.85+.27*rand(),.02-.67*rand(),.39+.34*rand(),.74+.42*rand());
  }
  return geometry();
}
