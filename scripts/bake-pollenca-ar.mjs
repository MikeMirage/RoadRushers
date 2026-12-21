// Run from the project root on macOS with the USD command line tools.
// Bake opaque, palette-batched meshes so Quick Look needs no WebGL shaders.
import * as T from 'three';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync,copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {miniature,tableScale} from '../src/pollenca-table.js';

const {root,car,parts}=miniature();
const button=new T.Group();
button.name='Plus';
root.add(button);
for(const [w,h,d,y,color] of [[1,.12,1,.07,0x102a4a],[.94,.09,.94,.16,0xc5fa4a],[.57,.02,.13,.21,0x0c2036],[.13,.02,.57,.21,0x0c2036]]){
  const geo=w===d?new T.CylinderGeometry(w/2,w/2,h,32):new T.BoxGeometry(w,h,d);
  const o=new T.Mesh(geo,new T.MeshBasicMaterial({color}));
  o.position.set(0,y,2.51);
  button.add(o);
}
const round=x=>Number(x.toFixed(6));
const tuple=v=>'('+v.toArray().map(round).join(',')+')';
const palette=new Map();
function material(color,glossy){
  const rgb=color.clone().convertLinearToSRGB();
  const key=rgb.toArray().map(x=>Math.min(31,Math.round(31*x))).join('_')+(glossy?'_paint':'');
  if(!palette.has(key)){
    const id='m'+palette.size;
    palette.set(key,{id,source:`def Material "${id}" {
    token outputs:surface.connect = </Port/Looks/${id}/PBR.outputs:surface>
    def Shader "PBR" {
      uniform token info:id = "UsdPreviewSurface"
      color3f inputs:diffuseColor = ${tuple(color)}
      float inputs:roughness = ${glossy?.29:.68}
      float inputs:metallic = ${glossy?.16:0}
      token outputs:surface
    }
  }`});
  }
  return palette.get(key).id;
}
root.updateMatrixWorld(true);
function bake(group){
  const batches=new Map();
  group.traverseVisible(o=>{
    if(!o.isMesh)return;
    const g=o.geometry,{position,color,normal}=g.attributes;
    const idx=i=>g.index?g.index.getX(i):i;
    const p=new T.Vector3(),n=new T.Vector3(),c=new T.Color();
    const normalMatrix=new T.Matrix3().getNormalMatrix(o.matrixWorld);
    const reverse=o.matrixWorld.determinant()<0;
    for(let i=0;i<(g.index||position).count;i+=3){
      const m=Array.isArray(o.material)?o.material[g.groups.find(a=>i>=a.start&&i<a.start+a.count)?.materialIndex??0]:o.material;
      if(!m.visible||m.opacity<.05)continue;
      c.copy(m.color);
      if(color&&m.vertexColors)c.multiply(new T.Color().fromBufferAttribute(color,idx(i)));
      const id=material(c,m.name==='Esmalte'||m.name==='Cristal');
      if(!batches.has(id))batches.set(id,{points:[],normals:[],faces:[],map:new Map()});
      const b=batches.get(id);
      for(const j of reverse?[0,2,1]:[0,1,2]){
        const a=idx(i+j);
        p.fromBufferAttribute(position,a).applyMatrix4(o.matrixWorld).multiplyScalar(tableScale);
        n.fromBufferAttribute(normal,a).applyNormalMatrix(normalMatrix);
        const key=tuple(p)+tuple(n);
        if(!b.map.has(key)){
          b.map.set(key,b.points.length);
          b.points.push(tuple(p));
          b.normals.push(tuple(n));
        }
        b.faces.push(b.map.get(key));
      }
    }
  });
  return Array.from(batches,([id,b])=>`def Mesh "${id}" (prepend apiSchemas = ["MaterialBindingAPI"]) {
    rel material:binding = </Port/Looks/${id}>
    uniform token subdivisionScheme = "none"
    uniform bool doubleSided = true
    point3f[] points = [${b.points}]
    normal3f[] normals = [${b.normals}] (interpolation = "vertex")
    int[] faceVertexCounts = [${Array(b.faces.length/3).fill(3)}]
    int[] faceVertexIndices = [${b.faces}]
  }`).join('\n');
}
const data=new Map(root.children.map(g=>[g,bake(g)]));
const scale=s=>`float3 xformOp:scale = (${s},${s},${s})
  uniform token[] xformOpOrder = ["xformOp:scale"]`;
const path=g=>'</Port/'+g.name+'>';
const actions=[button,...parts];
const behavior=`def Xform "Full" {
  ${scale(1)}
}
def Xform "Small" {
  ${scale(.0001)}
}
def Preliminary_Behavior "Build" {
  rel triggers = [</Port/Build/Tap>]
  rel actions = [</Port/Build/Steps>]
  def Preliminary_Trigger "Tap" (inherits = </TapGestureTrigger>) {
    rel affectedObjects = [${path(button)},${path(car)}]
  }
  def Preliminary_Action "Steps" (inherits = </GroupAction>) {
    uniform token type = "serial"
    rel actions = [${actions.map(g=>'</Port/Build/Do'+g.name+'>')}]
  }
  ${actions.map(g=>`def Preliminary_Action "Do${g.name}" (inherits = </TransformAction>) {
    rel affectedObjects = [${path(g)}]
    rel xformTarget = </Port/${g===button?'Small':'Full'}>
    uniform token type = "absolute"
    uniform double duration = ${g===button?.15:.55}
    uniform token easeType = "inout"
  }`).join('\n')}
}`;
const dir=mkdtempSync(join(tmpdir(),'prl-usd-'));
mkdirSync('public/ar',{recursive:true});
try{
  for(const interactive of [false,true]){
    const model=interactive?'stelva':'pollenca';
    const source=`#usda 1.0
(
  defaultPrim = "Port"
  metersPerUnit = 1
  upAxis = "Y"
)
def Xform "Port" {
  def Scope "Looks" {
    ${[...palette.values()].map(p=>p.source).join('\n')}
  }
  ${[car,...parts,...(interactive?[button]:[])].map(g=>`def Xform "${g.name}" {
    ${scale(interactive&&parts.includes(g)?.0001:1)}
    ${data.get(g)}
  }`).join('\n')}
  ${interactive?behavior:''}
}`;
    writeFileSync(join(dir,'stage.usda'),source);
    execFileSync('usdcat',['stage.usda','-o','stage.usdc'],{cwd:dir});
    execFileSync('usdzip',[model+'.usdz','stage.usdc'],{cwd:dir});
    copyFileSync(join(dir,model+'.usdz'),'public/ar/'+model+'.usdz');
  }
}finally{rmSync(dir,{recursive:true,force:true});}
