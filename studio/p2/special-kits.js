// Axles in model metres, independent of the slot's performance and tyre grade.
export const specials={
  s15:{title:'Drift 15',prints:['Mi pintura','Sol rojo','Marea']},
  apex:{title:'Rally Max',stance:[.95,.333,.994,.371,.431],prints:['Mi pintura','Polar 06','Magma 06'],
    colors:[['#f5fcfe','#102052','#16cfff','#ffca20'],['#211434','#fa3133','#ff8720','#ffedb9']]},
  julia:{title:'Turismo Q',stance:[.936,.32,.993,.376,.403],prints:['Mi pintura','Tricolore','Corsa Oro'],
    colors:[['#fcf5dd','#00634a','#ef1536','#122f32'],['#201c32','#a61238','#ffbe55','#fff1bb']]},
  raptor:{title:'Trophy R',stance:[1.065,.441,1.103,.478,.553],prints:['Mi pintura','Baja 77','Tormenta'],
    colors:[['#f26319','#241634','#ffcc32','#fff4d7'],['#153154','#05b8c5','#a5ff34','#f8fbff']]}
}
export function specialStance(stock,level){
  const values=specials[stock.id]?.stance
  if(level!==3||!values)return stock
  const [axle,width,rearAxle,rearWidth,rearRadius]=values
  const raid=stock.id==='raptor'
  return {...stock,axle,width,rearAxle,rearWidth,rearRadius,wideKit:3,
    radius:raid?.525:stock.radius,arch:raid?.607:stock.arch,
    rearArch:rearRadius+(raid?.086:.052),base:raid?.412:stock.base}
}

export function raceSheet(ctx,skin,face){
  const side=face==='side',id=skin.model,raid=id==='raptor',q=id==='julia'
  const [base,dark,hot,line]=specials[id].colors[skin.aeroPrint-1]
  const W=side?400:100,H=side?100:200
  ctx.setTransform(ctx.canvas.width/W,0,0,ctx.canvas.height/H,0,0)
  function fill(color,d){ctx.fillStyle=color;ctx.fill(new Path2D(d))}
  function circle(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
  ctx.fillStyle=base;ctx.fillRect(0,0,W,H)
  if(side){
    if(q){
      fill(dark,'M0 83 Q235 84 292 0H400V100H0Z')
      fill(hot,'M0 94 Q254 97 311 0H332Q257 97 112 100H0Z')
      fill(line,'M0 62 Q189 96 283 0H287Q192 99 0 67Z')
      for(let j=0;j<3;j++)fill(base,'M'+(323+j*18)+' 12l14 0 -29 34h-14Z')
    }else if(raid){
      fill(dark,'M0 45L53 19 82 43 112 16 153 48 235 18 257 30 302 4 351 31 387 9 400 21V100H0Z')
      fill(hot,'M0 58L172 78 353 9 299 44 400 18V40L257 84 279 61 199 98 0 69Z')
      for(let j=0;j<60;j++)circle(200+194*Math.sin(j*17),71+22*Math.cos(j*11),.5+j%4*.46,line)
    }else{
      fill(dark,'M0 29L146 61 90 2 326 62 258 5 400 9V100H0Z')
      fill(hot,'M0 51L147 77 94 28 264 64 218 23 400 52 292 49 323 85 161 56 216 98 0 64Z')
      fill(line,'M0 17L132 51 115 34 174 64 0 24ZM235 14L400 26V38Z')
    }
    for(let i=0;i<6;i++)fill(line,'M'+(103+i*8)+' 84h5l-4 9h-5Z')
  }else{
    for(const s of [-1,1]){
      ctx.save();ctx.translate(50,0);ctx.scale(s,1)
      if(q){
        fill(dark,'M9 0H50V200H27Q45 125 9 0Z')
        fill(hot,'M4 0H7Q42 121 24 200H18Q38 124 4 0Z')
      }else if(raid){
        fill(dark,'M0 33L50 2V200H0Z')
        for(let i=0;i<6;i++)fill(i%2?hot:line,'M0 '+(43+i*29)+'l50 -31v9l-50 30Z')
      }else{
        fill(dark,'M0 55L50 0V200H0Z')
        fill(hot,'M0 81L50 11 25 68 50 46 0 132 22 65Z')
        fill(line,'M0 149L50 74 31 126 50 112 0 179Z')
      }
      ctx.restore()
    }
  }
  ctx.translate(side?199:50,side?38:106)
  if(q){circle(0,0,32,line);circle(0,0,30,base)}
  else{ctx.transform(1,0,-.17,1,0,0);ctx.fillStyle=line;ctx.fillRect(-34,-26,68,52)}
  ctx.fillStyle=q?dark:'#11172b';ctx.font='900 43px sans-serif';ctx.textAlign='center'
  ctx.fillText(q?'24':raid?'77':'06',0,15,54)
}
