import * as T from 'three';

// All cabin or ravine pieces are assembled in local metres. One indexed
// mesh per model, even when the detail passes include hundreds of trim pieces.
const TAU=Math.PI*2;
function model(){
  const xyz=[],rgb=[],indices=[],fx=[],tint=new T.Color();
  let ox=0,oy=0,oz=0,c=1,s=0;
  function frame(p,sign){
    ox=p.x;oy=p.y;oz=p.z;c=Math.cos(p.heading)*sign;s=Math.sin(p.heading)*sign;
  }
  function vertex(x,y,z,hex,light=1,mode=0,u=0,v=0){
    xyz.push(ox+x*c+z*s,oy+y,oz+z*c-x*s);
    tint.setHex(hex).multiplyScalar(light);
    rgb.push(tint.r,tint.g,tint.b);
    fx.push(mode,u,v);
  }
  function sheet(nx,ny,point){
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const n=xyz.length/3;
      point(i/nx,j/ny,i,j);
      if(i>0&&j>0)indices.push(n-nx-2,n-nx-1,n-1,n-1,n-nx-1,n);
    }
  }
  function box(x,y,z,w,h,l,col,angle=0,mode=0){
    const c=Math.cos(angle),s=Math.sin(angle);
    function corner(a,b,d){
      vertex(x+c*w*a-s*h*b,y+s*w*a+c*h*b,z+l*d,col,1,mode);
    }
    for(const sign of [-1,1]){
      sheet(1,1,(u,v)=>corner((u-.5)*sign,v-.5,.5*sign));
      sheet(1,1,(u,v)=>corner(.5*sign,v-.5,(.5-u)*sign));
      sheet(1,1,(u,v)=>corner(u-.5,.5*sign,(.5-v)*sign));
    }
  }
  function rock(x,y,z,w,h,l,col,rough=.09,mode=0){
    const seed=x*3.3+z*1.7;
    sheet(9,5,(u,v)=>{
      const a=TAU*u,r=(Math.sin(v*Math.PI)**.64)*(1+rough*Math.sin(3*a+seed)+rough*.81*Math.sin(5*a+seed+v*2));
      vertex(x+w*r*Math.sin(a),y+h*(v-.5+rough*.67*Math.cos(a+seed)*r),z+l*r*Math.cos(a),col,.54+v*.61,mode,u,v);
    });
  }
  function finish(){
    const g=new T.BufferGeometry();
    for(const [name,buf] of [['position',xyz],['color',rgb],['current',fx]])g.setAttribute(name,new T.Float32BufferAttribute(buf,3));
    g.setIndex(indices);g.computeVertexNormals();
    return g;
  }
  return {sheet,vertex,box,rock,finish,frame};
}

