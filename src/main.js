import {brasilPracticeSection,brasilWeather} from './brasil-stage.js';
import {fujiPracticeSection} from './fuji-stage.js';
import {mallorcaPracticeSection,mallorcaAmbience} from './mallorca-stage.js';
import {icelandPracticeSection,icelandWeather} from './iceland-stage.js';
import {previewRoute,paintDrivingMap} from './driving-map.js';
import {clubEntryStep,inviteTeam} from './team-debut.js';
import './driver-showcase.js';
import './crest-3d.js';
import {scoreLabel} from './car-progression.js';
import {gridPilots,rivalLevel} from './race-grid.js';
import {gridBanners} from './grid-banners.js';
import {holdFoilRenderer} from './pack-3d.js';
import {gameAudioScene} from './music-library.js';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800-italic.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import './style.css';
import './career.css';
import './vehicle-collection.css';
import './track-kit.css';
import './track-editor.css';
import './race.css';
import './race-identifiers.css';
import './mobile-gameplay.css';
import './results.css';
import './ghost.css';
import './preferences.css';
import './preferences-licenses.css';
import './prl-theme.css';
import './camera-controls.css';
import './club-ui.css';
import './studio-ui.css';
import './styled-select.css';
import { initStyledSelects,enhanceStyledSelects,closeStyledSelect,styledSelectOpen,styledSelectRoot } from './styled-select.js';
import { clubIcon,clubWordmark } from './club-ui.js';
import { mountBrandUI } from './prl-brand.js';
import {loadPreferences,savePreferences,normalizePreferences,selectGraphicsPreset,graphicsPolicy} from './preferences.js';
import {renderPreferences,renderThirdPartyNoticesBody} from './preferences-ui.js';
import { resultContext } from './results.js';
import { RaceRecords,continueRivalClocks,lapReadout } from './race-results.js';
import { renderSessionResult, rallySummary, updateRivalClocks } from './results-ui.js';
import { loadAILeaderboard } from './leaderboard.js';
import { SURFACES, WEATHER, VEHICLES } from './game-catalog.js';
import { Circuit } from './circuit.js';
import { onCurb } from './road-geometry.js';
import { createDrive, scoringProgress } from './rally-drive.js';
import { bindRallyRescue, updateStageNotice, rallyTimingRevision } from './rally-stage.js';
import { LapTracker } from './rally-drive.js';
import { formatTime } from './physics.js';
import { World } from './world.js';
import { CanvasTimeTrial } from './time-attack-canvas.js';
import { CAMERA_VIEWS,cameraView,nextCameraMode,loadCameraProfiles,saveCameraProfiles } from './camera-views.js';
import { EngineAudio } from './audio.js';
import { roadFrame } from './road-audio.js';
import {menuCue} from './arcade-fx.js';
import {resolveWorkshopKit} from './workshop-vehicle.js';
import {refitTyres} from './workshop-store.js';
import {workshopThumb as garageThumb} from './workshop-thumbs.js';
import { createHapticFeedback } from './haptic-feedback.js';
import { createNativeHaptics } from './native-haptics.js';
import {renderAudioSettings,AUDIO_LEVELS} from './audio-settings-ui.js';
import './audio-settings.css';
import './pause-menu.css';
import { EnvironmentLook } from './environment-look.js';
import { mountEnvironmentPanel } from './environment-panel.js';
import { atlasPracticeSection, startAtlasSection } from './sahara-stages.js';
import { winterPracticeSection } from './winter-pass.js';
import {prepareRivalDetail} from './rival-detail.js';
import {forestStudies,playerCourses} from './course-roster.js';
import {developerMenu,developerPractice,developerRace,developerCarBar,developerCollection,developerWorkshop,developerVehicle,developerGrid} from './developer.js';
import './developer.css';
import {RallyFilm} from './rally-film.js';
import './rally-film.css';
import './test-pilot.css';
import './league.css';
import './economy.css';
import {upgradedVehicle,playerVehicle,freeRacePrizes,isFreeRaceEligible} from './economy-config.js';
import {EconomyCelebration} from './economy-celebration.js';
import {dents} from './garage-repair.js';
import {RaceDust,dustLevel,snowLevel,fineLevel} from './car-wash.js';
import {League,eventById,LEAGUES,duelTrack,raceSeed} from './league.js';
import {renderLeague,renderReward,progressPrompt,clubOverview,finishPrize,freeRaceCards,entryProgress} from './league-ui.js';
import {eligibleScore,garageScore,rangeLabel} from './vehicle-regulations.js';
import {TestPilot,testPilotEnabled,testSessionStorage} from './test-pilot.js';
import { PerformanceStats, AdaptiveResolution } from './performance.js';
import { FixedStepClock, FIXED_STEP } from './timing.js';
import {GhostChallenge,GHOST_LAPS,playbackTime,saveChallengeLap} from './ghost-challenge.js';
import {createDailyGhosts} from './daily-ghosts.js';
import { GhostRecords, GhostRecorder, sampleGhost, validGhost } from './ghost.js';
import { TIME_ATTACK_EVENTS, TimeAttackProgress, createTimeAttackSettings, timeAttackContext, timeAttackEvent } from './time-attack.js';
import { TimeAttackSplits } from './time-attack-splits.js';
import { TimeAttackAttempt } from './time-attack-attempt.js';
import { TimeAttackCaptureStore } from './time-attack-capture-store.js';
import { renderTimeAttackResult, timeAttackControlHelp } from './time-attack-ui.js';
import { deriveTimeAttackJourney, journeyTransition } from './time-attack-journey.js';
import { renderJourneyNavigation } from './time-attack-journey-ui.js';
import { ForegroundLaunchGuard } from './session-lifecycle.js';
import { resolveTimeAttackCompetitionConfig } from './time-attack-competition-config.js';
import { TimeAttackCompetitionClient } from './time-attack-service-client.js';
import { TimeAttackCompetitionController } from './time-attack-competition.js';
import { paintTimeAttackCompetition,bindTimeAttackCompetition } from './time-attack-competition-ui.js';
import './time-attack.css';
import './time-attack-competition.css';
import './time-attack-journey.css';
import './time-attack-driving.css';
import './time-attack-debrief.css';
import './club-hub.css';
import './driver-home.css';
import './club-motion.css';
import {mountCarCollection,updateCarChoice,selectedRaceSpec} from './race-setup-ui.js';
import {entryFor,separateEntry,driverHeader,renderDriverHome,previewRound,dailyContents,giftContents,clubPass,prizeHeading,prizeActions,earnedUpgrade} from './driver-home.js';
import {weekRace,prepareWeekRace} from './first-week.js';
import {modelName,nextDrive,driverPlan,pilotLeague,freeGrid,nextLesson,starterMotor} from './driver-journey.js';
import {animateReward,animateCurrencies} from './club-motion.js';
import './club-workshop.css';
import './club-setup.css';
import './meta-leagues.css';
import './pilot-license.css';
import { CanvasGarage } from './club-canvas-garage.js';
import { buildTimeAttackVenue } from './time-attack-venue.js';
import { mountTimeAttackHUD, raceReference, TapSteering } from './time-attack-driving.js';
import { loadPaint, savePaint, selectedPaint, newPaints, applyRacingPaint } from './time-attack-paint.js';

import { createShop,shopShell,dailyVehicle } from './garage-shop.js';
import './garage-shop.css';
import './garage-foil.js';
import './paddock.css';
import {playOpening} from './pack-opening.js';
import {practiceMenu,selectPractice,practiceTrial,renderPractice,PracticeTimes,FreeStage} from './free-practice.js';
import {paddock,positionPass,seasonReceipt,turboPreview} from './paddock-ui.js';
import {collect,collectSeason,buyMarket,openCardPack,seasonDay,seasonProgress,cardPacks} from './season.js';
import { renderStudioPanel } from './vehicle-collection-ui.js';
import { PLAYGROUND_KEY,loadPlayground,savePlayground,normalizePlayground,resolvePlayground,playgroundTracks } from './playground.js';
import { preloadVehicles,vehicleAvailable } from './vehicles.js';
import { renderRaceSetup,SETUP_STEPS } from './race-setup-ui.js';
import { availableEligibleVehicles } from './vehicle-regulations.js';
import { readDrivingInput,bindTouchSteering,bindMouseDriving } from './input.js';
import {GamepadReader,createMenuNavigation} from './gamepad.js';
import { RaceSession,raceGridVehicles } from './race.js';
import { readSavedEditorDocument,savedEditorTrackId } from './track-editor-state.js';
import {findBundledEditorTrack} from './community-tracks.js';
import { renderRaceHUD } from './race-ui.js';

const $ = id => document.getElementById(id);
const foregroundLaunch=new ForegroundLaunchGuard(()=>document.hidden);
const brandUI=mountBrandUI();
initStyledSelects();
const icons = {
  camera: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M7 4L5.5 6H3.5A1.5 1.5 0 002 7.5v7A1.5 1.5 0 003.5 16h13a1.5 1.5 0 001.5-1.5v-7A1.5 1.5 0 0016.5 6H14l-1-2H7Z" stroke="currentColor" stroke-width="1.3"/><circle cx="10" cy="10.5" r="3" stroke="currentColor" stroke-width="1.3"/></svg>',
};
const testingWithAI=testPilotEnabled(location.search);
let testPilot=null;
import {selectProfile,beginTest,endTest,useWorkshopStorage} from './test-profile.js';
import {applyCheat,renderCheats} from './cheats.js';
import {LEAGUE_KEY as driverSaveKey} from './league.js';
import {qualifyingTargets,inWelcome,welcomeAction,welcomeView,welcomeField,welcomeCars,welcomeRounds,prepareWelcome,presentWelcomeGift} from './rally-welcome.js';
import {renderRallyWelcome,renderStarterGarage,foundersProgress} from './rally-welcome-ui.js';
import './rally-welcome.css';
import './grid-banners.css';
import './career-menu.css';
const tour=window.prlDemo;
const launchParams=new URLSearchParams(location.search);
const portalEntry=launchParams.get('abrir');
const developerProfile=!tour&&!testingWithAI&&portalEntry==='developer'?developerWorkshop():null;
let storage,testSession;
try { storage=developerProfile?.storage??tour?.storage??localStorage; } catch { storage=null; }
try {
  if(!testingWithAI){
    testSession=developerProfile?.storage??tour?.storage??sessionStorage;
    storage=selectProfile(developerProfile?.storage??window.prlBeta?.store??storage,testSession);
    if(storage?.testMode)document.body.dataset.testProfile='true';
  }
}catch{testSession=null;}
if(testingWithAI){storage=testSessionStorage(storage);const badge=document.createElement('div');badge.id='test-pilot-status';badge.textContent='PRUEBA IA · SIN GUARDAR';badge.setAttribute('role','status');document.body.append(badge);}
import {garageClass,garageFavorites,garageFolds} from './garage-order.js';
const garageView=garageFolds(storage);
function filterOwned(grid,type){
  for(const button of grid.querySelectorAll('[data-pit-type]'))
    button.setAttribute('aria-pressed',String(button.dataset.pitType===type));
  for(const entry of grid.querySelectorAll('[data-body-type]'))
    entry.hidden=!!type&&entry.dataset.bodyType!==type;
}
const favorites=garageFavorites(storage);
const playgroundOptions=loadPlayground(storage);
let paintId=loadPaint(storage),paintSaved=true,restorePaint=null,updateDrivingLine=null,comparison=null;
let cameraChosen=false;
try { cameraChosen=Boolean(JSON.parse(storage?.getItem(PLAYGROUND_KEY)||'null')?.options?.camera); } catch { /* Optional local preference. */ }
if(!cameraChosen&&!matchMedia('(prefers-reduced-motion: reduce)').matches)playgroundOptions.camera='chase-high';
const tapSteering=new TapSteering();
const welcomeEntry=!tour&&!testingWithAI&&!storage?.testMode&&!launchParams.has('track')&&(!portalEntry||portalEntry==='inicio');
const league=developerProfile??new League(storage,{legacyVehicle:playgroundOptions.vehicleId,welcome:welcomeEntry});
if(window.prlBeta?.events)window.prlBeta.readPass=state=>seasonProgress(state,seasonDay(league));
const showingWelcome=()=>welcomeEntry&&inWelcome(league.state);
let welcomeMessage='';
const raceDust=new RaceDust(league);
let allMusic=false;
let leaguePage='time-attack',leagueSelection=null,leagueMessage='',leagueAttempt=null,rankingMetric='xp',rankingTrack='all';
let freeMenu,dailyRun=null,dailyGarage=null;
let journeyView='career',timeAttackNextEventId=null;
let telemetry=launchParams.get('perfil')==='1',perfPanel=null;
const testAccess=()=>storage?.testMode||['developer','cheats','pruebas'].includes(portalEntry);
let testSetup=false, quickBriefing=false, roadId=null;
let leagueOrigin='home',workshopLoaner=null,economyBusy=false,resultsSettling=false,eventPreparation=null,preferencesSetupReturn=null,leagueReturn=null;
let historyGuard=false,historyRemoving=false;
function isJourneyRoot(){return leaguePage==='time-attack'&&journeyView==='career'&&competitionView==='local'&&!leagueSelection;}
function canNavigateBack(){return !!pilotDialog||celebration.visible||preferencesOpen||fullGarage()||workbench?.visible||setupOpen||['finished','ready','countdown','running','paused'].includes(state)||state==='hub'&&(raceLaunching||!isJourneyRoot());}
function syncNavigation(){
 queueMicrotask(()=>{if(historyRemoving)return;const needed=canNavigateBack();if(needed&&!historyGuard){history.pushState({prlOverlay:true},'');historyGuard=true;}else if(!needed&&historyGuard){historyRemoving=true;historyGuard=false;history.back();}});
}
window.addEventListener('popstate',()=>{historyGuard=false;if(historyRemoving){historyRemoving=false;return;}if(canNavigateBack())backFromMenu();syncNavigation();});
// Entries already in progress keep the signed-up car, even across changes
// to the index. Never persist this exception in the free race settings.
function gridState(){
  if(testSetup)return null;
  const enteredVehicle=eventPreparation&&entryFor(league,eventPreparation.id)?.vehicleId;
  return enteredVehicle?{...league.state,enteredVehicle}:league.state;
}
function raceSetupVehicles(){
  if(testSetup)return VEHICLES;
  const e=eventPreparation&&league.event(eventPreparation.id),run=e&&entryFor(league,e.id);
  const locked=run?.vehicleId||e?.loaner;
  return VEHICLES.filter(v=>locked?v.id===locked:league.owns(v.id)||v.id===e?.stock);
}
function rememberLeagueOrigin(selector){leagueOrigin=leaguePage;leagueReturn={scroll:$('playground-hub').scrollTop,selector};}
function leaveLeagueDetail(){
  leaguePage=leagueOrigin;leagueSelection=null;leagueMessage='';refreshPlayground();
  if(leagueReturn){
    $('playground-hub').scrollTop=leagueReturn.scroll;
    $('playground-form').querySelector(leagueReturn.selector)?.focus({preventScroll:true});
  }
}
// Keep only navigation data. Returning always renders the current wallet and entry.
const sectionTrail=[];
function rememberSection(destination,trigger){
  if(state!=='hub'||showingWelcome())return;
  if(leaguePage===destination&&!leagueSelection)return;
  const seen=sectionTrail.findIndex(s=>s.page===destination&&!s.selection);
  if(seen!==-1){sectionTrail.length=seen;return;}
  const form=$('playground-form');
  const focus=trigger||document.activeElement;
  const attr=['data-journey-nav','data-league-page','data-week-action','data-open-driver','data-pilot-go']
    .find(a=>focus?.hasAttribute(a));
  const selector=attr?`[${attr}="${CSS.escape(focus.getAttribute(attr))}"]`:null;
  sectionTrail.push({page:leaguePage,view:journeyView,selection:leagueSelection,origin:leagueOrigin,
    source:leagueReturn,roadId,scroll:$('playground-hub').scrollTop,selector,
    index:selector?[...form.querySelectorAll(selector)].indexOf(focus):-1});
}
function leaveSection(){
  const parent=sectionTrail.pop();
  if(!parent){navigateJourney('career');return;}
  leaguePage=parent.page;journeyView=parent.view;leagueSelection=parent.selection;
  leagueOrigin=parent.origin;leagueReturn=parent.source;leagueMessage='';
  roadId=parent.roadId;
  refreshPlayground();
  $('playground-hub').scrollTop=parent.scroll;
  if(parent.selector)$('playground-form').querySelectorAll(parent.selector)[parent.index]?.focus({preventScroll:true});
}
function prepareQuick(vehicleId,practice=false,invite=null,direct=false,trackId){
  return prepareGrid({vehicleId,mode:practice?'practice':'quick',invite,direct,trackId});
}
function prepareGrid({vehicleId,mode,invite=null,direct=false,trackId}){
  const configurable=mode!=='quick';
  invitedRace=invite;
  testSetup=false;quickBriefing=!configurable;eventPreparation=null;leagueAttempt=null;workshopLoaner=null;
  const current=vehicleId||playgroundOptions.vehicleId;
  Object.assign(playgroundOptions,freeGrid(league.owns(current)?current:league.state.owned[0],
    configurable?playgroundOptions.trackId:invite?.trackId??trackId));
  if(mode==='practice')Object.assign(playgroundOptions,{mode:'practice',interaction:'ghost'});
  if(mode==='custom')playgroundOptions.carCategory='any';
  if(direct){
    quickBriefing=false;
    playgroundOptions.ownedVehicleIds=league.state.owned;
    return launchPlayground();
  }
  showSetup(configurable?'circuit':'car');
}
function competitionPage(id){
  return ({duel:'home',cup:'cups',tournament:'tournaments',challenge:'chrono'})[league.event(id)?.kind]||'home';
}
async function enrollFromPreview(button){
  if(!separateEntry(league)||economyBusy||raceLaunching)return;
  const id=button.dataset.leagueEnroll;
  economyBusy=true;button.disabled=true;
  try{
    await league.execute(()=>league.enroll(id,{quoteRevision:Number(button.dataset.revision)}));
    if(!entryFor(league,id))throw Error('No se ha confirmado la inscripción.');
    dismissPilot();
    leagueSelection=null;leaguePage=competitionPage(id);showHub();
    prepareLeague(id,'setup');
  }catch(error){
    button.disabled=false;
    if(pilotDialog)pilotDialog.querySelector('.pilot-error').textContent=error.message;
    else{leagueMessage=error.message;refreshPlayground();}
  }finally{economyBusy=false;}
}
function prepareLeague(id,request='prepare'){
 const enrolled=entryFor(league,id);
 if(id==='duel-club'&&!enrolled){
   const step=clubEntryStep(league.state,request);
   if(step!=='setup'){
     const preview=()=>openPilot(clubPass(league),{kind:'pass'});
     if(step==='team')inviteTeam(openPilot,league.state.animations,preview);
     else preview();
     return;
   }
 }
 if(separateEntry(league)&&!enrolled){
   leagueOrigin=leaguePage;leagueSelection=id;leaguePage=competitionPage(id);showHub();
   return;
 }
 invitedRace=null;
 testSetup=false;quickBriefing=false;
 const e=league.event(id),run=enrolled;
 const solo=run?.qualifying||e.qualifiers&&!run||e.kind==='challenge';
 eventPreparation={id,revision:league.state.revision};workshopLoaner=null;leagueAttempt=null;
 Object.assign(playgroundOptions,{trackId:run?.qualifying?e.qualifiers[run.stage]:e.qualifiers&&!run?e.qualifiers[0]:e.kind==='duel'?duelTrack(league.state,e):e.tracks[run?.stage||0],vehicleId:e.loaner||run?.vehicleId||$('league-event-car')?.value||playgroundOptions.vehicleId,mode:solo?'practice':'race',laps:solo?1:e.laps,count:e.kind==='duel'?2:4,carCategory:e.category,difficulty:['novice','club','expert'][e.tier],width:'original',weather:'clear',surface:'track',pace:'normal',interaction:solo?'ghost':'contact',fieldLevels:'uniform'});
 showSetup('car');
}
const celebration=new EconomyCelebration({
  thumbnail:async id=>(await cardView()).thumbnail(id,'meta'),
  onNavigate:page=>{leaguePage=page;leagueSelection=null;showHub();},
  sound:(kind='confirm')=>audio.ui(kind),
  onStateChange:syncNavigation
});
let pilotDialog=null, prizeCleanup=null, invitedRace=null;
let renderedDay=null,renderedPassDay=null, showingToday=false;
function dismissPilot(){
  const old=pilotDialog;
  pilotDialog=null;
  prizeCleanup?.();prizeCleanup=null;showingToday=false;
  if(old){old.close();old.remove();syncNavigation();}
}
// Preserve the original button and its delegated handler, including the paid entry guard.
function placeMetaBack(back,primary,previous=false){
  if(!back||!primary)return;
  const row=document.createElement('div');
  row.className='meta-actions';
  primary.before(row);
  back.classList.add('meta-back');
  if(previous)back.innerHTML=clubIcon('caret-right','icon-back');
  else back.textContent='×';
  row.append(back,primary);
}
// Modal sheets own focus. Keep both navigation bars inside the active surface.
function mountMetaBars(sheet,wallet,active){
  for(const bar of sheet.querySelectorAll(':scope > .driver-strip,:scope > .journey-navigation'))bar.remove();
  sheet.classList.add('meta-frame');
  const selected=active||$('playground-hub').querySelector(':scope > .journey-navigation [aria-current]')?.dataset.journeyNav;
  sheet.insertAdjacentHTML('afterbegin',driverHeader(league,{wallet}));
  sheet.insertAdjacentHTML('beforeend',renderJourneyNavigation({active:selected,club:clubOverview(league)}));
  const onBar=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    e.stopPropagation();
    if(economyBusy||raceLaunching)return;
    if(sheet===$('garage-content')&&shop?.guided)return;
    if(sheet===pilotDialog)dismissPilot();
    else if(sheet===celebration.dialog)celebration.close();
    else if(sheet===$('garage-content')){if(shop?.busy)return;closeGarage();}
    else if(sheet===$('preferences-overlay')){
      preferencesSetupReturn=null;
      closePreferences();
      if(b.matches('.journey-settings'))return;
    }else closeSetup(false);
    if(b.dataset.journeyNav){
      navigateJourney(b.dataset.journeyNav==='tracks'?'trials':b.dataset.journeyNav);
      return;
    }
    if(state!=='hub')navigateJourney('career');
    if(b.hasAttribute('data-pilot-today'))openToday();
    else if(b.hasAttribute('data-open-driver'))openDriverProfile(!!e.target.closest('[data-current-team]'));
    else openPreferences();
  };
  sheet.firstElementChild.addEventListener('click',onBar);
  sheet.lastElementChild.addEventListener('click',onBar);
}
function openPilot(content,{before=league.state.credits,kind='today'}={}){
  dismissPilot();
  const d=document.createElement('dialog');
  d.className='pilot-dialog';
  d.setAttribute('aria-labelledby','pilot-title');
  d.innerHTML=`<div class="pilot-scroll">
    <button type="button" data-pilot-close aria-label="Cerrar">×</button>
    ${!league.saved||testingWithAI?'<p class="pilot-hint" role="status">Solo esta sesión</p>':''}
    ${content}<p role="status" class="pilot-error"></p></div>`;
  const back=d.querySelector('[data-pilot-close]');
  if(kind==='reset'||kind==='welcome-profile'){
    const confirm=kind==='reset';
    d.classList.add('progress-dialog');
    if(confirm){
      d.setAttribute('role','alertdialog');
      d.setAttribute('aria-describedby','reset-description');
    }
    back.textContent=confirm?'Cancelar':'Volver';
    back.removeAttribute('aria-label');
    d.querySelector('.reset-actions').prepend(back);
  }else if(kind==='grid'){
    d.classList.add('grid-dialog');
    back.removeAttribute('aria-label');
    back.textContent='Volver';
    d.querySelector('.grid-title').prepend(back);
  }else mountMetaBars(d,before,kind==='pass'?'leagues':undefined);
  const primary=d.querySelector('.pilot-launch');
  if(kind==='race'&&primary){
    const row=document.createElement('div');
    row.className='race-actions';
    // A fifth-race box can add another car panel. Keep both decisions
    // above the navigation while the list of earned rewards can scroll.
    d.querySelector('.pilot-scroll').after(row);
    back.removeAttribute('data-pilot-close');
    back.setAttribute('data-close-to-home','');
    back.setAttribute('aria-label','Salir a Carrera');
    back.className='finish-exit';
    back.textContent='Salir';
    row.append(back,primary);
  }else placeMetaBack(back,primary);
  document.body.append(d);pilotDialog=d;
  d.addEventListener('cancel',e=>{e.preventDefault();dismissPilot();});
  d.addEventListener('click',async e=>{
    const b=e.target.closest('button');
    if(!b||economyBusy)return;
    if(b.hasAttribute('data-replay-starter')){await showStarterDelivery(true);return;}
    if(b.hasAttribute('data-reset-progress')){openProgressPrompt(true);return;}
    if(b.hasAttribute('data-confirm-reset')&&kind==='reset'){await confirmProgressReset(d);return;}
    if(b.matches('[data-motor-target],[data-motor-detail],[data-free-drive]')){await motorAction(b);return;}
    if(b.hasAttribute('data-collect-car')){
      const next=nextDrive(league);
      if(next.kind!=='unlock'||next.ref!==b.dataset.collectCar)return;
      await economyAction(()=>league.unlock(next.ref));
      return;
    }
    if(b.hasAttribute('data-league-enroll')){await enrollFromPreview(b);return;}
    if(b.hasAttribute('data-club-pass')||b.hasAttribute('data-club-setup')){
      const reviewed=b.hasAttribute('data-club-setup');
      dismissPilot();
      if(state!=='hub')navigateJourney('career');
      if(reviewed&&!league.state.welcome&&league.owns('borough')&&!league.state.mastery.club)playgroundOptions.vehicleId='borough';
      prepareLeague('duel-club',reviewed?'setup':'prizes');
      return;
    }
    if(b.hasAttribute('data-take-club')){
      await economyAction(()=>league.claimTrophy('club'));return;
    }
    if(b.hasAttribute('data-pilot-close')||b.hasAttribute('data-turbo-back')){dismissPilot();return;}
    if(b.hasAttribute('data-close-to-home')){dismissPilot();navigateJourney('home');return;}
    if(b.hasAttribute('data-prize-garage')){dismissPilot();navigateJourney('garage');return;}
    if(b.hasAttribute('data-get-gift')){
      economyBusy=true;b.disabled=true;
      try{
        const prior=league.state;
        const r=await league.execute(()=>league.claimDaily(Number(b.dataset.getGift)));
        if(d!==pilotDialog){refreshPlayground();return;}
        const played=r.gift&&await presentDelivery(VEHICLES.find(v=>v.id===r.gift),r,prior);
        refreshPlayground();
        if(!played||r.leagues?.length)showPilotGift(r);
      }catch(error){b.disabled=false;d.querySelector('.pilot-error').textContent=error.message;}
      finally{economyBusy=false;}
    }
    if(b.hasAttribute('data-enter-invite')){
      const {invitation}=league.calendar();
      if(invitation.day!==Number(b.dataset.enterInvite)||invitation.completed){openToday();return;}
      dismissPilot();prepareQuick(null,false,invitation);
    }
    if(b.hasAttribute('data-prize-result')){dismissPilot();return;}
    if(b.hasAttribute('data-week-shop')){
      const offer=earnedUpgrade(league,driverPlan(league,readJourney().journey),activeReport?.leagueReceipt);
      if(state==='finished'&&offer&&offer.car===b.dataset.weekShop)await openGarage(offer.car,'prize','next');
      return;
    }
    if(b.matches('[data-week-home],[data-week-final]')){
      dismissPilot();navigateJourney('career');
      if(b.hasAttribute('data-week-final'))await runWeekAction('final');
      return;
    }
    if(b.hasAttribute('data-prize-next')){dismissPilot();navigateJourney('career');void runRecommended();}
  });
  d.dataset.kind=kind;d.showModal();syncNavigation();
  back.focus({preventScroll:true});
  for(const image of d.querySelectorAll('[data-league-thumbnail],[data-bay]')){
    cardView().then(g=>g.thumbnail(image.dataset.leagueThumbnail||image.dataset.bay,'meta')).then(url=>{
      if(!image.isConnected)return;
      image.src=url;image.hidden=false;
      if(image.dataset.leagueThumbnail)image.nextElementSibling.hidden=true;
    }).catch(()=>{ /* Keep the existing fallback. */ });
  }
  return d;
}
function inspectGrid(key){
  if(state!=='hub'||raceLaunching||economyBusy||setupOpen||pilotDialog)return;
  try{
    const s=league.state;
    let prepared,rules;
    if(showingWelcome()){
      if(key!==welcomeView(league,true).gridKey)return;
      rules=welcomeField(league,key);
      prepared=prepareWelcome(rules,playgroundOptions.camera);
    }else{
      const event=weekRace(s,key,league.calendar().invitation);
      if(!event){refreshPlayground();return;}
      const final=key==='final';
      rules={seed:final?38171:raceSeed(s),final};
      prepared=prepareWeekRace({...event,category:event.carCategory,weekRace:key},playgroundOptions.camera);
    }
    const pilots=gridPilots(prepared,s,rules);
    if(pilots.length<2)return;
    const versus=pilots.length===2;
    openPilot(`<header class="grid-title"><h2 id="pilot-title">Parrilla</h2></header>
      <div class="preview-grid pilot-grid${versus?' flag-duel':''}">${gridBanners(pilots,{many:false,versus,animated:false})}</div>`,
      {kind:'grid'});
  }catch(error){toast(error.message);}
}
function openToday(){
  const d=openPilot(dailyContents(league));
  showingToday=true;
  const info=league.calendar();
  renderedDay=info.day;renderedPassDay=seasonDay(league);
  if(!info.invitation.seen)void league.execute(()=>league.markInvitation()).then(()=>{
    if(state==='hub'&&!setupOpen)refreshPlayground();
  }).catch(error=>{if(d===pilotDialog)d.querySelector('.pilot-error').textContent=error.message;});
}
function syncDay(){
  if(document.hidden||state!=='hub'||renderedDay===null||setupOpen||fullGarage()||preferencesOpen)return;
  const day=league.today();
  if(renderedDay===day&&renderedPassDay===seasonDay(league))return;
  if(showingToday)openToday();
  else if(!pilotDialog&&leaguePage==='time-attack'&&(isJourneyRoot()||['daily','pass','store'].includes(journeyView)))refreshPlayground();
}
document.addEventListener('visibilitychange',syncDay);
window.addEventListener('focus',syncDay);
// Align with civil midnight even when the hub was opened off the minute.
// Background tabs catch up on focus or visibilitychange.
function scheduleCalendarRefresh(){
  setTimeout(()=>{scheduleCalendarRefresh();syncDay();},30000-Date.now()%30000+20);
}
scheduleCalendarRefresh();

