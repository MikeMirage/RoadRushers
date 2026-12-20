import {lombardiaCourse} from './lombardia.js';
import {brasilCourses} from './brasil-stage.js';
import {fujiCourses} from './fuji-stage.js';
import {swedishForest,millLoop} from './sweden-stage.js';
import {KIT_PRESETS,presetConfig} from './track-pieces.js';
import {saharaStages} from './sahara-stages.js';
import {winterPass,winterLoop,firstLight} from './winter-pass.js';
import {TRACKS} from './config.js';

const preset=id=>presetConfig(KIT_PRESETS.find(p=>p.id===id));
const base=id=>({...preset(id),width:12});
export function currentCourses(){
  return [base('world-sahara'),...saharaStages(),base('world-norway'),winterPass(),winterLoop(),firstLight(),swedishForest(),millLoop(),...fujiCourses(),...brasilCourses(),lombardiaCourse()];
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

const modern=new Set(currentCourses().map(t=>t.id));

// Filter the chooser, not the data used to resume a paid championship,
// open a player's layout or check historical time-trial records.
export function playerCourses(tracks){
  return tracks.filter(t=>modern.has(t.id)||t.savedEditor||t.id.startsWith('saved-')||
    (t.id.startsWith('kit-')&&!KIT_PRESETS.some(p=>p.id===t.id)));
}
