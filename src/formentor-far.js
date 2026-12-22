import * as T from 'three';

const iron=0x1e3341,brass=0xeea653,ivory=0xfff3d9,marble=0xd3b19b;
const tau=2*Math.PI,heading=-.118,focus=21.93;

// Far de Formentor, white house and tower, a group of four every 20 s.
// The clock is on the tape. Seeking to the same instant restores the same
// heading, lantern intensity and fog shaft, without a moving shadow map.
function optic(root,p){
  const strength={value:1};
  const cone=new T.CylinderGeometry(13,.63,188,24,1,true).translate(0,94,0).rotateX(Math.PI/2);
  const beam=new T.Mesh(cone,new T.ShaderMaterial({
    uniforms:{strength},side:T.BackSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying float axis,falloff,fan;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        axis=position.z/188.;
        fan=position.y/mix(.63,13.,axis);
        falloff=abs(dot(normalMatrix*normal,normalize(v.xyz)));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying float axis,falloff,fan;
      uniform float strength;
      void main(){
        float core=1.-smoothstep(.13,.91,abs(fan));
        float veil=.97+.024*cos(43.*fan)+.013*sin(21.*fan+axis);
        float front=smoothstep(.025,.37,falloff);
        float a=pow(1.-clamp(axis,0.,1.),1.42)*(.031+.126*front+.28*falloff);
        vec3 gold=mix(vec3(1.,.61,.18),vec3(1.,.82,.41),core);
        gl_FragColor=vec4(gold,a*strength*1.22*veil);
      }`
  }));
  const flare=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShaderMaterial({
    uniforms:{strength},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying vec2 xy;
      void main(){
        xy=uv*2.-1.;
        vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
        v.z+=2.07;
        v.xy+=position.xy;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform float strength;
      varying vec2 xy;
      void main(){
        float r=length(xy);
        float haze=pow(max(0.,1.-r),2.78);
        float star=exp(-96.*abs(xy.y))+.22*exp(-89.*abs(xy.x));
        float f=(.69*haze+.81*star*(1.-min(1.,r)))*strength;
        gl_FragColor=vec4(1.,.684,.206,f);
      }`
  }));
  beam.name='formentor-haz-giratorio';flare.name='formentor-destello';
  for(const mesh of [beam,flare]){
    mesh.position.copy(p);mesh.updateMatrix();mesh.renderOrder=3;root.add(mesh);
  }
  return (pose,time,fx)=>{
    const near=(pose.x-p.x)**2+(pose.z-p.z)**2<390**2;
    beam.visible=flare.visible=near;
    if(!near)return;
    const t=fx===false?3.2:(time%20+20)%20;
    let light=.84;
    for(let i=0;i<4;i++)light+=.58*Math.exp(-((t-.8-2.15*i)**2)*8);
    strength.value=light;
    beam.rotation.y=2.33+t*tau/20;
    beam.updateMatrix();
  };
}

