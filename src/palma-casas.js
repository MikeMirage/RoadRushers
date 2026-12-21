import {InstancedBufferAttribute} from 'three';
import {kit} from './sweden-landmarks.js';
import {rallyAnchor} from './rally-anchors.js';
import {mares} from './palma-seu.js';

const plaster=[0xecca93,0xd98b60,0xf1debd,0xe3b777,0xd69574,0xf7e2c2,0xbc7059,0xffce94,0xe8b994];
const stucco=[0xeed9af,0xd39f7d,0xf9e9cd,0xeac89d,0xdab092,0xf7e5c7,0xc58d76,0xf5d3ab,0xe5bf91];
const fabrics=[0x337567,0xc0553b,0x315877,0xeb8629,0xa53041];
const ink=0x2e3940,cream=0xffe2b4,wood=0x7c4a38,terra=0xb45737;
const pick=(colours,r)=>colours[Math.floor(r()*colours.length)];

// Inset shutters, horizontal louvres and ground-floor arches follow the
// dimensions of each facade. Only things that break the silhouette, such
// as balconies, blinds and overhanging eaves, need their own meshes.
function shutters(mat,u){
  mat.customProgramCacheKey=()=>'palma-persianes';
  mat.onBeforeCompile=s=>{
    s.uniforms.nightMix=u.nightMix;
    s.uniforms.cloud=u.cloud;
    const vary='varying vec4 vCasa; varying float vPortal;\n';
    s.vertexShader=vary+'attribute float tiled;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      float width=mix(size.x,size.z,abs(normal.x));
      float side=mix(position.x,position.z,abs(normal.x));
      vPortal=fract(dot(floor(instanceMatrix[3].xz),vec2(.23473,.65781)));
      float wall=step(7.,size.y)*step(5.,min(size.x,size.z))*(1.-abs(normal.y));
      vCasa=vec4((side+.5)*floor(width/3.25+.5),(position.y+.5)*size.y-2.8,wall,width);
      if(tiled>.5&&normal.y>.5)vCasa=vec4((position.xz+.5)*size.xz,-1.,size.x);
    `);
    s.fragmentShader=vary+'uniform float nightMix,cloud;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float lamplit=0.;
      if(vCasa.z<-.5){
        // Curved terracotta tiles. Fade both grooves and joints when
        // their projected width falls below a pixel on the phone.
        vec2 p=vCasa.xy*vec2(2.51,4.2);
        vec2 aa=min(vec2(.51),fwidth(p));
        float overlap=smoothstep(.84-aa.x,1.+aa.x,fract(p.x));
        float roll=cos(6.28318*p.y);
        float tone=fract(dot(floor(p),vec2(.61,.38))+vPortal)-.5;
        float detail=(.118*roll+.175*tone-.39*overlap)*(1.-smoothstep(.12,.43,max(aa.x,aa.y)));
        diffuseColor.rgb*=.94+detail;
      }else if(vCasa.z>.5){
        float y=vCasa.y;
        float fl=max(0.,floor((y-.58)/3.19));
        float u=abs(fract(vCasa.x)-.5), v=y-3.19*fl;
        float edge=max(.003,fwidth(vCasa.x));
        float blur=max(.012,fwidth(y));
        float seed=fract(floor(vCasa.x)*.687+fl*.732+vPortal);
        float open=step(.34,seed);
        float top=1.-smoothstep(2.29,2.86,v);
        float pane=1.-smoothstep(.164-edge,.164+edge,u);
        float between=smoothstep(.61-blur,.61+blur,v)*(1.-smoothstep(2.6-blur,2.6+blur,v));
        float frame=smoothstep(.48-blur,.48+blur,v)*(1.-smoothstep(2.75-blur,2.75+blur,v))*
          (1.-smoothstep(.217-edge,.217+edge,u));
        float bays=floor(vCasa.w/3.25+.5);
        float corner=min(vCasa.x,bays-vCasa.x)*vCasa.w/bays;
        float revealWidth=smoothstep(.103-edge,.175+edge,u);
        float sill=(1.-smoothstep(.25-edge,.25+edge,u))*
          (1.-smoothstep(.046,.076+blur,abs(v-.52)));
        vec3 wall=diffuseColor.rgb*(.86+.14*smoothstep(.08,.83,v)+.055*seed);
        wall=mix(wall,wall*vec3(1.19,1.27,1.39),frame);
        wall*=1.-.31*sill*smoothstep(.49,.55,v);
        wall+=vec3(.16,.13,.096)*sill;
        vec3 shutter=mix(vec3(.022,.109,.075),vec3(.036,.127,.168),step(.61,vPortal));
        shutter=mix(shutter,vec3(.16,.057,.025),step(.82,vPortal));
        float slats=sin(61.7*v)*(1.-smoothstep(.012,.082,blur));
        float stileEdge=smoothstep(.133,.168,abs(u-.159));
        shutter*=(.86+.31*slats+.21*step(.5,seed))*(1.-.48*stileEdge);
        vec3 glass=mix(vec3(.013,.019,.033),vec3(.084,.134,.167),(1.-top)*.56+seed*.31);
        float stile=1.-smoothstep(.004,.014+edge,u);
        float crossbar=1.-smoothstep(.02,.065+blur,abs(v-1.78));
        float sash=max(stile,crossbar);
        float lit=step(.65,seed)*max(nightMix,.71*smoothstep(.29,.9,cloud));
        glass=mix(glass,vec3(1.,.58,.199),lit);
        glass=mix(glass,vec3(.12,.071,.043),sash*.86);
        float leaves=1.-smoothstep(.303-edge,.303+edge,u);
        wall=mix(wall,shutter,between*leaves*mix(pane,1.,open));
        float inset=(1.-.49*revealWidth)*(.54+.46*smoothstep(.02,.32,2.63-v));
        wall=mix(wall,glass*inset,pane*between*open);
        lamplit=lit*pane*between*open*(1.-sash)*inset;
        if(fl==0.){
          // Voussoirs follow the curve of the arch. Continue their
          // mortar joints horizontally down the two straight jambs.
          vec2 q=vec2(3.2*u,max(v-1.66,0.));
          float arch=length(q);
          float crown=step(1.66,v);
          float key=crown*(1.-smoothstep(.134,.179,q.x));
          float outside=1.082+.079*key;
          float reveal=1.-smoothstep(.908-blur,.908+blur,arch);
          float surround=1.-smoothstep(outside-blur,outside+blur,arch);
          float joint=mix((v-1.66)*2.3,atan(q.x,q.y+.003)*4.137+.5,crown);
          float seam=smoothstep(.444-blur,.49+blur,abs(fract(joint)-.5));
          float block=fract(.613*floor(joint)+vPortal);
          float rim=smoothstep(.909,.966,arch);
          vec3 stone=vec3(.8,.604,.367)*(.87+.19*block-.25*seam+.09*key)*(.51+.49*rim);
          float rail=max(stile,1.-smoothstep(.026,.064+blur,abs(v-1.68)));
          vec3 door=mix(vec3(.12,.043,.019),glass,step(.52,seed));
          door*=.86+.22*step(.86,fract(u*20.))*(1.-smoothstep(.02,.052,edge));
          float bevel=.28+.72*(1.-smoothstep(.751,.918,arch));
          float base=1.-smoothstep(.58,.64+blur,v);
          vec3 plinth=diffuseColor.rgb*vec3(.74,.76,.81);
          plinth*=.89+.22*smoothstep(.46,.54,v);
          wall=mix(mix(diffuseColor.rgb,plinth,base),stone,surround);
          wall=mix(wall,door*(1.-.46*rail)*bevel,reveal);
          wall*=.46+.54*smoothstep(-.29,1.03,y);
          lamplit=lit*reveal*(1.-rail)*bevel*(.61+.39*smoothstep(.07,.7,v));
        }
        float shade=.57+.43*smoothstep(.071,.69,3.19-v);
        diffuseColor.rgb=wall*shade*(.68+.32*smoothstep(.09,.59,corner));
      }
    `).replace('#include <opaque_fragment>',`
      outgoingLight+=vec3(1.,.51,.18)*lamplit*.87;
      #include <opaque_fragment>`);
  };
}

