import * as T from 'three';

const iron=0x1e3341,brass=0xeea653,ivory=0xfff3d9,marble=0xd3b19b;
const tau=2*Math.PI;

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
        float a=pow(1.-clamp(axis,0.,1.),1.42)*(.049+.16*front+.39*falloff);
        vec3 gold=mix(vec3(1.,.61,.18),vec3(1.,.82,.41),core);
        gl_FragColor=vec4(gold,a*strength*1.22*veil);
      }`
  }));
  const flare=new T.Mesh(new T.PlaneGeometry(18,18),new T.ShaderMaterial({
    uniforms:{strength},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying vec2 xy;
      void main(){
        xy=uv*2.-1.;
        vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
        v.z+=1.75;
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
      vec3 blue=vec3(.036,.427,.758)*reflected;
      ${metal?`
        outgoingLight*=.39;
        outgoingLight+=vec3(.035,.039,.051)*(.46+.45*front)
          +blue*(.62*edge+.49*rim)*smoothstep(-.11,.31,sea)
          +vec3(.132,.061,.019)*max(0.,n.x)*front;
      `:`
        float low=1.-smoothstep(4.58,5.74,vFar.y);
        float shadow=smoothstep(.01,1.52,vFar.y);
        float shaft=smoothstep(5.1,6.2,vFar.y);
        float side=clamp(.5-.139*vFar.x,0.,1.);
        float rake=pow(.5+.5*cos(2.34*vFar.x+.13),4.)*low;
        float halo=.52*exp(-.55*abs(vFar.y-19.6));
        vec3 honey=vec3(.34,.151,.042)*(.092+.31*rake+halo);
        vec3 sky=vec3(.074,.086,.144)+vec3(.128,.066,.026)*front;
        vec3 wash=(sky+honey)*(.46+.49*shadow);
        float wet=.74*edge+rim*side*shaft*.57+.14*sea;
        wash+=blue*wet;
        wash+=vec3(.131,.282,.453)*farFlash*(.4+.5*sea);
        float band=fract(vFar.y*2.14);
        float mortar=1.-smoothstep(.027,.055+fwidth(band),abs(band-.49));
        wash*=1.-.074*mortar*shaft;
        outgoingLight=.11*outgoingLight+diffuseColor.rgb*wash;
      `}
      #include <opaque_fragment>
    `);
  };
  return material;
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

// The lateral dwellings have their own sloping copper roofs, gables,
// storm shutters and a lit lower room. Both sit outside the run-out.
function keepers(b,f,z0,shape){
  const wall=shape('plaster'),trim=shape('box'),glass=shape('glow'),light=shape('halo');
  for(const side of [1,-1]){
    const x=side>0?13.69:-27.47,z=side>0?3.15:7.84;
    const w=6.05,d=7.18;
    wall(x,-.59,z,w+.72,1.76,d+.54,marble);
    wall(x,2.04,z,w,3.93,d,ivory);
    wall(x,.42,z,w+.29,.46,d+.31,marble);
    shape('gable')(x,3.98,z,w,1.34,d,ivory);
    for(const k of [-1,1]){
      const p=f.point(x+k*1.58,4.64,z+z0);
      b.place('roof',p,3.63,.18,d+.49,0x826255,-k*.417,0,f.angle);
      for(let i=0;i<7;i++)
        wall(x+k*2.89,.86+.472*i,z-d/2,.43,.43,.29,marble);
      trim(x+3.12*k,2.13,z,.14,3.96,d+.04,0x405261);
      for(const a of [-1.54,1.54]){
        const xx=x+k*3.19,lit=k===1&&a<0;
        wall(xx,2.18,z+a,.13,2.16,1.21,marble);
        trim(xx+k*.084,2.18,z+a,.15,1.93,1.04,iron);
        if(lit)glass(xx+k*.18,2.18,z+a,.051,1.62,.82,0xffb63e);
        trim(xx+k*.22,2.49,z+a,.042,.061,1.03,iron);
      }
    }
    const y=side<0?2.06:1.82,h=side<0?1.94:2.61;
    wall(x,y,z-3.65,1.74,h+.21,.26,marble);
    trim(x,y,z-3.81,1.45,h,.12,iron);
    if(side<0){
      glass(x,y,z-3.9,1.18,h-.19,.053,0xffcc64);
      light(x,y,z-4.03,3.97,4.62,.01,0xffffff);
    }else glass(x,y,z-3.9,1.17,h-.19,.043,0x142c2d);
    trim(x,y,z-3.95,.087,h,.079,iron);
    trim(x,2.49,z-3.95,1.45,.081,.079,iron);
    if(side>0){
      wall(9.36,1.21,3.68,3.27,2.56,4.42,ivory);
      wall(9.36,2.51,3.68,3.42,.17,4.61,marble);
      trim(9.36,1.13,1.39,1.16,2.16,.29,iron);
    }
  }
}