// White limewash, worn sandstone surrounds and blue light grazing the
// seaward faces. The optical housing uses the same highlights, so the
// flash across the dome and the lightning along the cliff stay in sync.
function litStone(origin,u,metal=false){
  const material=new T.MeshLambertMaterial();
  material.customProgramCacheKey=()=>metal?'formentor-coure':'formentor-plaster';
  material.onBeforeCompile=s=>{
    s.uniforms.farBase={value:new T.Vector3(origin.x,origin.y,origin.z)};
    s.uniforms.farFlash=u.bolt;
    const varying='varying vec3 vFar,vFace;\n';
    s.vertexShader=varying+'uniform vec3 farBase;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vFar=(instanceMatrix*vec4(position,1.)).xyz-farBase;
      vFace=normalize(mat3(instanceMatrix)*normal);
    `);
    s.fragmentShader=varying+'uniform float farFlash;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 n=normalize(vFace);
      float sea=max(0.,dot(n,vec3(-.96,.29,-.04)));
      float edge=pow(sea,3.7);
      float front=clamp(-n.z,0.,1.);
      float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.);
      float reflected=.91+.61*farFlash;
      vec3 blue=vec3(.092,.285,.502)*reflected;
      ${metal?`
        outgoingLight*=.58;
        outgoingLight+=vec3(.035,.039,.051)*(.46+.45*front)
          +blue*(.62*edge+.49*rim)*smoothstep(-.11,.31,sea)
          +vec3(.132,.061,.019)*max(0.,n.x)*front;
      `:`
        float low=1.-smoothstep(7.7,8.4,vFar.y);
        float shadow=smoothstep(.01,1.52,vFar.y);
        float shaft=smoothstep(8.35,9.3,vFar.y);
        float side=clamp(.5-.139*vFar.x,0.,1.);
        const float co=${Math.cos(heading)},si=${Math.sin(heading)};
        vec3 p=vec3(co*vFar.x-si*vFar.z,vFar.y,co*vFar.z+si*vFar.x);
        float rake=pow(.5+.5*cos(1.975*p.x),4.)*low;
        float patio=1.-smoothstep(2.85,3.35,p.y);
        float halo=.52*exp(-.55*abs(vFar.y-${focus}));
        vec3 honey=vec3(.34,.151,.042)*(.12+.26*rake+halo+.19*patio);
        vec3 sky=vec3(.103,.134,.217)+vec3(.127,.081,.052)*front;
        vec3 wash=(sky+honey)*(.46+.49*shadow);
        float wet=.39*edge+rim*side*shaft*.47+.081*sea;
        wash+=blue*wet;
        wash+=vec3(.131,.282,.453)*farFlash*(.4+.5*sea);
        vec2 stone=vec2(mix(p.x,p.z,abs(n.x))*.97,p.y*2.28);
        stone.x+=floor(stone.y)*.5;
        vec2 seam=abs(fract(stone)-.5);
        float joint=max(smoothstep(.467,.495,seam.x),smoothstep(.452,.49,seam.y));
        float block=fract(dot(floor(stone),vec2(.337,.779)));
        wash*=1.+low*(1.-abs(n.y))*(.145*(block-.46)-.25*joint)*(1.-smoothstep(.18,.75,fwidth(stone.y)));
        float band=fract(vFar.y*2.14);
        float mortar=1.-smoothstep(.027,.055+fwidth(band),abs(band-.49));
        wash*=1.-.074*mortar*shaft;
        float top=smoothstep(.868,.97,n.y);
        vec3 roof=vec3(.52,.39,.39)+farFlash*.44;
        outgoingLight=.195*outgoingLight+diffuseColor.rgb*mix(wash,roof,top);
      `}
      #include <opaque_fragment>
    `);
  };
  return material;
}

// Mallorcan timber shutters. The slats merge to a single green panel
// from the road, with the reveal still visible from the staircase.
function shutters(u){
  return new T.ShaderMaterial({
    uniforms:{flash:u.bolt},
    vertexShader:`
      varying vec2 panel;
      varying vec3 paint;
      void main(){
        panel=uv;
        paint=instanceColor*(.87+.13*abs(normal.z));
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float flash;
      varying vec2 panel;
      varying vec3 paint;
      void main(){
        vec2 edge=min(panel,1.-panel);
        float slat=panel.y*21.;
        float vane=sin(slat*6.283185)*(1.-smoothstep(.13,.5,fwidth(slat)));
        float inner=smoothstep(.04,.06,min(edge.x,.98*edge.y));
        gl_FragColor=vec4(paint*(.28+inner*(.17+.16*vane)+.78*flash),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

function windows(){
  return new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying vec2 pane;
      void main(){
        pane=2.*uv-1.;
        vec4 p=modelViewMatrix*instanceMatrix[3];
        p.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 pane;
      void main(){
        float core=max(0.,1.-dot(pane,pane));
        gl_FragColor=vec4(1.,.46,.072,.41*core*core*core);
      }`
  });
}

