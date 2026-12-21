// Lane space is in metres. The joint width fades with distance before
// individual stones turn subpixel. On the slopes the same grain exposes
// limestone veins, rather than stretching paving up the mountainside.
export function islandBed(id){
  const city=id==='palma',pass=id==='tramuntana';
  return {
    id:'mallorca-stone-'+id,
    detail:(arr,s,x)=>arr.push(s.urban,s.stream||0,s.beach||0,Math.max(0,Math.sign(x)*s.coast)),
    attributes:'attribute vec4 detail;\n',vertex:'vDistrict=detail;',
    vary:'varying vec4 vDistrict;\n',
    fragment:`
      uniform float sunset,nightMix,bolt,cloud,riera;
      uniform vec3 horizon,sunDir;
      ${city?'uniform vec4 shoreUV; uniform sampler2D shore;':pass?'uniform float tramEntry;':'uniform vec4 capeLamp; uniform float capeEntry;'}
      float islandFlash(){return bolt;}
      float cut(float d,float w,float aa){return 1.-smoothstep(w-aa,w+aa,abs(d));}
      // Broken bond, lightly chipped edges and warm / cool stone faces.
      vec3 limestone(vec2 p,vec3 base,float grain){
        p.x+=.5*mod(floor(p.y),2.);
        vec2 edge=abs(fract(p)-.5);
        float seam=max(edge.x,edge.y);
        float aa=clamp(fwidth(seam)*.68,.01,.34);
        float mortar=smoothstep(.466-aa,.466+aa,seam+.026*grain);
        float value=texture2D(skogGrain,(floor(p)+.5)/256.).r-.5;
        return base*(1.+.26*value-.36*mortar+.17*grain)+vec3(.036,.017,-.011)*value;
      }
    `,
    paint:`
      float urban=clamp(vDistrict.x,0.,1.);
      float setts=clamp(vBed.z,0.,1.);
      float aa=max(.018,fwidth(x)*.58);
      float edgePaint=cut(a+.33,.067,aa);
      float dash=cut(x,.069,aa)*(1.-smoothstep(.40,.48,fract(m/6.8)));
      float paintWear=clamp(.93+.33*fine.g+.27*chip.r+.31*mid.r,.32,1.);
      float marking=clamp(edgePaint+dash*${pass?'0.':city?'1.':'.82'},0.,1.)*paintWear;
      float tire=1.-smoothstep(.0,.59,abs(abs(x)-1.02)+.12*bands.r);
      vec3 tarmac=vec3(.156,.156,.162)*(marks-.11*tire+.035*bands.x);
      tarmac*=1.-.13*cut(abs(x)-w*.54,.99,.78);
      tarmac=mix(tarmac,vec3(.86,.827,.709),marking);
      float chisel=fine.r+.52*chip.g;
      vec3 worn=limestone(metres*vec2(1.58,2.77),vec3(.377,.303,.236),chisel);
      worn*=1.-.1*tire+.12*large.y+.07*bands.z;
      vec3 lane=mix(tarmac,worn,setts);
      float curb=cut(a-.046,.132,aa);
      float kerbLine=cut(a+.105,.079,aa);
      vec3 walk=limestone(metres*vec2(1.13,1.75),vec3(.50,.404,.295),chisel);
      vec3 street=mix(lane,walk,smoothstep(-aa,aa,a));
      street=mix(street,vec3(.64,.55,.405)*(.92+.32*chip.g),curb);
      street*=1.-.45*kerbLine-.18*cut(a-.19,.065,aa);
      vec2 terrainUV=vSkog.xz+.19*vSkog.y;
      float fold=grit(terrainUV*.137).g;
      float herbs=smoothstep(-.12,.18,fold+.48*large.g+.31*mid.b+.2*chip.g);
      vec3 terra=mix(vec3(.372,.249,.128),vec3(.15,.18,.059),herbs);
      vec3 normalBed=cross(dFdx(vSkog),dFdy(vSkog));
      float slope=1.-smoothstep(.53,.973,abs(normalBed.y)/max(.000001,length(normalBed)));
      float layer=sin(3.7*vSkog.y+.38*x+.071*m+2.*large.r+1.8*fold);
      vec3 karst=mix(vec3(.205,.161,.135),vec3(.537,.429,.331),
        clamp(.51+.71*fold+.49*large.z+.27*mid.x+.081*layer,0.,1.));
      // Switch to vertical bedding on steep cuts to avoid stretching
      // ground grain into stripes as the camera crests the switchbacks.
      vec2 wallUV=vec2(.82*vSkog.x-.58*vSkog.z,vSkog.y*.91+.077*vSkog.z);
      float fracture=sin(wallUV.y*3.3+.52*sin(wallUV.x*.53)+chip.r+1.46*fold);
      karst*=1.+slope*(.062*fracture-.15*smoothstep(.89,.985,fracture));
      vec3 soil=mix(terra,karst,max(slope,.47*vDistrict.w));
      soil=mix(soil,vec3(.82,.659,.433),vDistrict.z*vDistrict.w);
      soil*=.96+.28*mid.y+.39*chip.z+.27*fine.g+.14*fold;
      soil=mix(vec3(.495,.382,.253)*marks,soil,smoothstep(.0,1.39,e));
      vec3 rural=mix(lane,soil,smoothstep(-.117,.18,a+.27*mid.b+.15*chip.g));
      ${pass?`
      float leaves=smoothstep(-1.73,.21,a)*(.45+.29*sin(m*.24+x*.75));
      float flake=smoothstep(.39,.49,chip.x+.18*mid.y);
      rural=mix(rural,mix(vec3(.73,.197,.029),vec3(.91,.475,.057),fine.z+.5),leaves*flake);
      `:''}
      bedColor=mix(rural,street,urban);
      ${!city&&!pass?`
      float bay=smoothstep(42.,46.,m)*(1.-smoothstep(97.,101.,m));
      float north=smoothstep(124.,127.,m)*(1.-smoothstep(202.,207.,m));
      float beachfront=(bay+north)*smoothstep(10.8,11.45,-x);
      bedColor=mix(bedColor,vec3(.836,.685,.443)*(1.+.21*chip.r+.093*fine.g),beachfront);
      `:''}
      float ambientEdge=urban*smoothstep(-1.65,1.8,a);
      bedColor*=1.-.44*mist-.18*ambientEdge;
      pool*=smoothstep(.025,.135,skogWet);
    `,
    light:`
      // A narrow reflection at grazing angles extends over the wet
      // road between puddles. Let rain-darkened stone show through.
      vec3 gaze=normalize(cameraPosition-vSkog);
      vec3 reflection=reflect(-gaze,normalize(vec3(.009*mid.x,1.,.016*large.y)));
      float sheen=pow(max(0.,dot(reflection,sunDir)),64.);
      float lowSun=.018+.143*sunset;
      float glint=pow(max(0.,dot(normalize(reflection.xz),normalize(sunDir.xz))),36.);
      float toward=pow(max(0.,reflection.y),.52);
      float shine=glint*sunset*(1.-cloud)*(.12+.137*bands.x+.26*large.r+.18*mid.z+.09*chip.x);
      outgoingLight+=vec3(1.,.383,.09)*max(0.,shine)*(1.-.63*toward)*(1.-grass);
      outgoingLight+=vec3(1.,.55,.226)*sheen*lowSun*(1.-cloud)*(.4+paintWear);
      outgoingLight*=1.-nightMix*(.43+.32*pool);
      outgoingLight+=vec3(.17,.24,.41)*mist*(.012+.083*curve)*(.6+.59*bands.x+.23*large.b);
      ${pass?'':`
      if(mist>.005){
        vec3 face=inverseTransformDirection(normal,viewMatrix);
        vec3 ray=reflect(-gaze,normalize(mix(vec3(0.,1.,0.),face,.74)));
        vec2 offset=ray.xz/max(.27,ray.y)+.08*mid.rb+.049*chip.gb;
        float canopy=trees(vSkog.xz+offset*5.8,0.);
        float wall=trees(vSkog.xz+offset*10.6,1.);
        float gaps=clamp(.39+.41*mid.r+.56*bands.b+.27*chip.y+.21*large.r,0.,1.);
        float mirror=mist*(1.-grass)*(.117+.43*curve+.23*pool)*(.38+gaps);
        vec3 cold=mix(vec3(.19,.278,.388),vec3(.016,.047,.135),nightMix);
        vec3 facade=mix(vec3(.173,.103,.061),vec3(.021,.034,.065),nightMix);
        vec3 reflected=mix(cold,facade,wall)*(1.-.86*canopy);
        outgoingLight=mix(outgoingLight,reflected,mirror);
        outgoingLight+=islandFlash()*mist*vec3(.27,.43,.75)*(.024+.12*curve)*gaps;
      }
      vec2 carGap=vSkog.xz-skogCar;
      float across=abs(dot(carGap,vec2(skHeading.y,-skHeading.x))+.14*mid.r)-.63;
      float behind=-dot(carGap,skHeading);
      float tail=smoothstep(1.48,2.19,behind)*(1.-smoothstep(2.25,6.8,behind));
      float breakup=clamp(.69+.66*chip.r+.37*mid.z+.38*large.z+.54*bands.y,0.,1.);
      float spread=across*across;
      outgoingLight+=vec3(1.33,.024,.008)*mist*tail*breakup*
        (.68*exp(-22.*spread)+.118*exp(-3.2*spread));
      `}
      ${city?`
      // Project a light at the height of the lantern, not a stripe glued
      // to the shoulder. The same world-space stamps are read in the canal.
      vec2 lampUv=(vSkog.xz-shoreUV.xy)*shoreUV.zw;
      vec2 stone=mix(chip.gb,fine.rg,.26);
      vec2 along=-gaze.xz/max(.16,gaze.y);
      vec2 image=along*(4.18+3.*chip.b+1.26*mid.r)+1.64*stone+.58*mid.rb;
      float glintA=texture2D(shore,lampUv+image*shoreUV.zw).g;
      float glintB=texture2D(shore,lampUv+(image+1.7*along)*shoreUV.zw).g;
      float lamps=smoothstep(.13,.78,cloud)*vDistrict.y;
      float lamp=mod(m-riera+9.,18.)-9.;
      float inset=a-1.62;
      float halo=exp(-.113*(lamp*lamp+inset*inset));
      float luster=.84+.45*mid.y-.79*chip.g-.88*fine.x;
      float ribbon=exp(-.047*lamp*lamp-.96*(a+.33)*(a+.33));
      float glints=.13*glintA+.15*glintB+.64*glintA*glintA*glintA+.28*ribbon;
      outgoingLight+=vec3(1.,.46,.11)*lamps*(.295*halo+mist*glints*max(.09,luster));
      ` :pass?`
      // The portal is 28 m deep. Bounce from the wall washers falls off
      // across the setts, with cool shade between the two bright portals.
      float depth=14.-abs(m-tramEntry-14.);
      float span=(1.-smoothstep(6.6,7.26,abs(x)))*urban;
      float mouth=smoothstep(-3.,1.16,depth)*span;
      float lampGap=mod(m-tramEntry-.2,4.6)-2.3;
      float wash=exp(-.265*(7.04-abs(x))*(7.04-abs(x))-.38*lampGap*lampGap);
      float occluded=smoothstep(-.61,6.2,depth);
      outgoingLight*=1.-mouth*(vec3(.31,.35,.39)+vec3(.24,.20,.112)*occluded);
      outgoingLight+=vec3(1.,.431,.088)*mouth*(.074+.48*wash)*(.91+.44*mid.b+.23*chip.b);
      ` :`
      // The specular lobe follows the real lantern in world space; stretch
      // it lengthwise over the broken surface of the final straight.
      vec3 toLamp=capeLamp.xyz-vSkog;
      vec2 toEye=normalize(gaze.xz);
      float acrossLamp=dot(normalize(toLamp.xz),vec2(toEye.y,-toEye.x));
      float forwardLamp=max(0.,-dot(toEye,normalize(toLamp.xz)));
      float spreadLamp=acrossLamp+(.032*mid.x+.042*chip.r+.032*fine.z);
      float band=exp(-1120.*spreadLamp*spreadLamp);
      float gleam=exp(-128.*spreadLamp*spreadLamp);
      float broken=clamp(.295+.96*chip.g+.94*fine.b+.36*bands.r+.34*mid.g,0.,1.);
      float fresnel=1.-smoothstep(.29,.84,gaze.y);
      float strength=capeLamp.w*smoothstep(capeEntry,capeEntry+28.,m)*mist;
      outgoingLight+=vec3(1.,.532,.136)*strength*(.093*gleam+1.34*broken*broken*band)*forwardLamp*fresnel;
      `}
    `
  };
}

