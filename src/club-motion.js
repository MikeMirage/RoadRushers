import {duelFlag} from './duel-flags.js';
import {trophyDesign} from './league-art.js';
import { LatheGeometry, TubeGeometry, Vector2, Vector3, CatmullRomCurve3 } from 'three';

// A miniature set of enamel pins. Use layered faces instead of shared SVG paint
// ids so that any number of copies can coexist in HTML, dialogs and particles.
const face=(fill,d)=>`<path fill="${fill}" d="${d}"/>`;
const line=(ink,width,d)=>`<path stroke="${ink}" stroke-width="${width}" fill="none" d="${d}"/>`;
const frost='#efffff',cyan='#82f5ff',teal='#2885d2',blue='#144780',navy='#0a2345',
  gold='#ffcb40',cream='#fff4a8',orange='#ea861c',bronze='#a95011',lime='#cefa54';
const star='M24 4l6 12 14 2-10 10 2 14-12-7-12 7 2-14L4 18l14-2Z';
const flagPattern='M10 8h8v7h-8zM26 8h8v7h-8zM18 15h8v7h-8zM34 15h8v7h-8zM10 22h8v7h-8zM26 22h8v7h-8z';
const pins={
  coin:face(bronze,'M3 26a21 21 0 1 0 42 0 21 21 0 1 0-42 0')
    +face(gold,'M3 23a21 21 0 1 0 42 0 21 21 0 1 0-42 0')
    +line(cream,3,'M6 22A18 18 0 0 1 34 8')
    +line(orange,3,'M42 23A18 18 0 0 1 17 40')
    +face(orange,'M9 23a15 15 0 1 0 30 0 15 15 0 1 0-30 0')
    +face(gold,'M11 27A14 14 0 0 1 36 16Z')
    +line(bronze,5,'M31 18a9 9 0 1 0-2 13')
    +line(cream,5,'M31 16a9 9 0 1 0-2 13'),
  flag:line(navy,6,'M5 44 10 6')+line(cyan,3.4,'M5 43 10 6')
    +`<g transform="matrix(1 0 -.125 1 2 0)">${face(frost,'M10 8H42V29H10Z')}${face(navy,flagPattern)}${line(lime,3,'M10 6H42')}</g>`,
  check:face('#248869','M4 25A20 20 0 1 0 44 25 20 20 0 1 0 4 25')
    +face(lime,'M4 22A20 20 0 1 0 44 22 20 20 0 1 0 4 22')
    +line('#f6ffd2',2.5,'M10 13Q17 2 30 6')+line('#145842',5.5,'M13 23 21 31 35 15'),
  star:face(orange,'M24 6l6 12 15 2-10 11 2 14-13-7-13 7 2-14L3 20l15-2Z')
    +face(gold,star)+face(cream,'M4 18l14-2 6-12v19Z')+face('#ffffe8','M24 23l6-7 14 2Z')+face(orange,'M24 23v12l12 7Z'),
  bolt:face(orange,'M26 5H40L29 20h11L12 46l6-17H7Z')
    +face(gold,'M24 3H40L28 17h12L12 44l6-18H7Z')+face(cream,'M24 3H40L7 26Z'),
  crown:face(orange,'M4 11l11 10 9-16 9 16 11-10-5 30H9Z')
    +face(gold,'M4 9l12 10 8-15 8 15 12-10-6 23H10Z')+face(cream,'M4 9l12 10 8-15v12L11 27Z')
    +face(cyan,'M24 16l5 6-5 6-5-6Z')+line(cream,3,'M11 36H37'),
  card:`<g transform="rotate(-14 24 24)"><rect x="6" y="4" width="26" height="36" rx="4" fill="${blue}" stroke="${cyan}" stroke-width="2"/></g>
    <g transform="rotate(8 26 24)"><rect x="14" y="6" width="28" height="38" rx="4" fill="${teal}" stroke="${frost}" stroke-width="2"/>
    ${face(cyan,'M15 9Q15 7 18 7H40L15 28Z')}${face(gold,'M28 12l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z')}
    ${line(frost,2.5,'M21 37H35')}</g>`,
  lock:line(teal,7,'M13 22V15a11 11 0 0 1 22 0V22')+line(frost,4,'M13 22V15a11 11 0 0 1 22 0V22')
    +`<rect x="6" y="19" width="36" height="26" rx="6" fill="${blue}"/><rect x="6" y="17" width="36" height="25" rx="5" fill="${cyan}"/>`
    +face('#5ab7e3','M41 22V37Q41 41 36 41H10Z')+face(navy,'M22 31a4.5 4.5 0 1 1 4 0l1 6h-6Z'),
  invite:face(blue,'M3 18 24 3 45 18V42H3Z')
    +`<g class="prl-letter">${face(frost,'M8 8H40V32H8Z')}${line('#58b7ee',2.2,'M14 14H34M14 19H27')}</g>`
    +face(teal,'M3 16 24 29 45 16V41H3Z')+face(cyan,'M3 41 19 26 24 29 29 26 45 41Z')
    +line(frost,2,'M4 17 24 30 44 17')+face(gold,'M24 20l8 8-8 8-8-8Z')+face(cream,'M24 20v8h-8Z'),
  garage:face(blue,'M5 16 24 5 43 16V43H5Z')+face(teal,'M5 16 24 5 43 16V22H5Z')
    +line(frost,4,'M3 17 24 5 45 17')+line(cyan,3,'M8 41V21H40V41')
    +face(lime,'M11 34l4-8h18l4 8v7h-5v-2H16v2h-5Z')+face(navy,'M16 32l2-4h12l2 4Z')
    +line(frost,2,'M14 35h4M30 35h4'),
  gift:face(blue,'M6 20H42V42L24 46 6 42Z')+face(teal,'M6 22H42V39L24 43 6 39Z')
    +face(cyan,'M6 22H24V43L6 39Z')+face(gold,'M20 22H28V42L24 44 20 42Z')
    +`<g class="prl-lid">${line(orange,5,'M24 16C1 16 14-7 24 16C46 16 34-7 24 16')}
    ${line(cream,3.5,'M24 14C1 14 14-9 24 14C46 14 34-9 24 14')}
    ${face(teal,'M3 14 24 11 45 14V23L24 26 3 23Z')}${face(cyan,'M3 14 24 11V26L3 23Z')}
    ${line(frost,2,'M4 15L24 12 44 15')}${face(gold,'M20 12H28V25L24 26 20 25Z')}${face(cream,'M20 12H24V26L20 25Z')}</g>`,
  cup:line(orange,4,'M14 10H4Q4 27 20 27M34 10H44Q44 27 28 27')
    +line(cream,2,'M14 9H4Q4 23 15 25M34 9H44Q44 23 33 25')
    +face(orange,'M20 25H28V34L35 38H13L20 34Z')+face(gold,'M10 5H38Q37 29 24 31Q11 29 10 5')
    +face(cream,'M13 7H18Q17 20 22 27Q15 23 13 7')+face(orange,'M34 7H38Q36 26 27 29Q32 24 34 7')
    +line(cream,3,'M10 5H38M23 31V34')+face(bronze,'M24 10l3 5 5 1-4 4 1 5-5-3-5 3 1-5-4-4 5-1Z')
    +face(blue,'M12 37H36L39 45H9Z')+line(gold,3,'M17 41H31')
};