// In the PNOA aerial the square roof abuts the cliff. The road approaches
// the SW corner, a stair turns onto a second flight along the sea wall.
// Rotate the whole forecourt as one, keeping a 12 m clear braking lane.
const landing=3.24,roofLine=7.83;
const lime=0xf5dfb9,stone=0xb69c81,green=0x346458,zinc=0x546476;

function spindle(){
  // Four broad faces read clearly against the dark recess behind the rail.
  const profile=[[.105,0],[.111,.22],[.053,.485],[.096,.69]];
  const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),4);
  return g.rotateY(Math.PI*.25);
}

function terrace(shape){
  const wall=shape('plaster'),picket=shape('spindle'),box=shape('box');
  // The wide foundation carries the house and the much narrower café wing.
  wall(0,.94,0,23.2,4.35,24.5,stone,0,true);
  wall(0,landing-.26,0,23.54,.21,24.78,marble);
  wall(0,landing-.085,0,23.64,.17,24.87,lime);
  const corners=new Set();
  function rail(x1,z1,y1,x2,z2,y2=y1){
    const dx=x2-x1,dz=z2-z1,dy=y2-y1,length=Math.hypot(dx,dz);
    const yaw=Math.atan2(dx,dz),pitch=-Math.atan2(dy,length);
    const n=Math.round(length/.409);
    for(let i=0;i<=n;i++){
      const t=i/n,x=x1+dx*t,z=z1+dz*t,y=y1+dy*t;
      if(!i||i===n||i%10===0){
        // Adjoining flights share a single newel and cap.
        const key=Math.round(x*100)+','+Math.round(z*100);
        if(corners.has(key))continue;
        corners.add(key);
        wall(x,y+.51,z,.37,1.055,.37,marble,yaw);
        wall(x,y+1.05,z,.413,.108,.413,lime,yaw);
      }else picket(x,y+.172,z,1,1,1,lime,yaw);
    }
    for(const h of [.075,.938])
      wall(x1+dx*.5,y1+dy*.5+h,z1+dz*.5,.31,.169,Math.hypot(length,dy),lime,yaw,false,0,pitch);
  }
  const front=-12.16;
  rail(-11.47,front,landing,1.35,front);
  rail(4.4,front,landing,11.47,front);
  rail(-11.47,front,landing,-11.47,12.12);
  rail(11.47,front,landing,11.47,12.12);
  wall(0,landing+.455,12.12,23.2,.92,.35,marble);
  wall(0,landing+.948,12.12,23.34,.14,.42,lime);
  // Low flight beside the road, broad level elbow, upper flight. Give
  // treads a solid riser all the way down to the forecourt.
  for(let i=0;i<9;i++){
    const h=.18*(i+1);
    wall(-5.6+(i+.5)*.37,h*.5-.09,-17.35,.373,h+.18,2.88,marble);
    wall(-5.6+(i+.5)*.37,h-.028,-17.35,.402,.061,2.95,lime);
    wall(2.88,.72+h*.5,-15.73+(i+.5)*.375,3.04,h+1.8,.383,marble);
    wall(2.88,1.59+h,-15.73+(i+.5)*.375,3.09,.064,.412,lime);
  }
  wall(1.09,.7,-17.27,6.74,1.78,3.12,stone);
  wall(1.09,1.56,-17.27,6.79,.12,3.18,lime);
  rail(-5.63,-18.68,.04,-2.27,-18.68,1.62);
  rail(-2.27,-18.68,1.62,4.33,-18.68);
  rail(4.33,-18.68,1.62,4.33,-15.72);
  for(const x of [1.47,4.33])rail(x,-15.72,1.62,x,-12.29,landing);
  // Recessed iron service gate and the blue ceramic plaque.
  wall(-7.3,1.36,-12.34,2,2.93,.27,lime);
  box(-7.3,1.28,-12.5,1.63,2.67,.1,iron);
  for(let j=-4;j<=4;j++)box(-7.3+j*.16,1.21,-12.59,.05,2.41,.054,zinc);
  wall(-4.83,2.07,-12.33,1.34,.4,.15,ivory);
  box(-4.83,2.07,-12.43,1.26,.33,.06,0x17426d);
}

