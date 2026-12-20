import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_PREFERENCES,loadPreferences,savePreferences,normalizePreferences,graphicsPolicy,selectGraphicsPreset} from '../src/preferences.js';
import {AdaptiveResolution} from '../src/performance.js';
import {EnvironmentSystem} from '../src/environment-system.js';
import {renderPreferences} from '../src/preferences-ui.js';
import {Group,InstancedMesh,IcosahedronGeometry,CylinderGeometry,MeshStandardMaterial} from 'three';
import {polishScenery} from '../src/scenery-polish.js';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};};
test('graphics and touch preferences persist independently and reject corrupt choices',()=>{
 const storage=memory(),p={...DEFAULT_PREFERENCES,resolution:'native',touchMode:'trackpad',sensitivity:.7};assert.equal(savePreferences(storage,p),true);assert.deepEqual(loadPreferences(storage),p);
 assert.deepEqual(normalizePreferences({resolution:'broken',samples:100,touchMode:'bad',sensitivity:NaN}),DEFAULT_PREFERENCES);
 assert.deepEqual(loadPreferences({getItem(){throw Error();}}),DEFAULT_PREFERENCES);assert.equal(savePreferences({setItem(){throw Error();}},p),false);
});
test('haptics defaults preserve older preferences and only accept strict booleans',()=>{
 assert.equal(DEFAULT_PREFERENCES.hapticsEnabled,true);
 assert.equal(normalizePreferences({hapticsEnabled:false}).hapticsEnabled,false);
 assert.equal(normalizePreferences({hapticsEnabled:true}).hapticsEnabled,true);
 for(const value of ['false','true',0,1,null,undefined,[],{},new Boolean(false)])assert.equal(normalizePreferences({hapticsEnabled:value}).hapticsEnabled,true);
 for(const version of [1,2,3,4]){
  const storage=memory();storage.setItem('roadrushers.preferences.v1',JSON.stringify({version,options:{touchMode:'trackpad',sensitivity:.7}}));
  const p=loadPreferences(storage);assert.equal(p.hapticsEnabled,true);assert.equal(p.touchMode,'trackpad');assert.equal(p.sensitivity,.7);
 }
});
test('disabling haptics persists in version 4 and survives graphics preset changes',()=>{
 const storage=memory(),p={...DEFAULT_PREFERENCES,hapticsEnabled:false,touchMode:'trackpad',musicVolume:.3};
 assert.equal(savePreferences(storage,p),true);
 const saved=JSON.parse(storage.getItem('roadrushers.preferences.v1'));
 assert.equal(saved.version,4);assert.equal(saved.options.hapticsEnabled,false);assert.deepEqual(loadPreferences(storage),p);
 for(const id of ['performance','balanced','high'])assert.equal(selectGraphicsPreset(loadPreferences(storage),id).hapticsEnabled,false);
 assert.equal(savePreferences(storage,{...loadPreferences(storage),hapticsEnabled:true}),true);assert.equal(loadPreferences(storage).hapticsEnabled,true);
});
test('native and fixed resolutions never drop silently under sustained GPU load',()=>{
 for(const resolution of ['native','2','1.5','1']){const policy=graphicsPolicy({...DEFAULT_PREFERENCES,resolution},3),scaler=new AdaptiveResolution(3,policy),initial=scaler.ratio;for(let i=0;i<5000;i++)scaler.sample(1/15);assert.equal(scaler.ratio,initial);assert.equal(policy.minimum,policy.maximum);}
 assert.equal(graphicsPolicy({...DEFAULT_PREFERENCES,resolution:'native'},3).maximum,3);assert.equal(graphicsPolicy({...DEFAULT_PREFERENCES,resolution:'2'},1).maximum,1);
});
test('balanced starts at 2× with MSAA and retains 1.5× on dense screens under sustained load',()=>{
 const scaler=new AdaptiveResolution(3,graphicsPolicy(DEFAULT_PREFERENCES,3));assert.equal(scaler.ratio,2);
 assert.equal(scaler.targetFPS,60);assert.equal(DEFAULT_PREFERENCES.samples,2);
 for(let i=0;i<5000;i++)scaler.sample(1/20);
 assert.equal(scaler.ratio,1.5);
 const p=selectGraphicsPreset({...DEFAULT_PREFERENCES,touchMode:'trackpad'},'high');assert.equal(p.touchMode,'trackpad');assert.equal(p.samples,4);assert.equal(graphicsPolicy(p,3).maximum,3);assert.equal(graphicsPolicy(p,3).minimum,2);
 const eco=selectGraphicsPreset(p,'performance');assert.equal(graphicsPolicy(eco,3).minimum,1);assert.equal(graphicsPolicy(eco,3).shadowSize,1024);assert.equal(eco.effects,true);
});
test('MSAA changes respect hardware limits and release the previous render targets',()=>{
 let disposed=0;const targets=[{samples:2,dispose(){disposed++;}},{samples:2,dispose(){disposed++;}}],system={renderer:{capabilities:{maxSamples:4}},grade:{enabled:true},composer:{renderTarget1:targets[0],renderTarget2:targets[1]}};
 EnvironmentSystem.prototype.setGraphics.call(system,{samples:8,postProcessing:true});assert.equal(disposed,2);assert.equal(targets[0].samples,4);
 EnvironmentSystem.prototype.setGraphics.call(system,{samples:4,postProcessing:false});assert.equal(disposed,2);assert.equal(system.postProcessing,false);assert.equal(system.grade.enabled,false);assert.equal(targets[0].samples,4);
});
test('legacy tree fallback meshes stay hidden and old rock masses gain smooth detailed geometry',()=>{
 const g=new Group(),tree=new InstancedMesh(new IcosahedronGeometry(1,0),new MeshStandardMaterial(),1),rock=new InstancedMesh(tree.geometry,new MeshStandardMaterial(),3),round=new InstancedMesh(new CylinderGeometry(1,1,1,8),new MeshStandardMaterial(),1);
 tree.userData.assetFallback='broadleaf';g.add(tree,rock,round);polishScenery(g);assert.equal(tree.visible,false);assert.equal(rock.count,3);assert.ok(rock.geometry.attributes.position.count>tree.geometry.attributes.position.count);assert.equal(round.geometry.parameters.radialSegments,20);assert.ok(rock.geometry.attributes.position.array.every(Number.isFinite));
 const geometry=rock.geometry;polishScenery(g);assert.equal(rock.geometry,geometry);
 const geometries=new Set(),materials=new Set();g.traverse(n=>{if(n.geometry)geometries.add(n.geometry);if(n.material)materials.add(n.material);});geometries.forEach(v=>v.dispose());materials.forEach(v=>v.dispose());
});
test('settings disclose adaptive resolution and both ways of braking',()=>{
 assert.ok(renderPreferences(DEFAULT_PREFERENCES).includes('Nativa · Máxima nitidez'));assert.ok(renderPreferences(DEFAULT_PREFERENCES).includes('Las resoluciones fijas se mantienen'));
 assert.ok(renderPreferences({...DEFAULT_PREFERENCES,touchMode:'trackpad'},'controls').includes('Segundo dedo: freno progresivo'));assert.ok(renderPreferences(DEFAULT_PREFERENCES,'controls').includes('Ambas para frenar'));
});

