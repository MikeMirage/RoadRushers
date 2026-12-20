import * as T from 'three';
import logo from '../studio/identity/PRL-Azul.svg?raw';

// All beats use absolute seconds. The curtain, tracks and fragments have no
// simulation state to catch up if a frame is skipped or the film is dismissed.
export const lightsOn=.42, traceStart=1.75, closeUp=5.56, slideStart=6.42, parked=8.42;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const point=(...v)=>new T.Vector3(...v);
const hash=i=>((Math.imul(i+73,2654435761)>>>0)/4294967296);
const uniform=value=>({value});

function cubes(points,uniforms,shader){
  const geo=new T.BoxGeometry(1,1,1);
  geo.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(points),4));
  const mat=new T.ShaderMaterial({uniforms,vertexShader:`
    attribute vec4 seed;
    uniform float clock;
    varying vec3 tint;
    mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    ${shader}
  `,fragmentShader:`
    varying vec3 tint;
    void main(){
      gl_FragColor=vec4(tint,1.);
      #include <colorspace_fragment>
    }`});
  const mesh=new T.InstancedMesh(geo,mat,points.length/4);
  mesh.frustumCulled=false;
  return mesh;
}

function shutter(clock){
  const seeds=[],cols=13,rows=29;
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)
    seeds.push((x+.5)/cols,(y+.5)/rows,hash(x+cols*y),0);
  const sheet=cubes(seeds,{clock},`

    void main(){
      float wave=.16+abs(seed.y-.5)*.58+abs(seed.x-.5)*.29+seed.z*.12;
      float rise=1.-smoothstep(wave,wave+.27,clock);
      float size=rise;
      vec3 p=position;
      vec3 n=normal;
      float a=(1.-rise)*1.55;
      p.yz=turn(a)*p.yz;n.yz=turn(a)*n.yz;
      p.xz=turn(a*.72)*p.xz;n.xz=turn(a*.72)*n.xz;
      vec2 stepSize=vec2(1./13.,1./29.);
      vec2 uv=seed.xy+p.xy*stepSize*size*1.06;
      float glint=(.03+.23*seed.z)*max(0.,1.-rise);
      tint=vec3(.54,.72,1.)*glint*(.12+.88*abs(dot(n,normalize(vec3(.3,.9,.22)))));
      gl_Position=vec4(uv*2.-1.,-p.z*.2,1.);
    }`);
  sheet.material.depthTest=false;sheet.material.depthWrite=false;
  sheet.renderOrder=100;
  return sheet;
}

// The first chicane from studio/identity/chicane-3d-02.js, in the coordinate
// space of PRL-Azul. One driver throws both colours off the rear axle.
const units=.056,finish=3.16;
let route;
function layout(){
  if(route)return route;
  const svg=new DOMParser().parseFromString(logo,'image/svg+xml');
  const path=svg.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d','M42 96H474 C594 96 565 258 394 258 H266 C209 258 182 272 160 331 L126 422 C58 604 423 616 493 429 L584 186 C598 150 623 153 654 153 H773 C856 153 853 225 765 254 C727 266 731 285 773 303 C816 322 815 351 871 351 C893 351 924 341 945 285 L1022 79 C1071 -55 1100 -150 1130 -225');
  const len=path.getTotalLength(),points=[],steps=600;
  for(let i=0;i<=steps;i++){
    const p=path.getPointAtLength(i*len/steps);
    points.push(point((p.x-675)*units,0,(p.y-319)*units));
  }
  const art=document.createElement('canvas');
  art.width=1350;art.height=638;
  const ctx=art.getContext('2d');
  function paint(g){
    ctx.save();
    const tx=g.transform?.baseVal.consolidate();
    if(tx)ctx.transform(tx.matrix.a,tx.matrix.b,tx.matrix.c,tx.matrix.d,tx.matrix.e,tx.matrix.f);
    if(g.localName==='use')ctx.translate(Number(g.getAttribute('x')),Number(g.getAttribute('y')));
    const fill=g.getAttribute('fill');
    if(fill)ctx.fillStyle=fill==='#102542'?'#e4f4ff':fill;
    const el=g.localName==='use'?svg.getElementById(g.getAttribute('href').slice(1)):g;
    if(el.localName==='path')ctx.fill(new Path2D(el.getAttribute('d')),'evenodd');
    else for(const child of g.children)paint(child);
    ctx.restore();
  }
  paint(svg.documentElement);
  const img=ctx.getImageData(0,0,1350,638).data;
  const seeds=[],source=[],times=new Uint8Array(113*54);
  for(let y=6;y<451;y+=12)for(let x=6;x<1350;x+=12){
    const X=(x-675)*units,Z=(y-319)*units;
    let best=Infinity,j=0;
    for(let k=0;k<steps;k++){
      const d=(X-points[k].x)**2+(Z-points[k].z)**2;
      if(d<best){j=k;best=d;}
    }
    const index=Math.floor(x/12)+Math.floor(y/12)*113;
    const at=j/steps*finish+.022+hash(index)*.04+Math.max(0,x-980)*.0011;
    times[index]=Math.round(Math.min(1,(at+.21)/4)*255);
    const i=(x+y*1350)*4;
    if(img[i+3]<100)continue;
    const origin=points[Math.max(0,j-6)];
    seeds.push(X,Z,at,img[i]>img[i+2]?1:0);
    source.push(origin.x,origin.z,hash(index),hash(29*index));
  }
  route={points,seeds,source,times,art};
  return route;
}