function keeper(shape){
  const wall=shape('plaster'),trim=shape('box'),glass=shape('glow'),light=shape('halo');
  const shutter=shape('shutter'),h=roofLine-landing;
  wall(0,landing+h*.5,0,18.42,h,18.42,0xf5e4ce,0,true);
  for(const [y,w,dy,color] of [[3.52,18.72,.47,marble],[7.54,18.72,.19,stone],[7.76,19.1,.26,lime],
    [7.95,18.65,.18,stone],[8.02,18.28,.19,0xd35846]])
    wall(0,y,0,w,dy,w,color);
  // A low four-sided red catchment roof, mostly hidden behind its parapet
  // at road level, and the two small dark banks of photovoltaic panels.
  for(let k=0;k<4;k++){
    const a=k*tau/4,s=Math.sin(a),c=Math.cos(a);
    wall(9.03*s,8.17,9.03*c,18.4,.51,.34,lime,a);
    wall(8.81*s,8.128,8.81*c,17.4,.047,.09,marble,a);
    for(let j=-4;j<=4;j++)trim(9.212*s+j*c*1.88,8.17,9.212*c-j*s*1.88,.025,.44,.03,stone,a);
  }
  for(const x of [4.1,6.12]){
    trim(x,8.35,-4.12,1.96,.11,4.82,zinc,0,false,0,-.074);
    for(let j=-1;j<=1;j++)trim(x,8.427+j*.117,-4.12+j*1.59,1.81,.06,1.51,0x182940,0,false,0,-.074);
  }
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      for(let j=0;j<9;j++){
        const w=j%2?.61:.82;
        wall(side*(9.27-w*.5),3.88+j*.43,end*(9.27-w*.5),w,.422,w,marble);
      }
      trim(side*7.89,5.54,end*9.29,.116,4.59,.13,zinc);
    }
    for(let j=-2;j<=2;j++){
      const x=j*3.18,door=j===-2&&side<0;
      const w=door?1.54:1.15,y=door?4.71:5.54,wh=door?2.91:2.08;
      wall(x,y,side*9.253,w+.385,wh+.38,.222,marble);
      trim(x,y,side*9.397,w,wh,.14,iron);
      wall(x,y+wh*.5+.17,side*9.378,w+.53,.166,.36,lime);
      if(door){
        trim(x,6.75,-9.41,2.05,.48,.14,iron);
        trim(x,6.75,-9.51,1.73,.062,.025,brass);
        glass(x,5.73,-9.511,1.22,.46,.04,0xffcb74);
      }else{
        if(j===0||j===2||side>0&&j===-2){
          glass(x,y,side*9.49,w*.866,wh-.18,.055,0xffc46d);
          light(x,y,side*9.57,3.07,4.52,.01,ivory,side>0?0:Math.PI);
          for(const k of [-1,1])shutter(x+k*.896,y,side*9.35,.55,wh,.205,green);
          trim(x,y,side*9.54,.061,wh,.09,iron);
          trim(x,y+.33,side*9.54,w,.074,.09,iron);
        }else for(const k of [-1,1])shutter(x+k*.281,y,side*9.46,.538,wh,.096,green);
        wall(x,4.397,side*9.39,1.59,.13,.41,lime);
      }
      wall(side*9.254,5.53,x,.215,2.51,1.57,marble);
      trim(side*9.37,5.53,x,.158,2.14,1.16,iron);
      if(j===-1||j===2){
        glass(side*9.48,5.53,x,.068,1.97,.983,0xffba57);
        for(const sign of [-1,1])shutter(side*9.38,5.53,x+sign*.94,.18,2.14,.55,green);
        trim(side*9.54,5.53,x,.12,2.14,.06,iron);
        trim(side*9.54,5.86,x,.12,.08,1.16,iron);
      }else for(const k of [-1,1])shutter(side*9.455,5.53,x+k*.285,.096,2.14,.54,green);
      wall(side*9.39,4.397,x,.41,.13,1.59,lime);
    }
  }
  // Square ventilation stack and small roof aerial above the café.
  wall(7.49,9.42,-7.3,1.75,2.67,1.76,ivory);
  trim(7.49,10.18,-8.19,1.16,.33,.08,iron);
  wall(7.49,10.75,-7.3,1.98,.2,1.99,marble);
  trim(7.49,11.68,-7.3,.069,1.86,.069,zinc);
  for(const x of [-7.72,-5.02]){
    trim(x,6.16,-9.48,.29,.51,.301,iron);
    glass(x,6.17,-9.5,.23,.37,.31,0xffd686);
  }
  // Entry lights under the stone balustrade.
  for(const x of [-9.49,-1.2,7.13]){
    trim(x,2.51,-12.41,.29,.49,.32,iron);
    glass(x,2.52,-12.443,.235,.36,.33,0xffc074);
    light(x,2.5,-12.66,3.2,3.9,.01,ivory,Math.PI);
  }
  shape('pool')(-6.34,.059,-17.75,13,1,9,ivory);
  shape('pool')(-12.28,.047,-1.87,8.96,1,21,ivory);
}