export function lighthouse(kit,u){
  const {c,root,types}=kit;
  const b=kit.batch('far',{reach:396});
  // The festival leaves the last 18 m on either side of the road to the
  // spectators and the service trucks. The keeper's house is on the apron
  // beyond the timing line, slightly off axis to keep the run-out clear.
  const f=b.frame(c.length,15.15,0,.053);
  const z0=31;
  const origin=f.point(0,0,z0);
  const chalk=litStone(origin,u),bronze=litStone(origin,u,true);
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
  types.shaft=[new T.CylinderGeometry(.416,.5,1,40),chalk];
  types.gallery=[new T.CylinderGeometry(.5,.5,1,40),chalk];
  types.lantern=[new T.CylinderGeometry(.5,.5,1,32),bronze];
  types.cap=[new T.SphereGeometry(.5,28,10,0,tau,0,Math.PI*.5),bronze];
  types.lens=[new T.CylinderGeometry(.5,.5,1,28),new T.MeshBasicMaterial({toneMapped:false})];
  const shape=type=>(x,y,z,w,h,d,color,turn=0,solid=false)=>
    b.place(type,f.point(x,y,z0+z),w,h,d,color,0,0,f.angle+turn,solid);
  const box=shape('box'),wall=shape('plaster'),glass=shape('glow'),light=shape('halo');
  const ring=(type,y,d,h,color)=>shape(type)(0,y,0,d,h,d,color);

  // Stepped plinth, whitewashed keeper's house with a flat roof terrace,
  // honey sandstone quoins, sunken shuttered windows and copper gutters.
  wall(0,-.55,0,16.6,1.98,17.4,marble,0,true);
  wall(0,2.59,0,15.6,4.57,16,ivory,0,true);
  for(const [y,w,h,color] of [[.61,16,.37,marble],[4.52,16.05,.27,marble],[4.87,16.27,.32,ivory],[5.07,15.98,.16,marble]])
    wall(0,y,0,w,h,w+.38,color);
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      for(let i=0;i<9;i++){
        const w=i%2?.51:.72;
        wall(side*(7.93-w*.5),.96+i*.41,end*(8.13-w*.5),w,.379,w,marble);
      }
      box(7.06*side,2.59,end*8.09,.13,4.34,.11,iron);
    }
    for(let i=-2;i<=2;i++){
      const a=i*2.69,door=i===0&&side<0;
      const w=door?1.75:1.14,h=door?2.91:2.15,y=3.52-h*.5;
      wall(a,y,8.076*side,w+.33,h+.36,.23,marble);
      box(a,y,8.21*side,w,h,.09,iron);
      if(door||i===-1){
        glass(a,y,8.27*side,w*.84,h-.17,.08,0x11282a);
      }else{
        glass(a,y,8.27*side,w*.84,h-.17,.08,0xffbe48);
        light(a,y,8.43*side,3.55,4.69,.01,0xffffff);
      }
      box(a,y,8.33*side,.068,h,.07,iron);
      box(a,2.91,8.33*side,w,.07,.07,iron);
      wall(side*7.87,2.49,a,.23,2.48,1.49,marble);
      box(side*8.01,2.49,a,.11,2.15,1.14,iron);
      glass(side*8.08,2.49,a,.09,1.95,.93,0xffbd6e);
      box(side*8.13,2.49,a,.12,2.16,.063,iron);
      for(const sign of [-1,1])box(side*8.04,2.49,a+sign*.92,.17,2.18,.55,0x467778);
    }
    for(let i=-5;i<=5;i++){
      box(i*1.46,5.5,side*7.72,.06,.78,.06,iron);
      box(side*7.54,5.5,i*1.46,.06,.78,.06,iron);
    }
    for(const y of [5.46,5.87]){
      box(0,y,side*7.72,15.18,.064,.068,iron);
      box(side*7.54,y,0,.068,.064,15.46,iron);
    }
  }
  keepers(b,f,z0,shape);
  for(let i=0;i<4;i++)wall(0,.08+i*.14,-9.41+i*.34,3.39,.18+i*.27,.39,marble);
  // Warm apron lights and the old stone boundary above the sea. Keep
  // these outside the audience, starting behind the end of the stands.
  shape('pool')(0,.06,-11,25,1,16,0xffffff);
  shape('pool')(-8,.06,-5,11,1,20,0xffffff);
  for(const side of [-1,1]){
    glass(side*1.71,2.91,-8.37,.19,.52,.19,0xffdd8d);
    box(side*1.71,3.22,-8.37,.31,.1,.29,iron);
    for(let j=0;j<(side>0?6:1);j++){
      const x=side<0?-9.07:10.16+j*1.96;
      wall(x,.26,-9.17,1.95,.93,.61,marble);
      wall(x,.79,-9.17,2,.13,.64,ivory);
    }
  }
  for(const side of [-1,1]){
    const target=side>0?26.4:-11;
    const {rod,glow}=b.frame(c.length,target);
    for(const z of [16.6,29,42]){
      rod(0,1.03,z,.177,2.17,.177,iron);
      glow(0,2.14,z,.26,.29,.26,0xffdc83);
      rod(0,2.35,z,.451,.11,.451,iron);
    }
  }
  for(const side of [-1,1]){
    wall(side*1.22,2.41,-8.31,.34,3.7,.37,ivory);
    wall(side*5.6,5.8,3.9,1.21,1.61,1.07,ivory);
    wall(side*5.6,6.66,3.9,1.42,.25,1.22,marble);
  }
  wall(0,4.01,-8.37,3.04,.29,.86,marble);
  ring('shaft',10.87,5.83,11.73,ivory);
  ring('gallery',5.64,6.39,1.07,marble);
  ring('gallery',6.29,6.17,.28,ivory);
  for(const [y,d,h,color] of [[15.53,5.25,.29,marble],[15.83,5.58,.32,ivory],[16.24,5.99,.49,marble],
    [16.53,6.43,.24,ivory],[16.79,6.73,.31,marble]])ring('gallery',y,d,h,color);
  ring('lantern',17.61,4.57,1.57,iron);
  for(const [i,y] of [7.9,11.41,14.03].entries()){
    const r=2.84-.12*i;
    wall(0,y,-r,.98,1.68,.23,marble);
    box(0,y,-r-.152,.72,1.42,.09,iron);
    glass(0,y,-r-.208,.57,1.27,.04,0xffbf48);
    light(0,y,-r-.33,2.68,3.71,.01,0xffffff);
    box(0,y,-r-.24,.068,1.4,.04,iron);
    box(0,y+.28,-r-.24,.72,.067,.04,iron);
  }
  // Two rings of gallery rails, lantern mullions and Fresnel rings.
  for(let i=0;i<32;i++){
    const a=i*tau/32,s=Math.sin(a),k=Math.cos(a);
    box(3.16*s,17.5,3.16*k,.07,1.16,.07,iron);
    for(const y of [17.24,17.63,18.07])box(3.16*s,y,3.16*k,.65,.078,.072,iron,a);
    if(i%2===0)box(1.79*s,19.59,1.79*k,.123,2.34,.123,iron,a);
  }
  ring('lantern',18.38,4.5,.31,iron);
  ring('lens',19.54,3.42,2.16,0xffd478);
  for(let i=0;i<8;i++)ring('lens',18.69+i*.25,3.49,.049,0xffcf61);
  for(const y of [19.21,19.91])ring('lantern',y,3.58,.077,iron);
  ring('lantern',20.66,4.03,.29,iron);
  ring('cap',20.79,3.87,2.8,0x245458);
  ring('lantern',22.22,.69,.33,brass);
  ring('lantern',23.08,.085,1.62,iron);
  ring('lens',23.91,.16,.19,0xff4d39);
  b.done();
  for(const mesh of root.children)if(mesh.material===types.pool[1]||mesh.material===types.halo[1])
    mesh.castShadow=false;
  return optic(root,f.point(0,19.54,z0));
}
