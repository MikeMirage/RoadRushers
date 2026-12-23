import * as T from 'three';

// RG are the signed slope of a tileable wave field, B the distance to a
// pressure fracture, A the thickness of each plate. Bake once, on demand.
// Three filtered reads replace the per-pixel search over nine ice cells.
let pixels;
function waveTile(){
  if(pixels)return pixels;
  const data=new Uint8Array(256*256*4);
  const seeds=Float32Array.from({length:192},(_,i)=>.5+.394*Math.sin(45.32*i+3.67*Math.sin(7.815*i)));
  const byte=x=>Math.round(255*Math.min(1,Math.max(0,x)));
  for(let j=0;j<256;j++)for(let i=0;i<256;i++){
    const u=i/32,v=j/32,ix=Math.floor(u),iy=Math.floor(v),k=4*(i+256*j);
    const x=u*Math.PI*.25,y=v*Math.PI*.25;
    const a=Math.sin(x*3+2*y),b=Math.cos(y*5-x);
    const p=Math.sin(8*x+3*y+1.42*b),q=Math.cos(10*y-2*x+1.92*a);
    data[k]=byte(.5+.24*p+.126*a+.11*Math.sin(19*x+10*y+2*q));
    data[k+1]=byte(.5+.26*q+.12*b+.11*Math.cos(21*y+5*x+2*p));
    let nearest=9,second=9,tone=0;
    for(let l=iy-1;l<=iy+1;l++)for(let n=ix-1;n<=ix+1;n++){
      const id=((l&7)*8+(n&7))*3;
      const dx=n+seeds[id]-u,dy=l+seeds[id+1]-v;
      const d=dx*dx+dy*dy;
      if(d<nearest){second=nearest;nearest=d;tone=seeds[id+2];}
      else if(d<second)second=d;
    }
    data[k+2]=byte((Math.sqrt(second)-Math.sqrt(nearest))*2.4);
    data[k+3]=byte(tone);
  }
  return pixels=data;
}

// One GPU copy per venue, including venues that share the tile between
// a frozen shore and open water or between two branches of the same lake.
const tiles=new WeakMap();
export function waterDetail(material,clock){
  let tile=tiles.get(clock);
  if(!tile){
    const map=new T.DataTexture(waveTile(),256,256);
    map.name='rally-water-slope-frost';
    map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
    map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
    map.needsUpdate=true;
    tile={map,users:0};tiles.set(clock,tile);
  }
  tile.users++;
  function release(){
    material.removeEventListener('dispose',release);
    if(--tile.users===0){tile.map.dispose();tiles.delete(clock);}
  }
  material.addEventListener('dispose',release);
  return {value:tile.map};
}

export const wavesGLSL=`
  uniform sampler2D waterDetail;
  // A broad swell, short ripples crossing it, and intermittent fine chop.
  // Frequencies fall away independently over a pixel's footprint.
  vec4 waveField(vec2 p,float time){
    vec2 a=texture2D(waterDetail,p*.032+time*vec2(-.011,.005)).rg-.5;
    vec2 b=texture2D(waterDetail,p*vec2(.085,.17)+a*.052+time*vec2(.018,-.033)).gr-.5;
    vec2 c=texture2D(waterDetail,p*vec2(.27,.62)+b*.09+time*vec2(-.039,-.073)).rg-.5;
    return vec4(a+.56*b+.29*c,dot(a+b,vec2(.72,.96)),dot(c-b*.47,vec2(.69,1.17)));
  }
  float waterFresnel(vec3 eye,vec3 n){
    float a=1.-clamp(dot(eye,n),0.,1.);
    return .024+.976*a*a*a*a*a;
  }
  float sunPath(vec3 ray,vec3 source,float glint){
    float alignment=max(dot(ray,source),0.);
    float trail=alignment*alignment;
    trail*=trail;trail*=trail;trail*=trail;
    float glitter=smoothstep(.17,.53,glint);
    return trail*(.095+1.22*glitter)+1.18*trail*trail*trail*glitter;
  }
`;

// Static pressure lines and pale trapped air below translucent ice. The
// explicit mip level also works inside the conditional lake mask on snow.
export const iceGLSL=`
  vec3 icePlate(vec2 p,float mip,float rim,vec3 eye){
    vec2 drift=textureLod(waterDetail,p*.031,mip).rg-.5;
    vec4 slabs=textureLod(waterDetail,p*.033+drift*.021,mip);
    vec4 chips=textureLod(waterDetail,p*.073-drift*.026,mip+1.);
    float gap=1.-smoothstep(.003,.087,slabs.b);
    float seam=gap*(.14+.86*smoothstep(.18,.72,chips.g+.73*drift.y));
    float hair=(1.-smoothstep(.0,.09,chips.b))*smoothstep(.26,.8,slabs.a);
    float thickness=clamp(.19+.44*slabs.a+.34*rim+.28*drift.y+.18*chips.g,0.,1.);
    float frost=smoothstep(.67,.96,thickness+.24*chips.r-.12);
    vec3 body=mix(vec3(.021,.134,.262),vec3(.187,.586,.736),thickness);
    body=mix(body,vec3(.66,.853,.94),.6*frost);
    body*=.89+.14*chips.g+.09*slabs.r;
    body*=1.-.18*gap*(1.-seam);
    body+=vec3(.125,.213,.248)*(1.-smoothstep(.042,.4,slabs.b))*(.48+.69*drift.y);
    body+=vec3(.47,.578,.68)*(.68*seam+.36*hair)*(.5+.57*chips.g);
    return mix(body,vec3(.72,.87,1.),.27*pow(1.-clamp(eye.y,0.,1.),3.));
  }
`;