function tower(shape){
  const ring=(type,y,d,h,color)=>shape(type)(0,y,0,d,h,d,color);
  const bar=shape('roof'),box=shape('box');
  // Smooth white shaft. The entrance side has no repeated lit windows.
  ring('shaft',12.79,6.45,9.52,ivory);
  ring('gallery',8.37,6.69,.45,marble);
  ring('gallery',8.68,6.59,.18,ivory);
  ring('gallery',18.73,4.78,2.67,ivory);
  for(const [y,d,h,color] of [
    [17.02,5.94,.18,marble],[17.22,6.31,.24,ivory],[17.42,6.77,.2,stone],[17.64,6.99,.27,lime],
    [19.25,4.94,.2,marble],[19.46,5.31,.24,ivory],[19.66,5.78,.17,stone],[19.85,5.95,.23,ivory],
    [20.31,3.98,.83,marble],[20.67,4.09,.18,ivory]
  ])ring('gallery',y,d,h,color);
  box(0,18.55,-2.36,.98,1.56,.17,marble);
  box(0,18.55,-2.443,.81,1.42,.09,green);
  shape('glow')(0,18.92,-2.505,.617,.38,.04,0xffd69c);
  for(const [y,r,n] of [[17.735,3.34,26],[19.935,2.838,24]]){
    const l=2*r*Math.tan(Math.PI/n);
    for(let i=0;i<n;i++){
      const a=i*tau/n,s=Math.sin(a),c=Math.cos(a);
      bar(r*s,y+.53,r*c,.055,1.1,.055,iron,a);
      for(const h of [.435,1.045])bar(r*s,y+h,r*c,l+.025,.067,.061,zinc,a);
    }
  }
  // The lens sits inside a diamond lattice. Each diagonal is a chord,
  // so its two ends meet the rings even at very oblique viewing angles.
  ring('lantern',20.754,4.1,.149,iron);
  ring('lens',focus,3.59,2.255,0xffca71);
  for(let i=0;i<8;i++)ring('lens',20.979+i*.274,3.644,.064,0xffe6a1);
  const step=tau/12,r=1.959*Math.cos(step*.5),dx=2*1.959*Math.sin(step*.5);
  for(let i=0;i<12;i++){
    const a=step*(i+.5),s=Math.sin(a),c=Math.cos(a);
    for(const dir of [-1,1]){
      bar(r*s,focus,r*c,.079,Math.hypot(dx,2.31),.075,zinc,a,false,dir*Math.atan2(dx,2.31));
    }
  }
  ring('lantern',23.102,4.11,.15,iron);
  ring('lantern',23.231,4.253,.138,zinc);
  ring('cap',23.28,4.06,2.66,0x59798b);
  ring('lantern',24.578,.645,.29,brass);
  ring('lantern',25.222,.087,1.26,iron);
  bar(0,25.19,0,1.23,.077,.081,zinc);
  box(.47,25.23,0,.343,.337,.043,brass);
  ring('lens',25.905,.119,.162,0xff8844);
}