function revealTeam(slot,options){
  if(!slot||!world?.renderer||world.flat)return;
  const renderer=world.renderer;
  const reduced=!league.state.animations||matchMedia('(prefers-reduced-motion: reduce)').matches;
  import('./team-portraits.js').then(({paintTeam})=>{
    if(slot.isConnected&&renderer===world?.renderer)return paintTeam(slot,renderer,{...options,reduced});
  }).catch(error=>console.warn('Vista del equipo no disponible',error));
}
function displayUpgrade(dialog,receipt){
  const vehicle=VEHICLES.find(v=>v.id===receipt.vehicleId);
  const parent=dialog?.querySelector('.pilot-opening,.celebration-body');
  if(!parent||!vehicle)return;
  const slot=document.createElement('div');
  slot.hidden=true;parent.querySelector('h1,h2')?.after(slot);
  revealTeam(slot,{vehicle,job:'engine'});
}
function collectCurrency(root,source,receipt){
  if(root&&source)animateCurrencies(root,source,receipt,{
    sound:kind=>audio.ui(kind),reduced:!league.state.animations
  });
}
function showSeasonReceipt(receipt,root,source){
  dismissPilot();
  const card=document.createElement('dialog');
  card.className='season-delivery';
  card.setAttribute('aria-labelledby','pilot-title');
  card.innerHTML=seasonReceipt(receipt);
  document.body.append(card);pilotDialog=card;card.showModal();syncNavigation();
  const reduced=!league.state.animations||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const delay=reduced?0:380;
  const ready=performance.now()+delay;
  const close=()=>{if(pilotDialog===card)dismissPilot();};
  const timer=setTimeout(close,5000+delay);
  card.addEventListener('click',()=>{if(performance.now()>=ready)close();});
  card.addEventListener('cancel',e=>{e.preventDefault();close();});
  prizeCleanup=()=>{
    clearTimeout(timer);
    if(!root.isConnected)return;
    if(receipt.credits||receipt.gems)collectCurrency(root,source,receipt);
    source?.focus({preventScroll:true});
  };
  audio.ui('confirm');
}
function presentPrize(d,r,kind,resume=false){
  const reduced=resume||!league.state.animations||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const credits=Math.max(0,r.credits||0),cards=(r.cards||[]).reduce((sum,c)=>sum+c.count,0);
  const first=league.state.validFinishes===1&&r.eventId==='quick';
  const tied=!!r.eventId&&league.event(r.eventId)?.kind==='duel'&&r.rank===null;
  const won=!!r.eventId&&!tied&&(r.rank??r.position)===1;
  const special=!!d.querySelector('.new-arrival')||first;
  const end=league.state.credits;
  const effects={kind,credits,cards,reduced,end,won,special,event:r.eventId?league.event(r.eventId):null,sound:k=>audio.ui(k)};
  const stop=animateReward(d,effects);
  prizeCleanup=stop;
  if(reduced||!special&&!won)audio.ui('confirm');
}
function showPilotGift(r){
  const m=driverPlan(league,readJourney().journey);
  const d=openPilot(giftContents(league,r,m),{kind:'gift',before:r.balanceAfter-r.credits});
  presentPrize(d,r,r.leagues?.length?'league':r.type==='trophy'?'cup':r.gift?'car':'gift');
}
async function motorAction(b){
  if(economyBusy||raceLaunching)return;
  dismissPilot();
  navigateJourney('career');
  if(b.hasAttribute('data-motor-target')){
    if(starterMotor(league)?.kind==='target'){
      if(b.hasAttribute('data-training'))await prepareQuick(undefined,false,null,true);
      else navigateJourney('garage');
    }
  }else if(b.hasAttribute('data-motor-detail')){
    leagueOrigin=leaguePage='collection';leagueReturn=null;
    leagueSelection=null;showHub();await openGarage('coda','hub',true);
  }else await prepareQuick(b.dataset.freeDrive,false,null,true);
}
async function runWeekAction(id){
  if(state!=='hub'||raceLaunching||economyBusy||setupOpen||!world)return;
  const plan=driverPlan(league,readJourney().journey);
  const option=plan.week?.options.find(o=>o.id===id);
  if(id==='cup'&&option){prepareLeague(option.event);return;}
  if(id==='league'&&option){prepareLeague('duel-'+plan.level.id);return;}
  if(id==='chrono'&&option){navigateJourney('trials');return;}
  if(id==='shop'&&option){await openGarage(option.car,'hub','next');return;}
  const grid=weekRace(league.state,id,league.calendar().invitation);
  if(!grid){refreshPlayground();toast('Revisa los retos disponibles.');return;}
  economyBusy=true;
  const revision=league.state.revision;
  try{
    testSetup=false;quickBriefing=false;invitedRace=eventPreparation=workshopLoaner=null;
    leagueAttempt=await league.execute(()=>league.begin('quick',grid.vehicleId,
      {weekRace:id,invitationDay:grid.invitationDay,quoteRevision:revision}));
    await launchPlayground();
  }catch(error){toast(error.message);}
  finally{
    economyBusy=false;
    if(state==='hub'){leagueAttempt=null;refreshPlayground();}
  }
}
async function runRecommended(){
  if(state!=='hub'||raceLaunching||economyBusy||setupOpen)return;
  const m=driverPlan(league,readJourney().journey);
  if(m.kind==='week'){await runWeekAction(m.ref);return;}
  if(m.kind==='school'||m.kind==='collect'){
    await prepareQuick(m.kind==='school'?'coda':playgroundOptions.vehicleId,false,null,true);
    return;
  }
  if(m.kind==='trials'){navigateJourney('trials');return;}
  if(m.kind==='trophy'){await economyAction(()=>league.claimTrophy(m.ref));return;}
  if(m.second){await economyAction(()=>league.unlock(m.ref));return;}
  if(m.kind==='target'&&m.garage){navigateJourney('garage');return;}
  if(m.kind==='unlock'||m.kind==='target'){
    leagueOrigin=leaguePage='collection';leagueReturn=null;
    leagueSelection=null;showHub();await openGarage(m.ref,'hub',true);return;
  }
  if(m.kind==='event'){
    rememberLeagueOrigin('[data-pilot-go]');
    leaguePage=competitionPage(m.ref);leagueSelection=m.ref;refreshPlayground();$('playground-hub').scrollTop=0;return;
  }
  if(m.kind==='duel'){prepareLeague(m.ref);return;}
  prepareQuick();
}
function showClubPrize(r,resume=false){
  if(!r||r.qualifying||r.eligible===false&&!r.final)return;
  if(r.type==='vehicle_upgraded'&&r.vehicleId==='coda'&&r.level===2){
    const offer=nextDrive(league).ref==='duel-club'&&!league.state.run;
    const upgrade=openPilot(`<div class="pilot-opening"><span class="pilot-kicker">Mejora instalada</span>
      <h2 id="pilot-title">${modelName(r.vehicleId)} · ${scoreLabel(r.score)}</h2><p>Motor · +1,5 % de aceleración · ${r.credits} CR</p>
      ${offer?'<button class="pilot-launch" data-club-pass>Ver Liga Club</button>':''}
      <button class="${offer?'pilot-alt':'pilot-launch'}" data-free-drive="coda">Probar gratis en el Sáhara</button>
      <button data-close-to-home>Volver al inicio</button></div>`,{kind:'gift'});
    displayUpgrade(upgrade,r);
    return;
  }
  if(r.gift||r.type==='trophy'){showPilotGift(r);return;}
  if(!r.eventId){
    celebration.show(r,{mountBars:mountMetaBars,animations:league.state.animations,saved:league.saved&&!testingWithAI});
    if(r.type==='vehicle_upgraded')displayUpgrade(celebration.dialog,r);
    return;
  }
  const m=driverPlan(league,readJourney().journey),offer=earnedUpgrade(league,m,r);
  const p=finishPrize(league,r,offer);
  const reached=LEAGUES.find(l=>r.leagues?.includes(l.id));
  const title=reached?'¡Liga '+reached.name+' abierta!':p.title;
  const art=r.leagues?.length||r.rank===1||r.position===1||r.license;
  const d=openPilot(`<div class="pilot-opening">
    ${prizeHeading(r,title,activeReport)}
    <div data-prize-art></div>
    <div data-prize-cards>${p.body}</div>
    ${r.eventBonus?'<p>Incluye +'+r.eventBonus+' CR de la invitación.</p>':''}
    ${r.pack?'<p class="award-source">Incluye sobre estándar'+(r.bonusCR?' · +'+r.bonusCR+' CR':'')+(r.bonusGems?' · +'+r.bonusGems+' gemas':'')+'</p>':''}
    ${prizeActions(league,m,r,p.shopInCard?null:offer)}
  </div>`,{kind:'race',before:resume?r.balanceAfter:r.balanceAfter-r.credits});
  if(!art)d.querySelector('[data-prize-art]').style.height='68px';
  d.dataset.place=String(r.rank||r.position||'');
  presentPrize(d,r,reached?'league':art?'cup':'coin',resume);
  if(resume)d.querySelector('[data-week-shop]')?.focus();
}
// Cards, daily gifts and league trophies all deliver a car through the same
// film. Keep the original receipt for the reward summary and the ledger.
async function presentDelivery(vehicle,receipt,prior){
  dismissPilot();
  garageLoading=true;
  const stage=document.createElement('dialog');
  try{
    if(receipt.gift){
      stage.className='delivery-studio delivery-loading';
      stage.setAttribute('aria-label','Nuevo coche');
      stage.oncancel=e=>e.preventDefault();
      document.body.append(stage);
      stage.showModal();
      globalThis.prlLoading?.begin('Preparando tu coche',stage,0);
    }
    const [{presentCar},view]=await Promise.all([import('./car-reveal.js'),getGarage().catch(error=>{
      if(!receipt.gift)throw error;
      console.warn('Garaje 3D no disponible',error);
      return null;
    })]);
    await presentCar({stage,vehicle,receipt,view,audio,priorScore:garageScore(prior,vehicle),
      reduced:!league.state.animations||matchMedia('(prefers-reduced-motion: reduce)').matches});
  }catch(error){
    console.warn('Presentación de garaje',error);
    return false;
  }finally{stage.remove();garageLoading=false;}
  return true;
}
async function economyAction(fn){
 if(economyBusy)return;economyBusy=true;
 try{
   const prior=league.state;
   const receipt=await league.execute(fn);
   if(receipt?.type==='vehicle_upgraded'||receipt?.gift){
     const vehicle=VEHICLES.find(v=>v.id===(receipt.vehicleId||receipt.gift));
     const collection=leaguePage==='collection';
     const played=await presentDelivery(vehicle,receipt,prior);
     if(!played||receipt.type==='trophy'){
       refreshPlayground();showClubPrize(receipt);return;
     }
     if(collection){
       refreshPlayground();
       const card=$('playground-hub').querySelector('[data-league-car="'+vehicle.id+'"]');
       card?.scrollIntoView({block:'nearest',behavior:'instant'});
     }else{
       navigateJourney('career');
       if(!league.state.firstWeek&&nextDrive(league).ref==='duel-club'&&!league.state.run)prepareLeague('duel-club');
     }
     return;
   }
   refreshPlayground();if(receipt?.id)showClubPrize(receipt);
 }
 catch(error){leagueMessage=error.message;refreshPlayground();toast(error.message);}finally{economyBusy=false;}
}

const defaultDriverCar=()=>league.state.owned[0]||league.state.welcome?.starter||welcomeCars[0];
if(!league.owns(playgroundOptions.vehicleId))playgroundOptions.vehicleId=defaultDriverCar();
if(showingWelcome()){
  const round=welcomeRounds[league.state.welcome.step]||welcomeRounds.duel;
  Object.assign(playgroundOptions,{trackId:round.trackId,vehicleId:welcomeView(league,true).carId,mode:'practice',carCategory:'same-model',width:'original'});
}
playgroundOptions.ownedVehicleIds=league.state.owned;
const linkedTrack=tour?.stage.track??launchParams.get('track');
const linkedCourse=linkedTrack&&playgroundTracks(undefined,storage).find(t=>t.id===linkedTrack);
const linkedStudy={art:launchParams.get('art')??'a',width:launchParams.get('width')??'12'};
const devStudies=linkedTrack&&forestStudies().some(s=>s.track.id===linkedTrack)?{[linkedTrack]:linkedStudy}:{};
if(linkedCourse)Object.assign(playgroundOptions,{trackId:linkedCourse.id,width:'original'});
// An explicit practice link uses the normal start grid and lap timer. It never
// enrolls the player or writes a new default session to their saved settings.
const linkedGhost=launchParams.get('play')==='ghost'&&!launchParams.has('sector');
const linkedPractice=linkedCourse&&(linkedGhost||launchParams.get('play')==='practice')&&!testingWithAI;
const demoLap=linkedPractice&&linkedGhost&&linkedTrack==='world-sahara'&&launchParams.get('guia')==='1';
if(demoLap)playgroundOptions.vehicleId='coda';
const linkedQualifying=launchParams.get('play')==='qualifying';
const linkedRace=tour?tour.prepareRace(developerRace,VEHICLES,upgradedVehicle):linkedCourse&&(linkedQualifying||launchParams.get('play')==='race')&&!testingWithAI?
  developerRace(linkedCourse.id,playgroundOptions.vehicleId,Math.min(15,Number(launchParams.get('ia')??15)),linkedQualifying,linkedStudy):null;
if(linkedPractice)Object.assign(playgroundOptions,{mode:'practice',carCategory:'any',
  camera:'chase-high',pace:'normal',weather:'track',surface:'track'});
let preferences=loadPreferences(storage),preferencesOpen=false,preferencesTab='game',preferencesFocus,preferencesContext='settings';
const thirdPartyNotices={status:'idle',text:'',open:false};
let setupOpen=false,setupFocus,setupStep='circuit',thumbnailRequest=0,raceLaunching=false;
let lastGarageVehicle=null,shop=null;
function workshopCar(){
  return [lastGarageVehicle,playgroundOptions.vehicleId].find(id=>id&&league.owns(id))||defaultDriverCar();
}
const practiceTimes=new PracticeTimes(storage);
const resultRecords=new RaceRecords(storage);
const ghostRecords=new GhostRecords(storage);
const timeAttackProgress=new TimeAttackProgress(storage),timeAttackCaptures=new TimeAttackCaptureStore(storage),timeAttackContexts=new Map();
let competition=null,competitionView='local',competitionRun=null;
let competitionHubBinding=null,competitionResultBinding=null;
let competitionConfig={enabled:false,mode:'off'};
try{competitionConfig=resolveTimeAttackCompetitionConfig();}catch{console.warn('Competition build configuration is unavailable.');}
let selectedTimeAttackId=TIME_ATTACK_EVENTS[0].id,timeAttackEventId=null,timeAttackSplits=null,timeAttackAttempt=null,pendingTimeAttackGhost=null;
const splitHUD=document.createElement('div');splitHUD.id='time-attack-split';splitHUD.hidden=true;document.body.append(splitHUD);
const raceHUD=mountTimeAttackHUD(splitHUD);
const timeAttackRestart=document.createElement('button');timeAttackRestart.type='button';timeAttackRestart.id='time-attack-restart';timeAttackRestart.innerHTML=clubIcon('arrow-clockwise')+'<span>Reiniciar</span>';timeAttackRestart.title='Reiniciar (R)';timeAttackRestart.setAttribute('aria-label','Reiniciar intento de contrarreloj');timeAttackRestart.hidden=true;timeAttackRestart.addEventListener('click',()=>reset());document.body.append(timeAttackRestart);
let ghostRecorder,ghostLap=null,ghostChallenge=null,ghostGuide=null;
// Local fitting links use the same car selector as the development practice.
const studyCar=linkedPractice&&!linkedGhost&&['localhost','127.0.0.1'].includes(location.hostname)
  ?VEHICLES.find(v=>v.model===launchParams.get('car')):null;
const directPractice=linkedPractice&&developerPractice(linkedCourse.id,launchParams.get('sector'),studyCar?.id??playgroundOptions.vehicleId,{...linkedStudy,ghostMode:linkedGhost});
if(!directPractice&&!linkedRace&&!playerCourses().some(t=>t.id===playgroundOptions.trackId)){
  Object.assign(playgroundOptions,{trackId:'world-sahara',width:'original',surface:'track',weather:'track'});
}
const initialPlayground=linkedRace||directPractice||resolvePlayground(playgroundOptions,playerCourses());
const settings=(initialPlayground.error?resolvePlayground({},playerCourses()):initialPlayground).settings;
if((directPractice||linkedRace)&&CAMERA_VIEWS.some(v=>v.id===launchParams.get('camera')))settings.camera=launchParams.get('camera');
let world, circuit, drive, laps, best = null, state = 'loading', countdown = 0, toastTime = 0, finishedTime = null;
let lastFrame = performance.now(), uiTimer = 0, mapRoute, modalFocus, garage;
let workbench,kitFocus,touchControls,mouseControls,rallyRescue,garageContext='session',garageSurface=null;
let timingContext,previousPersonalLap=null,previousLaps=null,activeReport=null,leaderboardAbort;
let garageLoading=false,kitLoading=false;
let vehicleLoadRequest=0;
let race=null;
const keys = new Set(), pointers = new Map(), audio = new EngineAudio();
audio.setOptions(preferences);
const haptics=createHapticFeedback({bridge:createNativeHaptics()});
haptics.setEnabled(preferences.hapticsEnabled);
if(competitionConfig.enabled&&!testingWithAI&&!storage?.testMode)competition=new TimeAttackCompetitionController({
  client:new TimeAttackCompetitionClient({baseURL:competitionConfig.baseURL}),storage,
  resolveContext:competitionContext,onChange:()=>{if(competition)refreshCompetitionPanels();},
});
let audioInput='pointer';
window.addEventListener('pointerdown',()=>{audioInput='pointer';audio.unlock({scene:audioScene()});},{capture:true,passive:true});
window.addEventListener('keydown',e=>{audioInput='keyboard';if(!e.repeat)audio.unlock({scene:audioScene()});},true);
document.addEventListener('visibilitychange',()=>audio.setHidden(document.hidden));
document.addEventListener('focusin',e=>{if((audioInput==='keyboard'||inputDevice==='gamepad')&&e.target.matches('button,select,summary,input'))audio.ui('navigate');});
document.addEventListener('click',e=>{
  const cue=menuCue(e.target.closest('button,summary'));
  if(cue)audio.ui(cue);
},true);
document.addEventListener('input',e=>{
  const key=e.target.dataset.audioLevel;if(!AUDIO_LEVELS.some(([id])=>id===key))return;
  preferences=normalizePreferences({...preferences,[key]:Number(e.target.value)/100});audio.setOptions(preferences);savePreferences(storage,preferences);
  e.target.closest('label').querySelector('output').textContent=`${Math.round(preferences[key]*100)}%`;audio.ui('navigate');
});

const performanceStats = new PerformanceStats(), simulationClock = new FixedStepClock(), resolution = new AdaptiveResolution(devicePixelRatio,graphicsPolicy(preferences,devicePixelRatio));
const startButton = $('start-btn'); startButton.disabled = true;
document.querySelector('.brand').innerHTML=clubWordmark();
$('preferences-btn').innerHTML=clubIcon('gear-six');
$('camera-icon').innerHTML = icons.camera;
const gamepadReader=new GamepadReader();
let gamepadState=null,padFamily='standard',inputDevice=matchMedia('(pointer:coarse)').matches?'touch':'keyboard';
const inputPrompts=document.createElement('div');inputPrompts.id='game-input-prompts';inputPrompts.className='game-input-prompts';document.body.append(inputPrompts);
function fullGarage(){return !$('garage-overlay').classList.contains('hidden');}
function menuRoot(){
  if(garageLoading){
    const delivery=document.querySelector('dialog.delivery-studio[open]');
    if(delivery)return delivery;
  }
  if(film?.foreground)return film.panel;
  if(pilotDialog)return pilotDialog;
  if(celebration.visible)return celebration.dialog;
  if(styledSelectRoot())return styledSelectRoot();
  if(!$('prl-splash').hidden)return $('prl-splash');
  if(preferencesOpen)return $('preferences-content');
  if(fullGarage())return $('garage-content');
  if(workbench?.visible)return $('track-kit-content');
  if(setupOpen)return $('club-setup');
  if(state==='finished')return $('result-content');
  if(state==='paused')return $('pause-overlay');
  if(state==='hub')return $('playground-hub');
  if(state==='ready')return $('intro');
  return null;
}
function updateInputPrompts(){
  document.body.dataset.input=inputDevice;
  const ps=padFamily==='playstation',confirm=ps?'✕':'A',back=ps?'○':'B';
  const menuHint=inputDevice==='gamepad'?`${confirm} Confirmar · ${back} Volver · ${ps?'L1 / R1':'LB / RB'} Cambiar categoría`:'← → Seleccionar · Enter Confirmar · Esc Volver';
  for(const node of document.querySelectorAll('.gamepad-context-hint'))node.textContent=menuHint;
  for(const node of document.querySelectorAll('.controller-status'))node.textContent=inputDevice==='gamepad'?(ps?'DualSense / PlayStation':'Mando estándar'):inputDevice==='touch'?'Controles táctiles':'Teclado y ratón · Mando: pulsa un botón';
  if(testingWithAI){inputPrompts.textContent='Prueba IA · Esc: pausa · C: cámara';return;}
  inputPrompts.textContent=inputDevice==='gamepad'?'Stick Girar · R2 / RT Acelerar · L2 / LT Frenar · Options / Menu Pausa':inputDevice==='mouse'?'Mantén clic izquierdo y mueve para girar · Clic derecho: freno':inputDevice==='touch'?'':'← → / A D Girar · ↓ / S Frenar · Esc Pausa';
}
function setInputDevice(device,family){const changed=device!==inputDevice||family&&family!==padFamily;if(family)padFamily=family;if(!changed)return;inputDevice=device;updateInputPrompts();}
function backFromMenu(){
  if(fullGarage()&&shop?.guided){if(!shop.busy)closeGarage();return;}
  if(garageLoading&&menuRoot()?.matches('.delivery-studio')){
    menuRoot().querySelector('button:not([hidden])')?.click();return;
  }
  if(film?.foreground){film.stop();return;}
  audio.ui('back');
  if(pilotDialog){dismissPilot();return;}
  if(celebration.visible){celebration.close();return;}
  if(styledSelectOpen()){closeStyledSelect(true);return;}
  if(!$('prl-splash').hidden){if(state!=='loading')brandUI.dismiss();return;}
  if(preferencesOpen){closePreferences();return;}
  if(fullGarage()){if(shop?.editing)shop.back();else closeGarage();return;}
  if(workbench?.visible){closeKit();return;}
  if(setupOpen){backSetup();return;}
  if(state==='finished'&&activeReport?.details){resultDetails(false);return;}
  if(state==='finished'||state==='ready'){leaveDrive();return;}
  if(state==='hub'&&raceLaunching){vehicleLoadRequest++;raceLaunching=false;competition?.cancel();refreshPlayground();return;}
  if(state==='hub'&&leaguePage==='time-attack'&&competitionView==='daily'){setCompetitionView('local');return;}
  if(state==='hub'&&leaguePage==='time-attack'&&journeyView==='free'&&freeMenu.step!=='ready'){
    changePractice('back');return;
  }
  if(state==='hub'&&leaguePage==='time-attack'&&journeyView==='developer'){
    if($('playground-hub').querySelector('.dev-collection'))return closeDeveloperCollection();
    navigateJourney(developerBack);return;
  }
  if(state==='hub'&&!isJourneyRoot()){
    if(leagueSelection)leaveLeagueDetail();
    else leaveSection();
    return;
  }
  if(environmentPanel?.open){environmentPanel.close();return;}
  if(state==='paused'){resumeDrive();return;}
  if(state==='running'||state==='countdown')pause();
}
const menuNavigation=createMenuNavigation({root:menuRoot,onBack:backFromMenu,onDevice:setInputDevice,
  onConfirm:()=>false,
  onTab:direction=>{
    if(fullGarage()){if(!shop?.editing)inspectVehicle(shop?.neighbor(direction));return;}
    const root=menuRoot(),selector=preferencesOpen?'[data-preferences-tab]':state==='finished'?'[data-results-tab]':state==='hub'?'[data-journey-navigation] [data-journey-nav]':'[data-play-mode]';
    const tabs=[...root.querySelectorAll(selector)],index=tabs.findIndex(button=>button.getAttribute('aria-pressed')==='true'||button.hasAttribute('aria-current'));
    tabs[(index+direction+tabs.length)%tabs.length]?.click();
  }});
