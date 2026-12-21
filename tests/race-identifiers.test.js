import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {createPlayerMarker,rivalLabelPlacement,canvasLabelPlacement,tagPosition} from '../src/race-identifiers.js';
import {frameRallyGrid} from '../src/rally-film.js';

test('the player marker is a subtle road arc and is occluded by car geometry',()=>{
  const marker=createPlayerMarker();
  assert.equal(marker.material.depthTest,true);assert.equal(marker.material.depthWrite,false);
  assert.ok(marker.material.opacity<=.3);assert.ok(marker.geometry.parameters.outerRadius-marker.geometry.parameters.innerRadius<.05);
  assert.ok(marker.geometry.parameters.thetaLength<Math.PI);assert.equal(marker.renderOrder,1);
  marker.geometry.dispose();marker.material.dispose();
});
test('rival names project above visible cars and disappear behind or far from the camera',()=>{
  const camera=new PerspectiveCamera(50,.5,.1,700);camera.position.set(0,12,18);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const vehicle={},point=rivalLabelPlacement({x:0,y:0,z:0},vehicle,camera,390,780);
  assert.ok(point&&point.x>180&&point.x<210);
  const ground=new Vector3().project(camera);assert.ok(point.y<(1-ground.y)*780/2);
  assert.equal(rivalLabelPlacement({x:0,y:0,z:100},vehicle,camera,390,780),null);
  assert.equal(rivalLabelPlacement({x:1000,y:0,z:0},vehicle,camera,390,780),null);
});

test('both duel shots keep the rival label in frame at either starting position',()=>{
  const pair=[1,0].map(slot=>({slot,drive:{x:slot?2.4:-2.4,y:0,z:-slot*.5,heading:0}}));
  for(const [width,height] of [[320,568],[390,844],[844,390]]){
    const aspect=width/height;
    for(const shot of [3,2])for(const zoom of [0,1]){
      const pos=new Vector3(),look=new Vector3();
      const camera=new PerspectiveCamera(frameRallyGrid(pair,shot,aspect,zoom,pos,look),aspect,.1,700);
      camera.position.copy(pos);camera.lookAt(look);camera.updateMatrixWorld();
      for(const {drive} of pair){
        const projection=rivalLabelPlacement(drive,{},camera,width,height,true);
        assert.ok(projection);
        const {rect}=tagPosition(projection,43,width,true,[]);
        assert.ok(rect.left>=0&&rect.right<=width&&rect.top>=0&&rect.bottom<=height);
      }
    }
  }
});

test('canvas names follow device scale and camera rotation and avoid already occupied space',()=>{
  const transform={a:0,b:24,c:-24,d:0,e:320,f:568};
  const p=canvasLabelPlacement({x:1,z:4},transform,2,320,568,true);
  assert.deepEqual([p.x,p.y,p.side],[112,306,-1]);
  const first=tagPosition(p,42,320,true,[]);
  const next=tagPosition(p,42,320,true,[first.rect]);
  assert.ok(next.rect.bottom<first.rect.top);
  assert.equal(canvasLabelPlacement({x:0,z:90},transform,2,320,568,true),null);
});

test('racing names clear the lap timer and the player after the count',()=>{
  const nearTimer={x:165,y:75,side:0};
  assert.ok(tagPosition(nearTimer,32,320,true,[]));
  assert.equal(tagPosition(nearTimer,23,320,false,[]),null);
  const car={left:130,right:190,top:254,bottom:314};
  assert.equal(tagPosition({x:166,y:298},24,320,false,[car]),null);
  assert.ok(tagPosition({x:166,y:216},24,320,false,[car]));
});