// A true oriented footprint, not a large circle extending through the
// facade. Convex vertices use the same outward normals as the rock solver.
function footprint(b,m,x,w,d,h){
  const prop=rallyAnchor('rock',0,0,0,Math.hypot(w,d)*.5,h);
  prop.hull=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,k])=>{
    const p=b.at(m+d*.5*k,x+w*.5*a);
    return {x:p.x,z:p.z};
  });
  prop.hull.forEach((a,i)=>{
    const next=prop.hull[(i+1)%4],dx=next.x-a.x,dz=next.z-a.z,len=Math.hypot(dx,dz);
    a.nx=dz/len;a.nz=-dx/len;
  });
  return prop;
}

function house(c,b,ground,m,side,edge,depth,rand,district){
  const quay=district==='marina',old=district==='cort',far=district==='ponent';
  const width=7.1+rand()*3.2,front=side*(.5*c.widthAt(m/c.length)+edge),x=front+side*width*.5;
  const floors=old?3+Math.floor(rand()*2.6):quay||far?4+Math.floor(rand()*3.3):4+Math.floor(rand()*2.4);
  const roof=3.19*floors+.19;
  const pos=c.at(m/c.length,front),base=ground.contactHeight(pos.x,pos.z);
  b.frame(m,x,0,base-c.at(m/c.length,x).y);
  const anchor=footprint(b,m,x,width,depth,roof+1.29);
  // Check all four corners, including those outside a tightly curved block.
  if(anchor.hull.some(p=>ground(p.x,p.z).d<(far?8:1.67))){b.frame();return;}
  const {box}=b;
  const wall=pick(district==='riera'?stucco:plaster,rand);
  const trim=rand()<.6?cream:0xe8b78d;
  box(m,x,roof*.5-1.4,width,roof+2.8,depth,wall,0,0,0,far?null:anchor);
  box(m,x,roof-.24,width+.52,.28,depth+.56,wood);
  box(m,x,roof,width+.72,.29,depth+.69,trim);
  b.tile(m,x,roof+.23,width+.81,.21,depth+.68,terra);
  if(far){b.frame();return;}
  if(old||rand()<.63){
    const pitch=old?.23:.14;
    for(const sign of [-1,1])
      b.tile(m,x+sign*width*.25,roof+.24+width*.25*pitch,width*.57,.21,depth+.66,terra,-pitch*sign);
    box(m,x,roof+.32+width*.5*pitch,.27,.23,depth+.65,0xeb8552);
    box(m+.28*depth,x+1.2,roof+1.18,.83,2.62,1.28,wall);
    box(m+.28*depth,x+1.2,roof+2.46,1.06,.24,1.47,0xc3593a);
  }
  const count=Math.round(depth/3.25),spacing=depth/count;
  const style=rand(),quoins=old?3.19:roof;
  for(const sign of [-1,1]){
    // Projecting sandstone quoins and vertical rain pipes.
    box(m+sign*(depth*.5-.16),front-side*.08,quoins*.5,.24,quoins,.31,trim);
    if(style>.46)box(m+sign*(depth*.5-.4),front-side*.16,roof*.5,.14,roof,.12,0x776053);
  }
  box(m,front,3.04,.52,.24,depth+.27,trim);
  // Low iron galleries, hanging flower boxes and pleated shop awnings.
  for(let j=1;j<floors-1;j++){
    if(j>1&&old&&style<.6)continue;
    const y=j*3.19+.43;
    const w=old&&j>1?spacing*1.44:depth-.86;
    const projection=old?.74:1.03;
    box(m,front-side*projection*.46,y,projection+.23,.2,w,trim);
    if(j===1&&district==='riera'){
      for(let k=1;k<count;k++){
        const t=m+spacing*(k-count*.5);
        box(t,front-side*.34,y-.265,.84,.22,.26,trim,-side*.42);
      }
    }
    box(m,front-side*projection,y+.98,.093,.09,w,ink);
    box(m,front-side*projection,y+.29,.063,.084,w,ink);
    const rails=Math.ceil(w/1.13);
    for(let k=0;k<=rails;k++)
      box(m+w*(k/rails-.5),front-side*projection,y+.52,.072,.96,.083,ink);
    if(j===1||rand()<.36){
      const v=m+w*(rand()-.5)*.66,f=front-side*(projection+.09);
      box(v,f,y+.93,.39,.33,1.71,0xaa452a);
      box(v,f,y+1.08,.46,.095,1.78,0xcc6943);
      b.geraniums(v,f,y+1.11,side,rand()<.51?0xffbde9:0xffe79a);
    }
  }
  if(style>.43||quay){
    const colour=pick(fabrics,rand),w=spacing*Math.min(count-1,2)*.91;
    const z=m+.5*(count>3?1:0)*spacing;
    const span=old?1.33:1.82;
    for(let j=0;j<11;j++){
      const centre=z+(j-5)*w/11,col=j%2?cream:colour;
      box(centre,front-side*span*.44,2.61,span,.13,w/11+.005,col,side*.32);
      box(centre,front-side*span*.9,2.36-.155*span,.08,.25,w/11+.005,col);
    }
  }
  b.frame();
}

