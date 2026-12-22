import * as T from 'three';
import {disposeSceneGroup} from './basic-scene.js';
import {paintPRL} from './feather-flags.js';
import {formatTime} from './physics.js';
import {smoothStep} from './rally-stage.js';
import {finishStandings,paintStandings} from './rally-standings.js';

export const FINISH_CROSS=.65/.48;
export const FINISH_CUT=FINISH_CROSS+.11;
export const FINISH_DURATION=FINISH_CUT+4.86;
const TABLE_AT=3.96,PODIUM_AFTER=5.3,SLIDE=.64,PODIUM_HOLD=3.7;

// A separate presentation take beyond the timing line. Derivatives of
// the braking arc drive the wheels, slip, engine and surface effects.
// Never edit the solver state, the tape, or a competitor's scored time.
export function slideToBoard(end,recorded,age){
  const duration=1.58,u=Math.min(1,Math.max(0,age/duration)),k=1-u;
  const side=-5.86*k*k,along=5.1-3.66*k*k*k;
  const dx=11.72*k/duration,dz=10.98*k*k/duration;
  const load=Math.sin(Math.PI*u),speed=Math.hypot(dx,dz);
  const yaw=.18+1.03*smoothStep(.04,.74,u)-.14*smoothStep(.72,1,u);
  const {normal:n,tangent:t}=end;
  return {...recorded,hero:true,x:end.x+side*n.x+along*t.x,z:end.z+side*n.z+along*t.z,
    y:end.y,groundY:end.y,heading:end.heading+yaw,progress:1,
    vx:dx*n.x+dz*t.x,vz:dx*n.z+dz*t.z,vy:0,speed,
    bodyPitch:-.032*load,bodyRoll:-.065*load,heave:-.023*load,
    pitch:0,roll:0,wheelFL:0,wheelFR:0,wheelRL:0,wheelRR:0,
    steer:-load,steeringAngle:-.48*load,driftAngle:speed>.02?Math.atan2(dx,dz)-yaw:0,
    slip:Math.min(1,load*1.7)*smoothStep(0,2,speed),impact:0,
    braking:u<.93,brake:load,throttle:0,reversing:false,
    grounded:true,roadSupported:true,landing:0,offRoad:false,meshSupport:false,
    airTime:0,rockStrike:null,rollover:null,sink:null,recovering:false,reviveHidden:false,reviveLeft:0,respawned:false,inWater:false};
}

export function finishCamera(end,t,aspect,eye,look){
  const {normal:n,tangent:v}=end;
  const travel=1-smoothStep(.12,2.78,t);
  const wide=smoothStep(.65,1.27,aspect);
  const z=14.96+2.3*travel+4.7*wide,x=-1.52*travel+.68;
  eye.set(end.x+x*n.x+z*v.x,end.y+5.15+.67*travel+1.15*wide,end.z+x*n.z+z*v.z);
  look.set(end.x+v.x*3.06,end.y+2.75,end.z+v.z*3.06);
  // Keep both bumpers and the timing column inside the portrait crop.
  return Math.max(31.5,Math.min(70,2*Math.atan(.236/aspect)*180/Math.PI));
}

