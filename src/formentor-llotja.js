import * as T from 'three';
import {portHouseMetres} from './mallorca-formentor.js';

// The three galleries are laid out on a single measured elevation. Coordinates
// in the drawing run right, down and into the loggia. Bake the entire house,
// including its openwork, into one locally culled draw with real shadows.
const metre=.028, ivory=0xfff6eb, stone=0xe6d9ca, shadow=0xb4a397, plaster=0xfffafa;
const blue=0x1074a1, cyan=0x42b4d3, ink=0x07324d;
const doorPane=0x263c44, balconyPane=0x435765, glint=0x485a5e;

function builder(){
  const pos=[],colors=[],index=[],light=[],col=new T.Color();
  // The surround is white in full sun. Inside, it receives mostly bounced
  // light. Sample the same falloff on shutters, columns and plaster so the
  // porch retains its depth with directional shadows disabled.
  const ramp=T.MathUtils.smoothstep;
  function occlusion(x,y,z){
    if(y>=431){
      const depth=ramp(z,10,88);
      const under=.33+.35*ramp(y,431,574)-.22*ramp(y,558,605);
      const floor=y>607&&x>=180&&x<=247;
      const reveal=1-.23*(1-ramp(Math.min(x-27,404-x),0,32));
      if(floor)return .93-.36*depth;
      return (1-depth*(1-under*reveal))*(1-.24*ramp(y,646,659));
    }
    if(z<40||y<279)return 1;
    const lower=ramp(y,360,411)*.53;
    const eave=.52*(1-ramp(y,279,312));
    return (1-eave-lower)*(1-.22*(1-ramp(Math.min(x-29,402-x),0,30)));
  }
  function interior(x,y,z,tint){
    // Light escapes through the fanlights and through the glass between
    // the real mullions. A small amount reaches the surrounding plaster.
    if(z<13||z>99)return 0;
    if(tint===doorPane||tint===balconyPane||tint===glint){
      return (tint===glint?.77:1)*(.81-.35*ramp(y,490,564));
    }
    const spill=1-ramp(Math.abs(x-226),15,102);
    return .115*spill*ramp(z,21,86)*(1-ramp(Math.abs(y-524),36,109));
  }
  function face(tint,a,b,c,d){
    col.set(tint);
    // Share corners within each quad but keep the normals of the mouldings
    // separate from the plaster planes. One 16-bit index buffer per house.
    const base=pos.length/3;
    index.push(base,base+1,base+2);
    if(d)index.push(base,base+2,base+3);
    const white=Math.max(col.r,col.g,col.b)>.7;
    for(const [x,y,z] of d?[a,b,c,d]:[a,b,c]){
      pos.push(z*metre,(659-y)*metre,(x-216)*metre);
      light.push(Math.round(255*interior(x,y,z,tint)));
      const k=occlusion(x,y,z),bounce=white?1.16*k:1.06*(.29+.71*k);
      colors.push(col.r*bounce*(1+.094*k),col.g*bounce*(1+.04*k),col.b*bounce*(1.155-.185*k));
    }
  }
  function box(l,t,f,r,b,k,c,rows,cols){
    const a=[l,t,f],v=[r,t,f],w=[r,b,f],d=[l,b,f];
    const e=[l,t,k],g=[r,t,k],h=[r,b,k],i=[l,b,k];
    // Drawing +Y points down and the external face looks along -X.
    if(rows){
      // Only the broad front planes need extra vertices to catch the
      // gradients below the coping and near the floor.
      const xs=[l,...cols,r],ys=[t,...rows,b];
      for(let j=1;j<xs.length;j++)for(let n=1;n<ys.length;n++){
        const u=xs[j-1],x=xs[j],y=ys[n-1],z=ys[n];
        face(c,[u,y,f],[u,z,f],[x,z,f],[x,y,f]);
      }
    }else face(c,a,d,w,v);
    face(c,e,g,h,i);face(c,d,i,h,w);
    face(c,a,v,g,e);face(c,v,w,h,g);face(c,d,a,e,i);
  }
  function lathe(x,z,profile,n=10){
    for(let j=0;j<n;j++){
      const p=(i,[y,r])=>[x+r*Math.cos(i*2*Math.PI/n),y,z+r*Math.sin(i*2*Math.PI/n)];
      for(let i=1;i<profile.length;i++){
        const a=profile[i-1],b=profile[i];
        if(profile.at(-1)[0]>profile[0][0])face(b[2],p(j,a),p(j,b),p(j+1,b),p(j+1,a));
        else face(b[2],p(j,a),p(j+1,a),p(j+1,b),p(j,b));
      }
    }
  }
  function ring(x,y,z,rx,ry,weight,depth,c,half=false){
    const n=half?24:16;
    const inside=half?0xc5af9c:0xbaa899;
    let prev;
    for(let i=0;i<=n;i++){
      const a=i*(half?Math.PI:2*Math.PI)/n;
      const point=(r,d)=>[x+(rx+r)*Math.cos(a),y-(ry+r)*Math.sin(a),z+d];
      const next=[point(0,0),point(weight,0),point(weight,depth),point(0,depth)];
      if(prev)for(let j=0;j<4;j++){
        const k=(j+1)%4;
        face(j===3?inside:j===1?stone:c,prev[j],prev[k],next[k],next[j]);
      }
      prev=next;
    }
  }
  function roundTop(x,y,z,r,c){
    for(let i=0;i<16;i++){
      const p=j=>[x+r*Math.cos(j*Math.PI/16),y-r*Math.sin(j*Math.PI/16),z];
      face(c,[x,y,z],p(i),p(i+1));
    }
  }
  function finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setAttribute('lamplight',new T.Uint8BufferAttribute(light,1,true));
    geo.setIndex(index);
    geo.computeVertexNormals();geo.computeBoundingBox();
    return geo;
  }
  return {box,face,ring,lathe,roundTop,finish};
}

