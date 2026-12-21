import * as T from 'three';
const palette=[0x0096ff,0xff1b3c,0xffce31,0xf9fcff,0x1251fa,0xff512d];
const fract=x=>x-Math.floor(x);
const rand=i=>fract(Math.sin(i*158.339+7.59)*43117.3);

// Paint and confetti share two draws. Time is relative to the actual start/finish
// so a pause freezes the stream and a replay uses the same trajectories.
export function eventJets(area,nozzles,glow,finishOnly=false){
  const ports=nozzles.filter(p=>p.i<3);
  const sparks=finishOnly?null:startFlares(area,nozzles);
  const shower=startFlares(area,nozzles,true);
  const muzzle=finishOnly?[]:nozzles.map(p=>{
    const star=glow(area,0xff972b);
    star.position.set(p.x,p.y+.37,p.z);star.material.rotation=.2;
    return star;
  });
  const chips=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),294);
  chips.name='Confeti';chips.frustumCulled=false;area.add(chips);
  const part=new T.Object3D(),tint=new T.Color();
  for(let i=0;i<chips.count;i++)chips.setColorAt(i,tint.setHex(palette[i%palette.length]));

  const count=ports.length*48,geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry());
  geometry.instanceCount=count;
  const centers=new T.InstancedBufferAttribute(new Float32Array(count*3),3);
  const profile=new T.InstancedBufferAttribute(new Float32Array(count*3),3);
  const colors=new T.InstancedBufferAttribute(new Float32Array(count*3),3);
  geometry.setAttribute('origin',centers);geometry.setAttribute('burst',profile);
  geometry.setAttribute('color',colors);
  // Billboard corners survive at the edges of the frustum. A point sprite
  // would vanish all at once when its centre passes the edge of the lens.
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 burst,origin; varying vec2 vPaint,vPoint;\n'+shader.vertexShader
      .replace('#include <project_vertex>', `
        vec4 mvPosition=modelViewMatrix*vec4(origin,1.);
        float depth=-mvPosition.z;
        vPaint=burst.yz;
        vPoint=position.xy;
        float size=burst.x;
        vPaint.x*=smoothstep(.84,3.7,depth);
        mvPosition.xy+=position.xy*size;
        gl_Position=projectionMatrix*mvPosition;
      `);
    shader.fragmentShader='varying vec2 vPaint,vPoint;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 q=vPoint;
        float r=length(q);
        if(r>.5)discard;
        float a=atan(q.y,q.x)+vPaint.y;
        float rim=.396+.048*sin(5.*a)+.031*sin(9.*a)+.011*sin(16.*a);
        float fringe=smoothstep(.07,.33,r);
        diffuseColor.a*=vPaint.x*(1.-smoothstep(rim*.45,rim+.02,r));
        diffuseColor.rgb *= .94+.85*q.y-.48*r;
        diffuseColor.rgb += .42*max(0.,.18+q.y)*fringe;
      `);
  };
  const powder=new T.Mesh(geometry,mat);powder.frustumCulled=false;
  powder.name='Pintura PRL';area.add(powder);
  const seeds=Array.from({length:count},(_,j)=>{
    const port=ports[j%ports.length],a=rand(j),b=rand(j+count),c=rand(j+2*count);
    tint.setHex(port.s===1?0x008bff:0xff0a38).multiplyScalar(1.14+a*.55);
    colors.setXYZ(j,tint.r,tint.g,tint.b);
    return {port,a,b,c,d:rand(j+count*3)};
  });
  const fires=ports.map(p=>{
    const fire=glow(area,p.s===1?0x30b9ff:0xff4520);
    fire.position.set(p.x,p.y+.06,p.z);return fire;
  });
  // Lock the crest in world space as the gun fires. Switching cameras
  // later cannot pull an existing cloud up or down with the view.
  let crest=0;
  function update(countdown,launch,finish,height=29,fanEdge=0,clock=0){
    const ending=finish>=0,age=ending?finish:launch;
    sparks?.(ending?-1:launch);
    shower(finish);
    for(let j=0;j<muzzle.length;j++){
      const t=launch-flareBeats[nozzles[j].i],star=muzzle[j];
      star.visible=!ending&&t>=0&&t<.38;
      if(star.visible){
        star.scale.set(5.1+2*t,7.4+6*t,1);
        star.material.opacity=1.4*Math.exp(-7*t);
      }
    }
    if(age<0||ending)crest=0;
    if(!crest&&launch>=0&&!ending)crest=T.MathUtils.clamp(height*.884,7.8,45);
    const aerial=!ending&&crest>9;
    const blast=age>=0&&age<(aerial?4.38:2.5);
    chips.visible=ending&&blast;
    const smoke=countdown>0;
    powder.visible=blast||smoke;
    for(let j=0;j<fires.length;j++){
      const {i}=ports[j],flare=fires[j];
      flare.visible=blast||countdown>0&&countdown<3.1-i*.34;
      if(!flare.visible)continue;
      const scale=1+.17*Math.sin(j+age*36-countdown*23);
      flare.scale.setScalar((blast?3.2:2.88)*scale);
      flare.material.opacity=blast?Math.max(0,1-age*.67):.92;
    }
    // Small throws from the front row on the approach, reusing the finish batch.
    if(fanEdge&&!blast){
      chips.visible=true;chips.count=144;
      for(let j=0;j<chips.count;j++){
        const side=j%2?1:-1,row=Math.floor(j/2)%3;
        const a=rand(j+29),b=rand(j+58),t=(clock+row*.39+(side+1)*.14)%1.56-.15*a;
        const y=1.48+(4.7+2.4*b)*t-5.4*t*t;
        part.position.set(side*(fanEdge+1.61-(1.7+2*a)*t),y,-14+row*5+(b-.5)*4*t);
        part.rotation.set(j+9*t,t*6,11*t+j);
        part.scale.set(.16,.024,.083).multiplyScalar(t>0&&y>0?Math.min(1,t*12,(1.41-t)*6):0);
        part.updateMatrix();chips.setMatrixAt(j,part.matrix);
      }
      chips.instanceMatrix.needsUpdate=true;
      return;
    }
    chips.count=chips.instanceMatrix.count;
    if(!blast&&!smoke)return;
    for(let j=0;j<count;j++){
      const {port:p,a,b,c,d}=seeds[j];
      if(aerial&&blast){
        // Three pairs fire in sequence. Leading pellets burst near the
        // apex, then expand much more slowly into a pair of drifting banks.
        const t=age-.32*p.i-.315*a;
        const u=Math.min(1,Math.max(t,0)/(1.38+.38*c));
        const lift=u*(2-u);
        const billow=1-Math.exp(-Math.max(0,t-.61-.17*d)*2.86);
        const decay=Math.max(0,t-1.68);
        const paint=j<ports.length*32;
        const radius=paint?b*4.5:b*5.1;
        const x=p.x*(1-lift)+p.s*((2.92+c)*lift+(radius-1.84)*billow);
        const y=p.y+(crest*(.89+.135*d)-p.y)*lift-(paint?.93:2.66)*decay*decay;
        const z=p.z+(a-.5)*(.75*lift+5.7*billow)+.42*decay;
        centers.setXYZ(j,x,y,z);
        const size=paint?.42+lift*.84+billow*(1.05+c*1.91)+decay*.35:.07+d*.14;
        const opacity=(paint?.61-.19*billow:.95)*(1-T.MathUtils.smoothstep(t,2.22,3.5));
        profile.setXYZ(j,t>0?size:0,t>0?opacity:0,j+t*(.42+.37*d));
        continue;
      }
      const t=smoke?((4.1-countdown+a*1.31)%1.31):age-.083*p.i-.45*a;
      const k=1-Math.exp(-Math.max(0,t)*3.6);
      const paint=j<ports.length*32;
      const x=p.x+p.s*(k*(smoke?.24+b*.58:.26+b*1.65)+(c-.5)*t);
      const y=p.y+(smoke?t*(2.3+c):k*(2.64+2.61*c)-t*t*(paint?.92:3.57));
      centers.setXYZ(j,x,y,p.z+(2*a-1)*k*1.48);
      const visible=t>=0&&y>0&&t<(paint?1.95:1.21);
      if(smoke){
        profile.setXYZ(j,paint?.32+1.54*t:0,.48*(1-t/1.31),j+t);
        continue;
      }
      profile.setXYZ(j,visible?(paint?.5+(2.03+c)*k+t*.72:.11+b*.19):0,
        visible?paint?.71*(1-T.MathUtils.smoothstep(t,.48,1.87)):.96:0,j+t);
    }
    centers.needsUpdate=profile.needsUpdate=true;
    if(!chips.visible)return;
    for(let j=0;j<chips.count;j++){
      const p=ports[j%ports.length],a=rand(j+4),b=rand(j+39),c=rand(j+93);
      const t=age-.075*p.i-.31*a,k=1-Math.exp(-Math.max(t,0)*2.81);
      const y=p.y+(4+4*c)*k-2.16*t*t;
      part.position.set(p.x-p.s*(.4+6*b)*k+.37*Math.sin(7*t+j),y,p.z+(a-.45)*9*k);
      part.rotation.set(j+8*t,4*t+j,7*t);
      part.scale.set(.184,.026,.092).multiplyScalar(t>0&&y>.06?Math.min(1,(2.5-age)*3):0);
      part.updateMatrix();chips.setMatrixAt(j,part.matrix);
    }
    chips.instanceMatrix.needsUpdate=true;
  }
  return update;
}

// Four paired volleys share the race clock with the short sound accents.
// Spawn high-speed flares in world space; the glowing tail lies along the
// projected velocity, even when the replay is viewed from the side.
export const flareBeats=[.085,.46,.835,1.21];
export function startFlares(area,ports,finish=false){
  const count=ports.length*64;
  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry());
  const launch=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
  const motion=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
  for(let j=0;j<count;j++){
    const p=ports[j%ports.length],lead=j<ports.length,fan=j<ports.length*8;
    const spread=fan?3.65:7.2;
    const start=flareBeats[p.i]+(lead?0:rand(j)*(finish?.59:.26));
    launch.setXYZW(j,p.x,p.y,p.z,start);
    const lift=lead?27:fan?20+rand(j*9)*6:9+rand(j*6)*13;
    motion.setXYZW(j,-p.s*((finish?1.85:3.6)+(rand(j+8)-.48)*spread),finish?lift*.75:lift,
      (rand(j+62)-.5)*spread,lead?1:fan?.58:rand(j+12)*.38+.05);
  }
  geo.instanceCount=count;geo.setAttribute('launch',launch);geo.setAttribute('motion',motion);
  const clock={value:-1};
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock},
    vertexShader:`
      attribute vec4 launch,motion;
      uniform float clock;
      varying vec2 spot;
      varying float light,hot;
      void main(){
        float t=max(0.,clock-launch.w);
        vec3 path=launch.xyz+motion.xyz*t;
        path.y-=13.5*t*t;
        hot=motion.w;
        vec4 p=modelViewMatrix*vec4(path,1.);
        vec3 velocity=mat3(modelViewMatrix)*(motion.xyz-vec3(0.,27.*t,0.));
        vec2 dir=normalize(velocity.xy+vec2(.001,0.));
        vec2 axis=vec2(dir.y,-dir.x);
        float width=.092+.186*hot;
        float tail=.15+.089*length(velocity.xy)*hot;
        p.xy+=axis*position.x*width+dir*(uv.y-.8)*tail;
        float life=.46+.57*hot;
        spot=uv;
        light=step(launch.w,clock)*(1.-smoothstep(life*.57,life,t));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 spot;
      varying float light,hot;
      void main(){
        float k=abs(spot.x-.5)*2.;
        float a=(1.-smoothstep(.04,1.,k))*smoothstep(0.,.82,spot.y)*(1.-smoothstep(.79,1.,spot.y));
        vec3 glow=mix(vec3(1.,.23,.012),vec3(1.,.89,.48),spot.y*hot);
        gl_FragColor=vec4(glow*(1.55+hot),a*light);
        #include <colorspace_fragment>
      }`
  });
  const sparks=new T.Mesh(geo,mat);sparks.name=finish?'Lluvia de meta':'Bengalas';sparks.frustumCulled=false;sparks.renderOrder=3;
  area.add(sparks);
  return elapsed=>{
    clock.value=elapsed;
    sparks.visible=elapsed>=flareBeats[0]&&elapsed<flareBeats.at(-1)+1.31;
  };
}
