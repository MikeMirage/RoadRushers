import * as T from 'three';

// Two foil faces joined by a thin perimeter. The rounded shoulders pinch
// into flat, serrated heat seals. The micro-pleats live in the normal map.
export function packetGeometry(){
  const geometry=new T.BoxGeometry(2,2.86,1,72,40,1);
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i), side=Math.sign(p.getZ(i));
    const a=Math.abs(y), b=Math.abs(x);
    const seal=T.MathUtils.smoothstep(a,1.10,1.27);
    const tooth=Math.round((x+1)*36)%2;
    const shoulder=Math.pow(Math.max(0,1-x*x),.28);
    const folds=.012*Math.sin(31*x+6*y)*b**4+.005*Math.sin(18*x-16*y)*b*b+
      .013*Math.sin(44*x+8*y)*T.MathUtils.smoothstep(a,.86,1.22);
    const depth=.009+(1-seal)*shoulder*(.182-.032*y*y+folds);
    p.setXYZ(i,x*(.963+.037*seal),y*(a>1.42?1-.011*tooth:1),side*depth);
  }
  geometry.computeVertexNormals();
  geometry.computeTangents();
  return geometry;
}

// Metal, roughness and diffraction strength in print-atlas order.
const finish=[
  [.32,.36,.01],[.42,.30,.09],[.48,.27,.23],[.55,.24,.15],[.77,.18,.24],
  [.45,.37,.02],[.34,.33,.05],[.64,.18,.75],[.46,.22,.57],[.60,.26,.12]
];
const vertexShader=`
  attribute vec4 tangent;
  varying vec2 tex,foilXY;
  uniform float tear;
  varying vec3 N,T,B,eye;
  void main(){
    tex=uv;
    N=normalize(normalMatrix*normal);
    T=normalize(normalMatrix*tangent.xyz);
    B=cross(N,T)*tangent.w;
    foilXY=position.xy;
    vec3 pos=position;
    // Peel the crimped edge up from the left, spreading both foil faces apart.
    float split=smoothstep(0.,.36,tear-.32*(pos.x+1.));
    pos.y+=split*mix(-.09,.24,smoothstep(1.07,1.22,pos.y));
    pos.z+=split*sign(pos.z)*.19*smoothstep(.65,1.07,pos.y);
    vec4 view=modelViewMatrix*vec4(pos,1.);
    eye=-view.xyz;
    gl_Position=projectionMatrix*view;
  }`;
const fragmentShader=`
  uniform sampler2D printMap,normalMap;
  uniform vec2 tile;
  uniform vec3 finish;
  uniform float sweep;
  varying vec2 tex,foilXY;
  uniform float tear;
  varying vec3 N,T,B,eye;
  float band(float distance,float width){
    float t=distance/width;
    return exp(-t*t);
  }
  void main(){
    vec2 uv=(tile+clamp(tex,vec2(.009),vec2(.991)))/vec2(5.,2.);
    vec3 ink=texture2D(printMap,uv).rgb;
    vec3 detail=texture2D(normalMap,uv).xyz*2.-1.;
    vec3 n=normalize(N*detail.z+T*detail.x+B*detail.y);
    vec3 v=normalize(eye),r=reflect(-v,n);
    float metal=finish.x,rough=finish.y;
    float rim=pow(1.-max(0.,dot(n,v)),3.);
    float seal=step(.405,abs(tex.y-.5));
    float key=max(0.,dot(n,normalize(vec3(-.45,.65,1.))));
    vec3 color=ink*(.65+.50*key);
    // Long studio softboxes reflected by the foil and the embossed ink.
    float boxes=band(r.x-.74+.12*r.y,rough*.54)*.60+
      band(r.x+.56-.22*r.y,rough*.78)*.40+band(r.y-.68,rough*.58)*.5;
    vec3 tint=mix(vec3(.84,.92,1.),sqrt(ink),metal*.72);
    color+=tint*(boxes*(.48+metal*.35)+rim*.8+.045*seal);
    // Clear laminate highlight, added after the base material. Its centre
    // bends around creases, and changes with the view and foil finish.
    float d=tex.x+.40*tex.y-.16*r.x+.07*r.y-sweep;
    float streak=band(d,.024+rough*.08)*.84+band(d,.125)*.33+band(d+.11,.012)*.20;
    vec3 spectrum=.65+.35*cos(6.283*(vec3(.0,.33,.67)+d*3.+r.x*.62+tex.y*.55));
    vec3 flash=mix(vec3(.86,.95,1.),spectrum,finish.z);
    color+=flash*streak*(.38+metal*.5+seal*.18);
    color+=spectrum*finish.z*(rim*.4+boxes*.3);
    if(tear>0.){
      float cut=smoothstep(0.,.36,tear-.32*(foilXY.x+1.));
      float seam=abs(foilXY.y-1.145-.009*sin(foilXY.x*95.));
      if(seam<.046*cut)discard;
      color+=cut*vec3(2.,1.65,.92)*band(seam,.11);
    }
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`;

export function packetModel(printMap,normalMap){
  printMap.colorSpace=T.SRGBColorSpace;
  normalMap.colorSpace=T.NoColorSpace;
  const uniforms={
    printMap:{value:printMap},normalMap:{value:normalMap},
    tile:{value:new T.Vector2()},finish:{value:new T.Vector3()},sweep:{value:-1},tear:{value:0}
  };
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader});
  const bag=new T.Mesh(packetGeometry(),material);
  const camera=new T.PerspectiveCamera(26,.75,.1,20);
  camera.position.z=8;
  return {
    draw(renderer,index,sweep=-1,turn=0,tilt=0,tear=0){
      uniforms.tear.value=tear;
      uniforms.tile.value.set(index%5,index<5?1:0);
      uniforms.finish.value.fromArray(finish[index]);
      uniforms.sweep.value=sweep;
      bag.rotation.set(-.1+tilt,.24+turn,-.105);
      renderer.render(bag,camera);
    },
    dispose(){
      bag.geometry.dispose();material.dispose();printMap.dispose();normalMap.dispose();
    }
  };
}