// Scalloped openwork. The little ties run from the ovals to the coping,
// including the half-height version on the street side of the porch.
function rail(draw,l,r,top,bottom,z,groups,count){
  const {box,ring}=draw;
  box(l,top,z,r,top+5,z+8,ivory);
  box(l,top+5,z+2,r,top+7,z+7,0xbfae9a);
  box(l,bottom-7,z+1,r,bottom,z+8,stone);
  box(l-2,bottom-7,z-1,r+2,bottom-4,z+6,ivory);
  const step=(r-l)/groups;
  for(let i=0;i<=groups;i++){
    const p=l+i*step;
    box(p-3,top+3,z,p+3,bottom,z+8,ivory);
    box(p-4,top-1,z-1,p+4,top+6,z+9,plaster);
    box(p-4,bottom-9,z-1,p+4,bottom,z+9,ivory);
    if(i===groups)break;
    const w=(step-5)/count,mid=(top+bottom-1)/2;
    for(let j=0;j<count;j++){
      const x=p+2.5+(j+.5)*w;
      ring(x,mid,z+1,w*.5-2,(bottom-top-15)*.5,2.35,5,plaster);
      for(const y of [top+6,bottom-10])box(x-2.6,y,z+.8,x+2.6,y+4,z+6,ivory);
      if(j){
        const u=x-w/2;
        box(u-1,mid-4,z,u+1,mid+4,z+6,ivory);
        for(const s of [-1,1]){
          const y=mid+s*(bottom-top-13)*.5;
          draw.face(ivory,[u-5,y,z],[u,y-9*s,z+.3],[u+5,y,z]);
        }
      }
    }
  }
}

