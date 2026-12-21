export const CAMERA_VIEWS=[
  {id:'chase-high',label:'3ª elevada',shortLabel:'Alta',zoom:1},
  {id:'chase-center',label:'3ª centrada',shortLabel:'Centro',zoom:1},
  {id:'helicopter',label:'Helicóptero',shortLabel:'Heli',zoom:1},
  {id:'chase-rally',label:'3ª rally',shortLabel:'Rally',zoom:1},
];

export function cameraView(id){return CAMERA_VIEWS.find(view=>view.id===id)||CAMERA_VIEWS[0];}
export function nextCameraMode(id){return CAMERA_VIEWS[(CAMERA_VIEWS.indexOf(cameraView(id))+1)%CAMERA_VIEWS.length].id;}

const zoomKey='prl.camera.zoom.v1';
export function loadCameraZoom(storage){
  let saved;
  try{saved=JSON.parse(storage?.getItem(zoomKey));}catch{}
  return Object.fromEntries(CAMERA_VIEWS.map(({id})=>{
    const z=saved?.[id];
    return [id,Number.isInteger(z)&&z>=85&&z<=125?z:100];
  }));
}
export function saveCameraZoom(storage,zoom){
  try{storage.setItem(zoomKey,JSON.stringify(zoom));return true;}catch{return false;}
}