function pollGamepad(now,dt){
  let pads=[];try{pads=navigator.getGamepads?.()||[];}catch{/* Keyboard, mouse and touch remain available. */}
  const sample=gamepadReader.sample(pads,now);gamepadState=sample.pad;
  if(sample.disconnected&&inputDevice==='gamepad'&&['running','countdown'].includes(state)){pause();toast(state==='ready'?'Mando desconectado · Pulsa Salir a pista para empezar':'Mando desconectado · Carrera en pausa');}
  if(sample.active){setInputDevice('gamepad',sample.pad.family);audio.unlock({scene:audioScene()});}
  for(const action of sample.actions){
    if(action==='pause'){
      if(garageLoading&&menuRoot()?.matches('.delivery-studio'))continue;
      audio.ui('confirm');
      if(preferencesOpen)closePreferences();else if(fullGarage())closeGarage();else if(workbench?.visible)closeKit();
      else if(['running','paused','countdown'].includes(state))pause();else if(state==='hub')openPreferences();
      continue;
    }
    if(menuRoot()){menuNavigation.action(action);continue;}
    if(action==='back')pause();if(action==='reset')reset();if(action==='camera')toggleCamera();
  }
  if(inputDevice==='gamepad'&&gamepadState){
    if(garage?.visible&&!preferencesOpen&&!workbench?.visible)garage.orbit(gamepadState.orbitX,gamepadState.orbitY,dt);
    else{
      const root=menuRoot();
      const area=root?.id==='result-content'?root:root?.querySelector('.preferences-body,.pause-content,.play-config-body,.editor-panel');
      if(area)area.scrollTop+=gamepadState.orbitY*dt*450;
    }
  }
}
updateInputPrompts();

function applyGraphics(){
  const policy=graphicsPolicy(preferences,devicePixelRatio);resolution.configure(policy);
  for(const view of [world,garage,workbench]){
    if(!view?.renderer)continue;
    const renderer=view.renderer;renderer.setPixelRatio(resolution.ratio);view.atmosphere?.setGraphics(policy);view.setGraphics?.(policy);
    if(!view.setGraphics)renderer.shadowMap.enabled=policy.shadowSize>0;
  }
  if(garage?.visible)garage.resize();if(workbench?.visible)workbench.resize();
  updatePreferencesReadout();
}
function updatePreferencesReadout(){
  const output=$('graphics-readout');if(!preferencesOpen||!output||!world)return;
  const canvas=world.renderer.domElement;
  const samples=Math.min(preferences.samples,world.renderer.capabilities.maxSamples);
  output.textContent=`Objetivo ${preferences.targetFPS} fps · ${(1000/preferences.targetFPS).toFixed(1)} ms por frame · ${canvas.width} × ${canvas.height} px · ${world.renderer.getPixelRatio().toFixed(2)}×${preferences.resolution==='auto'?' · Automática':' · Fija'} · ${samples?'MSAA '+samples+'×':'Sin MSAA'}`;
}
function updateTouchGuide(){
  for(const node of document.querySelectorAll('[data-time-attack-controls]'))node.textContent=timeAttackControlHelp(preferences.touchMode);
  document.body.dataset.touchMode=preferences.touchMode;
  if(preferences.touchMode==='joystick'){
    $('touch-guide').innerHTML='<span>← DESLIZA →</span><span>SUELTA PARA IR RECTO</span><small>Segundo dedo para frenar</small>';
    $('touch-steering').setAttribute('aria-label',timeAttackControlHelp('joystick'));
    return;
  }
  $('touch-guide').innerHTML=preferences.touchMode==='trackpad'?'<span>← TOCA PARA GIRAR →</span><span>CENTRO = RECTO</span><small>Segundo dedo para frenar</small>':'<span>Izquierda</span><span>Derecha</span><small>Gira con toques cortos · Pulsa ambos lados para frenar</small>';
  $('touch-steering').setAttribute('aria-label',preferences.touchMode==='trackpad'?'Trackpad analógico de ancho completo en la mitad inferior; la posición marca el giro y el segundo dedo frena':'Dirección táctil: lado izquierdo y derecho');
}
function paintPreferences(){
  closeStyledSelect();
  const host=$('preferences-content'),open=host.querySelector('.preferences-advanced')?.open,scroll=host.querySelector('.preferences-body')?.scrollTop||0;
  const canTest=testAccess()&&state==='hub'&&!!testSession&&!testingWithAI;
  if(preferencesTab==='cheats'&&!canTest)preferencesTab='game';
  host.innerHTML=renderPreferences(preferences,preferencesTab,{cheats:canTest,active:storage?.testMode,soundEnabled:audio.enabled,profile:preferencesContext==='profile',allowTeam:state==='hub',notices:thirdPartyNotices});
  if(preferencesTab==='cheats')host.querySelector('.preferences-body').innerHTML=renderCheats(league.state,storage?.testMode);
  if(preferencesTab==='audio'){const settings=host.querySelector('.audio-settings');settings.insertAdjacentHTML('afterbegin','<div class="pause-music"><span class="pause-music-label">BANDA SONORA</span><p id="pause-current-music" aria-live="polite" aria-atomic="true">Sin canción seleccionada</p><button type="button" id="pause-next-music" class="text-button">Siguiente canción <span aria-hidden="true">→</span></button><small>Lista de esta pantalla</small><label class="pause-music-test"><input type="checkbox" id="pause-all-music"> Todas las canciones</label></div>' );settings.querySelector('#pause-next-music').addEventListener('click',()=>{audio.unlock({scene:audioScene()});audio.nextMusic({all:$('pause-all-music')?.checked===true});updatePauseMusic();});const scope=settings.querySelector('#pause-all-music');scope.checked=allMusic;scope.addEventListener('change',e=>{allMusic=e.target.checked;audio.setMusicScope({all:allMusic});updatePauseMusic();});updatePauseMusic();}
  enhanceStyledSelects(host);
  const advanced=host.querySelector('.preferences-advanced');if(advanced&&open)advanced.open=true;
  host.querySelector('.preferences-body').scrollTop=scroll;updatePreferencesReadout();updateInputPrompts();
}
function paintThirdPartyNotices(){
  if(!preferencesOpen||preferencesTab!=='game')return;
  const host=$('preferences-content').querySelector('[data-third-party-licenses-body]');
  if(host){
    const restoreFocus=host.contains(document.activeElement);
    host.innerHTML=renderThirdPartyNoticesBody(thirdPartyNotices);
    if(restoreFocus)host.closest('[data-third-party-licenses]')?.querySelector('summary')?.focus({preventScroll:true});
  }
}
async function loadThirdPartyNotices(){
  if(['loading','ready'].includes(thirdPartyNotices.status))return;
  thirdPartyNotices.status='loading';paintThirdPartyNotices();
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000);
  try{
    // Fixed same-origin file shipped in the app; no external page or account.
    const response=await fetch(import.meta.env.BASE_URL+'THIRD_PARTY_NOTICES.txt',{credentials:'omit',redirect:'error',signal:controller.signal});
    if(!response.ok||!/^(?:text\/plain|application\/octet-stream)(?:;|$)/i.test(response.headers.get('content-type')||'')||Number(response.headers.get('content-length'))>131072)throw new Error('notices-unavailable');
    const text=await response.text();
    if(!text.startsWith('THIRD-PARTY NOTICES')||text.length>131072)throw new Error('notices-unavailable');
    thirdPartyNotices.text=text;thirdPartyNotices.status='ready';
  }catch{thirdPartyNotices.status='error';}
  finally{clearTimeout(timeout);paintThirdPartyNotices();}
}
function openPreferences(context){
  if(!world||state==='loading'||preferencesOpen)return;
  foregroundLaunch.interrupt();
  if(raceLaunching){vehicleLoadRequest++;raceLaunching=false;competition?.cancel();refreshPlayground();}
  preferencesContext=context==='profile'?'profile':'settings';
  if(state==='hub'||preferencesContext==='profile')preferencesTab='game';
  preferencesSetupReturn=setupOpen?{step:setupStep,event:eventPreparation}:null;
  closeSetup(false);
  preferencesFocus=document.activeElement;if(state==='running'||state==='countdown')setState('paused');
  clearPointers();preferencesOpen=true;syncNavigation();paintPreferences();$('preferences-overlay').classList.remove('hidden');
  if(state==='hub')mountMetaBars($('preferences-overlay'));
  for(const node of document.querySelectorAll('header.topbar,main,#result-overlay'))node.inert=true;
  $('preferences-content').querySelector('[data-preferences-close]').focus();
}
function closePreferences(){
  closeStyledSelect();
  preferencesOpen=false;syncNavigation();$('preferences-overlay').classList.add('hidden');
  $('preferences-overlay').classList.remove('meta-frame');
  for(const bar of $('preferences-overlay').querySelectorAll(':scope > .driver-strip,:scope > .journey-navigation'))bar.remove();
  for(const node of document.querySelectorAll('header.topbar,main,#result-overlay'))node.inert=false;
  if(state==='paused')$('resume-btn').focus({preventScroll:true});
  else if(preferencesFocus?.isConnected&&preferencesFocus.getClientRects().length)preferencesFocus.focus();
  else if(state==='hub')$('playground-hub').querySelector('[data-play-action=preferences]')?.focus({preventScroll:true});
  if(preferencesSetupReturn){const origin=preferencesSetupReturn;preferencesSetupReturn=null;eventPreparation=origin.event;showSetup(origin.step);}
}
function changePreferences(next){
  const before=preferences;preferences=normalizePreferences(next);audio.setOptions(preferences);clearPointers();
  haptics.setEnabled(preferences.hapticsEnabled);
  const graphicsChanged=['quality','resolution','samples','effects','shadows','targetFPS'].some(k=>before[k]!==preferences[k]);
  if(graphicsChanged)applyGraphics();applyHUDPreferences();updateTouchGuide();const saved=savePreferences(storage,preferences);paintPreferences();
  $('preferences-save-status').textContent=saved?'Ajustes guardados.':'Aplicado durante esta sesión.';
}

function recordKey() {
  const key=`roadrushers.v3.${settings.track.id}.${settings.vehicle.id}.${settings.surface}.${settings.weather}.${settings.pace}`;
  if(drive.rally&&timingContext.category.stageRevision>1)return key+'.'+drive.rally.type+timingContext.category.stageRevision;
  return key;
}
let clockTargets=[];
function readBest() {
  const a=leagueAttempt,event=a&&eventById(a.eventId);
  clockTargets=timeAttackEventId?Object.entries(timeAttackEvent(timeAttackEventId).medals)
    .map(([key,time])=>({label:({gold:'Oro',silver:'Plata',bronze:'Bronce'})[key],time,medal:true}))
    :a?.welcome==='qualify'?qualifyingTargets(a.vehicleId).map((time,i)=>({label:'P'+(i+1),time}))
    :a?.qualifying&&event?.targets?[{label:'Corte',time:event.targets[a.stage]}]
    :event?.kind==='challenge'?event.targets.map((time,i)=>({label:['Bronce','Plata','Oro'][i],time,medal:true})):[];

  previousLaps={track:null,car:null};
  if(dailyRun||practiceSection||developerRun){best=previousPersonalLap=null;$('best-time').textContent=formatTime(null);return;}
  if(timeAttackEventId){best=timeAttackProgress.get(timeAttackEventId,timingContext).bestTime;previousPersonalLap=best;$('best-time').textContent=formatTime(best);return;}
  best = resultRecords.get(timingContext).bestLap;
  if(settings.mode==='practice')try { const value = Number(storage?.getItem(recordKey())); if (value > 0 && value < 3600 && Number.isFinite(value)) best = Math.min(best??Infinity,value); } catch { /* Session-only records remain available. */ }
  previousPersonalLap=best;
  previousLaps=resultRecords.lapBests(timingContext);
  if(best!=null)for(const key of ['car','track'])previousLaps[key]=Math.min(best,previousLaps[key]??Infinity);
  $('best-time').textContent = formatTime(best);
}

function applyHUDPreferences(){
  document.body.dataset.minimap=String(preferences.showMinimap);
  document.body.dataset.speed=String(preferences.showSpeed);
  performanceStats.setEnabled(preferences.showStats,{detailed:preferences.statsDetailed});
}
function toggleSound(){
  preferences=normalizePreferences({...preferences,soundEnabled:!preferences.soundEnabled});audio.setOptions(preferences);if(preferences.soundEnabled)audio.unlock({scene:audioScene()});savePreferences(storage,preferences);
  if(preferencesOpen){paintPreferences();$('preferences-content').querySelector('[data-sound-toggle]')?.focus();}
  const button=$('pause-audio-settings')?.querySelector('[data-sound-toggle]');if(button){button.setAttribute('aria-pressed',String(preferences.soundEnabled));button.textContent=`Sonido: ${preferences.soundEnabled?'activado':'silenciado'}`;}
}
function audioScene(){
  return gameAudioScene({state,garageOpen:fullGarage(),editorOpen:workbench?.visible,track:settings.track,weather:settings.weather,mode:settings.mode});
}
function updatePauseMusic(){
  const track=audio.currentMusic,label=track?`${track.title} · Versión ${track.variant}`:'Sin canción seleccionada',node=$('pause-current-music');
  if(!node)return;
  if(node.textContent!==label)node.textContent=label;
  $('pause-next-music').disabled=!track;
}
function updateAudio(running=state==='running',pose=drive){
  if(!pose||!circuit){audio.update({speed:0,running:false,scene:audioScene()});updatePauseMusic();return;}
  if(running&&state==='running'&&race&&!film?.mode)audio.radio.update(race);
  const progress=pose.road?.progress??pose.progress??0;
  const road=roadFrame(pose,drive.rally?.type,circuit.surfaceAt(progress,settings.surface),
    world?.vehicleModel?.group?.userData,settings.surface!=='track',circuit.config.japan);
  if(circuit.config.mallorca){
    road.island=mallorcaAmbience(circuit,progress,pose.forestTime??pose.rally?.forestTime??0);
    road.wetness=road.island.water;
  }
  else if(circuit.config.iceland)road.wetness=icelandWeather(circuit.config.iceland,pose.forestTime??pose.rally?.forestTime??0).water;
  if(circuit.config.brasil){
    road.wetness=brasilWeather(circuit.config.brasil,pose.forestTime??pose.rally?.forestTime??0,progress).water;
    if(pose.forestSurface==='sand'||pose.road?.forest?.beach>.5)road.surface='sand';
  }
  audio.update({...road,heading:pose.heading,contactPulse:pose.contactPulse,rockStrike:pose.rockStrike??pose.rally?.strike,
    rollover:pose.rollover??pose.rally?.roll,impactSurface:road.surface,
    speed:pose.speed,transmission:pose.transmission,reversing:pose.reversing,slip:pose.slip,impact:pose.impact,edgeHitId:pose.edgeHitId,edgeImpact:pose.edgeImpact,edgeScrape:pose.edgeScrape,edgePan:pose.edgePan,edgeTouching:pose.edgeTouching,landing:pose.landing,
    weather:(road.island?.rain??road.wetness)>0?'rain':settings.weather,
    wetness:road.wetness??(settings.weather==='rain'?.8:settings.weather==='snow'?.55:0),
    kerb:!drive.rally&&onCurb(drive),braking:pose.braking,throttle:pose.throttle??(inputDevice==='gamepad'&&gamepadState?gamepadState.throttle:1),running,scene:audioScene()});
  updatePauseMusic();
}

function updateHaptics(brake=drive?.braking?1:0){
  haptics.update({active:state==='running'&&!document.hidden&&!testingWithAI,
    brake,edgeHitId:drive?.edgeHitId,edgeImpact:drive?.edgeImpact});
}

function competitionContext(courseEventId){
  if(!timeAttackEvent(courseEventId))return null;
  if(!timeAttackContexts.has(courseEventId)){
    const official=createTimeAttackSettings(courseEventId);
    timeAttackContexts.set(courseEventId,timeAttackContext(courseEventId,official,new Circuit(official.track)));
  }
  return timeAttackContexts.get(courseEventId);
}
function refreshCompetitionPanels(){
  if(!competition||document.hidden)return;
  const snapshot=competition.snapshot(),options={...competitionConfig,view:competitionView,launching:raceLaunching};
  if(state==='hub'&&leaguePage==='time-attack'){
    const panel=$('ta-competition-hub');
    if(panel)paintTimeAttackCompetition(panel,snapshot,{...options,placement:'hub',idPrefix:'ta-online-hub'});
    const local=$('playground-hub').querySelector('[data-journey-content]');if(local)local.classList.toggle('daily-only',competitionView==='daily');
  }
  if(state==='finished'&&competitionRun){
    const panel=$('ta-competition-result');
    if(panel)paintTimeAttackCompetition(panel,snapshot,{...options,placement:'results',resultId:competitionRun.id,idPrefix:'ta-online-result'});
  }
}
function setCompetitionView(view){
  if(!competition||!['local','daily'].includes(view))return;
  competitionView=view;
  if(view==='local'){
    if(raceLaunching){vehicleLoadRequest++;raceLaunching=false;if(state==='hub')refreshPlayground();}
    competition.cancel();
  }
  if(state==='finished'){leaguePage='time-attack';showHub();}
  refreshCompetitionPanels();
  syncNavigation();
  if(view==='daily')void competition.connect();
}
async function submitCompetition(method,options){
  if(!await competition[method](options))return;
  const snapshot=competition.snapshot();
  if(!document.hidden&&competitionView==='daily'&&['hub','finished'].includes(state)&&
    snapshot.selectedChallengeId===snapshot.receipt?.challengeId)await competition.refreshLeaderboard();
}
async function competitionAction(action,detail={}){
  if(!competition)return;
  try{
    if(action==='view'){setCompetitionView(detail.view);return;}
    if(action==='run'){
      if(raceLaunching||state!=='hub'||leaguePage!=='time-attack'||competitionView!=='daily')return;
      const ticket=competition.freezeRun();if(!ticket)return;
      await launchTimeAttack(ticket.courseEventId,{competitionTicket:ticket});return;
    }
    if(action==='practice'){
      if(raceLaunching||state!=='hub'||leaguePage!=='time-attack'||competitionView!=='daily')return;
      if(timeAttackEvent(detail.courseEventId))await launchTimeAttack(detail.courseEventId);return;
    }
    if(action==='selectChallenge'){await competition.selectChallenge(detail.challengeId);return;}
    if(action==='selectGhost'){await competition.selectGhost(detail.submissionId||null);return;}
    if(action==='createAndSubmit'){
      const candidateId=detail.candidateId||competition.snapshot().candidate?.id;
      if(candidateId&&await competition.createPilot())await submitCompetition('submitLatest',{candidateId});return;
    }
    if(action==='submitLatest'){await submitCompetition('submitLatest',{candidateId:detail.candidateId});return;}
    if(action==='retryPending'){await submitCompetition('retryPending');return;}
    if(action==='deleteProfile'){if(detail.confirmed===true)await competition.deleteProfile({confirmed:true});return;}
    if(action==='discardPending'){if(detail.confirmed===true)competition.discardPending({confirmed:true});return;}
    if(action==='cancel'){competition.cancel();return;}
    if(['connect','createPilot','renewIdentity','refreshLeaderboard'].includes(action))await competition[action]();
  }catch{toast('No se pudo completar la acción. Puedes volver a intentarlo.');}
}

