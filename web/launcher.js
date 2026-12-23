// Separate import sites so Vite preloads the correct stylesheet for each route.
export async function launchWeb(demo,recovery){
  if(demo){
    const tour=await import('./demo/entry.js');
    return tour.prepare();
  }
  const alpha=await import('./beta/index.js');
  return alpha.prepare(recovery);
}
