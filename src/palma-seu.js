import * as T from 'three';
import {kit} from './sweden-landmarks.js';
import {rallyAnchor} from './rally-anchors.js';
import {parcDeLaMar,reliefMesh} from './palma-parc.js';

const limestone=0xf2b765,marble=0xffd88f,shadow=0x744328,sandstone=0xc98e50;
const glass=0x112434,bronze=0x241a23,soffit=0x603820,ochre=0xac713c;
const pi=Math.PI;

// The buttresses, arches, coloured glass and tracery all use the same
// local frame. Emit a single indexed mesh, including the openings *between*
// the two flying arches of each pier. No alpha masks or per-pane lights.
function carvings(root,p,u){
  const positions=[],colours=[],indices=[],detail=[],tint=new T.Color();
  function face(points,colour,shades,target=indices){
    const j=positions.length/3;
    tint.set(colour);
    for(let k=0;k<points.length;k++){
      const shade=shades?.[k]??1;
      positions.push(...points[k]);colours.push(tint.r*shade,tint.g*shade,tint.b*shade);
    }
    for(let i=1;i<points.length-1;i++)target.push(j,j+i,j+i+1);
  }
  const inset=(points,colour,shades)=>face(points,colour,shades,detail);
  function strip(a,b,c,d,depth,colour){
    const back=v=>[v[0]+depth[0],v[1],v[2]+depth[2]];
    face([a,b,c,d],colour);face([back(d),back(c),back(b),back(a)],colour);
    face([a,back(a),back(b),b],marble);face([c,back(c),back(d),d],shadow);
  }
  function pinnacle(x,y,z,r,h,colour=marble,n=8){
    const point=(i,y,r)=>[x+Math.sin(2*pi*i/n)*r,y,z+Math.cos(2*pi*i/n)*r];
    for(let i=0;i<n;i++)face([point(i,y,r),point(i+1,y,r),[x,y+h,z]],colour,[.77,.77,1.28]);
  }
  function arch(to,width,height,spring,colour){
    // Glass, reveal and stone lip share a springing. A dark reveal under
    // the outer roll keeps the recess legible outside the local shadow map.
    const apex=height-spring;
    const lip=Math.min(.44,.063+width*.155);
    const steps=width<1?4:width<2.6?6:9;
    for(const sign of [-1,1]){
      const make=(i,edge)=>{
        const t=i/steps;
        return to(sign*(width+lip*edge)*(1-t*t),spring+(apex+lip*edge)*t*(1.35-.35*t));
      };
      const jamb=edge=>to(sign*(width+lip*edge),0);
      inset([to(0,0),jamb(0),make(0,0),to(0,spring)],colour,[.92,.41,.54,1.21]);
      inset([jamb(0),jamb(.48),make(0,.48),make(0,0)],soffit);
      inset([jamb(.48),jamb(1.12),make(0,1.12),make(0,.48)],limestone,[.84,.5,1,.68]);
      for(let i=0;i<steps;i++){
        const a=make(i,0),b=make(i+1,0),q=make(i,.48),r=make(i+1,.48);
        inset([to(0,spring),a,b],colour,[1.21,.48,.48]);
        inset([a,b,r,q],soffit);
        inset([q,r,make(i+1,1.12),make(i,1.12)],marble,[.59,.59,1,1]);
      }
    }
  }
  function rose(z,y,r,sign){
    const colours=[0x16788d,0xe49332,0xaf243c,0x23679a,0xedb15e,0x9f1729];
    const rings=[[.044,.117,0x351d1b,1],[.46,.495,limestone,.68],[.885,.923,ochre,.62],
      [.923,.963,bronze,.43],[.963,1.037,marble,.74],[1.037,1.082,soffit,.56],
      [1.082,1.155,limestone,.62],[1.155,1.18,shadow,.67],[1.18,1.218,marble,.81]];
    function point(i,r,d){
      const angle=2*pi*i/48;
      return [Math.cos(angle)*r,y+Math.sin(angle)*r,z+sign*d];
    }
    for(let i=0;i<48;i++){
      inset([[0,y,z],point(i,r*1.252,0),point(i+1,r*1.252,0)],bronze);
      for(const [lo,hi,tone,shade] of rings){
        const depth=lo<.9?.15:.26;
        inset([point(i,r*lo,depth),point(i+1,r*lo,depth),point(i+1,r*hi,depth),point(i,r*hi,depth)],tone,[shade,shade,1,1]);
      }
      if(i%2)continue;
      inset([point(i+.15,.48*r,.05),point(i+.14,r*.896,.05),point(i+1.86,r*.896,.05),point(i+1.85,.48*r,.05)],
        colours[(i/2)%6],[1.24,.69,.57,.95]);
      inset([point(i+.32,.097*r,.07),point(i+.16,.49*r,.07),point(i+1.84,.49*r,.07),point(i+1.68,.097*r,.07)],
        colours[(i/2+3)%6],[.76,1.22,.95,.55]);
      inset([point(i-.27,.107*r,.18),point(i-.083,r*.91,.18),point(i+.083,r*.91,.18),point(i+.27,.107*r,.18)],limestone,[.45,.67,1,.74]);
    }
  }
  function finish(){
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geom.setAttribute('color',new T.Float32BufferAttribute(colours,3));
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    mat.customProgramCacheKey=()=>'la-seu-tracery';
    mat.onBeforeCompile=shader=>{
      shader.uniforms.nightMix=u.nightMix;
      shader.fragmentShader='uniform float nightMix;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
        `float stained=smoothstep(.38,.7,max(max(vColor.r,vColor.b),vColor.g))*step(vColor.g,.67);
         outgoingLight+=vColor.rgb*nightMix*(.17+stained*.58);
         #include <opaque_fragment>`);
    };
    const mesh=reliefMesh(geom,mat,indices,detail);
    mesh.position.set(p.x,p.y,p.z);mesh.rotation.y=p.heading;
    mesh.name='palma-la-seu';
    root.add(mesh);
  }
  return {face,strip,arch,pinnacle,rose,finish};
}

