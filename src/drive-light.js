import * as T from 'three';

// Work in metres. The production cars have differently scaled rigs and
// several of them batch the two lenses into a single mesh for the race.
function lensCentres(model,rig) {
  rig.updateWorldMatrix(true,true);
  const inverse=new T.Matrix4().copy(rig.matrixWorld).invert();
  const matrix=new T.Matrix4(),v=new T.Vector3(),scale=rig.getWorldScale(new T.Vector3());
  const boxes=[new T.Box3(),new T.Box3()];
  const lens=model.materials?.headlights??model.materials?.Faros;
  if(lens)rig.traverseVisible(node=>{
    if(!node.isMesh||node.material!==lens)return;
    const position=node.geometry.attributes.position;
    matrix.multiplyMatrices(inverse,node.matrixWorld);
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(matrix).multiply(scale);
      // Exclude the high light bars and the marker lights in the sill.
      if(v.z>1&&v.y<1.12&&v.y>.12&&Math.abs(v.x)>.18)boxes[Number(v.x>0)].expandByPoint(v);
    }
  });
  return boxes.map((box,i)=>{
    const centre=box.getCenter(new T.Vector3());
    if(box.isEmpty())return centre.set(i ? .56 : -.56,.58,Math.abs(model.brakeRearZ??-1.65));
    centre.z=box.max.z+.035;
    return centre;
  });
}

const spread=.042,dip=.048;
const additive={transparent:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false};