let leagueThumbnailObserver;
let cardGarage;
async function cardView(){
  return cardGarage??=new CanvasGarage(()=>{});
}
async function paintLeagueCollection(){
  leagueThumbnailObserver?.disconnect();
  const images=[...$('playground-hub').querySelectorAll('[data-league-thumbnail]')];
  const queue=[];let painting=false,view;
  async function paint(){
    if(painting)return;painting=true;
    try{view??=await cardView();while(queue.length){const image=queue.shift();if(!image?.isConnected||state!=='hub')continue;
      try{const url=await view.thumbnail(image.dataset.leagueThumbnail,'meta');if(!image.isConnected)continue;image.src=url;image.hidden=false;image.nextElementSibling.hidden=true;}
      catch{if(image.isConnected)image.nextElementSibling.textContent='Vista disponible en taller';}
      await new Promise(resolve=>setTimeout(resolve,0));
    }}finally{painting=false;}
  }
  leagueThumbnailObserver=new IntersectionObserver((entries,observer)=>{
    for(const entry of entries){
      if(!entry.isIntersecting||!entry.target.isConnected)continue;
      observer.unobserve(entry.target);
      queue.push(entry.target.querySelector('[data-league-thumbnail]'));
    }
    if(queue.length)void paint();
  },{root:$('playground-hub'),rootMargin:'32px'});
  // Images start hidden; observe their visible card/stage rather than the image itself.
  for(const image of images)leagueThumbnailObserver.observe(image.parentElement);
}
async function launchLeague(id,quoteRevision,selectedVehicle){
  if(raceLaunching||economyBusy)return;economyBusy=true;workshopLoaner=null;
  try{
    const e=league.event(id),run=entryFor(league,id);
    if(!setupOpen||eventPreparation?.id!==id||eventPreparation.revision!==quoteRevision||
       eventPreparation.fee!==league.quote(id,selectedVehicle).fee){
      throw Error('La entrada ha cambiado. Vuelve a revisar la salida.');
    }
    const chosen=e.loaner||(run?.vehicleId||selectedVehicle||$('league-event-car')?.value)||league.state.owned.find(id=>eligibleScore(league.state,VEHICLES.find(v=>v.id===id),e.category));
    leagueAttempt=await league.execute(()=>league.begin(id,chosen,{quoteRevision}));
    Object.assign(playgroundOptions,{vehicleId:leagueAttempt.vehicleId,trackId:leagueAttempt.trackId,mode:leagueAttempt.mode,laps:leagueAttempt.laps,count:leagueAttempt.count,carCategory:leagueAttempt.category,width:'original',theme:'basic',weather:'clear',surface:'track',pace:'normal',difficulty:leagueAttempt.difficulty,interaction:leagueAttempt.mode==='race'?'contact':'ghost',fieldLevels:'uniform'});
    await launchPlayground();
  }catch(error){leagueMessage=error.message;refreshPlayground();toast(error.message);}finally{economyBusy=false;}
}
async function showStarterDelivery(replay=false){
  if(economyBusy||state!=='hub'||!replay&&(!showingWelcome()||league.state.welcome.step!=='gift'))return;
  economyBusy=true;
  let tour=false;
  try{
    const shown=await presentWelcomeGift(league,presentDelivery,replay);
    if(!shown)toast('No se pudo abrir la presentación.');
    // cup1 has already been saved. Reloading or replaying the delivery
    // must not show the tour again or grant the starter a second time.
    tour=shown&&!replay&&league.state.welcome?.step==='cup1';
  }catch(error){toast(error.message);}
  finally{economyBusy=false;}
  if(state==='hub'&&!replay&&league.state.welcome?.version===3&&!showingWelcome()){
    playgroundOptions.vehicleId=league.state.welcome.starter;
    navigateJourney('career');
    return;
  }
  if(state!=='hub'||!showingWelcome())return;
  // Closing the tour is allowed while a slow device is loading the model.
  if(tour){
    await openGarage(league.state.welcome.starter,'starter');
    return;
  }
  refreshPlayground();
  $('playground-hub').querySelector('[data-welcome="play"]')?.focus({preventScroll:true});
}
async function handleWelcome(action){
  if(state!=='hub'||raceLaunching||economyBusy||resultsSettling)return;
  const step=league.state.welcome?.step;
  if(!step)return;
  if(step==='gift'&&action==='reveal')return showStarterDelivery();
  if(step==='upgrade'&&action==='upgrade'){
    welcomeMessage='';
    return openGarage(league.state.welcome.starter,'welcome','next');
  }
  economyBusy=true;welcomeMessage='';
  for(const b of document.querySelectorAll('[data-welcome]'))b.disabled=true;
  try{
    if((action==='play'&&welcomeRounds[step])||['challenge','qualify','enter'].includes(action)){
      leagueAttempt=await league.execute(()=>league.beginWelcome(action));
      await launchPlayground();
    }else{
      await league.execute(()=>welcomeAction(league,action));
      if(welcomeCars.includes(action)||action==='home'||step==='done'||step==='gift')playgroundOptions.vehicleId=league.state.welcome.starter;
    }
  }catch(error){welcomeMessage=error.message;toast(error.message);}
  finally{
    economyBusy=false;
    if(state==='hub'){
      leagueAttempt=null;
      if(!showingWelcome()&&!welcomeMessage)navigateJourney('career');
      else{
        refreshPlayground();
        $('playground-hub').scrollTop=0;
        const focus=welcomeCars.includes(action)?action:'play';
        ($('playground-hub').querySelector(`[data-welcome="${focus}"]`)||$('playground-hub').querySelector('[data-welcome]:not([disabled])'))?.focus({preventScroll:true});
      }
    }
  }
}
function readJourney(){
  const records={};
  for(const event of TIME_ATTACK_EVENTS)records[event.id]=timeAttackProgress.get(event.id,competitionContext(event.id));
  return {records,journey:deriveTimeAttackJourney({events:TIME_ATTACK_EVENTS,records})};
}
function tryFree(id){
  freeMenu=practiceMenu(id,freeMenu?.trackId||playgroundOptions.trackId,storage);
  navigateJourney('free');
}
function navigateJourney(destination,trigger){
  if(globalThis.prlDemo)return globalThis.prlDemo.exit();
  if(destination==='home')destination='career';
  if(!['career','trials','tracks','leagues','garage','daily','pass','store','developer','free','profile'].includes(destination)||state==='loading')return;
  if(destination==='developer'&&journeyView!=='developer')developerBack='career';
  if(destination==='free'){
    freeMenu=practiceMenu(freeMenu?.vehicleId||workshopCar(),freeMenu?.trackId||playgroundOptions.trackId,storage);
  }
  if(['trials','tracks','leagues'].includes(destination))rememberSection(destination==='leagues'?'home':'chrono',trigger);
  else sectionTrail.length=0;
  if(destination==='leagues')roadId=null;
  if(raceLaunching){vehicleLoadRequest++;raceLaunching=false;}
  competitionView='local';competition?.cancel();
  if(destination==='profile'){roadId=null;}
  leaguePage=destination==='profile'?'profile':destination==='garage'?'collection':destination==='leagues'?'home':['trials','tracks'].includes(destination)?'chrono':'time-attack';
  if(leaguePage==='time-attack')journeyView=destination;
  leagueSelection=null;leagueMessage='';showHub();
  $('playground-hub').querySelector(`[data-journey-navigation] [data-journey-nav="${destination}"]`)?.focus({preventScroll:true});
}
function changePractice(action,value){
  if(!selectPractice(freeMenu,action,value))return;
  refreshPlayground();
  $('playground-hub').scrollTop=0;
  const target=action==='vehicle'?'category':action==='circuit'?'location':null;
  $('playground-form').querySelector(target?`[data-practice="${target}"]`:'[data-practice]')?.focus({preventScroll:true});
}
function editDriverName(open){
  const form=$('driver-name-form'),button=$('playground-hub').querySelector('[data-edit-driver]');
  if(!form||!button)return;
  form.hidden=!open;
  button.setAttribute('aria-expanded',String(open));
  if(open){
    const input=form.elements.driver;
    input.focus();input.select();
  }else{
    form.reset();button.focus({preventScroll:true});
  }
}
function openProgressPrompt(confirm=false){
  if(state!=='hub'||economyBusy||raceLaunching||testingWithAI||storage?.testMode)return;
  openPilot(progressPrompt(league.state,confirm),{kind:confirm?'reset':'welcome-profile'});
}
async function confirmProgressReset(dialog){
  if(dialog!==pilotDialog||state!=='hub'||economyBusy||testingWithAI||storage?.testMode)return;
  economyBusy=true;
  const button=dialog.querySelector('[data-confirm-reset]');
  button.disabled=true;
  try{
    const changed=await league.execute(()=>{
      if(dialog!==pilotDialog||state!=='hub')return false;
      league.resetProgress();
      return true;
    });
    if(!changed)return;
    // Drop launch shortcuts so the new driver always returns to the first duel.
    const url=new URL(location.href);
    for(const key of ['abrir','play','track','sector','grupo','art','width','ia','camera'])url.searchParams.delete(key);
    history.replaceState(null,'',url);
    location.reload();
  }catch(error){
    button.disabled=false;
    dialog.querySelector('.pilot-error').textContent=error.message;
  }finally{economyBusy=false;}
}
function openDriverProfile(editTeam=false){
  if(state!=='hub'||economyBusy)return;
  if(showingWelcome()){openProgressPrompt();return;}
  rememberSection('profile',$('playground-form').querySelector('[data-open-driver]'));
  roadId=null;
  if(raceLaunching){vehicleLoadRequest++;raceLaunching=false;}
  competition?.cancel();competitionView='local';journeyView='career';
  leaguePage='profile';leagueSelection=null;leagueMessage='';
  refreshPlayground();
  const profile=$('playground-hub').querySelector('.pit-driver-profile');
  profile.focus({preventScroll:true});
  if(editTeam)profile.querySelector('prl-teams details').open=true;
}
let developerDifficulty='expert';
let devWorkshop=developerProfile,devScroll=0;
function openDeveloperCollection(){
  const menu=$('playground-hub').querySelector('.dev-menu');
  if(!menu||menu.hidden)return;
  devScroll=$('playground-hub').scrollTop;
  menu.hidden=true;
  menu.insertAdjacentHTML('afterend',developerCollection(devWorkshop,favorites.saved,$('dev-car').value));
  $('playground-hub').scrollTop=0;
  menu.nextElementSibling.querySelector('[data-dev-back]').focus({preventScroll:true});
}
function closeDeveloperCollection(id){
  const hub=$('playground-hub'),menu=hub.querySelector('.dev-menu');
  if(!menu)return;
  const picker=hub.querySelector('.dev-collection');
  if(picker){
    picker.remove();
    menu.hidden=false;
    hub.scrollTop=devScroll;
  }
  if(id){
    developerCar=id;
    menu.querySelector('.dev-car-bar').outerHTML=developerCarBar(id);
  }
  $('dev-car').focus({preventScroll:true});
}
function refreshPlayground(){
  if(tour)return;
  const inDeveloper=leaguePage==='time-attack'&&journeyView==='developer';
  if(inDeveloper)devWorkshop??=developerWorkshop();
  useWorkshopStorage(inDeveloper?devWorkshop.storage:null);
  document.body.dataset.clubMotion=league.state.animations?'on':'off';
  competitionHubBinding?.();competitionHubBinding=null;
  const hub=$('playground-hub'),opened=[...hub.querySelectorAll('details[open]')].map(d=>d.className);
  const scroll=hub.querySelector('.setup-body:not(.hidden)')?.scrollTop||0,testScroll=hub.querySelector('.test-setup-screen')?.scrollTop||0;
  playgroundOptions.ownedVehicleIds=league.state.owned;
  if(showingWelcome()){
    hub.innerHTML=renderRallyWelcome(welcomeView(league,state!=='loading'&&!raceLaunching&&!economyBusy,welcomeMessage));
    if(!fullGarage()||garageContext!=='starter')window.prlBeta?.welcome?.(hub,league.state.welcome.step);
    leagueThumbnailObserver?.disconnect();
    updateInputPrompts();syncNavigation();return;
  }
  if(leaguePage==='time-attack'){
    const {journey}=readJourney(),club=clubOverview(league);
    const ready=state!=='loading'&&!raceLaunching;
    renderedDay=league.today();renderedPassDay=seasonDay(league);
    const passOffset=hub.querySelector('.pass-road')?.scrollTop;
    const dev=journeyView==='developer',pad=dev||['free','daily','pass','store'].includes(journeyView);
    hub.innerHTML=dev?`<section id="playground-form" class="journey-home" data-journey-content data-journey-view="developer">
      ${driverHeader(league)}${import.meta.env.DEV||import.meta.env.PRL_LAB?'<button type="button" class="pit-free" data-lab>Economy Lab · D+ v0.1 Alpha ↗</button>':''}${developerMenu(league,favorites.saved,developerCar||playgroundOptions.vehicleId,!!testSession&&!testingWithAI,developerBack,developerField,telemetry,devStudies,developerDifficulty)}</section>`
      :journeyView==='free'?renderPractice(league,freeMenu,ready,practiceTimes)
      :pad?paddock(league,journeyView,workshopCar())
      :renderDriverHome(league,journey,{ready,touchMode:preferences.touchMode,flat:world?.flat});
    if(pad&&journeyView==='pass'){
      const road=hub.querySelector('.pass-road');
      requestAnimationFrame(()=>positionPass(road,passOffset));
    }
    // showSetup replaces this anchor on demand. Avoid building a hidden grid
    // of cars and circuits every time the player changes a paint or retries.
    hub.insertAdjacentHTML('beforeend',renderJourneyNavigation({active:journeyView,club}));
    hub.insertAdjacentHTML('beforeend','<div id="club-setup" class="hidden"></div>');
  }else{
    hub.innerHTML=renderLeague({league,favorites:favorites.saved,folds:garageView.closed,flat:world?.flat,page:leaguePage,selection:leagueSelection,message:leagueMessage,rankingMetric,rankingTrack,options:playgroundOptions,tracks:playerCourses(),ready:state!=='loading',step:setupStep});
  }
  if(!testingWithAI&&!storage?.testMode)window.prlBeta?.mount(hub,freeMenu?.tracks?.find(t=>t.id===freeMenu.trackId));
  const list=hub.querySelector('.lic-list');
  if(list){
    const target=roadId&&list.querySelector(`[data-lic-id="${CSS.escape(roadId)}"]`);
    const focus=target||list.querySelector('[aria-current="step"]');
    const rect=focus.getBoundingClientRect();
    list.scrollTop=rect.bottom-list.getBoundingClientRect().top-list.clientHeight+10;
  }
  placeMetaBack(hub.querySelector('[data-league-back]'),hub.querySelector('.pit-hub .pit-go'));
  if(hub.querySelector('[data-league-thumbnail]'))paintLeagueCollection();
  else leagueThumbnailObserver?.disconnect();
  for(const detail of hub.querySelectorAll('details'))detail.open=opened.includes(detail.className)||
    (detail.classList.contains('dev-studies')&&(launchParams.get('grupo')==='bosque'||Object.keys(devStudies).length>0));
  const area=hub.querySelector('.setup-body:not(.hidden)');if(area)area.scrollTop=scroll;
  if(setupOpen){showSetup(setupStep,false);if(testSetup)hub.querySelector('.test-setup-screen').scrollTop=testScroll;}
  const vehicle=VEHICLES.find(v=>v.id===playgroundOptions.vehicleId);
  if(vehicle&&$('club-nav-car')){$('club-nav-car').querySelector('strong').textContent=vehicle.name;$('club-nav-car').querySelector('small').textContent='Tu miniatura';}
  updateInputPrompts();syncNavigation();
}
function setupCourses(){
  return testSetup?playgroundTracks(settings.track,storage):playerCourses();
}
function showSetup(step='circuit',focus=true){
  if(raceLaunching)return;
  const choices=setupCourses();
  if(!choices.some(t=>t.id===playgroundOptions.trackId)){
    Object.assign(playgroundOptions,{trackId:'world-sahara',width:'original',surface:'track',weather:'track'});
  }
  const previousStep=setupStep,wasOpen=setupOpen,testScroll=testSetup?document.querySelector('.test-setup-screen')?.scrollTop||0:0;
  if(!setupOpen)setupFocus=document.activeElement;
  setupStep=testSetup?'car':SETUP_STEPS.includes(step)?step:'circuit';setupOpen=true;
  if(setupStep==='car'){
    const cars=availableEligibleVehicles(raceSetupVehicles(),playgroundOptions.carCategory,gridState());
    if(!cars.length){setupStep='rules';toast('No tienes coches de esta categoría. Elige otra o visita el garaje.');}
    else if(!cars.some(v=>v.id===playgroundOptions.vehicleId)){
      playgroundOptions.vehicleId=cars[0].id;
      if(!eventPreparation||league.owns(cars[0].id))savePlayground(storage,playgroundOptions);
    }
  }
  playgroundOptions.ownedVehicleIds=raceSetupVehicles().map(v=>v.id);
  const sheet=$('club-setup');if(!sheet)return;
  const event=eventPreparation&&league.event(eventPreparation.id);
  const entered=event&&entryFor(league,event.id);
  const rules={cap:event?.cap,level:entered?.level,loaner:event?.loaner,stock:event?.stock,quick:!event};
  const grid=gridState();
  sheet.outerHTML=renderRaceSetup(playgroundOptions,choices,{step:setupStep,ready:state!=='loading',all:testSetup,state:grid,rules});
  const setup=$('club-setup');
  if(testSetup)setup.querySelector('#club-setup-title').textContent='Carrera personalizada';
  for(const option of setup.querySelectorAll('[data-playground=theme] option'))option.textContent=option.value==='grass'?'Hierba':'Clásico';
  setup.classList.remove('hidden');
  if(world.flat)setup.querySelector('[data-play-action="kit"]')?.remove();
  const theme=setup.querySelector('.setup-field-theme .setup-field-caption');
  if(theme){theme.title='Entorno';theme.querySelector('.sr-only').textContent='Entorno';}
  const ghost=setup.querySelector('[data-playground=interaction] option[value=ghost]');
  if(ghost)ghost.textContent='Sin contacto';
  if(eventPreparation||quickBriefing){
    setup.classList.add('is-briefing');
    setup.querySelector('#club-setup-title').textContent=eventPreparation?event.name:'Carrera gratis';
    setup.querySelector('[data-setup-back]').setAttribute('aria-label','Volver');
    if(quickBriefing)setup.querySelector('[data-setup-next]').textContent='Correr gratis';
  }
  if(!wasOpen||previousStep!==setupStep){$('club-setup').classList.add('animate-step');$('club-setup').style.setProperty('--step-offset',!wasOpen||SETUP_STEPS.indexOf(setupStep)>=SETUP_STEPS.indexOf(previousStep)?'12px':'-12px');}
  if(eventPreparation){
    const e=event,registered=entered,{fee,balanceAfter}=league.quote(e.id,playgroundOptions.vehicleId);
    eventPreparation.fee=fee;
    if(e.kind==='challenge')setup.querySelector('#club-setup-title').textContent='Crono';
    for(const control of $('club-setup').querySelectorAll('[data-playground]'))if(control.dataset.playground!=='camera')control.disabled=true;
    $('club-setup').querySelector('[data-play-action="kit"]')?.remove();
    $('club-setup').querySelector('.race-setup-footer').insertAdjacentHTML('afterbegin',`<p class="economy-setup-note">${rangeLabel(e.category)} · ${fee?'Saldo después '+balanceAfter+' CR':registered?.paid&&e.fee?'Entrada pagada':'Sin coste'}</p>`);
    if(setupStep==='car'){
      const confirm=setup.querySelector('[data-setup-next]');
      confirm.textContent=fee?`Correr · ${fee} CR`:'Correr';
      if(fee>league.state.credits){confirm.disabled=true;confirm.textContent='Faltan '+(fee-league.state.credits)+' CR';}
      if(e.kind==='duel'&&fee)setup.querySelector('.economy-setup-note').textContent=
        'Ganas +'+(e.prizes[0]-fee)+' / pierdes −'+fee+' CR';
      if(e.kind==='challenge')setup.querySelector('.economy-setup-note').textContent=
        'Crono gratis · Bronce '+e.targets[0]+' s · Oro '+e.targets[2]+' s';
      if(registered?.qualifying||!registered&&e.qualifiers){
        confirm.textContent='Clasificar gratis';
        setup.querySelector('.economy-setup-note').textContent='Corte '+e.targets[registered?.stage||0]+' s · Final '+e.fee+' CR';
      }
    }
  }
  if(testSetup)$('club-setup').querySelector('.race-setup-footer').insertAdjacentHTML('afterbegin','<p class="economy-setup-note">PRUEBAS · Todos los coches · Sin entradas ni recompensas</p>');
  if(!eventPreparation&&!testSetup){const prizes=freeRacePrizes(league.state);$('club-setup').querySelector('.race-setup-footer').insertAdjacentHTML('afterbegin',`<p class="economy-setup-note">${isFreeRaceEligible(playgroundOptions)?`Entrada gratis · ${prizes[3]}–${prizes[0]} CR + ${freeRaceCards(league.state)} cartas al terminar`:'Entrenamiento / configuración libre · sin premios económicos'}</p>`);}
  if(invitedRace&&quickBriefing){
    setup.querySelector('#club-setup-title').textContent=invitedRace.title;
    const note=setup.querySelector('.economy-setup-note');
    note.textContent+=' · +'+invitedRace.bonus+' CR del evento';
    setup.querySelector('[data-setup-next]').textContent='Correr el evento gratis';
  }
  if(!testSetup&&setupStep==='car'){
    const progress=event?entryProgress(league,event):'';
    const seed=raceSeed(league.state,event,entered);
    const allowKit=!event||playgroundOptions.mode==='race';
    mountCarCollection(setup,playgroundOptions,league,progress,!wasOpen||previousStep!=='car',choices,seed,event?.kind==='duel',allowKit,grid,rules);
  }
  if(!testSetup){
    const previous=!eventPreparation&&!quickBriefing&&setupStep!=='circuit';
    const back=setup.querySelector('[data-setup-back]');
    const label=previous?'Volver al paso anterior':'Salir de la preparación';
    back.setAttribute('aria-label',label);
    placeMetaBack(back,setup.querySelector('[data-setup-next]'),previous);
    if(!previous)setup.querySelector('[data-play-action="close-setup"]')?.remove();
    const pickerBack=setup.querySelector('[data-picker-back]');
    if(pickerBack){
      pickerBack.setAttribute('aria-label',label);
      if(previous)pickerBack.innerHTML=clubIcon('caret-right','icon-back');
    }
  }
  enhanceStyledSelects($('club-setup'));syncNavigation();
  $('playground-form').inert=true;
  for(const node of $('playground-hub').querySelectorAll('[data-journey-navigation],#ta-competition-hub'))node.inert=true;
  if(!testSetup)mountMetaBars(setup,undefined,eventPreparation?'leagues':undefined);
  document.querySelector('header.topbar').inert=true;
  if(focus)setup.querySelector(setup.classList.contains('choosing-car')?'[data-picker-back]':'[data-setup-back]')?.focus({preventScroll:true});
  if(testSetup)$('club-setup').querySelector('.test-setup-screen').scrollTop=testScroll;
  if(setupStep==='car')paintRaceCards();
}
function closeSetup(restore=true){
  if(!setupOpen||raceLaunching)return;
  closeStyledSelect();setupOpen=false;eventPreparation=null;quickBriefing=false;invitedRace=null;thumbnailRequest++;syncNavigation();$('club-setup')?.classList.add('hidden');
  const form=$('playground-form');
  if(form)form.inert=false;for(const node of $('playground-hub').querySelectorAll('[data-journey-navigation],#ta-competition-hub'))node.inert=false;
  document.querySelector('header.topbar').inert=false;
  if(restore&&setupFocus?.isConnected)setupFocus.focus({preventScroll:true});
}
function backSetup(){
  const setup=$('club-setup');
  if(setup?.querySelector('#race-car-facts:not(.hidden)')){closeRaceFacts();return;}
  // A second look at the garage is a layer above the confirmed grid.
  if(setup?.classList.contains('choosing-car')&&setup.querySelector('[data-change-car]')){
    setup.classList.remove('choosing-car');
    setup.querySelector('[data-change-car]').focus({preventScroll:true});
    return;
  }
  if(testSetup||eventPreparation||quickBriefing){closeSetup();return;}const index=SETUP_STEPS.indexOf(setupStep);if(index>0)showSetup(SETUP_STEPS[index-1]);else closeSetup();
}
async function paintRaceCards(){
  const request=++thumbnailRequest,view=await cardView();
  const images=[...$('race-car-grid')?.querySelectorAll('[data-race-thumbnail]')||[]];
  for(const image of images){
    if(request!==thumbnailRequest||!setupOpen||setupStep!=='car')return;
    try{const source=await view.thumbnail(image.dataset.raceThumbnail,'meta');if(!image.isConnected||request!==thumbnailRequest)return;image.src=source;image.hidden=false;image.nextElementSibling.hidden=true;}
    catch{if(image.isConnected)image.nextElementSibling.textContent='Vista no disponible';}
    await new Promise(resolve=>setTimeout(resolve,0));
  }
}
function chooseRaceCar(id){
  if(raceLaunching||!availableEligibleVehicles(raceSetupVehicles(),playgroundOptions.carCategory,gridState()).some(v=>v.id===id))return;
  playgroundOptions.vehicleId=id;
  if(!eventPreparation||league.owns(id))savePlayground(storage,playgroundOptions);
  for(const button of $('race-car-grid').querySelectorAll('[data-race-car]')){
    const selected=button.dataset.raceCar===id;button.setAttribute('aria-pressed',String(selected));button.querySelector('.race-card-check')?.remove();
    if(selected)button.insertAdjacentHTML('beforeend',`<span class="race-card-check">${clubIcon('check')}<span class="sr-only">Seleccionado</span></span>`);
  }
  updateCarChoice($('club-setup'),id,league);
  if(!testSetup)$('club-setup').querySelector('[data-setup-next]')?.focus({preventScroll:true});
}
function showRaceFacts(){
  const id=playgroundOptions.vehicleId,panel=$('race-car-facts');
  panel.innerHTML=renderStudioPanel(id,'facts',selectedRaceSpec($('club-setup'),id));panel.classList.remove('hidden');
  panel.querySelectorAll('[data-studio-close-panel]').forEach(button=>button.dataset.raceCloseFacts='');
  for(const node of $('club-setup').querySelectorAll('.race-setup-header,.race-setup-progress,.setup-cars,.race-setup-footer'))node.inert=true;
  panel.querySelector('button').focus();
}
function closeRaceFacts(){
  $('race-car-facts')?.classList.add('hidden');for(const node of $('club-setup').querySelectorAll('.race-setup-header,.race-setup-progress,.setup-cars,.race-setup-footer'))node.inert=false;
  $('club-setup').querySelector('[data-race-facts]')?.focus();
}

// The challenge owns this selection. Leave the normal garage, active cup
// and free-practice choices in place even after a workshop purchase.
async function openDailyGarage(vehicleId){
  if(!world||state!=='hub'||raceLaunching||dailyRun||dailyGarage||garageLoading||fullGarage()||
     setupOpen||testingWithAI||storage?.testMode||tour||!VEHICLES.some(v=>v.id===vehicleId))return null;
  let resolve;
  const selection=new Promise(done=>{resolve=done;});
  const request=dailyGarage={resolve,choice:null};
  try{
    await openGarage(vehicleId,'daily');
    if(dailyGarage===request&&fullGarage()&&garageContext==='daily')return await selection;
    return request.choice;
  }finally{
    if(dailyGarage===request)dailyGarage=null;
  }
}

// Claim markers live in the pilot save. The bounded ledger alone can forget
// a winning day after 200 other purchases or rewards.
async function claimDailyPrizes(receipts){
  if(tour||testingWithAI||storage?.testMode||!storage||globalThis.prlBeta?.store!==storage||!Array.isArray(receipts))return [];
  const winners=new Map();
  for(const row of receipts){
    const {day,category,ms,car}=row??{};
    if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day))||
       new Date(day).toISOString().slice(0,10)!==day||!Number.isInteger(ms)||ms<1000||ms>86400000)continue;
    const vehicle=VEHICLES.find(v=>v.id===car);
    if(!vehicle||(category!=='all'&&category!==garageClass(vehicle)))continue;
    const id='daily-world-'+day;
    if(!winners.has(id)||category==='all')winners.set(id,{id,day,category,ms,car});
  }
  if(!winners.size)return [];
  const paid=await league.execute(async ()=>{
    const pending=[...winners.values()].filter(r=>!league.state.claims[r.id]);
    if(!pending.length)return [];
    return league.transaction(s=>pending.map(r=>{
      const general=r.category==='all',credits=general?25000:10000,gems=general?100:40;
      s.claims[r.id]=true;
      s.credits+=credits;
      s.gems+=gems;
      return league.receipt(s,{...r,type:'daily_world_prize',credits,gems,balanceAfter:s.credits,gemsAfter:s.gems});
    }),{purchase:true});
  });
  if(paid.length&&state==='hub'&&!setupOpen)refreshPlayground();
  return paid;
}

// The alpha owns the calendar and the leaderboard. Only this session can
// complete its callback, after the game has returned to the original menu.
async function launchDailyRun(trackId,vehicleId,callback,{rivals=[],share=false}={}){
  if(!world||state!=='hub'||raceLaunching||dailyRun||dailyGarage||leagueAttempt||setupOpen||testingWithAI||storage?.testMode||tour)
    throw Error('Vuelve al menú para iniciar el reto.');
  const track=playerCourses().find(t=>t.id===trackId);
  const fee=100;
  if(!track?.closed||track.pointToPoint||!VEHICLES.some(v=>v.id===vehicleId)||typeof callback!=='function')
    throw Error('Reto no disponible.');
  if(league.state.credits<fee)throw Error('Necesitas 100 CR para entrar.');
  const prepared=resolvePlayground({mode:'practice',vehicleId,trackId,camera:settings.camera,width:'original',
    weather:'track',surface:'track',pace:'normal',interaction:'ghost',laps:3},[track]);
  if(prepared.error||prepared.settings.vehicle.id!==vehicleId||prepared.settings.track.id!==trackId)
    throw Error('No se puede preparar el reto.');
  prepared.settings.raceRules.laps=3;
  const request=++vehicleLoadRequest,ticket=foregroundLaunch.capture();
  raceLaunching=true;
  try{
    if(!world.flat)await preloadVehicles(prepared.settings.vehicle);
    await league.execute(async ()=>{
      if(request!==vehicleLoadRequest||state!=='hub'||!foregroundLaunch.mayStart(ticket))
        throw Error('Salida interrumpida. Vuelve a intentarlo.');
      dailyRun={callback,share,result:null,laps:[],loan:!league.owns(vehicleId),splits:new TimeAttackSplits({contextKey:trackId})};
      world.vehicleDirty=true;
      Object.assign(settings,prepared.settings);
      useWorkshopStorage(null);
      settings.vehicle=dailyVehicle(league,settings.vehicle);
      // Build the track and arm the lights before charging. There is no await
      // between the countdown and the durable purchase, so no unpaid tick.
      makeSession(true);
      if(share&&rivals.length)dailyRun.ghosts=createDailyGhosts(world,rivals);
      start();
      league.transaction(s=>{
        if(s.credits<fee)throw Error('Necesitas 100 CR para entrar.');
        s.credits-=fee;
        league.receipt(s,{type:'entry_paid',eventId:'daily-world',id:'daily-world-'+(s.revision+1),
          trackId,vehicleId,credits:-fee,balanceAfter:s.credits});
      },{purchase:true});
    });
  }catch(error){
    if(request===vehicleLoadRequest&&dailyRun){
      dailyRun.ghosts?.dispose();
      dailyRun=null;
      raceLaunching=false;
      world.vehicleDirty=true;
      showHub();
    }
    throw error;
  }finally{
    if(request===vehicleLoadRequest)raceLaunching=false;
  }
}
function checkDailyProgress(progress,lap){
  const check=dailyRun.splits;
  const wasValid=check.valid;
  check.step(laps.elapsed,progress,{completedTime:lap,respawned:drive.respawned});
  if(wasValid&&!check.valid)toast('Vuelta no válida · Continúa hasta la meta');
}
function showHub(){
  if(tour)return tour.exit();
  if(!world||state==='loading')return;
  const daily=dailyRun;
  daily?.ghosts?.dispose();
  dailyRun=null;
  if(developerRun||daily)world.vehicleDirty=true;
  developerRun=null;
  competitionResultBinding?.();competitionResultBinding=null;
  timeAttackAttempt?.cancel();timeAttackAttempt=null;
  competitionRun=null;
  timeAttackNextEventId=null;
  if(leaguePage!=='time-attack'||competitionView!=='daily')competition?.cancel();
  restorePaint?.();restorePaint=null;raceHUD.hide();comparison=null;
  timeAttackEventId=null;timeAttackSplits=null;delete settings.timeAttackEventId;delete document.body.dataset.timeAttack;splitHUD.hidden=true;timeAttackRestart.hidden=true;
  closeSetup(false);
  if(!league.owns(playgroundOptions.vehicleId))playgroundOptions.vehicleId=defaultDriverCar();
  const award=activeReport?.leagueReceipt;
  celebration.close();testSetup=false;workshopLoaner=null;stopResultCalculation();leagueAttempt=null;closeGarage();closeKit();refreshPlayground();setState('hub');$('playground-hub').scrollTop=0;
  if(daily)queueMicrotask(()=>daily.callback(daily.result));
  if(award?.welcome&&award.credits>0){
    const welcome=$('playground-hub').querySelector('.rally-welcome');
    collectCurrency(welcome,welcome?.querySelector('.rw-car'),award);
  }
}
async function launchTimeAttack(eventId,{competitionTicket=null}={}){
  if(!world||state==='loading'||raceLaunching||!playerCourses().some(t=>t.id===timeAttackEvent(eventId)?.trackId))return;
  raceLaunching=true;const request=++vehicleLoadRequest,launchTicket=foregroundLaunch.capture();
  try{
    const official=createTimeAttackSettings(eventId,{camera:settings.camera});
    refreshPlayground();if(!world.flat)await preloadVehicles(official.vehicle);
    if(request!==vehicleLoadRequest)return;
    raceLaunching=false;closeSetup(false);closeGarage();celebration.close();
    leagueAttempt=null;workshopLoaner=null;testSetup=false;eventPreparation=null;
    selectedTimeAttackId=eventId;timeAttackEventId=eventId;timeAttackNextEventId=null;Object.assign(settings,official);
    competitionRun=competitionTicket;
    document.body.dataset.timeAttack='true';makeSession(true);if(foregroundLaunch.mayStart(launchTicket))start();
  }catch(error){if(request!==vehicleLoadRequest)return;competitionRun=null;timeAttackAttempt?.cancel();timeAttackAttempt=null;timeAttackEventId=null;timeAttackSplits=null;delete document.body.dataset.timeAttack;splitHUD.hidden=true;console.error(error);toast(error.message||'No se ha podido preparar el contrarreloj.');if(state!=='hub')setState('hub');}
  finally{if(request===vehicleLoadRequest){raceLaunching=false;if(state==='hub')refreshPlayground();}}
}