function cort(c,root,u,site){
  const m=site+72,x=21;
  const b=kit(c,root,'palma-cort'),{box,rod}=b;
  mares(b.paint,u);b.frame(m,x);
  const stone=0xe6be84;
  box(m,x,7.7,12,18.5,32.69,stone,0,0,0,footprint(b,m,x,12,32.69,17));
  for(const k of [-2,-1,0,1,2]){
    const z=m+k*6.11;
    for(const side of [-1,1]){
      rod(z+side*2.34,x-6.24,3.47,.81,7.17,.81,cream);
      box(z+side*2.34,x-6.23,6.66,1.23,.71,1.14,cream);
      box(z+side*2.34,x-6.23,10.32,.74,6.61,.58,cream);
    }
    box(z,x-6.32,2.86,.34,5.72,3.44,wood);
    box(z,x-6.32,10.19,.35,4.66,2.69,ink);
    box(z,x-6.58,12.43,.72,.32,3.4,cream);
    box(z,x-6.56,10.19,.22,4.56,.19,cream);
    box(z,x-6.31,15,.24,1.77,2.62,ink);
  }
  for(const h of [7,13.59,16.51])box(m,x-6.43,h,1.27,.39,33.29,cream);
  for(const y of [7.82,8.32])box(m,x-7.62,y,.15,.14,31.61,ink);
  for(let i=-16;i<=16;i++)box(m+i*.982,x-7.62,7.87,.09,1.12,.11,ink);
  box(m,x-6.86,7.09,2.04,.42,32.86,cream);
  box(m,x-7.19,16.91,3.56,.51,34.16,wood);
  box(m,x-7.19,17.33,3.96,.44,34.5,terra);
  for(let j=-10;j<=10;j++)box(m+j*1.57,x-7.3,16.37,3.27,.37,.28,wood,-.21);
  // Central clock and bell above the projecting wooden eaves.
  box(m,x-5.5,18.59,3.2,4.41,6.89,stone);
  rod(m,x-7.19,18.89,3.28,.37,3.28,wood,Math.PI*.5);
  rod(m,x-7.46,18.89,2.87,.22,2.87,cream,Math.PI*.5);
  box(m+.31,x-7.67,19.29,.11,1.23,.12,ink,0,.62);
  box(m-.22,x-7.67,19.08,.12,.78,.14,ink,0,-.91);
  for(const side of [-1,1])rod(m+side*1.23,x-5.5,22,.65,3.42,.65,cream);
  box(m,x-5.5,23.86,3.16,.41,3.61,terra);
  rod(m,x-5.5,22.16,1.32,1.28,1.32,0x3a5146);
  b.done();
}

