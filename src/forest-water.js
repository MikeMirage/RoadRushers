import * as T from 'three';

// Flat water needs a view-dependent reflection, but not a second forest
// render. Project through two heights in a small top-down canopy atlas.
// Its two channels come from the actual tree instances, once per stage.
function canopy(c,root,u){
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  for(const p of c.samples){
    x0=Math.min(x0,p.x);z0=Math.min(z0,p.z);
    x1=Math.max(x1,p.x);z1=Math.max(z1,p.z);
  }
  x0-=48;z0-=48;x1+=48;z1+=48;
  const s=Math.min(1.5,1536/Math.max(x1-x0,z1-z0));
  const w=Math.ceil((x1-x0)*s),h=Math.ceil((z1-z0)*s);
  const pixels=new Uint8Array(w*h*2);
  for(const mesh of root.children){
    if(!mesh.isInstancedMesh||!['skog-spruce','skog-birch','fuji-cedar','fuji-crown','mata-palm','mata-canopy'].includes(mesh.name))continue;
    const a=mesh.instanceMatrix.array;
    for(let j=0;j<mesh.count*16;j+=16){
      const x=(a[j+12]-x0)*s,z=(a[j+14]-z0)*s;
      const r=T.MathUtils.clamp(Math.hypot(a[j],a[j+2])*1.82,1,3.5)*s;
      const top=T.MathUtils.smoothstep(a[j+5],.78,1.65);
      for(let l=Math.max(0,Math.floor(z-r));l<=Math.min(h-1,z+r);l++){
        for(let i=Math.max(0,Math.floor(x-r));i<=Math.min(w-1,x+r);i++){
          const k=2*(l*w+i),d=1-((i+.5-x)**2+(l+.5-z)**2)/(r*r);
          if(d<=0)continue;
          pixels[k]=Math.max(pixels[k],Math.min(255,d*390));
          pixels[k+1]=Math.max(pixels[k+1],Math.min(255,d*300)*top);
        }
      }
    }
  }
  const tex=new T.DataTexture(pixels,w,h,T.RGFormat);
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.unpackAlignment=1;tex.needsUpdate=true;
  u.skBounds={value:new T.Vector4(x0,z0,s/w,s/h)};
  u.skTrees={value:tex};
  return tex;
}

const slots=20;
export const poolUniforms=`
  uniform vec4 skBounds,skWake[${slots}],skRear[2];
  uniform sampler2D skTrees;
  uniform float skMoving;
  uniform vec2 skogCar,skHeading;
  float trees(vec2 p,float top){
    vec2 f=textureLod(skTrees,(p-skBounds.xy)*skBounds.zw,0.).rg;
    return mix(f.r,f.g,top);
  }
`;

export const poolShape=`
  float n=floor(m/13.);
  float tilt=sin(n*1.71),side=cos(n*2.77);
  float dz=m-13.*n-6.5+.55*tilt;
  float du=dx-3.52*sin(n*2.17)+dz*.29*tilt+.17*sin(dz*1.36+n);
  float dv=dz*(.57+.17*side)+.12*cos(3.*du+n);
  float fill=mix(.34,.92,mud)+.53*sin(n*4.1)+mist*mix(1.,1.06,mud);
  float bowl=fill-length(vec2(du*(1.08+.27*tilt),dv));
  float rutEnd=.61*fill-.18-length(vec2((du-.91*side)*1.68,.43*(dz-1.54*tilt)));
  float borderNoise=.47*mid.y+.19*chip.z+.06*fine.x;
  float basinEdge=max(bowl,rutEnd)-max(0.,abs(m-13.*n-6.5)-5.1)*1.4+borderNoise;
  float shoreMask=(1.-smoothstep(-.45,.25,e))*openSky;
  float pool=smoothstep(-.066,.052,basinEdge)*shoreMask;
  // Gravel and soil darken beyond the waterline, especially in the ruts.
  float damp=smoothstep(-.52,.04,basinEdge+.22*large.x)*shoreMask;
  bedColor*=1.-.35*damp;
`;

