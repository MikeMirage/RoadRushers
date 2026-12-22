import * as T from 'three'

// Shared by the interactive lights panel and the mobile car materials.
export const animeDefaults=Object.freeze({
  cel:true,celStrength:82,bands:4,vertical:81,ink:72,
  anime:true,rimSize:36,rimHard:82,rimPink:'#ff6383',rimBlue:'#376eff',rimTurn:114,animeGain:96
})

export function styleName({cel,anime}){
  return cel?(anime?'anime':'cel'):(anime?'rim':'normal')
}

export function styleFlags(name){
  return {cel:name!=='normal'&&name!=='rim',anime:name!=='normal'&&name!=='cel'}
}

export const celLayer=(isGlass,coat=0,wear='uDust')=>`
      if(uCel.x>0.){
        // Evaluate fake skylight in object space, independent of the turntable.
        // The roof catches a hot band, the rocker panels a blue reflected fill.
        float height01=clamp(vCar.y/max(uBodyH,.1),0.,1.);
        float liftRamp=clamp(.035+.64*height01+.36*nShop.y+.114*nShop.x,0.,1.);
        float keyRamp=clamp(dot(nShop,normalize(vec3(.65,.85,.34)))*.46+.5,0.,1.);
        float value=mix(keyRamp,liftRamp,uCel.y);
        float steps=max(1.,uCel.z-1.);
        float code=clamp(value,0.,1.)*steps+.5;
        float transition=clamp(fwidth(code)*.68,.012,.24);
        float level=(floor(code)-1.+smoothstep(0.,transition,fract(code)))/steps;
        level=clamp(level,0.,1.);
        vec3 cold=vec3(.145,.145,.355),warm=vec3(1.46,1.03,.90);
        vec3 toonLight=mix(cold,warm,pow(level,1.34));
        vec3 reflection=reflect(vec3(0.,0.,-1.),normal);
        float ribbon=reflection.y+.19*reflection.x+.045*vCar.z;
        float broadBand=smoothstep(.39,.42,ribbon)*(1.-smoothstep(.55,.58,ribbon));
        float cut=(1.-smoothstep(.008,.029,abs(ribbon-.67)))*smoothstep(.04,.68,nShop.y+.29);
        vec3 skyColor=mix(vec3(.20,.34,.88),vec3(1.,.63,.44),smoothstep(.41,.86,height01));
        float polish=(1.-.96*${wear})*${coat===4?'.035':coat===5?'2.1':coat===6?'1.35':'1.'};
        vec3 panels=diffuseColor.rgb*toonLight+vec3(.003,.004,.018)+skyColor*(broadBand*.18+cut*.67)*polish;
        ${isGlass?`
          float band=reflection.y+reflection.x*.29;
          vec3 tint=vec3(.015,.023,.088)+diffuseColor.rgb*.23;
          panels=tint+vec3(.050,.094,.209)*smoothstep(-.27,-.24,band)
            +vec3(.188,.164,.213)*smoothstep(.21,.24,band)
            +skyColor*(.45*broadBand+.46*cut);
          panels=mix(panels,outgoingLight,uCrack*.62);
        `:`
          panels+=pow(1.-abs(clamp(normal.z,-1.,1.)),4.)*vec3(.047,.046,.135)*polish;
          panels=mix(panels,outgoingLight,.21*uDust+.21*uDamage);
        `}
        outgoingLight=mix(outgoingLight,panels,uCel.x);
      }

`

// The same dust mask is used on the Studio slider, garage and race body.
// Body-local coordinates keep grains fixed when steering, changing the view
// or swapping a wrap. Keep the glass, lamps and number plate clear.
export const dustLayer=`
  if(uDust>0.){
    vec2 field=vec2(vCar.x+vCar.z*.62,vCar.y+vCar.z*.43);
    vec3 grains=fract(floor(field*211.).xyx*.1031);
    grains+=dot(grains,grains.yzx+33.33);
    float speck=fract((grains.x+grains.y)*grains.z);
    vec3 clumps=fract(floor(field*39.).xyx*.1031);
    clumps+=dot(clumps,clumps.yzx+33.33);
    float dab=fract((clumps.x+clumps.y)*clumps.z);
    vec2 uv=vec2(vCar.x+.78*vCar.z,vCar.y*1.18-.49*vCar.z)*13.5;
    vec3 fleck=fract(floor(uv).xyx*.1031);
    fleck+=dot(fleck,fleck.yzx+33.33);
    vec2 seed=fract((fleck.xy+fleck.yz)*fleck.zx);
    float spot=length(fract(uv)-.5-.39*(seed-.5));
    float drop=1.-smoothstep(.03,.29,spot-.09*dab);
    float sill=1.-smoothstep(.18,1.21,vCar.y);
    float deck=1.-smoothstep(.73,1.4,vCar.y);
    float spray=clamp(.36+.44*abs(vCar.x)+.3*abs(vCar.z),0.,1.)*deck;
    float grime=sill*(.58+speck*.68)+spray*(.13+.39*drop+.68*smoothstep(.73,1.,dab));
    float mud=smoothstep(.35,.94,uDust);
    vec3 earth=mix(vec3(.28,.182,.093),vec3(.095,.042,.015),mud)*(.48+.84*seed.y+.57*speck);
    outgoingLight=mix(outgoingLight,earth,clamp((.73*uDust+.27*sqrt(uDust))*grime,0.,.96));
  }
`

