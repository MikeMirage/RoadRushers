import * as T from 'three';
import {paintPRL} from './feather-flags.js';

export const messages=['PRL','3','2','1','GO GO GO','META'];
export function raceMessage(finish,countdown,elapsed,arrival){
  if(finish||arrival)return 5;
  if(countdown>0)return 4-Math.min(3,Math.ceil(countdown));
  return elapsed>=0&&elapsed<2.4?4:0;
}

// Preprint all six programmes. Only uniforms change at race time, never
// the texture. The pixel lattice fades below a screen pixel to avoid moiré.
const personalRow=messages.length;
function paintPersonal(map,card){
  if(!map)return;
  const canvas=map.image,g=canvas.getContext('2d'),h=192;
  g.save();
  g.translate(0,personalRow*h);
  const bg=g.createLinearGradient(0,0,1280,0);
  bg.addColorStop(0,'#0065c3');bg.addColorStop(.29,'#061430');
  bg.addColorStop(.74,'#031022');bg.addColorStop(1,'#c00424');
  g.fillStyle=bg;g.fillRect(0,0,1280,h);
  for(const s of [-1,1]){
    g.save();g.translate(640,0);g.scale(s,1);
    g.strokeStyle=s>0?'#fc1c44':'#00adff';g.lineWidth=7;
    for(let i=0;i<3;i++){
      const x=388+i*15;g.beginPath();g.moveTo(x+43,2);g.lineTo(x,96);g.lineTo(x+43,190);g.stroke();
    }
    g.restore();
    paintPRL(g,640+s*536,96,164,'#ffffff');
  }
  g.textAlign='center';g.fillStyle='#73f6ff';
  g.font='900 48px Arial, sans-serif';g.fillText(card.title,640,56,710);
  g.fillStyle='#fff';g.font='italic 1000 91px Arial, sans-serif';
  g.textAlign='right';g.fillText(card.pilot.toLocaleUpperCase('es'),613,151,341);
  g.fillStyle='#8ceaff';g.fillRect(637,80,5,77);
  g.textAlign='left';g.fillText(card.time,668,151,328);
  g.restore();map.needsUpdate=true;
}
function broadcastAtlas(){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');
  const width=1280,h=192;c.width=width;c.height=h*(messages.length+1);
  const g=c.getContext('2d');
  messages.forEach((title,i)=>{
    g.save();g.translate(0,i*h);
    g.beginPath();g.rect(0,0,width,h);g.clip();
    const bed=g.createLinearGradient(0,0,width,0);
    bed.addColorStop(0,'#007dee');bed.addColorStop(.29,'#062155');
    bed.addColorStop(.47,'#041127');bed.addColorStop(.64,'#120d26');
    bed.addColorStop(1,'#eb082b');g.fillStyle=bed;g.fillRect(0,0,width,h);
    for(const sign of [-1,1]){
      g.save();g.translate(640,0);g.scale(sign,1);
      g.fillStyle=sign===1?'#fc0a34':'#0094ff';
      for(let n=0;n<5;n++){
        const start=254+n*42;
        g.globalAlpha=.38+n*.14;
        g.beginPath();g.moveTo(start,96);g.lineTo(start+61,6);g.lineTo(start+84,6);
        g.lineTo(start+24,96);g.lineTo(start+84,186);g.lineTo(start+61,186);g.fill();
      }
      g.globalAlpha=.35;g.fillStyle='white';
      for(let a=0;a<3;a++)for(let b=0;b<6;b++)if((a+b)%2===0)
        g.fillRect(544+a*32,b*32,32,32);
      g.restore();
    }
    if(i===0)paintPRL(g,640,96,486);
    else{
      g.fillStyle='white';g.font='italic 1000 193px Arial Black, Arial, sans-serif';
      g.textAlign='center';g.shadowColor=i===4?'#60fff7':'#82caff';g.shadowBlur=12;
      if(i===4){
        for(const x of [391,640,889])g.fillText('GO',x,164,221);
      }else g.fillText(title,640,164,i===5?474:192);
    }
    if(i>=1&&i<=4){
      for(const side of [-1,1])for(let n=0;n<3;n++){
        const x=640+side*(452+n*46),y=96;
        g.shadowBlur=0;g.fillStyle='#05152b';
        g.beginPath();g.arc(x,y,24,0,Math.PI*2);g.fill();
        g.fillStyle=i===4?'#2bff83':i>n?'#ff1435':'#4c2431';
        g.shadowColor=g.fillStyle;g.shadowBlur=12;
        g.beginPath();g.arc(x,y,16,0,Math.PI*2);g.fill();
      }
    }
    g.restore();
  });
  const atlas=new T.CanvasTexture(c);atlas.colorSpace=T.SRGBColorSpace;
  atlas.anisotropy=4;atlas.name='PRL • Matriz LED';
  return atlas;
}

export function ledWall(parent,span){
  const map=broadcastAtlas(),face=new T.PlaneGeometry(span,2.36);
  const screen=new T.MeshBasicMaterial({map,toneMapped:false,fog:false});
  screen.addEventListener('dispose',()=>map?.dispose());
  const feed={program:{value:0},clockTime:{value:0},beat:{value:0}};
  screen.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,feed);
    shader.fragmentShader='uniform float program, clockTime, beat;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #ifdef USE_MAP
          vec2 uv=vMapUv;
          vec2 px=uv*vec2(320.,48.);
          vec2 pitch=fwidth(px);
          float resolve=1.-smoothstep(.28,.89,max(pitch.x,pitch.y));
          vec2 dotUV=fract(px)-.5;
          float bulb=1.-smoothstep(.34,.55,length(dotUV));
          float scan=fract(abs(uv.x-.5)*3.9+clockTime*1.6);
          float chase=smoothstep(.72,.98,scan)*smoothstep(.16,.32,abs(uv.x-.5));
          float sweep=exp(-65.*pow(abs(uv.x+uv.y*.055-fract(clockTime*.66)*1.5+.25),2.));
          vec2 sampleUV=vec2(uv.x,(6.-program+clamp(uv.y,.014,.986))/7.);
          vec3 image=texture2D(map,sampleUV).rgb;
          image*=1.33+.48*beat+.51*chase;
          image+=sweep*(image*.37+.055)+vec3(.15,.26,.44)*chase;
          image*=mix(1.,.44+.77*bulb,resolve);
          diffuseColor.rgb=image;
        #endif`);
  };
  for(const s of [-1,1]){
    const mesh=new T.Mesh(face,screen);mesh.name='PRL LED';
    mesh.position.set(0,5.49,s*.927);
    mesh.rotation.set(-.29,s>0?0:Math.PI,0,'YXZ');parent.add(mesh);
  }
  let last=-1,previous=null;
  function set(index,clock,card){
    if(card){
      if(card!==previous){paintPersonal(map,card);previous=card;}
      index=personalRow;
    }
    if(index!==last){feed.beat.value=1;last=index;}
    else feed.beat.value*=Math.exp(-Math.max(0,clock-feed.clockTime.value)*7);
    feed.clockTime.value=clock;feed.program.value=index;
    parent.userData.message=card?.title??messages[index];
  }
  return set;
}
