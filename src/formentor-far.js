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
      varying float axis,falloff;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        axis=position.z/188.;
        falloff=abs(dot(normalMatrix*normal,normalize(v.xyz)));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying float axis,falloff;
      uniform float strength;
      void main(){
        float a=pow(1.-clamp(axis,0.,1.),1.55)*(.13+.46*falloff);
        gl_FragColor=vec4(1.,.885,.63,a*strength);
      }`
  }));
  const flare=new T.Mesh(new T.PlaneGeometry(14,14),new T.ShaderMaterial({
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
        float haze=pow(max(0.,1.-r),3.);
        float star=exp(-95.*abs(xy.y))+.45*exp(-89.*abs(xy.x));
        float f=(.51*haze+.72*star*(1.-min(1.,r)))*strength;
        gl_FragColor=vec4(1.,.814,.41,f);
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

export function lighthouse(kit){
  const {c,root,types}=kit;
  const b=kit.batch('far',{reach:396});
  // The festival leaves the last 18 m on either side of the road to the
  // spectators and the service trucks. The keeper's house is on the apron
  // beyond the timing line, slightly off axis to keep the run-out clear.
  const f=b.frame(c.length,15.15,0,.053);
  const z0=31;
  // Bake the asymmetric uplighting into the wall material. The warm pools
  // graze the plaster and fall off onto a cool blue shadow, with no new
  // real-time lights or shadow passes.
  const chalk=new T.MeshLambertMaterial();
  const origin=f.point(0,0,z0);
  chalk.customProgramCacheKey=()=>'formentor-plaster';
  chalk.onBeforeCompile=shader=>{
    shader.uniforms.farBase={value:new T.Vector3(origin.x,origin.y,origin.z)};
    const varying='varying vec3 vFar;\n';
    shader.vertexShader=varying+'uniform vec3 farBase;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vFar=(instanceMatrix*vec4(position,1.)).xyz-farBase;
    `);
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float ground=1.-smoothstep(4.8,5.5,vFar.y);
      float rake=clamp(.57-.121*vFar.x-.17*vFar.z,0.,1.);
      float plaster=.59+.34*rake;
      float uplight=ground*(.16+.47*pow(.5+.5*cos(1.04*vFar.x),3.));
      float roll=.5+.5*cos(vFar.y*2.9);
      float wash=plaster-.13*ground+.16*uplight+.044*roll;
      vec3 shadow=vec3(.039,.089,.16);
      vec3 light=vec3(.98,.792,.5)*wash;
      totalEmissiveRadiance+=diffuseColor.rgb*mix(shadow,light,rake+.32*uplight);
    `);
  };
  const bronze=new T.MeshLambertMaterial({emissive:0x232a35,emissiveIntensity:.53});
  types.plaster=[new T.BoxGeometry(),chalk];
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
  const box=shape('box'),wall=shape('plaster'),glass=shape('glow');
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
      if(!door)glass(a,y,8.27*side,w*.84,h-.17,.08,0xffc677);
      else glass(a,3.25,8.27*side,w*.84,.29,.08,0xffd27b);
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
  for(let i=0;i<4;i++)wall(0,.08+i*.14,-9.41+i*.34,3.39,.18+i*.27,.39,marble);
  // Warm apron lights and the old stone boundary above the sea. Keep
  // these outside the audience, starting behind the end of the stands.
  shape('pool')(0,.06,-11,25,1,16,0xffffff);
  shape('pool')(-8,.06,-5,11,1,20,0xffffff);
  for(const side of [-1,1]){
    glass(side*1.71,2.91,-8.37,.19,.52,.19,0xffdd8d);
    box(side*1.71,3.22,-8.37,.31,.1,.29,iron);
    for(let j=0;j<(side>0?6:1);j++){
      wall(side*(10.16+j*1.96),.26,-9.17,1.95,.93,.61,marble);
      wall(side*(10.16+j*1.96),.79,-9.17,2,.13,.64,ivory);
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
    [16.53,6.43,.24,ivory],[16.79,6.73,.31,marble],[17.61,4.57,1.57,ivory]])ring('gallery',y,d,h,color);
  for(const [i,y] of [7.9,11.41,14.03].entries()){
    const r=2.84-.12*i;
    wall(0,y,-r,.98,1.68,.23,marble);
    box(0,y,-r-.152,.72,1.42,.09,iron);
    glass(0,y,-r-.208,.54,1.27,.04,0xffdc99);
    box(0,y,-r-.24,.068,1.4,.04,iron);
  }
  // Two rings of gallery rails, lantern mullions and Fresnel rings.
  for(let i=0;i<32;i++){
    const a=i*tau/32,s=Math.sin(a),k=Math.cos(a);
    box(3.16*s,17.5,3.16*k,.07,1.16,.07,iron);
    for(const y of [17.43,18.07])box(3.16*s,y,3.16*k,.65,.068,.064,iron,a);
    if(i%2===0)box(1.79*s,19.59,1.79*k,.083,2.34,.096,iron,a);
  }
  ring('lantern',18.38,4.5,.31,iron);
  ring('lens',19.54,3.42,2.16,0xfffce7);
  for(let i=0;i<8;i++)ring('lens',18.69+i*.25,3.49,.049,0xffcf61);
  ring('lantern',20.66,4.03,.29,iron);
  ring('cap',20.79,3.87,2.8,0x245458);
  ring('lantern',22.22,.69,.33,brass);
  ring('lantern',23.08,.085,1.62,iron);
  ring('lens',23.91,.16,.19,0xff4d39);
  b.done();
  for(const mesh of root.children)if(mesh.material===types.pool[1])mesh.castShadow=false;
  return optic(root,f.point(0,19.54,z0));
}