const fineFilm=`
  if(uFineDust>0.){
    vec3 grainKey=fract(floor(vCar*194.)*.1031);
    grainKey+=dot(grainKey,grainKey.zxy+33.33);
    float dustGrain=fract((grainKey.x+grainKey.y)*grainKey.z);
    float film=uFineDust*(.13+.14*max(0.,nShop.y)+.07*dustGrain);
    outgoingLight=mix(outgoingLight,vec3(.17,.17,.176),film);
  }
`

// A soft highlight on the existing paint pass. No screen bloom or extra target.
const washGlint=`
  if(uFresh>0.){
    vec3 returnRay=reflect(-normalize(vViewPosition),normal);
    float spread=abs(returnRay.y+.24*returnRay.x-.46);
    float haze=exp(-6.*spread);
    float light=smoothstep(.11,.52,dot(outgoingLight,vec3(.2126,.7152,.0722)));
    outgoingLight+=uFresh*vec3(.70,.86,1.)*(.064*haze+.22*light+.10*light*haze);
  }
`

// The studio and garage outline the actual depth silhouette. On track, use
// the same two colours on grazing normals, without a second scene render.
const trackRim=`
  vec3 eye=normalize(vViewPosition);
  float facing=clamp(abs(dot(eye,normal)),0.,1.);
  float edge=1.-smoothstep(.21,.44,facing);
  float direction=dot(normal.xy,uRimAxis);
  vec3 rim=mix(uRimCold,uRimWarm,smoothstep(-.31,.22,direction));
  outgoingLight+=rim*edge*(.18+.61*abs(direction));
`

// A continuous film over the real meshes, anchored in the sprung body's
// coordinate frame, including separately positioned glass and painted parts.
const washLayer=`
  if(uWash>0. && uWash<4.2){
    vec3 panel=vWash;
    float height=clamp(panel.y/uBodyH,0.,1.);
    vec2 field=vec2(panel.x+.76*panel.z,panel.y-.64*panel.z);
    float beads=sin(field.x*12.+sin(field.y*9.))*sin(field.y*10.+.61*sin(field.x*16.));
    float drip=sin(29.*field.x+1.25*sin(16.*field.x));
    float wave=.07*beads+.043*drip;
    float cover=.95+.31*abs(panel.z-.25)+.41*height+wave;
    float pass=2.42+.27*(panel.z+1.34)+.49*(1.-height)+wave;
    float lather=smoothstep(cover,cover+.36,uWash)*(1.-smoothstep(pass,pass+.34,uWash));
    float rinse=smoothstep(pass-.15,pass+.09,uWash)*(1.-smoothstep(pass+.12,pass+.44,uWash));
    float wet=smoothstep(cover-.14,cover+.21,uWash)*(1.-smoothstep(3.57,4.15,uWash));
    // Dripping scallops with a bright lip and a blue shadow at their base.
    vec2 uv=(field+vec2(0.,.16*uWash*(1.-abs(nShop.y))))*13.;
    vec3 hash=fract(floor(uv).xyx*.1031);
    hash+=dot(hash,hash.yzx+33.33);
    vec2 offset=fract((hash.xx+hash.yz)*hash.zy);
    vec2 cell=fract(uv)-.5-.34*(offset-.5);
    float r=length(cell);
    float aa=min(.12,fwidth(r)+.014);
    float rim=1.-smoothstep(.016,.055+aa,abs(r-.31));
    float dotLight=1.-smoothstep(.035,.085+aa,length(cell-vec2(-.105,.136)));
    float flow=sin(6.3*field.x+2.7*sin(4.2*field.y+uWash))*
      cos(5.2*field.y+1.65*field.x+1.5*sin(4.1*field.x));
    float density=lather*(.53+.28*beads+.067*drip+.12*offset.x+.52*flow);
    float soap=smoothstep(.16,.74,density);
    float lip=smoothstep(.07,.28,density)-smoothstep(.29,.55,density);
    vec3 suds=mix(vec3(.31,.56,.71),vec3(1.08,1.33,1.48),clamp(.33+.34*nShop.y+.39*beads,0.,1.));
    suds+=rim*.25+dotLight*.53+lip*.36;
    float sheen=pow(1.-abs(clamp(normal.z,-1.,1.)),2.);
    outgoingLight+=vec3(.19,.47,.59)*(wet*(.4*sheen+.42*dotLight*offset.y)+rinse*(.22+.43*rim));
    outgoingLight=mix(outgoingLight,suds,clamp(soap*.87+lip*.41,0.,.965));
  }
`