export function emblem(kind,size=40){
  const id=typeof kind==='string'&&Object.hasOwn(pins,kind)?kind:'star';
  const extent=Number.isFinite(size)?Math.max(8,Math.min(size,256)):40;
  return `<svg class="prl-mark prl-mark-${id}" width="${extent}" height="${extent}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" stroke-linejoin="round" stroke-linecap="round">${pins[id]}</svg>`;
}

// Three builds the surfaces. A small, depth-tested software pass renders the
// trophy on 2D-only devices too, without borrowing the race's WebGL context.
function prizeMesh(coin){
  const vertices=[], triangles=[];
  function append(geometry,material){
    const start=vertices.length/7;
    const {position,normal}=geometry.attributes;
    for(let i=0;i<position.count;i++){
      vertices.push(position.getX(i),position.getY(i),position.getZ(i),
        normal.getX(i),normal.getY(i),normal.getZ(i),material);
    }
    for(const index of geometry.index.array)triangles.push((index+start)*6);
    geometry.dispose();
  }
  const turn=(profile,material=0)=>append(new LatheGeometry(profile.map(([x,y])=>new Vector2(x,y)),40),material);
  if(coin){
    // Double-sided minted disc. Recess the field and raise both rims and the C.
    const section=[[0,-5],[34,-5],[36,-8],[40,-8],[44,-5],[44,5],[40,8],[36,8],[34,5],[0,5]];
    append(new LatheGeometry(section.map(([x,y])=>new Vector2(x,y)),32).rotateX(Math.PI/2),0);
    for(const side of [-1,1]){
      const arc=Array.from({length:16},(_,i)=>{
        const a=.72+(Math.PI*2-1.44)*i/15;
        return new Vector3((Math.cos(a)*19+1)*side,Math.sin(a)*19,side*6);
      });
      append(new TubeGeometry(new CatmullRomCurve3(arc),20,4.3,6,false),2);
    }
    return {vertices,triangles};
  }
  // Polished foot, blue enamel plinth, stem, outer shell, rolled rim and inside.
  turn([[0,-44],[22,-44],[23,-43],[23,-41],[21,-40],[0,-40]]);
  turn([[21,-40],[20,-31],[18,-29],[0,-29]],1);
  turn([[0,-30],[20,-30],[20,-28],[13,-26],[10,-24],[7,-20],[5,-14],[5,-10],[10,-8],[10,-6],[8,-5],
    [13,-3],[18,1],[21,6],[24,14],[26,23],[27,32],[28,34],[29,35],[29,37],[28,38],[25,38],[24,36],
    [24,32],[23,23],[21,15],[16,7],[10,2],[0,0]]);
  for(const side of [-1,1]){
    const path=new CatmullRomCurve3([[25,27],[41,28],[40,17],[34,8],[23,3],[17,0]].map(([x,y])=>new Vector3(x*side,y,0)));
    append(new TubeGeometry(path,22,2.8,8,false),0);
  }
  // A raised ten-point medallion follows the taper of the front surface.
  function badge(r,z,material){
    const offset=vertices.length/7;
    vertices.push(0,17,z,0,-.22,.98,material);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5, R=(i%2?.49:1)*r, x=R*Math.sin(a), y=R*Math.cos(a);
      vertices.push(x,17+y,z+.23*y-x*x/50,0,-.22,.98,material);
      triangles.push(offset*6,(offset+i+1)*6,(offset+1+(i+1)%10)*6);
    }
  }
  badge(15,26,1);
  badge(11,26.8,2);
  return {vertices:new Float32Array(vertices),triangles:new Uint16Array(triangles)};
}

