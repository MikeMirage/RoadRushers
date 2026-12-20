import * as T from 'three';
import {SEA} from './rally-water.js';

// The same moving curtain is sampled up in the sky and down in the
// reflections. World-space azimuth keeps both fixed through camera cuts.
const aurora=`
float star(vec2 p){
  vec2 i=floor(p);
  float k=fract(sin(dot(i,vec2(12.71,34.25)))*4831.74);
  return step(.969,k)*(1.-smoothstep(.012,.17,length(fract(p)-.5)))*k;
}
vec3 ribbons(vec3 ray,float t){
  float a=atan(ray.x,ray.z);
  float h=ray.y;
  float u=7.*a+.41*t;
  float y=h-.134-.071*sin(a*3.+.23*t)-.049*sin(u)-.011*sin(3.*u+.33*t);
  float pleats=.68+.22*sin(12.*u+.84*t+1.7*y)+.1*sin(u*47.+12.*y);
  float curtain=exp(-abs(y)*26.)*smoothstep(-.021,.017,y);
  float silk=exp(-abs(y-.04)*8.);
  vec3 green=vec3(.036,1.33,.58)*(.044*silk+curtain*pleats*.86);
  vec3 fringe=vec3(.233,.043,.436)*exp(-abs(y+.006)*98.);
  float back=h-.244-.038*sin(7.*a+.23*t)-.037*sin(16.*a-.38*t);
  return (green+fringe+vec3(.012,.21,.29)*exp(-abs(back)*43.)*pleats)*smoothstep(.004,.064,h);
}
`;

