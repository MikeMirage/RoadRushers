// Cosmetic only. Determine the displayed balance from the settled receipt,
// even when one frame accounts for several arrivals.
export function currencyWave(amount,gem=false){
  if(!Number.isFinite(amount)||amount<=0)return [];
  const count=Math.min(amount,gem?14:32,Math.ceil(4+Math.sqrt(amount)*1.48));
  const groups=Math.min(9,Math.ceil(count/2));
  return Array.from({length:count},(_,i)=>{
    const group=Math.floor(i*groups/count);
    const hit=495+group*60+[0,9,-8,15,-5,3,-11,9,0][group]+((i*11)%29);
    const duration=455+(i*47)%78;
    return {hit,launch:Math.max(0,hit-duration),i};
  }).sort((a,b)=>a.hit-b.hit);
}

// Broad, depth-staggered arcs keep the centre of the screen readable.
export function coinPath(t,i,start,end,width){
  const arc=Math.sin(t*Math.PI),depth=arc*(.36+.045*(i%4));
  const span=Math.max(0,width-Math.max(start.x,end.x)-28);
  const sweep=arc*span*(.58+.052*((i*5)%8));
  return {
    x:start.x+(end.x-start.x)*t+sweep,
    y:start.y+(end.y-start.y)*t*t*(2-t)-arc*(3+(i%4)*4),
    scale:(.61+.32*arc)/(1-depth)
  };
}

const facets=[[0,-14],[10,-13],[17,-4],[0,16],[-17,-4],[-10,-13]];
function drawGem(ctx,turn){
  ctx.scale(.42+.58*Math.abs(Math.cos(turn)),1);
  const palette=['#eed8ff','#b677ff','#7830ed','#b43cfa','#fae4ff','#cf89ff'];
  for(let i=0;i<6;i++){
    ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(...facets[i]);ctx.lineTo(...facets[(i+1)%6]);
    ctx.fillStyle=palette[i];ctx.fill();
  }
  ctx.fillStyle='#e7baff';ctx.beginPath();ctx.moveTo(-7,-4);ctx.lineTo(7,-4);ctx.lineTo(0,16);ctx.fill();
}

function shine(ctx,x,y,r){
  ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x-r*.2,y-r*.2);ctx.lineTo(x,y-r*1.4);
  ctx.lineTo(x+r*.2,y-r*.2);ctx.lineTo(x+r,y);ctx.lineTo(x+r*.2,y+r*.2);
  ctx.lineTo(x,y+r*1.4);ctx.lineTo(x-r*.2,y+r*.2);ctx.fill();
}