// Orthographic projection, interpolated studio reflections and z buffer.
function prizeRenderer(context,coin=false){
  const {vertices,triangles}=prizeMesh(coin);
  const edge=context.canvas.width, pixels=context.createImageData(edge,edge);
  const depth=new Float32Array(edge*edge), points=new Float32Array(vertices.length*6/7);
  return (angle,pitch)=>{
    const c=Math.cos(angle), s=Math.sin(angle), cp=Math.cos(pitch), sp=Math.sin(pitch);
    const scale=edge/106;
    pixels.data.fill(0);depth.fill(-Infinity);
    for(let i=0,j=0;i<vertices.length;i+=7,j+=6){
      const x=vertices[i],y=vertices[i+1],z=vertices[i+2],rz=c*z-s*x;
      points[j]=edge/2+scale*(c*x+s*z);
      points[j+1]=edge/2-scale*(cp*y-sp*rz+2);
      points[j+2]=cp*rz+sp*y;
      const nx=vertices[i+3],ny=vertices[i+4],nz=vertices[i+5];
      const u=c*nx+s*nz, v=cp*ny-sp*(c*nz-s*nx), w=sp*ny+cp*(c*nz-s*nx);
      const diffuse=Math.max(0,-.42*u+.72*v+.54*w);
      const bevel=Math.pow(Math.abs(v),6);
      const highlight=Math.pow(Math.max(0,-.49*u+.02*v+.87*w),26)
        +Math.pow(Math.max(0,.79*u+.17*v+.59*w),38)+.35*bevel;
      const light=(coin ? .56 : .37)+.7*diffuse+.14*Math.cos(9*u+3*v)+.17*bevel;
      const material=vertices[i+6];
      if(material===0){
        points[j+3]=325*light+230*highlight;
        points[j+4]=220*light-32+193*highlight;
        points[j+5]=86*light-49+158*highlight;
      }else if(material===1){
        points[j+3]=28*light+28*highlight;
        points[j+4]=57*light+55*highlight;
        points[j+5]=99*light+79*highlight;
      }else{
        points[j+3]=255;points[j+4]=246;points[j+5]=170;
      }
    }
    for(let i=0;i<triangles.length;i+=3){
      const a=triangles[i], b=triangles[i+1], d=triangles[i+2];
      const x=points[a], y=points[a+1], bx=points[b], by=points[b+1], dx=points[d], dy=points[d+1];
      const area=(bx-x)*(dy-y)-(by-y)*(dx-x);
      if(Math.abs(area)<.001)continue;
      const x0=Math.max(0,Math.ceil(Math.min(x,bx,dx))),x1=Math.min(edge-1,Math.max(x,bx,dx));
      const y0=Math.max(0,Math.ceil(Math.min(y,by,dy))),y1=Math.min(edge-1,Math.max(y,by,dy));
      for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){
        const wb=((px-x)*(dy-y)-(py-y)*(dx-x))/area;
        const wd=((py-y)*(bx-x)-(px-x)*(by-y))/area;
        const wa=1-wb-wd;
        if(wa<-.0001||wb<-.0001||wd<-.0001)continue;
        const k=py*edge+px,z=wa*points[a+2]+wb*points[b+2]+wd*points[d+2];
        if(z<=depth[k])continue;
        depth[k]=z;
        for(let m=0;m<3;m++)pixels.data[4*k+m]=wa*points[a+3+m]+wb*points[b+3+m]+wd*points[d+3+m];
        pixels.data[4*k+3]=255;
      }
    }
    context.putImageData(pixels,0,0);
  };
}