// Canvas-only devices still draw the same PRL artwork in the order in
// which the rear axle passes each tile. Paint each tile just once.
export function canvasLogo(host){
  const {art,times}=layout(),tiles=[];
  const canvas=document.createElement('canvas');
  canvas.width=art.width;canvas.height=art.height;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  for(let y=0;y<art.height;y+=12)for(let x=0;x<art.width;x+=12){
    const at=y>=450?3.12+.15*x/art.width:times[y/12*113+x/12]*4/255;
    tiles.push({x,y,at});
  }
  tiles.sort((a,b)=>a.at-b.at);
  const car=host.querySelector('img');
  car.style.opacity='0';
  canvas.style.objectFit='contain';
  canvas.style.padding='6%';
  canvas.style.boxSizing='border-box';
  host.append(canvas);
  let i=0;
  return {draw(t){
    while(i<tiles.length&&tiles[i].at<=t){
      const {x,y}=tiles[i++];
      ctx.drawImage(art,x,y,12,12,x,y,12,12);
    }
    canvas.style.opacity=1-ease((t-3.85)/.4);
    car.style.opacity=ease((t-4.05)/.5);
  },dispose(){canvas.remove();car.style.opacity='';}};
}
// Two narrow light trails remain continuous between the glyphs.
function twinTracks(clock){
  const {points}=layout(),geo=new T.BufferGeometry(),coords=[],uv=[],index=[];
  for(const side of [-1,1])for(let i=0;i<points.length;i++){
    const p=points[i],v=point().subVectors(points[Math.min(i+1,points.length-1)],points[Math.max(i-1,0)]).normalize();
    const k=coords.length/3;
    for(const e of [-1,1]){
      const shift=side*.62+e*.54;
      coords.push(p.x+v.z*shift,.015,p.z-v.x*shift);
      uv.push(i/(points.length-1)*finish,e+side*2);
    }
    if(i)index.push(k-2,k-1,k,k-1,k,k+1);
  }
  geo.setIndex(index);geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return new T.Mesh(geo,new T.ShaderMaterial({uniforms:{clock},side:T.DoubleSide,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 v;uniform float clock;
      void main(){
        float age=clock-v.x;
        float fade=smoothstep(.018,.032,age)*(1.-smoothstep(.09,.4,age));
        float d=abs(abs(v.y)-2.);
        vec3 c=v.y<0.?vec3(1.,.04,.17):vec3(.03,.5,1.);
        gl_FragColor=vec4(c+vec3(.43*exp(-d*14.)),fade*(exp(-d*3.)+.45*exp(-d*15.)));
      }`}));
}

function trail(clock){
  const {art,seeds,source,times}=layout();
  const mosaic=cubes(seeds,{clock},`
    attribute vec4 origin;
    void main(){
      float age=clock-seed.z;
      float f=clamp(age/(.23+.07*origin.z),0.,1.);
      float spin=(1.-f)*(origin.w-.5)*9.;
      vec3 n=normal,corner=position;
      n.xy=turn(spin)*n.xy;corner.xy=turn(spin)*corner.xy;
      n.yz=turn(spin*.7)*n.yz;corner.yz=turn(spin*.7)*corner.yz;
      float hot=4.*f*(1.-f);
      vec3 c=mix(vec3(.004,.28,1.),vec3(1.,.008,.038),seed.w);
      tint=c*(.48+.54*max(0.,n.y)+.29*origin.z)+vec3(.25*hot);
      vec2 coord=mix(origin.xy,seed.xy,1.-(1.-f)*(1.-f));
      float side=(.19+.45*f)*step(0.,age)*(1.-smoothstep(.36,.62,age));
      vec3 p=vec3(coord.x,hot*(.74+origin.w*2.1)+side*.5,coord.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p+corner*side,1.);
    }`);
  mosaic.geometry.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(source),4));
  const dates=new T.DataTexture(times,113,54,T.RedFormat);
  dates.needsUpdate=true;
  const ink=new T.CanvasTexture(art);
  ink.colorSpace=T.SRGBColorSpace;
  const plate=new T.Mesh(new T.PlaneGeometry(1350*units,638*units),
    new T.ShaderMaterial({uniforms:{clock,dates:uniform(dates),ink:uniform(ink)},transparent:true,depthWrite:false,
      vertexShader:`varying vec2 v;void main(){
        v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,fragmentShader:`
        varying vec2 v;uniform sampler2D dates,ink;uniform float clock;
        void main(){
          vec2 pixel=vec2(v.x,1.-v.y)*vec2(1350.,638.);
          float t=texture2D(dates,(floor(pixel/12.)+.5)/vec2(113.,54.)).r*4.;
          if(pixel.y>450.)t=3.12+.15*v.x;
          vec4 c=texture2D(ink,v);
          c.a*=smoothstep(t,t+.12,clock);
          c.rgb+=vec3(.52*exp(-abs(v.x-clock*1.86+5.8+v.y*.18)*15.));
          gl_FragColor=c;
          #include <colorspace_fragment>
        }`}));
  plate.rotation.x=-Math.PI/2;plate.position.y=-.018;
  const root=new T.Group(),lines=twinTracks(clock);root.add(mosaic,plate,lines);
  root.dispose=()=>{
    mosaic.dispose();ink.dispose();dates.dispose();
    for(const o of [mosaic,plate,lines]){o.geometry.dispose();o.material.dispose();}
  };
  return root;
}
// Sample actual fitted body triangles in car space. A shared lattice merges
// adjoining panels, while lamps, tyres, glass and the cockpit stay readable.
function shell(model,materials,clock,lamps){
  const cell=.078,occupied=new Set(),seeds=[];
  const a=point(),b=point(),c=point(),p=point();
  const paint=new Set([materials.paint,materials.secondary,materials.Contraste]);
  model.traverseVisible(o=>{
    if(!o.isMesh||!paint.has(o.material))return;
    const {index,attributes:{position:pos}}=o.geometry;
    const read=(v,i)=>v.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(o.matrixWorld);
    for(let i=0;i<(index||pos).count;i+=3){
      read(a,i);read(b,i+1);read(c,i+2);
      const count=Math.max(1,Math.ceil(Math.max(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))*1.7/cell));
      b.sub(a);c.sub(a);
      for(let j=0;j<=count;j++)for(let k=0;k<=count-j;k++){
        p.copy(a).addScaledVector(b,j/count).addScaledVector(c,k/count);
        const x=Math.round(p.x/cell),y=Math.round(p.y/cell),z=Math.round(p.z/cell);
        const key=x+y*100+z*10000;
        if(y<1||occupied.has(key))continue;
        if(lamps.some(l=>p.distanceToSquared(l)<.049))continue;
        occupied.add(key);
        seeds.push(x*cell,y*cell,z*cell,hash(key));
      }
    }
  });
  return cubes(seeds,{clock},`
    void main(){
      float r=seed.w,b=fract(r*41.37);
      float t=clock-(1.8-seed.z)*.59-(r-.5)*.24;
      float age=max(0.,t);
      float size=(1.-smoothstep(.21,.93,age))*.075;
      size*=smoothstep(-.18,-.04,t)*(1.-smoothstep(0.,.22,age)*(.24+.48*b));
      vec3 p=position,n=normal;
      mat2 a=turn(age*(7.+r*11.)),d=turn(age*(b*18.-9.));
      p.xy=a*p.xy;n.xy=a*n.xy;p.yz=d*p.yz;n.yz=d*n.yz;
      vec3 base=seed.xyz+vec3((seed.x*1.55+b-.5)*age,
        (1.+r*4.6)*age-4.9*age*age,-(1.3+b*3.9)*age);
      base.y=max(.06,base.y);
      vec3 N=normalMatrix*n;
      float shine=pow(max(dot(N,normalize(vec3(.32,.91,.24))),0.),6.);
      float edge=pow(1.-abs(N.z),4.);
      float sheen=exp(-abs(t)*16.);
      tint=vec3(.0005,.001,.003)+vec3(.52,.76,1.)*
        (.001+r*.004+(.012+.48*age)*shine+.011*edge+.18*sheen);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(base+p*size,1.);
    }`);
}

