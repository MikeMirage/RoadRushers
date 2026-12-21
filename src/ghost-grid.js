import * as T from 'three';
import {gridMotion} from './ghost-challenge.js';
import {smoothStep} from './rally-stage.js';

const lane=-2.86;
const clamp=T.MathUtils.clamp;
const mix=T.MathUtils.lerp;

// Sample the active vehicle LOD once, including its wheels and body scale.
// One instanced draw, no per-frame voxel buffers or second car to animate.
export function voxelShell(body,step=.107){
  const m=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),p=new T.Vector3();
  const cells=new Set(),points=[];
  body.updateWorldMatrix(true,true);
  const inverse=body.parent.matrixWorld.clone().invert();
  body.traverseVisible(node=>{
    if(!node.isMesh)return;
    const {index,attributes:{position}}=node.geometry;
    if(!position)return;
    m.multiplyMatrices(inverse,node.matrixWorld);
    const vertex=(v,k)=>v.fromBufferAttribute(position,index?index.getX(k):k).applyMatrix4(m);
    for(let i=0;i<(index||position).count;i+=3){
      vertex(a,i);vertex(b,i+1);vertex(c,i+2);
      const n=clamp(Math.ceil(Math.max(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))/step),1,60);
      b.sub(a);c.sub(a);
      for(let j=0;j<=n;j++)for(let k=0;k<=n-j;k++){
        p.copy(a).addScaledVector(b,j/n).addScaledVector(c,k/n);
        if(Math.abs(p.x)>1.65||p.y<-.12||p.y>3||Math.abs(p.z)>3.4)continue;
        const x=Math.round(p.x/step),y=Math.max(0,Math.floor(p.y/step)),z=Math.round(p.z/step);
        const id=x*65536+y*256+z;
        if(cells.has(id))continue;
        cells.add(id);points.push(x*step,(y+.5)*step,z*step);
      }
    }
  });
  return new Float32Array(points);
}
function fragments(body,amount){
  const points=voxelShell(body),box=new T.BoxGeometry(.101,.101,.101);
  box.setAttribute('slot',new T.InstancedBufferAttribute(points,3));
  const mat=new T.ShaderMaterial({
    uniforms:{amount},vertexShader:`
      attribute vec3 slot;
      varying vec3 tint;
      uniform float amount;
      float rnd(float n){return fract(sin(n*71.37)*4791.23);}
      void main(){
        float id=float(gl_InstanceID),s=rnd(id),r=rnd(id+10.);
        float birth=.208*slot.y+.12*(3.-slot.z)/6.+.16*r;
        float u=smoothstep(birth,birth+.254,amount);
        float arc=sin(u*3.14159);
        vec3 start=vec3(slot.x+(s-.5)*2.65,-.04,slot.z+2.35+r*1.6);
        vec3 ctr=mix(start,slot,u);
        ctr.y+=arc*(.26+.54*r);
        vec3 v=position*smoothstep(0.,.26,u)*(1.-smoothstep(.76,1.,amount));
        float a=(s-.5)*6.1*arc;
        v.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*v.xy;
        float light=.48+.53*max(0.,dot(normal,normalize(vec3(.84,1.,.51))));
        tint=mix(vec3(.015,.39,1.),vec3(.69,1.,1.),arc*arc)*light*(.74+.63*r+arc);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(v+ctr,1.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.InstancedMesh(box,mat,points.length/3);
  mesh.name='PRL · Vóxeles de salida';mesh.frustumCulled=false;
  return mesh;
}

// The same translucent car goes on to play the timed samples. Retain the
// existing tyre shader and its atlas uniforms when adding the scan lines.
function hologram(view,amount,base){
  for(const mat of [view.material,...view.wheelMaterials.values()]){
    const before=mat.onBeforeCompile,key=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>key+'-prl-grid';
    mat.onBeforeCompile=function(shader,renderer){
      before.call(this,shader,renderer);
      Object.assign(shader.uniforms,{amount,base});
      shader.vertexShader='uniform float base; varying float height, rim;\n'+shader.vertexShader
        .replace('#include <project_vertex>',`#include <project_vertex>
          height=(modelMatrix*vec4(transformed,1.)).y-base;
          rim=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(mvPosition.xyz))),2.1);`);
      shader.fragmentShader='uniform float amount; varying float height, rim;\n'+shader.fragmentShader
        .replace('#include <opaque_fragment>',`
          if(height>smoothstep(.67,.994,amount)*3.2)discard;
          float bar=.90+.10*cos(height*127.);
          outgoingLight=mix(vec3(.003,.21,.65),vec3(.26,1.,1.),min(1.,rim*1.93+.13))*bar;
          diffuseColor.a*=.78+rim*.51;
          #include <opaque_fragment>`);
    };
    mat.needsUpdate=true;
  }
}
function disposeMesh(mesh){
  if(!mesh)return;
  mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh.dispose?.();
}

