const tau=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x));
const random=Math.random;
function cube(tint){
  // Bake the three illuminated faces once, then project hundreds of copies.
  const atlas=document.createElement('canvas');
  atlas.width=atlas.height=48;
  const c=atlas.getContext('2d');
  function face(points,light){
    c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.closePath();c.fillStyle=tint;c.fill();c.fillStyle=light;c.fill();
  }
  face([[4,12],[24,2],[44,12],[24,23]],'#ffffffbd');
  face([[4,12],[24,23],[24,46],[4,34]],'#ffffff18');
  face([[44,12],[24,23],[24,46],[44,34]],'#13063a47');
  return atlas;
}

export function packEffects(stage){
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
  if(!c)return {explode(){},form(){},strike(){},edge(){},stop(){}};
  canvas.className='pack-energy';
  stage.append(canvas);
  const tint=getComputedStyle(stage).getPropertyValue('--foil').trim()||'#ffbf43';
  const sprite=cube(tint);
  const jobs=[];
  let raf=0;
  function paint(now){
    raf=0;
    const w=stage.clientWidth,h=stage.clientHeight,d=Math.min(2,devicePixelRatio);
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
      canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);c.setTransform(d,0,0,d,0,0);
    }
    c.clearRect(0,0,w,h);
    for(let i=jobs.length-1;i>=0;i--){
      const job=jobs[i],t=clamp((now-job.start)/job.duration);
      c.save();job.draw(t,w,h);c.restore();
      if(t>=1)jobs.splice(i,1);
    }
    if(jobs.length)raf=requestAnimationFrame(paint);
  }
  function run(duration,draw){
    jobs.push({duration,start:performance.now(),draw});
    if(!raf)raf=requestAnimationFrame(paint);
  }
  function flare(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'white');g.addColorStop(.15,color);g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function explode(tier){
    const sparks=Array.from({length:48+36*tier},(_,i)=>({a:i*2.4,r:.22+random()*.94,v:1+random(),s:1+random()*4}));
    run(1040,(t,w,h)=>{
      const r=Math.min(w,h),p=1-(1-t)**3;
      c.translate(w/2,h/2);
      c.globalCompositeOperation='lighter';
      c.globalAlpha=(1-t)**2;
      flare(0,0,r*(.45+p*.58),tint);
      c.save();c.scale(1,.11);flare(0,0,r*1.6,tint);c.restore();
      for(let i=0;i<3;i++){
        c.strokeStyle=i===1?'white':tint;
        c.lineWidth=(1-t)*(i===0?12:2)+.5;
        c.beginPath();c.arc(0,0,r*(.04+p*(.74-i*.09)),0,tau);c.stroke();
      }
      for(const s of sparks){
        const k=clamp(t*s.v),dist=r*s.r*(1-(1-k)**3);
        const x=Math.cos(s.a),y=Math.sin(s.a);
        c.globalAlpha=(1-k)**.6;
        c.strokeStyle=s.s>3?tint:'white';c.lineWidth=s.s*(1-k)+.1;
        c.beginPath();c.moveTo(dist*x,dist*y);
        const tail=dist*(.62+.38*k);
        c.lineTo(tail*x,tail*y);c.stroke();
      }
    });
  }
  function form(el,duration,tier){
    const b=el.getBoundingClientRect();
    const cols=6+2*tier,rows=Math.round(cols*b.height/b.width),size=b.width/cols;
    const points=Array.from({length:cols*rows},(_,i)=>({
      x:(i%cols+.5)*size-b.width/2,y:(Math.floor(i/cols)+.5)*b.height/rows-b.height/2,
      a:random()*tau,dist:1.1+random()*1.1,delay:.26*random(),z:random()
    }));
    const x=b.left+b.width/2,y=b.top+b.height/2,r=b.width;
    run(duration,p=>{
      if(!p||p===1)return;
      c.save();c.translate(x,y);
      c.globalCompositeOperation='lighter';
      c.globalAlpha=Math.sin(p*Math.PI)*.64;
      flare(0,0,r*.84,tint);
      // Two orbiting ribbons taper into the assembling card.
      for(let arm=0;arm<2;arm++){
        c.beginPath();
        for(let j=0;j<50;j++){
          const a=arm*Math.PI+tau*(p*1.55-j*.013),d=r*(1-p)*(.55+j*.024);
          c.lineTo(Math.cos(a)*d,Math.sin(a)*d*.55-.35*Math.cos(a)*d);
        }
        c.strokeStyle=tint;c.lineWidth=2;c.stroke();
      }
      c.globalCompositeOperation='source-over';
      for(const point of points){
        const f=clamp((p-point.delay)/.55);
        if(!f)continue;
        const a=point.a+tau*(1.3*f),d=(1-f)**1.6*r*point.dist;
        const X=point.x*f+Math.cos(a)*d,Y=point.y*f+(Math.sin(a)*.72-.35*Math.cos(a))*d;
        const s=size*(.25+.6*point.z+.66*f);
        c.globalAlpha=clamp(f*5)*clamp((1-p)*6);
        c.drawImage(sprite,X-s/2,Y-s/2,s,s);
      }
      if(p>.76){
        c.globalCompositeOperation='lighter';
        c.globalAlpha=Math.sin((p-.76)/.24*Math.PI)*.88;
        c.scale(1,.26);flare(0,0,r,tint);
      }
      c.restore();
    });
  }
  function strike(el,tier,finale){
    const b=el.getBoundingClientRect(),r=b.width;
    const n=finale?108:10+tier*8;
    const sparks=Array.from({length:n},(_,i)=>({
      a:i*2.4,d:.55+.85*random(),size:1+random()*3,lag:.15*random()
    }));
    run(finale?1160:430+tier*46,t=>{
      c.translate(b.left+r/2,b.top+b.height/2);
      c.globalCompositeOperation='lighter';
      c.globalAlpha=(1-t)**5*.75;
      c.save();c.scale(1,.11);flare(0,0,r*1.5,tint);c.restore();
      if(tier>=3){
        c.globalAlpha=(1-t)**3*.66;
        c.strokeStyle=tint;c.lineWidth=2;
        c.beginPath();c.arc(0,0,(.12+.94*(1-(1-t)**4))*r,0,tau);c.stroke();
      }
      for(const s of sparks){
        const f=clamp((t-s.lag)*1.24);
        if(!f||f===1)continue;
        const x=Math.cos(s.a),y=Math.sin(s.a);
        const d=r*(.51+s.d*(1-(1-f)**2)*.61);
        const l=s.size*(1-f);
        c.globalAlpha=(1-f)*.92;c.strokeStyle=s.size>2.9?'white':tint;c.lineWidth=l;
        c.beginPath();c.moveTo(d*x,d*y*1.27);c.lineTo((d-l*5)*x,(d-l*5)*y*1.27);c.stroke();
        if(finale&&s.size>2.75){
          const x1=d*x*.84,y1=d*y*1.14;
          c.lineWidth=1.4;c.beginPath();c.moveTo(x1-l*2,y1);c.lineTo(x1+l*2,y1);
          c.moveTo(x1,y1-l*3);c.lineTo(x1,y1+l*3);c.stroke();
        }
      }
    });
  }
  function edge(el,color){
    const b=el.getBoundingClientRect();
    const sparks=Array.from({length:64},(_,i)=>{
      const a=i*tau/64,dx=Math.cos(a),dy=Math.sin(a);
      const d=.5/Math.max(Math.abs(dx)/b.width,Math.abs(dy)/b.height);
      return {dx,dy,d,delay:.17+.15*random(),len:15+random()*56};
    });
    run(670,t=>{
      c.translate(b.left+b.width/2,b.top+b.height/2);
      c.globalCompositeOperation='lighter';
      for(const s of sparks){
        const p=clamp((t-s.delay)/.65);
        if(!p||p===1)continue;
        const r=s.d+s.len*(1-(1-p)**2);
        c.globalAlpha=1-p;c.strokeStyle=s.len>45?color:'white';c.lineWidth=2*(1-p)+.5;
        c.beginPath();c.moveTo(s.dx*r,s.dy*r);
        c.lineTo(s.dx*(r-12*(1-p)),s.dy*(r-12*(1-p)));c.stroke();
      }
    });
  }
  return {explode,form,strike,edge,stop(){cancelAnimationFrame(raf);jobs.length=0;canvas.remove();}};
}