function road(clock){
  const seeds=[];
  for(let z=-10;z<43;z++)for(let x=-18;x<=18;x++)
    seeds.push(x*.19,z*.19,hash(z*37+x),0);
  return cubes(seeds,{clock},`
    void main(){
      vec2 center=seed.xy;
      float lit=smoothstep(0.,.1,clock);
      float move=pow(max(0.,clock),2.)*2.9;
      center.y=mod(center.y+move+2.,10.)-2.;
      float strength=1.-smoothstep(1.,1.35,clock);
      float h=(.012+seed.z*.13)*smoothstep(1.67,3.,length(center*vec2(1.52,1.)));
      vec3 p=vec3(center.x,-.11+h,center.y)+position*vec3(.176,.22,.176)*strength;
      float d=abs(abs(p.x)-(.48+p.z*.075));
      float cone=exp(-d*5.)*smoothstep(1.54,2.35,p.z);
      float shine=pow(seed.z,4.)*max(0.,normal.y);
      tint=vec3(.7,.84,1.)*(.002+(.006+lit*cone)*(.04+shine)*strength);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`);
}

// Rear tyre haze travels outward and lingers after the chassis has stopped.
function haze(clock){
  const geo=new T.PlaneGeometry(1,1),seeds=[];
  for(let i=0;i<54;i++)seeds.push((i%2?1:-1),hash(i),hash(i*23),i/54);
  geo.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4));
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock},
    vertexShader:`
      attribute vec4 seed;
      varying vec2 v;
      varying float alpha;
      uniform float clock;
      void main(){
        float age=clock-seed.w*1.45;
        vec3 p=vec3(.81*seed.x+age*(seed.y-.31)*3.,.14+age*seed.z,-1.13-age*(1.+seed.y*1.6));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        mv.xy+=position.xy*(1.+age*2.8);
        v=uv*2.-1.;
        alpha=smoothstep(0.,.21,age)*(1.-smoothstep(.21,1.7,age));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec2 v;varying float alpha;
      void main(){
        float f=max(0.,1.-dot(v,v));
        gl_FragColor=vec4(.6,.76,.98,alpha*f*f*.17);
      }`});
  const mesh=new T.InstancedMesh(geo,mat,54);mesh.frustumCulled=false;
  return mesh;
}