// All roadside carpentry and the shallow creek share a single opaque batch.
// Frames use the road tangent, with the negative X facade facing the track.
export function woodlandDetails(root,circuit,spot,shade){
  const {vertex,sheet,rock,box,finish,frame}=model();
  const clearings=[];
  for(const [m,side] of [[24.1,1],[137.7,1],[206,-1]]){
    const p=spot(m,side,4.34,4.12);
    if(!p)continue;
    frame(p,side);clearings.push([p,2.82]);shade(p,4.25,.71);
    box(0,.15,0,3.36,.86,4.23,0x564431);
    for(let i=0;i<9;i++){
      const y=.45+i*.239,w=i%2?.006:.049;
      box(0,y,0,3.42+w,.221,4.12+2*w,i%2?0x995331:0x83411e);
    }
    for(const s of [-1,1]){
      for(const t of [-1,1])box(s*1.6,1.28,t*2.085,.168,2.52,.168,0x74361d);
      box(-1.742,1.477,1.06*s,.06,.92,.91,0xffd681);
      box(-1.78,1.48,1.06*s,.076,.8,.75,0x325069);
      box(-1.823,1.48,1.06*s,.09,.069,.82,0xebe3c6);
      box(-1.82,1.474,1.06*s,.081,.847,.063,0xebe3c6);
      box(-1.85,1.016,1.06*s,.27,.089,1.07,0xe5a853);
      box(s*.95,2.87,0,2.35,.163,4.91,0x243c3e,-s*.422);
      for(let k=-4;k<=4;k++)box(s*.95,2.96,.55*k,2.32,.049,.052,0x49615e,-s*.422);
      box(s*2.04,2.353,0,.11,.189,4.91,0xd38448);
    }
    for(let i=0;i<3;i++)box(0,2.68+.2*i,0,2.48-i*.74,.21,4.14,0xa25a34);
    box(0,3.435,0,.171,.143,4.95,0x1c3135);
    box(.78,3.34,1.1,.55,1.54,.51,0x924731);
    box(.78,4.096,1.1,.649,.152,.582,0x573e33);
  }
  for(const [m,side,n] of [[6,1,5],[9,-1,4],[27.1,1,3],[62,-1,6],[75,1,4],[115,1,4],[144,-1,5],[184,1,5],[202,-1,3],[233,1,5]]){
    for(let i=0;i<=n;i++){
      const p=spot(m+2.16*i,side,1.52,1.21);
      if(!p)continue;
      frame(p,side);shade(p,.83,.35);
      box(0,.447,0,.165,1.105,.173,0x753c22);
      box(0,1.024,0,.185,.051,.182,0xc98541);
      if(i===n)continue;
      for(const y of [.382,.815]){
        box(-.083,y,side*1.08,.083,.142,2.21,0x9a512b);
        box(-.083,y+.074,side*1.08,.084,.032,2.21,0xdf9d4d);
      }
    }
  }
  // The watercourse is tucked outside the driving surface on the first S.
  const p=spot(26.23,-1,3.09,2.9);
  if(p){
    frame(p,1);
    const bend=z=>.69*Math.sin(z*.59)+.17*Math.sin(1.38*z)+.31;
    sheet(6,36,(u,v)=>{
      const t=v*2-1,z=t*7.62,bank=u*2-1;
      const w=(1.04+.195*Math.sin(z*1.14))*(1-t**6);
      const x=bend(z)+w*bank,depth=(1-Math.pow(bank,6))*(1-t**6);
      vertex(x,.173*depth-.061,z,0x28656c,1,5,bank,z);
    });
    for(let i=0;i<15;i++)for(const sign of [-1,1]){
      const z=i*.934-6.54,r=.205+.247*Math.sin(i*2.47+sign)**2;
      const x=bend(z)+sign*(1.13+.21*Math.sin(1.14*z))*(1-(z/7.6)**6);
      rock(x,.057,z,r,1.39*r,r*1.14,i%4?0x716e58:0x777c3f);
    }
  }
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 current; varying vec3 creek;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\ncreek=current;');
    shader.fragmentShader='varying vec3 creek;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        if(creek.x>4.){
          float wave=sin(creek.z*12.+creek.y*7.+2.6*sin(5.*creek.z+creek.y*3.1));
          float foam=smoothstep(.75,1.,wave)*smoothstep(.34,1.,abs(creek.y));
          float streak=sin(12.38*creek.y+3.2*creek.z+wave);
          outgoingLight+=vec3(.006,.032,.051)*(1.04+.49*streak)+vec3(.33,.48,.49)*foam;
          outgoingLight*=.91-.33*abs(creek.y);
        }
        #include <opaque_fragment>`);
  };
  const details=new T.Mesh(finish(),material);
  details.name='forest-cabins-and-creek';details.castShadow=details.receiveShadow=true;
  root.add(details);
  return clearings;
}

