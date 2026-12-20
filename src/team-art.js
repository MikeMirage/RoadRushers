import {SYMBOLS,normalizeTeam,teamBands} from './team-liveries.js';

// All artwork is drawn in design units. The resolution is chosen by the consumer.
const outlines={
  Escudo:'M50 0L97 12 95 60 83 78 50 100 17 78 5 60 3 12Z',
  Bandera:'M0 12L31 4 69 12 100 4 100 87 67 96 31 88 0 97Z',
  Emblema:'M50 0L95 23 95 76 50 100 5 76 5 23Z',
  Redondo:'M50 0A50 50 0 1 0 50 100A50 50 0 1 0 50 0Z',
  Placa:'M20 0H80Q100 0 100 20V80Q100 100 80 100H20Q0 100 0 80V20Q0 0 20 0Z'
};
export function paintTeam(ctx,config,x,y,size,cloth=false){
  const team=normalizeTeam(config);
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size/100,size/100);
  const mask=new Path2D(outlines[team.shape]);
  if(!cloth)ctx.clip(mask);
  const radius=cloth?65:50;
  const gradient=ctx.createLinearGradient(50-radius,50-radius,50+radius,50+radius);
  for(const [stop,color] of teamBands(team,cloth))gradient.addColorStop(stop/100,color);
  ctx.fillStyle=gradient;
  ctx.fillRect(-30,0,160,100);
  const gloss=ctx.createLinearGradient(50,0,50,100);
  gloss.addColorStop(0,'#ffffff30');gloss.addColorStop(.48,'#ffffff00');gloss.addColorStop(1,'#00000070');
  ctx.fillStyle=gloss;ctx.fillRect(-30,0,160,100);
  if(cloth){
    // Continue both diagonal bands to the selvage, keeping the centre mark in proportion.
    ctx.fillStyle='#ffffff18';
    for(let col=0;col<20;col++)for(let row=0;row<13;row++){
      if((col+row)%2===0 && (col<5||col>=15))ctx.fillRect(col*8-30,row*8,8,8);
    }
    ctx.strokeStyle='#ffffff66';ctx.lineWidth=.3;ctx.setLineDash([.9,.6]);ctx.strokeRect(-28,2,156,96);
  }else{
    ctx.strokeStyle='#ffffff99';ctx.lineWidth=1.7;ctx.stroke(mask);
  }
  const mark=cloth?62:58;
  ctx.translate((100-mark)/2,(100-mark)/2);ctx.scale(mark/32,mark/32);
  ctx.fillStyle='#fff';ctx.shadowColor='#000a';ctx.shadowBlur=size*.055;ctx.shadowOffsetY=size*.025;
  if(team.letter){
    ctx.font='italic 800 33px "Barlow Condensed", sans-serif';
    ctx.textAlign='center';ctx.fillText(team.letter,16,27);
  }else ctx.fill(new Path2D(SYMBOLS.find(s=>s.name===team.symbol).path),'evenodd');
  ctx.restore();
}

export function flagArt(team,width=2048){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=Math.round(width*.625);
  const ctx=canvas.getContext('2d');
  paintTeam(ctx,team,(canvas.width-canvas.height)/2,0,canvas.height,true);
  return canvas;
}

