import test from 'node:test';
import assert from 'node:assert/strict';
import { VEHICLES,TRACKS } from '../src/game-catalog.js';
import { Career,CAREER_KEY } from '../src/career.js';
import { DEFAULT_PLAYGROUND,PLAYGROUND_KEY,loadPlayground,savePlayground,normalizePlayground,resolvePlayground,playgroundTracks } from '../src/playground.js';
import { renderPlayground } from '../src/playground-ui.js';
import { renderGarageDetail } from '../src/vehicle-collection-ui.js';
import { kitConfig,KIT_PRESETS } from '../src/track-pieces.js';
import { COMMUNITY_TRACKS } from '../src/community-tracks.js';
import { availableEligibleVehicles } from '../src/vehicle-regulations.js';
const memory=()=>{const values=new Map();return {values,getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};};
test('Basic and Grass persist and toggle scenery without modifying the original circuit',async()=>{
  const {activeCircuitDressing}=await import('../src/circuit-dressing.js');
  const storage=memory(),base=kitConfig(KIT_PRESETS[0].pieces,'Theme test','theme-test'),tracks=[base];
  const original=structuredClone(base),options={...DEFAULT_PLAYGROUND,trackId:base.id,theme:'grass'};
  const grass=resolvePlayground(options,tracks).settings.track;
  assert.equal(grass.environmentTheme,'grass');assert.equal(grass.biome,'meadow');
  assert.ok(activeCircuitDressing({config:grass}));
  assert.equal(resolvePlayground(options,tracks).settings.track.circuitDressing,grass.circuitDressing);
  const saved={...base,circuitDressing:grass.circuitDressing};
  assert.equal(resolvePlayground(options,[saved]).settings.track.circuitDressing,saved.circuitDressing);
  const basic=resolvePlayground({...options,theme:'basic'},[saved]).settings.track;
  assert.equal(basic.environmentTheme,'basic');assert.equal(basic.circuitDressing,undefined);
  assert.ok(saved.circuitDressing);assert.deepEqual(base,original);
  const wider=resolvePlayground({...options,width:14},tracks).settings.track;
  assert.ok(activeCircuitDressing({config:wider}));assert.notEqual(wider.circuitDressing.sourceKey,grass.circuitDressing.sourceKey);
  savePlayground(storage,{...DEFAULT_PLAYGROUND,theme:'grass'});assert.equal(loadPlayground(storage).theme,'grass');
  const html=renderPlayground(options,tracks);assert.match(html,/data-playground="theme"/);assert.match(html,/>Basic<\/option>/);assert.match(html,/value="grass" selected/);
});

