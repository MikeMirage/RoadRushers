import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {tramuntanaKit} from '../src/tramuntana-kit.js';
import {formentorCourse,portHouseMetres,pollencaWall} from '../src/mallorca-formentor.js';
import {portFront} from '../src/formentor-port.js';
import {plants} from '../src/formentor-fauna.js';
import {Circuit} from '../src/circuit.js';

const c=new Circuit(formentorCourse()),root=new T.Group(),kit=tramuntanaKit(c,root,'formentor');
const u={skogTime:{value:0},isWind:{value:new T.Vector2()}};
portFront(kit,plants(kit,u),u);
root.updateMatrixWorld();
const surface=root.getObjectByName('pollenca-arena');
const wall=root.getObjectByName('formentor-moll-muret');
const pair=root.getObjectByName('pollenca-caiacs');
const down=new T.Vector3(0,-1,0);
const centre=portHouseMetres;

test('both sea kayaks rest on stone and sand directly opposite the central arch',()=>{
  const {position}=pair.geometry.attributes;
  const split=pair.userData.lemonVertexCount;
  const ray=new T.Raycaster(),p=new T.Vector3(),contacts=[];
  for(const [first,last,side] of [[0,split,-1],[split,position.count,1]]){
    let seat=Infinity,keel=Infinity,length=0,contactZ;
    const edge=pollencaWall.x-pollencaWall.width/2;
    for(let i=first;i<last;i++){
      p.fromBufferAttribute(position,i);
      assert.ok(p.x<pollencaWall.x+pollencaWall.width/2,'a hull crosses into the promenade');
      assert.ok((p.z-centre)*side>.25&&Math.abs(p.z-centre)<1.8,'boat outside the doorway sightline');
      length=Math.max(length,edge-p.x);
      if(p.x>=edge-1e-5&&p.y<seat){
        seat=p.y;
        contactZ=p.z;
      }
      if(p.y<.13){
        ray.set(new T.Vector3(p.x,2,p.z),down);
        const sand=ray.intersectObject(surface,false)[0];
        assert.ok(sand);
        keel=Math.min(keel,p.y-sand.point.y);
      }
    }
    contacts.push(contactZ);
    ray.set(new T.Vector3(edge+.002,2,contactZ),down);
    const cap=ray.intersectObject(wall,false)[0];
    assert.ok(cap&&Math.abs(cap.point.y-seat)<.001,'stern does not touch the top of the wall');
    assert.ok(length>4&&keel>=-.018&&keel<=.003,'keel must just settle into the sand');
  }
  assert.ok(Math.abs((contacts[0]+contacts[1])*.5-centre)<.001);
  const eye=new T.Vector3(-18.7,1.46,centre),door=new T.Vector3(10,1.6,centre);
  ray.set(eye,door.sub(eye).normalize());
  assert.equal(ray.intersectObjects([pair,wall,root.getObjectByName('formentor-port-palm')],false).length,0);
  assert.ok(ray.intersectObject(root.getObjectByName('formentor-pollença-llotja'),false).length);
});

test('one local draw keeps the lemon boat separable for Cine and restores both on rewind',()=>{
  const {geometry:g}=pair,n=pair.userData.lemonVertexCount;
  assert.equal(g.index,null);
  assert.equal(n%3,0);
  assert.ok(g.attributes.position.count>n&&n>0&&g.attributes.position.count/3<2400);
  const left=new T.Box3(),right=new T.Box3(),p=new T.Vector3();
  for(let i=0;i<g.attributes.position.count;i++){
    (i<n?left:right).expandByPoint(p.fromBufferAttribute(g.attributes.position,i));
  }
  assert.ok(left.max.z<centre&&right.min.z>centre);
  assert.notEqual(wall.material,kit.types.box[1]);
  for(const m of [centre,251,centre]){
    kit.cull(c.at(m/c.length));
    assert.equal(pair.visible,m===centre);
  }
});