// Local contact shading at the foot of the nave, between the buttresses
// and under the cornices. These recesses are visible well before sunlight
// shadows reach the church. World units keep the moulding widths stable.
const cathedralStone=`
  vec3 pos=vSeu.xyz;
  float pier=abs(fract(pos.z/11.25+.5)-.5)*11.25;
  float flank=1.-smoothstep(43.,47.,abs(pos.z));
  float aisle=flank*smoothstep(8.,11.,abs(pos.x))*(1.-smoothstep(21.9,24.,abs(pos.x)));
  float court=smoothstep(3.,13.,pos.y);
  float under=min(abs(pos.y-13.02),min(abs(pos.y-24.14),abs(pos.y-39.68)));
  float ao=.74+.26*smoothstep(.25,4.8,pos.y);
  ao*=1.-.4*aisle*(1.-smoothstep(.75,3.45,pier));
  ao*=1.-.31*court*aisle*(1.-smoothstep(.16,.8,under));
  float frame=abs(abs(pos.x)-14.66);
  float recess=min(abs(frame-3.18),abs(abs(pos.x)-7.35));
  float facade=smoothstep(45.1,46.8,abs(pos.z))*(1.-smoothstep(46.84,47.18,abs(pos.z)));
  float rib=min(abs(abs(pos.x)-10.55),abs(abs(pos.x)-18.49));
  float mould=min(abs(pos.y-19.97),abs(pos.y-39.37));
  float shade=max(1.-smoothstep(.32,.74,rib),1.-smoothstep(.14,.69,mould));
  float rose=length(vec2(pos.x,pos.y-31.16));
  float rim=1.-smoothstep(7.92,8.52,rose);
  ao*=1.-facade*max(.53*shade,max(.55*rim,.47*(1.-smoothstep(.32,.89,recess))));
  float damp=1.-smoothstep(-.2,1.5,vStone.y);
  ao*=1.-.39*damp;
  // Contact along the coping, below each lip and at the terrace foot.
  float top=min(abs(vStone.y-7.63),abs(vStone.y-8.));
  ao*=1.-.31*(1.-smoothstep(.051,.43,top))*(1.-court);
  vec2 brick=vStone.xy*vec2(.84,1.93);
  vec2 aa=clamp(fwidth(brick)*.56,.007,.28);
  brick.x+=.5*mod(floor(brick.y),2.);
  vec2 grid=abs(fract(brick)-.5);
  vec2 seam=smoothstep(.463-aa,.486+aa,grid);
  vec2 id=floor(brick);
  float tone=fract(dot(id,vec2(.605,.284))+.373*fract(id.x*id.y*.145))-.5;
  float joint=.194*seam.y+.102*seam.x;
  float tooth=(.206*tone-joint)*(1.-smoothstep(.081,.36,aa.y));
  float bounce=.16*(1.-cloud)*vSeu.w;
  vec3 honey=vec3(1.18+1.1*bounce,.93+bounce,.72+.46*bounce);
  diffuseColor.rgb*=mix(honey*(1.+tooth)*ao,vec3(1.),vStone.z);
`;