test('legacy scenery preferences migrate to the balanced profile without losing touch controls',()=>{
 const storage=memory();storage.setItem('roadrushers.preferences.v1',JSON.stringify({version:1,options:{quality:'high',samples:4,shadows:'high',touchMode:'trackpad',sensitivity:.7}}));
 const p=loadPreferences(storage);assert.equal(p.quality,'balanced');assert.equal(p.targetFPS,60);assert.equal(p.samples,2);assert.equal(p.touchMode,'trackpad');assert.equal(p.sensitivity,.7);
});
test('a 60 Hz cap never costs detail, even when the user requests 120 fps',()=>{
 const high=new AdaptiveResolution(3,graphicsPolicy({...DEFAULT_PREFERENCES,targetFPS:120},3));
 for(const hz of [60,120,59.94])for(let i=0;i<1800;i++)high.sample(1/hz);
 assert.equal(high.ratio,2);
 assert.equal(graphicsPolicy(DEFAULT_PREFERENCES,1).maximum,1);
 assert.match(renderPreferences(DEFAULT_PREFERENCES),/Equilibrado<small>Recomendado/);
});
test('migrate only the old automatic default and preserve explicit settings on later saves',()=>{
 const storage=memory(),options={...DEFAULT_PREFERENCES,quality:'performance',targetFPS:120,samples:0,touchMode:'trackpad',masterVolume:.3};
 const read=patch=>{
   storage.setItem('roadrushers.preferences.v1',JSON.stringify({version:3,options:{...options,...patch}}));
   return loadPreferences(storage);
 };
 assert.deepEqual(read({}),{...DEFAULT_PREFERENCES,touchMode:'trackpad',masterVolume:.3});
 for(const custom of [{resolution:'native'},{resolution:'1'},{shadows:'off'},{samples:4},{targetFPS:60}]){
   assert.deepEqual(read(custom),{...options,...custom});
 }
 savePreferences(storage,options);
 assert.deepEqual(loadPreferences(storage),options);
});
test('120 fps scaling responds to an 80 fps bottleneck that a 60 fps target would tolerate',()=>{
 const highRefresh=new AdaptiveResolution(3,graphicsPolicy({...DEFAULT_PREFERENCES,targetFPS:120},3)),standard=new AdaptiveResolution(3,graphicsPolicy({...DEFAULT_PREFERENCES,targetFPS:60},3));
 for(let i=0;i<500;i++){highRefresh.sample(1/80);standard.sample(1/80);}
 assert.ok(highRefresh.ratio<2);assert.equal(standard.ratio,2);
 const fixed=new AdaptiveResolution(3,graphicsPolicy({...DEFAULT_PREFERENCES,resolution:'native'},3));for(let i=0;i<1000;i++)fixed.sample(1/80);assert.equal(fixed.ratio,3);
});
test('options group display and sound, controls and performance without environment customization',()=>{
 const game=renderPreferences(DEFAULT_PREFERENCES,'game'),graphics=renderPreferences(DEFAULT_PREFERENCES);
 assert.ok(game.includes('data-sound-toggle'));assert.ok(game.includes('data-preference="showMinimap"'));assert.ok(game.includes('data-preference="showSpeed"'));
 assert.ok(graphics.includes('data-preference="targetFPS"'));assert.ok(graphics.includes('data-preference="showStats"'));assert.ok(!graphics.includes('Detalle del entorno'));assert.ok(graphics.includes('data-preference="shadows"'));
});
test('game options label the haptics selector and expose its saved on or off state',()=>{
 for(const hapticsEnabled of [true,false]){
  const game=renderPreferences({...DEFAULT_PREFERENCES,hapticsEnabled},'game');
  const selector=game.match(/<label class="preference-field">Vibración<select data-preference="hapticsEnabled">([\s\S]*?)<\/select><\/label>/);
  assert.ok(selector,'Vibración must be an implicit accessible label for its select');
  assert.match(selector[1],new RegExp(`<option value="${hapticsEnabled}" selected>`));
  assert.equal((selector[1].match(/ selected/g)||[]).length,1);
  assert.ok(game.includes('Avisos táctiles en dispositivos compatibles.'));
 }
});

