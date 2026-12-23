import * as T from 'three'

// Separate circuits share the headlamp material and draw budget. UV bands
// survive batching in the race car and leave the rally pod band untouched.
const lampBands={low:6,high:8,fog:10,marker:12,fixed:14}
export function lightsRoad(car,o){
  if(car.opt.covers&&o.userData.projector&&car.flaps[0].rotation.x>-.51)return false
  switch(o.userData.circuit){
    case 'high':return !!car.beamModes.value.x
    case 'fog':return !!car.beamModes.value.y
    case 'marker':return false
    case 'fixed':return car.beamModes.value.z<.6
    default:return true
  }
}

// Shared by the close-up camera, the workshop and the road material batches.
// xy are a moving reflection card, z the day/night blend, w the glass finish.
export function installOptics(car){
  const settings=car.reflection={value:new T.Vector4(0,0,0,1)}
  const {opt,lights,materials:{Faros:lamp}}=car
  const split=opt.poster&&opt.popup&&!opt.covers
  if(split)car.beamModes={value:new T.Vector3(0,0,1)}
  const round=opt.id==='enduro'||opt.id==='aichi'||opt.sculpted||opt.street||opt.homologation||opt.id==='miura'||opt.id==='velo'||opt.id==='stratos'
  for(const {o,s,amplitude} of lights){
    // The GT and the Spec-R keep the lens's continuous local UVs.
    if((opt.id==='c7-sport'||opt.id==='s15'||opt.id==='c992'||opt.id==='miura')&&amplitude===1)continue
    if(o.userData.roundAperture)continue
    const g=o.geometry,{uv,position:p}=g.attributes
    // Parameterise the circular glass before merging. A world-space box
    // would move the bright spot up the glass on a steeply raked wing.
    if(o.userData.runningStrip){
      // Preserve a continuous luminous ribbon along the swept reflector.
      // A projector would otherwise collapse every arc to a single point.
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i),16+uv.getY(i))
      continue
    }
    if(o.userData.projector&&opt.id==='p1'){
      // Keep the rectangular optical gate, including its flat horizontal cutoff.
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i),uv.getY(i)+(amplitude===1?0:2))
      continue
    }
    if(o.userData.projector){
      for(let i=0;i<uv.count;i++){
        const a=uv.getX(i)*2-1,b=uv.getY(i)*2-1
        uv.setXY(i,.5+.5*s*a*Math.sqrt(1-.5*b*b),.5+.5*b*Math.sqrt(1-.5*a*a)+(amplitude===1?0:2))
      }
      continue
    }
    // A fitted pod is a cylinder along local Y, even on a flat-lens car.
    // Keep its XZ face in its own UV band through the race mesh merge.
    const cylinder=g.type==='CylinderGeometry'
    const special=lampBands[o.userData.circuit]
    const band=special??(cylinder&&opt.shell?4:amplitude===1?0:cylinder?4:2)
    g.computeBoundingBox()
    const {min:a,max:b}=g.boundingBox
    // Store a normalised projector aperture before geometry batching. Roof
    // spots share the lamp material, but occupy a separate strip in V.
    for(let i=0;i<p.count;i++){
      const u=(p.getX(i)-a.x)/(b.x-a.x)
      const v=cylinder?(b.z-p.getZ(i))/(b.z-a.z):(p.getY(i)-a.y)/(b.y-a.y)
      // The rear cap is smaller in UV space so side faces retain area.
      const depth=cylinder?(p.getY(i)-a.y)/(b.y-a.y):(p.getZ(i)-a.z)/(b.z-a.z)
      const scale=!special&&(cylinder||amplitude<1)?.92+.08*depth:1
      uv.setXY(i,.5+(s<0?.5-u:u-.5)*scale,.5+(v-.5)*scale+band)
    }
  }
  lamp.roughness=.16
  lamp.customProgramCacheKey=()=> 'prl-projector-'+opt.id
  lamp.onBeforeCompile=shader=>{
    shader.uniforms.uOptics=settings
    if(split)shader.uniforms.uBeamModes=car.beamModes
    shader.vertexShader='varying vec2 vBulb;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvBulb=uv;')
    shader.fragmentShader=(split?'uniform vec3 uBeamModes;':'')+'varying vec2 vBulb;uniform vec4 uOptics;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      bool spot=vBulb.y>1.5;
      bool pod=vBulb.y>3.5;
      vec2 aperture=vec2(vBulb.x,vBulb.y-(pod?4.:spot?2.:0.))*2.-1.;
      vec2 pupil=aperture;
      vec3 eyeDir=normalize(vViewPosition);
      float accent=0.,strip=0.;
      float housing;
      if(pod){
        housing=length(aperture);
        pupil=aperture*1.08;
        accent=1.-smoothstep(.018,.055,abs(housing-.913));
        strip=(.6+.4*cos(35.*aperture.x))*(1.-smoothstep(.62,.85,housing));
      }else{
      ${round?`
        housing=length(aperture);
        // Turned chrome retainer and a concentric, fluted reflector.
        pupil*=${opt.homologation?'1.36':'1.17'};
        accent=1.-smoothstep(.012,.047,abs(housing-.936));
        strip=(.5+.5*cos(49.*aperture.x))*(1.-smoothstep(.64,.87,housing));
      `:opt.id==='c992'?`
        // Same square-to-disc projection as the lens. The four DRL elements
        // keep a constant distance to the central reflector at every angle.
        vec2 disk=aperture*sqrt(max(vec2(0.),1.-.5*aperture.yx*aperture.yx));
        housing=length(disk);
        pupil=(disk-vec2(0.,.011))*2.53;
        float square=length(max(abs(abs(disk)-vec2(.412,.314))-vec2(.054,.021),vec2(0.)));
        float contour=1.-smoothstep(.009,.036,abs(housing-.884));
        accent=.65*(1.-smoothstep(.014,.056,square))+.84*contour;
        strip=.68*contour;
        totalEmissiveRadiance*=.26;
      `:opt.id==='s15'?`
        // Independently centred projector dishes in a rising almond.
        housing=max(abs(aperture.x),abs(aperture.y));
        float cx=aperture.x<-.24?-.55:aperture.x<.385?.069:.678;
        float scale=cx<-.24?1.36:cx>.385?1.52:1.15;
        pupil=vec2(3.88*(aperture.x-cx),aperture.y+.65*(aperture.x-cx))*scale;
        accent=(1.-smoothstep(.02,.11,abs(aperture.y+.801)))
          *(1.-smoothstep(.66,.9,abs(aperture.x)))*.48;
        strip=(1.-smoothstep(.04,.15,abs(aperture.y-.67)))*.64;
        totalEmissiveRadiance*=.53;
      `:opt.id==='c7-sport'?`
        // Compensate the swept lens so its projector stays circular in
        // three-quarter view. A single curved DRL follows the outer lip.
        vec2 optical=aperture+vec2(.075,.23);
        pupil=vec2(1.67*optical.x+1.61*optical.y,2.57*optical.y);
        housing=max(abs(aperture.x),abs(aperture.y));
        float blade=length(max(vec2(aperture.x,-aperture.y)-vec2(.29,.38),0.));
        accent=(1.-smoothstep(.041,.134,abs(blade-.44)))
          *smoothstep(-.8,-.32,aperture.x)*(1.-smoothstep(.46,.94,aperture.y));
        strip=(1.-smoothstep(.032,.105,abs(aperture.x+.74)))*(1.-smoothstep(.2,.85,aperture.y));
        totalEmissiveRadiance*=.79;
      `:opt.id==='apex'?`
        aperture.y-=.14*aperture.x;
        pupil.y=aperture.y+.005;
        pupil.x=aperture.x*1.86+.12;
        pupil.x-=pupil.x>.10?.81:-.61;
        pupil*=1.32;
        housing=max(abs(aperture.x),abs(aperture.y));
        accent=(1.-smoothstep(.022,.086,abs(aperture.y-.613+.12*aperture.x)))
          *(1.-smoothstep(.73,.89,abs(aperture.x)));
        strip=1.-smoothstep(.02,.1,abs(aperture.y+.53+.12*aperture.x));
      `:`
        pupil.x*=spot?1.86:1.52;
        pupil.x=abs(pupil.x)-.72;
        pupil*=1.36;
        housing=max(abs(aperture.x),abs(aperture.y));
        accent=1.-smoothstep(.01,.087,abs(max(abs(aperture.x)*.96,abs(aperture.y))-.79));
        strip=smoothstep(.65,.74,aperture.x);
      `}
      }
      float apertureAA=min(.29,max(.022,fwidth(pupil.x)+fwidth(pupil.y)));
      float rho=length(pupil+.095*eyeDir.xy);
      float arc=1.-smoothstep(.037,.054+apertureAA,abs(rho-.756));
      float beam=1.-smoothstep(.16,.58+apertureAA,rho);
      float dish=(1.-smoothstep(.45,.7,rho))*(.47-.34*pupil.y);
      float spec=1.-smoothstep(.01,.14+apertureAA,abs(rho-.48+.18*pupil.y));
      vec3 bezel=vec3(.009,.016,.04)+vec3(.23,.32,.5)*(dish+spec*.37+arc*.43);
      float prism=dot(aperture,vec2(.32,.84))+dot(eyeDir,vec3(.5,.86,0.));
      vec3 glint=vec3(.54,.79,1.)*(1.-smoothstep(.07,.28,abs(prism-.36)));
      float edgeMask=1.-smoothstep(.84,1.02,housing);
      float glowEnergy=beam*2.65+arc*1.13+mix(.047,.22,dish)+strip*.31;
      vec3 led=totalEmissiveRadiance*glowEnergy*(pod?1.25:spot?.68:1.);
      vec3 surround=vec3(.015,.021,.044)+accent*vec3(.35,.48,.65);
      outgoingLight=mix(surround,bezel+led+glint*.32,edgeMask)
        +accent*(vec3(.46,.56,.73)+totalEmissiveRadiance*.88)
        +vec3(.26,.33,.52)*beam+.035*outgoingLight;
      ${opt.sculpted||opt.street?`
      if(vBulb.y>15.5){
        float edge=abs(vBulb.y-16.5);
        outgoingLight=vec3(.17,.237,.302)+totalEmissiveRadiance*(.87-.6*edge);
      }${opt.id==='p1'?`else if(!pod){
        vec2 uv=abs(aperture);
        float dist=max(uv.x,uv.y);
        float aa=min(.25,.42*fwidth(dist));
        float band=1.-smoothstep(.18,.48+aa,abs(aperture.y-.085));
        float edge=1.-smoothstep(.58,.89+aa,uv.x);
        float top=1.-smoothstep(.008,.085+aa,abs(aperture.y+.5+.11*eyeDir.y));
        float rail=1.-smoothstep(.008,.054+aa,abs(dist-.838));
        float lens=.5+.5*cos(uv.x*23.);
        vec3 internals=vec3(.007,.018,.046)+vec3(.15,.27,.43)*
          (.51*rail+.84*top+.12*lens+.48*(1.-dist)+.427*band*edge);
        outgoingLight=internals+totalEmissiveRadiance*(spot?.39:.78)*
          (.022+.94*band*edge+.096*rail);
      }`:`else if(!pod){
        float radial=${opt.id==='spyder'||opt.id==='zen'?'mix(length(aperture),max(abs(aperture.x),abs(aperture.y)),.74)':'length(aperture)'};
        float fade=min(.18,.22*fwidth(radial));
        float pupilMask=1.-smoothstep(.21,.61+fade,radial);
        float trim=1.-smoothstep(.026,.063+fade,abs(radial-.81));
        float fresnel=1.-smoothstep(.02,.13+fade,abs(.32*aperture.x+.86*aperture.y+.12*eyeDir.y-.31));
        float groove=1.-smoothstep(.02,.06+fade,abs(radial-.648));
        vec3 bowl=vec3(.017,.034,.075)+vec3(.17,.25,.35)*(.18+.54*(1.-radial)+trim+.31*groove);
        vec3 spark=vec3(.81,.92,1.)*(.33*fresnel+.51*spec*.3+.15*trim);
        vec3 flux=totalEmissiveRadiance*(spot?.63:.86)*(1.26*pupilMask+.14*trim+.033);
        outgoingLight=bowl+spark+flux;
      }`}`:''}
      ${opt.homologation?`
      if(!pod){
        float ring=1.-smoothstep(.021,.072,abs(housing-.793));
        outgoingLight=outgoingLight*(spot?.48:.7)+ring*vec3(.21,.28,.34);
      }`:''}
      ${opt.id==='c992'?`
      if(!spot){
        float card=abs(aperture.x-.24*aperture.y-.24*eyeDir.x-.17);
        float coat=(1.-smoothstep(.043,.176,card))*(1.-smoothstep(.72,.98,housing));
        outgoingLight=outgoingLight*.84+vec3(.097,.134,.188)*coat;
      }`:''}
      ${split?`
      if(vBulb.y>5.5){
        float band=2.*floor(vBulb.y*.5);
        vec2 xy=vec2(vBulb.x,vBulb.y-band)*2.-1.;
        bool roundLens=band<9.;
        bool parking=band==12.;
        float power=band==6.?${opt.dualFilament?'(1.+.67*uBeamModes.x)':'1.'}:band==8.?uBeamModes.x:band==10.?uBeamModes.y:
          parking?.068:1.-smoothstep(.37,.66,uBeamModes.z);
        float radius=roundLens?length(xy):max(abs(xy.x),abs(xy.y));
        float edge=1.-smoothstep(.87,1.02,radius);
        float aa=clamp(fwidth(xy.x)*15.,0.,1.);
        float flutes=(.5+.5*cos(xy.x*53.+xy.y*.5))*(1.-aa);
        vec2 axis=xy+.10*eyeDir.xy;
        float bowl=length(axis);
        float reflector=1.-smoothstep(.02,.12,abs(bowl-.68));
        float horizon=1.-smoothstep(.0,.10,abs(xy.y+.14-.16*eyeDir.y));
        float sky=smoothstep(-.08,.4,xy.y+.25*eyeDir.y);
        float shine=1.-smoothstep(.012,.18,abs(.61*xy.x+xy.y-.47+.21*eyeDir.x));
        vec3 base=mix(vec3(.15,.18,.23),vec3(.024,.043,.070),sky);
        base+=vec3(.85,.89,1.)*(.15*shine+.095*horizon+.05*flutes+.074*reflector);
        if(!roundLens)base=mix(vec3(.045,.05,.068),vec3(.25,.257,.28),.24+.39*flutes+.14*sky+.12*horizon);
        if(parking)base=mix(base,vec3(.63,.64,.62),.65);
        float spread=1.-smoothstep(.04,.94,bowl);
        vec3 flux=totalEmissiveRadiance*power*(.52+1.66*spread+.24*flutes+.23*reflector);
        outgoingLight=mix(vec3(.023,.03,.051),base+flux,edge)+.012*outgoingLight;
      }`:''}
      #include <opaque_fragment>`)
  }
}