// Share the rotating mesh across flights. One low resolution disc per angle,
// never a WebGL context per coin. Cut off the cache at one half turn.
let mint;
function coinFrame(doc,index){
  if(!mint){
    const work=doc.createElement('canvas');
    work.width=work.height=88;
    const context=work.getContext('2d');
    if(!context)return null;
    mint={work,draw:prizeRenderer(context,true),frames:[]};
  }
  const step=index%24;
  if(!mint.frames[step]){
    const face=doc.createElement('canvas');
    face.width=face.height=88;
    const paint=face.getContext('2d');
    if(!paint)return null;
    mint.draw(step*Math.PI/24,.19);
    paint.drawImage(mint.work,0,0);
    mint.frames[step]=face;
  }
  return mint.frames[step];
}

// The depth component moves the coin towards the camera, then back into the HUD.
export function coinPath(t,i,start,end,width){
  const arc=Math.sin(t*Math.PI),depth=arc*(.41+.045*(i%3));
  const bend=Math.max(0,width-Math.max(start.x,end.x)-25);
  return {
    x:start.x+(end.x-start.x)*t+arc*bend*(.78+.085*(i%3)),
    y:start.y+(end.y-start.y)*t*t*(2-t)-arc*(3+(i%4)*3),
    scale:(.65+.32*arc)/(1-depth)
  };
}