function windowSet(draw,x,y,foot,z,door=false){
  const {roundTop,box,ring,face}=draw;
  const wood=0x4d2a20,glass=door?doorPane:balconyPane,w=door?22.5:17.4;
  const center=x===226,level=y<400;
  const frame=door?wood:center?ivory:cyan;
  const casing=center?shadow:stone;
  roundTop(x,y,z,w,center?glass:ink);ring(x,y,z-2,w,w,2,3,casing,true);
  box(x-w,y,z,x+w,foot,z+1,center?glass:ink);
  for(const side of [-1,1]){
    const edge=x+side*w;
    box(edge-1,y,z-2,edge+1,foot,z+1,frame);
  }
  box(x-1.4,y-(center?0:w),z-2,x+1.4,foot,z,frame);
  box(x-w,y-1,z-2,x+w,y+1,z,frame);
  if(!center){
    // The blades shorten to follow the head of the arch.
    for(let h=-w+2;h<foot-y;h+=4.2){
      const dx=Math.sqrt(w*w-Math.min(h,0)**2);
      face(level?blue:0x19546a,[x-dx,y+h,z-.6],[x+dx,y+h,z-.6],
        [x+dx,y+h+3.4,z-1.6],[x-dx,y+h+3.4,z-1.6]);
    }
    box(x-w,y+7,z-2,x+w,y+9,z,frame);
  }else{
    // A pair of outward-folded shutters, with a curved free edge.
    for(const side of [-1,1]){
      const p=(d,h,offset=0)=>[x+side*(w+d*.94),y+h,z-2-d*.40-offset];
      for(let i=0;i<10;i++){
        const a=w*i/10,b=w*(i+1)/10;
        const crown=d=>-Math.sqrt(w*w-(w-d)**2);
        face(blue,p(a,crown(a)),p(b,crown(b)),p(b,foot-y),p(a,foot-y));
      }
      for(let h=-w+2;h<foot-y;h+=4.4){
        const d=w-Math.sqrt(w*w-Math.min(h,0)**2);
        face(0x238bad,p(d,h,.2),p(w,h,.2),p(w,h+1.6,.5),p(d,h+1.6,.5));
      }
      for(const d of [1,w-1])
        face(cyan,p(d-1,-d-1,.8),p(d+1,-d-1,.8),p(d+1,foot-y,.8),p(d-1,foot-y,.8));
    }
    if(door){
      box(x-w,y+52,z-2,x+w,y+55,z,wood);
      box(x-w,foot-26,z-2,x+w,foot,z,wood);
      for(const s of [-1,1]){
        const k=x+s*10;
        box(k-1,y,z-1,k+1,foot-20,z,wood);
        box(k-7,foot-23,z-3,k+7,foot-4,z-2,0x502d23);
        face(wood,[x-1,y,z-2],[x+s*14-1,y-16,z-2],[x+s*14+1,y-16,z-2],[x+1,y,z-2]);
      }
      // A small, muted sky reflection stays behind the glazing bars.
      for(const side of [-1,1]){
        const p=u=>x+u*side;
        face(glint,[p(1.35),y+2,z-.2],[p(8.9),y+2,z-.2],
          [p(8.9),y+18,z-.2],[p(1.35),y+13,z-.2]);
      }
      box(x-4,y+58,z-4,x-2,y+66,z-1,0xd19f4c);
    }else box(x-w,y+2,z-2,x+w,y+5,z,ivory);
  }
}

function porch(draw){
  const {box,face,lathe,ring}=draw;
  box(16,430,0,415,447,13,plaster);
  for(const x of [97,213,329]){
    // Open voussoirs, with an actual soffit and shaded inner reveal.
    const edge=i=>[x+54*Math.cos(Math.PI*i/24),504-56*Math.sin(Math.PI*i/24)];
    for(let i=0;i<24;i++){
      const a=edge(i),b=edge(i+1);
      for(const d of [0,13])face(d?stone:plaster,[a[0],446,d],[b[0],446,d],[...b,d],[...a,d]);
      face(stone,[...a,0],[...b,0],[...b,13],[...a,13]);
    }
    ring(x,504,-1.7,54,56,3.2,3,ivory,true);
  }
  for(const x of [155,271]){
    box(x-4,445,0,x+4,515,13,plaster);
    lathe(x,5,[[509,5],[513,7,ivory],[518,7,plaster],[521,4,stone],[587,4.8,ivory],[593,7,plaster],[601,7,stone]],12);
  }
  for(const x of [16,383])box(x,445,0,x+27,659,13,plaster);
  for(const [l,r] of [[16,183],[245,413]]){
    box(l,633,0,r,662,18,stone);
    box(l,642,-.5,r,655,8,ivory);
    rail(draw,l+20,r-16,596,641,0,1,5);
  }
  for(const x of [175,253]){
    box(x-9,596,-1,x+9,656,18,plaster);
    lathe(x,6,[[573,0],[575,4,ivory],[581,5.2,plaster],[586,3,ivory],[590,2,stone],[592,5,ivory],[597,6,plaster]]);
  }
  for(let i=0;i<7;i++){
    const z=-5+i*11,y=651-i*7;
    box(183,y,z,245,662,z+11,i<2?0x935239:0x656956);
    box(182,y-1,z-1,246,y+1,z+1,i<2?0xce865b:0x83866f);
  }
  // Limestone landings at either side of the entry. A darker toe course
  // grounds the front rail and the stair in the footpath.
  box(23,602,70,407,660,105,0x9f8876);
  for(const [a,b] of [[16,183],[245,413]]){
    box(a,656,-1,b,660,0,0xb2a193);
    box(a+3,640,-1,b-4,643,0,0xcebcaa);
    for(let j=1;j<5;j++)box(a+32*j,643,-.65,a+32*j+.65,656,-.4,0xcbb9ae);
  }
  box(30,594,11,180,639,100,0xcbbdb1);
  box(248,594,11,394,639,100,0xcbbdb1);
}

