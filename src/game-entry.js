// Portrait reference for desktop previews. Physical devices keep their own
// viewport, safe-area insets, refresh rate and adaptive WebGL render scale.
export const referenceDevice = Object.freeze({
  name:'iPhone 18 Pro Max', width:440, height:956, deviceScaleFactor:3
});

export function framedGame(search,desktop,topLevel) {
  const query=new URLSearchParams(search);
  if(!topLevel || query.get('abrir')==='circuitos' || query.get('autopilot')==='1')return false;
  return query.get('vista')==='movil'||(desktop&&query.get('vista')!=='libre');
}

function preview() {
  const {width,height,name}=referenceDevice;
  const frame=document.createElement('iframe');
  frame.title='Pocket Racing League · '+name;
  frame.allowFullscreen=true;
  frame.style.cssText='position:absolute;top:50%;left:50%;border:0;background:#090e19;transform-origin:center';
  const url=new URL(location.href);
  url.searchParams.set('vista','libre');
  frame.src=url.href;
  document.body.style.cssText='margin:0;background:#05070d;overflow:hidden';
  document.body.replaceChildren(frame);
  let editor;
  function fit(){
    const full=editor&&!editor.classList.contains('hidden');
    const scale=full?1:Math.min(innerWidth/width,innerHeight/height);
    frame.width=full?innerWidth:width;
    frame.height=full?innerHeight:height;
    frame.style.transform=`translate(-50%,-50%) scale(${scale})`;
  }
  const observer=new MutationObserver(fit);
  frame.addEventListener('load',()=>{
    observer.disconnect();
    editor=frame.contentDocument?.getElementById('track-kit-overlay');
    if(editor)observer.observe(editor,{attributes:true,attributeFilter:['class']});
    fit();
    frame.focus();
  });
  window.addEventListener('resize',fit);
  fit();
}

if(typeof window!=='undefined'){
  const desktop=matchMedia('(pointer:fine) and (min-width: 761px)').matches;
  const show=()=>document.getElementById('game-loading-style')?.remove();
  if(framedGame(location.search,desktop,window===window.top)){
    preview();
    show();
  }else{
    import('./main.js').catch(error=>{
      document.body.textContent='No se ha podido iniciar el juego. Recarga la página.';
      console.error(error);
    }).finally(show);
  }
}