function coinBurst(lane,slot,target,count,lag,play,later,sound,showBalance){
  const doc=lane.ownerDocument,win=doc.defaultView;
  const box=lane.getBoundingClientRect(),from=slot.getBoundingClientRect(),to=target.getBoundingClientRect();
  if(!box.width||!to.width||!from.width)return null;
  const start={x:from.left+from.width/2-box.left,y:from.top+from.height*.52-box.top};
  const end={x:to.left+16-box.left,y:to.top+to.height/2-box.top};
  const layer=doc.createElement('canvas'),dpr=Math.min(2,win.devicePixelRatio||1);
  layer.width=Math.ceil(box.width*dpr);layer.height=Math.ceil(box.height*dpr);
  layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none';
  const ctx=layer.getContext('2d');
  if(!ctx||!coinFrame(doc,0))return null;
  ctx.scale(dpr,dpr);lane.append(layer);
  const glow=ctx.createRadialGradient(0,0,2,0,0,34);
  glow.addColorStop(0,'#fff7ad94');glow.addColorStop(.52,'#ffad2c40');glow.addColorStop(1,'#ff920000');
  const duration=570,spacing=58,last=duration+(count-1)*spacing;
  const point=(t,i)=>coinPath(t,i,start,end,box.width);
  const deadline=win.performance.now()+lag;
  let frame=0,awarded=0;
  function step(now){
    const elapsed=now-deadline;
    ctx.clearRect(0,0,box.width,box.height);
    for(let i=0;i<count;i++){
      const t=(elapsed-spacing*i)/duration;
      if(t<0||t>=1)continue;
      const {x,y,scale}=point(t,i);
      const trail=point(Math.max(0,t-.22),i);
      const paint=ctx.createLinearGradient(trail.x,trail.y,x,y);
      paint.addColorStop(0,'#ff812000');paint.addColorStop(1,'#ffe276de');
      ctx.save();ctx.strokeStyle=paint;ctx.lineWidth=3*scale;ctx.beginPath();ctx.moveTo(trail.x,trail.y);ctx.lineTo(x,y);ctx.stroke();
      ctx.translate(x,y);ctx.rotate(-.42+.64*t);ctx.scale(scale,scale);
      ctx.fillStyle=glow;ctx.fillRect(-34,-34,68,68);
      const coin=coinFrame(doc,Math.round(t*48)+i*13);
      if(coin)ctx.drawImage(coin,-17,-17,34,34);
      ctx.restore();
    }
    const hits=Math.min(count,1+Math.floor((elapsed-duration)/spacing));
    if(hits>awarded){awarded=hits;showBalance(hits/count);}
    if(elapsed<last)frame=win.requestAnimationFrame(step);
  }
  later(lag,()=>{frame=win.requestAnimationFrame(step);});
  later(lag+duration,()=>sound('coins'));
  const hit={scale:'1.12',backgroundColor:'#aa5a05',color:'#fff',boxShadow:'0 0 22px #ffbb28',offset:.32};
  play(target,[{scale:'1'},hit,{scale:'1'}],300,lag+duration-45);
  if(count>4)play(target,[{scale:'1'},hit,{scale:'1'}],245,lag+last-16);
  for(let i=0;i<9;i++){
    const a=2*Math.PI*i/9;
    const glint=doc.createElement('i');glint.className='coin-glint';
    glint.style.left=end.x+'px';glint.style.top=end.y+'px';lane.append(glint);
    play(glint,[{opacity:1,transform:'scale(.5)'},{opacity:1,offset:.34},
      {opacity:0,transform:'translate('+Math.cos(a)*38+'px,'+Math.sin(a)*27+'px) scale(1.4)'}],340,lag+last-30);
  }
  return ()=>win.cancelAnimationFrame(frame);
}

// Every animation is decorative. No timers resolve game state or confer prizes.
const openings=new WeakMap();
const rewardIcon=new Map([
  ['cup','cup'],['league','cup'],['gift','gift'],['coin','coin'],
  ['invite','invite'],['car','flag'],['card','card']
]);