function pot({lathe,face},x,y,z,k){
  lathe(x,z,[[y,9*k],[y-17*k,12*k,0xb95d34],[y-20*k,13*k,0xd97744],[y-22*k,13*k,0xf49c5f],[y-22*k,0,0x423226]]);
  // Thin curved fronds spill out of the two pots by the staircase. The
  // deeper planters carry taller stems to silhouette against the porch.
  const porch=z>0,stem=porch?(x<200?15:24):0;
  if(porch)lathe(x,z,[[y-22*k,2.6],[y-22*k-stem,1.6,0x5b4527]],6);
  const base=y-21*k-stem,n=28;
  for(let i=0;i<n;i++){
    const a=i*2.4+x*.7,r=(11+18*i/n)*k,h=(29-13*i/n+7*Math.sin(2.2*i))*k;
    const height=base+(i%4===3?stem*.92:0),dx=Math.sin(a),dz=Math.cos(a);
    const leaf=(t,w,d)=>[x+dx*r*t+dz*w*k,height-h*d,z+dz*r*t-dx*w*k];
    const mid=leaf(.54,0,1),end=leaf(1,0,.96-.59*i/n),root=leaf(0,0,0);
    for(const side of [-1,1]){
      const edge=leaf(.48,(porch?2.71:2.03)*side,.91);
      const c=side>0?(i%2?0x83993a:0x5a8524):(i%2?0x395d21:0x586421);
      face(c,root,edge,mid);
      face(c,mid,edge,end);
    }
  }
}