// Send the shells and roofs first. Distant blocks keep their silhouette
// and fenestration without drawing hundreds of rails behind closer houses.
function cityBlock(c,root,u,balconies){
  const b=kit(c,root,'palma-casas'),lots=[],tiles=[];
  shutters(b.paint,u);
  let lot,solid=0;
  function frame(...args){
    b.frame(...args);
    if(args.length){lot={frame:args,detail:[]};lots.push(lot);}
  }
  function add(a,tile){
    if(a[3]>5&&a[5]>5){b.box(...a);tiles.push(tile);solid++;}
    else lot.detail.push({a,tile,projects:a[3]>.56&&a[5]>.23});
  }
  function geraniums(m,x,y,side,color){
    const p=b.at(m,x);
    balconies.push({m,x:p.x,y:p.y+y,z:p.z,heading:p.heading+(side>0?Math.PI:0),color});
  }
  function done(){
    if(!solid)return;
    // Keep eaves, projecting balconies, awnings and chimneys in the
    // shadow pass. Slender gallery railings are below one shadow texel.
    let casters=solid;
    for(const cast of [true,false])for(const data of lots){
      b.frame(...data.frame);
      for(const {a,tile,projects} of data.detail){
        if(projects!==cast)continue;
        b.box(...a);tiles.push(tile);
        if(cast)casters++;
      }
    }
    b.done();
    const batch=root.children.at(-1);
    batch.geometry.setAttribute('tiled',new InstancedBufferAttribute(new Uint8Array(tiles),1));
    batch.userData.palmaShells=solid;
    let visible;
    batch.onBeforeShadow=()=>{visible=batch.count;batch.count=Math.min(visible,casters);};
    batch.onAfterShadow=()=>{batch.count=visible;};
  }
  return {frame,box:(...a)=>add(a,0),tile:(...a)=>add(a,1),geraniums,done,at:b.at};
}

