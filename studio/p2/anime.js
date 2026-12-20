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

export const celLayer=isGlass=>`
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
        vec3 panels=diffuseColor.rgb*toonLight+vec3(.003,.004,.018)+skyColor*(broadBand*.18+cut*.67);
        ${isGlass?`
          float band=reflection.y+reflection.x*.29;
          vec3 tint=vec3(.015,.023,.088)+diffuseColor.rgb*.23;
          panels=tint+vec3(.050,.094,.209)*smoothstep(-.27,-.24,band)
            +vec3(.188,.164,.213)*smoothstep(.21,.24,band)
            +skyColor*(.45*broadBand+.46*cut);
          panels=mix(panels,outgoingLight,uCrack*.62);
        `:`
          panels+=pow(1.-abs(clamp(normal.z,-1.,1.)),4.)*vec3(.047,.046,.135);
          panels=mix(panels,outgoingLight,.21*uDust+.21*uDamage);
        `}
        outgoingLight=mix(outgoingLight,panels,uCel.x);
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

export function applyCarStyle(car,{garage=false,style=animeDefaults}={}){
  const cel=style.cel,rim=style.anime&&!garage
  if(!cel&&!rim)return
  const {materials:m}=car
  const angle=T.MathUtils.degToRad(animeDefaults.rimTurn)
  const uniforms={
    uBodyH:{value:car.opt.h},
    uCel:{value:new T.Vector3(animeDefaults.celStrength*.01*(garage?1:.72),animeDefaults.vertical*.01,animeDefaults.bands)},
    uRimAxis:{value:new T.Vector2(Math.cos(angle),Math.sin(angle))},
    uRimCold:{value:new T.Color(animeDefaults.rimBlue)},uRimWarm:{value:new T.Color(animeDefaults.rimPink)}
  }
  for(const mat of new Set([m.Esmalte,m.Franjas,m.Contraste,m.Bermellon,m.Marfil,m.Cristal])){
    const before=mat.onBeforeCompile,cache=mat.customProgramCacheKey(),glass=mat===m.Cristal
    mat.userData.carAnime=true
    mat.customProgramCacheKey=()=>cache+'-car-'+styleName({cel,anime:rim})+(glass?'-glass':'')
    mat.onBeforeCompile=function(shader,renderer){
      before.call(this,shader,renderer)
      Object.assign(shader.uniforms,uniforms)
      // The game batches its panels in the chassis's local coordinate frame.
      shader.vertexShader='varying vec3 vCar;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vCar=position;')
      shader.fragmentShader=`
        varying vec3 vCar;
        uniform vec3 uCel, uRimWarm, uRimCold;
        uniform vec2 uRimAxis;
        uniform float uBodyH;
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        {
          const float uCrack=0., uDust=0., uDamage=0.;
          vec3 nShop=inverseTransformDirection(normal, viewMatrix);
          ${cel?celLayer(glass):''}
          ${rim?trackRim:''}
        }
        #include <opaque_fragment>`)
    }
  }
}