// Injected after direct lighting. Only pool pixels pay for the reflected
// canopy and the local train of wave fronts. Positions stay in world metres.
export const poolLight=`
  vec3 skEye=normalize(cameraPosition-vSkog);
  float curve=pow(1.-clamp(skEye.y,0.,1.),3.);
  float shade=clamp(.54+large.b+.35*mid.g,0.,1.);
  float light=clamp(.37+length(reflectedLight.directDiffuse)*1.25,.42,1.);
  vec3 overcast=vec3(.34,.49,.68)*(.95-.34*skogRain)+vec3(.12,.071,.02)*(1.-skogRain);
  outgoingLight+=overcast*light*(.024+.23*curve)*mist*(.48+.71*shade+.25*polish);
  if(pool>.001){
    vec2 point=vSkog.xz;
    vec2 bend=.009*mid.rg+.006*chip.gb;
    float glimmer=0.,foam=0.;
    vec2 cell=mat2(.87,.49,-.49,.87)*point*1.17;
    vec4 seed=textureLod(skogGrain,(floor(cell)+.5)/256.,0.);
    vec2 delta=fract(cell)-.5-.38*(seed.xy-.5);
    float d=length(delta),t=fract(skogTime*(1.54+.58*seed.w)+seed.z);
    float gap=d-t*(.147+.15*seed.y);
    float rainPulse=skogRain*seed.w*(1.-t)*smoothstep(0.,.08,t)*exp(-650.*gap*gap);
    bend+=delta/max(.02,d)*(.053*rainPulse*sin(83.*gap));
    glimmer+=rainPulse*(1.-smoothstep(.0,.026,abs(gap)));
    if(skMoving>.5){
      for(int i=0;i<${slots};i++){
        vec4 hit=skWake[i];
        float age=skogTime-hit.z;
        if(age<0.||age>.96)continue;
        vec2 r=point-hit.xy;
        float dist=length(r);
        float front=dist+.097*mid.g+.055*chip.b-(.115+age*(2.6+.94*hit.w));
        float amp=hit.w*(1.-age)*(1.-smoothstep(.16,.65,abs(front)));
        bend+=r/max(.08,dist)*(.057*amp*sin(front*27.));
        glimmer+=amp*(.32+.41*mid.b)*(1.-smoothstep(.02,.13,abs(front)));
        foam+=hit.w*(1.-smoothstep(.04,.59,age))*(1.-smoothstep(.06,.56+age,dist+.31*chip.x));
      }
    }
    vec3 N=inverseTransformDirection(normal,viewMatrix);
    vec3 ray=reflect(-skEye,normalize(mix(vec3(0.,1.,0.),N,.57)+vec3(bend.x,0.,bend.y)));
    vec2 slope=ray.xz/max(.32,ray.y);
    float branches=trees(point+slope*5.4,0.);
    float tops=trees(point+slope*10.3,1.);
    float leaves=.53*mid.w+.18*chip.r+.09*fine.b;
    shade=smoothstep(.11,.89,max(branches,tops)+leaves);
    float fresnel=.285+.58*pow(1.-clamp(dot(skEye,N),0.,1.),2.);
    vec2 clouds=textureLod(skogGrain,(point*.112+slope*2.5+skogTime*.051)/256.,0.).rg;
    vec3 open=overcast*(.52+.81*clouds.r+.24*clouds.g+.19*ray.y);
    open+=vec3(.13,.12,.085)*smoothstep(.58,.83,clouds.g+.085*mid.x);
    vec3 mirror=mix(open,vec3(.018,.042,.057)+.05*large.g,shade);
    // The puddle obscures the sky beneath the chassis. Both the wet film
    // and standing water use the same pair of reflected lamps below.
    vec2 rel=point+.83*slope-skogCar;
    vec2 axis=vec2(dot(rel,vec2(skHeading.y,-skHeading.x)),dot(rel,skHeading));
    float body=length(axis*vec2(1.22,.58));
    mirror*=1.-.88*(1.-smoothstep(.73,1.22,body));
    mirror*=.65+.35*light;
    float depth=smoothstep(.0,.49,basinEdge);
    float lip=1.-smoothstep(.018,.097,abs(basinEdge));
    vec3 water=mix(outgoingLight*.72,mirror,min(.94,fresnel+.22*depth-.09*mud));
    water+=vec3(.64,.79,.91)*(.23*glimmer+min(.45,foam*.35)*(.85+chip.r)+lip*(.095+.17*mid.g));
    outgoingLight=mix(outgoingLight,water,pool);
  }
  // Project the two virtual images onto the local road plane. Clamp
  // grazing views in metres so a crest cannot stretch them to infinity.
  float skFilm=max(pool,mist*mist);
  vec2 skGap=vSkog.xz-skRear[0].xz;
  if(skRear[0].w>0. && skFilm>.001 && dot(skGap,skGap)<16.){
    vec3 nRoad=inverseTransformDirection(normal,viewMatrix);
    float elevation=dot(skEye,nRoad);
    vec3 along=skEye-elevation*nRoad;
    float grazing=length(along);
    along/=max(.001,grazing);
    vec3 across=cross(nRoad,along);
    float facing=smoothstep(.04,.57,-dot(skHeading,along.xz));
    float speckle=clamp(.65+.65*chip.r+.43*mid.b+.39*bands.y+.29*fine.g,.05,1.);
    float shine=0.;
    for(int i=0;i<2;i++){
      vec3 delta=skRear[i].xyz-vSkog;
      float height=dot(nRoad,delta);
      float centre=clamp(height*grazing/max(.27,elevation),.08,.84);
      float x=dot(delta,across)+.12*mid.r+.046*chip.b;
      float z=dot(delta,along)+centre+.14*chip.g;
      // The last glint dies before 1.6 m even at a very low camera angle.
      float fade=1.-smoothstep(.9,2.56,dot(delta,delta));
      float shape=exp(-x*x*mix(22.,44.,pool)-z*z*(3.3+2.4*elevation));
      shine+=skRear[i].w*shape*fade*smoothstep(.04,.27,height);
    }
    outgoingLight+=vec3(1.,.026,.009)*shine*facing*skFilm*speckle*
      smoothstep(.05,.4,grazing)*smoothstep(.0,.16,elevation);
  }
`;

