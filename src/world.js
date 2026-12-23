import {SceneryPackets,supportsPackets} from './scenery-packets.js';
import { RallyInteraction } from './rally-interaction.js';
import { stageType } from './rally-stage.js';
import { createRallyDamage } from './rally-car-damage.js';
import { rallyRoadMaterial,updateRoadLight } from './rally-road.js';
import { rallyLocation,setRallyLight } from './rally-landscape.js';
import { activeCircuitDressing } from './circuit-dressing.js';
import { buildCircuitDressing,circuitAsphaltMaterial } from './circuit-dressing-view.js';
import { placeWreck } from './rally-roll.js';
import { waterPose } from './rally-water.js';
import { animateVehicle } from './vehicle-pose.js';
import {driverUniform} from './team-liveries.js';
import { VehicleContacts } from './tyre-contact.js';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SURFACES, VEHICLES } from './game-catalog.js';
import { buildVehicle, preloadVehicles } from './vehicles.js';
import { CameraRig,applyCameraProfile } from './camera.js';
import { DriftEffects } from './drift-effects.js';
import { BrakeEffects } from './brake-effects.js';
import { DrivingLights } from './drive-light.js';
import { roadRibbon as ribbon,trackStructures,trackCurbs } from './road-geometry.js';
import { RivalPackets } from './rival-packets.js';
import { RivalFleet } from './rival-fleet.js';
import { GhostView } from './ghost-view.js';
import { basicFloor,disposeSceneGroup } from './basic-scene.js';
import { RivalNameTags } from './race-identifiers.js';
import { VehicleShadow,fitVenueShadow } from './vehicle-shadow.js';
import { GameplayRenderer } from './gameplay-renderer.js';
import { maskVehicle } from './gameplay-motion.js';
import { LocalOcclusion,markPlayerOccluder } from './local-occlusion.js';

const temp = new THREE.Object3D();
const mat = (color, options = {}) => new THREE.MeshStandardMaterial({ color, roughness: 1, ...options });

// The backdrop is attached after World.build. Only a completed venue with
// real garages loads the crew. Its animated rigs live outside the frozen
// static backdrop, and an old asynchronous load cannot follow a track change.
function watchPitBays(world,circuit){
  const environment=world.environment;
  function onVenue({child}){
    const bays=child.userData.pitBays;
    if(!bays?.length)return;
    environment.removeEventListener('childadded',onVenue);
    world.pitLaneReady=import('./pit-lane.js').then(({createPitLane})=>{
      if(world.environment!==environment||child.parent!==environment)return;
      const lane=createPitLane(circuit,child);
      if(!lane)return;
      world.pitLane=lane;
      environment.add(lane.root);
    }).catch(error=>console.warn('No se pudo preparar el equipo de boxes.',error));
  }
  environment.addEventListener('childadded',onVenue);
}