test('new players get effects and soft shadows without debug counters, legacy preferences migrate',()=>{
 for(const version of [null,2]){
  const storage=memory();if(version)storage.setItem('roadrushers.preferences.v1',JSON.stringify({version,options:{...DEFAULT_PREFERENCES,effects:false,showStats:false,touchMode:'trackpad'}}));
  const p=loadPreferences(storage);assert.equal(p.effects,true);assert.equal(p.showStats,version===2);assert.equal(p.statsDetailed,false);assert.equal(p.shadows,'medium');
  if(version)assert.equal(p.touchMode,'trackpad');
 }
 for(const id of ['performance','balanced','high']){const p=selectGraphicsPreset(DEFAULT_PREFERENCES,id);assert.equal(p.effects,true);assert.ok(graphicsPolicy(p,3).shadowSize>=1024);}
 const storage=memory(),custom={...DEFAULT_PREFERENCES,effects:false,showStats:false,shadows:'off'};savePreferences(storage,custom);assert.deepEqual(loadPreferences(storage),custom);
});

test('team customization is offered only in the hub settings, not mid-race',()=>{
  assert.match(renderPreferences(DEFAULT_PREFERENCES,'game',{allowTeam:true}),/data-edit-team>Personalizar escudería/);
  assert.doesNotMatch(renderPreferences(DEFAULT_PREFERENCES,'game'),/data-edit-team/);
  assert.doesNotMatch(renderPreferences(DEFAULT_PREFERENCES,'controls',{allowTeam:true}),/data-edit-team/);
});
test('direct starts keep a stable 60 Hz window but still respond to overload',()=>{
  const quality=new AdaptiveResolution(3,graphicsPolicy({...DEFAULT_PREFERENCES,targetFPS:120},3));
  for(let i=0;i<800;i++)quality.sample(1/59.94);
  assert.equal(quality.ratio,quality.maximum);
  for(let i=0;i<300;i++)quality.sample(1/42);
  assert.ok(quality.ratio<quality.maximum);
});

test('global motion blur persists across presets and can return to track values',()=>{
  const storage=memory();
  assert.equal(loadPreferences(storage).motionBlur,null);
  for(const motionBlur of [0,125,180,null]){
    savePreferences(storage,selectGraphicsPreset({...DEFAULT_PREFERENCES,motionBlur},'performance'));
    assert.equal(loadPreferences(storage).motionBlur,motionBlur);
  }
  assert.equal(normalizePreferences({motionBlur:999}).motionBlur,180);
  assert.equal(normalizePreferences({motionBlur:'0'}).motionBlur,null);
});
test('graphics always shows the blur control, with a repair only for user settings',()=>{
  const html=(p,device)=>renderPreferences({...DEFAULT_PREFERENCES,...p},'graphics',{device});
  assert.match(html({}),/Gráficos/);
  for(const p of [{samples:0},{effects:false},{effects:false,samples:0}]){
    const panel=html(p);
    assert.match(panel,/id="motion-strength"[^>]*disabled/);
    assert.match(panel,/data-enable-motion/);
    assert.doesNotMatch(panel,/Ajustes avanzados/);
  }
  for(const device of [{reduced:true},{flat:true},{maxSamples:0}]){
    const panel=html({},device);
    assert.match(panel,/id="motion-strength"[^>]*disabled/);
    assert.doesNotMatch(panel,/data-enable-motion/);
  }
  assert.match(html({motionBlur:0}),/data-inherit-motion/);
});