export function islandBed(id){
  const night=id==='aurora',sand=id==='arenas',valley=id==='valle',lava=id==='lava';
  return {
    id:'iceland-'+id,
    fragment:night?aurora:sand?'uniform float swashTime;':'',
    paint:`
      float scoria=clamp(.57+large.g+.31*mid.y+.19*chip.g,0.,1.);
      float exposed=smoothstep(-.22,1.67,e+.63*large.z);
      float chips=smoothstep(.16,.38,chip.g+.36*mid.r);
      float tyre=abs(abs(dx+.31*sin(m*.089)+.21*mid.y)-1.22);
      float trackGroove=1.-smoothstep(.055,.35,tyre+.16*bands.x);
      vec3 cinder=mix(vec3(.035,.034,.046),vec3(.133,.147,.148),scoria);
      cinder*=.92+.47*chip.x+.16*fine.y+.21*mid.x+.47*chips;
      vec3 tarmac=vec3(.105,.112,.126)*marks*(1.-.19*polish-.26*mist);
      vec3 aggregate=vec3(.181,.168,.158)*marks*(.77+.43*chip.z+.24*chips-.28*trackGroove);
      float stripe=(1.-gritRoad)*(1.-verge);
      float dash=1.-smoothstep(.079,.123,abs(x));
      float roadLine=1.-smoothstep(.061,.11,abs(a+.39));
      float crossing=smoothstep(.28,.31,fract(m*.12));
      vec3 margin=cinder;
      ${sand?`
        float strand=smoothstep(.1,.37,vBed.z);
        float rut2=1.-smoothstep(.09,.43,abs(abs(x+1.1+.76*sin(m*.053))-1.22)+.13*bands.x);
        // Sky catches only on the rolled sand. The loose outer bank stays black.
        float fastLine=1.-smoothstep(-2.9,.2,a+.33*large.x+.3*bands.g);
        float ruts=max(.74*trackGroove,.59*rut2);
        float sheen=fastLine*(1.-ruts)*(.87+.18*bands.g+.23*large.b+.12*mid.x);
        aggregate=mix(vec3(.018,.016,.022),vec3(.045,.043,.05),scoria)*
          (.96+.33*fine.r+.26*bands.z+.31*chip.r+.14*large.g-.6*ruts);
        margin=mix(cinder*.65,aggregate*.69,strand*smoothstep(-9.,-3.,x));
        float beachX=x-w+.86*sin(.093*m)+.51*sin(.31*m);
        float run=beachX+.62*mid.x+.32*chip.g+2.52*sin(m*.115+1.94*swashTime)+.48*sin(1.88*swashTime+.45*m);
        float wetLine=strand*smoothstep(-2.4,2.8,beachX);
        float froth=strand*smoothstep(1.43,2.69,run);
      `:valley?`
        float hot=smoothstep(.05,.55,vBed.z);
        // Terraces trace actual altitude. Fade out subpixel layers in the distance.
        float contour=-vSkog.y+.081*large.r+.023*mid.b+.012*chip.b;
        float strata=contour*3.17+.39*sin(m*.44+.38*x)+.25*large.b;
        float filterWidth=fwidth(strata);
        float ring=(1.-smoothstep(.025,.085+.45*filterWidth,abs(fract(strata)-.5)))*
          (1.-smoothstep(.25,.86,filterWidth));
        vec3 mineral=mix(vec3(.413,.383,.339),vec3(.94,.817,.65),scoria);
        mineral*=.98+.24*chip.y+.13*mid.r+.06*sin(7.*contour);
        mineral=mix(mineral,vec3(.36,.148,.063),ring*.83);
        mineral=mix(mineral,vec3(.322,.69,.63),.68*smoothstep(.73,.995,contour));
        margin=mix(cinder,mineral,hot*(.78+.22*smoothstep(-.22,.28,contour)));
        tarmac*=vec3(.7,.81,.94);
        // Windswept sulphur slopes carry streaks of oxidised clay into the mud.
        float ore=smoothstep(.08,.88,scoria+.16*bands.y+.12*sin(m*.53+.31*x));
        aggregate*=mix(vec3(.81,.91,1.09),vec3(1.51,1.1,.79),ore);
        margin=mix(margin,mix(vec3(.041,.054,.082),vec3(.35,.206,.097),ore)*marks,(1.-hot)*.64);
      `:lava?`
        float rim=clamp(vBed.z,0.,1.);
        float lichens=(1.-rim)*smoothstep(.42,.68,scoria+.24*mid.z-.17*sin(m*.27));
        margin=mix(cinder,vec3(.216,.278,.083)*(.8+mid.r*.38+chip.b*.46),
          lichens*(1.-clamp(-vBed.z*2.,0.,1.)*(1.-smoothstep(13.,19.,vSkog.y))));
        margin*=1.-.52*rim;
        float iron=clamp(-vBed.z,0.,1.);
        tarmac*=1.-iron*(.067+.41*(1.-smoothstep(.0,.031,abs(fract(m*.48)-.5))));
      `:`
        float passIce=clamp(-vBed.z,0.,1.);
        vec3 crust=mix(vec3(.27,.32,.418),vec3(.92,.94,.99),scoria)*marks;
        margin=mix(cinder,crust,max(passIce,smoothstep(.03,.57,scoria-.27*mid.z)));
        exposed=max(exposed,passIce*smoothstep(-1.42,.84,e+.97*large.g+.52*chip.r));
        aggregate=mix(aggregate,vec3(.067,.078,.099)*marks*(1.+.68*chip.g+.26*mid.z-.21*trackGroove),passIce);
        float ice=smoothstep(.57,.89,loose)*(1.-verge);
        aggregate=mix(aggregate,vec3(.24,.37,.51)*(.91+.12*mid.z+.21*large.g+.14*bands.x),ice);
      `}
      vec3 path=mix(tarmac,aggregate,gritRoad);
      bedColor=mix(path,margin,exposed);
      float markings=max(roadLine,dash*crossing)*stripe;
      bedColor=mix(bedColor,${valley?'vec3(.79,.486,.113)*(.7+.55*chip.x)':'vec3(.921,.853,.69)'},markings*(.8+.32*chip.r));
      bedColor*=1.-.19*pool;
      ${sand||valley?'pool*=.42;':''}
    `,
    light:`
      ${lava?`
        // Isolated tongues of molten rock and a vertically stretched reflection.
        float arc=.48*sin(.23*m+sign(x)*1.84)+.27*sin(.49*m)+.36*large.x+.32*mid.r;
        float tongue=rim*smoothstep(-.16,.51,arc);
        float channel=abs(e-2.-1.12*sin(.115*m)-.58*sin(.49*m)+.7*chip.x+1.23*large.x);
        float incandescent=tongue*smoothstep(.15,1.,e)*(1.-smoothstep(.06,.53,channel));
        outgoingLight+=vec3(1.,.135,.009)*(.31*tongue*exp(-channel*.94)+
          incandescent*(1.25+.35*sin(m*1.22+skogTime*2.3)+.48*mid.z));
        outgoingLight+=vec3(1.7,.75,.09)*incandescent*(1.-smoothstep(.052,.162,channel));
        float gleam=max(0.,.68+.54*large.r+.23*mid.z+.56*chip.g+.21*bands.z);
        float streak=x+.32*mid.x+.2*large.y;
        outgoingLight+=vec3(.254,.059,.011)*gleam*rim*exp(-.51*streak*streak)*(.34+curve);
      `:valley?`
        // The submerged mineral terraces darken under a translucent water plane.
        float depth=clamp((${SEA}-vSkog.y)*1.18,0.,1.);
        vec3 basin=mix(vec3(.41,.77,.695),vec3(.009,.171,.148),smoothstep(0.,.63,depth));
        basin=mix(basin,vec3(.003,.032,.047),smoothstep(.58,1.,depth+.12*large.g));
        outgoingLight=mix(outgoingLight,basin*(.82+.27*large.y+.24*light),smoothstep(-.19,.035,${SEA}-vSkog.y));
      `:sand?`
        outgoingLight*=1.-pool*.42;
        outgoingLight+=vec3(.188,.218,.259)*sheen*(.37+.63*light)*(.94+.61*curve);
        float shine=strand*exp(-.53*(run-1.6)*(run-1.6));
        outgoingLight+=vec3(.62,.36,.16)*shine*max(.0,.65+chip.x+large.r);
        outgoingLight=mix(outgoingLight,vec3(.18,.226,.253)*(.98+.5*large.x+.35*mid.g),wetLine*.34);
        float fizz=grit(vSkog.xz*3.1+vec2(-1.84,.38)*swashTime).g;
        float backwash=1.-smoothstep(1.84,5.94,run+mid.y+1.1*fizz);
        float lather=smoothstep(.29,.78,.21+backwash*.53+.62*mid.z+.86*fizz+.46*large.x+.43*chip.r);
        vec3 shallows=mix(vec3(.043,.268,.267),vec3(1.19,1.13,1.04),lather);
        outgoingLight=mix(outgoingLight,shallows,froth*.96);
      `:night?`
        vec3 r=reflect(-normalize(cameraPosition-vSkog),normalize(vec3(.021*mid.x,1.,.034*large.r)));
        outgoingLight*=1.-pool*.84;
        outgoingLight+=ribbons(r,skogTime)*(.065+.32*ice+.27*pool)*(1.-grass);
        outgoingLight+=vec3(.016,.037,.069)*(1.-grass)*(.41+.35*shade+curve)*(1.-.81*passIce);
        outgoingLight+=vec3(.06,.105,.168)*ice*(.71+large.g);
        // Light skims the wet gravel behind each rear lamp, in vehicle space.
        vec2 gap=vSkog.xz-skogCar;
        float across=abs(dot(gap,vec2(skHeading.y,-skHeading.x))+.14*mid.z)-.61;
        float fore=dot(gap,skHeading);
        float trailing=smoothstep(1.3,1.93,-fore)*(1.-smoothstep(1.97,8.,-fore));
        float rough=clamp(.61+chip.x+.35*large.g+.49*bands.x,0.,1.);
        outgoingLight+=vec3(.94,.219,.017)*rough*trailing*(.2*exp(-1.85*across*across)+.93*exp(-36.*across*across));
        float cones=max(0.,across-.09*fore);
        outgoingLight+=vec3(.31,.181,.06)*rough*exp(-.65*cones*cones)*smoothstep(1.5,3.,fore)*(1.-smoothstep(4.,12.,fore));
      `:''}
    `
  };
}