export function driftingCar(scene,car,lamps){
  const rig=new T.Group();
  const transition=uniform(0),trace=uniform(0),peel=uniform(0),headlights=uniform(0),slide=uniform(0);
  const layer=shell(car.group,car.materials,peel,lamps);
  const track=trail(trace),tiles=road(headlights),smoke=haze(slide),cover=shutter(transition);
  const pass=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2);
  pass.add(cover);
  rig.add(car.group,layer,smoke);
  scene.add(rig,track,tiles);
  const {points}=layout(),last=points.length-1;
  const at=n=>points[Math.max(0,Math.min(last,n))];
  const local=uniform(new T.Matrix4());
  const start=point(),direction=point(),look=point();
  const wheelTurns=car.wheelSlots.map(w=>w.steer.rotation.y);
  return {rig,local,peel,
    move(t,camera,shot,h,distance,axle){
      const u=t-lightsOn,b=t-closeUp,d=t-slideStart;
      const tracing=t>=traceStart&&t<closeUp;
      transition.value=t/lightsOn;headlights.value=u;peel.value=b;slide.value=d;
      tiles.visible=u>=-.18&&t<traceStart;
      layer.visible=b>=-.2&&b<3.28;
      track.visible=tracing;smoke.visible=d>=0&&d<3.2;
      rig.position.set(0,0,0);rig.rotation.set(0,0,0);
      let travel=0,steer=0;
      const fov=tracing?47:31;
      if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
      if(tracing){
        const elapsed=t-traceStart;
        const p=clamp(elapsed/finish),step=p*last,i=Math.floor(step);
        trace.value=elapsed;
        start.copy(at(i)).lerp(at(i+1),step-i);
        direction.subVectors(at(i+5),at(i-5)).normalize();
        if(elapsed>finish)start.addScaledVector(direction,(elapsed-finish)*54);
        const bend=point().subVectors(at(i+11),at(i)).normalize().cross(direction).y;
        rig.position.copy(start);rig.rotation.y=Math.atan2(direction.x,direction.z)-bend*.38;
        steer=bend*.52;
        // Chase closely through the first turns; crane up only on the last apex.
        const rise=ease((elapsed-1.97)/1.29);
        look.set(0,0,0);
        for(let j=-16;j<=12;j+=2)look.add(at(i+j));
        look.multiplyScalar((1-rise)/15);
        const width=7.8+5*ease(elapsed/.72)-3.6*ease((elapsed-.81)/.61)+8*ease((elapsed-1.43)/.7);
        const span=width+(77-width)*rise;
        const pitch=.37+.68*ease(elapsed/.81)-.54*ease((elapsed-.91)/.62)+.48*ease((elapsed-1.6)/.63);
        const az=(.89-1.46*ease(elapsed/1.16)+.94*ease((elapsed-1.2)/1.15))*(1-rise);
        const el=pitch+(Math.PI*.5-pitch)*rise;
        const dist=span/(2*Math.min(camera.aspect,1.8)*Math.tan(fov*Math.PI/360));
        shot(look,az,el,dist);
        camera.rotateZ((.17*Math.cos(4*elapsed)-.07)*(1-rise));
        travel=7+elapsed*49;
      }else if(t<traceStart){
        const entry=ease((u-.12)/1.33);
        shot(point(0,h*.47,0),.018+.11*entry,.21-.13*entry,distance*(.87-entry*.38));
        travel=entry*7;
      }else if(b>=0&&d<0){
        const pass=ease(b/(slideStart-closeUp));
        look.copy(axle);look.y+=h*.18;look.z+=.26-pass*.48;
        shot(look,.72+.54*pass,.14,Math.max(3.45,2.19/camera.aspect));
        steer=.29*pass;travel=194+b*12;
      }else if(d>=0){
        const q=clamp(d/(parked-slideStart)),brake=1-(1-q)**3;
        const swing=Math.sin(Math.PI*q);
        rig.position.set(2.8*(1-brake)-.39*swing,0,-11*(1-brake));
        rig.rotation.y=-.24-.49*ease(q*2.2)-.53*swing;
        rig.rotation.z=.024*swing;
        rig.position.y=.017*swing;
        steer=.52*ease(q*4)*(1-ease((q-.57)/.43));
        travel=204.32+12*brake;
        const end=ease((t-parked)/2.4);
        look.set(rig.position.x*.96,h*.48,rig.position.z*.28);
        shot(look,-.045-.07*end,.105+.11*ease(q)+.08*end,
          distance*(.96-.067*swing+.008*end));
      }
      car.wheelSlots.forEach(({roll,steer:pivot,front},i)=>{
        roll.rotation.x=travel/car.wheelRadius;
        if(front)pivot.rotation.y=wheelTurns[i]+steer;
      });
      rig.updateMatrix();
      local.value.copy(rig.matrix).invert();
    },
    mask(renderer,t){
      if(t<0||t>=lightsOn)return;
      const auto=renderer.autoClear;
      renderer.autoClear=false;
      try{renderer.render(pass,ortho);}finally{renderer.autoClear=auto;}
    },
    dispose(){
      track.dispose();
      for(const mesh of [layer,tiles,smoke,cover]){
        mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();
      }
    }};
}