function villageHouse(){
  const {sheet,vertex,box,finish}=model();
  const red=0xb32d28,wood=0x561b20,dark=0x361828,white=0xe5f6ff;
  box(0,-.3,0,4.53,1.57,5.68,0x624350);
  box(0,1.72,0,4.45,2.8,5.6,wood);
  for(let i=0;i<13;i++){
    const step=i<9?0:(i-8)*.843;
    box(0,.535+i*.31,0,4.52-step,.295,5.66,i%3===1?0x96302b:red);
  }
  for(const side of [-1,1]){
    for(const z of [-2.6,2.6])box(side*2.235,1.71,z,.21,3.04,.21,wood);
    const a=-side*.57;
    box(side*1.32,3.922,0,3.26,.23,6.41,dark,a);
    box(side*1.33,4.039,0,3.27,.21,6.43,white,a);
    box(0,1.69,side*2.86,1.22,2.61,.09,wood);
    box(0,2.22,side*2.924,.86,.93,.06,0xffbb60,0,3);
    box(0,2.22,side*2.958,.062,.93,.06,wood);
    box(0,2.22,side*2.96,.89,.067,.063,wood);
  }
  for(const z of [-1.76,0,1.76]){
    box(-2.31,1.94,z,.17,1.54,1.34,wood);
    box(-2.414,1.94,z,.09,1.28,1.09,0xffc059,0,3);
    box(-2.48,1.94,z,.087,1.45,.067,wood);
    box(-2.48,2.16,z,.089,.078,1.17,wood);
    box(-2.48,1.25,z,.37,.14,1.42,white);
  }
  // The cap rolls over the edge and catches blue bounce from the snowbank.
  sheet(16,12,(u,v)=>{
    const x=(u-.5)*5.66,z=(.5-v)*6.8;
    const edge=Math.max(Math.abs(x)/2.83,Math.abs(z)/3.4)**11;
    const roll=.07*Math.sin(5*x+Math.sin(z*7))+.04*Math.cos(4*z+1.7*x);
    const h=5.375-.63*Math.hypot(x,.32)+roll-edge*(.42+.041*Math.sin(23*z));
    vertex(x,h,z,white,1-edge*.27+.31*roll);
  });
  box(.55,5.11,1.8,.53,1.34,.6,0x924b3d);
  box(.55,5.81,1.8,.69,.22,.78,0x53292a);
  box(.55,5.96,1.8,.75,.21,.8,white);
  return finish();
}

function ravine(){
  const {sheet,vertex,rock,finish}=model();
  // A broad shallow pool, stone clusters and two separate spillways.
  const heights=[4.25,5.8,5.17,4.16,4.15,4.62,3.78];
  for(let i=0;i<7;i++){
    const z=(i-3)*1.61,h=heights[i],x=1.7+Math.cos(i*1.23)*.3;
    rock(x,h*.35,z,2.64,h*1.5,1.95,i%3?0x816f56:0x626756);
    rock(x-.4,h+.01,z,2.34,h*.24,1.86,i%3?0x627f2d:0x8eae38);
    if(i===0||i===3||i===6)rock(-.82,h*.37,z,1.14,h*1.26,1.04,0x665e55);
  }
  sheet(40,5,(u,v)=>{
    const a=TAU*u,d=v*(1+.068*Math.sin(a*3+.52)+.039*Math.sin(a*5));
    const x=-1.72+3.44*d*Math.sin(a),z=5.68*d*Math.cos(a);
    vertex(x,.366-.47*d**11,z,0x2aaba2,1,2,x,z);
  });
  for(let i=0;i<11;i++){
    const a=(i-5)*.44,r=1.08+.67*Math.sin(7*a);
    if(Math.abs(a)<.52)continue;
    rock(-1.72-3.13*Math.cos(a),.24,5.18*Math.sin(a),r,r*1.33,r*.84,0x645448);
  }
  for(const [location,width,h] of [[-2.14,2.43,5.33],[2.15,1.53,4.21]]){
    sheet(16,10,(u,v)=>{
      const z=location+(u-.5)*width*(1.07-.19*v+.048*Math.sin(v*9+location));
      const x=-2.09+.72*v+2.63*v**8+.092*Math.cos(18*u+v);
      vertex(x,.28+h*(1.11*v-.11*v**8+.022*Math.cos(11*u)),z,0x69e7d9,1,1,u,v);
    });
    for(let j=0;j<7;j++)rock(-2.18+.31*Math.cos(j),.35,location+(j/6-.5)*width,.6,.65+.24*Math.sin(j*1.7),.46,0xd2f9ed,.14,3);
    for(let j=0;j<25;j++){
      const x=-2.26+.4*Math.sin(j),z=location+width*.51*Math.sin(j*9.2);
      const r=.025+.037*Math.sin(j*1.7)**2;
      sheet(1,1,(u,v)=>vertex(x,.46+v*r*1.86,z+(u-.5)*r*2,0xe5ffff,1,4,j*.372,j));
    }
  }
  return finish();
}

