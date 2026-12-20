import * as T from 'three';

// A single moving plane for the paint and every glint. Project the chassis
// axes onto it so the stroke covers a similar fraction of the car at any zoom
// or orbit, even in the orthographic studio. All distances are in car metres.
const plane=`
  uniform mat4 uFitBody;
  uniform vec2 uFit;
  float fitDistance(vec3 eye){
    mat4 bodyView=viewMatrix*uFitBody;
    vec3 diagonal=vec3(.906,-.423,0.);
    vec3 extent=abs(diagonal*mat3(bodyView));
    vec3 relative=eye-(bodyView*vec4(0.,.76,0.,1.)).xyz;
    return dot(relative,diagonal)/max(.01,dot(extent,vec3(1.03,.78,2.10)))-uFit.x;
  }
`;

const radiance=`
  if(uFit.y>0.){
    // Bend the hard cut slightly around shoulders. Keep the vinyl visible
    // through the broad reflection with two thin, separated hot strokes.
    float d=vFitDistance+dot(normal.xy,vec2(.058,-.034));
    float aa=clamp(fwidth(d)*.75,.004,.035);
    float rim=pow(1.-clamp(abs(normal.z),0.,1.),2.);
    float mainCut=1.-smoothstep(.065-aa,.065+aa,abs(d));
    float fine=1.-smoothstep(.014-aa,.014+aa,abs(d+.125));
    float echo=1.-smoothstep(.009-aa,.009+aa,abs(d-.103));
    float frost=1.-smoothstep(.07,.34,abs(d+.036));
    float edge=1.-smoothstep(.005,.029+aa,abs(d-.049));
    vec3 ice=vec3(.105,.78,1.55),pink=vec3(1.,.24,.63);
    float strike=1.-smoothstep(-1.08,-.47,uFit.x);
    vec3 reflection=ice*(frost*.26+echo*.86)+pink*fine*.83;
    reflection+=mainCut*mix(vec3(.15,.82,1.34),vec3(1.21,1.41,1.47),smoothstep(-.063,.039,d));
    reflection+=vec3(1.5,1.32,1.)*edge;
    reflection+=ice*rim*(strike*1.12+frost*2.15)+vec3(.071,.105,.164)*strike;
    outgoingLight+=reflection*uFit.y;
  }
`;

// Install with the existing paint, before printing a skin. No new material,
// shader compilation or extra pass when the newly fitted car becomes visible.
export function prepareWorkshopShine(car){
  const phase=new T.Vector2();
  const uniforms={uFitBody:{value:car.body.matrixWorld},uFit:{value:phase}};
  const surfaces=new Set(['Esmalte','Franjas','Marfil','Bermellon','Contraste'].map(key=>car.materials[key]));
  for(const m of surfaces){
    const before=m.onBeforeCompile,cache=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>cache+'-fit-shine';
    m.onBeforeCompile=function(shader,renderer){
      before.call(this,shader,renderer);
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=plane+'varying float vFitDistance;\n'+shader.vertexShader.replace(
        '#include <project_vertex>', '#include <project_vertex>\n vFitDistance=uFit.y>0.?fitDistance(mvPosition.xyz):0.;');
      shader.fragmentShader='varying float vFitDistance; uniform vec2 uFit;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',radiance+'\n#include <opaque_fragment>');
    };
  }
  car.shine={uniforms,surfaces};
}

// Pick painted points on the actual wings, rear quarters and roof once, at
// rest. One batch of depth-tested quads follows those panels during service.
function glintMesh(car){
  const {body,opt,shine}=car;
  body.updateWorldMatrix(true,true);
  const paint=[];
  body.traverseVisible(node=>{if(node.isMesh&&shine.surfaces.has(node.material))paint.push(node);});
  const ray=new T.Raycaster(),inverse=body.matrixWorld.clone().invert();
  ray.ray.direction.set(0,-1,0).transformDirection(body.matrixWorld);
  const points=[],corners=[],sizes=[],indices=[];
  for(const [x,z,r] of [[.79,opt.front+.25,.43],[-.69,opt.front-.32,.26],
    [.42,-.29,.39],[-.81,opt.rear,.35],[.82,opt.rear-.21,.28]]){
    ray.ray.origin.set(x,3,z).applyMatrix4(body.matrixWorld);
    const hit=ray.intersectObjects(paint,false)[0];
    if(!hit)continue;
    const p=hit.point.applyMatrix4(inverse),i=sizes.length;
    for(let j=0;j<4;j++){
      points.push(p.x,p.y,p.z);sizes.push(r);corners.push(j%2?1:-1,j<2?-1:1);
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(corners,2));
  geo.setAttribute('radius',new T.Float32BufferAttribute(sizes,1));
  geo.setIndex(indices);
  const material=new T.ShaderMaterial({
    uniforms:shine.uniforms,transparent:true,depthTest:true,depthWrite:false,
    blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:plane+`
      attribute float radius;
      varying vec2 point;
      varying float glow;
      void main(){
        vec4 pos=modelViewMatrix*vec4(position,1.);
        float d=fitDistance(pos.xyz);
        float beat=smoothstep(-.84,-.20,d)*(1.-smoothstep(-.20,.08,d));
        float a=.24+d*.44;
        float scale=length(modelViewMatrix[0].xyz);
        pos.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*uv*radius*scale*(.16+.84*beat);
        pos.z+=.065*scale;
        point=uv;
        glow=beat*uFit.y;
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`
      varying vec2 point;
      varying float glow;
      void main(){
        vec2 q=abs(point);
        float crossSection=sqrt(q.x*1.19)+sqrt(q.y);
        float cut=1.-smoothstep(.91,1.03,crossSection);
        float spark=1.-smoothstep(.24,.85,crossSection);
        float aura=pow(max(0.,1.-length(q)),3.);
        vec3 tint=mix(vec3(.08,.74,1.),vec3(1.,.99,.89),spark);
        gl_FragColor=vec4(tint,glow*(cut+.48*aura));
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,material);
  mesh.name='Destellos de carrocería';mesh.frustumCulled=false;
  mesh.renderOrder=5;mesh.visible=false;body.add(mesh);
  return mesh;
}

export function fittingShine(car,full){
  if(!car?.shine)return null;
  const stars=glintMesh(car),phase=car.shine.uniforms.uFit.value;
  return {
    step(seconds){
      const t=seconds/(full ? .83 : .62);
      stars.visible=t>=0&&t<1;
      if(!stars.visible){phase.set(0,0);return;}
      const fade=1-T.MathUtils.smoothstep(t,.76,1);
      phase.set(-1.1+2.72*t,fade*(full ? 1 : .71));
    },
    dispose(){
      phase.set(0,0);stars.removeFromParent();
      stars.geometry.dispose();stars.material.dispose();
    }
  };
}