export function casas(c,root,u,rand,s){
  const ground=root.userData.rallyAt,balconies=[];
  const first=s.portella+103,last=s.riera+41;
  for(let start=0;start<c.length;start+=96){
    const b=cityBlock(c,root,u,balconies);
    for(const side of [-1,1]){
      let previous;
      for(let m=start+4+rand()*5;m<Math.min(c.length,start+96);m+=3){
        const old=m>=first&&m<s.born+133;
        const quayside=m<s.seu-39||m>s.baluard+110;
        const stream=m>=last&&m<s.baluard+29;
        const square=Math.abs(m-s.cort-72)<26;
        if(side<0&&(m<s.portella+76||m>s.baluard+24))continue;
        if(side>0&&((m>=s.seu-44&&m<first+57)||square))continue;
        const other=stream&&side<0;
        // Open the two tight turns out of Cort and into the Born. The
        // upper eaves otherwise cross the high chase camera at the apex.
        const corner=m>s.cort+115&&m<s.cort+231||m>s.born+24&&m<s.born+110;
        const edge=other?27.89:quayside?10.23:old?(corner?3.38:2.74):m>=s.born+137&&m<s.born+347?8.27:5.62;
        const p=c.at(m/c.length,side*(.5*c.widthAt(m/c.length)+edge));
        const d=old?9.5+rand()*5.91:13.7+rand()*5.54;
        if(previous&&Math.hypot(p.x-previous.x,p.z-previous.z)<.5*(previous.d+d)-1.8)continue;
        previous={x:p.x,z:p.z,d};
        house(c,b,ground,m,side,edge+rand()*.75,d,rand,
          old?'cort':quayside?'marina':other?'ponent':stream?'riera':'born');
      }
      for(let m=start+7;m<Math.min(c.length,start+96);m+=16.8){
        if(m>s.seu-54&&m<first+48||side<0&&(m<first-3||m>s.baluard-9))continue;
        const river=m>=last-18&&side<0;
        const edge=river?37.54:m<s.seu||m>s.baluard+88?22.72:17.68;
        house(c,b,ground,m,side,edge,17.82,rand,'ponent');
      }
    }
    b.done();
  }
  cort(c,root,u,s.cort);
  bastions(c,root,u,s);
  return balconies;
}