// The falls, spray, pool and subsurface light share the course's clock.
// Chalet windows have a warm floor, without point lights per window.
function surface(clock,waterfall){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.customProgramCacheKey=()=>waterfall?'botanical-cascade':'botanical-chalet';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.venueTime=clock;
    const head='uniform float venueTime; varying vec3 vCurrent;\n';
    shader.vertexShader=head+'attribute vec3 current;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vCurrent=current;
      if(current.x>3.5){
        float t=fract(venueTime*1.47+current.y);
        transformed.y+=t*(1.-t)*4.*(.68+.44*sin(current.z));
        transformed.x-=t*(.7+.41*cos(current.z));
      }`);
    shader.fragmentShader=head+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float mode=vCurrent.x;
      ${waterfall?`
      if(mode>.5&&mode<1.5){
        float u=vCurrent.y,v=vCurrent.z;
        float stripe=sin(53.*u+1.1*sin(13.*u)+v*.46);
        float flow=sin(v*27.+venueTime*18.+2.*stripe+u*12.);
        float foam=smoothstep(.53,1.,v)+1.-smoothstep(.0,.33,v);
        float sparkle=smoothstep(.836,.99,flow)*smoothstep(.51,1.,stripe);
        float shadow=smoothstep(.0,.38,u)*(1.-smoothstep(.61,.94,u));
        vec3 water=mix(vec3(.029,.19,.217),vec3(.45,.87,.797),.24+.1*stripe+.053*flow+.19*shadow+.6*foam);
        outgoingLight=mix(outgoingLight,water,.84)+vec3(.36)*sparkle;
      } else if(mode>1.5&&mode<2.5){
        vec2 p=vCurrent.yz;
        float d=length(vec2(p.x+2.16,abs(p.y)-2.16));
        float r=length(vec2((p.x+1.72)/3.44,p.y/5.68));
        float pulse=sin(15.*d+.52*cos(5.*p.y)-venueTime*4.1);
        float foam=smoothstep(.79,.97,pulse)*(1.-smoothstep(.68,2.89,d));
        vec3 pool=mix(vec3(.003,.092,.107),vec3(.053,.537,.409),r*r);
        float caustic=.5+.5*sin(16.*r+.8*p.x+sin(p.y*3.+venueTime*1.4));
        float edgeFoam=smoothstep(.92,.98,r+.027*caustic)*smoothstep(.3,.89,caustic);
        outgoingLight=.82*pool+.16*outgoingLight+vec3(.46,.52,.51)*(.53*foam+edgeFoam)+pool*.16*caustic;
      }else if(mode<.5){
        outgoingLight+=diffuseColor.rgb*vec3(.134,.104,.073);
      }else if(mode<3.5){
        outgoingLight=mix(outgoingLight,vec3(.46,.72,.65),.68);
      }else`:''}
      if(mode>2.5)outgoingLight=max(outgoingLight,diffuseColor.rgb*1.36);
      #include <opaque_fragment>`);
  };
  return mat;
}
export function placeLandmarks(root,items,waterfall=false){
  if(!items.length)return;
  const obj=new T.Object3D(),mesh=new T.InstancedMesh(waterfall?ravine():villageHouse(),surface(root.userData.clock,waterfall),items.length);
  for(const [i,[p,angle,scale]] of items.entries()){
    obj.position.copy(p);obj.rotation.y=angle;obj.scale.setScalar(scale);obj.updateMatrix();
    mesh.setMatrixAt(i,obj.matrix);
  }
  mesh.name=waterfall?'botany-falls':'botany-cabins';
  mesh.receiveShadow=mesh.castShadow=true;mesh.computeBoundingSphere();root.add(mesh);
}

export function riverRocks(root,spots) {
  if(!spots.length)return;
  const {rock,finish}=model();
  rock(0,-1.31,0,3.14,3.74,3.27,0x675944);
  rock(.32,-1.04,.18,2.9,3.46,2.87,0x588425);
  rock(-1.78,-1.04,1.75,1.58,2.76,1.61,0x585649);
  rock(.53,-1.32,-1.89,1.63,1.85,1.83,0x6b7842);
  const mesh=new T.InstancedMesh(finish(),new T.MeshLambertMaterial({vertexColors:true}),spots.length);
  const o=new T.Object3D();
  for(const [i,p] of spots.entries()){
    o.position.set(p.x,0,p.z);o.rotation.y=i*2.44;o.updateMatrix();
    mesh.setMatrixAt(i,o.matrix);
  }
  mesh.name='botany-shore';mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();
  root.add(mesh);
}

