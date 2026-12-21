export const CAMERA_VIEWS=[
  {id:'chase-high',label:'3ª elevada',shortLabel:'Alta',zoom:1},
  {id:'chase-center',label:'3ª centrada',shortLabel:'Centro',zoom:1},
  {id:'helicopter',label:'Helicóptero',shortLabel:'Heli',zoom:1},
  {id:'chase-rally',label:'3ª rally',shortLabel:'Rally',zoom:1},
];

export function cameraView(id){return CAMERA_VIEWS.find(view=>view.id===id)||CAMERA_VIEWS[0];}
export function nextCameraMode(id){return CAMERA_VIEWS[(CAMERA_VIEWS.indexOf(cameraView(id))+1)%CAMERA_VIEWS.length].id;}

export const CAMERA_CONTROLS={
  height:{label:'Altura',min:60,max:155,unit:'%',initial:100},
  distance:{label:'Distancia',min:65,max:150,unit:'%',initial:100},
  tilt:{label:'Inclinación',min:-12,max:12,unit:'°',initial:0},
  fov:{label:'FOV',min:25,max:100,unit:'°',initial:null},
  zoom:{label:'Zoom',min:85,max:125,unit:'%',initial:100}
};
const profilesKey='prl.camera.profiles.v1';

export function cameraProfile(input){
  return Object.fromEntries(Object.entries(CAMERA_CONTROLS).map(([key,{min,max,initial}])=>{
    const v=input?.[key];
    return [key,Number.isInteger(v)&&v>=min&&v<=max?v:initial];
  }));
}

export function loadCameraProfiles(storage){
  function read(key){
    try{return JSON.parse(storage?.getItem(key)??'null');}catch{return null;}
  }
  const profiles=read(profilesKey),legacy=read('prl.camera.zoom.v1');
  return Object.fromEntries(CAMERA_VIEWS.map(({id})=>[id,cameraProfile(profiles?.[id]??{zoom:legacy?.[id]})]));
}

export function saveCameraProfiles(storage,profiles){
  try{storage.setItem(profilesKey,JSON.stringify(profiles));return true;}catch{return false;}
}
