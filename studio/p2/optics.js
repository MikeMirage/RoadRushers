import * as T from 'three'

// Shared by the close-up camera, the workshop and the road material batches.
// xy are a moving reflection card, z the day/night blend, w the glass finish.
export function installOptics(car){
  const settings=car.reflection={value:new T.Vector4(0,0,0,1)}
  const {opt,lights,materials:{Faros:lamp}}=car
  const round=opt.id==='velo'||opt.id==='stratos'
  for(const {o,s,amplitude} of lights){
    const g=o.geometry,{uv,position:p}=g.attributes
    g.computeBoundingBox()
    const {min:a,max:b}=g.boundingBox
    // Store a normalised projector aperture before geometry batching. Roof
    // spots share the lamp material, but occupy a separate strip in V.
    for(let i=0;i<p.count;i++){
      const u=(p.getX(i)-a.x)/(b.x-a.x)
      const v=round?(b.z-p.getZ(i))/(b.z-a.z):(p.getY(i)-a.y)/(b.y-a.y)
      // The rear cap is smaller in UV space so side faces retain area.
      const depth=round?(p.getY(i)-a.y)/(b.y-a.y):(p.getZ(i)-a.z)/(b.z-a.z)
      const scale=round||amplitude<1?.92+.08*depth:1
      uv.setXY(i,.5+(s<0?.5-u:u-.5)*scale,.5+(v-.5)*scale+(amplitude<1?2:0))
    }
  }
  lamp.roughness=.16
  lamp.customProgramCacheKey=()=> 'prl-projector-'+opt.id
  lamp.onBeforeCompile=shader=>{
    shader.uniforms.uOptics=settings
    shader.vertexShader='varying vec2 vBulb;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvBulb=uv;')
    shader.fragmentShader='varying vec2 vBulb;uniform vec4 uOptics;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      bool spot=vBulb.y>1.5;
      vec2 aperture=vec2(vBulb.x,vBulb.y-(spot?2.:0.))*2.-1.;
      vec2 pupil=aperture;
      vec3 eyeDir=normalize(vViewPosition);
      float accent=0.,strip=0.;
      ${round?`
        float housing=length(aperture);
        // Turned chrome retainer and a concentric, fluted reflector.
        pupil*=1.17;
        accent=1.-smoothstep(.012,.047,abs(housing-.936));
        strip=(.5+.5*cos(49.*aperture.x))*(1.-smoothstep(.64,.87,housing));
      `:opt.id==='apex'?`
        aperture.y-=.14*aperture.x;
        pupil.y=aperture.y+.005;
        pupil.x=aperture.x*1.86+.12;
        pupil.x-=pupil.x>.10?.81:-.61;
        pupil*=1.32;
        float housing=max(abs(aperture.x),abs(aperture.y));
        accent=(1.-smoothstep(.022,.086,abs(aperture.y-.613+.12*aperture.x)))
          *(1.-smoothstep(.73,.89,abs(aperture.x)));
        strip=1.-smoothstep(.02,.1,abs(aperture.y+.53+.12*aperture.x));
      `:`
        pupil.x*=spot?1.86:1.52;
        pupil.x=abs(pupil.x)-.72;
        pupil*=1.36;
        float housing=max(abs(aperture.x),abs(aperture.y));
        accent=1.-smoothstep(.01,.087,abs(max(abs(aperture.x)*.96,abs(aperture.y))-.79));
        strip=smoothstep(.65,.74,aperture.x);
      `}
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
      vec3 led=totalEmissiveRadiance*glowEnergy*(spot?.68:1.);
      vec3 surround=vec3(.015,.021,.044)+accent*vec3(.35,.48,.65);
      outgoingLight=mix(surround,bezel+led+glint*.32,edgeMask)
        +accent*(vec3(.46,.56,.73)+totalEmissiveRadiance*.88)
        +vec3(.26,.33,.52)*beam+.035*outgoingLight;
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