// Course joints are in metres, so they continue around a projecting corner
// and do not stretch across the length of the nave.
export function mares(mat,u,site){
  mat.customProgramCacheKey=()=>site?'palma-seu-mares':'palma-mares';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.nightMix=u.nightMix;
    if(site){
      shader.uniforms.seuOrigin={value:new T.Vector3(site.x,site.y,site.z)};
      shader.uniforms.cloud=u.cloud;
    }
    const varying='varying vec3 vStone;\n'+(site?'varying vec4 vSeu;\n':'');
    shader.vertexShader=varying+(site?'uniform vec3 seuOrigin;\n':'')+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 world=(instanceMatrix*vec4(position,1.)).xyz;
      vStone=vec3(mix(world.x,world.z,abs(normal.x)),world.y,abs(normal.y));
      ${site?'vSeu=vec4(world-seuOrigin,max(0.,-normal.x));':''}
    `);
    shader.fragmentShader=varying+(site?'uniform float cloud;\n':'')+'uniform float nightMix;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      ${site?cathedralStone:`
      vec2 cell=vStone.xy*vec2(1.09,2.27);
      vec2 footprint=min(fwidth(cell),vec2(.6));
      cell.x+=.5*mod(floor(cell.y),2.);
      vec2 joint=smoothstep(.461-footprint,.491+footprint,abs(fract(cell)-.5));
      float stone=fract(dot(floor(cell),vec2(.6271,.3869)));
      float course=.23*stone-.124-.31*max(joint.x,joint.y);
      diffuseColor.rgb*=1.+course*(1.-vStone.z)*(1.-smoothstep(.12,.56,footprint.y));`}
    `).replace('#include <opaque_fragment>',`
      float wash=1.-smoothstep(6.,50.,vStone.y);
      outgoingLight+=nightMix*vec3(.78,.44,.21)*diffuseColor.rgb*(.53+.47*wash);
      #include <opaque_fragment>`);
  };
}