// The presentation camera sees above the terrain backdrop. A distant sky
// fills that strip only in this shot. Layered cloud light moves with film time.
function skyBehindStage(time,night){
  const material=new T.ShaderMaterial({
    uniforms:{clock:time,night:{value:night?1:0}},depthWrite:false,
    vertexShader:`
      varying vec2 skyPoint;
      void main(){
        skyPoint=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float clock,night;
      varying vec2 skyPoint;
      float hash(vec2 p){return fract(sin(dot(p,vec2(81.19,19.43)))*7346.2);}
      float noise(vec2 p){
        vec2 f=fract(p),q=f*f*(3.-2.*f),i=floor(p);
        return mix(mix(hash(i),hash(i+vec2(1,0)),q.x),mix(hash(i+vec2(0,1)),hash(i+1.),q.x),q.y);
      }
      float volume(vec2 q){
        return .54*noise(q)+.25*noise(q*2.2)+.14*noise(q*4.)+.07*noise(q*8.8);
      }
      void main(){
        vec2 q=skyPoint*vec2(.29,.61)+vec2(.04*clock,4.13);
        float n=volume(q);
        float rim=volume(q+vec2(.04,.29));
        vec3 sky=mix(vec3(.53,.87,1.04),vec3(.012,.23,.77),smoothstep(5.,14.,skyPoint.y));
        vec3 cl=mix(vec3(.62,.8,.97),vec3(1.21,1.12,.95),smoothstep(-.08,.18,n-rim));
        vec3 col=mix(sky,cl,smoothstep(.47,.61,n));
        col*=mix(vec3(1.),vec3(.025,.045,.14),night);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`});
  const sky=new T.Mesh(new T.PlaneGeometry(90,60),material);
  sky.position.z=-4;sky.name='Cielo de meta';sky.renderOrder=-2;
  return sky;
}

