import * as T from 'three'
// Isolated depth prepass for the miniature. Contacts with the floor, lighting
// sprites and the moving test strip must never acquire an outline.
export function animeEdges(renderer,scene,baseCamera){
 const depth=new T.MeshDepthMaterial({side:T.DoubleSide})
 const layer=9, scene2=new T.Scene(),cam2=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const extent=new T.Vector2()
 const u={zbuf:{value:null},texel:{value:new T.Vector2()},sunDir:{value:new T.Vector2()},
  bright:{value:new T.Color()},bounce:{value:new T.Color()},size:{value:1},hard:{value:0},
  gain:{value:0},ink:{value:0},scalePx:{value:1},rangeZ:{value:1},nearZ:{value:0}}
 let target,previous=null
 // Keep the scene depth attachment from the beauty pass. The overlay
 // tests the car's depth, so a closer helmet, glove or tool wins.
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthTest:true,depthWrite:false,depthFunc:T.LessEqualDepth,
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`varying vec2 v;
    uniform sampler2D zbuf;
    uniform vec2 texel,sunDir;
    uniform float size,hard,gain,ink,rangeZ,nearZ,scalePx;
    uniform vec3 bright,bounce;
    float rawDepth(vec2 q){return texture2D(zbuf,clamp(q,vec2(0.),vec2(1.))).x;}
    float linearDepth(float d){
      // Convert perspective hardware depth back to a linear distance.
      return nearZ>0.?nearZ*d/(nearZ+rangeZ*(1.-d)):d;
    }
    float sampleFilo(vec2 stepUV,float z){
      float diff=(linearDepth(rawDepth(v+stepUV))-z)*rangeZ;
      return smoothstep(.081,.32,diff);
    }
    void main(){
      float carDepth=rawDepth(v);
      float z=linearDepth(carDepth);
      vec2 dir=sunDir*texel;
      vec2 lateral=vec2(sunDir.y,-sunDir.x)*texel*.43;
      vec2 thin=texel*scalePx;
      if(z>=.99999){
        if(ink<=.001)discard;
        // Outside the silhouette the ink belongs to the closest adjoining panel.
        carDepth=min(min(rawDepth(v+vec2(thin.x,0.)),rawDepth(v-vec2(thin.x,0.))),min(rawDepth(v+vec2(0.,thin.y)),rawDepth(v-vec2(0.,thin.y))));
        if(carDepth>=.99999)discard;
        gl_FragColor=vec4(.005,.003,.018,ink);
      }else{
        float a=sampleFilo(dir*size,z)*.43+
           sampleFilo((dir+lateral)*size,z)*.185+sampleFilo((dir-lateral)*size,z)*.185+
           sampleFilo(dir*size*.57,z)*.20;
        float b=sampleFilo(-dir*size*.67,z)*.53+sampleFilo((-dir+lateral)*size*.63,z)*.235+sampleFilo((-dir-lateral)*size*.63,z)*.235;
        float key=mix(a,smoothstep(.24,.54,a),hard);
        float blue=mix(b,smoothstep(.30,.72,b),hard)*.62;
        float shade=max(key,blue);
        if(shade*gain<=.005)discard;
        vec3 lightColor=mix(bounce,bright,smoothstep(.08,.46,key));
        gl_FragColor=vec4(lightColor*(1.+.4*max(0.,gain-1.)),min(.98,shade*gain));
      }
      gl_FragDepth=max(0.,carDepth-0.000002);
      #include <colorspace_fragment>
    }`})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat)
 quad.frustumCulled=false;scene2.add(quad)
 function draw(s,car,camera=baseCamera){
  if(!car||(!s.anime&&(!s.cel||!s.ink))){renderer.render(scene,camera);return}
  if(previous!==car){
   car.root.traverse(o=>{if(o.isMesh&&o.material.depthWrite!==false)o.layers.enable(layer)})
   previous=car
  }
  renderer.getDrawingBufferSize(extent)
  const w=extent.x,h=extent.y
  if(!target){
    target=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h)})
    u.zbuf.value=target.depthTexture
  }
  if(target.width!==w||target.height!==h)target.setSize(w,h)
  const scale=renderer.getPixelRatio()*Math.min(1.4,Math.max(.52,Math.min(w,h)/renderer.getPixelRatio()/540))
  const theta=T.MathUtils.degToRad(s.rimTurn)
  u.texel.value.set(1/w,1/h)
  u.size.value=(.65+s.rimSize*.102)*scale;u.scalePx.value=Math.max(1,scale*1.23)
  u.rangeZ.value=camera.far-camera.near
  u.nearZ.value=camera.isPerspectiveCamera?camera.near:0
  u.sunDir.value.set(Math.cos(theta),Math.sin(theta))
  u.gain.value=s.anime?s.animeGain*.01:0
  u.hard.value=s.rimHard*.01;u.ink.value=s.cel?s.ink*.01:0
  u.bright.value.set(s.rimPink);u.bounce.value.set(s.rimBlue)
  const oldTarget=renderer.getRenderTarget(),mask=camera.layers.mask
  const auto=renderer.shadowMap.autoUpdate,override=scene.overrideMaterial,bg=scene.background
  try{
    renderer.shadowMap.autoUpdate=false
    camera.layers.set(layer);scene.overrideMaterial=depth;scene.background=null
    renderer.setRenderTarget(target);renderer.render(scene,camera)
  }finally{
    renderer.setRenderTarget(oldTarget)
    scene.overrideMaterial=override;scene.background=bg;camera.layers.mask=mask
    renderer.shadowMap.autoUpdate=auto
  }
  renderer.render(scene,camera)
  const clear=renderer.autoClear
  try{renderer.autoClear=false;renderer.render(scene2,cam2)}finally{renderer.autoClear=clear}
 }
 draw.release=()=>{
  target?.dispose()
  target=null;previous=null;u.zbuf.value=null
 }
 return draw
}