export function laSeu(c,root,u,sites){
  const m=sites.seu+178,x=47,base=7.4;
  const p=c.at(m/c.length,x);p.y+=base;
  const b=kit(c,root,'palma-la-seu');
  mares(b.paint,u,p);b.frame(m,x,0,base);
  const block=(a,y,z,w,h,d,col,anchor)=>b.box(m+z,x+a,y,w,h,d,col,0,0,0,anchor);
  const drum=(a,y,z,w,h,d,col)=>b.rod(m+z,x+a,y,w,h,d,col);
  const {face,strip,arch,pinnacle,rose,finish}=carvings(root,p,u);
  // Base of the old city, stepped sandstone revetment and the rampart.
  block(4,-4.6,0,67,9.2,126,sandstone);
  block(4,-.31,0,68,.82,127,marble);
  block(-29.7,-3.52,0,1.04,8.39,126,limestone);
  block(-29.7,.72,0,1.46,.32,126,marble);
  for(let j=-4;j<=4;j++){
    const z=j*14.4;
    block(-30.18,-3.29,z,.78,8.3,1.8,sandstone,rallyAnchor('rock',0,0,0,.97,8));
    block(-30.16,.92,z,1.07,.25,2.08,marble);
  }
  for(const end of [-1,1]){
    block(-24,-3.2,60*end,13,8.2,8.7,limestone);
    for(let j=0;j<6;j++)block(-30.25,1.26,60*end+(j-2.5)*1.54,1.05,1.2,.82,limestone);
  }
  // A terrace faces the pool. The steps continue up the landward side
  // to the west door, leaving the reflection of the wall uninterrupted.
  block(-10.84,-3.59,-65.53,39.62,8.17,6.58,limestone);
  block(-10.84,.48,-65.53,40.07,.37,7.12,marble);
  block(-10.84,.11,-68.93,40,.15,.23,ochre);
  const stair=18.25;
  for(let j=0;j<34;j++){
    const h=.24+j*.218,z=-81.36+j*.55;
    block(stair,-base+h*.5-.38,z,17.4,h+.76,.56,j%4?limestone:marble);
    for(const side of [-1,1])block(stair+side*8.66,-base+h*.5+.02,z,.72,h+1.56,.56,sandstone);
  }
  for(const sign of [-1,1]){
    for(const z of [-80.77,-72,-63.61]){
      const h=(z+81.51)*.398;
      const a=stair+8.7*sign;
      block(a,-base+(h+1.27)*.5,z,1.51,h+1.4,1.54,limestone);
      block(a,h-base+1.42,z,1.79,.38,1.71,marble);
      pinnacle(a,h-base+1.61,z,.67,1.47,marble);
    }
  }
  // The adjacent palace has a much lower, crenellated skyline.
  block(39,2,-36,20,19.3,48,limestone);
  for(const z of [-55,-39,-19]){
    block(33,5,z,9.3,26,9.8,sandstone);
    block(33,18,z,9.87,.63,10.46,marble);
    for(let j=-2;j<=2;j++){
      block(33+2.08*j,18.99,z-4.91,1.11,1.57,.8,limestone);
      block(28.43,18.99,z+j*2.02,.81,1.57,1.07,limestone);
    }
    for(let j=-1;j<=1;j++)block(33+j*2.16,12.31,z-4.98,1.09,4.5,.26,bronze);
  }
  // Nave and the two lower aisles. The gap either side of the central
  // volume is deliberately open to the sky between each flying buttress.
  block(0,20,0,17.8,40,90,limestone);
  block(0,12.2,0,34,24.4,90,sandstone);
  block(0,6.7,0,43.8,13.4,90,limestone);
  block(0,40.23,0,18.62,.8,91,marble);
  block(0,24.68,0,35,.69,90.6,marble);
  block(0,13.56,0,44.7,.64,90.8,marble);
  for(const side of [-1,1]){
    for(let i=0;i<8;i++){
      const z=-39.375+11.25*i;
      // Narrow paired lancets in the clerestory and in the aisle.
      for(const [a,y,h,r] of [[9.03,27.1,10.5,2.53],[17.17,14.7,8.4,2.14],[22.02,3.3,8.29,1.93]]){
        arch((w,v)=>[side*a,y+v,z+w],r,h,h*.62,glass);
        block(side*(a+.06),y+h*.47,z,.18,h*.96,.27,marble);
        block(side*(a+.06),y+h*.58,z,.21,.2,r*1.92,limestone);
        for(const end of [-1,1])block(side*(a+.07),y+h*.34,z+end*r,.23,h*.68,.2,marble);
      }
    }
    for(let i=0;i<=8;i++){
      const z=-45+i*11.25;
      block(side*9.12,32.3,z,1,15.8,1.8,marble);
      block(side*22.58,12.24,z,3.28,24.48,2.04,limestone);
      block(side*24.26,9.85,z,1.12,19.7,2.23,sandstone);
      block(side*22.55,24.6,z,3.76,.72,2.49,marble);
      block(side*22.43,26.76,z,1.94,4.04,1.56,limestone);
      block(side*22.43,28.85,z,2.22,.38,1.97,marble);
      pinnacle(side*22.43,29,z,1.25,5.85,limestone);
      pinnacle(side*24.12,19.63,z,.92,3.97,marble);
      pinnacle(side*9.02,40.46,z,1.04,3.25,marble);
      for(const top of [false,true]){
        function edge(t,inner){
          const a=9.13+12.89*t;
          const y=(top?37.02:32.8)-10.34*t-(inner?.54+2.84*Math.pow(t,4):0);
          return [side*a,y,z-.71];
        }
        for(let j=0;j<8;j++){
          const t=j/8,k=t+.125;
          strip(edge(t,false),edge(k,false),edge(k,true),edge(t,true),[0,0,1.42],limestone);
        }
      }
    }
  }
  for(const sign of [-1,1]){
    const z=45.88*sign;
    block(0,20.29,z,18,40.58,1.92,limestone);
    block(0,14.66,z,39,29.32,1.66,limestone);
    block(0,29.32,z,39.61,.62,1.94,marble);
    for(const y of [1,20.37,39.78])block(0,y,z+sign*.67,y>30?18.61:39.8,.61,.98,marble);
    for(const a of [-1,1]){
      // Neogothic facade with twin decorated turrets, short outer towers
      // and pitched end gables, distinct from the flat terraced side.
      const g=z+sign*.94;
      face([[0,39.82,g],[a*9.67,39.82,g],[0,47.84,g]],limestone);
      face([[a*8.81,29.5,g],[a*20,29.5,g],[a*8.81,39.88,g]],limestone,[.54,.77,.59]);
      const rim=z+sign*1.11;
      // Stone coping on both slopes of the pediment, pierced gallery,
      // slender clustered shafts and an arcade under the rose.
      face([[0,48.54,rim],[a*9.71,40.66,rim],[a*9.71,39.87,rim],[0,47.74,rim]],marble);
      face([[a*9.32,40.23,rim],[a*20,29.45,rim],[a*20,28.59,rim],[a*9.32,39.37,rim]],marble);
      face([[0,47.74,rim],[a*9.71,39.87,rim],[a*9.71,39.65,rim],[0,47.52,rim]],soffit);
      face([[a*9.32,39.37,rim],[a*20,28.59,rim],[a*20,28.27,rim],[a*9.32,39.05,rim]],soffit);
      for(let j=1;j<=5;j++){
        const t=j*1.57,h=48.19-.809*t;
        pinnacle(a*t,h-.25,rim,.31,.97,marble);
        block(a*t,41.6-j*.182,rim,.22,Math.max(.3,4.96-j*.89),.46,shadow);
      }
      for(let j=0;j<4;j++){
        const t=a*(1.17+2.11*j);
        arch((w,v)=>[t+w,20.91+v,z+sign*1.23],.76,1.82,1.03,shadow);
      }
      for(const pos of [7.35,10.55,18.49]){
        const h=pos>14?29.2:38.17;
        block(a*pos,h*.5,z+sign*1.15,.72,h,.91,ochre);
        block(a*pos,h*.5,z+sign*1.6,.36,h,.42,marble);
        for(const y of [3.1,12.86,20.35,28.91])block(a*pos,y,z+sign*1.22,1.07,.44,1.46,marble);
      }
      for(const [at,y,w,h] of [[9.55,42,2.65,7.62],[19.69,32.56,3,6.04]]){
        drum(a*at,y/2,z,w,y,w,limestone);
        for(const top of [y-6,y-1.4,y])drum(a*at,top,z,w*1.26,.42,w*1.26,marble);
        pinnacle(a*at,y,z,w*.59,h);
        for(const side of [-1,1])pinnacle(a*at+side*w*.51,y-.11,z,.43,h*.47,limestone);
      }
      arch((w,v)=>[a*14.66+w,5+v,z+sign*1.04],2.89,18.76,12.5,glass);
      const tracery=z+sign*1.29;
      block(a*14.66,13,tracery,.41,16,.29,marble);
      for(const x of [-2.84,-1.53,1.53,2.84])block(a*14.66+x,11.51,tracery,.19,13.3,.29,limestone);
      for(const y of [4.82,11.54,17.18])block(a*14.66,y,tracery,5.92,.27,.29,marble);
      for(let j=-2;j<=2;j++){
        const t=a*14.66+j*1.27;
        arch((w,y)=>[t+w,25.33+y,tracery],.47,2.39,1.58,shadow);
      }
      block(a*14.66,24.97,tracery,7.26,.31,.38,marble);
      for(let j=0;j<3;j++){
        const t=a*(4.45+.9*j),h=8.58+j*1.43;
        drum(t,h*.5,z+sign*1.59,.63,h,.63,marble);
        block(t,h,z+sign*1.59,.96,.39,.97,marble);
        block(t,1.1,z+sign*1.51,.9,2.16,.86,sandstone);
      }
    }
    rose(z+sign*1.12,31.16,6.48,sign);
    arch((w,v)=>[w,.2+v,z+sign*1.32],6.58,19.25,11,sandstone);
    arch((w,v)=>[w,.2+v,z+sign*1.47],5.39,17.02,10,0x9d5931);
    arch((w,v)=>[w,.2+v,z+sign*1.61],4.12,13.21,8.46,bronze);
    block(0,5,z+sign*1.74,.47,10,.41,marble);
    block(0,11,z+sign*1.74,7.47,.21,.41,marble);
    block(0,48.34,z,.42,3.22,.49,bronze);block(0,48.88,z,1.98,.38,.49,bronze);
  }
  // Deep doors in the sea-facing bastion, dressed with limestone keys.
  for(const z of [-46,-24,18,41]){
    arch((w,y)=>[-30.34,y-7.28,z+w],1.56,4.61,2.94,bronze);
    block(-30.34,-4.27,z,.27,.28,3.64,marble);
    block(-30.34,-5.8,z,.23,2.95,.21,sandstone);
  }
  // Portal del Mirador, high on the sea wall.
  block(-22.21,9.11,4,6.33,18.22,10.41,marble);
  arch((w,v)=>[-25.49,.25+v,4+w],4.25,17.07,10.36,sandstone);
  arch((w,v)=>[-25.55,.25+v,4+w],3.41,14.44,8.47,bronze);
  block(-25.69,5.12,4,.35,10.24,.42,marble);
  block(-25.71,10.4,4,.39,.35,6.92,marble);
  for(const side of [-1,1]){
    for(let j=1;j<3;j++)block(-25.72,4.92,4+side*1.27*j,.27,9.94,.16,limestone);
    for(let j=0;j<2;j++){
      const mid=4+side*(.78+j*1.52);
      arch((w,v)=>[-25.77,v+10.61,mid+w],.61,j===0?2.87:1.54,.86,glass);
    }
  }
  // Octagonal bell tower set back on the landward side.
  drum(22.81,21.4,-25,13.34,42.8,13.34,limestone);
  for(const y of [24,33.4,41.39,42.9])drum(22.81,y,-25,14,.61,14,marble);
  for(let j=0;j<6;j++){
    const a=(j+.5)*pi/3;
    arch((w,v)=>[22.81+6.58*Math.sin(a)+w*Math.cos(a),34+v,-25+6.58*Math.cos(a)-w*Math.sin(a)],1.31,6.49,3.67,glass);
  }
  parcDeLaMar(root,u,p,b,m,x);
  b.done();finish();
}
