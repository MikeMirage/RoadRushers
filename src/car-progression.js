// The four existing card milestones open a family each. Higher grades cost
// credits only. Stock and previously purchased grades remain selectable.
export const parts=[
 {key:'engine',name:'Motor',stat:'Aceleración',names:['Serie','Sport','Pro','Élite'],tone:'#216aff'},
 {key:'gears',name:'Transmisión',stat:'Salida',names:['Serie','Corta','Rally','Secuencial'],tone:'#a852ee'},
 {key:'tires',name:'Neumáticos',stat:'Agarre',names:['Serie','Sport','Semislick','Slick'],tone:'#f55724'},
 {key:'suspension',name:'Suspensión',stat:'Respuesta',names:['Serie','Sport','Rally','Circuito'],tone:'#00a89e'}
];
export function loadout(state,id){
 const n=state.levels?.[id]||1;
 return parts.map(({key},i)=>{
  const slot=state.components?.[id]?.[key];
  if(n<i+2)return {owned:0,grade:0};
  const owned=[2,3].includes(slot?.owned)?slot.owned:1;
  const grade=Number.isInteger(slot?.grade)&&slot.grade>=0&&slot.grade<=owned?slot.grade:1;
  return {owned,grade};
 });
}
// A single complimentary install during onboarding. Returning to the same
// vehicle after the tutorial uses the regular catalogue again.
export const starterMotor=(s,id)=>s.welcome?.step==='upgrade'&&s.welcome.starter===id&&(s.levels[id]||1)===1;
export function partOffer(state,id,i,grade,prices){
 const slot=loadout(state,id)[i];
 if(!slot||!Number.isInteger(grade)||grade<0||grade>3)throw Error('Pieza desconocida');
 const milestone=!slot.owned&&grade===1;
 const cost=grade<=slot.owned||i===0&&grade===1&&starterMotor(state,id)?0:Math.round(prices[i]*[0,1,1.5,2][grade]);
 const required=grade>slot.owned+1?parts[i].names[grade-1]
  :milestone&&i>(state.levels[id]||1)-1?parts[i-1].name:'';
 return {cost,required,milestone,installed:grade===slot.grade};
}
// Percentages in tenths. Shorter ratios add launch force without increasing top speed.
export const gain=(i,grade)=> (i===1?[0,5,8,10]:[0,15,20,25])[grade]||0;
export const cosmetics=['color','secondary','glass','rimColor','neon','plateStyle','skin','lettering','flame','rims','wing','bodykit'];
export const auraFamily=key=>({glassOpacity:'glass',plate:'plateStyle',label:'lettering'})[key]||key;
export function aura(state,id){
 const installed=state.carStyle?.[id];
 return Math.min(5,cosmetics.filter(k=>installed?.[k]===true).length);
}
export function carLevel(state,v){
 const base=Math.round(v.stats.reduce((sum,x)=>sum+x,0)*2);
 return base+loadout(state,v.id).reduce((sum,x)=>sum+x.grade*3,0)+aura(state,v.id);
}
export function carTone(n){
 return n<26?'#1757ba':n<31?'#008fa9':n<37?'#7045dc':n<46?'#cf2960':'#eb8a18';
}