// Powder accumulates in object space, so flakes rotate with the rubber.
// Average out the grains in distant views to avoid scintillation in motion.
const powderShader=`
  uniform float uSnow;
  float packGrain(vec2 cell){
    vec3 n=fract(floor(cell).xyx*.1031);
    n+=dot(n,n.yzx+33.33);
    return fract((n.x+n.y)*n.z);
  }
  vec3 snowCoat(vec3 light, vec3 p, float weight, float rate, float up){
    vec2 uv=vec2(p.x+.73*p.z,p.y-.52*p.z);
    float pixel=max(length(dFdx(uv)),length(dFdy(uv)));
    float grains=mix(packGrain(uv*122.),.5,smoothstep(.003,.016,pixel));
    float clump=mix(packGrain(uv*23.),.5,smoothstep(.018,.067,pixel));
    float load=weight*(1.-exp(-rate*uSnow));
    float mask=smoothstep(.14,.78,load+.63*(clump-.5)+.36*(grains-.5));
    float coverage=min(.88,load*.32+mask*.57*smoothstep(0.,.17,load));
    float shade=.55+.21*up+.13*grains+.11*clump;
    vec3 frost=mix(vec3(.29,.43,.61),vec3(.95,.985,1.),shade);
    return mix(light,frost*(.72+.24*up),coverage);
  }`

function snowRunningGear(car){
  const m=car.materials
  // Trim is batched with discs and the cabin in race quality. Mark only
  // the rolling band, leaving the rim, brake rotor and spare tyre clean.
  const rubber=new Set([m.Caucho,m.Rotulo,m.RoadTrim||m.Grafito].filter(Boolean))
  const mark=(node,radius,knobby)=>{
    if(!node.isMesh||!rubber.has(node.material))return
    const g=node.geometry,p=g.attributes.position,band=new Uint8Array(p.count)
    if(radius)for(let i=0;i<p.count;i++){
      const radial=Math.hypot(p.getY(i),p.getZ(i))/radius
      // The contact faces shed snow first. Leave it packed between lugs.
      const recess=knobby?1-.93*T.MathUtils.smoothstep(radial,.936,.976):.68
      band[i]=Math.round(255*recess*T.MathUtils.smoothstep(radial,.77,.963))
    }
    else if(node.material===m.RoadTrim||node.name==='Carroceria · Grafito')
      for(let i=0;i<p.count;i++)band[i]=Math.round(101*(1-T.MathUtils.smoothstep(p.getY(i),.18,.55)))
    g.setAttribute('snowBand',new T.BufferAttribute(band,1,true))
  }
  car.body.traverse(o=>mark(o,0))
  car.markSnowTyres=()=>{
    const blocks=car.kit.tires===3||!car.kit.tires&&(car.opt.raid||car.opt.id==='raptor')
    for(const {spin,radius} of car.wheels)spin.traverse(o=>mark(o,radius,blocks))
  }
  car.markSnowTyres()
  for(const mat of [...rubber,m.Bastidor].filter(Boolean)){
    const chassis=mat===m.Bastidor
    const before=mat.onBeforeCompile,cache=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>cache+(chassis?'-powder-frame':'-powder-tyre')
    mat.onBeforeCompile=function(shader,renderer){
      before.call(this,shader,renderer)
      shader.uniforms.uSnow=car.powder
      shader.vertexShader=(chassis?'':'attribute float snowBand;\n')+'varying vec4 vPack;\n'+
        shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n vPack=vec4(position,'+(chassis?'.84':'snowBand')+');')
      shader.fragmentShader='varying vec4 vPack;\n'+powderShader+'\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
          if(uSnow>0.){
            float top=inverseTransformDirection(normal,viewMatrix).y;
            outgoingLight=snowCoat(outgoingLight,vPack.xyz,vPack.w,${chassis?'7.':'12.'},top);
          }
          #include <opaque_fragment>`)
    }
  }
}