test('every car can be selected and driven in testing without changing saved championship progression',()=>{
  const storage=memory(),career=new Career(storage);assert.deepEqual(career.unlocked,['coda']);
  for(const vehicle of VEHICLES){
    const result=resolvePlayground({...DEFAULT_PLAYGROUND,vehicleId:vehicle.id});assert.equal(result.settings.vehicle,vehicle);assert.equal(result.settings.mode,'practice');
    const html=renderGarageDetail(null,vehicle.id,'overview',undefined,{testing:true});
    assert.ok(html.includes(`data-pilot="${vehicle.id}"`));assert.ok(!html.includes(' disabled'));assert.ok(!html.includes(vehicle.unlock));
  }
  assert.equal(storage.getItem(CAREER_KEY),null);assert.deepEqual(career.unlocked,['coda']);
});
test('changing cars preserves all driving and race choices',()=>{
  const options={...DEFAULT_PLAYGROUND,mode:'race',surface:'ice',weather:'rain',pace:'calm',camera:'chase',theme:'tokyo',width:14,difficulty:'expert',count:8,laps:5,interaction:'contact'};
  const before=resolvePlayground(options),after=resolvePlayground({...options,vehicleId:'velo'});
  assert.deepEqual(before.settings.track,after.settings.track);
  for(const key of ['mode','surface','weather','pace','camera'])assert.equal(before.settings[key],after.settings[key]);
  assert.deepEqual(before.settings.raceRules,after.settings.raceRules);assert.equal(after.settings.track.biome,'workshop');
});
test('all presets and a custom assembly are available together without duplicating a current track',()=>{
  const tracks=playgroundTracks();
  const stages=tracks.filter(t=>t.saharaRoute);
  assert.deepEqual(stages.map(t=>t.id),['sahara-palmeral','sahara-macizo','sahara-cumbre']);
  const winter=tracks.filter(t=>t.nord||t.nordLoop);
  assert.deepEqual(winter.map(t=>t.id),['norway-cascade','norway-eight','norway-sunrise']);
  const forests=tracks.filter(t=>t.sweden);
  assert.deepEqual(forests.map(t=>t.id),['sweden-skog','sweden-mill']);
  const japan=tracks.filter(t=>t.japan);
  assert.deepEqual(japan.map(t=>t.id),['fuji-lake','fuji-pass','fuji-train']);
  const mallorca=tracks.filter(t=>t.mallorca);
  assert.deepEqual(mallorca.map(t=>t.id),['mallorca-palma','mallorca-tramuntana','mallorca-formentor']);
  const iceland=tracks.filter(t=>t.iceland);
  assert.deepEqual(iceland.map(t=>t.id),['iceland-arenas','iceland-valle','iceland-lava','iceland-aurora']);
  const brasil=tracks.filter(t=>t.brasil);
  assert.deepEqual(brasil.map(t=>t.id),['brasil-costa','brasil-quedas','brasil-lama']);
  assert.equal(tracks.length,mallorca.length+iceland.length+brasil.length+japan.length+forests.length+TRACKS.length+KIT_PRESETS.length+COMMUNITY_TRACKS.length+stages.length+winter.length);
  for(const stage of [...stages,...winter,...forests,...japan,...brasil,...iceland,...mallorca])assert.equal(playgroundTracks(stage).length,tracks.length);
  const custom=kitConfig(KIT_PRESETS[0].pieces,'Mi test','custom-test');assert.equal(playgroundTracks(custom).at(-1).id,custom.id);
  assert.equal(playgroundTracks(TRACKS[0]).length,tracks.length);
  const prepared=resolvePlayground({...DEFAULT_PLAYGROUND,trackId:custom.id},playgroundTracks(custom));assert.equal(prepared.settings.track.id,custom.id);
});
test('preferences survive reload independently of career data and invalid input falls back safely',()=>{
  const storage=memory(),careerData='preserved';storage.setItem(CAREER_KEY,careerData);
  const options={...DEFAULT_PLAYGROUND,vehicleId:'velo',surface:'gravel',weather:'snow',mode:'race'};
  assert.equal(savePlayground(storage,options),true);assert.deepEqual(loadPlayground(storage),options);assert.equal(storage.getItem(CAREER_KEY),careerData);
  storage.setItem(PLAYGROUND_KEY,'invalid');assert.deepEqual(loadPlayground(storage),DEFAULT_PLAYGROUND);
  assert.deepEqual(normalizePlayground({vehicleId:'bad',weather:'bad',mode:'career',count:100}),DEFAULT_PLAYGROUND);
  assert.equal(savePlayground({setItem(){throw Error();}},options),false);
});
test('the start screen exposes the complete test setup and no championship gates',()=>{
  const html=renderPlayground({...DEFAULT_PLAYGROUND,mode:'race'},playgroundTracks());
  for(const key of ['trackId','surface','weather','width','pace','camera','count','laps','difficulty','interaction'])assert.ok(html.includes(`data-playground="${key}"`));
  assert.ok(html.includes(`${availableEligibleVehicles(VEHICLES).length} coches disponibles`));assert.ok(!html.includes('data-event='));assert.ok(!html.includes('desbloque'));
  assert.equal(resolvePlayground({...DEFAULT_PLAYGROUND,trackId:TRACKS[2].id,width:16}).error!==null,true);
});
test('the home screen enters ordered preparation and leaves the session mode to rules',()=>{
  const html=renderPlayground(DEFAULT_PLAYGROUND,playgroundTracks());
  assert.ok(html.includes('home-studio'));assert.ok(html.includes('>Jugar '));
  assert.ok(!html.includes('data-play-mode='));assert.ok(html.includes('data-playground="mode"'));
  assert.ok(html.includes('data-play-action="tracks"'));assert.ok(html.includes('data-play-action="garage"'));
});