// Filter the reflected sky with the chosen glass colour, leaving the
// narrow highlights neutral. Opacity still controls cabin visibility.
export function windowFilm(mat,car){
  const film=car.windowFilm??={value:0}
  const before=mat.onBeforeCompile,key=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>key+'-window-film'
  mat.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer)
    shader.uniforms.uWindowFilm=film
    shader.fragmentShader='uniform float uWindowFilm;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(uWindowFilm>0.){
        float reflection=dot(outgoingLight,vec3(.21,.72,.07));
        vec3 dye=diffuse;
        vec3 filtered=outgoingLight*(.21+.53*dye)+dye*(.18+.36*reflection);
        outgoingLight=mix(filtered,outgoingLight,.64*smoothstep(.42,1.3,reflection));
      }
      #include <opaque_fragment>`)
  }
}

export function coatPane(mat,car,cracks=false){
  const prev=mat.onBeforeCompile,cache=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>cache+'-laminated'
  mat.onBeforeCompile=function(shader,renderer){
    prev.call(this,shader,renderer)
    shader.uniforms.uOptics=car.reflection
    shader.vertexShader='varying vec3 vPanePosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvPanePosition=position;')
    shader.fragmentShader='varying vec3 vPanePosition; uniform vec4 uOptics;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      {
        vec3 V=normalize(vViewPosition);
        vec3 ray=inverseTransformDirection(reflect(-V,normal),viewMatrix);
        float grazing=pow(1.-clamp(abs(dot(V,normal)),0.,1.),3.);
        float height=vPanePosition.y;
        float x=ray.x*.61+ray.z*.42+.14*vPanePosition.x+.056*vPanePosition.z;
        float sky=ray.y+x*.16-.17*height;
        float night=uOptics.z;
        vec3 deep=mix(vec3(.012,.035,.083),vec3(.004,.008,.033),night);
        vec3 horizon=mix(vec3(.23,.465,.77),vec3(.041,.123,.255),night);
        vec3 coat=deep+diffuseColor.rgb*(.135-.075*night)
          +horizon*(.14+.57*smoothstep(-.36,.93,sky));
        float seam=x+.29*sky+uOptics.x;
        float aa=max(.005,fwidth(seam));
        float pillar=abs(fract(seam*2.6)-.5);
        float panes=1.-smoothstep(.39,.46+aa,pillar);
        float sweep=abs(fract(seam*.86+.13)-.5);
        float soft=1.-smoothstep(.01,.19+aa,sweep);
        float line=1.-smoothstep(.004,.014+aa,abs(sweep-.096));
        float lintel=1.-smoothstep(.016,.041+aa,abs(sky+.12*x-.51));
        vec3 ice=vec3(.61,.91,1.),hot=mix(vec3(.96,.73,.48),vec3(1.,.145,.26),night);
        vec3 ribbon=mix(ice,hot,smoothstep(-.35,.79,ray.x+uOptics.y*.53));
        float lineWeight=1.-smoothstep(.025,.105,aa);
        coat+=uOptics.w*(.12*sky*sky*horizon+grazing*.68*ice+
          ribbon*((.164*soft+.205*line*lineWeight)*(.44+.56*panes)+.24*lintel*lineWeight));
        coat*=.6+.47*smoothstep(.6,1.48,height);
        outgoingLight=mix(coat,outgoingLight,${cracks?'clamp(.085+.82*splinter,.0,1.)':'.09'});
      }
      #include <opaque_fragment>`)
  }
}