// Apply on the painted panels before dust, snow and foam. View-dependent
// pigment follows the real surface normal. Stickers stay in local metres.
function specialFinish(coat,sticker){
  const pigment=[
    '',
    `float f=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
    vec3 pearl=mix(vec3(.015,.74,.66),vec3(.76,.035,.92),smoothstep(.06,.68,f));
    float sheen=.035+.205*smoothstep(.13,.74,f);
    outgoingLight=outgoingLight*(1.-.48*sheen)+pearl*sheen;`,
    `vec2 weave=vec2(vCar.x+.64*vCar.z,vCar.y+.76*vCar.z-.28*vCar.x)*22.;
    float fade=1.-smoothstep(.46,1.15,max(fwidth(weave.x),fwidth(weave.y)));
    vec2 cell=fract(weave)-.5;
    float warp=step(2.,mod(dot(floor(weave),vec2(1.)),4.));
    float thread=mix(cell.x,cell.y,warp);
    float strand=1.-4.*thread*thread;
    float fibre=.80+fade*(.36*(strand-.66)+.27*(warp-.5));
    outgoingLight=outgoingLight*fibre+vec3(.022,.025,.032)*fade*warp*strand;`,
    `float facing=dot(normal,normalize(vViewPosition));
    float f=1.-clamp(abs(facing),0.,1.);
    float phase=13.*facing+8.*vCar.y+4.*vCar.z;
    vec3 spectrum=.5+.5*cos(phase+vec3(0.,2.094,4.189));
    outgoingLight+=spectrum*spectrum*(.096+.046*f);`,
    '',
    `vec3 reflected=reflect(-normalize(vViewPosition),normal);
    float line=abs(reflected.y+.24*reflected.x-.46);
    outgoingLight+=vec3(.62,.79,1.)*(.46*(1.-smoothstep(.012,.036,line))+.22*(1.-smoothstep(.04,.22,line)));`,
    `vec3 halfRay=normalize(vViewPosition);
    float face=clamp(abs(dot(normal,halfRay)),0.,1.);
    vec3 grain=floor(vCar*105.);
    float flakes=fract(52.982*fract(dot(grain,vec3(.06711,.00583,.0217))));
    float glint=smoothstep(.945,1.,flakes)*(1.-smoothstep(.85,2.,length(fwidth(vCar))*105.));
    float lobe=pow(max(0.,dot(reflect(-halfRay,normal),normalize(vec3(-.25,.78,.56)))),8.);
    outgoingLight=outgoingLight*(.68+.54*face)+mix(diffuseColor.rgb,vec3(.9,.95,1.),.52)*
      (.48*lobe+.36*pow(1.-face,2.)+glint*(.08+.54*lobe));`
  ][coat]||''
  const mark=[
    '',
    'float d=p.x+1.24*p.y; mask=step(abs(d-.128*sign(p.y)),.13)*step(abs(p.y),.24);',
    'float d=abs(p.x+.34*p.y); mask=step(.045,d)*step(d,.15)*step(abs(p.y),.31);',
    'mask=step(abs(p.x),.405)*step(abs(p.y),.162)*mod(dot(floor(p/.081),vec2(1.)),2.);'
  ][sticker]
  const finish=pigment?`
    {
    vec3 uncoated=outgoingLight;
    ${pigment}
    outgoingLight=mix(outgoingLight,uncoated,.97*wear);
    }`:pigment
  return finish+(mark?`
    if(abs(vCar.x)>.53){
      vec2 p=vec2(vCar.z*sign(vCar.x),vCar.y-uBodyH*.407);
      float mask=0.;
      ${mark}
      outgoingLight=mix(outgoingLight,vec3(.91,.935,.96),.93*mask);
    }`:'')
}

