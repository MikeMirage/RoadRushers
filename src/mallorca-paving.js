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
      float rockFace=abs(dFdx(vSkog.y))+abs(dFdy(vSkog.y));
      float slope=smoothstep(.15,.65,rockFace/max(.002,length(fwidth(vSkog.xz))));
      float layer=sin(3.7*vSkog.y+.38*x+.071*m+2.*large.r+1.8*fold);
      vec3 karst=mix(vec3(.205,.161,.135),vec3(.537,.429,.331),
        clamp(.51+.71*fold+.49*large.z+.27*mid.x+.081*layer,0.,1.));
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
      bedColor*=1.-.42*mist;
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
      outgoingLight*=1.-.59*nightMix*pool;
      outgoingLight+=vec3(.17,.24,.41)*mist*(.029+.29*curve)*(.6+.59*bands.x+.23*large.b);
      ${pass?'':`
      vec2 carGap=vSkog.xz-skogCar;
      float across=abs(dot(carGap,vec2(skHeading.y,-skHeading.x))+.14*mid.r)-.63;
      float behind=-dot(carGap,skHeading);
      float tail=smoothstep(1.48,2.25,behind)*(1.-smoothstep(2.28,8.,behind));
      float breakup=clamp(.69+.66*chip.r+.37*mid.z+.38*large.z+.54*bands.y,0.,1.);
      float spread=across*across;
      outgoingLight+=vec3(1.24,.028,.009)*mist*tail*breakup*
        (.68*exp(-22.*spread)+.165*exp(-1.96*spread));
      outgoingLight+=vec3(.21,.32,.68)*bolt*mist*(.27+curve);
      `}
      ${city?`
      float lamp=abs(mod(m-riera+9.,18.)-9.);
      float inside=max(0.,-a);
      float gleam=exp(-.16*lamp*lamp-.12*inside*inside);
      float wetStripe=exp(-1.6*pow(abs(w-abs(x)-.43+mid.x*.22),2.));
      outgoingLight+=vDistrict.y*smoothstep(.18,.78,cloud)*vec3(.99,.43,.083)*
        (.137*gleam+.23*wetStripe*mist*breakup*exp(-.039*lamp*lamp))*(1.-smoothstep(1.7,4.1,a));
      `:''}
    `
  };
}
