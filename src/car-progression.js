// One deck per model. A first install opens a family, later grades refine it.
// Previously purchased grades and returning to stock never consume cards.
export const UPGRADE_CARDS=[8,16,30,50];
export const upgradeCardsFor=(s,id)=>s.welcome&&id===s.welcome.starter?[12,...UPGRADE_CARDS.slice(1)]:UPGRADE_CARDS;
const refinement=[0,0,4,8];
const equipment=[0,2,4,6];
export const parts=[
 {key:'engine',name:'Motor',stat:'Aceleración',names:['Serie','Sport','Pro','Élite'],tone:'#216aff'},
 {key:'gears',name:'Transmisión',stat:'Salida',names:['Serie','Corta','Rally','Secuencial'],tone:'#a852ee'},
 {key:'differential',name:'Diferencial',stat:'Agarre',names:['Serie','Sport','Autoblocante','Competición'],tone:'#f55724'},
 {key:'suspension',name:'Suspensión',stat:'Respuesta',names:['Serie','Sport','Rally','Circuito'],tone:'#00a89e'}
];
export function loadout(state,id){
 const n=state.levels?.[id]||1;
 return parts.map(({key},i)=>{
  // Old tyre grades paid for permanent grip. Keep the grade and its refits
  // without changing which actual tyres the driver has fitted in the workshop.
  const build=state.components?.[id];
  const slot=build?.[key]??(key==='differential'?build?.tires:null);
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
 const cards=!cost?0:milestone?upgradeCardsFor(state,id)[i]:refinement[grade];
 return {cost,cards,required,milestone,installed:grade===slot.grade};
}
// Percentages in tenths. Shorter ratios add launch force without increasing top speed.
export const gain=(i,grade)=> (i===1?[0,5,8,10]:[0,15,20,25])[grade]||0;

// Percent relative to factory trim. A part replaces the previous variant.
// Both the garage quote and the car on the grid read this table.
export const performanceParts={
 nitro:[{}, {nitro:12}, {nitro:20}],
 cage:[{}, {protection:15}, {protection:30}],
 lightening:[{}, {saving:2}, {saving:4}],
 turbo:[{}, {force:2}, {force:3}, {force:4}],
 engine:[{}, {force:.5}, {force:1}, {force:1.5}],
 exhaust:[{}, {speed:.5}, {speed:1}, {speed:1.5}],
 wing:[{}, {grip:2,speed:-.5}, {grip:4,speed:-1}, {grip:6,speed:-1.5}],
 bodykit:[{}, {steer:1}, {steer:2}, {steer:3}],
 rims:[{}, {steer:.5}, {steer:1}, {steer:1.5}],
 brakes:[{}, {braking:3}, {braking:5}, {braking:7}]
};
// These are fitment IDs, never grades. Even Club allows the full choice.
export const equipmentCards=(key,value)=>['nitro','cage','lightening'].includes(key)?0:performanceParts[key]?.[value]?equipment[value]:0;
export function remainingParts(s,id,allowed){
 const grades=loadout(s,id).reduce((sum,slot)=>sum+refinement.slice(slot.owned+1).reduce((a,b)=>a+b,0),0);
 const bought=new Set(s.equipment?.[id]||[]);
 let total=grades;
 for(const key of Object.keys(performanceParts)){
  if(!allowed(key))continue;
  for(let i=1;i<performanceParts[key].length;i++)if(!bought.has(key+'='+i))total+=equipmentCards(key,i);
 }
 return total;
}
export const tyreCompounds=[
 {name:'Serie',dry:0,wet:0,loose:0},
 {name:'Lluvia',dry:-2,wet:10,loose:-3},
 {name:'Slick',dry:8,wet:-12,loose:-14},
 {name:'Offroad',dry:-5,wet:-2,loose:12}
];
export function tyreTerrain(surface,stage,weather){
 if(stage==='sand'||stage==='snow'||stage==='mud'||surface!=='asphalt'||weather==='snow')return 'loose';
 return weather==='rain'?'wet':'dry';
}
export function kitPerformance(kit,cap=5){
 const result={force:0,speed:0,steer:0,grip:0,braking:0};
 if(!kit||cap<2)return result;
 for(const [key,variants] of Object.entries(performanceParts)){
  const index=kit[key];
  if(!Number.isInteger(index)||!variants[index])continue;
  const fitted=variants[Math.min(index,cap-1)];
  for(const [stat,points] of Object.entries(fitted))result[stat]=(result[stat]??0)+points;
 }
 if(Number.isInteger(kit.tires)&&tyreCompounds[kit.tires])result.tyres=tyreCompounds[kit.tires];
 return result;
}
export const cosmetics=['color','secondary','glass','rimColor','neon','plateStyle','skin','lettering','flame','rims','wing','bodykit'];
export const auraFamily=key=>({glassOpacity:'glass',plate:'plateStyle',label:'lettering'})[key]||key;
export function aura(state,id){
 const installed=state.carStyle?.[id];
 return Math.min(5,cosmetics.filter(k=>installed?.[k]===true).length);
}
// PRL performance index. Fixed calibration across the catalogue (no class
// multiplier). Speed and control are the first two workshop stats. Drift
// tendency and tyre specialisation are preferences, not universal advantages.
export const performanceBands=[
 {min:425,name:'S+',color:'#ffbe22'},
 {min:375,name:'S',color:'#ff4c40'},
 {min:325,name:'A',color:'#995aff'},
 {min:275,name:'B',color:'#00c7ac'},
 {min:0,name:'C',color:'#3285ff'}
];
export const carBand=score=>performanceBands.find(b=>score>=b.min);
export const carTone=score=>carBand(score).color;
export const scoreLabel=score=>carBand(score).name+' '+score;
export const scoreMax=600;
export function raceGrade(i,level,cap,components){
 return Math.min(level,cap,5)<i+2?0:Math.min(components?.[i]??1,cap>=5?3:cap-i-1);
}
export function carLevel(state,v,kit,grades,cap=5){
 const [speed,control]=v.stats;
 const stock=Math.round(29*speed+13*control+45*v.acceleration+60*v.speed+55*v.grip+23*v.response-115);
 const build=grades??loadout(state,v.id).map(slot=>slot.grade);
 const mechanical=build.reduce((sum,g,i)=>sum+(i===1?g:3*g),0);
 const {force,speed:top,steer,grip,braking,nitro=0,protection=0,saving=0}=kitPerformance(kit,cap);
 return stock+mechanical+Math.round(2*(force+top+steer+grip)+braking+nitro/6+protection/10+saving*2);
}
