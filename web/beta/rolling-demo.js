// The poster stays visible until playback actually starts, including when
// low power mode or browser policy rejects the first play request.
export function rollingDemo(video,film){
  const events=new AbortController();
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const listen=(target,type,fn)=>target?.addEventListener(type,fn,{signal:events.signal});
  video.muted=true;
  function sync(){
    if(motion.matches||navigator.connection?.saveData||document.hidden){
      video.pause();
      video.classList.remove('rolling');
      return;
    }
    if(!video.hasAttribute('src'))video.src=film;
    if(video.paused)video.play().catch(()=>{if(video.paused)video.classList.remove('rolling');});
  }
  listen(video,'playing',()=>video.classList.add('rolling'));
  listen(video,'error',()=>video.classList.remove('rolling'));
  listen(video,'pause',()=>{
    video.classList.remove('rolling');
    if(!document.hidden&&!video.error)sync();
  });
  listen(motion,'change',sync);
  listen(navigator.connection,'change',sync);
  listen(document,'visibilitychange',sync);
  listen(window,'pageshow',sync);
  listen(window,'pointerdown',sync);
  sync();
  return ()=>{
    events.abort();
    video.pause();
    video.removeAttribute('src');
    video.load();
  };
}
