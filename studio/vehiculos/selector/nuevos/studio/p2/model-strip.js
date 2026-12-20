// Keep the current car in view on open, selection and rotation. Scrolling
// itself never swaps models, which would rebuild the scene under the pointer.
export function modelStrip(rail){
  const prev=rail.previousElementSibling,next=rail.nextElementSibling
  const cards=[...rail.children]
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const max=()=>rail.scrollWidth-rail.clientWidth
  function update(){
    prev.disabled=rail.scrollLeft<1
    next.disabled=rail.scrollLeft>=max()-1
  }
  const scrollTo=(left,animate=true)=>{
    rail.scrollTo({left,behavior:animate&&!reduced.matches?'smooth':'instant'})
    update()
  }
  function reveal(card,animate){
    if(!card||!rail.clientWidth)return
    const left=card.getBoundingClientRect().left-rail.getBoundingClientRect().left+rail.scrollLeft
    scrollTo(left-(rail.clientWidth-card.offsetWidth)/2,animate)
  }
  const current=()=>rail.querySelector('[aria-pressed=true]')
  function move(direction){
    const step=cards[1].offsetLeft-cards[0].offsetLeft
    scrollTo(rail.scrollLeft+step*direction)
  }
  prev.onclick=()=>move(-1);next.onclick=()=>move(1)
  rail.addEventListener('scroll',update,{passive:true})
  new ResizeObserver(()=>reveal(current(),false)).observe(rail)
  rail.addEventListener('keydown',e=>{
    const i=cards.indexOf(e.target)
    if(i<0||e.metaKey||e.altKey||e.ctrlKey)return
    const index={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:cards.length-1}[e.key]
    if(!Number.isFinite(index))return
    e.preventDefault()
    const card=cards[Math.max(0,Math.min(index,cards.length-1))]
    card.focus({preventScroll:true});reveal(card,true)
  })
  rail.addEventListener('wheel',e=>{
    // Native horizontal inertia and zoom belong to the browser.
    if(e.ctrlKey||e.shiftKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY)||max()<=0)return
    e.preventDefault()
    rail.scrollLeft+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?rail.clientWidth:1)
  },{passive:false})
  let drag=null,blockClick=false
  rail.addEventListener('pointerdown',e=>{
    blockClick=false
    if(!e.isPrimary||e.button!==0)return
    drag={id:e.pointerId,x:e.clientX,last:e.clientX,time:e.timeStamp,speed:0,left:rail.scrollLeft}
  })
  rail.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x
    if(!blockClick){
      if(Math.abs(dx)<5)return
      rail.setPointerCapture(e.pointerId)
      rail.classList.add('dragging');blockClick=true
    }
    const dt=e.timeStamp-drag.time
    if(dt>0){
      drag.speed=(drag.last-e.clientX)/dt;drag.time=e.timeStamp;drag.last=e.clientX
    }
    rail.scrollLeft=drag.left-dx
  })
  const stop=e=>{
    if(e.pointerId!==drag?.id)return
    if(e.type==='lostpointercapture'&&e.target!==rail)return
    if(e.type==='pointerup'&&blockClick&&e.pointerType==='touch'&&e.timeStamp-drag.time<75){
      const limit=rail.clientWidth*.65
      scrollTo(rail.scrollLeft+Math.max(-limit,Math.min(limit,drag.speed*125)))
    }
    rail.classList.remove('dragging')
    drag=null
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])rail.addEventListener(event,stop)
  rail.addEventListener('pointerleave',e=>{if(!blockClick)stop(e)})
  rail.addEventListener('click',e=>{
    if(blockClick&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
    blockClick=false
  },true)
  let initial=true
  return ()=>{
    reveal(current(),!initial)
    initial=false
  }
}