const standard=`
  vec4 swell=waveField(vBay.xy,waveTime);
  vec3 eye=normalize(cameraPosition-vWater);
  vec3 facet=normalize(vec3(swell.x*.147,1.,swell.y*.181));
  vec3 ray=reflect(-eye,facet);
  float fresnel=waterFresnel(eye,facet);
  float depth=max(0.,vBay.z+.118*swell.z+.051*swell.w);
  float nearShore=1.-smoothstep(.0,1.47,depth);
  float brush=.5+.5*swell.y;
  // A wet leading edge and a second, discontinuous line of retreating foam.
  float lace=.198+.102*sin(.98*waveTime+3.43*swell.z)+.063*swell.w;
  float foam=1.-smoothstep(.025,.135+.044*swell.x,depth);
  foam+=.53*(1.-smoothstep(.0,.071,abs(depth-lace)))*smoothstep(-.28,.36,swell.y+swell.w);
  vec3 bed=diffuseColor.rgb*mix(.63,1.03,nearShore)+vec3(.033,.198,.116)*nearShore;
  vec3 horizonTint=vec3(.87,.78,.652),zenith=vec3(.15,.45,.82);
  #ifdef OASIS
    float reef=1.-smoothstep(.09,1.24,depth+.11*swell.z);
    bed=mix(vec3(.003,.183,.387),vec3(.017,.611,.665),reef);
    float caustic=1.-smoothstep(.005,.145,abs(swell.z+.27*swell.w));
    bed+=vec3(.081,.191,.123)*caustic*reef*(.61+.52*swell.x);
    horizonTint=vec3(1.,.637,.404);zenith=vec3(.046,.422,.692);
    bed=mix(bed,vec3(.39,.362,.165),.71*(1.-smoothstep(.0,.45,depth)));
    foam*=.16+.2*smoothstep(.35,.8,swell.w);
  #elif defined(FJORD)
    bed=mix(vec3(.012,.063,.152),vec3(.075,.396,.463),nearShore);
    horizonTint=vec3(.712,.832,.987);zenith=vec3(.231,.467,.728);
    float frost=smoothstep(.61,.98,nearShore+.32*swell.z);
    bed=mix(bed,vec3(.61,.87,.937),frost*.58);
  #elif defined(RIVER_LIGHTS)
    horizonTint=vec3(.221,.115,.254);zenith=vec3(.047,.069,.168);
    float tower=sin(vBay.x*.64+swell.y*.89+swell.w*.21);
    vec3 neon=mix(vec3(.06,.52,.89),vec3(1.,.18,.32),smoothstep(-.75,.7,tower));
    bed+=neon*smoothstep(.42,.98,abs(tower))*(.12+.14*swell.z)*(.62+.38*swell.w);
  #endif
  float crest=smoothstep(.27,.58,swell.z+.48*swell.w);
  bed*=.98+.176*swell.z+.094*swell.w;
  bed+=vec3(.062,.133,.14)*crest;
  diffuseColor.rgb=mix(bed,vec3(.71,.91,.942),clamp(foam*(.64+.36*brush),.0,.91));
`;

const reflectSky=`
  vec3 sky=mix(horizonTint,zenith,smoothstep(.017,.69,ray.y));
  float sun=0.;
  #if NUM_DIR_LIGHTS > 0
    vec3 lightRay=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
    sun=sunPath(ray,lightRay,swell.w);
  #endif
  float shadow=smoothstep(.018,.74,reflectedLight.directDiffuse.r/max(.001,diffuseColor.r));
  float exposure=.43+.57*shadow;
  outgoingLight=mix(outgoingLight,sky*exposure,(.116+.68*fresnel)*(1.-.59*nearShore));
  outgoingLight+=vec3(1.,.896,.71)*(exposure*sun*.61+.16*crest*shadow*smoothstep(.19,.59,swell.w));
  #include <opaque_fragment>
`;