export function applyCarStyle(car,{garage=false,style=animeDefaults,weathering=true}={}){
  const cel=style.cel,rim=style.anime&&!garage
  if(!cel&&!rim)return
  const {materials:m}=car
  car.powder={value:0}
  if(weathering)snowRunningGear(car)
  const angle=T.MathUtils.degToRad(animeDefaults.rimTurn)
  const uniforms={
    uFineDust:car.fineDust={value:0},
    uBodyH:{value:car.opt.h},uDust:{value:0},uSnow:car.powder,
    uCel:{value:new T.Vector3(animeDefaults.celStrength*.01*(garage?1:.72),animeDefaults.vertical*.01,animeDefaults.bands)},
    uRimAxis:{value:new T.Vector2(Math.cos(angle),Math.sin(angle))},
    uRimCold:{value:new T.Color(animeDefaults.rimBlue)},uRimWarm:{value:new T.Color(animeDefaults.rimPink)}
  }
  if(rim)car.skyRim=uniforms.uRimWarm
  if(garage){
    uniforms.uFresh=car.fresh={value:0}
    uniforms.uWash=car.washTime={value:0}
    uniforms.uWashBasis=car.washBasis={value:new T.Matrix4()}
  }
  for(const mat of new Set([m.Esmalte,m.Franjas,m.Contraste,m.Bermellon,m.Marfil,m.Cristal])){
    const before=mat.onBeforeCompile,cache=mat.customProgramCacheKey(),glass=mat===m.Cristal
    mat.userData.carAnime=true
    const frost=weathering&&!glass
    const paint=mat===m.Esmalte&&!car.art
    const coat=paint&&car.kit?.lacquer||0,sticker=paint&&car.kit?.sticker||0
    if(coat===4){mat.roughness=.91;mat.metalness=.025;if(mat.isMeshPhysicalMaterial)mat.clearcoat=.025}
    if(coat===5||coat===6){
      mat.roughness=coat===5?.15:.29
      mat.metalness=coat===5?.08:.68
      if(mat.isMeshPhysicalMaterial)mat.clearcoatRoughness=coat===5?.09:.18
    }else if(coat&&coat!==4){mat.roughness=.23;mat.metalness=.41}
    mat.customProgramCacheKey=()=>cache+'-car-'+styleName({cel,anime:rim})+(glass?'-glass':'')+(garage?'-bay':'')+(frost?'-winter':'')+'-paint-'+coat+'-'+sticker
    mat.onBeforeCompile=function(shader,renderer){
      before.call(this,shader,renderer)
      Object.assign(shader.uniforms,uniforms)
      // The game batches its panels in the chassis's local coordinate frame.
      shader.vertexShader='varying vec3 vCar;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vCar=position;')
      if(garage){
        shader.vertexShader='uniform mat4 uWashBasis; varying vec3 vWash;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>','#include <begin_vertex>\n vWash=(uWashBasis*modelMatrix*vec4(position,1.)).xyz;')
      }
      // Dirt dulls the existing lacquer. Clean paint uses the exact finish
      // already on the vehicle, without overwriting any material properties.
      if(!glass)shader.fragmentShader=shader.fragmentShader
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          float wear=${frost?'min(1.,uDust+uSnow+uFineDust)':'uDust'};
          roughnessFactor=mix(roughnessFactor,max(roughnessFactor,.86),.86*wear);`)
        .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
          metalnessFactor*=1.-.94*wear;`)
        .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
          #ifdef USE_CLEARCOAT
            material.clearcoat*=1.-.91*wear;
          #endif`)
      shader.fragmentShader=`
        varying vec3 vCar;
        uniform vec3 uCel, uRimWarm, uRimCold;
        uniform vec2 uRimAxis;
        uniform float uBodyH,uDust,uFineDust;
        ${frost?powderShader:''}
        ${garage?'uniform float uWash,uFresh; varying vec3 vWash;':''}
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        {
          const float uCrack=0., uDamage=0.;
          vec3 nShop=inverseTransformDirection(normal, viewMatrix);
          ${cel?celLayer(glass,coat,glass?'0.':'wear'):''}
          ${specialFinish(coat,sticker)}
          ${frost?fineFilm:''}
          ${glass?'':dustLayer}
          ${frost?`if(uSnow>0.){
            float h=vCar.y/max(uBodyH,.1);
            float crust=1.-smoothstep(.10,.45,h);
            float splatter=(1.-smoothstep(.22,.60,h))*smoothstep(.67,.94,packGrain(vCar.xz*37.+vCar.y*17.));
            outgoingLight=snowCoat(outgoingLight,vCar,.81*crust+.23*splatter,4.3,nShop.y);
          }`:''}
          ${garage&&!glass?washLayer+washGlint:''}
          ${rim?trackRim:''}
        }
        #include <opaque_fragment>`)
      // coatPane shades the glazing at opaque_fragment. Leave its tint intact
      // and put a thinner layer of suds on top, before tone mapping.
      if(garage&&glass)shader.fragmentShader=shader.fragmentShader.replace(
        '#include <tonemapping_fragment>',`
        if(uWash>0.){
          vec3 nShop=inverseTransformDirection(normal,viewMatrix);
          vec3 pane=gl_FragColor.rgb;
          ${washLayer.replaceAll('outgoingLight','pane')}
          gl_FragColor.rgb=mix(gl_FragColor.rgb,pane,.47);
        }
        #include <tonemapping_fragment>`)
    }
  }
  return uniforms.uDust
}
