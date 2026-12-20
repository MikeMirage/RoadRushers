import {brasilCourses} from './brasil-stage.js';
import {fujiCourses} from './fuji-stage.js';
import {mallorcaCourses} from './mallorca-stage.js';
import {icelandCourses} from './iceland-stage.js';
import {swedishForest,millLoop} from './sweden-stage.js';
import {KIT_PRESETS,presetConfig} from './track-pieces.js';
import {saharaStages} from './sahara-stages.js';
import {winterPass,winterLoop,firstLight} from './winter-pass.js';
import {TRACKS} from './config.js';
import {stageType} from './rally-stage.js';

const preset=id=>presetConfig(KIT_PRESETS.find(p=>p.id===id));
const base=id=>({...preset(id),width:12});
export function currentCourses(){
  return [base('world-sahara'),...saharaStages(),base('world-norway'),winterPass(),winterLoop(),firstLight(),swedishForest(),millLoop(),...fujiCourses(),...brasilCourses(),...icelandCourses(),...mallorcaCourses()];
}

// Only the developer lab can request a historic study. Never rewrite a source
// preset: the time-trial verifier and previously saved layouts rely on it.
export function forestStudies(){
  return [
    {track:preset('world-woodland'),label:'Bosque',description:'Asfalto · Chicane y dos horquillas',
      looks:['Pinar de mayo','Bosque de arce','Guardia nocturna']},
    {track:preset('world-reunion'),label:'Reunión',description:'Barro · Charcos y cascada',
      looks:['Salto de agua','Isla volcánica','Selva de luz']},
    {track:TRACKS.find(t=>t.id==='aserradero'),label:'Aserradero',description:'Asfalto, grava y tierra'}
  ];
}

export function studyLayout(study,width='12',art='a'){
  const index=['a','b','c'].indexOf(art);
  const track={...study.track};
  const look=study.looks?.[index]?art:'a';
  track.name=study.looks?.[index]??study.looks?.[0]??track.name;
  if(width!=='original'){
    track.width=12;
    delete track.widthProfile;
  }
  return {track,look:study.looks?look:null};
}

// The player calendar uses the shipped rally geometry, never an editor copy
// with a matching id. The Pro lab and the editor keep their own catalogues.
const rally=currentCourses().filter(t=>!t.savedEditor&&!t.pro&&stageType(t));
export const rallyIds=Object.freeze(rally.map(t=>t.id));
export const isRallyCourse=id=>rallyIds.includes(id);
export function playerCourses(tracks=rally){
  const available=new Set(tracks.filter(t=>!t.savedEditor&&!t.pro).map(t=>t.id));
  return rally.filter(t=>available.has(t.id));
}
