import * as T from 'three';
import {SEA} from './rally-water.js';

// Local X points into town, +Z runs along the nave. A shallow raised
// garden basin west of the steps and the sunken canal beside the rampart
// are separate. The latter follows the existing water bed.
const basin=[[-71.1,-146.1],[-43.4,-159.6],[-14,-115.8],[-14,-81.6],
  [-34.8,-81.6],[-43.8,-88.15]];
const canal=[[-42,-92],[-24,-92],[-24,83],[-42,83]];

// Keep one draw and one set of vertices for the colour and shadow passes.
// Insets backed by solid stone and the tiniest leaf tips add no silhouette
// to the shadow map. Three invokes both hooks for each shadow draw.
export function reliefMesh(geometry,material,outline,detail){
  const n=outline.length;
  geometry.setIndex(outline.concat(detail));
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,material);
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.onBeforeShadow=()=>geometry.setDrawRange(0,n);
  mesh.onAfterShadow=()=>geometry.setDrawRange(0,Infinity);
  return mesh;
}

function water(root,u,site){
  const points=[],triangles=[];
  for(const bank of [basin,canal]){
    const base=points.length/3;
    const level=bank===basin?.54:SEA+.035;
    for(const [x,z] of bank)points.push(x,level,z);
    for(let i=1;i<bank.length-1;i++)triangles.push(base,base+i+1,base+i);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(triangles);

  // Intersect the reflected eye ray with the two planes of the rampart.
  // The wave field perturbs the projected arches, piers and shafts of light.
  // There is no second camera or reflection target.
  const mat=new T.ShaderMaterial({
    uniforms:u,
    vertexShader:`
      varying vec3 local,eye;
      void main(){
        local=position;
        eye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 local,eye;
      uniform sampler2D field;
      uniform float skogTime,cloud;
      float stripe(float x,float width){return 1.-smoothstep(.51*width,width,abs(x));}
      void main(){
        vec3 d=normalize(local-eye);
        bool west=local.y>0.;
        vec2 p=west?local.xz:local.zx;
        vec2 dir=west?d.xz:d.zx;
        float bank=west?-68.8:-30.2;
        float distance=max(0.,bank-p.y);
        float k=distance/max(.07,dir.y);
        float t=skogTime;
        float a=texture2D(field,p*vec2(.093,.215)+vec2(.011,.042)*t).r-.5;
        float b=texture2D(field,p*vec2(.15,.47)+vec2(.017,-.044)*t+.137*a).r-.5;
        float ripple=.82*a+.54*b;
        float u=p.x+k*dir.x+2.9*ripple;
        float v=local.y-k*d.y+4.1*ripple;
        float front=smoothstep(-32.,-29.,u)*(1.-smoothstep(9.,12.,u));
        float side=1.-smoothstep(59.,64.,abs(u));
        float wall=(west?front:side)*smoothstep(.04,.13,dir.y);
        float joint=stripe(mod(u+7.2,14.4)-7.2,1.45);
        float door=min(min(abs(u+46.),abs(u+24.)),min(abs(u-18.),abs(u-41.)));
        float tree=max(stripe(u+29.2,2.),stripe(u+25.3,1.45));
        float dark=west?tree:max(.4*joint,stripe(door,2.)*(1.-smoothstep(2.95,4.6,v)));
        float coping=stripe(v-8.,.65);
        vec3 stone=vec3(.64,.37,.155)*(1.-.82*dark+.31*coping);
        vec3 base=mix(vec3(.012,.099,.088),vec3(.027,.254,.246),smoothstep(0.,7.,distance));
        float grazing=1.-smoothstep(.01,.56,-d.y);
        vec3 reflection=mix(vec3(.31,.52,.66),stone,wall);
        vec3 pool=mix(base,reflection,(.09+.28*grazing)*(.92+.29*ripple));
        if(west)pool*=1.-vec3(.32,.18,.33)*tree*grazing;
        float band=west?stripe(u-4.,4.1):.1*joint;
        pool+=vec3(1.38,.81,.24)*band*wall*grazing*smoothstep(-.072,.13,b+.4*a)*(1.-cloud);
        pool*=.88+.44*ripple;
        pool+=vec3(.115,.172,.136)*smoothstep(.19,.39,b+.63*a);
        pool*=.68+.32*smoothstep(.03,2.27,distance);
        pool=mix(pool,pool*vec3(.39,.53,.67),cloud);
        gl_FragColor=vec4(pool,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(g,mat);
  mesh.position.set(site.x,0,site.z);mesh.rotation.y=site.heading;
  mesh.name='palma-parc-estany';
  root.add(mesh);
}

// All the garden silhouettes share one indexed mesh. Build the small
// variations locally so the promenade and spectators keep their own seed.
function gardens(root,site){
  const vertices=[],colours=[],faces=[],detail=[],tint=new T.Color();
  let seed=78091;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  const jitter=()=>random()-.5;
  function point(x,y,z,colour,shade){
    vertices.push(x,y,z);
    tint.set(colour).multiplyScalar(shade);
    for(const v of [tint.r,tint.g,tint.b])colours.push(Math.min(255,Math.round(v*255)));
    return vertices.length/3-1;
  }
  // Join two rings, or a ring to a tip, sharing normals across each crown.
  function connect(a,b){
    const n=Math.max(a.length,b.length);
    for(let i=0;i<n;i++){
      if(a.length>1)faces.push(a[i],a[(i+1)%n],b[i%b.length]);
      if(b.length>1)faces.push(a[(i+1)%a.length],b[(i+1)%n],b[i]);
    }
  }
  function tuft(x,y,z,w,h,d,col,petal){
    const low=[],high=[];
    for(let i=0;i<5;i++){
      const a=i*1.25664+.31*jitter();
      const dx=Math.sin(a)*w,dz=Math.cos(a)*d;
      low.push(point(x+dx,y-h*(.52+.49*random()),z+dz,col,.52+.28*jitter()));
      high.push(point(x+.82*dx,y+h*(.39+.61*random()),z+.79*dz,col,1.17+.67*jitter()));
    }
    connect(low,high);
    faces.push(high[0],high[1],high[2],high[0],high[2],high[3],high[0],high[3],high[4]);
    if(petal){
      for(let i=0;i<9;i++){
        const a=i*.698+.51*jitter();
        const cx=x+w*Math.sin(a),cz=z+d*Math.cos(a);
        const cy=y+h*(.16+1.37*jitter());
        detail.push(point(cx-w*.17,cy,cz+d*.18,petal,.78),
          point(cx,cy+h*.47,cz,petal,1.27),point(cx+w*.18,cy,cz-d*.15,petal,.88));
      }
    }
  }
  function cypress(x,y,z,r,h){
    let last=[point(x,y-.36,z,0x30270c,.45)];
    const twist=.14*jitter();
    for(const [u,width] of [[.018,.62],[.1,.93],[.28,1],[.47,.87],[.61,.74],[.78,.52],[.9,.34],[.97,.17]]){
      const ring=[];
      for(let i=0;i<8;i++){
        const t=i*.7854+.23*jitter(),a=r*width*(1+.39*jitter());
        const light=.67+.44*u+.61*jitter();
        ring.push(point(x+r*twist*u+a*Math.sin(t),y+h*(u+.094*jitter()),z+a*Math.cos(t),
          i%3?0x37681d:0x66962a,light));
      }
      connect(last,ring);
      last=ring;
    }
    connect(last,[point(x+r*twist,y+h,z,0x659633,1.04)]);
    // Narrow, upright sprays break the contour of the column. A dark
    // underside and a few yellow tips catch the sun through the foliage.
    for(let i=0;i<52;i++){
      const f=.056+random()*.8,theta=6.283*random(),reach=r*(1.16-f*f);
      const tip=(angle,scale,lift,col,shade)=>point(x+r*twist*f+reach*scale*Math.sin(angle),
        y+h*(f+lift),z+reach*scale*Math.cos(angle),col,shade);
      const light=i%4?0x577d15:0x9cbf2c;
      detail.push(tip(theta-.37,.73,-.032,0x153513,.61),tip(theta,1,-.02,0x1f4313,.89),
        tip(theta+.078,1.02,.083+random()*.05,light,1));
    }
  }
  function bed(x,y,z,length,along){
    for(let i=0;i<8;i++){
      const off=(i/7-.5)*length;
      const a=x+(along?jitter()*.87:off),b=z+(along?off:jitter()*.87);
      tuft(a,y+.39,b,.85,.54,.81,0x41651a);
      tuft(a-.1,y+.85+jitter()*.45,b-.18,.64,.51,.62,
        i%3?0x9e1926:0x37591a,i%3?0xff4337:0x85b325);
    }
  }
  // The stems bifurcate as they climb the wall. At the top the lateral
  // branches sag under the flowers, with green shoot tips at the ends.
  function vine(x,z,side,size,pink){
    const along=(u,y,d)=>[x+(side?-d:u*size),y,z+(side?u*size:-d)];
    const vertex=(a,b,d,col,shade)=>point(...along(a,b,d),col,shade);
    function shoot(a,b,w,d){
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),da=-w*Math.sin(angle),db=w*Math.cos(angle);
      const l=vertex(a[0]+da,a[1]+db,d,0x462a10,.62);
      const r=vertex(a[0]-da,a[1]-db,d,0x846119,1);
      const q=vertex(b[0]+da,b[1]+db,d,0x493617,.75);
      faces.push(l,r,q,r,vertex(b[0]-da,b[1]-db,d,0x61421f,.84),q);
    }
    function foliage(a,y,d,width,height,flower){
      for(let i=0;i<8;i++){
        const u=a+jitter()*width,v=y+jitter()*height;
        const angle=random()*6.283,r=.18+random()*.25;
        const tint=flower?i%4?pink:0xb70951:i%3?0x48641d:0x7b9023;
        detail.push(vertex(u-r*.24,v,d,flower?0x94094d:0x27410e,.9),
          vertex(u+r*.4,v+r*.4,d+.15,tint,.87),vertex(u+r*Math.cos(angle),v+r*Math.sin(angle),d+.17,tint,1.31));
      }
    }
    // Twin woody stems fan out from the root. The short side shoots
    // carry small leaves along the lower wall and grow denser higher up.
    let start;
    const bias=jitter();
    for(const sign of [-1,1]){
      let prev=[0,.01];
      for(let i=1;i<=9;i++){
        const u=.17*Math.sin(i*1.21)+i*(.061*sign+.12*bias),y=i*.59;
        const next=[u,y];
        shoot(prev,next,.087-i*.004,.18+sign*.086);
        if(i>1){
          const sideShoot=[u+sign*(.13+.14*i*random()),y+.46];
          shoot(next,sideShoot,.034,.23);
          foliage(sideShoot[0],sideShoot[1],.31,.2+.082*i,.51,false);
        }
        prev=next;
      }
      start=prev;
    }
    for(const sign of [-1,1])for(let j=0;j<3;j++){
      let prev=start;
      const reach=1.34+j*1.41+.91*random()+sign*.87;
      const rise=2.34-.81*j+.86*random(),fall=.22+1.63*random();
      for(let i=1;i<=6;i++){
        const f=i/6;
        const u=start[0]*(1-f)+sign*reach*f;
        const y=5.13+rise*Math.sin(1.99*f)-Math.pow(f,5)*fall+.57*jitter();
        const next=[u,y];
        shoot(prev,next,.058,.32);
        foliage(u,y,.38,.68,.74,false);
        if(i<6||j<2){
          const width=.34+.27*random(),depth=.55+.22*random();
          tuft(...along(u,y,depth),width,.39+random()*.32,.43,i%2?0x9e0756:0xc51b72,pink);
          foliage(u,y,depth+.43,width,.85,true);
        }
        prev=next;
      }
    }
  }
  // High accents landward of the rose and two sentinels on the west bank.
  for(const [x,z,r,h] of [[14,-55,1.37,10.4],[19.3,-54,1.04,7.9],[23.7,-52,1.52,12.2]]){
    cypress(x,7.51,z,r,h);
  }
  cypress(-33.15,.63,-74.1,1.32,10.89);
  cypress(-29.59,.63,-74.9,1.09,8.5);
  bed(-30.9,.62,-79.02,7.32,false);
  vine(-23.3,-68.97,false,1.27,0xff49b0);
  vine(-30.91,-64.31,true,.81,0xff88bf);
  for(const z of [-51.4,-31.2,-8,5.6,27,48])cypress(-31.37,.11,z,.97,6.94+random()*2.61);
  vine(-30.58,-36.72,true,.92,0xff5ca7);
  vine(-30.53,10.73,true,.81,0xff73af);
  for(const z of [-62.1,-38.9,-12.7,31.3])bed(-31.48,.15,z,5.3,true);
  // Pale local limestone breaks up the straight waterline.
  for(let i=0;i<31;i++){
    const a=-31.96+.63*i;
    tuft(a,.69+jitter()*.26,-82.1+jitter()*.65,.4+.6*random(),.28+.28*random(),.59,
      [0xdebd87,0xbba580,0xb0845f,0xe7cf9f][i%4]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Uint8BufferAttribute(colours,3,true));
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const mesh=reliefMesh(g,mat,faces,detail);
  mesh.position.set(site.x,0,site.z);mesh.rotation.y=site.heading;
  mesh.name='palma-parc-jardins';
  root.add(mesh);
}

export function parcDeLaMar(root,u,site,b,m,x){
  water(root,u,site);
  gardens(root,site);
  const box=(a,y,z,w,h,d,col,yaw=0)=>b.box(m+z,x+a,y-site.y,w,h,d,col,0,0,yaw);
  // The two banks meet at different heights. Carry the garden across
  // the sloping edge of the canal and step down to the lower walk.
  box(-28.43,-.68,-75.22,12.72,2.56,12.71,0xc89256);
  box(-28.43,.57,-75.22,12.86,.13,12.86,0xeabe7d);
  for(let i=0;i<3;i++)box(-32.1,-.49,-68.68+i*.45,4.68,1.92-.32*i,.49,0xf3bf7e);
  box(-31.17,-.84,-4.8,2.18,1.79,128.2,0xc29055);
  box(-31.17,.073,-4.8,2.28,.13,128.24,0xf1c580);
  for(let i=0;i<basin.length;i++){
    const [a,z]=basin[i],[q,t]=basin[(i+1)%basin.length];
    const yaw=Math.atan2(q-a,t-z),length=Math.hypot(q-a,t-z);
    const midX=(a+q)*.5,midZ=(z+t)*.5;
    box(midX,.19,midZ,.53,1.05,length+.15,0xe6ad6c,yaw);
    box(midX,.76,midZ,.59,.106,length+.17,0xffdc99,yaw);
  }
}