// One small instanced mesh for all tyre plumes. A thin broken sheet peels
// outwards, curls over and disintegrates into the ballistic particle spray.
function sheets(u,map){
  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1,12,5));
  geo.instanceCount=slots;
  const origins=new T.InstancedBufferAttribute(new Float32Array(slots*4),4).setUsage(T.DynamicDrawUsage);
  const kicks=new T.InstancedBufferAttribute(new Float32Array(slots*4),4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('start',origins);geo.setAttribute('push',kicks);
  const mat=new T.ShaderMaterial({uniforms:{clock:u.skogTime,noiseMap:{value:map}},
    transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      uniform float clock;
      attribute vec4 start,push;
      varying vec4 spray;
      void main(){
        float t=clock-start.w;
        if(t<0.||t>.36||push.z==0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        float a=uv.x*2.-1.,v=uv.y,f=abs(push.z);
        vec2 outwards=vec2(push.y,-push.x)*sign(push.z);
        float arc=(1.-a*a*.58)*(.84+.16*sin(a*16.+start.w*29.));
        float travel=.04+f*t*(5.7+5.1*v);
        vec3 p=start.xyz;
        p.xz+=outwards*travel*(1.-a*a*.36)+push.xy*(t*push.w*.29+a*(.09+.58*travel));
        p.y+=v*arc*(.08+t*(1.4+5.3*f))-6.9*t*t+.034;
        spray=vec4(uv,t,f);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D noiseMap;
      varying vec4 spray;
      void main(){
        vec2 uv=spray.xy;float age=spray.z;
        vec2 foam=texture2D(noiseMap,vec2(uv.x*.103,uv.y*.041-age*.15)).rg;
        float edge=1.-smoothstep(.19,.49,abs(uv.x-.5));
        float sheet=smoothstep(.06,.33,uv.y)*(1.-smoothstep(.59,1.,uv.y-.31*(foam.x-.5)));
        float fade=(1.-smoothstep(.055,.35,age))*smoothstep(0.,.032,age);
        float opacity=fade*edge*sheet*spray.w*(.18+.64*foam.y);
        gl_FragColor=vec4(mix(vec3(.35,.59,.73),vec3(.92,.98,1.),foam.x),opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const mesh=new T.Mesh(geo,mat);
  mesh.frustumCulled=false;mesh.visible=false;mesh.name='skog-spray';
  return {mesh,origins,kicks};
}

export function attachWater(c,root,u,material,map){
  const atlas=canopy(c,root,u);
  material.addEventListener('dispose',()=>atlas.dispose());
  const wake=Array.from({length:slots},()=>new T.Vector4(0,0,-10,0));
  u.skWake={value:wake};
  u.skMoving={value:0};
  u.skHeading={value:new T.Vector2(0,1)};
  const lamps=[new T.Vector4(0,0,0,0),new T.Vector4(0,0,0,0)];
  u.skRear={value:lamps};
  const {mesh,origins,kicks}=sheets(u,map);
  root.add(mesh);
  let index=0,clock=-10,latest=-10,enabled=false;
  function clear(){
    for(const p of lamps)p.w=0;
    for(const p of wake)p.z=-10;
    kicks.array.fill(0);kicks.needsUpdate=true;
    latest=-10;mesh.visible=false;u.skMoving.value=0;
  }
  const at=root.userData.rallyAt;
  at.wetLamps=lamps;
  at.clearWater=clear;
  at.waterFrame=(time,fx,heading=0)=>{
    u.skHeading.value.set(Math.sin(heading),Math.cos(heading));
    if((!fx&&enabled)||time<clock||time>clock+1)clear();
    clock=time;enabled=fx;
    mesh.visible=fx&&time-latest<.36;
    u.skMoving.value=fx&&time-latest<.96?1:0;
  };
  at.kick=(p,fx,fz,side,power,speed,elapsed)=>{
    if(!enabled)return;
    const i=index++%slots,t=clock-elapsed;
    wake[i].set(p.x,p.z,t,power);
    origins.setXYZW(i,p.x,p.y,p.z,t);
    kicks.setXYZW(i,fx,fz,side*power,speed);
    origins.needsUpdate=kicks.needsUpdate=true;
    latest=clock;mesh.visible=true;u.skMoving.value=1;
  };
}