test('legacy visual themes fall back to basic while circuit theme choices remain available',()=>{
 const storage=memory();storage.setItem(PLAYGROUND_KEY,JSON.stringify({version:1,options:{...DEFAULT_PLAYGROUND,theme:'tokyo',weather:'rain',vehicleId:'velo',count:8,mode:'race'}}));
 const options=loadPlayground(storage),resolved=resolvePlayground(options);
 assert.equal(options.theme,'basic');assert.equal(resolved.settings.track.environmentTheme,'basic');assert.equal(resolved.settings.track.biome,'workshop');
 assert.equal(options.weather,'rain');assert.equal(options.vehicleId,'velo');assert.equal(options.count,8);assert.equal(options.mode,'race');
 const html=renderPlayground(options,playgroundTracks());assert.ok(html.includes('data-playground="theme"'));assert.ok(!html.includes('data-play-action="environment"'));assert.ok(html.includes('data-play-action="preferences"'));
});

test('all camera views survive saving, loading and launching a session',async()=>{
  const {CAMERA_VIEWS,nextCameraMode}=await import('../src/camera-views.js'),storage=memory(),tracks=playgroundTracks();
  assert.deepEqual(CAMERA_VIEWS.map(v=>v.id),['chase-high','chase-center','helicopter','chase-rally']);
  let mode='chase-high';
  for(const view of CAMERA_VIEWS){
    assert.equal(mode,view.id);
    const options={...DEFAULT_PLAYGROUND,camera:mode};savePlayground(storage,options);
    assert.equal(loadPlayground(storage).camera,mode);assert.equal(resolvePlayground(options).settings.camera,mode);
    assert.ok(renderPlayground(options,tracks).includes(view.label));mode=nextCameraMode(mode);
  }
  assert.equal(mode,'chase-high');
  for(const camera of ['topdown','topdown-1.2','topdown-1.4','chase','unknown'])
    assert.equal(normalizePlayground({camera}).camera,'chase-high');
});

test('camera profiles migrate legacy zoom and persist independently',async()=>{
  const {CAMERA_VIEWS,loadCameraProfiles,saveCameraProfiles}=await import('../src/camera-views.js');
  const storage=memory();
  storage.setItem('prl.camera.zoom.v1',JSON.stringify({'chase-center':114,helicopter:0}));
  const values=loadCameraProfiles(storage);
  assert.equal(values['chase-center'].zoom,114);
  assert.equal(values.helicopter.zoom,100);
  CAMERA_VIEWS.forEach(({id},i)=>Object.assign(values[id],{height:110+i,distance:85+i,tilt:i-1,fov:i?53+i:null}));
  assert.equal(saveCameraProfiles(storage,values),true);
  assert.deepEqual(loadCameraProfiles(storage),values);
});

test('bad camera data falls back per field and storage failures are recoverable',async()=>{
  const {loadCameraProfiles,saveCameraProfiles}=await import('../src/camera-views.js');
  const storage=memory(),defaults=loadCameraProfiles(null);
  assert.equal(saveCameraProfiles(null,defaults),false);
  assert.deepEqual(loadCameraProfiles({getItem:()=>'{'}),defaults);
  saveCameraProfiles(storage,{helicopter:{height:-2,distance:125,zoom:'98',tilt:55,fov:200},other:{}});
  defaults.helicopter.distance=125;
  assert.deepEqual(loadCameraProfiles(storage),defaults);
});
