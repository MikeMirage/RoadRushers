// Only the selected finish is stored. Entitlement always follows verified PBs.
const paintKey='roadrushers.time-attack.paint.v1';
const collection=[
  {id:'stock', name:'De serie', color:'#e5ac47'},
  {id:'coral', name:'Coral', color:'#ff403c', requirement:'Tu primera vuelta válida'},
  {id:'turquoise', name:'Turquesa', color:'#00e5d4', milestone:'school', requirement:'Completa Escuela'},
  {id:'lime', name:'Lima', color:'#c4ff21', milestone:'explorer', requirement:'Completa las seis pistas'},
  {id:'lilac', name:'Violeta', color:'#9651ff', milestone:'bronze', requirement:'Bronce en todas las pistas'},
  {id:'ice', name:'Glaciar', color:'#e4f8ff', milestone:'silver', requirement:'Plata en todas las pistas'},
  {id:'sun', name:'Solar', color:'#ff7900', milestone:'gold', requirement:'Oro en todas las pistas'},
];
export function racingPaints(journey) {
  const earned=new Set(journey.milestones.filter(m=>m.earned).map(m=>m.id));
  return collection.map(p=>({...p,available:p.milestone?earned.has(p.milestone):p.id==='stock'||journey.completedCount>0}));
}
export function newPaints(before,after) {
  const previous=racingPaints(before);
  return racingPaints(after).filter((p,i)=>p.available&&!previous[i].available).map(p=>p.id);
}
export function selectedPaint(journey,id) {
  const paints=racingPaints(journey);
  return paints.find(p=>p.id===id && p.available)??paints[0];
}
export function loadPaint(storage) {
  try{return storage?.getItem(paintKey)||'stock';}catch{return 'stock';}
}
export function savePaint(storage,id) {
  try{storage?.setItem(paintKey,id);return Boolean(storage);}catch{return false;}
}

// Change only the live paint material, and restore it before another session
// reuses the model. The garage, vehicle settings and handling stay untouched.
export function applyRacingPaint(model,paint) {
  const color=model?.materials?.paint?.color;
  if(!color||!paint?.available||paint.id==='stock')return null;
  const initial=color.clone();
  color.set(paint.color);
  return ()=>color.copy(initial);
}