export class GhostGrid{
  constructor(world,circuit){
    this.world=world;this.origin=circuit.at(0);this.span=circuit.widthAt(0)+2.84;
    this.amount={value:1};this.base={value:0};
    this.eye=new T.Vector3();this.look=new T.Vector3();
    const view=world.ghost;
    hologram(view,this.amount,this.base);
    this.view=view;
    this.stripes=new T.Mesh(new T.PlaneGeometry(5.15,.146),
      new T.MeshBasicMaterial({color:0x50faff,transparent:true,opacity:.8,depthWrite:false,toneMapped:false}));
    this.stripes.rotation.order='YXZ';this.stripes.rotation.y=this.origin.heading;this.stripes.rotation.x=-Math.PI*.5;
    this.stripes.visible=false;world.scene.add(this.stripes);
    this.pool=new T.Mesh(new T.PlaneGeometry(3.14,5.35),new T.ShaderMaterial({
      transparent:true,depthWrite:false,toneMapped:false,
      uniforms:{amount:this.amount},
      vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;uniform float amount;
        void main(){
          float r=length(pow(abs(v),vec2(2.)));
          float alpha=(1.-smoothstep(.19,.93,r))*smoothstep(.04,.44,amount);
          gl_FragColor=vec4(mix(vec3(.015,.07,.22),vec3(.01,.78,1.),smoothstep(.02,.66,r)),.32*alpha);
          #include <colorspace_fragment>
        }`
    }));
    this.pool.rotation.copy(this.stripes.rotation);
    this.pool.visible=false;world.scene.add(this.pool);
  }
  move(v,x,h,z){
    const p=this.origin;
    v.set(p.x+p.normal.x*x+p.tangent.x*z,p.y+h,p.z+p.normal.z*x+p.tangent.z*z);
    return v;
  }
  floor(v){
    const y=this.world.rally?.at?.(v.x,v.z)?.height;
    return Number.isFinite(y)?y:this.origin.y;
  }
  render(pose,remaining,firstLap,time,reduced){
    const v=this.view;
    if(this.boxes)this.boxes.visible=false;
    this.stripes.visible=this.pool.visible=false;
    v.body.visible=true;
    const ready=remaining>0;
    this.motion=ready&&!reduced?(v.group.visible?gridMotion(remaining):
      remaining>3?{t:Math.min(2.54,5.7-remaining),carZ:0,build:0}:null):null;
    const motion=this.motion;
    const assembling=motion&&motion.t<5.25;
    this.amount.value=assembling?motion.build:1;
    const separation=Math.hypot(v.group.position.x-pose.x,v.group.position.z-pose.z);
    const alpha=ready?.74:mix(.06,.36,smoothStep(.25,2.1,separation));
    v.material.opacity=alpha;
    for(const material of v.wheelMaterials.values())material.opacity=alpha;
    if(v.group.visible){
      if(ready){
        if(!reduced&&!this.boxes){
          this.boxes=fragments(v.body,this.amount);
          this.boxes.visible=false;v.group.add(this.boxes);
        }
        const pos=this.move(v.group.position,lane,0,motion?.ghostZ??0);
        pos.y=this.floor(pos)+.073;
        v.group.rotation.y=this.origin.heading;
        if(motion){
          this.pool.visible=motion.build>0;
          this.pool.position.copy(pos);this.pool.position.y-=.036;
          this.boxes.visible=motion.build>0&&motion.build<1;
          v.body.visible=motion.build>.665;
          if(remaining<=3){
            this.stripes.visible=true;
            const u=1-(remaining%1);
            const line=this.move(this.stripes.position,lane*.5,0,-2.36+u*5.31);
            line.y=this.floor(line)+.065;
            this.stripes.material.opacity=.88*Math.sin(Math.PI*u);
          }
        }
      }else if(firstLap&&time<1.38){
        // Visually merge the staged lane into the saved line. Do not edit
        // samples or time, and never repeat this offset on a flying lap.
        const p=this.origin,pos=v.group.position,k=1-smoothStep(0,1.38,time);
        const side=(pos.x-p.x)*p.normal.x+(pos.z-p.z)*p.normal.z;
        pos.addScaledVector(p.normal,(lane-side)*k);
        v.trail.visible=false;
      }
      this.base.value=v.group.position.y;
    }
    if(!motion||motion.carZ===0)return pose;
    const pos=this.move(this.eye,0,0,motion.carZ);
    const transmission={...pose.transmission};
    transmission.rpm=Math.min(transmission.limit,transmission.rpm+motion.speed*228);
    return {...pose,x:pos.x,y:this.floor(pos),z:pos.z,speed:motion.speed,gridRoll:true,transmission,throttle:motion.t<6.36?.38:.05};
  }
  camera(normal,aspect,remaining){
    const {t,ghostZ,carZ}=this.motion;
    const narrow=clamp(.53/aspect,1,1.52);
    const fov=(angle,wide)=>Math.max(angle,360/Math.PI*Math.atan(Math.tan(wide*Math.PI/360)/aspect));
    const pos=this.eye,look=this.look;
    let lens;
    if(t<2.55){
      const width=this.span*.55;
      const distance=width/Math.tan(.38);
      this.move(pos,.4-t*.21,4.14+.24*t,5.67-distance);
      this.move(look,0,5.46,5.67);
      lens=fov(27,44-1.6*t);
    }else if(t<5.35){
      const u=smoothStep(2.55,5.35,t);
      this.move(pos,lane+3.86-.51*u,2.72-.54*u,ghostZ+6.98*narrow);
      this.move(look,lane,.73,ghostZ+.38);
      lens=fov(47,39-u*7);
    }else if(t<7.6){
      const u=smoothStep(5.35,7.6,t);
      this.move(pos,.32-u*1.1,2.63-u*.67,5.72);
      this.move(look,-1.43,.93,carZ*.075);
      lens=fov(59,64-5*u);
    }else if(remaining>1.55){
      this.move(pos,-1.58,2.11,-9.6);
      this.move(look,-1.34,2.45,1.8);
      lens=fov(50,Math.max(41,this.span*3.4)-1.4*(t-7.6));
    }else{
      return {...normal,fov:normal.fov*(.89+.11*smoothStep(1.55,1.07,remaining))};
    }
    return {position:pos,look,fov:lens,contactOffset:normal.contactOffset};
  }
  // Keep the reference legible when both cars overlap or the chase camera loses it.
  mark(active,pose,waiting){
    const target=this.view.group;
    if(waiting)this.view.trail.visible=false;
    if(!active||!target.visible){
      if(this.marker)this.marker.hidden=true;
      return;
    }
    if(!this.marker){
      this.marker=document.createElement('span');
      this.marker.className='ghost-marker';
      this.marker.setAttribute('aria-hidden','true');
      document.body.append(this.marker);
      this.projected=new T.Vector3();
    }
    const p=this.projected.copy(target.position);
    p.y+=2.45;
    p.project(this.world.camera);
    const behind=p.z>=1, x=behind?.5:.5+p.x*.5, y=behind?1:.5-p.y*.5;
    const dx=x-clamp(x,.09,.91),dy=y-clamp(y,.20,.77);
    const el=this.marker;
    el.hidden=false;
    el.style.left=100*(x-dx)+'%';
    el.style.top=100*(y-dy)+'%';
    const arrow=Math.abs(dx)>Math.abs(dy)?(dx<0?'‹':'›'):dy>0?'↓':'↑';
    const distance=Math.round(Math.hypot(target.position.x-pose.x,target.position.z-pose.z));
    const label=dx||dy?arrow+' '+distance+' m':waiting?'META':'';
    if(el.textContent!==label)el.textContent=label;
  }
  dispose(){this.marker?.remove();disposeMesh(this.boxes);disposeMesh(this.stripes);disposeMesh(this.pool);}
}
