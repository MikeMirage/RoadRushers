import * as T from 'three';
import {rallyAnchor,bindRallyPiece} from './rally-anchors.js';
import {markPlayerOccluder} from './local-occlusion.js';

// Rigid, metre-scaled local coordinates. UVs are measured on the actual
// façade, so stones, louvres and barrel tiles retain their size on a bend.
function facade(){
  const material=new T.MeshLambertMaterial();
  material.customProgramCacheKey=()=>'tramuntana-pedra';
  material.onBeforeCompile=s=>{
    const vary='varying vec3 vPedra;\n';
    s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 dim=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 p=position*dim;
      float masonry=step(1.1,dim.y)*step(2.5,max(dim.z,dim.x));
      float tile=step(.41,abs(normal.y))*step(2.3,min(dim.z,dim.x))*step(dim.y,.35);
      float louvre=step(dim.x,.18)*step(dim.z,.69)*step(.95,dim.y);
      vPedra=vec3(mix(vec2(mix(p.x,p.z,abs(normal.x)),p.y+dim.y*.5),p.xz,tile),masonry+2.*tile+3.*louvre);
    `);
    s.fragmentShader=vary+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 uv=vPedra.xy;
      vec2 px=max(fwidth(uv),vec2(.001));
      if(vPedra.z>.5 && vPedra.z<1.5){
        vec2 brick=uv*vec2(1.68,3.1);
        brick.x+=floor(brick.y)*.53;
        float id=fract(dot(floor(brick),vec2(.3829,.688)));
        brick.x+=.06*sin(uv.y*14.+floor(brick.y));
        vec2 d=abs(fract(brick)-.5);
        vec2 seam=smoothstep(.46-px,.488+px,d);
        float chip=fract(dot(floor(uv*37.),vec2(.2321,.8381)));
        float relief=.22*(id-.53)-.235*max(seam.x,seam.y)+.13*(chip-.5);
        diffuseColor.rgb*=1.+relief*(1.-smoothstep(.05,.25,px.y))-.21*(1.-smoothstep(.4,2.6,uv.y));
      }else if(vPedra.z>2.5){
        diffuseColor.rgb*=1.+.25*sin(uv.y*59.)*(1.-smoothstep(.015,.085,px.y));
      }else if(vPedra.z>1.5){
        diffuseColor.rgb*=1.+(.21*sin(uv.y*32.)+.09*sin(uv.x*16.))*(1.-smoothstep(.06,.2,px.x));
      }
    `);
  };
  return material;
}

// Exposed limestone beds continue from the road cut out to the headlands.
function rock(){
  const g=new T.DodecahedronGeometry(.5,0),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    p.setXYZ(i,x*(1-.46*y)+.08*z,y+.053*Math.cos(9*x-4*z),z-.21*y);
  }
  g.computeVertexNormals();return g;
}
function limestone(){
  const material=new T.MeshLambertMaterial();
  material.customProgramCacheKey=()=>'tramuntana-calcaria';
  material.onBeforeCompile=s=>{
    const vary='varying vec3 vCalc;\n';
    s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vCalc=(instanceMatrix*vec4(position,1.)).xyz;
    `);
    s.fragmentShader=vary+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float p=vCalc.y+.24*vCalc.z+.47*vCalc.x+.14*sin(vCalc.z*2.);
      float band=sin(p*2.8)+.43*sin(p*8.2);
      float erode=sin(4.4*vCalc.z+5.1*vCalc.x+1.3*sin(p*3.));
      diffuseColor.rgb*=.97+.081*band+.042*erode-.122*smoothstep(.73,1.4,band);
    `);
  };
  return material;
}