// Battered seaward walls, crenellated watch posts and sandstone coping.
// Only the two short stretches that follow the original city defences are
// solid. Between them the driver can leave the road onto an open pavement.
function bastions(c,root,u,s){
  for(const [name,first,last] of [['portella',s.portella+21,s.portella+69],['baluard',s.baluard+24,s.baluard+137]]){
    const b=kit(c,root,'palma-'+name),{box,rod}=b;
    mares(b.paint,u);
    const count=Math.ceil((last-first)/6.4),step=(last-first)/count;
    const xAt=m=>-(.5*c.widthAt(m/c.length)+8.76+.85*Math.sin(.052*m));
    for(let i=0;i<count;i++){
      const m=first+(i+.5)*step,x=xAt(m);
      const p=c.at((m-step*.5)/c.length,xAt(m-step*.5));
      const q=c.at((m+step*.5)/c.length,xAt(m+step*.5));
      const length=Math.hypot(p.x-q.x,p.z-q.z)+1.06;
      const h=4.32+1.48*Math.cos((i/count-.5)*Math.PI);
      b.frame(m,x);
      box(m,x,h*.5-1.42,5.3,h+2.84,length,0xc99461,0,0,0,footprint(b,m,x,5.3,length,h+1.42));
      box(m,x+2.43,h*.48-.34,.77,h+.61,length+.29,0xdca66f,.072);
      box(m,x,h,5.89,.46,length+.02,cream);
      box(m,x+.13,h+.31,5.39,.62,length,0xbc8052);
      for(const k of [-1,0,1])box(m+k*length*.29,x+2.33,h+.94,.81,.93,.86,0xeac285);
      if(i%3===1){
        box(m,x+2.78,h*.63,.22,1.39,.26,ink);
        box(m,x+2.79,h*.72,.22,.27,.72,ink);
      }
      if(i===0||i===count-1||i===Math.floor(count*.55)){
        rod(m,x,3.16,6.93,10.27,6.93,0xecbe7d,0,0,0,rallyAnchor('rock',0,0,0,3.47,10.1));
        rod(m,x,8.34,7.21,.61,7.21,cream);
        for(let j=0;j<12;j++){
          const a=Math.PI*j/6;
          box(m+3.03*Math.cos(a),x+3.03*Math.sin(a),9.28,.95,1.35,.72,0xe2ae73,0,0,a);
        }
        rod(m,x,11.2,.083,5.34,.083,ink);
        // The island flag carries the silver castle on a purple hoist.
        for(let j=0;j<9;j++)box(m+2.07,x,13.77-j*.18,.061,.18,2.14,j%2?0xc52731:0xffb037);
        box(m+.51,x,13.05,.063,1.62,1.03,0x652471);
        box(m+.51,x,12.94,.078,.41,.81,0xfff9ec);
        for(let j=-2;j<=2;j++)box(m+.51+j*.174,x,13.23,.083,j?.33:.47,.126,0xfff9ec);
        box(m+.51,x,12.86,.093,.22,.154,0x652471);
      }
      b.frame();
    }
    b.done();
  }
}