// Nested elliptical shells approximate light scattered through a volume.
// Render only the near face, with the scene depth cutting the shafts against
// the actual geometry. Both bundles share one draw, with no depth texture.
function shafts(origins,uniforms){
  const segments=20,layers=9,points=[],weight=[],indices=[];
  for(const [i,origin] of origins.entries()){
    for(let j=1;j<=layers;j++){
      const fraction=j/(layers+.5);
      const base=points.length/3;
      for(let k=0;k<=segments;k++){
        const phi=k*Math.PI*2/segments,dx=Math.cos(phi)*fraction,dy=Math.sin(phi)*fraction;
        for(const z of [0,23]){
          points.push(origin.x+(i?spread:-spread)*z+dx*(.18+.37*z),
            origin.y-dip*z+dy*(.091+.146*z),origin.z+z);
          weight.push(z,3.2*fraction*Math.exp(-4.65*fraction*fraction)/layers);
        }
        if(k){
          const n=base+k*2;
          indices.push(n-2,n,n+1,n-2,n+1,n-1);
        }
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('scatter',new T.Float32BufferAttribute(weight,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material=new T.ShaderMaterial({...additive,uniforms,
    vertexShader:`
      attribute vec2 scatter;
      varying vec3 mist;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        float edge=abs(dot(normalMatrix*normal,normalize(p.xyz)));
        mist=vec3(scatter,smoothstep(.0,.28,edge));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 mist;
      uniform vec3 tint;
      uniform float density;
      void main(){
        float falloff=(1.-smoothstep(1.,22.,mist.x))/(1.+.24*mist.x);
        gl_FragColor=vec4(tint,density*mist.y*mist.z*falloff);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.name='headlight-air';mesh.renderOrder=3;
  return mesh;
}

// A few grains of spindrift and dust stream backwards through the light.
// Fade through both ends so individual grains never pop into the frame.
function motes(uniforms){
  const data=[];
  for(let i=0;i<144;i++){
    data.push((i*.754877666%1)*2-1,(i*.569840296%1)*2-1,i*.414213562%1);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(data,3));
  const material=new T.ShaderMaterial({...additive,uniforms,
    vertexShader:`
      uniform float travel;
      uniform vec3 lens;
      varying float intensity;
      void main(){
        float z=fract(position.z-travel)*15.;
        float side=sign(position.x);
        vec2 offsets=vec2(abs(position.x)*2.-1.,position.y);
        vec2 r=vec2(2.4,.97)*offsets;
        vec3 p=vec3(side*(lens.x+${spread}*z)+r.x,lens.y-${dip}*z+r.y,lens.z+z);
        vec2 rel=r/(vec2(.18,.09)+z*vec2(.37,.146));
        intensity=exp2(-2.6*dot(rel,rel))*smoothstep(0.,.82,z)*(1.-smoothstep(7.,15.,z));
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((25.+position.z*18.)/max(1.,-view.z),1.,6.);
      }`,
    fragmentShader:`
      uniform vec3 tint;
      uniform float density;
      varying float intensity;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(tint,density*intensity*(1.-smoothstep(.02,1.,dot(uv,uv))));
        #include <colorspace_fragment>
      }`
  });
  const dust=new T.Points(geometry,material);
  dust.name='headlight-grains';dust.frustumCulled=false;dust.renderOrder=4;
  return dust;
}

const white=new T.Color(1,1,1),red=new T.Color(0xff160b);
export class DrivingLights {
  constructor(scene){
    this.rig=new T.Group();
    this.rig.name='player-driving-lights';
    scene.add(this.rig);
    // Keep the number of lights constant, including across tunnel mouths,
    // to avoid recompiling the materials of the entire circuit at speed.
    this.front=[-1,1].map(()=>{
      const light=new T.SpotLight(0xffffff,0,36,.46,.91,.83);
      this.rig.add(light,light.target);
      return light;
    });
    // Pool the brake and exhaust spill on each side of the car. A gear
    // change can illuminate a wall or another car without an extra light.
    this.spill={heat:0,color:null};
    this.tail=[-1,1].map(side=>{
      const light=new T.PointLight(0xff160b,0,4.6,1.57);
      this.rig.add(light);
      return {side,light,stop:new T.Vector3(),nozzle:new T.Vector3(),count:0};
    });
    this.neon=new T.PointLight(0xffffff,0,2.55,1.45);
    this.rig.add(this.neon);
    this.scale=new T.Vector3();this.nozzle=new T.Vector3();
    this.uniforms={density:{value:0},tint:{value:new T.Color()},travel:{value:0},lens:{value:new T.Vector3()}};
    this.dust=motes(this.uniforms);
    this.dust.visible=false;
    this.rig.add(this.dust);
  }
  reset(){
    this.spill.heat=0;
    this.uniforms.travel.value=0;
    for(const {light} of this.tail)light.intensity=0;
    this.clearReflections();
  }
  clearReflections(){
    if(this.wetLamps)for(const p of this.wetLamps)p.w=0;
    this.wetLamps=null;
  }
  bind(model){
    this.reset();
    this.body=model.bodyRig||model.group;
    this.lens=model.materials?.headlights??model.materials?.Faros;
    const origins=lensCentres(model,this.body);
    this.uniforms.lens.value.copy(origins[1]);
    for(const [i,light] of this.front.entries()){
      light.position.copy(origins[i]);
      light.target.position.copy(light.position).add(new T.Vector3(i?spread:-spread,-dip,1));
    }
    const rear=model.brakeRearZ??-1.65;
    const equipment=model.serviceCar?.power;
    this.guides=model.serviceCar?.materials?.['Posición'];
    this.rails=equipment?.rails;
    this.neon.visible=!!this.rails;
    this.neon.position.set(0,.22,0);
    const halfTrack=(model.group.userData.track||1.44)*.42;
    for(const lamp of this.tail){
      // The stop spill sits outside the bumper. The reflected image
      // starts at the optical centre, in the scaled, sprung body frame.
      lamp.stop.set(lamp.side*halfTrack,.57,rear-.18);
      const lens=model.serviceCar?.stops?.find(p=>lamp.side*p[0]>.16);
      lamp.lens=lens?new T.Vector3().fromArray(lens):null;
      lamp.count=0;lamp.nozzle.setScalar(0);
    }
    // Cluster twin and quad outlets without losing the side pipes on the
    // roadster, or the single off-centre nozzle under the pickup.
    for(const {position,direction} of equipment?.outlets??[]){
      const lamp=this.tail[Number(position.x>0)];
      lamp.nozzle.add(position).addScaledVector(direction,.31);
      lamp.count++;
    }
    for(const lamp of this.tail)if(lamp.count)lamp.nozzle.multiplyScalar(1/lamp.count);
    if(this.air){
      this.rig.remove(this.air);
      this.air.geometry.dispose();this.air.material.dispose();
    }
    this.air=shafts(origins,this.uniforms);
    this.air.visible=false;
    this.rig.add(this.air);
  }
  update(drive,dt,dark,weather,effects,brake,depth=0,wetLamps=null){
    this.body.updateWorldMatrix(true,false);
    this.body.matrixWorld.decompose(this.rig.position,this.rig.quaternion,this.scale);
    const h=this.uniforms.lens.value.y;
    const submerged=T.MathUtils.smoothstep(depth,h*.34,h+.1);
    const fog=weather==='fog' ? 1 : weather==='rain' ? .38 : 0;
    const dim=Math.max(dark,fog*.47);
    const power=Math.min(1.65,Math.max(0,this.lens?.emissiveIntensity??1))*(1-submerged);
    const tint=this.uniforms.tint.value;
    if(this.lens?.emissive)tint.copy(this.lens.emissive).lerp(white,.62);
    else tint.set(0xfff2d6);
    for(const light of this.front){
      light.color.copy(tint);
      light.intensity=power*(1.35+dark*39+fog*12);
    }
    // Only the wet stage material consumes these two world-space lamps.
    // Always write a fresh sample, including the first frame after a cut.
    if(this.wetLamps!==wetLamps){
      this.clearReflections();
      this.wetLamps=wetLamps;
    }
    if(wetLamps){
      const onRoad=effects&&!drive.sink&&!drive.rollover&&!drive.inWater&&!drive.recovering&&
        !drive.respawned&&!drive.offStage&&drive.grounded!==false&&drive.roadSupported!==false;
      const guide=T.MathUtils.clamp(this.guides?.emissiveIntensity??0,0,1);
      // Keep the marker reflection when the pedal is released. The lens
      // itself controls it, independently of the shared exhaust spill.
      const level=onRoad?(1-submerged)*(.13*guide+.87*T.MathUtils.clamp(brake,0,1)):0;
      for(let i=0;i<2;i++){
        const {lens,stop}=this.tail[i],p=wetLamps[i];
        if(lens)p.set(lens.x,lens.y,lens.z,1).applyMatrix4(this.body.matrixWorld);
        else p.copy(this.nozzle.copy(stop).applyQuaternion(this.rig.quaternion).add(this.rig.position));
        p.w=level;
      }
    }
    const stop=brake*(1.3+dark*.85);
    for(const {light,stop:centre,nozzle,count} of this.tail){
      const flare=count?this.spill.heat*1.68:0;
      light.intensity=(stop+flare)*(1-submerged);
      light.position.copy(centre);
      light.color.copy(red);
      if(flare>0){
        const mix=flare/(stop+flare);
        light.position.lerp(this.nozzle.copy(nozzle).multiply(this.scale),mix);
        light.color.lerp(this.spill.color,mix);
      }
    }
    if(this.rails){
      this.neon.color.copy(this.rails.emissive);
      this.neon.intensity=this.rails.emissiveIntensity*(3+dark)*(1-submerged);
    }
    this.uniforms.density.value=power*(.026+.68*dim+fog*.32);
    this.air.visible=effects&&power>.001;
    this.dust.visible=this.air.visible&&dim>.04;
    this.uniforms.travel.value=(this.uniforms.travel.value+dt*(.6+(drive.speed||0))/15)%1;
  }
}