function footprint(o){
  const m=o.matrix.elements,center=o.position,hw=o.scale.x*.5,hd=o.scale.z*.5;
  const a=rallyAnchor('rock',center.x,center.y-o.scale.y*.5,center.z,Math.hypot(hw,hd),o.scale.y);
  a.hull=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>({
    x:center.x+(x*m[0]+z*m[8])*.5,z:center.z+(x*m[2]+z*m[10])*.5
  }));
  for(const [i,p] of a.hull.entries()){
    const q=a.hull[(i+1)%4],len=Math.hypot(q.x-p.x,q.z-p.z);
    p.nx=(q.z-p.z)/len;p.nz=(p.x-q.x)/len;
  }
  return a;
}

export function tramuntanaKit(c,root,venue='tramuntana'){
  const paint=facade(),unit=new T.BoxGeometry(),plain=new T.MeshLambertMaterial();
  const types={
    box:[unit,paint],rock:[rock(),limestone()],leaf:[new T.IcosahedronGeometry(.5),plain],
    rod:[new T.CylinderGeometry(.5,.5,1,10),plain],cone:[new T.CylinderGeometry(.083,.5,1,8),plain],
    glow:[unit,new T.MeshBasicMaterial({toneMapped:false})]
  };
  const item=new T.Object3D(),colour=new T.Color(),chunks=[];
  const terrain=root.userData.rallyAt;
  function batch(name,{cut=false,parent=root,reach=250}={}){
    const groups=new Map();
    function place(type,p,w,h,d,color,roll=0,pitch=0,yaw=0,anchor=null){
      item.position.set(p.x,p.y,p.z);item.scale.set(w,h,d);
      item.rotation.set(pitch,yaw,roll,'YXZ');item.updateMatrix();
      if(anchor===true)anchor=footprint(item);
      if(!groups.has(type))groups.set(type,[]);
      groups.get(type).push([item.matrix.clone(),color,anchor]);
    }
    function frame(m,x=0,dy=0,turn=0){
      const p=c.at(m/c.length,x),angle=p.heading+turn;
      if(!c.closed&&m>c.length){
        p.x+=(m-c.length)*p.tangent.x;
        p.z+=(m-c.length)*p.tangent.z;
      }
      p.y+=dy;
      const co=Math.cos(angle),si=Math.sin(angle);
      function point(x,y,z){
        return {x:p.x+x*co+z*si,y:p.y+y,z:p.z+z*co-x*si};
      }
      const shape=type=>(x,y,z,w,h,d,color,roll=0,pitch=0,yaw=0,anchor=null)=>
        place(type,point(x,y,z),w,h,d,color,roll,pitch,angle+yaw,anchor);
      return {p,point,angle,box:shape('box'),rod:shape('rod'),glow:shape('glow'),leaf:shape('leaf'),
        cone:shape('cone'),rock:shape('rock')};
    }
    function done(){
      const bounds=new T.Sphere(),meshes=[];
      for(const [type,list] of groups){
        const [g,mat]=types[type];
        const mesh=new T.InstancedMesh(cut?g.clone():g,mat,list.length);
        mesh.name=venue+'-'+name+'-'+type;
        mesh.castShadow=mesh.receiveShadow=type!=='glow';
        list.forEach(([matrix,tint,a],i)=>{
          mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,colour.set(tint));
          bindRallyPiece(mesh,i,a);
        });
        if(cut)markPlayerOccluder(mesh);
        mesh.computeBoundingSphere();
        bounds.union(mesh.boundingSphere);
        meshes.push(mesh);parent.add(mesh);
      }
      if(parent===root&&meshes.length)chunks.push({meshes,center:bounds.center,distance:(bounds.radius+reach)**2});
      groups.clear();
    }
    return {frame,place,done};
  }
  function distant(mesh,reach){
    mesh.geometry.computeBoundingSphere();
    const {center,radius}=mesh.geometry.boundingSphere;
    chunks.push({meshes:[mesh],center,distance:(radius+reach)**2});
    root.add(mesh);
  }
  function cull(p){
    for(const b of chunks){
      const visible=(p.x-b.center.x)**2+(p.z-b.center.z)**2<b.distance;
      for(const mesh of b.meshes)mesh.visible=visible;
    }
  }
  return {c,root,types,terrain,batch,cull,distant};
}