export function shoreMaterial(place,clock){
  const mat=new T.MeshLambertMaterial({color:place.water});
  if(place.kind==='bund')mat.defines={RIVER_LIGHTS:1};
  if(place.kind==='desert'&&place.bankRelief!==false)mat.defines={OASIS:1};
  if(place.kind==='fjord')mat.defines={FJORD:1};
  mat.userData.waveTime=clock;
  const detail=waterDetail(mat,clock);
  mat.customProgramCacheKey=()=>'prl-shore-1';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.waveTime=clock;shader.uniforms.waterDetail=detail;
    const vary='varying vec3 vBay,vWater;\n';
    shader.vertexShader='attribute float shoreDepth;\n'+vary+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vBay=vec3(position.xz,shoreDepth); vWater=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader=vary+'uniform float waveTime;\n'+wavesGLSL+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+standard)
      .replace('#include <opaque_fragment>',reflectSky);
  };
  return mat;
}

// The bridge is built in a local road frame, but wind, reflected pines
// and the ice pattern stay anchored in world space.
export function thawMaterial(u,halfWidth,halfLength,midpoint){
  const mat=new T.MeshLambertMaterial();
  const detail=waterDetail(mat,u.skogTime);
  const spans={value:new T.Vector3(halfWidth,halfLength,midpoint)};
  mat.customProgramCacheKey=()=>'prl-skogsjo-1';
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{waterDetail:detail,skogTime:u.skogTime,skogRain:u.skogRain,
      skBounds:u.skBounds,skTrees:u.skTrees,riverSpan:spans});
    const vary='varying vec3 vSurface; varying vec2 lakeUV;\n';
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vSurface=(modelMatrix*vec4(position,1.)).xyz;
      lakeUV=position.xz;`);
    shader.fragmentShader=vary+wavesGLSL+iceGLSL+`
      uniform vec3 riverSpan;
      uniform float skogTime,skogRain;
      uniform vec4 skBounds;
      uniform sampler2D skTrees;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      vec2 p=vSurface.xz;
      vec4 wave=waveField(p,skogTime);
      vec3 eye=normalize(cameraPosition-vSurface);
      vec3 n=normalize(vec3(wave.x*.157,1.,wave.y*.183));
      vec3 gaze=reflect(-eye,n);
      float fresnel=waterFresnel(eye,n);
      float distanceToDeck=abs(lakeUV.x)-riverSpan.x;
      float along=riverSpan.z+lakeUV.y;
      float inlet=smoothstep(.0,12.,distanceToDeck)*(.94*sin(lakeUV.x*.79)+2.32*sin(along*.13+lakeUV.x*.41));
      float shore=riverSpan.y-abs(lakeUV.y)+inlet+3.11;
      float depth=smoothstep(.0,4.4,min(distanceToDeck,shore)+.15*wave.z);
      float shelf=smoothstep(2.,18.,distanceToDeck+1.45*sin(lakeUV.y*.4));
      // The fracture mask never scrolls with the water. Retreating ice
      // breaks into blue-edged plates with a dark underwater edge.
      vec2 iceUV=p*.033;
      vec4 plate=texture2D(waterDetail,iceUV);
      float band=shelf+.27*(plate.r-.5)+.28*(plate.a-.5);
      float pack=smoothstep(.24,.33,band)*smoothstep(.01,.116,plate.b+.12*shelf);
      float rim=1.-smoothstep(.005,.084,abs(band-.29));
      float mip=max(.0,log2(max(.01,8.45*max(length(dFdx(p)),length(dFdy(p))))));
      vec3 glacier=icePlate(p,mip,shelf,eye);
      vec3 channel=mix(vec3(.058,.304,.341),vec3(.009,.112,.151),depth);
      channel*=.88+.17*wave.z+.09*wave.w;
      channel+=vec3(.133,.256,.273)*(rim*.54+.21*wave.w);
      float foam=1.-smoothstep(.08,.38,abs(shore+.23*wave.z));
      diffuseColor.rgb=mix(channel,glacier,pack)+vec3(.44,.54,.55)*foam;
    `).replace('#include <opaque_fragment>',`
      vec2 projected=vSurface.xz+gaze.xz*8.2/max(.124,gaze.y);
      vec2 forest=texture2D(skTrees,(projected-skBounds.xy)*skBounds.zw).rg;
      float pines=smoothstep(.09,.83,forest.x*.64+forest.y*.63);
      vec3 sky=mix(vec3(.82,.7,.527),vec3(.18,.433,.654),smoothstep(.014,.75,gaze.y));
      sky=mix(sky,vec3(.252,.334,.457),.63*skogRain);
      sky=mix(sky,vec3(.016,.071,.063),.78*pines);
      float shine=.0;
      #if NUM_DIR_LIGHTS > 0
        vec3 sunDir=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
        shine=sunPath(gaze,sunDir,wave.w);
      #endif
      float shadow=smoothstep(.0,.68,reflectedLight.directDiffuse.g/max(.001,diffuseColor.g));
      outgoingLight=mix(outgoingLight,sky*(.51+.49*shadow),(.25+.56*fresnel)*(1.-.87*pack));
      outgoingLight+=vec3(.97,.91,.77)*shine*.62*(1.-.75*skogRain)*(1.-pack)*shadow;
      #include <opaque_fragment>
    `);
  };
  return mat;
}