function finishTimeAttack(time){
  const event=timeAttackEvent(timeAttackEventId);
  if(!event)return;
  const beforeJourney=readJourney().journey;
  let valid=Boolean(timeAttackSplits?.valid&&timeAttackSplits.finished&&!drive.recoveries&&!testingWithAI),receipt=null;
  let reason=testingWithAI?'Prueba de IA: no se registran récords ni medallas.':'El intento no ha completado el recorrido válido. Reintenta desde la salida.';
  if(valid){
    try{
      const verifiedContext=timeAttackContext(event.id,settings,circuit);
      if(verifiedContext.key!==timingContext.key)throw new Error('Las reglas cambiaron durante el intento. Vuelve a empezar.');
      receipt=timeAttackProgress.record(event.id,verifiedContext,{time,complete:true,lapCount:laps.lapTimes.length,recoveries:drive.recoveries,splits:timeAttackSplits.snapshot()});best=receipt.bestTime;
      if(receipt.newRecord&&pendingTimeAttackGhost&&Math.abs(pendingTimeAttackGhost.duration-time)<1e-7&&ghostRecords.recordLap(timingContext,pendingTimeAttackGhost))ghostLap=pendingTimeAttackGhost;
    }
    catch(error){valid=false;reason=error.message;}
  }
  const capture=timeAttackAttempt?.finish({time,valid,lapCount:laps.lapTimes.length,splits:timeAttackSplits?.snapshot()});
  if(valid&&!testingWithAI&&capture?.available)timeAttackCaptures.save(timeAttackAttempt.serialize());
  // Hand over this exact attempt, never an older capture retained in storage.
  if(competitionRun)competition.finish(valid&&!testingWithAI&&capture?.available?timeAttackAttempt.serialize():null,competitionRun);
  haptics.finish(valid&&!document.hidden&&!testingWithAI);
  const afterJourney=valid?readJourney().journey:beforeJourney;
  const transition=journeyTransition(beforeJourney,afterJourney);
  timeAttackNextEventId=valid&&transition.objectiveCompleted&&transition.nextObjective?.kind!=='personal-best'&&timeAttackEvent(transition.nextObjective?.eventId)?transition.nextObjective.eventId:null;
  if(valid)window.prlBeta?.races?.finish(time);
  finishedTime=time;stopResultCalculation();
  $('result-content').classList.remove('race-result-modal');$('result-content').classList.add('session-result-modal');
  competitionResultBinding?.();competitionResultBinding=null;
  $('result-content').innerHTML=renderTimeAttackResult({event,time,receipt,valid,reason,journey:afterJourney,transition,nextEvent:timeAttackEvent(timeAttackNextEventId),
    splits:timeAttackSplits?.snapshot(),reference:timeAttackSplits?.reference,referenceKind:comparison?.kind,
    unlockedPaints:valid?newPaints(beforeJourney,afterJourney):[],saved:valid?Boolean(receipt?.saved&&ghostRecords.saveAvailable):true});
  if(competitionRun){const panel=document.createElement('div');panel.id='ta-competition-result';$('result-content').append(panel);competitionResultBinding=bindTimeAttackCompetition(panel,competitionAction);}
  $('result-overlay').setAttribute('aria-label','Resultado de contrarreloj');
  setState('finished');$('result-content').scrollTop=0;updateHUD();$('ta-result-title').focus({preventScroll:true});
}

function continueTimeAttackJourney(){
  if(state!=='finished'||raceLaunching||!timeAttackEventId)return;
  const nextId=timeAttackNextEventId,objective=readJourney().journey.objective;
  if(!nextId||!timeAttackEvent(nextId)||objective?.eventId!==nextId||objective.kind==='personal-best')return;
  navigateJourney('trials');
  void launchTimeAttack(nextId);
}

// Only a Developer run can mount the sampler. A missing optional chunk
// must not interfere with starting the game or normal progression.
let studyDirector;
async function prepareStudy(trial){
  if(trial?.look&&!studyDirector)studyDirector=(await import('../studio/tramos/direccion.js')).applyDirection;
}
async function prepareTelemetry(){
  if(!telemetry||world.flat||perfPanel)return;
  try{
    const {createPerfPanel}=await import('./perf-panel.js');
    if(!telemetry||perfPanel)return;
    perfPanel=createPerfPanel(world.renderer,{
      pause:()=>{if(state==='running')pause();},
      resume:()=>{if(state==='paused'&&!document.hidden)pause();},
      context:()=>({
        track:settings.track.name,trackId:settings.track.id,vehicle:settings.vehicle.name,
        camera:settings.camera,quality:preferences.quality,samples:world.renderPipeline.samples,
        cars:(race?.rivals.length||0)+1,sector:developerRun?.sector||null,
        visibleRivals:world.fleet?.drawn??0,distantRivals:world.fleet?.distant??0
      })
    });
  }catch(error){console.warn('Telemetría',error);toast('No se pudo cargar la telemetría.');}
}

async function launchPlayground(startNow=true,trial=null){
  if(!world||state==='loading'||raceLaunching)return;
  if(!trial&&!leagueAttempt&&!workshopLoaner&&!testSetup&&!league.owns(playgroundOptions.vehicleId)){toast('Selecciona un coche de tu garaje.');return;}
  const welcome=leagueAttempt?.welcome,weekly=leagueAttempt?.weekRace||leagueAttempt?.mission;
  // Do not persist a borrowed car, a tutorial grid or a temporary course as free-play defaults.
  const prepared=trial??(welcome?prepareWelcome(leagueAttempt,playgroundOptions.camera):
    weekly?prepareWeekRace(leagueAttempt,playgroundOptions.camera):
    resolvePlayground(playgroundOptions,setupCourses(),testSetup||leagueAttempt?.loan?null:gridState()));
  if(prepared.error){toast(prepared.error);return;}
  if(!trial&&!welcome&&!weekly&&prepared.settings.vehicle.id!==playgroundOptions.vehicleId){
    toast('El coche ya no cumple el reglamento. Vuelve a elegir.');return;
  }
  raceLaunching=true;const button=$('club-setup')?.querySelector('[data-setup-next]');
  if(button){button.disabled=true;button.textContent='Preparando salida…';}
  const request=++vehicleLoadRequest,launchTicket=foregroundLaunch.capture();
  try{
    if(leagueAttempt){
      prepared.settings.raceRules.seed=leagueAttempt.seed;
      prepared.settings.raceRules.leagueDuel=eventById(leagueAttempt.eventId)?.kind==='duel';
    }
    const vehicles=prepared.settings.mode==='race'?raceGridVehicles(prepared.settings.vehicle,prepared.settings.raceRules):[prepared.settings.vehicle];
    if(!world.flat)await Promise.all([trial&&prepareTelemetry(),prepareStudy(trial),vehicles.length>1&&prepareRivalDetail(),...[...new Set(vehicles)].map(vehicle=>preloadVehicles(vehicle))]);
    if(request!==vehicleLoadRequest)return;
    if(trial){
      const expected=trial.freePractice?'free':'developer';
      if(state!=='hub'||leaguePage!=='time-attack'||journeyView!==expected||!(trial.settings.mode==='practice'||trial.settings.mode==='race'))return;
      developerRun=trial;competitionRun=leagueAttempt=workshopLoaner=invitedRace=null;testSetup=false;
      world.vehicleDirty=true;
      Object.assign(settings,trial.settings);
      makeSession(true,trial.sector);
      if(foregroundLaunch.mayStart(launchTicket))start();
      return;
    }
    if(!leagueAttempt&&!workshopLoaner&&!testSetup){leagueAttempt=await league.execute(()=>league.begin('quick',prepared.options.vehicleId,{...prepared.options,invitationDay:invitedRace?.day}));}
    if(!welcome&&!weekly&&!leagueAttempt?.loan){Object.assign(playgroundOptions,prepared.options);savePlayground(storage,playgroundOptions);}
    Object.assign(settings,prepared.settings);
    const effective=workshopLoaner?1:leagueAttempt?.level||1,cap=leagueAttempt?.cap||5;
    settings.vehicle=playerVehicle(settings.vehicle,workshopLoaner||testSetup?null:leagueAttempt,resolveWorkshopKit);
    const vehiclePool=settings.raceRules.vehiclePool.map(v=>
      upgradedVehicle(v,rivalLevel(v,settings.raceRules.carCategory,effective,cap,weekly==='final'),cap));
    settings.raceRules={...settings.raceRules,count:leagueAttempt?.count||settings.raceRules.count,seed:leagueAttempt?.seed??38171,vehiclePool};
    raceLaunching=false;competitionRun=null;closeSetup(false);closeGarage();makeSession(true);if(startNow&&foregroundLaunch.mayStart(launchTicket))start();
  }catch(error){if(trial)showHub();console.error(error);toast(error.message||'No se ha podido preparar la salida. Vuelve a intentarlo.');}
  finally{if(request===vehicleLoadRequest)raceLaunching=false;if(trial&&state==='hub')refreshPlayground();if(button?.isConnected){button.disabled=false;button.innerHTML=`Salir a pista ${clubIcon('flag-checkered')}`;}}
}

async function selectVehicle(vehicleId){
  if(!league.owns(vehicleId)){toast('Compra o gana este coche para seleccionarlo.');return;}
  const vehicle=VEHICLES.find(v=>v.id===vehicleId);if(!world||state==='loading'||!vehicle)return;
  const request=++vehicleLoadRequest;
  try{if(!world.flat)await preloadVehicles(vehicle);}catch{toast('No se ha podido cargar el coche.');return;}
  if(request!==vehicleLoadRequest)return;
  const destination=garageContext;settings.vehicle=vehicle;playgroundOptions.vehicleId=vehicleId;savePlayground(storage,playgroundOptions);
  closeGarage();makeSession(false);
  if(destination==='hub'){refreshPlayground();setState('hub');$('playground-hub').querySelector('.primary-button')?.focus({preventScroll:true});}
}

async function getGarage(){
  if(world?.flat)return garage ||= new CanvasGarage(id=>inspectVehicle(id));
  const {GarageView}=await import('./garage.js');
  garage ||= new GarageView(id=>inspectVehicle(id),id=>dustLevel(league.state,id),
    (t,side)=>audio.washStep(t,side),id=>snowLevel(league.state,id),
    (service,t,side,speed)=>audio.toolStep(service,t,side,speed),id=>fineLevel(league.state,id),id=>dents(league.state,id));
  return garage;
}
async function openGarage(inspectId,context,upgrade=false) {
  if (!world || state === 'loading') return;
  if (fullGarage()||garageLoading) return;
  const award=context==='prize'?pilotDialog:null;
  garageLoading=true;
  const loaded=globalThis.prlLoading?.begin('Abriendo garaje');
  try{await getGarage();}
  catch{
    toast('No se ha podido abrir el garaje.');
    if(context==='starter'&&state==='hub')refreshPlayground();
    return;
  }finally{loaded?.();garageLoading=false;}
  if(award){
    if(pilotDialog!==award||!award.open||state!=='finished')return;
    dismissPilot();
  }
  const daily=context==='daily';
  if(daily&&(state!=='hub'||!dailyGarage))return;
  const starter=context==='starter';
  if(starter&&(state!=='hub'||!showingWelcome()||league.state.welcome.step!=='cup1'))return;
  garageContext=context||(state==='hub'?'hub':'session');shop=null;
  const developer=garageContext==='developer';
  if(developer)garage.page=null; // Rebuild cached models using the test fitment.
  useWorkshopStorage(developer?devWorkshop.storage:null);
  $('garage-content').toggleAttribute('data-flat',Boolean(world.flat));
  modalFocus=document.activeElement;
  if(state==='running'||state==='countdown')setState('paused');
  const selected=typeof inspectId==='string'&&VEHICLES.some(v=>v.id===inspectId)?inspectId:workshopCar();
  const host=$('garage-content');
  if(starter){
    host.classList.add('starter-tour');
    host.innerHTML=renderStarterGarage(welcomeView(league,true),world.flat);
    for(const button of host.querySelectorAll('[data-tour-exit]'))button.onclick=closeGarage;
  }else{
    host.classList.add('direct-shop');
    host.innerHTML=shopShell();
    if(daily){
      host.classList.add('meta-frame');
      host.insertAdjacentHTML('afterbegin',driverHeader(league));
      host.firstElementChild.inert=true;
    }else mountMetaBars(host,undefined,'garage');
  }
  $('garage-overlay').classList.remove('hidden');garageSurface='garage';
  for(const node of document.querySelectorAll('header.topbar, main, #result-overlay'))node.inert=true;
  const stage=$('garage-stage');
  try{
    if(starter)host.querySelector('.bay-go').focus({preventScroll:true});
    await garage.mount(stage,selected,{presentation:'garage',allowedIds:starter?[selected]:VEHICLES.map(v=>v.id)});
    if(!stage.isConnected||!fullGarage())return;
    applyGraphics();
    if(!developer&&!testingWithAI&&!storage?.testMode)window.prlBeta?.events?.track('garage_open',{car:selected});
    if(starter){
      garage.setView('customize');
      updateInputPrompts();syncNavigation();
      return;
    }
    shop=createShop(host,garage,developer?devWorkshop:league,{
      developer,guided:garageContext==='welcome',
      dailyPick:daily?id=>{
        dailyGarage.choice=id;
        closeGarage();
      }:null,
      notify:toast,audio,favorites:favorites.saved,
      done(){
        if(developer){
          const id=garage.selectedId;
          closeGarage();
          closeDeveloperCollection(id);
        }else if(award){
          const installed=host.dataset.changed;
          closeGarage();
          if(installed)navigateJourney('career');
          else showClubPrize(activeReport?.leagueReceipt,true);
        }else if(garageContext==='session'&&league.owns(garage.selectedId))selectVehicle(garage.selectedId);
        else closeGarage();
      },
      progress(id){
        closeGarage();
        economyAction(()=>league.unlock(id));
      },
      earn(id,owned){
        closeGarage();if(owned)navigateJourney('store');else tryFree(id);
      },
      saved(id){
        if(developer){
          const bar=$('dev-car');
          if(bar?.value===id)bar.closest('.dev-car-bar').outerHTML=developerCarBar(id);
          const card=$('playground-hub').querySelector('[data-dev-pick="'+id+'"]');
          if(card)card.querySelector('img').src=garageThumb(id,'meta');
          return;
        }
        if(raceDust.id===id)raceDust.reload();
        cardGarage?.thumbnails?.delete(id);
        if(world.vehicleId===id)world.vehicleDirty=true;
        host.dataset.changed='true';
      }
    });
    if(upgrade==='skin')shop.skins();else if(upgrade==='next'||upgrade===true)shop.nextUpgrade();else if(upgrade)shop.upgrades();
    updateInputPrompts();syncNavigation();
  }catch(error){
    if(stage.isConnected){
      console.error(error);toast('No se ha podido cargar el coche del garaje.');closeGarage();
      if(award&&state==='finished')showClubPrize(activeReport?.leagueReceipt,true);
    }
  }
}

function closeGarage() {
  if(shop?.busy)return;
  closeStyledSelect();
  const host=$('garage-content'),wasOpen=fullGarage();
  if(wasOpen&&garageContext==='developer')garage.page=null;
  else if(shop&&garageContext!=='daily'&&league.owns(garage.selectedId))lastGarageVehicle=garage.selectedId;
  shop?.dispose();shop=null;
  $('garage-overlay').classList.add('hidden');
  if(garageSurface==='garage'){garage?.hide();garageSurface=null;}
  host.replaceChildren();host.classList.remove('direct-shop','meta-frame','in-film','starter-tour');
  for(const node of document.querySelectorAll('header.topbar, main, #result-overlay'))node.inert=false;
  if(wasOpen&&state==='hub'){
    if(garageContext==='starter'){
      refreshPlayground();
      $('playground-hub').querySelector('[data-welcome="play"]')?.focus({preventScroll:true});
    }else if(garageContext==='welcome'){
      if(host.dataset.changed&&league.state.welcome?.step==='invite')welcomeMessage='';
      refreshPlayground();
      $('playground-hub').querySelector('[data-welcome="upgrade"],[data-welcome="qualify"],[data-welcome="enter"]')?.focus({preventScroll:true});
    }else if(host.dataset.changed)refreshPlayground();
  }
  delete host.dataset.changed;
  if(wasOpen&&modalFocus?.isConnected)modalFocus.focus({preventScroll:true});
  if(wasOpen&&garageContext==='daily'&&dailyGarage){
    const {resolve,choice}=dailyGarage;
    dailyGarage=null;
    resolve(choice);
  }
  syncNavigation();
}
async function openKit() {
  if(!world||state==='loading'||workbench?.visible||kitLoading)return;
  closeSetup(false);
  kitLoading=true;
  let TrackWorkbench;
  try{({TrackWorkbench}=await import('./desktop-workbench.js'));}catch{toast('No se ha podido abrir el editor.');return;}finally{kitLoading=false;}
  closeGarage();kitFocus=document.activeElement;
  if(state==='running'||state==='countdown')setState('paused');
  workbench ||= new TrackWorkbench(config=>{
    const bundled=findBundledEditorTrack(workbench.document.value);
    closeKit();Object.assign(playgroundOptions,{trackId:bundled?.id||config.id,width:'original',theme:config.circuitDressing?'grass':'basic',weather:'clear',surface:'track'});settings.track=bundled||config;testSetup=true;launchPlayground();
  },closeKit,{basicOnly:true});
  const selectedTrack=playgroundTracks(settings.track,storage).find(track=>track.id===playgroundOptions.trackId);
  const savedDocument=readSavedEditorDocument(storage,playgroundOptions.trackId)||selectedTrack?.editorDocument;
  if(savedDocument)workbench.loadDocument(savedDocument);
  $('track-kit-overlay').classList.remove('hidden');workbench.mount($('track-kit-content'));
  applyGraphics();
  for(const node of document.querySelectorAll('header.topbar,main,#result-overlay'))node.inert=true;
  $('track-kit-content').querySelector('[data-kit="close"]').focus();syncNavigation();
}
function closeKit() {
  const open=workbench?.visible;$('track-kit-overlay').classList.add('hidden');workbench?.hide();
  if(open){
    if(workbench.document.value.pieces.length){
      const bundled=findBundledEditorTrack(workbench.document.value);if(!bundled)workbench.save();
      playgroundOptions.trackId=bundled?.id||savedEditorTrackId(workbench.document.value);playgroundOptions.width='original';savePlayground(storage,playgroundOptions);
    }
    for(const node of document.querySelectorAll('header.topbar,main,#result-overlay'))node.inert=false;refreshPlayground();if(kitFocus?.isConnected)kitFocus.focus();}
}
function inspectVehicle(id){shop?.select(id);}

// Timed loans must keep their immutable physics profile for records.
// Resolve only the displayed identity against the production collection.
function displayedCar(){
  return timeAttackEventId?VEHICLES.find(v=>v.id===settings.vehicle.id)??settings.vehicle:settings.vehicle;
}

function updateOptions() {
  $('track-name').textContent=settings.track.name;
  const label=settings.surface==='track'?(settings.track.zones.length?'Trazado mixto':'Asfalto'):SURFACES[settings.surface].name;
  $('conditions-label').textContent=`${displayedCar().name} · ${label} · ${WEATHER[settings.weather].name}`;
  $('difficulty').textContent=settings.track.difficulty.toUpperCase();
  $('track-length').textContent=`${(circuit.length/1000).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})} km`;
  const competing=settings.mode==='race';
  document.body.dataset.mode=settings.mode;
  updateCameraUI();
  $('session-kind').innerHTML=competing?`<i></i> CARRERA IA · ${race.count} COCHES`:'<i></i> PRUEBAS DE CONDUCCIÓN';
  const linear=circuit.config.pointToPoint;
  $('intro-kicker').textContent=linear?(circuit.config.mallorca||circuit.config.iceland||circuit.config.japan||circuit.config.brasil?'TRAMO LINEAL · '+(circuit.length/1000).toFixed(2)+' KM':circuit.config.nord?'TRAMO LINEAL · 3–4 MIN':'TRAMO LINEAL · ≈ 4 MIN'):competing?`PARRILLA IA · ${race.lapCount} VUELTAS`:'ENTRENAMIENTO LIBRE';
  $('intro-title').textContent=settings.track.name;$('intro-description').textContent=settings.track.subtitle;
  $('intro-targets').innerHTML=competing?`<div class="race-briefing"><span><strong>${race.count}</strong>COCHES</span><span><strong>${linear?(circuit.length/1000).toFixed(2).replace('.',','):race.lapCount}</strong>${linear?'KM':'VUELTAS'}</span><span><strong>${race.interaction==='ghost'?'◇':'↔'}</strong>${race.interaction==='ghost'?'GHOSTS':'CONTACTO'}</span></div>`:`<span class="practice-note">${linear?(circuit.config.mallorca||circuit.config.iceland||circuit.config.japan||circuit.config.brasil?'Sigue el trazado hasta el punto naranja.':'Sube hasta el puerto y desciende hasta la meta. El punto naranja marca la llegada.'):ghostLap?`Compite contra el fantasma de tu mejor vuelta · ${formatTime(ghostLap.duration)}.`:'Completa una vuelta para crear tu fantasma. Tu mejor trazada se guarda automáticamente.'}</span>`;
  if(practiceSection){
    $('intro-kicker').textContent='PRÁCTICA DE SECTOR · SIN RÉCORDS';
    $('intro-title').textContent=(circuit.config.mallorca?'Mallorca · ':circuit.config.iceland?'Islandia · ':circuit.config.brasil?'Brasil · ':circuit.config.japan?'Japón · ':circuit.config.nord?'Noruega · ':'Atlas · ')+practiceSection.label;
    $('intro-targets').innerHTML='<span class="practice-note">Tomas el control en marcha. Reinicia para repetir esta salida.</span>';
  }
  startButton.textContent=matchMedia('(pointer:coarse)').matches?'Toca para empezar':'Empezar';
  startButton.setAttribute('aria-describedby','intro-title');
  if(developerRun&&!practiceSection)$('intro-targets').innerHTML=competing?
    `<span class="practice-note">${race.rivals.length} rivales · Contacto físico · Sin premios ni récords</span>`:
    `<span class="practice-note">${ghostLap?'Tu fantasma · '+formatTime(ghostLap.duration):'Completa '+(linear?'el tramo':'una vuelta')+' para guardar tu primer fantasma.'}</span>`;
  if(ghostChallenge){
    $('session-kind').textContent='VS FANTASMA';
    $('intro-kicker').textContent='VS FANTASMA · '+GHOST_LAPS+' VUELTAS';
    $('intro-description').textContent='Tu mejor vuelta · Sin contacto';
    $('intro-targets').textContent=ghostLap?
      (ghostChallenge.guide?'Vuelta guía · ':'Tu récord · ')+formatTime(ghostLap.duration)+' · El fantasma vuelve a salir en cada paso por meta.':
      'Marca un tiempo en la primera vuelta. Desde la segunda correrás contra tu fantasma.';
  }
  if(race?.qualifying){
    $('session-kind').textContent='CLASIFICATORIA · '+race.count+' COCHES';
    $('intro-kicker').textContent='SALIDA 3 · INTERVALO DE 15 S';
    $('intro-targets').innerHTML='<span class="practice-note">Sales tercero. Dos pilotos ya están en pista. Cuenta tu tiempo desde la salida hasta la meta, sin contacto.</span>';
  }
  if(dailyRun){
    $('session-kind').textContent='RETO DIARIO';
    $('intro-kicker').textContent='TRES VUELTAS · CUENTA LA MEJOR';
    $('intro-targets').textContent=displayedCar().name+(dailyRun.loan?' de serie':'')+' · Sin rescates';
  }
  $('intro-race-btn').classList.toggle('hidden',Boolean(dailyRun||timeAttackEventId||developerRun||leagueAttempt));$('intro-race-btn').textContent=competing?'Configurar parrilla →':'Competir contra IA →';
  if(leagueAttempt){
    const event=league.event(leagueAttempt.eventId);
    $('intro-kicker').textContent=leagueAttempt.qualifying?'CLASIFICACIÓN':event?.name||'Salida preparada';
    $('intro-targets').textContent=leagueAttempt.entryPaid?'Entrada pagada · Continúa sin otro cobro.':'Tu salida está preparada.';
  }
  if(timeAttackEventId){$('session-kind').textContent='CONTRARRELOJ · COCHE DE SERIE';$('intro-kicker').textContent='UNA VUELTA · SALIDA DESDE PARADO';}
  document.querySelector('.current-time>.tiny-label').textContent=competing?'TIEMPO DE CARRERA':'TIEMPO ACTUAL';
}

