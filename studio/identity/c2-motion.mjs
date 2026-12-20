// Transparent reveals, direct raster sources. Frame timing is in seconds.
export function drawC2(ctx,emblem,letters,t){
 const a=x=>Math.max(0,Math.min(1,x))
 const smooth=x=>a(x)**2*(3-2*a(x))
 const ease=x=>1-(1-a(x))**3
 const settle=smooth((t-.675)/.53)
 const spin=smooth((t-.07)/.54)
 const tail=ease((t-.506)/.37)
 const x=540-326*settle,y=960
 const size=2.81-1.642*settle
 ctx.imageSmoothingQuality='high'
 ctx.fillStyle='#fff';ctx.fillRect(0,0,1080,1920)
 ctx.save()
 ctx.translate(x+23*(1-tail),y);ctx.scale(size,size)
 ctx.translate(-175,-207)
 // The hairpin and the tricolour letters remain separate until lock-up.
 const loop=()=>ctx.drawImage(emblem,0,0,740,740*emblem.height/emblem.width)
 if(tail===1){
   ctx.beginPath();ctx.rect(50,110,243,188);ctx.clip();loop()
 }else{
   ctx.save()
   ctx.beginPath();ctx.rect(50,110,101,186);ctx.rect(150,110,88,112);ctx.clip()
   ctx.beginPath();ctx.moveTo(150,207)
   ctx.arc(150,207,170,.212,.212-6.283185*spin,true)
   ctx.closePath();ctx.clip()
   loop()
   ctx.restore()
   if(tail>0){
     ctx.beginPath();ctx.rect(150,221,143*tail,78);ctx.clip();loop()
   }
 }
 ctx.restore()
 const n=smooth((t-.861)/.413)
 if(n>0){
   ctx.save()
   const left=x+110.5*size
   const end=left+810*n
   ctx.beginPath();ctx.moveTo(left,820);ctx.lineTo(end+56,820);ctx.lineTo(end-56,1100);ctx.lineTo(left,1100);ctx.closePath();ctx.clip()
   ctx.drawImage(letters,left,835,650,250)
   ctx.restore()
 }
}