export function animateReward(root,{kind='cup',credits=0,cards=0,reduced=false,end,won=false,event=null,special=false,sound=()=>{}}={}){
  if(!root?.querySelector)return ()=>{};
  openings.get(root)?.();
  const slot=root.querySelector('[data-prize-art]');
  if(!slot)return ()=>{};
  const doc=root.ownerDocument, win=doc.defaultView;
  const media=win.matchMedia?.('(prefers-reduced-motion: reduce)');
  const icon=rewardIcon.get(kind)||'cup';
  const stage=doc.createElement('div');
  stage.className='prl-fx-stage';
  stage.setAttribute('aria-hidden','true');
  stage.innerHTML=`<div class="prl-fx-beams"></div><div class="prl-fx-object">${emblem(icon,84)}</div>`;
  slot.append(stage);
  const object=stage.querySelector('.prl-fx-object');
  // Keep the live thumbnail so a slow garage render can replace its fallback.
  const car=kind==='car'&&slot.querySelector('.pilot-mini');
  if(car)object.replaceChildren(car);
  let raf=0,timer=0,done=false,render;
  const runs=new Set(),delays=[];
  const wallet=root.querySelector('[data-prize-wallet]');
  const delivery=root.querySelector('.new-arrival');
  const race=root.dataset.kind==='race';
  const intro=race?(special?620:360):0;
  const lane=doc.createElement('div');
  lane.className='prl-fx-overlay';lane.setAttribute('aria-hidden','true');
  const showEnd=()=>{if(wallet&&Number.isFinite(end))wallet.textContent=end+' CR';};
  const later=(ms,fn)=>delays.push(win.setTimeout(()=>{if(!done&&root.isConnected)fn();},ms));
  const skip=doc.createElement('button');
  skip.type='button';skip.className='skip-prize';
  skip.setAttribute('aria-label','Omitir animación y ver el premio');
  const meters=[];
  let cancelBurst;
  // The transaction has already settled. Jumping to the last frame never runs an action.

  const stop=()=>{
    if(done)return;
    done=true;
    for(const delay of delays)win.clearTimeout(delay);
    cancelBurst?.();
    meters.forEach(([bar,value])=>{bar.value=value;});
    showEnd();
    root.classList.remove('finish-beat','prize-playing');
    lane.remove();skip.remove();

    stage.classList.remove('prl-fx-live');
    win.cancelAnimationFrame(raf);
    win.clearTimeout(timer);
    for(const item of runs)item.cancel();
    runs.clear();
    if(render){render(-.08,.21);render=null;}


    root.removeEventListener('keydown',stop);
    doc.removeEventListener('visibilitychange',stop);
    media?.removeEventListener?.('change',stop);
    win.removeEventListener('resize',stop);
  };
  const dispose=()=>{
    stop();
    stage.remove();
    root.removeEventListener('close',dispose);
    if(openings.get(root)===dispose)openings.delete(root);
  };
  openings.set(root,dispose);
  root.addEventListener('close',dispose,{once:true});

  if(won&&race&&icon==='cup'){
    stage.classList.add('winner-silk');
    stage.insertAdjacentHTML('afterbegin',duelFlag({isPlayer:true},!reduced));
    const design=trophyDesign(event);
    if(design){
      object.insertAdjacentHTML('beforeend',`<prl-victory-cup data-design="${design.key}" data-tier="${design.tier}" ${reduced?'data-still':''}></prl-victory-cup>`);
    }
  }
  if(icon==='cup'){
    try{
      const canvas=doc.createElement('canvas');
      canvas.width=canvas.height=192;
      const context=canvas.getContext('2d');
      if(context){
        const draw=prizeRenderer(context);
        draw(-.08,.21);
        const placeholder=object.querySelector('svg');
        if(placeholder)placeholder.replaceWith(canvas);
        else object.prepend(canvas);
        render=draw;
      }
    }catch{ /* Keep the enamel cup on minimal canvas implementations. */ }
  }
  if(reduced||media?.matches||doc.hidden||!object.animate||!win.requestAnimationFrame){
    render=null;
    showEnd();
    return dispose;
  }
  root.append(lane,skip);
  root.classList.add('prize-playing');
  skip.addEventListener('click',event=>{
    event.stopPropagation();stop();
    root.querySelector('.pilot-launch')?.focus({preventScroll:true});
  });
  root.addEventListener('keydown',stop);
  doc.addEventListener('visibilitychange',stop);
  media?.addEventListener?.('change',stop);
  win.addEventListener('resize',stop);
  stage.classList.add('prl-fx-live');

  const play=(node,frames,duration,delay=0,easing='ease-out')=>{
    const animation=node.animate(frames,{duration,delay,easing,fill:'backwards'});
    runs.add(animation);
    animation.onfinish=()=>runs.delete(animation);
  };
  if(render){
    const start=win.performance.now()+intro;
    let then=-Infinity;
    const drawFrame=now=>{
      if(done)return;
      if(!stage.isConnected){dispose();return;}
      const t=Math.min(1,Math.max(0,(now-start)/820));
      if(now-then>=30||t===1){
        // Soft overshoot at the end of the three-quarter turn.
        render(-.08-3.72*Math.pow(1-t,3)+.31*Math.sin(t*Math.PI*2),.21+.24*(1-t));
        then=now;
      }
      if(t<1)raf=win.requestAnimationFrame(drawFrame);
      else render=null;
    };
    raf=win.requestAnimationFrame(drawFrame);
  }
  const enter=(node,at,ms=280)=>{
    if(node)play(node,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],ms,at);
  };
  const pulse=(node,at)=>play(node,[{scale:'1'},{scale:'1.12',offset:.4},{scale:'1'}],230,at);
  if(race){
    const banner=doc.createElement('div');
    banner.className='finish-ribbon';
    banner.textContent=won?'1.º  /  ¡Victoria!':root.querySelector('h2').textContent;
    lane.append(banner);
    play(banner,[{transform:'translateX(-105%) skew(-12deg)'},{transform:'translateX(0) skew(-12deg)',offset:.27},
      {transform:'translateX(0) skew(-12deg)',offset:.77},{transform:'translateX(105%) skew(-12deg)'}],intro);
    root.classList.add('finish-beat');
    later(intro,()=>root.classList.remove('finish-beat'));
    if(won)sound('podium');
    enter(root.querySelector('.pilot-opening'),intro-20,235);
  }
  if(delivery){
    // Fan the ten earned cards towards the centre of the turntable.
    for(let i=0;i<10;i++){
      const piece=doc.createElement('span');
      piece.className='award-piece';
      piece.innerHTML=emblem('card',42);
      stage.append(piece);
      const dx=(i-4.5)*27,tilt=(i-4.5)*7;
      play(piece,[
        {opacity:0,transform:'translate('+dx+'px,34px) rotate('+tilt+'deg) scale(.4)'},
        {opacity:1,transform:'translate('+dx+'px,'+Math.abs(tilt)*.52+'px) rotate('+tilt+'deg)',offset:.26},
        {opacity:1,transform:'translate(0,-6px) rotate(0) scale(1.22)',offset:.84},
        {opacity:0,transform:'translate(0,-8px) scale(.3)'}
      ],440,i*14,'ease-in-out');
    }
    later(420,()=>sound('ignition'));
    const row=delivery.querySelector('.lineup'),bay=row.querySelector('.latest');
    const glow=doc.createElement('div');glow.className='garage-lights';stage.append(glow);
    play(glow,[{opacity:0},{opacity:1,offset:.24},{opacity:.24,offset:.5},{opacity:.95,offset:.66},{opacity:0}],600,760);
    enter(row,1050);enter(delivery.querySelector('.added'),1700);
    enter(delivery.querySelector('.club-ticket'),1840);
    for(const b of delivery.querySelectorAll('button'))enter(b,2030);
    // Move a copy of the awarded miniature into the actual empty bay.
    const from=slot.getBoundingClientRect(),to=bay.getBoundingClientRect(),box=lane.getBoundingClientRect();
    const parked=bay.querySelector('img');
    const flying=parked.cloneNode();flying.hidden=false;flying.className='parking-car';
    flying.style.cssText='width:'+from.width+'px;height:'+from.height+'px;left:'+(from.left-box.left)+'px;top:'+(from.top-box.top)+'px';
    lane.append(flying);
    later(1180,()=>{if(parked.src)flying.src=parked.src;});
    const dx=to.left+to.width/2-from.left-from.width/2,dy=to.top+to.height/2-from.top-from.height/2;
    play(flying,[{transform:'scale(.94)',opacity:0},
      {transform:'scale(.84)',opacity:1,offset:.14},
      {transform:'translate('+dx+'px,'+dy+'px) scale('+Math.min(to.width/from.width,to.height/from.height)+')',opacity:1}],485,1210,'cubic-bezier(.25,.8,.28,1)');
    later(1695,()=>{flying.remove();sound('settled');});
    enter(bay,1600,150);pulse(bay,1695);
  }
  play(object,[
    {transform:'translateY(12px) scale(.58)',opacity:.32},
    {transform:'translateY(-2px) scale(1.09)',opacity:1,offset:.64},
    {transform:'translateY(0) scale(1)',opacity:1}
  ],delivery?655:430,delivery?460:intro);

  // Confetti breaks away from the object and slows as it reaches the edges.
  for(let i=0;i<(special?32:18);i++){
    const bit=doc.createElement('i');
    bit.className='prl-fx-bit';
    bit.style.backgroundColor=[cyan,gold,cream,lime][i%4];
    lane.append(bit);
    const dx=(i%2?1:-1)*(82+((i*29)%116)),dy=(i%7-3)*33;
    bit.style.top='35%';bit.style.zIndex='1';
    play(bit,[
      {opacity:0,transform:'translate(0,0) scale(.45)'},
      {opacity:1,offset:.26},
      {opacity:.94,transform:`translate(${dx*.8}px,${dy-9}px) rotate(${i*52}deg)`,offset:.66},
      {opacity:0,transform:`translate(${dx}px,${dy+8}px) rotate(${i*60}deg) scale(.4)`}
    ],670+(i%4)*83,(delivery?460:intro)+85+(i%3)*34);
  }

  const fly=(icon,target,count,lag)=>{
    if(!target)return;
    const source=slot.getBoundingClientRect(),dest=target.getBoundingClientRect(),box=lane.getBoundingClientRect();
    if(!dest.width||!source.width||dest.top>=box.bottom)return;
    const x=source.left+source.width/2-box.left,y=source.top+source.height*.56-box.top;
    const tx=dest.left+dest.width/2-box.left,ty=dest.top+dest.height/2-box.top;
    const side=icon==='coin'?box.width-24:24;
    for(let i=0;i<count;i++){
      const pin=doc.createElement('span');pin.className='prl-fx-token';
      pin.innerHTML=emblem(icon,24);lane.append(pin);
      const via=side+(i%3-1)*7;
      const frame=(a,b,k,r,o,offset)=>({opacity:o,offset,transform:'translate('+a+'px,'+b+'px) rotate('+r+'deg) scale('+k+')'});
      play(pin,[frame(x,y,.35,-30,0,0),frame((x+via)/2,y-18-i*3,1.2,15,1,.22),
        frame(via,y+(ty-y)*.29,1,30,1,.47),frame(via,y+(ty-y)*.84,.92,-10,1,.76),
        frame(tx,ty,.55,0,0,1)],485,lag+52*i,'ease-in-out');
    }
    pulse(target,lag+400);
  };
  const cashAt=intro+(special?435:255);
  const cardsAt=cashAt+(credits?840:30);
  const complete=delivery?2310:cards?cardsAt+790:cashAt+1230;
  if(credits&&wallet){
    const count=Math.min(8,Math.max(3,Math.ceil(credits/20)));
    const deposit=fraction=>{wallet.textContent=Math.round(end-credits*(1-fraction))+' CR';};
    try{cancelBurst=coinBurst(lane,slot,wallet,count,cashAt,play,later,sound,deposit);}
    catch{ /* Use the original SVG tokens when canvas is unavailable. */ }
    if(!cancelBurst){
      fly('coin',wallet,count,cashAt);
      later(cashAt+485,()=>{sound('coins');showEnd();});
    }
  }else showEnd();
  if(cards){
    for(const note of root.querySelectorAll('.award-source'))enter(note,cardsAt+280,190);
    const targets=root.querySelectorAll('.pit-award');
    for(const row of targets){
      const bar=row.querySelector('progress');
      const amount=Number.parseInt(row.querySelector('.celebration-card-count')?.textContent,10);
      if(!bar||!amount)continue;
      const fill=row.querySelector('.car-meter');
      if(fill){
        fill.style.animation='none';
        for(const [i,layer] of fill.querySelectorAll('i').entries()){
          layer.style.animation='none';
          play(layer,[{transform:'scaleX(var(--from))'},{transform:'scaleX(var(--to))'}],430,cardsAt+190+i*135,'ease-in-out');
        }
      }
      const final=bar.value;
      meters.push([bar,final]);bar.value=Math.max(0,final-amount);
      const count=Math.min(amount,4);
      for(let i=1;i<=count;i++)later(cardsAt+384+52*i,()=>{bar.value=Math.max(0,final-amount+Math.round(amount*i/count));});
      enter(row,cardsAt-90,250);
      play(row,[{scale:'1'},{scale:'1.025',borderColor:'#8af9ff',boxShadow:'0 0 18px #12ccff77',offset:.45},{scale:'1'}],320,cardsAt+360);
    }
    fly('card',targets[0]?.querySelector('b')||root.querySelector('[data-prize-cards]'),Math.min(cards,4),cardsAt);
    later(cardsAt+430,()=>sound('settled'));
  }
  if(race){
    enter(root.querySelector('.pit-prize-stats'),cashAt-110);
    for(const node of root.querySelectorAll('.pilot-opening>button,.pilot-motor,.pilot-upnext'))enter(node,complete-250,240);
  }
  timer=win.setTimeout(stop,complete);
  return dispose;
}