// Reuse the wake shader's two-channel canopy instead of rendering a
// reflection camera. Red is the silhouette at tree height, green is the
// silhouette of taller buildings. Both are fixed in metres, even on a seek.
export function islandSilhouettes(root,u){
  if(!u.skTrees)return;
  const map=u.skTrees.value,{data,width:w,height:h}=map.image;
  const {x,z,y}=u.skBounds.value,scale=z*w;
  function stamp(cx,cz,ax,az,bx,bz,wall){
    const i=(cx-x)*scale-.5,j=(cz-y)*scale-.5;
    const dx=(Math.abs(ax)+Math.abs(bx))*scale;
    const dz=(Math.abs(az)+Math.abs(bz))*scale;
    const area=(ax*bz-az*bx)*scale;
    if(Math.abs(area)<.01)return;
    const i0=Math.max(0,Math.ceil(i-dx)),i1=Math.min(w-1,Math.floor(i+dx));
    const j0=Math.max(0,Math.ceil(j-dz)),j1=Math.min(h-1,Math.floor(j+dz));
    for(let b=j0;b<=j1;b++)for(let a=i0;a<=i1;a++){
      const p=((a-i)*bz-(b-j)*bx)/area;
      const q=((b-j)*ax-(a-i)*az)/area;
      const d=wall?Math.max(Math.abs(p),Math.abs(q)):p*p+q*q;
      if(d>1)continue;
      const k=2*(b*w+a)+(wall?1:0);
      data[k]=Math.max(data[k],wall?236:Math.min(230,(1-d)*406));
    }
  }
  for(const o of root.userData.rallyProps){
    if(o.kind!=='tree'&&o.kind!=='palm')continue;
    const r=Math.min(4.9,Math.max(1.9,o.height*.34));
    stamp(o.x,o.z,r,0,0,r,false);
  }
  for(const o of root.children){
    if(!o.isInstancedMesh||!o.name.endsWith('-box'))continue;
    const mat=o.instanceMatrix.array,n=o.userData.palmaShells??o.count;
    for(let j=0;j<n*16;j+=16){
      if(mat[j+5]<4.2)continue;
      stamp(mat[j+12],mat[j+14],mat[j]*.5,mat[j+2]*.5,mat[j+8]*.5,mat[j+10]*.5,true);
    }
  }
  map.needsUpdate=true;
}