const flights=new WeakMap();
export function showCurrency(root,source,receipt,{sound=()=>{},reduced=false,delay=0,coinFrame}={}){
  flights.get(root)?.();
  const doc=root.ownerDocument,win=doc.defaultView;
  const media=win.matchMedia?.('(prefers-reduced-motion: reduce)');
  const streams=[];
  for(const gem of [false,true]){
    const amount=gem?receipt.gems:receipt.credits;
    const end=gem?receipt.gemsAfter:receipt.balanceAfter;
    const target=root.querySelector(gem?'[data-gem-balance]':'[data-prize-wallet],[data-credit-balance],[data-celebration-wallet],.rw-total');
    if(!target||!(amount>0)||!Number.isFinite(end)||end<amount)continue;
    const base=target.closest(gem?'.pilot-gems':'.pilot-wallet,.rw-wallet')||target;
    const text=n=>{target.textContent=n+(gem?'':' CR');};
    text(end);
    streams.push({target,base,text,amount,end,gem,wave:currencyWave(amount,gem),hits:0,lastTap:-Infinity});
  }
  if(!streams.length||!source||reduced||media?.matches||doc.hidden||!win.requestAnimationFrame)return;
  const rect=source.getBoundingClientRect();
  if(!rect.width)return;
  const layer=doc.createElement('canvas');
  layer.setAttribute('aria-hidden','true');
  layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:80';
  const ctx=layer.getContext('2d');
  if(!ctx)return;
  root.append(layer);
  let frame=0,stopped=false;
  function finish(){
    if(stopped)return;
    stopped=true;
    win.cancelAnimationFrame(frame);
    for(const s of streams){s.text(s.end);s.flash?.cancel();}
    layer.remove();flights.delete(root);
    root.removeEventListener('close',finish);
    doc.removeEventListener('visibilitychange',finish);
    win.removeEventListener('resize',finish);
    media?.removeEventListener?.('change',finish);
  }
  const box=layer.getBoundingClientRect();
  if(!box.width||!box.height){finish();return;}
  const dpr=Math.min(2,win.devicePixelRatio||1,Math.sqrt(1800000/(box.width*box.height)));
  layer.width=Math.ceil(box.width*dpr);layer.height=Math.ceil(box.height*dpr);
  ctx.scale(dpr,dpr);
  const start={x:rect.left+rect.width/2-box.left,y:rect.top+rect.height*.53-box.top};
  const startAt=win.performance.now()+delay;
  for(const s of streams){
    const icon=s.base.querySelector('.prl-mark-coin,.lilac-gem')||s.target;
    const to=icon.getBoundingClientRect();
    if(!to.width){finish();return;}
    s.dest={x:to.left+to.width/2-box.left,y:to.top+to.height/2-box.top};
    s.lag=s.gem&&streams.length>1?155:0;
    s.color=s.gem?'#c67cff':'#ffcc42';
    s.glow=ctx.createRadialGradient(0,0,3,0,0,30);
    s.glow.addColorStop(0,s.color+'9b');s.glow.addColorStop(1,s.color+'00');
    s.text(s.end-s.amount);
  }
  flights.set(root,finish);
  root.addEventListener('close',finish);
  doc.addEventListener('visibilitychange',finish);
  win.addEventListener('resize',finish);
  media?.addEventListener?.('change',finish);

  function draw(s,ms){
    const {wave,gem,color,dest}=s;
    let hits=0;
    for(const {launch,hit,i} of wave){
      if(ms<launch)continue;
      if(ms>=hit){hits++;continue;}
      const t=(ms-launch)/(hit-launch);
      const point=u=>{
        const path=coinPath(u,i,start,dest,box.width);
        if(gem){
          // Give the gems their own arc, clear of the stream of credits.
          const bend=Math.max(0,Math.min(start.x,dest.x)-22);
          path.x=start.x+(dest.x-start.x)*u-Math.sin(Math.PI*u)*bend*(.52+.1*(i%5));
        }
        return path;
      };
      const {x,y,scale}=point(t),tail=point(Math.max(0,t-.13));
      const size=scale*(.53+.08*(i%5));
      ctx.save();
      ctx.strokeStyle=color+'80';ctx.lineWidth=2*size;
      ctx.beginPath();ctx.moveTo(tail.x,tail.y);ctx.lineTo(x,y);ctx.stroke();
      ctx.translate(x,y);ctx.rotate(-.48+.83*t);ctx.scale(size,size);
      ctx.fillStyle=s.glow;ctx.fillRect(-30,-30,60,60);
      if(gem)drawGem(ctx,t*6+i);
      else ctx.drawImage(coinFrame(doc,Math.round(t*48)+i*13),-17,-17,34,34);
      if((i+Math.floor(t*7))%6===0){ctx.fillStyle='white';shine(ctx,-7,-6,5);}
      ctx.restore();
    }
    const last=wave.at(-1).hit;
    if(hits>s.hits){
      const final=hits===wave.length;
      s.hits=hits;
      s.text(s.end-s.amount+Math.floor(s.amount*hits/wave.length));
      if(final||ms-s.lastTap>=48){
        s.lastTap=ms;
        sound(final?'chip-stack':gem?'gem-chip':'chip');
        s.flash?.cancel();
        s.flash=s.base.animate?.([{scale:'1.13',color:'#fff',filter:'drop-shadow(0 0 7px '+color+')'},
          {scale:'1',filter:'drop-shadow(0 0 0 transparent)'}],{duration:final?265:145,easing:'ease-out'});
      }
    }
    const since=ms-last;
    if(hits&&since<310){
      ctx.save();ctx.translate(dest.x,dest.y);
      const age=Math.max(0,since/310),radius=15+age*38;
      ctx.globalAlpha=1-age;ctx.fillStyle=color;
      for(let i=0;i<11;i++){
        const angle=i*2.4+ms*.002;
        const r=radius*(.66+.16*(i%4));
        shine(ctx,Math.cos(angle)*r,Math.sin(angle)*r*.72,1.7+i%3);
      }
      ctx.restore();
    }
    return since<310;
  }

  function tick(now){
    if(!root.isConnected||streams.some(s=>!s.target.isConnected)){finish();return;}
    if(now<startAt){frame=win.requestAnimationFrame(tick);return;}
    ctx.clearRect(0,0,box.width,box.height);
    let active=false;
    try{
      for(const s of streams)if(draw(s,now-startAt-s.lag))active=true;
    }catch{finish();return;} // A missing graphics context must never strand a partial balance.
    if(active)frame=win.requestAnimationFrame(tick);
    else finish();
  }
  frame=win.requestAnimationFrame(tick);
  return finish;
}