export function portHouse(kit,street,nightMix={value:0}){
  const draw=builder(),{box,lathe}=draw;
  const m=portHouseMetres,front=9.65;
  // A two-storey white façade set back behind the shaded porch. The roof
  // terrace and first-floor balcony have distinct spans in the reference.
  const returns=[30,55,376,402];
  box(16,280,60,415,429,367,plaster,[287,299,318,362,389,410],returns);
  box(16,428,100,415,661,367,plaster);
  box(16,431,98,415,603,100,0xe4dacf,[461,497,561,589],returns);
  box(26,434,13,403,440,96,0xbba28a);
  box(26,442,94,403,446,98,0xbca792);
  for(const x of [16,402])box(x,285,14,x+13,661,102,ivory);
  box(16,418,-4,415,433,102,ivory);
  box(15,423,-6,416,428,100,stone);
  box(16,428,-5,415,434,100,plaster);
  box(16,434,-.25,415,437,1,0xd2bfab);
  box(14,278,49,417,287,366,stone);
  box(13,274,45,418,280,367,ivory);
  rail(draw,20,411,381,424,-1,3,5);
  rail(draw,20,411,232,278,50,3,6);
  porch(draw);
  for(const x of [125,226,326]){
    windowSet(draw,x,x===226?337:343,419,59);
    windowSet(draw,x,x===226?492:500,x===226?605:596,96,x===226);
  }
  for(const x of [161,264])pot(draw,x,658,-11,.94);
  for(const x of [67,363])pot(draw,x,599,70,1.38);
  // Service pipe, small wall vent and the coping over the street.
  lathe(401,49,[[287,2],[417,2,0xc3b8aa]],7);
  for(const y of [296,342,384])box(398,y,46,404,y+2,53,0x88796f);
  // Short iron brackets, joints and the shadow line of the roof ledge.
  box(22,286,55,410,290,61,0xb8a698);
  for(const x of [163,278]){
    const p=[x,289,50];
    draw.face(shadow,p,[x+2,289,50],[x-1,317,58],[x-4,317,58]);
    draw.face(0xd3c9bd,p,[x-4,317,58],[x-5,316,56],[x,289,48]);
  }
  draw.ring(71,333,56,5.1,4.3,2.2,4,0xc8bcaa);
  box(66,329,58,76,337,61,0x40332e);
  box(16,658,-7,415,672,18,stone);
  const f=street.frame(m,front,.103);
  // Like its neighbours the villa has a solid footprint. Leave the
  // promenade clear. The lip of the terrace is the outermost wall.
  for(const sign of [-1,1]){
    const side=z=>sign*(5.57+z),tint=sign<0?0xffcc94:0xfbd3a1;
    f.box(6.25,9.63,side(3.18),10.12,19.96,6.34,tint,0,0,0,true);
    f.box(6.24,19.61,side(3.18),10.65,.23,6.66,ivory);
    for(let i=0;i<6;i++){
      const y=i*3.23;
      f.box(1.12,y+1.58,side(3.02),.21,2.7,4.51,stone);
      for(const z of [1.94,4.1]){
        f.box(1.04,y+1.6,side(z),.11,2.53,2.04,i?0x506575:0x323233);
        f.box(.978,y+1.6,side(z),.05,2.5,.05,ivory);
      }
      if(!i){
        f.box(.92,2.81,side(3.02),.66,.105,4.56,0xc0825b);
        f.box(.936,.41,side(3.02),.121,.76,4.54,0xad8a66);
        continue;
      }
      for(const z of [1,2,3,4,5])f.box(1.015,y+1.65,side(z),.21,2.57,.094,ivory);
      if((i+sign)%3){
        for(const z of [1.3,4.7]){
          f.box(-.41,y+.68,side(z),.47,.36,1.78,0x963d23);
          f.box(-.415,y+.875,side(z),.54,.083,1.83,0xcc6b47);
          for(let j=0;j<6;j++){
            const h=y+.947+.11*Math.sin(j+i);
            f.leaf(-.48,h,side(z-.69+j*.29),.63,.59,.57,j%3?0x426432:0x6b9e31);
            f.leaf(-.66,h+.14,side(z-.69+j*.29),.38,.39,.46,j%3?0xf73462:0xff6074);
          }
        }
      }
      f.box(.37,y,side(3.12),1.85,.29,5.89,sign<0?0x9d4937:ivory);
      f.box(-.49,y+1,side(3.12),.064,.063,5.88,0x473c3c);
      for(let j=0;j<18;j++)f.box(-.49,y+.55,side(.26+j*.337),.03,.9,.03,0x473c3c);
    }
  }
  const b=kit.batch('pollença',{reach:145});
  const geo=draw.finish().translate(-5.14,-5.9,0).scale(1/10.28,1/11.8,1/11.17);
  // Recesses need two-sided lighting. Write back faces only to the
  // shadow map so the sunlit white plaster cannot shadow itself.
  const plasterwork=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  plasterwork.shadowSide=T.BackSide;
  // The return in Cine and the race share the same dusk uniform. Keep the
  // lit panes in the façade batch without a light or a per-frame update.
  plasterwork.customProgramCacheKey=()=>'pollenca-porxo';
  plasterwork.onBeforeCompile=shader=>{
    shader.uniforms.nightMix=nightMix;
    const varying='varying float vLamplight;\n';
    shader.vertexShader=varying+'attribute float lamplight;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vLamplight=lamplight;');
    shader.fragmentShader=varying+'uniform float nightMix;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=vec3(1.26,.56,.179)*smoothstep(.25,.85,nightMix)*vLamplight;
    `);
  };
  kit.types.llotja=[geo,plasterwork];
  b.place('llotja',f.point(5.14,5.9,0),10.28,11.8,11.17,0xffffff,0,0,f.angle,true);
  b.done();
}