// The Badlands R race model uses the player's actual tyre and rim design.
export class World {
  constructor(container,policy) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(policy.maximum);
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = false;
    this.renderer.shadowMap.type=THREE.PCFShadowMap;
    // One local shadow map, refreshed at a bounded rate independently of rendering.
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.domElement.setAttribute('aria-label', 'Circuito de carreras 3D');
    container.appendChild(this.renderer.domElement);
    this.viewport=new THREE.Vector2();
    this.rivalNames=new RivalNameTags(container);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 700);
    this.skyRim=new THREE.Color();
    this.hemisphere=new THREE.HemisphereLight(0xe2f5ff, 0x768254, 2.6);this.scene.add(this.hemisphere);
    this.sun = new THREE.DirectionalLight(0xffe3b2, 3.1);
    this.sun.position.set(-65, 100, 45);
    this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:230});
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.bias=-.00015;this.sun.shadow.normalBias=.035;this.sun.shadow.intensity=.65;
    this.shadowElapsed=0;this.shadowReady=false;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    this.scene.background=new THREE.Color('#8faaa1');
    this.renderPipeline=new GameplayRenderer(this.renderer,this.scene,this.camera);
    this.occlusion=new LocalOcclusion();this.renderPipeline.setOcclusion(this.occlusion);
    this.effectsEnabled=false;
    this.setGraphics(policy);
    this.tyreContact=new VehicleContacts(this.scene);
    this.car = new THREE.Group();
    this.scene.add(this.car);
    this.wheels = [];
    this.cameraReady = false;
    this.cameraRig = new CameraRig();
    this.brakeEffects = new BrakeEffects(this.scene);
    this.drivingLights = new DrivingLights(this.scene);
    window.addEventListener('resize', () => {
      this.renderer.setSize(innerWidth, innerHeight);
      this.camera.aspect = innerWidth / innerHeight;
      this.camera.updateProjectionMatrix();
    });
  }

  async loadCar(vehicle = VEHICLES[0]) {
    await preloadVehicles(vehicle);
    this.setVehicle(vehicle);
  }

  setVehicle(vehicle) {
    if (this.vehicleId === vehicle.id && !vehicle.prototype && !this.vehicleDirty) {
      const worn=this.vehicleModel?.driverRig?.uniform;
      if(!worn)return;
      const next=driverUniform(this.vehicleModel.serviceCar);
      if(worn.paint===next.paint&&worn.accent===next.accent&&worn.foil===next.foil)return;
    }
    this.vehicleDirty=false;
    const showPilot=new URLSearchParams(globalThis.location?.search).get('piloto')!=='0';
    const model = buildVehicle(vehicle,{showPilot});
    if(model.assetOwnership==='shared-cache'){
      if(!this.vehicleEnvironment){
        const studio=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(this.renderer);
        this.vehicleEnvironment=pmrem.fromScene(studio,.05);studio.dispose();pmrem.dispose();
        this.scene.userData.vehicleEnvironment=this.vehicleEnvironment.texture;
      }
      model.group.traverse(o=>{if(o.isMesh&&o.material.userData.vehicleAtlas)o.material.envMap=this.vehicleEnvironment.texture;});
    }
    if (this.body) {
      this.body.removeFromParent();
      if(this.vehicleModel?.dispose)this.vehicleModel.dispose();
      else {
      const geometries = new Set(), materials = new Set();
      this.body.traverse(node => { if(node.geometry)geometries.add(node.geometry);if(node.material)materials.add(node.material); });
      geometries.forEach(g => g.dispose());materials.forEach(m => {m.map?.dispose();m.dispose();});
      }
    }
    this.trackStrike=null;
    this.vehicleModel = model;
    if(model.serviceCar?.skyRim&&this.skyRim)model.serviceCar.skyRim.value=this.skyRim;
    this.body = model.group; this.wheels = model.wheels; this.frontWheels = model.frontWheels;
    this.vehicleId = vehicle.id; this.car.add(this.body);
    this.body.traverse(node=>{if(node.isMesh)node.castShadow=!node.isSkinnedMesh&&!node.parent?.userData.driverInterior&&!(Array.isArray(node.material)?node.material:[node.material]).some(material=>material.transparent);});
    if(this.renderPipeline?.motion)maskVehicle(this.body,true);
    this.shadowReady=false;
    this.tyreContact?.atlas.bind(model,this.fleet);
    this.brakeEffects.bind(model);
    this.drivingLights?.bind(model);
    this.driftEffects?.bind(model);
  }

  setRivals(session) {
    if(session&&this.fleet?.session===session)return;
    this.rivalPackets?.dispose();
    this.fleet?.dispose();this.fleet=session?new RivalFleet(this.scene,session,this.brakeEffects.glow.material.map):null;
    if(this.fleet)for(const fleet of this.fleet.fleets??[this.fleet]){
      const rim=fleet.source?.serviceCar?.skyRim;
      if(rim)rim.value=this.skyRim;
    }
    this.tyreContact?.atlas.bind(this.vehicleModel,this.fleet);
    this.tyreContact?.bindFleet(this.fleet);
    this.driftEffects?.bindFleet(this.fleet);
    this.rivalPackets=this.fleet?new RivalPackets(this.fleet):null;
    if(this.renderPipeline?.motion)this.maskFleet(true);
    this.rivalNames.setSession(session);
    this.shadowReady=false;
  }

  setGhost(enabled) {
    this.ghost?.dispose();
    this.ghost = enabled ? new GhostView(this.scene, this.vehicleModel) : null;
    if(this.renderPipeline?.motion)maskVehicle(this.ghost?.group,true);
  }

  maskFleet(enabled){
    if(!this.fleet)return;
    for(const fleet of this.fleet.fleets??[this.fleet])maskVehicle(fleet.group,enabled);
  }

  updateRoadGroups(surfaceId) {
    const ids = Object.keys(SURFACES), geometry = this.roadMesh.geometry;
    geometry.clearGroups();
    let previous = -1, begin = 0;
    const progress=geometry.userData.roadProgress;
    for(let i=0;i<=progress.length;i++) {
      const index = i === progress.length ? -1 : ids.indexOf(this.circuit.surfaceAt(progress[i], surfaceId));
      if(index !== previous) {
        if(i>0)geometry.addGroup(begin*6,(i-begin)*6,previous);
        begin=i;previous=index;
      }
    }
  }

  build(circuit, surfaceId, weatherId) {
    this.sceneryPackets?.dispose();this.sceneryPackets=null;
    this.rally?.dispose();this.rally=null;
    this.pitLane?.dispose();this.pitLane=null;this.pitLaneReady=null;
    this.playerShadow?.clear();this.venueGround=null;this.venueDeck=null;
    this.occlusion?.clear();
    disposeSceneGroup(this.environment);
    this.waveTime=null;
    this.circuit = circuit;
    this.environment = new THREE.Group();
    this.scene.add(this.environment);
    const dressing=activeCircuitDressing(circuit);
    const half = u => circuit.widthAt(u) / 2;
    this.roadMaterials = Object.entries(SURFACES).map(([id,surface])=>dressing&&id==='asphalt'?circuitAsphaltMaterial():rallyRoadMaterial(id,surface,circuit.config));
    const stage=stageType(circuit.config);this.rallyStage=stage;
    if(!stage)this.environment.add(ribbon(circuit, u => -half(u)-1, u => half(u)+1, dressing?-.02:0.015, mat('#bcb393', { side: THREE.DoubleSide })));
    this.roadMesh = ribbon(circuit, u => -half(u), u => half(u), 0.035, this.roadMaterials);
    // Retain surface and picking data. On rally stages the landscape itself
    // carries the wheel paths, with no separate road surface or hard sides.
    this.roadMesh.visible=!stage;
    this.roadMesh.receiveShadow=true;
    this.environment.add(this.roadMesh);
    this.directionArrows=null;
    if(!stage){this.environment.add(trackStructures(circuit));this.addTrackDetails();}
    this.environment.add(dressing?buildCircuitDressing(circuit,dressing):basicFloor(circuit));
    this.environment.updateMatrixWorld(true);
    this.environment.traverse(node=>{node.matrixAutoUpdate=false;});
    if(!dressing&&rallyLocation(circuit.config)?.kind==='speedway')watchPitBays(this,circuit);
    this.setConditions(surfaceId, weatherId);
    this.occlusion?.bind(this.environment,circuit);
    this.cameraReady = false;
    this.resetDrivingEffects();
    this.shadowReady=false;
  }

  addTrackDetails() {
    const circuit = this.circuit;
    this.environment.add(trackCurbs(circuit));
    // A checkered start line, without roadside scenery or an overhead gantry.
    const start = new THREE.Group(), spawn = circuit.at(0);
    start.position.set(spawn.x, spawn.y+0.07, spawn.z); start.rotation.y = spawn.heading;
    const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(circuit.config.width / 12, 0.02, 0.6), mat('#ffffff'), 24);
    const darkTile = new THREE.Color('#252f2a'), lightTile = new THREE.Color('#f6f1d9');
    for (let x = 0; x < 12; x++) for (let z = 0; z < 2; z++) {
      temp.position.set((x - 5.5) * circuit.config.width / 12, 0, (z - 0.5) * 0.6);
      temp.rotation.set(0, 0, 0); temp.scale.set(1, 1, 1); temp.updateMatrix();
      tiles.setMatrixAt(x * 2 + z, temp.matrix); tiles.setColorAt(x * 2 + z, (x + z) % 2 ? darkTile : lightTile);
    }
    start.add(markPlayerOccluder(tiles,0));
    this.environment.add(start);
    // Roadside arrows communicate the driving direction.
    const arrowShape = new THREE.Shape();
    arrowShape.moveTo(-0.35, -0.5); arrowShape.lineTo(0, 0); arrowShape.lineTo(0.35, -0.5);
    arrowShape.lineTo(0.35, -0.15); arrowShape.lineTo(0, 0.35); arrowShape.lineTo(-0.35, -0.15);
    const arrows = new THREE.InstancedMesh(new THREE.ShapeGeometry(arrowShape), mat('#d4d6c1', { transparent: true, opacity: 0.65, side: THREE.DoubleSide, forceSinglePass: true }), 20);
    for (let i = 0; i < 20; i++) {
      const p = circuit.at((i + 0.35) / 20);
      temp.rotation.set(-p.pitch, p.heading, p.bank, 'YXZ'); temp.rotateX(Math.PI/2); temp.position.set(p.x, p.y+0.065, p.z); temp.scale.setScalar(circuit.hasRoad((i+.35)/20)?1:0); temp.updateMatrix();
      arrows.setMatrixAt(i, temp.matrix);
    }
    this.environment.add(markPlayerOccluder(arrows,Array.from({length:20},(_,i)=>(i+.35)/20)));
    this.directionArrows=arrows;
  }

  setGraphics(policy) {
    const masked=!!this.renderPipeline.motion;
    this.renderPipeline.setGraphics(policy,policy.effects);
    const moving=!!this.renderPipeline.motion;
    if(masked!==moving){
      maskVehicle(this.body,moving);
      this.maskFleet(moving);
      maskVehicle(this.ghost?.group,moving);
    }
    this.occlusion?.invalidateMaterials();
    const enabled=policy.shadowSize>0,changed=this.renderer.shadowMap.enabled!==enabled;
    if(!enabled&&this.playerShadow){
      this.playerShadow.clear();
      this.playerShadow.target.dispose();
    }
    this.renderer.shadowMap.enabled=enabled;this.shadowHz=policy.shadowHz||60;
    if(enabled&&this.sun.shadow.mapSize.x!==policy.shadowSize){
      this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.sun.shadow.mapSize.set(policy.shadowSize,policy.shadowSize);
    }
    if(changed)this.scene.traverse(node=>{for(const material of Array.isArray(node.material)?node.material:[node.material])if(material)material.needsUpdate=true;});
    this.shadowReady=false;
    if(this.effectsEnabled!==policy.effects){
      this.effectsEnabled=policy.effects;
      if(policy.effects&&!this.driftEffects){this.driftEffects=new DriftEffects(this.scene,undefined,this.sun.shadow);if(this.vehicleModel)this.driftEffects.bind(this.vehicleModel);this.driftEffects.bindFleet(this.fleet);}
      this.driftEffects?.reset();
      if(this.driftEffects)this.driftEffects.trails.visible=policy.effects;
    }
  }

  setConditions(surfaceId, weatherId) {
    setRallyLight(this,weatherId);
    for(const m of this.roadMaterials)updateRoadLight(m,weatherId);
    this.surfaceId=surfaceId;this.weatherId=weatherId;this.updateRoadGroups(surfaceId);
  }

  updateShadows(dt,drive,running){
    if(!this.renderer.shadowMap.enabled)return;
    this.shadowElapsed+=dt;
    if(this.shadowReady&&(!running||this.shadowElapsed<1/this.shadowHz-1e-4))return;
    const shadow=this.sun.shadow;
    if(this.venueGround&&this.sunOffset){
      fitVenueShadow(this.camera,this.sun,this.sunOffset,drive.groundY??drive.y??0);
    }else{
      this.sun.target.position.set(drive.x,drive.y||0,drive.z);
      if(this.sunOffset)this.sun.position.copy(this.sun.target.position).add(this.sunOffset);
      else this.sun.position.set(drive.x-65,(drive.y||0)+100,drive.z+45);
    }
    if(this.penumbra)shadow.radius=this.penumbra*shadow.mapSize.x/(shadow.camera.right-shadow.camera.left);
    this.sun.target.updateMatrixWorld();
    this.renderer.shadowMap.needsUpdate=true;this.shadowElapsed=0;this.shadowReady=true;
  }

  update(dt, drive, cameraMode, running, animateWeather = true, alpha = 1, probe = null) {
    if(this.rallyStage&&!this.rally){
      // Art direction attaches the finished scenery after World.build.
      const root=this.environment.getObjectByName('time-attack-venue');
      if(root?.userData.rallyAt){
        this.rally=new RallyInteraction(this.scene,root,this.circuit);
        this.rally.onBump=(x,z,strength)=>this.cameraRig.queueContact(x,z,strength);
        this.rally.onDamage=()=>{this.playerShadow?.clear();this.shadowReady=false;};
      }
    }
    if(this.rally){
      drive=this.rally.align(drive);
      this.rally.centre.set(drive.x,drive.y+.55,drive.z);
    }
    const contact=this.tyreContact;
    contact.begin(this.rally?.at,1+(this.fleet?.session.rivals.length||0),this.renderer.shadowMap.enabled,
      this.rallyStage==='sand'||this.rallyStage==='snow',this.sunOffset,this.sun.shadow.intensity);
    this.car.position.set(drive.x,(drive.y||0)+(contact.loose?0:.075),drive.z);
    const sink=drive.sink&&waterPose(drive.sink);
    const flip=drive.rollover;
    if(flip){
      drive=placeWreck(this.car,drive,this.vehicleModel);
      if(this.rally)this.rally.centre.y=drive.y+.72;
    }else this.car.rotation.set(sink?.pitch||0,drive.heading,sink?.roll||0,'YXZ');
    if(sink)this.car.position.y-=sink.depth;
    this.car.visible=!drive.reviveHidden&&(!sink||sink.depth<2.12);
    if (this.body) {
      this.vehicleModel.driverRig?.distance(this.camera.position.distanceTo(this.car.position));
      animateVehicle(this.vehicleModel,drive,dt,running||drive.gridRoll===true);
      contact.fit(this.vehicleModel,drive);
      const active=this.vehicleModel.serviceCar;
      active?.suspension?.update();
      if(active?.reflection)active.reflection.value.z=this.weatherId==='night'?1:this.alpineDusk||0;
      if(running)this.vehicleModel.power?.update({dt,speed:drive.speed*3.6,transmission:drive.transmission,nitro:drive.nitro,
        lightSpill:this.drivingLights.spill,
        throttle:drive.throttle??(drive.braking?0:1),brake:drive.braking});
    }
    if(this.vehicleModel)this.vehicleModel.impactCamera=cameraMode;
    if(running&&!drive.hero){
      this.rally?.update(dt,drive,this.vehicleModel,this.fleet?.session);
      // Ordinary circuits have neither the rally terrain nor GP pit service.
      const model=this.vehicleModel;
      if(model&&!this.rally&&!drive.pit&&dt>0){
        if(drive.bodyStrike&&drive.bodyStrike!==this.trackStrike){
          this.trackStrike=drive.bodyStrike;
          const damage=model.rallyDamage??this.trackDamage();
          damage.hit({...drive.bodyStrike,drive});
          this.playerShadow?.clear();this.shadowReady=false;
        }
        model.rallyDamage?.update(dt,drive);
      }
    }
    const motionSpeed=running&&this.cameraReady&&!this.rallyFilm?.mode&&!this.cameraRig.reducedMotionQuery?.matches
      &&!drive.hero&&!flip&&!sink&&!drive.respawned?drive.speed:0;
    const baseRig=this.cameraRig.update(dt,drive,cameraMode,!this.cameraReady,this.camera.aspect,this.circuit,this.rally?.at);
    const rig=this.rallyFilm?.camera(baseRig,drive,this.camera.aspect)??baseRig;
    // At full impact shift by ~0.65% of frame height (1.24% for trunks). Keep the
    // same screen-space response at portrait zoom and in the chase cameras.
    const centered=cameraMode==='chase-center'&&rig===baseRig;
    const shake=rig.position.distanceTo(centered?rig.elevatedAim:rig.look)*Math.tan(THREE.MathUtils.degToRad(rig.fov*.5))*.13;
    const offset=this.cameraRig.drivingOffset(drive,running&&!this.rallyFilm?.mode,rig.contactOffset);
    this.camera.position.copy(rig.position).addScaledVector(offset,shake);
    if(centered)this.camera.lookAt(rig.look);
    else this.camera.lookAt(rig.look.x+offset.x*shake,rig.look.y+offset.y*shake,rig.look.z+offset.z*shake);
    const driving=!this.rallyFilm?.mode&&!this.rallyFilm?.grid;
    if(driving)this.automaticFov=rig.fov;
    applyCameraProfile(this.camera,drive,rig.fov,driving?this.cameraProfiles?.[cameraMode]:null);
    if(rig.bank)this.camera.rotateZ(rig.bank);
    this.cameraReady=true;
    this.camera.updateMatrixWorld();
    this.rallyFilm?.festival?.updateGrid(this.camera);
    if(this.scene.fog){
      // Keep the driving corridor clear at every zoom, including portrait.
      const haze=this.hazeScale??1;
      const near=this.camera.position.distanceTo(this.car.position)+(this.weatherId==='fog'?7:19)/Math.max(1,haze*haze);
      const depth=this.mistDepth+(this.circuit.config.pointToPoint?Math.max(0,drive.y)*1.76:0);
      this.scene.fog.near=near;this.scene.fog.far=near+(haze?depth/(haze*haze):1e7);
    }
    if(animateWeather&&this.effectsEnabled&&this.waveTime&&!this.cameraRig.reducedMotionQuery?.matches)
      this.waveTime.value+=Math.min(.05,dt);
    // setSize owns the canvas CSS dimensions. Read the same logical pixels
    // without forcing layout after the HUD has written to the DOM.
    const {x:width,y:height}=this.renderer.getSize(this.viewport);
    this.vehicleModel?.updateLOD?.(this.camera,height);
    this.pitLane?.update(dt,drive,running,this.vehicleModel,this.cameraRig.reducedMotionQuery?.matches);
    this.ghost?.updateLOD?.(this.camera,height);
    probe?.mark('Coche y escenario');
    if(this.effectsEnabled&&this.rallyStage==='snow')this.driftEffects?.lightSnow?.(this.sun,this.hemisphere);
    if(this.effectsEnabled)this.driftEffects?.update(animateWeather?dt:0,drive,running,this.circuit.surfaceAt(drive.progress||0,this.surfaceId),this.circuit.config,this.sunOffset,this.sun.color,this.rally?.at,alpha);
    const braking=this.brakeEffects.update(drive,this.circuit,running,false);
    const darkness=this.weatherId==='night'?1:this.alpineDusk||0;
    this.drivingLights.update(drive,animateWeather&&!this.cameraRig.reducedMotionQuery?.matches?dt:0,
      darkness,this.weatherId,this.effectsEnabled,braking,sink?.depth,this.rally?.at?.wetLamps);
    // One upper rim colour shared by player and instanced opponents. The
    // horizon carries sunset and night even when the fill stays cool.
    this.skyRim.copy(this.hemisphere.color);
    if(this.scene.background?.isColor)this.skyRim.lerp(this.scene.background,.65);
    probe?.mark('VFX y luces');
    if(this.fleet){
      if(this.fleet.fleets)for(const f of this.fleet.fleets)f.group.visible=!drive.hero;
      else this.fleet.group.visible=!drive.hero;
      const stadium=this.circuit.config.spring&&this.circuit.length*(1-drive.progress)<145;
      if(!drive.hero)this.fleet.update(dt,alpha,running,this.camera,height,contact,stadium?48:8);
      if(!drive.hero)this.rivalPackets?.update();
    }
    contact.end();
    this.rivalNames.update(this.camera,width,height,alpha);
    this.occlusion?.update(dt,drive,this.camera,this.renderer);
    probe?.mark('Rivales y oclusión');
    probe?.beginGPU();
    contact.rivals?.render(this.renderer);
    if(this.renderer.shadowMap.enabled&&this.sunOffset&&this.vehicleModel){
      if(this.venueGround===null){
        this.venueGround=this.environment.getObjectByName('rally-terrain')||false;
        this.venueDeck=this.environment.getObjectByName(this.circuit.config.nord?'fjord-trestle':'sahara-trestle');
      }
      if(this.venueGround){
        const local=this.playerShadow??=new VehicleShadow();
        local.receive(this.venueGround.material);
        if(this.venueDeck)local.receive(this.venueDeck.material);
        if(this.roadMesh.visible)for(const mat of this.roadMaterials)local.receive(mat);
        if(!this.shadowReady||running||local.model!==this.vehicleModel){
          local.render(this.renderer,this.vehicleModel,this.sunOffset,this.sun.shadow.intensity);
        }
      }
    }
    this.updateShadows(dt,drive,running);
    const focus=this.renderPipeline.aperture&&this.effectsEnabled&&(cameraMode==='chase-high'||cameraMode==='chase-center')
      ? this.camera.position.distanceTo(this.car.position) : 0;
    probe?.mark('Sombra local');
    this.rallyFilm?.festival?.broadcast?.();
    probe?.mark('Pantalla de meta');
    if(this.batchScenery!==false&&this.rally&&!this.sceneryPackets&&supportsPackets(this.circuit.config))
      this.sceneryPackets=new SceneryPackets(this.environment,this.occlusion);
    const packets=this.batchScenery!==false&&this.sceneryPackets;
    if(packets){
      try{
        packets.begin(this.camera);
        this.renderPipeline.render(dt,focus,motionSpeed,cameraMode);
      }finally{packets.end();}
    }else this.renderPipeline.render(dt,focus,motionSpeed,cameraMode);
    probe?.mark('Render y postprocesado');
  }

  trackDamage(){
    return createRallyDamage(this.scene,this.vehicleModel,(p,base)=>{
      const road=this.circuit.nearest(p.x,p.z,{y:p.y});
      return Number.isFinite(road.y)?road.y+.03:base;
    });
  }

  resetDrivingEffects(recovery=false) {
    this.renderPipeline?.motion?.reset();
    if(!recovery){
      this.rally?.reset();
      const model=this.vehicleModel;
      this.trackStrike=null;
      if(!this.rally)model?.rallyDamage?.dispose();
      if(model?.gridPanels?.length){
        const damage=this.rally?this.rally.bindDamage(model):this.trackDamage();
        for(const panel of model.gridPanels)damage.showPanel(panel);
      }
    }
    this.occlusion?.reset();
    if(!recovery)this.driftEffects?.reset();
    this.brakeEffects.reset();
    this.drivingLights.reset();
  }
}
