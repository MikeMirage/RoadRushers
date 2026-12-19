// Local visual review export. No tracks, profiles or browser chrome are included.
const save=document.querySelector('#export')
const preview=document.querySelector('dialog')
const poster=document.getElementById('poster')
let previous=null
save.hidden=!!document.querySelector('.compare:not(.sizes)')
if(document.querySelector('.sizes')){
  document.getElementById('download').download='PRL-Caja-antes-y-ahora.jpg'
  poster.alt='El blíster original y su versión ampliada'
}
document.getElementById('dismiss').onclick=()=>preview.close()
async function fontFile(url){
  const blob=await fetch(url).then(r=>r.blob())
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result)
    reader.onerror=reject
    reader.readAsDataURL(blob)
  })
}
save.onclick=async()=>{
  save.disabled=true
  try{
    const face=await fontFile('race.woff2'),sans=await fontFile('sans.woff2')
    const fontEmbedCSS='@font-face{font-family:Rally;font-weight:900;font-style:italic;src:url('+face+')}@font-face{font-family:PRL;font-weight:700;src:url('+sans+')}'
    const frames=[...document.querySelectorAll('iframe')]
    const result=document.createElement('canvas')
    const w=393,h=852,margin=16,scale=1.5
    result.width=Math.round((w*frames.length+(frames.length+1)*margin)*scale);result.height=(h+2*margin)*scale
    const g=result.getContext('2d')
    g.scale(scale,scale);g.fillStyle='#06070a';g.fillRect(0,0,result.width,result.height)
    for(let i=0;i<frames.length;i++){
      save.textContent='Preparando '+(i+1)+' de '+frames.length+'…'
      const doc=frames[i].contentDocument
      await doc.fonts.ready
      const root=doc.querySelector('.prl')
      if(!root)throw new Error('Una pantalla aún se está cargando')
      const stage=await htmlToImage.toCanvas(root,{width:w,height:h,pixelRatio:scale,fontEmbedCSS,
        filter:n=>!n.classList?.contains('weather')&&!n.classList?.contains('burst'),
        style:{position:'relative',top:'auto',left:'auto',inset:'auto',margin:'0',borderRadius:'0'}})
      const x=margin+i*(w+margin)
      g.save()
      g.beginPath();g.roundRect(x,margin,w,h,18);g.clip()
      g.drawImage(stage,x,margin,w,h);g.restore()
      stage.width=1;stage.height=1
    }
    const blob=await new Promise(resolve=>result.toBlob(resolve,'image/jpeg',.96))
    if(!blob)throw new Error('Imagen no disponible')
    if(previous)URL.revokeObjectURL(previous)
    previous=URL.createObjectURL(blob)
    poster.src=previous
    document.getElementById('download').href=previous
    await poster.decode()
    preview.showModal()
    save.textContent='Crear lámina'
  }catch(error){
    console.error(error)
    save.textContent='Volver a crear la lámina'
  }finally{save.disabled=false}
}
