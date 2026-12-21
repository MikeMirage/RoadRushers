import * as T from 'three';
import {SEA} from './rally-water.js';

const point=(x,y,z)=>new T.Vector3(x,y,z);
const tone=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

// Let the foam, its cast shadow, the broken crests and airborne spray
// share one material. Nothing is allocated or repositioned during play.
function breakers(kit,world,shore,clock,foothills){
  const position=[],data=[],index=[];
  function push(p,s,w,r,type=0){
    const q=world(p);
    position.push(q.x,q.y,q.z);
    data.push(s,w,r,type);
  }
  for(const [side,line] of shore.entries()){
    let t=0;
    for(const [i,p] of line.entries()){
      const prev=line[Math.max(0,i-1)],next=line[Math.min(line.length-1,i+1)];
      const edge=next.clone().sub(prev);
      edge.y=0;edge.normalize();
      const normal=point(edge.z,0,-edge.x).multiplyScalar(side?1:-1);
      t+=prev.distanceTo(p);
      const scale=side?1.42+Math.max(0,(p.z-300)*.006):.8;
      const width=scale*(14+2.7*Math.cos(t*.36)+1.42*Math.sin(t*.81));
      const start=position.length/3;
      for(const w of [-.32,.49,1,2.11]){
        const q=p.clone().addScaledVector(normal,w*width);
        q.y=SEA+.155;
        push(q,t,w,side);
      }
      if(i)for(let k=start;k<start+3;k++)index.push(k-4,k-3,k,k,k-3,k+1);
    }
  }
  // Narrower froth under the coastal road. Sample the same contour
  // used by the shelf, already in world space, with its own setback.
  for(const line of foothills){
    let t=0;
    for(const [i,p] of line.entries()){
      const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)];
      const n=point(b.z-a.z,0,a.x-b.x).normalize();
      t+=a.distanceTo(p);
      const width=(6+1.3*Math.sin(.26*t))*(.3+.7*Math.min(1,i*.25,(line.length-1-i)*.25));
      const start=position.length/3;
      for(const w of [-.42,.51,1.7]){
        position.push(p.x+n.x*w*width,SEA+.119,p.z+n.z*w*width);
        data.push(t,w,.39,0);
      }
      if(i)for(let k=start;k<start+2;k++)index.push(k-3,k-2,k,k,k-3,k+1);
    }
  }
  // The swell breaks on the exposed eastern edge and the lower ledge.
  // A lip of aerated water rises sharply, followed by a few loose drops.
  function splash(x,z,size,seed){
    const {sin,cos}=Math;
    const fan=(dx,dy,dz,kind)=>{
      const q=point(x+dx*size,SEA+.2+dy*size,z+dz*size);
      push(q,seed,dy,size,kind);
    };
    for(let i=0;i<=17;i++){
      const u=i/17,v=2*u-1;
      const h=sin(Math.PI*u)*(.92+.26*sin(16*u+seed)+.14*cos(43*u+5*seed));
      const start=position.length/3;
      fan(1.45*v,.012,.81*v-.71,1);
      fan(1.45*v,.46*h,.81*v-.14,1);
      fan(1.45*v+.36*h,h,.8*v,1);
      if(i)for(let k=start;k<start+2;k++)index.push(k-3,k-2,k,k,k-2,k+1);
    }
    for(let j=0;j<7;j++){
      const start=position.length/3;
      const a=sin(1.47*seed+3.12*j),b=cos(1.37*j+seed);
      const r=.052+.042*(1+b);
      for(const [dx,dy] of [[-.66,0],[.12,1],[.66,0],[-.12,-1]])
        fan(a+.16+r*dx,1.27+.16*b+dy*r,.29*b,2);
      index.push(start,start+1,start+2,start,start+2,start+3);
    }
  }
  for(const [x,z,size] of [[-59,188,2.62],[-51,168,3.3],[-36,148,2.64],[-30,145,1.86],
    [-23,129,1.42],[-26,83,1.02],[35,272,3.62],[42,331,3.18],[49,369,5.68],
    [54,377,4.63],[72,393,5.33],[80,396,6.46],[94,410,4.21],[106,416,9.12]])
    splash(x,z,size,.19*z);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('surf',new T.Float32BufferAttribute(data,4));g.setIndex(index);
  const mat=new T.ShaderMaterial({
    uniforms:{clock},transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      uniform float clock;
      attribute vec4 surf;
      varying vec4 coast;
      void main(){
        coast=surf;
        vec3 q=position;
        if(surf.w>.5){
          float wave=sin(2.44*clock+surf.x);
          float rise=.5+.5*wave;
          float crest=surf.w>1.5?rise:.56+.44*rise;
          q.y-=(1.-crest)*surf.z*surf.y;
          q.x+=surf.y*.31*surf.z*rise;
          q.z-=surf.y*.36*surf.z*cos(2.44*clock+surf.x);
          coast.z=surf.w>1.5?smoothstep(.23,.62,rise):1.;
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
      }`,
    fragmentShader:`
      varying vec4 coast;
      uniform float clock;
      void main(){
        float s=coast.x,d=coast.y;
        if(coast.w>.5){
          gl_FragColor=vec4(mix(vec3(.63,.89,.9),vec3(1.44,1.56,1.7),smoothstep(.0,.26,d)),coast.z);
        }else{
          float sun=coast.z;
          float surge=sin(1.36*clock+.084*s);
          float crease=sin(.43*s+3.1*d+sin(.18*s+clock));
          float fleck=sin(1.31*s-8.*d+1.77*crease+.56*clock);
          float rake=.106*crease+.053*fleck+.133*surge;
          float inner=mix(.235,.27,sun)+.74*rake;
          float px=clamp(fwidth(d),.014,.061);
          float foam=1.-smoothstep(inner-px,inner+px,d);
          float fringe=abs(d-.475-rake-.092*sin(.49*s+clock*1.7));
          foam+=smoothstep(-.46,.21,crease+.46*fleck)*(1.-smoothstep(.027,.049+px,fringe));
          float lace=abs(d-.71-.141*sin(.37*s+.8*clock)-rake*.61);
          foam+=smoothstep(-.29,.58,fleck)*(1.-smoothstep(.009,.019+px,lace));
          float clear=1.-smoothstep(.13,1.23+.39*surge,d);
          vec3 turquoise=mix(vec3(.015,.37,.368),vec3(.21,.6,.56),.42+.16*crease);
          vec3 shadow=vec3(.005,.104,.212)*(.94+.12*surge);
          vec3 water=mix(shadow,turquoise,sun);
          vec3 white=mix(vec3(.735,.934,.944),vec3(1.39,1.37,1.29),.72+.18*surge+.1*fleck);
          float opacity=mix(.82,.62,sun)*clear;
          float f=clamp(foam,0.,1.);
          gl_FragColor=vec4(mix(water,white,f),max(opacity,f*.974));
        }
        ${tone}
      }`
  });
  const mesh=new T.Mesh(g,mat);
  mesh.name='tramuntana-foradada-rompents';kit.distant(mesh,430);
}

// Distant folds of coastline. These are overlapping solid headlands, with
// angular seams, a shelf at sea level and progressively cooler faces.
// Their distance is compressed only for depth testing, preserving the
// changing silhouette against the nearer headland as the car rounds it.
function headlands(kit,world){
  const positions=[],colors=[];
  function triangle(a,b,c,color){
    for(const p of [a,b,c]){
      const q=world(p);positions.push(q.x,q.y,q.z);colors.push(color.r,color.g,color.b);
    }
  }
  function ridge(profile,rock,lit,scale){
    const blue=new T.Color(rock),light=new T.Color(lit);
    const lip=blue.clone().multiplyScalar(.67);
    const shelves=profile.map(([x,d,height],i)=>{
      const h=height*scale;
      const back=point(x,h,d),edge=point(x-.32,h*.983,d-4.5);
      const step=point(x+7*Math.sin(i*1.44),h*(.75+.16*Math.sin(i*2.15)),d-16-4*Math.cos(2*i));
      const ledge=point(x-9+17*Math.sin(i),h*(.34+.19*Math.cos(i*3.49)),d-21-6*Math.cos(i));
      const low=point(x-11+8*Math.cos(i),h*(.17+.12*Math.cos(i*4)),d-24-12*Math.sin(i*.61));
      const foot=point(x-19,1.7,d-32+11*Math.sin(i));
      const pool=point(x-23,SEA-.2,d-49-9*Math.cos(.81*i));
      return [back,edge,step,ledge,low,foot,pool];
    });
    for(let i=1;i<shelves.length;i++){
      const a=shelves[i-1],b=shelves[i];
      const lightLevel=.31+.17*Math.cos(i*1.64);
      for(let j=0;j<a.length-1;j++){
        const shadow=blue.clone().lerp(light,lightLevel+.18*Math.cos(j*1.31+i));
        const color=j===0?lip:j===5?blue:shadow;
        triangle(a[j],b[j],a[j+1],color);
        triangle(b[j],b[j+1],a[j+1],j>0&&j<4&&(i+j)%5===1?light:color);
        if(j===2||j===3){
          // A narrow shadow at the break in each stratum.
          const l=a[j].clone().lerp(b[j],.092+.031*Math.sin(i*26));
          triangle(a[j],l,a[j+1],i%3===1?lip:light);
        }
      }
    }
  }
  ridge([[-690,5300,0],[-540,4650,152],[-451,4430,181],[-260,4240,230],[10,3990,346],
    [95,3840,440],[314,3670,489],[450,3605,603],[812,3300,512],[1240,3100,528],
    [1740,2950,487],[2210,3200,353],[2800,3300,229],[2950,3400,31],[3060,3480,0]],
    0x85a9bf,0x9cbacd,.52);
  ridge([[-297,2490,1],[-264,2470,33],[-252,2460,74],[-213,2400,95],[-91,2310,104],
    [7,2280,135],[141,2170,147],[211,2140,191],[326,2080,236],[632,1920,245],
    [890,1820,213],[953,1870,216],[1083,1950,113],[1287,2230,74],[1372,2330,13],
    [1470,2390,1]],0x6489a8,0x7e9fba,.54);
  ridge([[-160,1680,2],[-139,1670,13],[-125,1660,36],[-114,1650,39],[-107,1629,63],
    [-84,1625,69],[-51,1610,87],[-4,1595,95],[36,1550,123],[46,1533,139],[102,1521,152],
    [227,1482,154],[344,1460,165],[420,1420,202],[706,1390,188],[765,1360,142],
    [932,1330,105],[1230,1280,98],[1401,1210,137],[1650,1120,74],
    [1769,1110,58],[1840,1080,41],[1980,1200,0]],0x527693,0x7090a7,.61);
  ridge([[-37,1310,1],[-13,1302,9],[-9,1294,29],[11,1263,35],[17,1240,64],[56,1212,69],
    [106,1190,78],[152,1184,113],[219,1144,137],[237,1150,141],[256,1127,141],[301,1128,182],
    [344,1099,193],[409,1040,224],[450,960,250],[511,893,274],[620,810,266],
    [681,783,227],[787,753,219],[877,742,169],[920,814,93],[1009,810,78],[1080,798,68],
    [1130,835,77],[1168,872,56],[1241,965,15],[1300,975,0]],0x3a5774,0x567c99,.65);
  ridge([[235,839,0],[249,829,24],[257,812,28],[273,782,67],[285,761,75],[292,725,115],
    [339,686,122],[396,670,146],[418,652,164],[494,632,176],[523,600,162],
    [555,640,110],[636,624,87],[685,608,74],[713,618,41],[762,662,28],[801,689,3],
    [817,712,0]],0x36536b,0x4c6b7f,.53);
  for(const [x,d,r] of [[-199,2490,8],[-144,1680,6],[-55,1265,6],[7,1200,5],
    [231,754,10],[288,681,8],[568,573,8],[755,629,5],[802,637,4]]){
    ridge([[x-r,d,0],[x,d-8,r],[x+1.4*r,d-6,1.16*r],[x+2*r,d,0]],
      0x45647e,0x64839a,1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mat=new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    vertexShader:`
      varying vec3 tint;
      void main(){
        tint=color;
        vec4 p=modelViewMatrix*vec4(position,1.);
        float d=length(p.xyz);
        if(d>460.)p.xyz*=(460.+215.*(1.-460./d))/d;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,1.);
        ${tone}
      }`
  });
  const mesh=new T.Mesh(g,mat);
  mesh.name='tramuntana-foradada-caps';
  mesh.frustumCulled=false;kit.root.add(mesh);
  return mesh;
}

export function marinaCoast(kit,world,shore,u,foothills){
  const clock={value:0};
  breakers(kit,world,shore,clock,foothills);
  const distant=headlands(kit,world);
  return (pose,fx)=>{
    clock.value=fx?u.skogTime.value:0;
    const m=pose.progress*kit.c.length;
    distant.visible=m>325&&m<1670;
  };
}
