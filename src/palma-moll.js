import * as T from 'three';
import {SEA} from './rally-water.js';

const white=0xfff9eb,deck=0xdba975,chrome=0xabbac3,glass=0x18405b,blue=0x154670;

// Cross-sections from transom to bow. The cabins share the hull motion,
// including the thin stays and spreaders high above the waterline.
function vessel(sail){
  const positions=[],colours=[],tint=new T.Color();
  function face(tone,...points){
    tint.set(tone);
    for(let i=1;i<points.length-1;i++){
      for(const p of [points[0],points[i],points[i+1]]){
        positions.push(...p);colours.push(tint.r,tint.g,tint.b);
      }
    }
  }
  function beam(a,b,w,colour){
    const [x,y,z]=a,[i,j,k]=b;
    face(colour,[x-w,y,z-w],[x+w,y,z+w],[i+w,j,k+w],[i-w,j,k-w]);
    face(colour,[x+w,y-w,z-w],[x-w,y+w,z+w],[i-w,j+w,k+w],[i+w,j-w,k-w]);
  }
  const offsets=[[-7,1.73],[-4.7,2.23],[1,2.37],[4.1,1.87],[6.38,1.06],[8,.04]];
  function row(scale,h,rise,inset=0){
    return offsets.map(([z,x])=>[x*scale,h+rise*Math.max(0,z/8)**2,z*(1-inset)]);
  }
  function loft(a,b,tone){
    for(const sign of [-1,1]){
      const point=([x,y,z])=>[x*sign,y,z];
      for(let i=1;i<a.length;i++)face(tone,point(a[i-1]),point(a[i]),point(b[i]),point(b[i-1]));
    }
    const mirror=([x,y,z])=>[-x,y,z];
    for(const i of [0,a.length-1])face(tone,a[i],mirror(a[i]),mirror(b[i]),b[i]);
  }
  const keel=row(.47,-1.13,1,.19),stripe=row(.89,.17,.67,.09);
  const chine=row(.91,.29,.66,.077),gunwale=row(1,1.11,.54),cap=row(1,1.18,.54);
  loft(keel,stripe,sail?blue:0x173248);loft(stripe,chine,sail?white:0x19a9b8);
  loft(chine,gunwale,sail?blue:white);loft(gunwale,cap,chrome);
  loft(cap,row(0,1.18,.54),deck);
  function cabin(x,z0,z1,bottom,h,taper,slant,tone){
    const a=[[x,bottom,z0],[x,bottom,z1]],b=[[x*taper,bottom+h,z0],[x*taper,bottom+h,z1-slant]];
    loft(a,b,tone);loft(b,b.map(q=>[0,q[1],q[2]]),tone);
  }
  for(const sign of [-1,1]){
    const pt=(i,h)=>[sign*cap[i][0],cap[i][1]+h,cap[i][2]];
    for(let i=1;i<cap.length;i++){
      beam(pt(i-1,.48),pt(i,.48),.025,chrome);
      beam(pt(i,0),pt(i,.48),.027,chrome);
    }
    for(let j=0;j<4;j++){
      const x=sign*(2.176+.029*j),z=-4+1.35*j;
      face(glass,[x,.58,z],[x,.58,z+.84],[x+sign*.079,.83,z+.84],[x+sign*.079,.83,z]);
    }
  }
  if(sail){
    cabin(1.53,-3.1,3.21,1.14,.58,.91,.3,white);
    cabin(1.31,-3.1,2.8,1.72,.35,.88,1,glass);
    cabin(1.25,-3.18,1.95,2.07,.14,.95,.1,white);
    beam([0,1.51,.57],[0,19.12,.57],.087,white);
    beam([0,3.25,.57],[0,3.25,-5.32],.17,blue);
    for(const y of [7.4,12.88])beam([-1.45,y,.57],[1.45,y,.57],.062,chrome);
    for(const sign of [-1,1]){
      beam([0,18.95,.57],[2.14*sign,1.15,.08],.018,chrome);
      beam([0,18.94,.57],[0,1.45,7.5*sign],.023,chrome);
    }
    face(0xe6412f,[0,17.83,.57],[0,18.95,.57],[.79,18.27,-1.41]);
  }else{
    cabin(1.93,-4.37,4.51,1.16,.43,.98,.27,white);
    cabin(1.93,-4.37,4.24,1.59,1.05,.81,1.76,glass);
    cabin(1.88,-5.27,2.81,2.64,.29,.96,.33,white);
    cabin(1.46,-3.53,2.31,2.93,.61,.81,.99,glass);
    cabin(1.36,-3.82,1.48,3.54,.26,.94,.27,white);
    for(const sign of [-1,1]){
      beam([1.79*sign,1.24,-4.91],[1.55*sign,2.7,-4.3],.13,white);
      beam([1.91*sign,1.54,-1.56],[1.57*sign,2.74,-2.26],.14,white);
      beam([.64*sign,3.7,-2.1],[.24*sign,4.62,-2.52],.112,white);
    }
    beam([0,3.72,-2.08],[.12,5.72,-2.48],.06,chrome);
    beam([-.92,4.62,-2.51],[.92,4.62,-2.51],.17,white);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  g.computeVertexNormals();return g;
}

export function moll(c,root,u,rand,sites){
  const at=root.userData.rallyAt,types=[vessel(false),vessel(true)],space=[];
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.customProgramCacheKey=()=>'palma-moll';
  material.onBeforeCompile=s=>{
    s.uniforms.skogTime=u.skogTime;
    s.vertexShader='uniform float skogTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float beat=skogTime*1.56+dot(instanceMatrix[3].xz,vec2(.062,.119));
      transformed.y+=.072*sin(beat)+.016*position.z*cos(beat*.83);
      transformed.x+=position.y*.018*sin(beat*.71);
    `);
  };
  const actor=new T.Object3D();
  const stations=[[-7,1.94],[-4.7,2.24],[1,2.4],[4.1,1.96],[6.38,1.12],[8,.45]];
  for(let start=-70;start<sites.portella;start+=164){
    const groups=[[],[]];
    for(const row of [0,1]){
      const sailing=rand()<.5;
      for(let m=start+5;m<Math.min(sites.portella-19,start+164);m+=9.42+rand()*1.31){
        if(m>sites.seu-16&&m<sites.portella-61)continue;
        const sail=row?sailing||rand()<.72:m>85&&rand()<.42;
        const hero=!row&&m>24&&m<73;
        const k=hero?1.36:row?1.12+rand()*.64:.73+rand()*.37;
        const x=row?-37.8:-c.widthAt(m/c.length)*.5-13.46-(k-.74)*6.79;
        const p=c.at(m/c.length,x),heading=p.heading+(hero?.04:row?.63:1.22)+.2*rand();
        const cos=Math.cos(heading),sin=Math.sin(heading);
        const hull=[];
        if(stations.some(([z,w])=>[-1,1].some(sign=>at.contactHeight(
          p.x+(sin*z+cos*sign*w)*k,p.z+(cos*z-sin*sign*w)*k)>SEA-.25)))continue;
        for(const z of [-5.5,-1.4,2.5,6.17]){
          hull.push({x:p.x+sin*z*k,z:p.z+cos*z*k,r:k*2.61});
        }
        // The bows of adjacent yachts cannot touch, even on the inside
        // of a tight harbour bend. Probe the same bed used by the tyres.
        if(hull.some(q=>at.contactHeight(q.x,q.z)>SEA-.32||
          space.some(a=>(q.x-a.x)**2+(q.z-a.z)**2<(q.r+a.r)**2)))continue;
        space.push(...hull);
        actor.position.set(p.x,SEA,p.z);
        actor.scale.setScalar(k);actor.rotation.y=heading;actor.updateMatrix();
        groups[+sail].push(actor.matrix.clone());
      }
    }
    groups.forEach((list,i)=>{
      if(!list.length)return;
      const batch=new T.InstancedMesh(types[i],material,list.length);
      list.forEach((matrix,j)=>batch.setMatrixAt(j,matrix));
      batch.name=i?'palma-velers':'palma-iots';batch.castShadow=batch.receiveShadow=true;
      root.add(batch);
    });
  }
}