function accountRaceStart(){
  if(!window.prlBeta?.events?.enabled||testingWithAI||storage?.testMode||testSetup||practiceSection||
    settings.track?.savedEditor||(developerRun&&!developerRun.freePractice))return;
  const kind=eventById(leagueAttempt?.eventId)?.kind;
  const mode=developerRun?.freePractice?'free':(dailyRun||leagueAttempt?.mission)?'daily':
    kind==='duel'?'league':kind==='cup'||kind==='tournament'?kind:'other';
  window.prlBeta.races.start(settings.track?.id,settings.vehicle?.id,mode);
}

function clearPointers(){rallyRescue?.clear();touchControls?.clear();mouseControls?.clear();pointers.clear();}
function setState(next) {
  if(state==='running'&&next!=='running'&&!raceDust.flush())toast('No se pudo guardar el estado del coche.');
  if(next==='hub'&&!globalThis.prlDemo)globalThis.prlLoading?.warmGarage(
    ()=>state==='hub',
    ()=>Promise.all([import('./car-reveal.js'),world?.flat?null:import('./garage.js')])
  );
  if(next==='hub'||next==='ready')window.prlBeta?.races?.clear();
  if(next==='running'&&(state==='countdown'||state==='ready'))accountRaceStart();
  if(next==='paused'&&state==='countdown')pausedGrid=lesson?'lesson':'countdown';
  else if(next!=='paused')pausedGrid=null;
  if(film&&next==='countdown'&&!film.reduced)document.body.dataset.rallyGrid='1';
  else delete document.body.dataset.rallyGrid;
  if(next==='hub'||next==='ready')film?.stop(true);
  if(next==='hub')film?.tape.clear();
  if(next!=='paused')environmentPanel?.close();
  if(next!=='countdown'&&lesson)closeLesson();
  if(!timeAttackEventId&&['countdown','running','paused'].includes(next))document.body.dataset.clubDrive='true';
  else delete document.body.dataset.clubDrive;
  syncNavigation();
  const previous=state;
  if(['hub','ready','finished'].includes(next)){allMusic=false;if($('pause-all-music'))$('pause-all-music').checked=false;}
  if(next==='hub'||next==='ready'||next==='paused'&&!resultsSettling)audio.radio.stop();
  state=next;document.body.dataset.state=next;
  if(perfPanel){
    if(next==='hub'){perfPanel.dispose();perfPanel=null;}
    else perfPanel.state(next);
  }
  updateStageNotice($('rally-notice'),drive,state==='running');
  if(next!=='running')updateHaptics();
  splitHUD.hidden=!timeAttackEventId||!['countdown','running'].includes(next);
  if(next!=='running'){raceHUD.hide();tapSteering.reset();}
  timeAttackRestart.hidden=!timeAttackEventId||next!=='running';
  for(const id of ['reset-btn','restart-pause-btn'])$(id).hidden=$(id).disabled=!!dailyRun;
  if(next==='running')performanceStats.reset();
  $('intro').classList.toggle('hidden',next!=='ready');
  $('playground-hub').classList.toggle('hidden',next!=='hub'&&next!=='loading');
  $('driving-status').classList.toggle('hidden',next!=='running');
  $('pause-overlay').classList.toggle('hidden',next!=='paused');
  $('countdown').classList.toggle('hidden',next!=='countdown');
  $('result-overlay').classList.toggle('hidden',next!=='finished');
  $('race-hud').classList.toggle('hidden',!race||!['countdown','running','paused','finished'].includes(next));
  $('pause-btn').setAttribute('aria-label',next==='paused'?'Continuar':'Pausar');$('pause-btn').textContent=next==='paused'?'▷':'Ⅱ';
  $('footer-label').textContent=next==='running'?`${displayedCar().name.toUpperCase()} · TU SIGUIENTE CURVA`:'BUSCA TU PROPIA TRAZADA';
  updateAudio(next==='running');
  if(!(previous==='countdown'&&next==='running')){keys.clear();clearPointers();}
  updateInputPrompts();
  if(next==='paused'){
    const paid=leagueAttempt?.entryPaid||(leagueAttempt?.eventId===league.state.run?.eventId&&league.state.run?.entryPaid);
    $('pause-session-summary').textContent=`${settings.track.name} · ${displayedCar().name}`+
      (paid?' · Al salir conservas la entrada y vuelves a la salida.':'');
    $('restart-pause-btn').querySelector('strong').textContent=race?'Reiniciar carrera':'Reiniciar sesión';
    replayLesson.hidden=!canRehearse()||resultsSettling;
    $('end-session-btn').setAttribute('aria-label',tour?'Salir a la portada de la demo':developerRun?.freePractice?'Volver a Libre':developerRun?'Salir a Developer':timeAttackEventId?'Salir a Carrera':league.state.run?'Guardar y salir':'Salir al menú');
    $('resume-btn').focus({preventScroll:true});
  }
  else if(previous==='paused'&&next==='running')$('pause-btn').focus({preventScroll:true});
  if(next==='hub'||next==='finished')refreshCompetitionPanels();
  if(next==='hub')void showStarterDelivery();
}
let practiceSection=null,sceneLook,environmentPanel,film=null;
let developerRun=linkedRace||directPractice,developerCar=null,developerField=linkedRace?linkedRace.settings.raceRules.count-1:15,developerBack='home';
function openCheats(){
  openPreferences();preferencesTab='cheats';paintPreferences();
}
function leaveDrive(){
  if(tour)return tour.exit();
  if(dailyRun||(leagueAttempt&&!timeAttackEventId&&!developerRun)){showHub();return;}
  navigateJourney(developerRun?.freePractice?'free':developerRun?'developer':'career');
}
function makeSession(rebuild,sector=null) {
  settings.camera=cameraView(settings.camera).id;
  raceDust.flush();
  film?.dispose();
  film=world.rallyFilm=null;
  stopResultCalculation();
  restorePaint?.();restorePaint=null;
  useWorkshopStorage(dailyRun?.loan?{getItem:()=>null}:developerRun&&!developerRun.freePractice?devWorkshop?.storage:null);
  world.setVehicle(settings.vehicle);
  raceDust.attach(settings.vehicle.id,world.vehicleModel,!dailyRun&&!timeAttackEventId&&!developerRun&&!workshopLoaner&&!leagueAttempt?.loan&&league.owns(settings.vehicle.id));
  const spec=settings.vehicle.powertrain??VEHICLES.find(v=>v.id===settings.vehicle.id)?.powertrain;
  audio.selectCar(spec,dailyRun?.loan||timeAttackEventId?undefined:resolveWorkshopKit(settings.vehicle.id));
  if(world.vehicleModel)world.vehicleModel.onDamageSound=event=>audio.damageSound(event);
  if(timeAttackEventId) {
    if(!cameraChosen&&!matchMedia('(prefers-reduced-motion: reduce)').matches)settings.camera='chase-high';
    restorePaint=applyRacingPaint(world.vehicleModel,selectedPaint(readJourney().journey,paintId));
    $('toast').classList.add('hidden');toastTime=0;
  }
  world.cameraRig.timeAttack=Boolean(timeAttackEventId)||!world.flat;
  if(rebuild||!circuit){
    circuit=new Circuit(settings.track);world.build(circuit,settings.surface,settings.weather);
    updateDrivingLine=null;
    if(!world.flat){
      if(developerRun?.look)studyDirector(world,developerRun.look);
      else updateDrivingLine=buildTimeAttackVenue(world,circuit);
    }
    mapRoute=previewRoute(circuit);
  }else world.setConditions(settings.surface,settings.weather);
  sceneLook?.begin();
  race=settings.mode==='race'?new RaceSession(circuit,settings.vehicle,settings.raceRules):null;
  drive=race?race.player.drive:createDrive(circuit,settings.vehicle);laps=new LapTracker(0,circuit.config.pointToPoint);finishedTime=null;world.setRivals(race);
  practiceSection=!dailyRun&&!race&&!timeAttackEventId&&!leagueAttempt&&settings.mode==='practice'?
    mallorcaPracticeSection(circuit,sector)||icelandPracticeSection(circuit,sector)||brasilPracticeSection(circuit,sector)||fujiPracticeSection(circuit,sector)||winterPracticeSection(circuit,sector)||atlasPracticeSection(circuit,sector):null;
  if(practiceSection)startAtlasSection(circuit,drive,laps,practiceSection);
  if(drive.rally&&!world.flat&&!timeAttackEventId&&!testingWithAI)film=world.rallyFilm=new RallyFilm(world,circuit,race,i=>audio.flare(i));
  haptics.reset({edgeHitId:drive.edgeHitId});
  timingContext=timeAttackEventId?timeAttackContext(timeAttackEventId,settings,circuit):resultContext(settings,circuit);
  if(drive.rally){
    const revision=rallyTimingRevision(circuit,drive.rally.type,settings.surface,!!timeAttackEventId);
    timingContext.key+='-rally-'+revision+'-'+drive.rally.type;
    timingContext.category={...timingContext.category,rally:drive.rally.type,stageRevision:revision};
  }
  if(developerRun&&!race&&!practiceSection)timingContext.key+='-free-practice';
  if(competitionRun&&(competitionRun.courseEventId!==timeAttackEventId||competitionRun.contextKey!==timingContext.key||competitionRun.rulesSignature!==timingContext.timeAttack?.signature))throw new Error('Las reglas del reto han cambiado. Vuelve a elegirlo.');
  timeAttackSplits=timeAttackEventId?new TimeAttackSplits({contextKey:timingContext.key}):null;
  timeAttackAttempt?.cancel();
  // The server reproduces timed attempts with the certified vehicle.
  drive.homologated=!!timeAttackEventId;
  timeAttackAttempt=timeAttackEventId?new TimeAttackAttempt({eventId:timeAttackEventId,context:timingContext,assisted:testingWithAI}):null;
  world.setGhost(!dailyRun&&!race);resetGhost();
  testPilot=testingWithAI?new TestPilot(circuit):null;
  world.cameraReady=false;world.resetDrivingEffects();simulationClock.reset();readBest();updateOptions();setState('ready');updateHUD();drawMap();
}
function toast(message,announce=true){if(announce)audio.ui('notify');$('toast').textContent=message;$('toast').classList.remove('hidden');toastTime=3.2;}
let lesson=null, lessonSeen=false,pausedGrid=null;
const coach=document.createElement('section');
coach.className='grid-coach';coach.hidden=true;
coach.innerHTML=`<div role="status"><b></b><p></p><small hidden></small></div>
  <button type="button">Omitir guía</button>`;
document.body.append(coach);
const skipLesson=coach.querySelector('button');
const replayLesson=document.createElement('button');
replayLesson.className='pause-option';replayLesson.type='button';replayLesson.hidden=true;
replayLesson.innerHTML='<strong>Reiniciar con guía</strong><span>Practica el giro y el freno antes de salir</span>';
$('restart-pause-btn').after(replayLesson);
for(const [button,glyph] of [[$('environment-btn'),'sun'],[$('pause-preferences-btn'),'gear-six'],[$('restart-pause-btn'),'arrow-clockwise'],[replayLesson,'steering-wheel']]){
  button.insertAdjacentHTML('afterbegin',clubIcon(glyph));
}
function canRehearse(){
  return !testingWithAI&&!timeAttackEventId&&(leagueAttempt?.welcome==='duel'||leagueAttempt?.eventId==='quick'&&leagueAttempt.eligible);
}
replayLesson.addEventListener('click',()=>{
  if(state!=='paused'||!canRehearse()||resultsSettling)return;
  reset(false);setState('countdown');openLesson();
});
function openLesson(){
  countdown=3;teach('turn');skipLesson.focus({preventScroll:true});
}
function closeLesson(){
  lesson=null;coach.hidden=true;delete document.body.dataset.lesson;
  keys.clear();clearPointers();
}
function beginCountdown(){
  closeLesson();lessonSeen=true;
  countdown=3;$('countdown').textContent='3';audio.countdown(3);
}
skipLesson.addEventListener('click',()=>{if(lesson)beginCountdown();});
function teach(step){
  lesson=step;document.body.dataset.lesson=step;coach.hidden=false;
  const pad=inputDevice==='gamepad',keyboard=!matchMedia('(pointer:coarse)').matches&&inputDevice!=='touch';
  const analog=preferences.touchMode!=='buttons';
  const turn=pad?'Mueve el stick para girar.':keyboard?'Gira con ← o →.':preferences.touchMode==='joystick'?'Apoya el pulgar abajo y desliza a los lados.':analog?'Desliza abajo para girar.':'Toca abajo a la izquierda o a la derecha para girar.';
  const brake=pad?'Frena con L2 o LT.':keyboard?'Pulsa ↓ o S para frenar.':analog?'Apoya dos dedos en la zona inferior para frenar.':'Toca los dos lados a la vez para frenar.';
  const [title,hint]=step==='turn'?['1 / 2 · El coche acelera solo',turn]:
    step==='brake'?['2 / 2 · ¡Buen giro!',brake]:['¡Freno dominado!','Suelta los controles para salir.'];
  const founders=league.state.welcome?.version===3&&leagueAttempt?.welcome==='duel';
  const intro=coach.querySelector('small');
  intro.hidden=!founders||step!=='turn';
  if(!intro.hidden)intro.textContent='Carrera 1 de 3 · Completa las tres y recibe el Founders Pack';
  coach.querySelector('b').textContent=founders?title.split(' · ').pop():title;
  coach.querySelector('p').textContent=hint;
}
function checkLesson(){
  if(!lesson)return;
  const input=inputDevice==='gamepad'&&gamepadState?gamepadState:readDrivingInput(keys,pointers);
  const next=nextLesson(lesson,inputDevice==='gamepad'?
    {steer:Math.abs(input.steer)>.15?input.steer:0,brake:input.brake>.05}:input);
  if(next==='done'){if(!pointers.size)beginCountdown();}
  else if(next!==lesson)teach(next);
}
function start(){
  if(state!=='ready')return;
  film?.start(drive);
  setState('countdown');
  if(!lessonSeen&&canRehearse()&&(leagueAttempt?.welcome==='duel'||nextDrive(league,readJourney().journey).kind==='school')){
    openLesson();
  }else{
    countdown=ghostChallenge&&film&&!film.reduced?ghostChallenge.duration:3;
    $('countdown').textContent=countdown>3?'':'3';
    if(countdown===3)audio.countdown(3);
  }
}
function retryLeague(){
  if(leagueAttempt.welcome){showHub();return;}
  const {eventId:id,vehicleId,eligible,mode}=leagueAttempt;
  showHub();
  if(id==='quick'){if(eligible)prepareQuick(vehicleId);else if(mode==='practice')prepareQuick(vehicleId,true);else showSetup();}
  else if(league.quote(id,vehicleId).fee>league.state.credits)navigateJourney('leagues');
  else prepareLeague(id);
}
function reset(startAgain=true){
  if(raceLaunching||dailyRun)return;
  if(state==='finished'&&leagueAttempt?.mission){navigateJourney('daily');return;}
  if(state==='finished'&&leagueAttempt?.weekRace){navigateJourney('career');return;}
  if(state==='finished'&&leagueAttempt){retryLeague();return;}
  testPilot?.reset();if(!drive||state==='loading'||state==='hub')return;
  timeAttackNextEventId=null;
  competitionResultBinding?.();competitionResultBinding=null;
  stopResultCalculation();
  if(competitionRun){
    const next=competition.freezeRun();
    competitionRun=next?.courseEventId===timeAttackEventId&&next.contextKey===timingContext.key&&next.rulesSignature===timingContext.timeAttack?.signature?next:null;
  }
  raceDust.prepareGrid();
  if(race)race.reset();else drive.reset(circuit);
  if(practiceSection)startAtlasSection(circuit,drive,laps,practiceSection);else laps.reset();
  haptics.reset({edgeHitId:drive.edgeHitId});finishedTime=null;
  timeAttackAttempt?.reset();resetGhost();readBest();world.cameraReady=false;world.resetDrivingEffects();simulationClock.reset();setState('ready');updateHUD();drawMap();
  if(startAgain){if(timeAttackEventId){lastFrame=performance.now();setState('running');}else start();}
}

let freeStage=null;
function resetGhost(){
  freeStage=developerRun?.freePractice&&circuit.config.pointToPoint&&!testingWithAI&&!practiceSection&&!race&&!timeAttackEventId
    ?new FreeStage(circuit,practiceTimes.board(settings.track).best):null;
  pendingTimeAttackGhost=null;
  ghostRecorder=new GhostRecorder(drive);
  raceHUD.reset();comparison=null;
  ghostChallenge=null;
  if(dailyRun){
    dailyRun.splits.reset();
    ghostLap=null;
    return;
  }
  if(!timeAttackEventId){
    ghostLap=race||practiceSection?null:ghostRecords.get(timingContext);
    if(developerRun?.ghostMode&&!race&&!practiceSection&&circuit.closed){
      const guide=developerRun===directPractice&&ghostGuide?.key===timingContext.key?ghostGuide:null;
      ghostChallenge=GhostChallenge.load(league.state.name,ghostRecords,timingContext,guide);
      ghostLap=ghostChallenge.reference;
      film?.setChallenge(ghostChallenge);
    }
    return;
  }
  const record=timeAttackProgress.get(timeAttackEventId,timingContext);
  const personalGhost=ghostRecords.getForDuration(timingContext,record.bestTime);
  comparison=raceReference({event:timeAttackEvent(timeAttackEventId),circuit,contextKey:timingContext.key,
    record,personalGhost,rival:competitionRun?.reference});
  ghostLap=comparison?.ghost??null;
  timeAttackSplits.reset({reference:comparison?.splits??null});
}
function recordGhost(elapsed,crossing){
  if(dailyRun){
    if(dailyRun.share)dailyRun.currentRecord=ghostRecorder.step(elapsed,drive,crossing);
    return;
  }
  if(testingWithAI||practiceSection||developerRun&&race)return;
  if(timeAttackEventId&&!timeAttackSplits?.valid)return;
  const recorded=ghostRecorder.step(elapsed,drive,crossing);
  if(timeAttackEventId){if(recorded)pendingTimeAttackGhost=recorded;return;}
  if(recorded&&ghostChallenge)saveChallengeLap(ghostRecords,timingContext,recorded);
  else if(recorded&&ghostRecords.recordLap(timingContext,recorded)&&!race)ghostLap=recorded;
  return recorded;
}
function resumeDrive(){
  if(state!=='paused'||resultsSettling||document.hidden)return;
  const grid=pausedGrid;
  if(!grid){setState('running');return;}
  // Restart only the lights. The accepted grid, lesson and receipt stay intact.
  setState('countdown');
  if(grid==='lesson')openLesson();
  else{countdown=3;$('countdown').textContent='3';audio.countdown(3);}
}
function pause(){
  if(environmentPanel?.open){environmentPanel.close();return;}
  if(state==='running'||state==='countdown')setState('paused');
  else if(state==='paused')resumeDrive();
}
function updateCameraUI(){
  const current=cameraView(settings.camera),next=cameraView(nextCameraMode(settings.camera)),button=$('camera-btn');
  $('camera-label').textContent=current.shortLabel;
  button.dataset.camera=current.id;
  button.setAttribute('aria-label',`Cámara: ${current.label}. Cambiar a ${next.label} (C)`);
  button.title=`${current.label} · Cambiar a ${next.label} (C)`;
}
function toggleCamera(){
  if(!world||state==='loading')return;
  selectCamera(nextCameraMode(settings.camera));
}
function selectCamera(id){
  settings.camera=id;
  if(developerRun){updateCameraUI();return;}
  cameraChosen=true;playgroundOptions.camera=settings.camera;
  savePlayground(storage,playgroundOptions);updateCameraUI();if(state==='hub')refreshPlayground();
}

function stopResultCalculation(){
  leaderboardAbort?.abort();leaderboardAbort=null;activeReport=null;
  $('result-overlay').removeAttribute('data-finish');
}
function resultDetails(open){
  activeReport.details=open;
  paintResult(true);
  $('result-content').querySelector(open?'h2':'[data-result=details]')?.focus({preventScroll:true});
}
function showResultPanel(control){
  paintResult(true);
  const report=$('result-content'),tabs=report.querySelector('.report-tabs');
  // Scroll only the report. The header and prize can use the entire phone
  // viewport above the fixed actions, leaving no visible rows on a tab change.
  if(tabs)report.scrollTop=tabs.getBoundingClientRect().top-report.getBoundingClientRect().top;
  report.querySelector(control)?.focus({preventScroll:true});
}
function nextRaceAction(receipt){
  if(leagueAttempt?.welcome){
    if(!receipt)return 'Volver a la salida';
    if(receipt.foundersRace)return receipt.gift?'Abrir Founders Pack':'Siguiente carrera';
    const labels={grid:'Ver mi coche',cup2:'Ir al taller',qualify:'Ver parrilla',open3:'Ver premio'};
    return labels[receipt.welcome]||'Continuar';
  }
  if(leagueAttempt?.mission)return 'Ver misiones';
  if(leagueAttempt?.weekRace)return 'Ver mi ruta';
  if(!receipt)return '';
  const event=leagueAttempt?.eventId;
  if(event&&event!=='quick'){
    const fee=league.quote(event).fee;
    if(fee)return league.state.credits>=fee?'Ver salida · '+fee+' CR':'Ver ligas';
  }
  return receipt.qualifying&&!receipt.qualified?'Reintentar corte':
    league.state.run?.eventId===event&&event!=='quick'?'Siguiente fase':'Volver a competir';
}
async function continueTour(){
  if(raceLaunching||state!=='finished')throw Error('Salida no disponible');
  raceLaunching=true;
  const ticket=foregroundLaunch.capture();
  try{
    await globalThis.prlLoading?.paint();
    const trial=tour.prepareRace(developerRace,VEHICLES,upgradedVehicle);
    const {vehicle,raceRules}=trial.settings;
    if(!world.flat){
      const models=new Set(raceGridVehicles(vehicle,raceRules));
      await Promise.all([...models].map(v=>preloadVehicles(v)));
    }
    developerRun=trial;
    Object.assign(settings,trial.settings,{camera:settings.camera});
    makeSession(true);
    if(foregroundLaunch.mayStart(ticket))start();
  }finally{raceLaunching=false;}
}
function paintResult(resetScroll=false){
  if(tour&&activeReport?.complete){
    tour.result($('result-content'),{position:race.position,totalTime:race.player.finishTime??race.elapsed},()=>reset(),continueTour);
    return;
  }
  if(!activeReport)return;
  const recorded=activeReport.complete&&film?.tape.duration;
  const compact=recorded&&!activeReport.details;
  const host=$('result-overlay');
  host.toggleAttribute('data-finish',!!compact);
  const retry=nextRaceAction(activeReport.leagueReceipt);
  if(compact){
    $('result-content').innerHTML=rallySummary(activeReport,retry,!film.reduced,!!film.paused);
    const completed=activeReport.leagueReceipt?.foundersRace;
    if(completed)$('result-content').querySelector('.finish-mark').insertAdjacentHTML('beforeend',foundersProgress(completed));
    return;
  }
  const scroll=$('result-content').scrollTop;
  $('result-content').innerHTML=renderSessionResult(activeReport,!!recorded);
  const config=$('result-content').querySelector('.report-header p');
  if(config)config.textContent=config.textContent.replace('Ghosts','Sin contacto');
  if(leagueAttempt?.welcome){
    const r=activeReport.leagueReceipt,content=$('result-content');
    content.querySelector('[data-result=retry]').textContent=retry;
    if(r?.startPosition)content.querySelector('h2').textContent='Sales en P'+r.startPosition;
    if(r?.foundersRace)content.querySelector('.report-summary').insertAdjacentHTML('beforebegin',foundersProgress(r.foundersRace));
    else if(r&&(r.credits||r.xp||r.cards.length))content.querySelector('.report-summary').insertAdjacentHTML('beforebegin',renderReward(r));
  }else if(activeReport.leagueReceipt){$('result-content').querySelector('.report-summary').insertAdjacentHTML('beforebegin',renderReward(activeReport.leagueReceipt));$('result-content').querySelector('[data-result=retry]').textContent=retry;
    if(activeReport.leagueReceipt.qualifying){$('result-content').querySelector('h2').textContent=activeReport.leagueReceipt.qualified?'Clasificatoria superada':'Objetivo no alcanzado';$('result-content').querySelector('.report-header .eyebrow').textContent='CLASIFICATORIA · '+settings.track.name;}
    else if(eventById(leagueAttempt?.eventId)?.kind==='challenge'){$('result-content').querySelector('h2').textContent=activeReport.leagueReceipt.medal?'Reto completado':'Objetivo no alcanzado';$('result-content').querySelector('.report-header .eyebrow').textContent='RETO · '+settings.track.name;}$('result-content').querySelector('[data-result=hub]').setAttribute('aria-label',league.state.run?'Salir a ligas':'Salir al menú');
  }
  const reportBody=$('result-content').querySelector('.report-body');
  if(activeReport.tab==='times'&&activeReport.context.mode==='race'&&activeReport.complete&&activeReport.racers?.length){
    const finishers=activeReport.racers.filter(r=>Number.isFinite(r.finishTime)).slice(0,3);
    if(finishers.length)revealTeam(reportBody,{layout:'result',racers:finishers,model:world.vehicleModel});
  }
  $('result-content').scrollTop=resetScroll?0:scroll;
}
function calculateRanking(report){
  leaderboardAbort?.abort();leaderboardAbort=new AbortController();report.leaderboard={status:'loading',entries:[]};
  loadAILeaderboard(report.context,{storage,signal:leaderboardAbort.signal}).then(entries=>{
    if(activeReport!==report)return;report.leaderboard={status:'ready',entries};if(report.tab==='ranking')paintResult();
  }).catch(error=>{if(error.name==='AbortError'||activeReport!==report)return;report.leaderboard={status:'error',error:error.message,entries:[]};if(report.tab==='ranking')paintResult();});
}
async function showTimingResults(complete){
  if(resultsSettling)return;resultsSettling=true;
  const totalTime=race?(race.player.finishTime??race.elapsed):laps.elapsed;if(totalTime<=0){resultsSettling=false;return;}
  if(complete)window.prlBeta?.races?.finish(totalTime,race?.position);
  // A new league can open on this finish. Keep the identity from the start grid.
  const startingProfile=leagueAttempt?league.state:null;
  const lapTimes=race?race.player.tracker.lapTimes:laps.lapTimes;
  const racers=race?race.standings().map(r=>({id:r.id,name:r.name,isPlayer:r.isPlayer,level:r.level,finishTime:r.finishTime,color:r.color,number:String(r.slot+1).padStart(2,'0')})):[];
  const records=practiceSection||developerRun?new RaceRecords(null):resultRecords;
  activeReport=records.report({context:timingContext,lapTimes,totalTime,complete,position:race?.position,racers,previousBestLap:previousPersonalLap,previousLaps});
  if(practiceSection)activeReport.practiceSection=practiceSection.label;
  if(developerRun?.freePractice)activeReport.freePractice=true;
  else if(developerRun)activeReport.developerCourse=developerRun.title;
  if(ghostChallenge?.result)activeReport.ghostChallenge=ghostChallenge.result;
  if(race?.qualifying)activeReport.qualifying=true;
  if(leagueAttempt){setState('paused');try{activeReport.leagueReceipt=await league.execute(()=>league.settle(leagueAttempt.id,{complete,lapTimes,position:race?.position||4,racers,contextSignature:timingContext.key}));}catch(error){toast(error.message);}}
  const receipt=activeReport.leagueReceipt;
  if(complete&&receipt&&race&&!race.qualifying){
    const {welcome,eventId}=receipt;
    const run=league.state.run;
    const scores=welcome
      ?welcomeRounds[welcome]?.cup&&league.state.welcome?.scores
      :run?.eventId===eventId?run?.scores:league.state.cups[eventId]?.scores;
    if(scores&&racers.every(p=>Number.isFinite(scores[p.id])))activeReport.scores={...scores};
  }
  if(startingProfile)for(const p of activeReport.racers)p.leagueName=pilotLeague(startingProfile,p)?.name;
  resultsSettling=false;
  finishedTime=totalTime;best=activeReport.personalBest;$('best-time').textContent=formatTime(best);
  $('result-content').classList.remove('race-result-modal');$('result-content').classList.add('session-result-modal');
  $('result-overlay').setAttribute('aria-label','Tiempos y clasificación');paintResult(true);setState('finished');updateHUD();
  $('result-content').querySelector('h2').focus({preventScroll:true});if(!practiceSection&&!developerRun)calculateRanking(activeReport);
  const report=activeReport;
  continueRivalClocks(race,report,settings,()=>activeReport===report,()=>updateRivalClocks($('result-content'),report));
  const award=()=>{if(activeReport?.leagueReceipt&&!activeReport.leagueReceipt.welcome)showClubPrize(activeReport.leagueReceipt);};
  if(complete&&film&&!tour)film.play('arrival',award,activeReport);else award();
}
function finish(lap){
  if(dailyRun){
    const times=dailyRun.laps,check=dailyRun.splits;
    const time=check.valid&&check.finished?Math.round(lap*1000):null;
    if(time!==null&&dailyRun.currentRecord&&times.every(t=>t===null||t>time))
      dailyRun.bestRecord=dailyRun.currentRecord;
    times.push(time);
    if(times.length<3){
      // Start the next lap at the interpolated crossing, not the end of the tick.
      check.reset({elapsed:laps.lapStartedAt});
      toast('Vuelta '+times.length+' de 3 · '+(time===null?'No válida':formatTime(lap)));
      return;
    }
    const marks=times.filter(t=>t!==null);
    const valid=marks.length>0;
    dailyRun.result={ms:valid?Math.min(...marks):0,valid,laps:times};
    if(valid&&dailyRun.bestRecord)dailyRun.result.record=dailyRun.bestRecord;
    if(valid)window.prlBeta?.races?.finish(dailyRun.result.ms/1000);
    audio.finishRace(null);
    haptics.finish(valid&&!document.hidden);
    showHub();
    return;
  }
  if(developerRun?.freePractice&&!testingWithAI&&!practiceSection&&!race&&!timeAttackEventId){
    practiceTimes.finish(developerRun,lap,freeStage?.splits);
    if(circuit.closed){
      window.prlBeta?.races?.finish(lap);
      accountRaceStart();
    }
  }
  if(race||timeAttackEventId||circuit.config.pointToPoint||leagueAttempt?.mode==='practice'||film&&!developerRun)audio.finishRace(race);
  if(timeAttackEventId){finishTimeAttack(lap);return;}
  if(ghostChallenge){
    if(ghostChallenge.done){audio.finishRace(null);showTimingResults(true);return;}
    audio.sector(ghostChallenge.delta);
    updateHUD();
    return;
  }
  if(developerRun&&!race&&!practiceSection&&circuit.closed){
    toast('Vuelta · '+formatTime(lap)+(ghostLap?'   ◇ '+formatTime(ghostLap.duration):''));
    return;
  }
  if(developerRun||circuit.config.pointToPoint||leagueAttempt?.mode==='practice'||film&&!race){showTimingResults(true);return;}
  if(testingWithAI&&!race){toast(`Vuelta de prueba IA · ${formatTime(lap)}`);return;}
  if(race){showTimingResults(true);return;}
  resultRecords.recordLap(timingContext,lap);
  const newRecord=best==null||lap<best;
  if(newRecord){best=lap;try{storage?.setItem(recordKey(),String(lap));}catch{}$('best-time').textContent=formatTime(best);}
  const ghostNote=ghostLap?.duration===lap?(ghostRecords.saveAvailable?' · fantasma guardado':' · fantasma solo en esta sesión'):'';
  toast(`${newRecord?'✦ Nuevo récord':'Vuelta completada'} · ${formatTime(lap)}${ghostNote}`);
}