// Two small tiled utility bays against the landward bank, south of the
// tower. They sit below the main cornice and well clear of the finish.
function service(b,f){
  const place=(type,x,y,z,w,h,d,c,roll=0)=>b.place(type,f.point(x,y,z),w,h,d,c,roll,0,f.angle);
  for(const [i,x] of [-12.85,-8.67].entries()){
    const z=34.55+1.67*i,y=2.89+.44*i;
    place('plaster',x,y*.5-.34,z,4.16,y+.68,7.88,0xe6d6c1);
    place('plaster',x,.26,z,4.24,.61,7.99,stone);
    place('gable',x,y,z,4.16,.71,7.86,ivory);
    for(const k of [-1,1]){
      place('box',x+1.063*k,y+.349,z,2.255,.14,8.35,0xc47a53,-k*.326);
      place('box',x+.963*k,1.49,z-3.98,.887,1.48,.19,green);
      if(k<0)place('glow',x+.963*k,1.49,z-4.092,.716,1.32,.08,0xffbf6c);
    }
    place('plaster',x,y+.69,z,.23,.184,8.45,0xdc9166);
    place('box',x+2.106,1.21,z,.141,2.44,1.61,green);
  }
  place('pool',-10,.052,29,9,1,11,ivory);
}

export function keeperFrame(batch,c){
  return batch.frame(c.length+36.3,20.78,0,heading);
}

export function lighthouse(kit,u){
  const {c,root,types}=kit;
  const b=kit.batch('far',{reach:396});
  const f=keeperFrame(b,c);
  const origin=f.p;
  const chalk=litStone(origin,u),bronze=litStone(origin,u,true);
  types.spindle=[spindle(),chalk];
  types.shutter=[types.box[0],shutters(u)];
  types.plaster=[new T.BoxGeometry(),chalk];
  types.roof=[new T.BoxGeometry(),bronze];
  const section=new T.Shape();
  section.moveTo(-.5,0);section.lineTo(0,1);section.lineTo(.5,0);section.closePath();
  const gable=new T.ExtrudeGeometry(section,{depth:1,bevelEnabled:false}).translate(0,0,-.5);
  types.gable=[gable,chalk];
  types.halo=[new T.PlaneGeometry(),windows()];
  types.pool=[new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying vec2 xy;
      void main(){
        xy=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 xy;
      void main(){
        float core=max(0.,1.-dot(xy,xy));
        gl_FragColor=vec4(1.,.595,.17,.34*pow(core,3.));
      }`
  })];
  types.shaft=[new T.CylinderGeometry(.449,.5,1,40),chalk];
  types.gallery=[new T.CylinderGeometry(.5,.5,1,32),chalk];
  types.lantern=[new T.CylinderGeometry(.5,.5,1,32),bronze];
  types.cap=[new T.SphereGeometry(.5,24,8,0,tau,0,Math.PI*.5),bronze];
  // The housing closes both ends of the Fresnel bands.
  types.lens=[new T.CylinderGeometry(.5,.5,1,24,1,true),new T.MeshBasicMaterial({toneMapped:false})];
  const detail=kit.batch('far',{reach:115});
  const shape=type=>(x,y,z,w,h,d,color,turn=0,solid=false,roll=0,pitch=0)=>{
    const group=type==='spindle'?detail:b;
    group.place(type,f.point(x,y,z),w,h,d,color,roll,pitch,f.angle+turn,solid);
  };
  terrace(shape);
  keeper(shape);
  tower(shape);
  service(b,b.frame(c.length));
  detail.done();
  b.done();
  for(const mesh of root.children)if(mesh.geometry===types.spindle[0]||mesh.material===types.pool[1]||mesh.material===types.halo[1])
    mesh.castShadow=false;
  return optic(root,f.point(0,focus,0));
}