function scoreAtlas(report){
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=1536;
  const g=canvas.getContext('2d');
  const cx=768;
  const graphic=(word,y,size,max,ink='white')=>{
    g.fillStyle=ink;g.font='italic 1000 '+size+'px "Barlow Condensed",Arial,sans-serif';
    g.textAlign='center';g.textBaseline='middle';g.fillText(word,cx,y,max);
  };
  for(const row of [0,1]){
    g.save();g.translate(0,768*row);
    const b=g.createLinearGradient(0,0,1536,130);
    b.addColorStop(0,'#005deb');b.addColorStop(.28,'#071840');b.addColorStop(.62,'#060e26');b.addColorStop(1,'#c70832');
    g.fillStyle=b;g.fillRect(0,0,1536,768);
    for(const side of [-1,1]){
      g.save();g.translate(cx,0);g.scale(side,1);
      for(let j=0;j<8;j++){
        const x=371+j*59;
        g.fillStyle=side===1?'#ff1735':'#008fff';
        g.globalAlpha=.14+j*.105;
        g.beginPath();g.moveTo(x,332);g.lineTo(x+202,0);g.lineTo(x+228,0);
        g.lineTo(x+30,332);g.lineTo(x+274,768);g.lineTo(x+244,768);g.fill();
      }
      g.restore();
    }
    if(row===0){
      paintPRL(g,cx,302,640);
      graphic('POCKET RACING LEAGUE',496,62,644);
    }else{
      paintPRL(g,cx,134,324);
      g.fillStyle='#008dff';g.fillRect(423,253,345,7);
      g.fillStyle='#fe2447';g.fillRect(768,253,345,7);
      graphic(formatTime(report.ghostChallenge?.time??report.totalTime),390,189,638);
      const rank=report.position;
      const laps=report.lapTimes?.length||1;
      const detail=rank?'P'+rank+'  /  '+(report.racers?.length||rank):
        laps>1?laps+' VUELTAS':'TIEMPO FINAL';
      graphic(report.ghostChallenge?.title??detail,557,64,615,'#74eaff');
    }
    g.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// A camera-facing lower bank of the LED wall is used for the winner shot.
// The worker populates the same report used by Details while the car slides.
// Only extend the film once its two additional pages are actually available.
export function resultWall(area,report,night){
  const time={value:0},map=scoreAtlas(report);
  const scores={value:map},pan={value:new T.Vector2()};
  let checked=false,tableAt;
  const material=new T.MeshBasicMaterial({map,fog:false,toneMapped:false});
  material.addEventListener('dispose',()=>{
    if(scores.value!==map)scores.value.dispose();
    map.dispose();
  });
  material.onBeforeCompile=shader=>{
    shader.uniforms.showTime=time;
    shader.uniforms.scores=scores;
    shader.uniforms.pan=pan;
    shader.fragmentShader='uniform float showTime; uniform sampler2D scores; uniform vec2 pan;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 st=vMapUv;
      float lane=floor(st.y*12.);
      float stagger=.19*fract(lane*.618);
      float build=smoothstep(.04,.84,showTime-stagger);
      float split=step(.51,st.y);
      vec2 a=st;
      a.x+=(2.*split-1.)*pow(1.-build,2.)*.56;
      vec3 logo=texture2D(map,vec2(clamp(a.x,.001,.999),.5+.5*st.y)).rgb;
      float reveal=smoothstep(1.66,2.29,showTime-.19*(1.-st.y)-stagger);
      vec2 b=st;
      b.y=clamp(b.y-(1.-reveal)*.16,.005,.995);
      vec3 detail=texture2D(map,vec2(b.x,b.y*.5)).rgb;
      float wipe=showTime*1.81-3.08-st.x+.24*(st.y-.5);
      vec3 plate=mix(logo*build,detail*reveal,smoothstep(-.06,.03,wipe));
      float ribbon=smoothstep(-.11,-.05,wipe)*(1.-smoothstep(.02,.18,wipe));
      plate+=ribbon*mix(vec3(.0,.34,1.),vec3(1.,.018,.042),step(.0,wipe));
      float glint=abs(st.x+.13*st.y-(showTime-1.)*1.41);
      plate+=exp(-glint*glint*390.)*(.092+.84*plate);
      if(pan.x>0.){
        // The screen extends beyond the portrait crop. Keep the side wings
        // in place and clip the moving pages to its centre in wide shots.
        float x=(st.x-.25)*2.;
        float trim=1.-smoothstep(.455,.50,abs(x-.5));
        vec3 backing=mix(detail,vec3(.002,.006,.027),1.-smoothstep(.46,.52,abs(x-.5)));
        vec4 ink=texture2D(scores,vec2(clamp((x+pan.y)*.5,.001,.999),st.y));
        vec3 page=mix(backing,ink.rgb,ink.a*trim);
        float edge=x+pan.x*2.48-1.82+.13*st.y;
        plate=mix(plate,page,smoothstep(-.035,.035,edge));
        plate+=(1.-smoothstep(.0,.055,abs(edge)))*mix(vec3(.0,.42,1.),vec3(1.,.01,.04),step(.0,edge));
      }
      vec2 pixels=st*vec2(360.,180.);
      float dots=1.-smoothstep(.36,.53,length(fract(pixels)-.5));
      plate*=mix(.51+.68*dots,1.,smoothstep(.22,.85,fwidth(pixels.x)));
      diffuseColor.rgb=1.22*plate;
    `);
  };
  const facade=new T.Group();facade.name='PRL • Resultados LED';
  facade.add(skyBehindStage(time,night));
  const screen=new T.Mesh(new T.PlaneGeometry(13.8,7.5),material);
  screen.position.y=3.91;facade.position.z=-1.06;facade.add(screen);
  const casework=new T.Mesh(new T.BoxGeometry(14.16,7.93,.31),new T.MeshLambertMaterial({color:0x0d1425}));
  casework.position.set(0,3.83,-.18);facade.add(casework);
  for(const s of [-1,1]){
    const strip=new T.Mesh(new T.BoxGeometry(.08,7.5,.065),new T.MeshBasicMaterial({color:s>0?0xff1838:0x008fff}));
    strip.position.set(s*7.0,3.91,.01);facade.add(strip);
  }
  area.add(facade);
  const update=age=>{
    facade.visible=age>=0;time.value=age;
    if(!facade.visible)return;
    if(!checked&&report.leaderboard?.status==='ready'){
      checked=true;
      const ranking=finishStandings(report);
      if(ranking){
        const texture=new T.CanvasTexture(paintStandings(ranking));
        texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
        scores.value=texture;
        tableAt=Math.max(TABLE_AT,age);
        update.duration=FINISH_CUT+tableAt+PODIUM_AFTER+SLIDE+PODIUM_HOLD;
      }
    }
    if(tableAt!=null){
      const t=age-tableAt;
      pan.value.set(smoothStep(0,SLIDE,t),smoothStep(0,SLIDE,t-PODIUM_AFTER));
    }
  };
  update.dispose=()=>disposeSceneGroup(facade);
  return update;
}