let lastRaceBoard='';
function hudText(id,value){
  if(dailyRun&&id==='lap-number')value=laps.lap+'/3';
  const el=$(id);
  if(el.textContent!==value)el.textContent=value;
}
function updateHUD(){
  updateStageNotice($('rally-notice'),drive,state==='running');
  hudText('lap-number',ghostChallenge?ghostChallenge.number+'/'+GHOST_LAPS:timeAttackEventId?'1/1':race?`${race.player.tracker.lapNumber(race.lapCount)}/${race.lapCount}`:String(laps.lap).padStart(2,'0'));
  const tracker=race?.player.tracker??laps;
  const total=finishedTime??(race?race.elapsed:laps.elapsed);
  const clock=lapReadout(total,tracker,clockTargets,previousLaps,comparison,finishedTime!=null);
  hudText('lap-time',clock.total);
  $('lap-goal').classList.toggle('ghost-gain',!!ghostChallenge&&ghostChallenge.delta<0);
  hudText('lap-goal',ghostChallenge?ghostChallenge.gap:clock.goal);
  hudText('lap-current',clock.current);
  hudText('lap-mark',clock.last);
  hudText('lap-older',clock.older);
  if(race){
    const board=renderRaceHUD(race);
    if(board!==lastRaceBoard){
      $('race-hud').innerHTML=board;
      lastRaceBoard=board;
    }
  }
  hudText('speed',String(Math.round(drive.speed*3.6)).padStart(3,'0'));
  const surface=circuit.surfaceAt(drive.road.progress,settings.surface);
  const rpm=drive.transmission.rpm/drive.transmission.limit;
  const revs=$('speed-fill');
  const offset=String(100-Math.round(100*Math.min(1,Math.max(0,rpm||0))));
  if(revs.getAttribute('stroke-dashoffset')!==offset)revs.setAttribute('stroke-dashoffset',offset);
  hudText('last-time',laps.last?`Última: ${formatTime(laps.last)}`:'Primera vuelta pendiente');
  if(timeAttackEventId){
    hudText('best-time',formatTime(best));
    raceHUD.update({splits:timeAttackSplits,reference:comparison,drive,circuit,laps,
      trackpad:preferences.touchMode==='trackpad',playing:state==='running'});
    const referenceLabel={bronze:'Guía de bronce',personal:'Tu récord',rival:'Rival'}[comparison?.kind];
    const copy=testingWithAI?'Prueba IA · Sin récords':referenceLabel?`${referenceLabel}  ${formatTime(comparison.time)}`:'Primera vuelta';
    $('ghost-status').hidden=false;
    if($('ghost-status').textContent!==copy){
      $('ghost-status').textContent=copy;
      $('ghost-status').title=comparison?.kind==='bronze'?'Guía simulada al ritmo de bronce':copy;
    }
  }else if(ghostChallenge){
    $('ghost-status').hidden=false;
    hudText('ghost-status',ghostChallenge.status);
    $('ghost-status').title=ghostChallenge.guide?'Tiempo de la vuelta guía':'Tu referencia para esta vuelta';
  }else if(circuit.config.pointToPoint){
    const left=Math.round((1-scoringProgress(drive))*circuit.length);
    $('ghost-status').hidden=false;
    const notice=freeStage?.notice(laps.elapsed);
    hudText('ghost-status',notice||(left>0?'Meta a '+left+' m · '+(ghostLap?'◇ '+formatTime(ghostLap.duration):'Alt. '+Math.max(0,Math.round(drive.y))+' m'):'Meta'));
    $('ghost-status').title=notice||'Distancia a meta y altitud';
    raceHUD.guide({drive,circuit,laps:race?race.player.tracker:laps,trackpad:preferences.touchMode==='trackpad',playing:state==='running'});
  }else if(race){
    $('ghost-status').hidden=false;
    hudText('ghost-status','Vuelta '+$('lap-number').textContent);
    $('ghost-status').title='Vuelta actual';
    raceHUD.guide({drive,circuit,laps:race.player.tracker,trackpad:preferences.touchMode==='trackpad',playing:state==='running'});
  }else{
    $('ghost-status').hidden=false;
    raceHUD.guide({drive,circuit,laps,trackpad:preferences.touchMode==='trackpad',playing:state==='running'});
    hudText('ghost-status',dailyRun?'Reto mundial · Vuelta '+laps.lap+'/3':testingWithAI?'PRUEBA IA · SIN RÉCORDS':ghostLap?`◇ TU FANTASMA · ${formatTime(ghostLap.duration)}`:'Primera vuelta');
    $('ghost-status').title=dailyRun?'Cuenta la mejor vuelta válida de las tres':testingWithAI?'La IA conduce esta prueba sin guardar récords ni fantasmas.':ghostLap?(ghostRecords.saveAvailable?'Tu mejor vuelta guardada en este navegador.':'Fantasma disponible durante esta sesión; no se ha podido guardar.'):'Tu primera vuelta completa creará el fantasma automáticamente.';
  }
  const wrongWay=race?race.player.tracker.wrongWay:laps.wrongWay;
  const status=$('driving-status');status.classList.toggle('warning',wrongWay||drive.impact>.15);
  status.classList.toggle('braking',drive.braking&&drive.grounded);
  hudText('drive-mode-label',testingWithAI?'IA':drive.reversing?'R':drive.braking?'FRENO':drive.transmission.electric?'EV':`A${drive.transmission.gear}`);
  const underpass=circuit.layout?.crossings.some(c=>drive.y<c.upperY-3&&Math.hypot(drive.x-c.x,drive.z-c.z)<circuit.config.width*.9);
  hudText('status-text',drive.reversing?'MARCHA ATRÁS':wrongWay?'SENTIDO CONTRARIO':!drive.grounded?'EN EL AIRE':drive.braking?'FRENANDO':drive.impact>.15?'ABRE LA TRAZADA':underpass?'PASO INFERIOR':drive.slip>.3?'DERRAPANDO':drive.y>4?'TRAMO ELEVADO':`${SURFACES[surface].name.toUpperCase()} · EN PISTA`);
}
function drawMap(pose=drive.interpolated(1)){
  if(!preferences.showMinimap)return;
  const ghost=!race&&['countdown','running','paused'].includes(state)&&sampleGhost(ghostLap,ghostChallenge?playbackTime(ghostLap,laps.time):laps.time);
  paintDrivingMap($('minimap'),mapRoute,pose,world,race?.rivals,ghost);
}

