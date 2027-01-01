// Each driving day sets a floor under route progress. A driver can also
// complete everything in one sitting. Neither path changes garage prices.
import {formatTime} from './physics.js';
import {collectionFinishes} from './economy-config.js';
import {playerCourses} from './course-roster.js';
import {resolvePlayground} from './playground.js';

const stages=[
  ['Tu primer coche',0],
  ['El coche de tu rival',4,'sahara-palmeral','world-norway','sweden-mill','world-sahara','fuji-train'],
  ['Estreno en Japón',9,'fuji-train','sahara-palmeral','world-norway'],
  ['Hielo y nieve',12,'world-norway','sweden-mill','norway-eight','world-sahara'],
  ['Preparación de rally',16,'brasil-lama','fuji-train','world-norway','sahara-macizo'],
  ['Rumbo a la final',20,'sweden-mill','brasil-lama','fuji-train','sahara-macizo'],
  ['La revancha',24,'world-sahara']
];
const last=stages.length;
const time=value=>Number.isFinite(value)&&value>0?value:null;
const day=value=>Number.isSafeInteger(value)&&value>=0?value:null;
const mask=n=>Number.isInteger(n)?n&255:0;
export function readFirstWeek(s,start=null){
  if(!s.welcome||s.testAccess)return null;
  const prior=s.firstWeek;
  // Do not send established players back through an introductory campaign
  // or count an existing installation as a new arrival.
  if(!prior&&start===null&&collectionFinishes(s)>=stages.at(-1)[1])return null;
  const best=time(prior?.best);
  return {version:1,start:day(prior?.start)??day(start),starts:mask(prior?.starts),finishes:mask(prior?.finishes),
    days:Math.min(last,day(prior?.days)??0),headStart:Math.min(stages.at(-1)[1],day(prior?.headStart)??0),
    debut:time(prior?.debut),best,gold:!!(best&&prior?.gold),lastFinish:day(prior?.lastFinish),
    losses:Math.min(2,day(prior?.losses)??0),testCar:s.owned.includes(prior?.testCar)?prior.testCar:null};
}

// Eight bits per measure, from the first local day through D7. Reopening
// the app and claiming a gift alone are not a race start or finish.
export function noteWeekRace(s,today,attempt,result){
  const w=s.firstWeek;
  if(!w)return;
  const offset=today-w.start;
  if(w.start!==null&&offset>=0&&offset<=7)w[result?'finishes':'starts']|=1<<offset;
  if(!result)return;
  const {time:lap,position}=result;
  if(attempt.welcome==='duel')w.debut=lap;
  if(attempt.weekRace==='final'){
    const previous=w.best;
    w.best=Math.min(previous??Infinity,lap);
    w.gold||=position===1;
    return {previous,best:w.best,debut:w.debut,won:position===1,gold:w.gold,time:lap};
  }
  if(!attempt.eligible&&!attempt.welcome)return;
  if(attempt.mode==='race'&&(w.lastFinish===null||today>w.lastFinish)){
    w.days=Math.min(last,w.days+1);
    w.lastFinish=today;
  }
  // The extra distance belongs exclusively to the route. Never add these
  // finishes to card gates, passes, licences, the wallet or statistics.
  if((s.claims?.founders||s.cups.welcome?.completions)&&w.days){
    w.headStart=Math.max(w.headStart,stages[w.days-1][1]-collectionFinishes(s));
  }
  if(!attempt.loan&&w.testCar===attempt.vehicleId&&attempt.mode==='race')w.testCar=null;
  if(attempt.eventId.startsWith('duel-'))w.losses=position===1?0:Math.min(2,w.losses+1);
  else if(attempt.mode==='race')w.losses=0;
}

export function routeStage(s){
  const w=s.firstWeek;
  if(!s.welcome||!w||s.testAccess)return null;
  const count=collectionFinishes(s)+w.headStart;
  const i=stages.findLastIndex(([,start])=>count>=start);
  const [name,from,...tracks]=stages[i],next=stages[i+1];
  const done=!!w.best,progress=next?count-from:Number(done);
  const total=next?next[1]-from:1;
  return {step:i+1,name,completed:done?last:i,progress,total,done,days:w.days,
    next:next?.[0],trackId:tracks.length?tracks[progress%tracks.length]:null,remaining:total-progress};
}

export function weekRace(s,id,invitation){
  const stage=routeStage(s);
  if(!stage||stage.step===1||s.run||!s.welcome.parked&&s.welcome.step!=='complete')return null;
  const final=id==='final',today=id==='today',short=id==='short';
  if(!final&&!today&&!short&&id!=='sprint')return null;
  if(today?(!invitation||invitation.completed):final!==(stage.step===last))return null;
  const vehicleId=final?s.welcome.starter:s.firstWeek.testCar||
    (stage.step===3&&s.owned[1])||s.owned.at(-1);
  if(!s.owned.includes(vehicleId))return null;
  const trackId=today?invitation.trackId:short?shortTrack(s):stage.trackId;
  const course=playerCourses().find(t=>t.id===trackId);
  if(!course||course.pointToPoint)return null;
  const difficulty=final||stage.step>=4?'club':'novice';
  return {vehicleId,trackId,name:course.name,mode:'race',count:final?2:4,laps:1,difficulty,
    carCategory:'same-model',weather:'clear',surface:'track',pace:'normal',
    width:'original',interaction:final?'ghost':'contact',fieldLevels:'uniform',
    invitationDay:today?invitation.day:undefined};
}

// Both loops can be finished on a short break. The normal free-race
// settlement is the sole source of rewards, never the paused championship.
export const shortTracks=Object.freeze(['world-sahara','world-norway']);
const shortTrack=s=>shortTracks[collectionFinishes(s)%shortTracks.length];

// Temporary presets must never overwrite the player's saved free-race setup.
export function prepareWeekRace(a,camera){
  const prepared=resolvePlayground({...a,camera,carCategory:a.category},playerCourses());
  const {settings}=prepared;
  if(prepared.error||settings.vehicle.id!==a.vehicleId||settings.track.id!==a.trackId)
    throw Error('Esta carrera ya no está disponible.');
  if(a.weekRace==='final')settings.raceRules.startPosition=1;
  return prepared;
}

export const lapLabel=t=>t<60?formatTime(t).slice(2).replace(/^0/,'').replace('.',',')+' s':formatTime(t);
export function againstDebut(debut,lap){
  if(!time(debut)||!time(lap))return '';
  const diff=Math.floor(lap*100+1e-7)-Math.floor(debut*100+1e-7);
  return diff?lapLabel(Math.abs(diff)/100)+(diff<0?' más rápido':' más lento')+' que en tu debut':'Mismo tiempo que en tu debut';
}
