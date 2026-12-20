import * as T from 'three';
import { FootprintAtlas } from './vehicle-footprint.js';
import { RivalShadows } from './rival-shadow.js';
import { SEA } from './rally-water.js';
import { DECK_TOP } from './sahara-bridge.js';

// The tyre cuts into snow or loose sand by one percent of its *diameter*. Its
// rolling radius, the handling model and the recorded pose stay unchanged.
const SINK=.01, N=4, POINTS=(N+1)**2, INDICES=N*N*6;
// Scale both axes equally for 90% of the projected chassis area.
const BODY_SCALE=Math.sqrt(.90);
const {clamp,smoothstep}=T.MathUtils;

function footprints(capacity){
  const g=new T.BufferGeometry(),idx=[];
  for(let i=0;i<capacity;i++)for(let j=0;j<N;j++)for(let k=0;k<N;k++){
    const a=i*POINTS+j*(N+1)+k;
    idx.push(a,a+N+1,a+1,a+1,a+N+1,a+N+2);
  }
  g.setIndex(idx);
  for(const name of ['position','contact'])
    g.setAttribute(name,new T.BufferAttribute(new Float32Array(capacity*POINTS*3),3).setUsage(T.DynamicDrawUsage));
  return g;
}

// A single draw for the player and the entire pack. No shadow-map dependency.
// Each grid follows the actual triangles under the car. Negative weights
// mark the much softer occlusion under the floor pan.
export class VehicleContacts {
  constructor(scene){
    this.atlas=new FootprintAtlas();
    this.capacity=5;
    this.mesh=new T.Mesh(footprints(this.capacity),new T.ShaderMaterial({
      uniforms:{silhouettes:this.atlas.map,tileWidth:this.atlas.step},
      transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
      vertexShader:`
        attribute vec3 contact;
        varying vec3 vPatch;
        void main(){
          vPatch=contact;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform sampler2D silhouettes;
        uniform float tileWidth;
        varying vec3 vPatch;
        void main(){
          float alpha;
          vec3 ink;
          if(vPatch.z<0.){
            vec2 uv=(vPatch.xy*.5+.5)*vec2(tileWidth,1.);
            alpha=-vPatch.z*texture2D(silhouettes,uv).r;
            ink=vec3(.012,.006,.021);
          }else{
            // Signed distance to the tread block, with a radiused shoulder
            // and two separate penumbrae for contact and proximity.
            // Enlarge the 75% patch by 35% in area, keeping the falloff
            // independent of the size of the rounded rectangle.
            const float treadScale=sqrt(.75*1.35);
            vec2 d=abs(vPatch.xy)-vec2(.235,.155)*treadScale;
            float edge=length(max(d,0.))+min(max(d.x,d.y),0.)-.195*treadScale;
            float tread=1.-smoothstep(-.24,.26,edge);
            float soft=1.-smoothstep(-.15,.56,edge);
            alpha=vPatch.z*(.40*tread+.24*soft*soft);
            ink=vec3(.002,.001,.005);
          }
          gl_FragColor=vec4(ink,alpha);
          #include <colorspace_fragment>
        }`
    }));
    this.mesh.name='vehicle-contact-occlusion';
    this.mesh.frustumCulled=false;this.mesh.visible=false;
    this.mesh.renderOrder=-1;
    this.point=new T.Vector3();
    this.corners=Array.from({length:4},()=>({}));
    this.triangle=this.corners.slice(0,3);
    scene.add(this.mesh);
  }
  bindFleet(fleet){
    this.rivals?.dispose();
    this.rivals=fleet?.session.interaction==='contact'&&fleet.session.rivals.length
      ?new RivalShadows(this.mesh.parent,fleet):null;
  }
  begin(at,cars=1,castShadows=true,loose=true,sunOffset,shadowStrength=1){
    this.rivals?.begin(at,castShadows&&sunOffset,shadowStrength);
    this.loose=loose&&!!at?.contactHeight;
    this.at=at;
    this.belly=castShadows ? .46 : .62;
    this.count=0;
    if(cars*5>this.capacity){
      this.mesh.geometry.dispose();
      this.mesh.geometry=footprints(this.capacity=cars*5);
    }
  }
  floor(x,z){
    if(this.at?.contactHeight)return this.at.contactHeight(x,z,this.level);
    return this.level+(x-this.cx)*this.dx+(z-this.cz)*this.dz;
  }
  patch(x,y,z,heading,width,length,amount,slot=0){
    const {position,contact}=this.mesh.geometry.attributes;
    const sin=Math.sin(heading),cos=Math.cos(heading);
    const bias=amount<0 ? .014 : .004;
    let i=this.count++*POINTS;
    for(let j=0;j<=N;j++)for(let k=0;k<=N;k++,i++){
      const u=2*k/N-1,v=2*j/N-1;
      const px=x+cos*width*u+sin*length*v,pz=z-sin*width*u+cos*length*v;
      const h=this.floor(px,pz);
      // Clip at the shoreline, bridge drops and sheer ledges. A decal
      // spanning a drop would otherwise draw a dark curtain in mid-air.
      const valid=!this.at?.contactHeight||h>SEA&&Math.abs(h-y)<.08+.62*Math.hypot(width*u,length*v);
      position.setXYZ(i,px,valid?h+bias:y,pz);
      contact.setXYZ(i,u+2*slot,v,valid?amount:0);
    }
  }
  fit(model,pose,opacity=1,source=model){
    if(pose.grounded===false||pose.roadSupported===false||pose.rollover||pose.inWater||pose.sink)return;
    const sin=Math.sin(pose.heading),cos=Math.cos(pose.heading);
    const root=model.group,wheels=model.wheels;
    this.level=(pose.groundY??pose.y)+.041;
    if(this.loose&&root.userData.travel&&(wheels?.length===4||wheels?.length===3)){
      this.seatWheels(model,pose,opacity);
    }else if(opacity){
      // Sealed circuits keep their physics and ride height. Follow the
      // local bank on ribbons and sample the mesh directly on rally stages.
      this.cx=pose.x;this.cz=pose.z;
      const pitch=Math.tan(pose.pitch||0),bank=Math.tan(pose.roll||0);
      this.dx=sin*pitch+cos*bank;this.dz=cos*pitch-sin*bank;
      for(const w of wheels||[]){
        const pivot=w.parent,p=pivot.position;
        if(!w.visible||!pivot.visible||!w.userData.treadWidth)continue;
        const x=pose.x+p.x*cos+p.z*sin,z=pose.z-p.x*sin+p.z*cos;
        const y=this.floor(x,z);
        if(!this.at?.contactHeight||y>SEA)this.tread(w,x,y,z,pose.heading,opacity);
      }
    }
    const shape=this.atlas.shapes.get(source);
    if(!opacity||!shape)return;
    const {x,z,width,length,slot}=shape;
    const px=pose.x+x*cos+z*sin,pz=pose.z-x*sin+z*cos;
    const y=this.floor(px,pz);
    if(this.at?.contactHeight&&(y<=SEA||Math.abs(y-pose.y)>.25))return;
    this.patch(px,y,pz,pose.heading,width*BODY_SCALE,length*BODY_SCALE,-this.belly*opacity,slot);
  }
  tread(w,x,y,z,heading,opacity){
    this.patch(x,y,z,heading+w.parent.rotation.y,w.userData.treadWidth*1.31,w.userData.radius*.95,opacity);
  }
  seatWheels(model,pose,opacity){
    const root=model.group,wheels=model.wheels;
    root.updateWorldMatrix(true,false);
    const matrix=root.matrixWorld,up=matrix.elements[5];
    if(up<.58)return;
    const {travel,wheelbase}=root.userData;
    if(!travel)return;
    const pt=this.point,tri=wheels.length===3,corners=tri?this.triangle:this.corners;
    let high=-Infinity,low=Infinity,valid=0;
    for(let i=0;i<wheels.length;i++){
      const w=wheels[i],pivot=w.parent,p=pivot.position,c=corners[i];
      const r=w.userData.radius;
      c.valid=false;
      if(!w.visible||!pivot.visible||!r)continue;
      // Project the bottom of the actual steering pivot rather than the
      // ideal wheelbase. This works for different axle widths and tyre kits.
      pt.set(p.x,p.y-r,p.z).applyMatrix4(matrix);
      const s=this.at(pt.x,pt.z,null,false,this.level);
      const floor=s.height+(s.wood?DECK_TOP:0);
      if(floor<=SEA||Math.abs(floor-pt.y)>.18)continue;
      const depth=s.wood?0:2*r*SINK;
      c.corner=pivot.userData.restY+(pose.heave||0)+(pose.bodyPitch||0)*p.z+(pose.bodyRoll||0)*p.x;
      c.target=p.y+(floor-depth-pt.y)/up;
      // On a slope the local suspension axis also travels sideways.
      pt.set(p.x,c.target-r,p.z).applyMatrix4(matrix);
      const surface=this.at.contactHeight(pt.x,pt.z,this.level);
      if(surface<=SEA||Math.abs(surface-floor)>.12)continue;
      c.target+=(surface-depth-pt.y)/up;
      c.x=p.x;c.z=p.z;
      valid++;
      high=Math.max(high,c.target-c.corner);
      low=Math.min(low,c.target-c.corner);
      c.valid=true;
    }
    if(high===-Infinity)return;
    // When opposing wheels would hit both stops, let the chassis follow
    // just enough of the ground plane to fit within the available stroke.
    // A wheel extending over a void never drags the body down with it.
    if(valid===wheels.length&&model.bodyRig&&high-low>2*travel){
      let pitch=0,roll=0;
      for(const c of corners){
        // With a single front hub the rear axle alone determines bank.
        const err=c.target-c.corner;
        pitch+=tri&&c.z>0?err/wheelbase:Math.sign(c.z)*err/(2*wheelbase);
        if(c.x!==0)roll+=err/((tri?2:4)*c.x);
      }
      pitch=clamp(pitch,-.14,.14);roll=clamp(roll,-.14,.14);
      let blend=0;
      for(const a of corners)for(const b of corners){
        const over=a.target-a.corner-(b.target-b.corner)-2*travel;
        if(over>0){
          const slope=pitch*(a.z-b.z)+roll*(a.x-b.x);
          blend=Math.max(blend,slope>over?over/slope:1);
        }
      }
      pitch*=blend;roll*=blend;
      model.bodyRig.rotation.x-=pitch;
      model.bodyRig.rotation.z+=roll;
      high=-Infinity;low=Infinity;
      for(const c of corners){
        c.corner+=c.z*pitch+c.x*roll;
        high=Math.max(high,c.target-c.corner);
        low=Math.min(low,c.target-c.corner);
      }
    }
    const lift=clamp(Math.max(high-travel,Math.min(0,low+travel)),valid===wheels.length?-.115:0,.115);
    if(model.bodyRig)model.bodyRig.position.y+=lift;
    // The rolling shell rides between the outriggers. On crests and planks
    // the middle contact can be at a different height from all four tyres.
    if(model.orb){
      const r=model.orb.userData.rollingRadius;
      let offset=0;
      for(let j=0;j<3;j++){
        pt.set(0,offset,0).applyMatrix4(matrix);
        const floor=this.at.contactHeight(pt.x,pt.z,this.level);
        if(floor<=SEA||Math.abs(floor-pt.y)>.18)break;
        offset=clamp(offset+(floor-pt.y)/up,-.18,.18);
      }
      model.orb.position.y=r+offset;
    }
    for(let i=0;i<wheels.length;i++){
      const c=corners[i];
      if(!c.valid)continue;
      const w=wheels[i],pivot=w.parent,p=pivot.position,r=w.userData.radius;
      p.y=clamp(c.target,c.corner+lift-travel,c.corner+lift+travel);
      if(!opacity)continue;
      pt.set(p.x,p.y-r,p.z).applyMatrix4(matrix);
      const floor=this.at.contactHeight(pt.x,pt.z,this.level);
      const a=opacity*(1-smoothstep(pt.y-floor,0,.078));
      if(a>.002)this.tread(w,pt.x,floor,pt.z,pose.heading,a);
    }
  }
  end(){
    const g=this.mesh.geometry;
    this.mesh.visible=this.count>0;
    g.setDrawRange(0,this.count*INDICES);
    if(this.count)for(const attr of Object.values(g.attributes)){
      attr.clearUpdateRanges();attr.addUpdateRange(0,this.count*POINTS*3);attr.needsUpdate=true;
    }
  }
  dispose(){
    this.rivals?.dispose();
    this.atlas.dispose();
    this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();
  }
}