const vertexShader=`
  varying vec3 world;
  void main(){
    world=position;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  }`;
const finish=`
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
function sky(root,u,night){
  const shader=new T.ShaderMaterial({
    uniforms:u,depthWrite:false,
    vertexShader:`varying vec3 sight;
      void main(){
        sight=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec3 sight;
      uniform float skogTime;
      uniform vec3 horizon;
      uniform float calderaLight;
      ${night?aurora:''}
      void main(){
        vec3 ray=normalize(sight);
        float az=atan(ray.x,ray.z);
        float h=ray.y,t=skogTime;
        float ridges=.016*sin(az*15.)+.009*sin(az*45.)+.005*sin(az*128.)+.0025*sin(az*296.);
        ${night?`
          vec3 bg=mix(vec3(.018,.074,.146),vec3(.001,.004,.018),smoothstep(0.,.26,h));
          bg+=vec3(.86)*star(vec2(az,h)*61.)*smoothstep(.015,.19,h);
          bg+=ribbons(ray,t);
          float crest=.023+ridges+.026*abs(sin(4.*az));
          vec3 mountain=mix(vec3(.004,.012,.037),vec3(.06,.135,.219),
            smoothstep(crest-.016,crest,h+.006*sin(71.*az)));
          bg=mix(mountain,bg,smoothstep(crest-.002,crest,h));
        `:`
          float bank=sin(az*12.+.018*t+sin(h*52.))+sin(az*24.+h*65.+.05*t)+sin(az*7.-h*34.);
          vec3 bg=mix(horizon,vec3(.26,.37,.51),smoothstep(0.,.33,h+.024*bank));
          bg+=vec3(.78,.53,.284)*exp(-abs(h-.057+.008*bank)*39.)*smoothstep(-.25,.79,cos(az-.28));
          bg*=.94+.06*bank;
          float cloud=smoothstep(.048,.196,h+.022*bank+.006*sin(141.*az+7.*bank));
          vec3 front=mix(vec3(.866,.846,.855),vec3(.045,.083,.144),cloud);
          bg=mix(bg,front*(.97+.087*bank),calderaLight);
          bg=mix(horizon*.79,bg,smoothstep(.007+ridges,.012+ridges,h));
        `}
        gl_FragColor=vec4(mix(horizon,bg,smoothstep(-.04,.008,h)),1.);
        ${finish}`
  });
  const dome=new T.Mesh(new T.PlaneGeometry(2,2),shader);
  dome.frustumCulled=false;dome.renderOrder=901;dome.name=night?'iceland-aurora':'iceland-storm';
  root.add(dome);
}

export function icelandWater(c,root,u){
  const id=c.config.iceland,night=id==='aurora',sea=id==='arenas',thermal=id==='valle';
  if(!thermal)sky(root,u,night);
  const bounds=new T.Box3().setFromPoints(c.samples).expandByScalar(370);
  const {min,max}=bounds;
  const g=new T.PlaneGeometry(max.x-min.x,max.z-min.z).rotateX(-Math.PI/2)
    .translate((max.x+min.x)*.5,SEA,(max.z+min.z)*.5);
  const mat=new T.ShaderMaterial({uniforms:u,vertexShader,transparent:thermal,depthWrite:!thermal,
    fragmentShader:`
      uniform float skogTime;
      uniform vec3 horizon;
      varying vec3 world;
      ${night?aurora:''}
      float hash(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.13,.107,.091));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
      }
      void main(){
        vec2 p=world.xz;
        float t=skogTime;
        float n=noise(p*.46+vec2(.26*t,-.12*t)),chips=noise(p*vec2(2.6,2.)+.57*t);
        vec3 eye=cameraPosition-world;
        float d=length(eye);
        vec3 ray=normalize(vec3(-eye.x,eye.y,-eye.z));
        float glint=smoothstep(.76,.98,.22*n+.78*chips);
        ${night?`
          ray.y=ray.y*.64+.036*(n-.5)+.024*(chips-.5);
          vec3 col=vec3(.008,.073,.164)*(.64+.31*n+.15*chips);
          col+=.68*ribbons(ray,t)+glint*vec3(.061,.172,.3);
          col+=vec3(.004,.052,.073)*sin(world.x*.63+world.z*.41+5.*n);
        `:sea?`
          float swell=noise(p*.156+vec2(.12*t,.03*t));
          float phase=p.x*1.17+t*2.63+3.73*swell+1.43*n+1.2*chips;
          float crest=sin(phase)*.5+.5;
          float cap=smoothstep(.81,1.19,.24*crest+.33*n+.27*chips+.23*swell);
          float lace=smoothstep(.36,.72,chips+.24*n);
          vec3 col=mix(vec3(.009,.075,.108),vec3(.07,.364,.325),crest*.22+.22*n+.5*swell);
          col=mix(col,vec3(1.07,1.043,.98),cap*(.096+.46*lace));
          col+=vec3(.19,.205,.235)*pow(1.-max(0.,ray.y),3.)+glint*.091;
        `:`
          vec3 col=mix(vec3(.002,.085,.147),vec3(.005,.7,.84),.19+.46*n+.26*chips);
          col+=vec3(.51,.8,.93)*(.63*glint+.29*(1.-ray.y));
          ${thermal?`
            float jade=noise(p*.14+vec2(.021*t,.008*t));
            col=mix(vec3(.006,.091,.11),vec3(.077,.438,.331),smoothstep(.11,.87,jade+.14*n));
            col+=vec3(.53,.74,.85)*(.1*glint+.29*(1.-ray.y)+.053*chips);
          `:'col*=.47;'}
        `}
        gl_FragColor=vec4(mix(col,horizon,smoothstep(80.,275.,d)),${thermal?'.12+.19*pow(1.-ray.y,3.)+.17*glint':'1.'});
        ${finish}`
  });
  const water=new T.Mesh(g,mat);water.name='iceland-water';
  if(thermal)water.renderOrder=-1;
  root.add(water);
}