function setupInput(){
  window.addEventListener('keydown',e=>{
    if(perfPanel&&document.getElementById('perf-report')?.open)return;
    if(film?.foreground){
      if(e.code==='Escape'){e.preventDefault();film.stop();}
      else if(e.code==='KeyC'&&!e.repeat){e.preventDefault();film.toggleFlight();}
      else if(e.code==='Space'&&!e.repeat&&e.target!==film.cameraButton){e.preventDefault();film.toggle();}
      else if(e.code==='Tab'){
        e.preventDefault();
        const controls=[...film.panel.querySelectorAll('button:not([hidden])')];
        controls[(controls.indexOf(document.activeElement)+1)%controls.length]?.focus();
      }
      return;
    }
    if(pilotDialog||garageLoading&&document.querySelector('dialog.delivery-studio[open]'))return;
    if(celebration.visible){if(e.code==='Escape'){e.preventDefault();celebration.close();}return;}
    if(styledSelectOpen())return;
    if(environmentPanel?.open&&e.code!=='Tab'){
      if(e.code==='Escape'){e.preventDefault();environmentPanel.close();}
      return;
    }
    if(preferencesOpen){
      if(e.code==='Escape'){e.preventDefault();closePreferences();}
      if(e.code==='Tab'){const items=[...$('preferences-content').querySelectorAll('button:not(:disabled),select,input:not(:disabled),summary')].filter(el=>el.getClientRects().length&&!el.closest('[inert]')),first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
      return;
    }
    if(fullGarage()){
      if(e.code==='Escape'){e.preventDefault();if(shop?.editing)shop.back();else closeGarage();return;}
      if(e.code==='Tab'){
        const root=$('garage-content');
        const items=[...root.querySelectorAll('button:not(:disabled),input,select,summary')].filter(el=>el.getClientRects().length&&!el.closest('[inert]')),first=items[0],last=items.at(-1);
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }
      if(!shop?.editing&&!['INPUT','SELECT'].includes(document.activeElement?.tagName)&&['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();inspectVehicle(shop?.neighbor(e.code==='ArrowRight'?1:-1));}
      return;
    }
    if(setupOpen){
      if(e.code==='Escape'){e.preventDefault();backSetup();return;}
      if(e.code==='Tab'){
        const items=[...$('club-setup').querySelectorAll('button:not(:disabled),select:not(:disabled),summary,[tabindex="0"]')].filter(el=>el.getClientRects().length&&!el.closest('[inert]')),first=items[0],last=items.at(-1);
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }
      return;
    }
    if(state==='finished'){
      if(timeAttackEventId&&e.code==='KeyR'&&!e.repeat){e.preventDefault();reset();return;}
      if(e.code==='Escape'){e.preventDefault();if(activeReport?.details)resultDetails(false);else leaveDrive();}
      if(e.code==='Tab'){const items=[...$('result-content').querySelectorAll('button:not(:disabled),[tabindex="0"]')],first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
      return;
    }
    if(state==='paused'&&e.code==='Tab'&&menuRoot()===$('pause-overlay')){
      const items=[...$('pause-overlay').querySelectorAll('button:not(:disabled),summary,input:not(:disabled)')].filter(el=>el.getClientRects().length),first=items[0],last=items.at(-1);
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      return;
    }
    if(workbench?.visible){
      if(workbench.handleKey(e))return;
      if(e.code==='Tab'){const buttons=[...$('track-kit-content').querySelectorAll('button:not(:disabled),select:not(:disabled),input:not(:disabled):not([hidden]),summary,canvas')].filter(el=>el.getClientRects().length),first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
      return;
    }
    if(['INPUT','SELECT','TEXTAREA','SUMMARY'].includes(document.activeElement?.tagName))return;
    if(state==='hub'||state==='loading')return;
    if(['ArrowLeft','ArrowRight','ArrowDown','Space','KeyA','KeyD','KeyS','KeyC','KeyR','Escape','Enter'].includes(e.code)){
      if(['Enter','Space'].includes(e.code)&&document.activeElement?.tagName==='BUTTON')return;
      e.preventDefault();if(!e.repeat){if(e.code==='KeyC')toggleCamera();if(e.code==='KeyR')reset();if(e.code==='Space'||e.code==='Escape')pause();if(e.code==='Enter')start();}keys.add(e.code);
    }
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  const blur=()=>{foregroundLaunch.interrupt();competition?.cancel();keys.clear();clearPointers();if(state==='running'||state==='countdown')setState('paused');};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();else refreshCompetitionPanels();});
  const background=()=>{audio.setHidden(true);blur();};
  window.addEventListener('pagehide',background);document.addEventListener('pause',background);
  const foreground=()=>{audio.setHidden(document.hidden);if(!document.hidden)refreshCompetitionPanels();};
  window.addEventListener('pageshow',foreground);document.addEventListener('resume',foreground);
  rallyRescue=bindRallyRescue(window,()=>state==='running'&&!testPilot?drive?.rally:null);
  touchControls=bindTouchSteering($('touch-steering'),pointers,()=>state==='running'||state==='countdown',()=>preferences);
  // Sample short taps after the shared input handler, even between frames.
  for(const type of ['pointerdown','pointermove','pointerup'])$('touch-steering').addEventListener(type,checkLesson);
  mouseControls=bindMouseDriving($('game'),pointers,()=>state==='running');
  window.addEventListener('resize',()=>{
    clearPointers();applyGraphics();
    if(state==='hub'&&journeyView==='pass')positionPass($('playground-hub').querySelector('.pass-road'));
  });
  $('start-btn').addEventListener('click',start);$('camera-btn').addEventListener('click',toggleCamera);$('hub-btn').addEventListener('click',leaveDrive);$('intro-back').addEventListener('click',leaveDrive);
  $('end-session-btn').addEventListener('click',()=>{
    if(state!=='paused'||resultsSettling)return;
    if(timeAttackEventId||developerRun)leaveDrive();
    else showHub();
  });
  $('intro-race-btn').addEventListener('click',()=>{playgroundOptions.mode='race';savePlayground(storage,playgroundOptions);showHub();});
  for(const id of['reset-btn','restart-pause-btn'])$(id).addEventListener('click',()=>reset());$('pause-btn').addEventListener('click',pause);$('resume-btn').addEventListener('click',resumeDrive);
  $('preferences-btn').addEventListener('click',openPreferences);$('pause-preferences-btn').addEventListener('click',()=>{preferencesTab='game';openPreferences();});
  $('preferences-overlay').addEventListener('toggle',e=>{
    if(!preferencesOpen||!e.target.matches('[data-third-party-licenses]')||!$('preferences-content').contains(e.target))return;
    thirdPartyNotices.open=e.target.open;if(e.target.open)void loadThirdPartyNotices();
  },true);
  $('preferences-overlay').addEventListener('click',e=>{
    if(e.target.closest('[data-licenses-retry]')){void loadThirdPartyNotices();return;}
    if(e.target===$('preferences-overlay')||e.target.closest('[data-preferences-close]')){closePreferences();return;}
    // The body also carries data-touch-mode for HUD styling. Delegate only
    // to real buttons inside this panel, never to a matching ancestor.
    const button=e.target.closest('button');
    const host=$('preferences-content');
    if(!button||!host.contains(button))return;
    if(button.dataset.cheat&&testAccess()&&state==='hub'&&testSession&&!testingWithAI){
      const action=button.dataset.cheat;
      try{
        if(action==='leave'&&developerProfile){location.replace(location.pathname);return;}
        if(action==='leave'){endTest(testSession);location.reload();return;}
        if(!storage?.testMode){
          const copy=JSON.parse(JSON.stringify(league.state));
          applyCheat(copy,action);
          beginTest(storage,testSession,driverSaveKey,copy);
          testSession.setItem('prl.cheats.v1/open','1');
          location.reload();return;
        }
        league.transaction(s=>applyCheat(s,action));
        refreshPlayground();paintPreferences();
        mountMetaBars($('preferences-overlay'));
        $('preferences-save-status').textContent='Aplicado en la copia de prueba.';
      }catch{$('preferences-save-status').textContent='No se pudo guardar la prueba en esta pestaña.';}
      return;
    }
    if(button.hasAttribute('data-edit-team')&&state==='hub'){
      preferencesSetupReturn=null;closePreferences();openDriverProfile(true);return;
    }
    if(button.hasAttribute('data-sound-toggle')){toggleSound();return;}
    const {preferencesTab:tab,graphicsPreset:preset,touchMode:mode}=button.dataset;
    if(tab){
      preferencesTab=tab;paintPreferences();host.querySelector('.preferences-body').scrollTop=0;
      host.querySelector('[data-preferences-tab][aria-pressed=true]').focus({preventScroll:true});
    }else if(preset){
      changePreferences(selectGraphicsPreset(preferences,preset));
      host.querySelector('[data-graphics-preset][aria-pressed=true]').focus({preventScroll:true});
    }else if(mode){
      changePreferences({...preferences,touchMode:mode});
      host.querySelector('button[data-touch-mode][aria-pressed=true]').focus({preventScroll:true});
    }
  });
  $('preferences-overlay').addEventListener('change',e=>{
    const key=e.target.dataset.preference;if(!key)return;
    const value=['samples','sensitivity','targetFPS'].includes(key)?Number(e.target.value):typeof preferences[key]==='boolean'?e.target.value==='true':e.target.value;
    const next={...preferences,[key]:value};
    if(key==='statsDetailed'&&value)next.showStats=true;
    if(key==='showStats'&&!value)next.statsDetailed=false;
    changePreferences(next);
  });
  $('playground-hub').addEventListener('click',async e=>{
    const round=e.target.closest('[data-round-track]');
    if(round){previewRound(round);return;}
    const practice=e.target.closest('[data-practice]');
    if(practice&&state==='hub'&&leaguePage==='time-attack'&&journeyView==='free'&&!raceLaunching){
      const {practice:action,value}=practice.dataset;
      if(action!=='start'){changePractice(action,value);return;}
      const trial=practiceTrial(freeMenu,playgroundOptions.camera);
      if(!trial){toast('No se puede entrenar en este circuito.');return;}
      practice.disabled=true;practice.textContent='Preparando pista…';
      await launchPlayground(true,trial);return;
    }
    const gridButton=e.target.closest('[data-open-grid]');
    if(gridButton){inspectGrid(gridButton.dataset.openGrid);return;}
    const welcomeButton=e.target.closest('[data-welcome]');
    if(welcomeButton){await handleWelcome(welcomeButton.dataset.welcome);return;}
    if(e.target.closest('[data-lab]')){
      const {xp,credits,gems,owned,levels,components,cards,equipment,validFinishes,opened,ledger}=league.state;
      const snapshot={xp,credits,gems,owned,levels,components,cards,equipment,validFinishes,opened,
        ledger:ledger.slice(-50).map(({type,credits,balanceAfter})=>({type,credits,balanceAfter}))};
      try{sessionStorage.setItem('prl.lab.snapshot',JSON.stringify(snapshot));}catch{toast('Lab sin copia de partida');}
      window.open('./economy.html#partida','_blank');
      return;
    }
    const toggle=e.target.closest('#dev-profiler');
    if(toggle){
      if(world.flat){toast('La telemetría requiere WebGL 2.');return;}
      telemetry=!telemetry;
      toggle.setAttribute('aria-checked',String(telemetry));
      return;
    }
    if(e.target.closest('[data-dev-cheats]')){openCheats();return;}
    const carControl=e.target.closest('#dev-car,[data-dev-pick],[data-dev-back],[data-dev-shop]');
    if(carControl&&state==='hub'&&journeyView==='developer'&&!raceLaunching&&!garageLoading){
      if(carControl.id==='dev-car')openDeveloperCollection();
      else if(carControl.dataset.devShop)await openGarage(carControl.dataset.devShop,'developer');
      else closeDeveloperCollection(carControl.dataset.devPick);
      return;
    }
    const route=e.target.closest('[data-dev-track],[data-dev-race],[data-dev-ghost]');
    if(route&&state==='hub'&&journeyView==='developer'&&!raceLaunching){
      developerCar=$('dev-car').value;developerField=Number($('dev-field').value);
      const card=route.closest('[data-dev-study]');
      const id=route.dataset.devRace||route.dataset.devTrack||route.dataset.devGhost;
      const options=card?devStudies[id]={
        art:card.querySelector('[data-study-art]')?.value,width:card.querySelector('[data-study-width]').value
      }:{};
      const trial=route.dataset.devRace?developerRace(id,developerCar,developerField,route.hasAttribute('data-qualify'),options):
        developerPractice(id,route.dataset.sector,developerCar,{...options,ghostMode:route.hasAttribute('data-dev-ghost')});
      if(!trial){toast('No se ha podido preparar el tramo.');return;}
      trial.settings.vehicle=developerVehicle(devWorkshop,trial.settings.vehicle);
      developerDifficulty=$('dev-level').value;
      developerGrid(trial.settings,developerDifficulty);
      const menu=route.closest('.dev-menu');
      menu.setAttribute('aria-busy','true');
      menu.querySelector('[role=status]').textContent='Preparando pista…';
      await launchPlayground(true,trial);return;
    }
    const weekButton=e.target.closest('[data-week-action]');
    if(weekButton){await runWeekAction(weekButton.dataset.weekAction);return;}
    if(e.target.closest('[data-pilot-go]')){await runRecommended();return;}
    const motor=e.target.closest('[data-motor-target],[data-motor-detail],[data-free-drive]');
    if(motor){await motorAction(motor);return;}
    if(e.target.closest('[data-pilot-today]')){openToday();return;}
    const trophy=e.target.closest('[data-claim-trophy]')?.dataset.claimTrophy;
    if(trophy){await economyAction(()=>league.claimTrophy(trophy));return;}
    const mission=e.target.closest('[data-daily-race]');
    if(mission){
      if(economyBusy||raceLaunching||mission.disabled)return;
      economyBusy=true;
      try{
        testSetup=quickBriefing=false;
        invitedRace=eventPreparation=workshopLoaner=null;
        leagueAttempt=await league.execute(()=>league.begin('quick',workshopCar(),{mission:mission.dataset.dailyRace}));
        await launchPlayground();
      }catch(error){toast(error.message);}
      finally{
        economyBusy=false;
        if(state==='hub'){leagueAttempt=null;refreshPlayground();}
      }
      return;
    }
    const link=e.target.closest('[data-shop-link]');
    if(link){await openGarage(workshopCar(),'hub',link.dataset.shopLink);return;}
    if(e.target.closest('[data-pass-center]')){
      positionPass($('playground-form').querySelector('.pass-road'));
      return;
    }
    if(e.target.closest('[data-pass-preview]')){openPilot(turboPreview(league),{kind:'turbo'});return;}
    const offer=e.target.closest('[data-market-id]');
    if(offer){
      const {marketId,revision,day}=offer.dataset;
      await economyAction(()=>buyMarket(league,marketId,+revision,+day));
      return;
    }
    const item=e.target.closest('[data-pass-claim],[data-pass-all],[data-buy-pack],[data-mission-pack]');
    if(item){
      if(economyBusy||item.disabled)return;
      economyBusy=true;
      const d=item.dataset,form=$('playground-form'),offset=form.scrollTop;
      try{
        if(d.buyPack||d.missionPack){
          const receipt=await league.execute(()=>d.missionPack?league.claimMissions(+d.missionPack,+d.batch):openCardPack(league,d.buyPack,+d.revision));
          if(!testingWithAI&&!storage?.testMode)window.prlBeta?.events?.track('pack_open');
          if(form.isConnected){
            refreshPlayground();
            await playOpening(receipt,d.buyPack||'small',league,{
              hub:$('playground-hub'),audio,holdFoilRenderer,
              showGarage:()=>{navigateJourney('garage');}
            });
          }
          return;
        }
        const all=item.hasAttribute('data-pass-all'),prior=league.state;
        const r=await league.execute(()=>all?collectSeason(league,+d.season):collect(league,+d.passClaim,+d.season));
        if(!testingWithAI&&!storage?.testMode)for(const _ of r.packs||[])window.prlBeta?.events?.track('pack_open');
        if(form.isConnected&&r.gift)await presentDelivery(VEHICLES.find(v=>v.id===r.gift),r,prior);
        if(form.isConnected){
          refreshPlayground();
          const pass=$('playground-form');
          pass.scrollTop=offset;
          const source=pass.querySelector(all?'[data-pass-all]':'[data-pass-claim="'+d.passClaim+'"]');
          // A single pack uses its own opening. Bulk claims keep one summary
          // so collecting the full track does not force several modals in a row.
          const pack=!all&&r.packs?.length===1&&cardPacks.find(p=>p.name===r.packs[0]);
          if(pack){
            await playOpening({...r,pack:pack.name},pack.id,league,{
              hub:$('playground-hub'),audio,holdFoilRenderer,showGarage:()=>{}
            });
            source?.focus({preventScroll:true});
          }else showSeasonReceipt(r,pass,source);
        }
      }catch(error){toast(error.message);}finally{economyBusy=false;}
      return;
    }
    const journeyDestination=e.target.closest('[data-journey-nav]')?.dataset.journeyNav;
    if(journeyDestination){navigateJourney(journeyDestination==='tracks'&&e.target.closest('[data-journey-navigation]')?'trials':journeyDestination,e.target.closest('[data-journey-nav]'));return;}
    const timeAttackLaunch=e.target.closest('[data-time-attack-launch]')?.dataset.timeAttackLaunch;
    if(timeAttackLaunch){if(state==='hub'&&leaguePage==='time-attack')void launchTimeAttack(timeAttackLaunch);return;}
    const typeButton=e.target.closest('[data-pit-type]');
    if(typeButton){
      filterOwned(typeButton.closest('.pit-grid'),typeButton.dataset.pitType);
      return;
    }
    const fold=e.target.closest('[data-pit-fold]');
    if(fold){
      const closed=fold.getAttribute('aria-expanded')==='true';
      garageView.set(fold.dataset.pitFold,closed);
      fold.setAttribute('aria-expanded',String(!closed));
      $(fold.getAttribute('aria-controls')).hidden=closed;
      return;
    }
    const star=e.target.closest('[data-pit-favorite]');
    if(star){
      const id=star.dataset.pitFavorite,hub=$('playground-hub');
      const grid=star.closest('.pit-grid').id;
      const active=hub.querySelector('[data-pit-type][aria-pressed=true]')?.dataset.pitType;
      const top=star.getBoundingClientRect().top,pos=hub.scrollTop;
      const persisted=favorites.toggle(id);
      if(favorites.saved.has(id))garageView.set('Favoritos',false);
      refreshPlayground();
      if(active)filterOwned($('garage-Mis-coches'),active);
      // Updating a star is not a new page entrance.
      hub.querySelector('.pit-garage').style.animation='none';
      const selector='[data-pit-favorite="'+id+'"]';
      const original=$(grid)?.querySelector(selector);
      // The shortcut shelf can grow above the tapped card. Keep it under the finger.
      if(original)hub.scrollTop+=original.getBoundingClientRect().top-top;
      else hub.scrollTop=pos;
      if(e.detail===0){
        const next=original||hub.querySelector(selector);
        const focus=next?.closest('[hidden]')?next.closest('.pit-group').querySelector('.pit-fold'):next;
        focus?.focus({preventScroll:true});
        focus?.scrollIntoView({block:'nearest'});
      }
      toast((favorites.saved.has(id)?'Añadido a favoritos':'Quitado de favoritos')+(persisted?'':' · Solo esta sesión'),false);
      return;
    }
    const metric=e.target.closest('[data-ranking-metric]')?.dataset.rankingMetric;if(metric){rankingMetric=metric;refreshPlayground();$('playground-hub').querySelector('[data-ranking-metric][aria-pressed=true]')?.focus({preventScroll:true});return;}
    if(e.target.closest('[data-replay-starter]')){await showStarterDelivery(true);return;}
    if(e.target.closest('[data-reset-progress]')){openProgressPrompt(true);return;}
    const edit=e.target.closest('[data-edit-driver]');
    if(edit){editDriverName(edit.getAttribute('aria-expanded')!=='true');return;}
    if(e.target.closest('[data-cancel-driver]')){editDriverName(false);return;}
    if(e.target.closest('[data-open-driver]')){openDriverProfile(!!e.target.closest('[data-current-team]'));return;}
    if(e.target.closest('[data-section-back]')){leaveSection();return;}
    const page=e.target.closest('[data-league-page]')?.dataset.leaguePage;
    if(page){
      if(page==='time-attack'){navigateJourney('career');return;}
      if(page==='collection'){navigateJourney('garage');return;}
      if(!['home','cups','tournaments','chrono','profile','license','rankings'].includes(page)||state==='loading')return;
      rememberSection(page,e.target.closest('[data-league-page]'));
      if(page==='license'){
        const trigger=e.target.closest('[data-league-page]');
        roadId=trigger.dataset.licenseTarget||null;
      }
      if(raceLaunching){vehicleLoadRequest++;raceLaunching=false;}
      competition?.cancel();competitionView='local';journeyView='career';leaguePage=page;leagueSelection=null;leagueMessage='';refreshPlayground();$('playground-hub').scrollTop=0;
      return;
    }
    if(e.target.closest('[data-league-back]')){leaveLeagueDetail();return;}
    const unlock=e.target.closest('[data-economy-unlock]')?.dataset.economyUnlock;if(unlock){economyAction(()=>league.unlock(unlock));return;}
    const upgrade=e.target.closest('[data-economy-upgrade]')?.dataset.economyUpgrade;if(upgrade){dismissPilot();await openGarage(upgrade,'hub','next');return;}
    const carDetail=e.target.closest('[data-league-car]')?.dataset.leagueCar;if(carDetail){openGarage(carDetail,'hub');return;}
    if(e.target.closest('[data-economy-export]')){const url=URL.createObjectURL(new Blob([league.export()],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='prl-progreso-ligas-ia.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
    const event=e.target.closest('[data-league-event]')?.dataset.leagueEvent;
    if(event){if(leaguePage==='license')roadId=event;rememberLeagueOrigin(`[data-league-event="${event}"]`);leagueSelection=event;leagueMessage='';refreshPlayground();$('playground-hub').scrollTop=0;return;}
    const enroll=e.target.closest('[data-league-enroll]');
    if(enroll){await enrollFromPreview(enroll);return;}
    const launch=e.target.closest('[data-league-launch]')?.dataset.leagueLaunch;if(launch){prepareLeague(launch);return;}
    if(e.target.closest('[data-custom-race]')){prepareGrid({mode:'custom'});return;}
    const quick=e.target.closest('[data-league-quick]');
    if(quick){
      prepareQuick();
      if(quick.dataset.earnCards)$('club-setup').dataset.earnCards=quick.dataset.earnCards;
      return;
    }
    const practiceLink=e.target.closest('[data-league-practice]');
    if(practiceLink){
      const track=practiceLink.dataset.leaguePractice;
      if(track)freeMenu=practiceMenu(workshopCar(),track,storage);
      navigateJourney('free');return;
    }
    const retire=e.target.closest('[data-league-retire]');
    if(retire){
      const id=retire.dataset.leagueRetire,entry=entryFor(league,id);
      if(!entry||economyBusy)return;
      const paid=entry.paid?(entry.entryPaid??league.event(id).fee):0;
      const warning=paid?'Perderás la entrada de '+paid+' CR.':'Perderás el avance de esta prueba.';
      if(confirm('¿Retirarte de '+league.event(id).name+'? '+warning+' Cierra la ficha para continuar más tarde.')){
        await economyAction(()=>{
          league.retire(id,Number(retire.dataset.revision));
          leagueSelection=null;leagueMessage='Participación cancelada.';
        });
      }
      return;
    }
    const action=e.target.closest('[data-play-action]')?.dataset.playAction;
    if(action==='garage')openGarage();if(action==='kit'&&!world.flat)openKit();if(action==='preferences')openPreferences();
    if(action==='tracks')showSetup('circuit');if(action==='close-setup')closeSetup();
    if(e.target.closest('[data-setup-back]'))backSetup();
    const step=e.target.closest('[data-setup-go]');if(step&&!step.disabled&&!eventPreparation&&!quickBriefing)showSetup(step.dataset.setupGo);
    if(e.target.closest('[data-setup-next]')){const next=SETUP_STEPS[SETUP_STEPS.indexOf(setupStep)+1];if(next)showSetup(next);else if(eventPreparation)launchLeague(eventPreparation.id,eventPreparation.revision,playgroundOptions.vehicleId);else{
      launchPlayground();
    }}
    if(e.target.closest('[data-picker-back]')){backSetup();return;}
    if(e.target.closest('[data-change-car]')){
      $('club-setup').classList.add('choosing-car');
      $('club-setup').querySelector('[data-picker-back]').setAttribute('aria-label','Volver a la parrilla sin cambiar coche');
      $('race-car-grid').querySelector('[aria-pressed=true]')?.focus();
      return;
    }
    const car=e.target.closest('[data-race-car]');if(car)chooseRaceCar(car.dataset.raceCar);
    if(e.target.closest('[data-race-facts]'))showRaceFacts();
    if(e.target.closest('[data-race-close-facts]'))closeRaceFacts();
    if(e.target===$('club-setup'))closeSetup();
  });
  $('playground-hub').addEventListener('change',async e=>{
    if(e.target.id==='dev-level'){developerDifficulty=e.target.value;return;}
    if(e.target.id==='dev-field'){developerField=Number(e.target.value);return;}
    if(e.target.hasAttribute('data-grid-tyres')){
      const picker=e.target,id=picker.dataset.gridTyres,setup=$('club-setup'),event=eventPreparation;
      if(!setupOpen||raceLaunching||economyBusy||id!==playgroundOptions.vehicleId||!setup.contains(picker))return;
      const startButton=setup.querySelector('[data-setup-next]'),disabled=startButton.disabled;
      economyBusy=true;picker.disabled=true;startButton.disabled=true;
      try{
        await refitTyres(league,id,Number(picker.value));
        if(event&&event===eventPreparation)event.revision=league.state.revision;
        world.vehicleDirty=true;
      }catch(error){toast(error.message);}
      finally{
        economyBusy=false;
        if(setup.isConnected)startButton.disabled=disabled;
        if(picker.isConnected)updateCarChoice(setup,id,league);
      }
      return;
    }
    if(e.target.hasAttribute('data-ranking-track')){rankingTrack=e.target.value;refreshPlayground();return;}
    if(e.target.hasAttribute('data-economy-animations')){economyAction(()=>league.setAnimations(e.target.value==='true'));return;}
    const key=e.target.dataset.playground;if(!key)return;
    const value=['width','count','laps'].includes(key)&&e.target.value!=='original'?Number(e.target.value):e.target.value;
    Object.assign(playgroundOptions,normalizePlayground({...playgroundOptions,[key]:value},setupCourses()));
    if(key==='camera')cameraChosen=true;
    if(key==='trackId'&&resolvePlayground(playgroundOptions,setupCourses()).error)playgroundOptions.width='original';
    savePlayground(storage,playgroundOptions);refreshPlayground();$('playground-hub').querySelector(`[data-playground="${key}"]`)?.focus();
  });
  $('playground-hub').addEventListener('keydown',e=>{
    if(e.key==='Escape'&&e.target.closest('[data-league-name]')){
      e.preventDefault();e.stopPropagation();editDriverName(false);
    }
  });
  $('playground-hub').addEventListener('submit',e=>{e.preventDefault();if(e.target.matches('[data-league-name]')){const name=new FormData(e.target).get('driver');economyAction(()=>{league.rename(name);leagueMessage='Nombre guardado.';});}else showSetup('circuit');});
  $('result-overlay').addEventListener('click',e=>{
    const swatch=e.target.closest('[data-equip-finish]');
    if(swatch&&timeAttackEventId&&state==='finished'&&!raceLaunching){
      const chosen=selectedPaint(readJourney().journey,swatch.dataset.equipFinish);
      if(chosen.id!==swatch.dataset.equipFinish)return;
      paintId=chosen.id;paintSaved=savePaint(storage,paintId);
      restorePaint?.();restorePaint=applyRacingPaint(world.vehicleModel,chosen);
      for(const button of $('result-overlay').querySelectorAll('[data-equip-finish]')){
        const active=button===swatch;
        button.setAttribute('aria-pressed',String(active));
        button.querySelector('span').textContent=active?(paintSaved?'Equipada':'Esta sesión'):'Equipar';
      }
      return;
    }
    const timeAttackAction=e.target.closest('[data-time-attack-result]')?.dataset.timeAttackResult;
    if(timeAttackEventId&&timeAttackAction){
      if(state!=='finished'||raceLaunching)return;
      if(timeAttackAction==='retry')reset();
      else if(timeAttackAction==='next')continueTimeAttackJourney();
      else if(timeAttackAction==='tracks')navigateJourney('tracks');
      else if(timeAttackAction==='home')navigateJourney(timeAttackAction);
      return;
    }
    if(!activeReport)return;
    const tab=e.target.closest('[data-results-tab]')?.dataset.resultsTab,metric=e.target.closest('[data-results-metric]')?.dataset.resultsMetric;
    if(['times','ranking','field'].includes(tab)){activeReport.tab=tab;showResultPanel(`[data-results-tab="${tab}"]`);}
    if(['lap','total'].includes(metric)){activeReport.metric=metric;showResultPanel(`[data-results-metric="${metric}"]`);}
    if(e.target.closest('[data-results-reload]')){calculateRanking(activeReport);showResultPanel('[data-results-tab="ranking"]');}
    const action=e.target.closest('[data-result]')?.dataset.result;
    if(action==='details'||action==='summary'){resultDetails(action==='details');return;}
    if(action==='toggle'&&film?.mode==='backdrop'){
      film.toggle();
      const b=e.target.closest('[data-result]');
      b.setAttribute('aria-pressed',String(film.paused));
      b.setAttribute('aria-label',(film.paused?'Reanudar':'Pausar')+' repetición');
      return;
    }
    if(action==='replay'&&film&&activeReport.complete){
      film.play('replay');
      const toggle=$('result-content').querySelector('[data-result=toggle]');
      toggle?.setAttribute('aria-pressed','false');toggle?.setAttribute('aria-label','Pausar repetición');
      return;
    }
    if(action==='hub'){
      if(developerRun){leaveDrive();return;}
      showHub();
    }
    if(action==='retry')reset();
  });
}

function resetAfterStageExit(){
  world.cameraReady=false;world.resetDrivingEffects(true);tapSteering.reset();
  haptics.reset({edgeHitId:drive.edgeHitId});
  audio.ui('notify');
}

function frame(now){
  if(document.hidden){perfPanel?.probe.pause();lastFrame=now;requestAnimationFrame(frame);return;}
  // Sample the browser before the menu's own 30 Hz throttle. Racing,
  // previews and loading work must never teach the scaler a slower target.
  if(state==='hub'&&!garage?.visible&&!workbench?.visible&&!raceLaunching&&!garageLoading&&!kitLoading)
    resolution.observeIdleFrame(now,performance.now()-now);
  if(!film?.mode&&!['running','countdown'].includes(state)&&!workbench?.visible&&now-lastFrame<1000/(garage?.visible?60:30)){requestAnimationFrame(frame);return;}
  const cpuStart=performance.now(),rawDt=(now-lastFrame)/1000,dt=Math.min(rawDt,.25);lastFrame=now;
  const probe=state==='running'&&developerRun?perfPanel?.probe:null;
  probe?.beginFrame(now,resolution.effectiveFPS);
  pollGamepad(now,dt);
  if(lesson)checkLesson();
  else if(state==='countdown'){
    const previous=countdown;
    countdown-=dt;
    const step=Math.max(0,Math.ceil(countdown));
    if(ghostChallenge&&ghostLap&&previous>6){
      const pulse=s=>Math.floor((ghostChallenge.duration-s-2.65)/.335);
      const note=pulse(countdown);
      if(note>=0&&note<8&&note!==pulse(previous))audio.ghostPulse(note);
    }
    if(step<=3&&step!==Math.ceil(previous))audio.countdown(step);
    $('countdown').textContent=step>0&&step<=3?String(step):'';
    if(countdown<=0){
      setState('running');
      if(!timeAttackEventId&&!race&&!drive.rally)toast(matchMedia('(pointer:coarse),(max-width:760px),(max-width:1000px) and (max-height:500px)').matches?'¡A rodar!':'¡A rodar! ← → para girar',false);
    }
  }
  if(state==='running'){
    const input=inputDevice==='gamepad'&&gamepadState?{steer:gamepadState.steer,brake:gamepadState.brake>.05?gamepadState.brake:0,throttle:gamepadState.throttle}:readDrivingInput(keys,pointers),steps=simulationClock.advance(dt);
    for(let i=0;i<steps;i++){
      const drivingInput=testPilot?testPilot.input(FIXED_STEP,drive,{race,surface:settings.surface,weather:settings.weather,pace:settings.pace}):input;
      const digital=!testPilot&&inputDevice!=='gamepad'&&!pointers.has('mouse')&&
        (preferences.touchMode==='buttons'||!pointers.size);
      const steered=tapSteering.step(drivingInput,FIXED_STEP,digital);
      if(race){
        const previous=race.player.tracker.lapTimes.length,done=race.step(FIXED_STEP,steered,settings.surface,settings.weather,settings.pace);
        raceDust.step(drive,FIXED_STEP,settings);
        if(drive.rally?.respawn)resetAfterStageExit();
        film?.capture(race.elapsed,drive,done);
        updateHaptics(drivingInput.brake);
        const completed=race.player.tracker.lapTimes.length>previous;
        recordGhost(race.elapsed,completed?race.player.tracker.lapStartedAt:null);
        if(completed&&!developerRun)resultRecords.recordLap(timingContext,race.player.tracker.lapTimes.at(-1));
        if(done){finish(race.player.finishTime);break;}
      }
      else{
        const appliedInput=timeAttackAttempt?timeAttackAttempt.input(steered):steered;
        drive.step(FIXED_STEP,appliedInput.steer,settings.surface,settings.weather,settings.pace,appliedInput.brake,appliedInput.throttle??1);
        raceDust.step(drive,FIXED_STEP,settings);
        updateHaptics(appliedInput.brake);
        if(drive.rally?.respawn)resetAfterStageExit();
        else if(drive.respawned){laps.rewind(drive.road.progress);toast('No has alcanzado la recepción · Reintenta el salto con más velocidad');}
        const progress=scoringProgress(drive);
        const lap=freeStage?freeStage.step(laps,FIXED_STEP,progress,drive):laps.step(FIXED_STEP,progress);
        film?.capture(laps.elapsed,drive,lap!=null);
        if(dailyRun)checkDailyProgress(progress,lap);
        timeAttackAttempt?.observe({elapsed:laps.elapsed,respawned:drive.respawned,recoveries:drive.recoveries});
        const crossed=timeAttackSplits?.step(laps.elapsed,drive.road.progress,{completedTime:lap,respawned:drive.respawned});
        if(crossed&&!crossed.finished)audio.sector(crossed.sectorDelta);
        const recorded=recordGhost(laps.elapsed,lap?laps.lapStartedAt:null);
        if(lap&&ghostChallenge){
          ghostChallenge.cross(lap,recorded);
          ghostLap=ghostChallenge.reference;
        }
        if(lap){finish(lap);if(state!=='running')break;}
      }
    }
  }
  probe?.mark('Física e IA');
  if(toastTime>0){toastTime-=dt;if(toastTime<=0)$('toast').classList.add('hidden');}
  uiTimer+=dt;if(uiTimer>1/20){if(['running','countdown'].includes(state)){updateHUD();}updatePreferencesReadout();uiTimer=0;}
  probe?.mark('HUD y mapa');
  const enteringGhost=film?.ghostGrid&&state==='countdown'&&ghostLap&&countdown>3.86&&countdown<6.05;
  if(!film?.foreground&&!enteringGhost)updateAudio(state==='running');
  probe?.mark('Audio');
  if(workbench?.visible)workbench.update(dt);
  else if(garage?.visible)garage.update(dt);
  // The opaque hub hides #game. Keep menu input/audio alive without drawing
  // the hidden circuit; visible garage/editor previews keep their own updates.
  else if(state!=='hub') {
    const rawPose=drive.interpolated(state==='running'||state==='paused'?simulationClock.alpha:1);
    let renderDrive=film?.frame(dt,rawPose,state==='countdown'&&!lesson?countdown:0,
      state==='running'||state==='paused'?(race?.elapsed??laps.elapsed):undefined)??rawPose;
    const rolling=state==='running'||!!film?.mode&&!film.paused;
    if(film?.foreground)updateAudio(rolling,renderDrive);
    const elapsedGhost=state==='running'||state==='paused'?Math.max(0,laps.time-FIXED_STEP*(1-simulationClock.alpha)):0;
    const ghostTime=ghostChallenge?playbackTime(ghostLap,elapsedGhost):elapsedGhost;
    updateDrivingLine?.(renderDrive.progress);
    dailyRun?.ghosts?.update(elapsedGhost,['running','paused'].includes(state));
    world.ghost?.update(ghostLap,ghostTime,['countdown','running','paused'].includes(state));
    if(film?.ghostGrid)renderDrive=film.ghostGrid.render(renderDrive,
      state==='countdown'?countdown:0,laps.lap===1,ghostTime,film.reduced);
    if(enteringGhost)updateAudio(true,renderDrive);
    // Resizing clears the WebGL drawing buffer. Draw the race at the new size in this same frame.
    const ratio=state==='running'?resolution.sample(rawDt):resolution.ratio;
    if(Math.abs(world.renderer.getPixelRatio()-ratio)>.01)world.renderer.setPixelRatio(ratio);
    if(rolling||environmentPanel?.open||circuit.config.nord||circuit.config.mallorca)
      sceneLook?.tick(rolling||environmentPanel?.open?film?.delta??dt:0,renderDrive);
    probe?.mark('Entorno y cámara');
    world.update(film?.delta??dt,renderDrive,settings.camera,rolling,state!=='paused',state==='running'||state==='paused'?simulationClock.alpha:1,probe);
    if((state==='running'||state==='countdown')&&!film?.foreground)drawMap(rawPose);
    film?.ghostGrid?.mark(state==='running',renderDrive,elapsedGhost>ghostTime);
  }
  if(probe){
    probe.endFrame(Math.round((drive.road?.progress??0)*circuit.length));
    perfPanel?.paint(now);
  }
  if(state==='running')performanceStats.sample(rawDt,performance.now()-cpuStart,workbench?.visible?workbench.renderer:garage?.visible?garage.renderer:world.renderer);
  requestAnimationFrame(frame);
}
async function init(){
  try{
    setupInput();applyHUDPreferences();updateTouchGuide();
    try{world=new World($('game'),graphicsPolicy(preferences,devicePixelRatio));}
    catch(error){
      if(!/creating WebGL context|WebGL2 is not supported/i.test(error.message))throw error;
      world=new CanvasTimeTrial($('game'));
    }
    applyGraphics();
    if(!world.flat){
      if(directPractice||linkedRace)await Promise.all([prepareTelemetry(),prepareStudy(developerRun)]);
      if(linkedRace)await Promise.all([prepareRivalDetail(),...[...new Set(raceGridVehicles(settings.vehicle,settings.raceRules))].map(v=>preloadVehicles(v))]);
      await world.loadCar(settings.vehicle);
      sceneLook=new EnvironmentLook(world,storage);
      world.cameraProfiles=loadCameraProfiles(storage);
      environmentPanel=mountEnvironmentPanel($('pause-overlay'),sceneLook,toast,{
        read:()=>({id:settings.camera,profiles:world.cameraProfiles}),
        preview:({id,profiles})=>{settings.camera=id;world.cameraProfiles=profiles;},
        apply:({id,profiles})=>{
          selectCamera(id);
          if(!saveCameraProfiles(storage,profiles))toast('Ajustes de cámara aplicados solo en esta sesión');
        }
      });
      $('environment-btn').hidden=false;
      $('environment-btn').onclick=()=>{if(state==='paused')environmentPanel.show();};
    }
    if(demoLap){
      // Optional pace laps recorded on this course. Never write the guide as a PB.
      try{
        const data=await fetch(new URL('../studio/eventos/vuelta-oasis.json',import.meta.url)).then(r=>r.json());
        if(validGhost(data.record)&&validGhost(data.flying))ghostGuide=data;
      }catch{ /* A missing guide just means a normal first lap. */ }
    }
    makeSession(true,linkedPractice&&!initialPlayground.error?launchParams.get('sector'):null);startButton.disabled=false;
    $('loading-status').textContent=innerWidth<=760?'Mitad inferior izquierda / derecha · Ambas: freno':'← → / A D girar · Ambas: frenar · R reintentar';
    refreshPlayground();
    if(!(linkedPractice||linkedRace)||initialPlayground.error)setState('hub');
    if(!testingWithAI&&!storage?.testMode&&!tour)globalThis.prlBeta?.daily?.bind(launchDailyRun,()=>league.state.credits,claimDailyPrizes,openDailyGarage);
    brandUI.setReady();globalThis.prlLoading?.ready();
    if(tour&&tour.canStart()&&state==='ready')start();
    lastFrame=performance.now();requestAnimationFrame(frame);
    if(!tour&&window.prlBeta?.startTutorial&&showingWelcome()&&league.state.welcome.version===3&&league.state.welcome.step==='duel'){
      window.prlBeta.startTutorial=false;
      brandUI.dismiss();
      await handleWelcome('play');
    }
    const entry=portalEntry;
    const destinations={perfil:'profile',libre:'free',carrera:'career',garaje:'garage',pass:'pass',inicio:'career',diarias:'daily',tienda:'store',developer:'developer'};
    if(storage?.testMode&&testSession.getItem('prl.cheats.v1/open')){
      testSession.removeItem('prl.cheats.v1/open');
      openCheats();
    }else if(entry==='cheats'&&state==='hub')openCheats();
    else if(entry==='pruebas'&&state==='hub'){
      testSetup=true;Object.assign(playgroundOptions,{carCategory:'any',mode:'race'});showSetup('car');
    }else if(Object.hasOwn(destinations,entry)&&!showingWelcome())navigateJourney(destinations[entry]);
    if(entry==='circuitos'){
      if(world.flat)toast('El editor de circuitos necesita WebGL 2.');
      else await openKit();
    }
  }catch(error){globalThis.prlLoading?.ready();brandUI.dismiss();console.error(error);$('fatal-error').classList.remove('hidden');$('error-message').textContent=`No se ha podido preparar la carrera. ${error.message}`;}
}
requestAnimationFrame(init);
