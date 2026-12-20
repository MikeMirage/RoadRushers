import * as T from 'three';
import {frondMaterial,islandFoliage,woodlandTree,woodlandFloor} from './biome-foliage.js';
import {kit} from './sweden-landmarks.js';
import {bindRallyPiece,rallyAnchor} from './rally-anchors.js';
import {mares} from './palma-seu.js';

const iron=0x263943,sand=0xe9c493,cream=0xffe8bc,wood=0x9e542e;

// Keep the tapered trunk and long arching fronds from the island nursery.
// Add a second, upright crown around the same bud to form a date palm.
function phoenix(){
  const g=islandFoliage('palm');
  const n=g.attributes.position.count;
  const indices=[...g.index.array];
  for(const i of g.index.array.slice(7*6))indices.push(i+n);
  for(const [key,attribute] of Object.entries(g.attributes)){
    const values=[...attribute.array];
    for(let i=0;i<n;i++){
      const x=attribute.getX(i),y=attribute.getY(i),z=attribute.getZ(i);
      if(key==='position')values.push(.4+z*.83,4.31+(y-4.31)*.41+.49*Math.hypot(x-.4,z),(.4-x)*.83);
      else if(key==='normal')values.push(z,y,-x);
      else if(key==='uv')values.push(x,y);
      else values.push(x*1.11,y*1.08,z*.94);
    }
    g.setAttribute(key,new T.Float32BufferAttribute(values,attribute.itemSize));
  }
  g.setIndex(indices);
  return g;
}

function foliageMaterial(u){
  const material=frondMaterial(false,true),before=material.onBeforeCompile;
  material.customProgramCacheKey=()=>'palma-passeig';
  material.onBeforeCompile=s=>{
    before(s);
    s.uniforms.skogTime=u.skogTime;
    s.uniforms.isWind=u.isWind;
    s.vertexShader='uniform float skogTime; uniform vec2 isWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 foot=instanceMatrix[3].xz;
      float gust=.68+.43*sin(dot(foot,vec2(.27,.09))+skogTime*2.81+position.y);
      float sway=smoothstep(1.32,5.17,position.y);
      transformed.xz+=vec2(dot(normalize(instanceMatrix[0].xz),isWind),
        dot(normalize(instanceMatrix[2].xz),isWind))*.027*gust*sway;
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      if(vMapUv.y>.25&&vMapUv.y<.5){
        vec2 p=fract(vMapUv*4.);
        float leaf=abs(p.x-.5);
        float slit=sin((p.y-leaf*.26)*132.);
        float fade=1.-smoothstep(.006,.026,fwidth(p.y));
        diffuseColor.a*=1.-fade*smoothstep(.42,1.,slit)*smoothstep(.014,.32,leaf);
        diffuseColor.rgb*=1.-fade*.15*slit;
      }
    `);
  };
  return material;
}

function lantern(b,m,x,y,quay){
  const {box,glow}=b,height=quay?6.7:4.36;
  b.frame(m,x);
  box(m,x,y+height*.5-.09,.139,height+.43,.15,iron);
  box(m,x,y+.48,.29,1.28,.29,iron);
  box(m,x,y+.13,.44,.38,.44,iron);
  const arm=x-Math.sign(x)*(quay?1.1:.57);
  box(m,(arm+x)*.5,y+height,.33+Math.abs(x-arm),.114,.17,iron);
  box(m,(arm+x)*.5,y+height-.41,1.18,.096,.107,iron,-Math.sign(x)*.7);
  box(m,arm,y+height-.19,.68,.19,.68,iron);
  glow(m,arm,y+height-.57,.41,.58,.41,0xffcb7a);
  box(m,arm,y+height-.94,.53,.13,.53,iron);
  for(const sign of [-1,1])box(m+sign*.25,arm,y+height-.56,.064,.64,.064,iron);
  b.frame();
}

function seat(b,m,x,y){
  const sign=Math.sign(x);
  b.frame(m,x);
  for(let j=0;j<3;j++){
    b.box(m,x+(j-1)*.2,y+.51,.17,.084,2.16,wood);
    b.box(m,x+sign*.31,y+.67+j*.19,.086,.159,2.16,wood);
  }
  for(const k of [-1,1]){
    b.box(m+k*.83,x,y+.21,.52,.53,.13,iron);
    b.box(m+k*.83,x+sign*.36,y+.67,.13,.92,.13,iron);
  }
  b.frame();
}

// The seawall ends at the first ramp. Sa Riera has a second stone face,
// a shaded pavement opposite the racing lane and three small crossings.
function parapet(c,b,at,m,offset,river,bridge=false){
  const x=-(.5*c.widthAt(m/c.length)+offset);
  const p=c.at(m/c.length,x);
  const h=at.contactHeight(p.x,p.z)-p.y;
  const y=h+(river?.09:.16);
  const prev=c.at((m-2.55)/c.length,-(.5*c.widthAt((m-2.55)/c.length)+offset));
  const next=c.at((m+2.55)/c.length,-(.5*c.widthAt((m+2.55)/c.length)+offset));
  const size=Math.hypot(prev.x-next.x,prev.z-next.z)+.13;
  b.frame(m,x);
  b.box(m,x,y-1.83,.84,3.78,size,sand);
  b.box(m,x,y+.04,1.03,.19,size+.016,cream);
  if(river&&!bridge){
    b.box(m,x,y+.44,.38,.91,.39,sand);
    b.box(m,x,y+.92,.46,.22,.47,cream);
    b.box(m,x,y+.78,.097,.13,size,iron);
    b.box(m,x,y+.35,.076,.082,size,iron);
    for(const k of [-2,-1,1,2])b.box(m+k*size/5,x,y+.44,.067,.73,.067,iron);
  }
  b.frame();
}

function crossing(c,b,m,bank=0){
  const half=c.widthAt(m/c.length)*.5,x=-(half+10),y=0;
  b.frame(m,x,0,-c.at(m/c.length,x).y);
  // A longer deck hides the change in bed height at the two culverts.
  const edge=bank?8.4:2.27;
  b.box(m,x,y,15.24,.43,edge*2+.17,0xb8a58c);
  if(bank){
    // Small paved squares at the mouth of the covered channel.
    const tile=0x786d65;
    for(let i=-5;i<=5;i++){
      b.box(m+i*1.5,x,.217,15.23,.014,.053,tile);
      b.box(m,x+i*1.5,.217,.053,.014,16.46,tile);
    }
    for(const side of [-1,1]){
      b.box(m+6.54*side,x,.232,13.32,.025,.24,cream);
      b.box(m,x+6.54*side,.232,.24,.025,13.32,cream);
      for(const sign of [-1,1]){
        const z=m+5.21*side,a=x+4.98*sign;
        b.box(z,a,.53,2.36,.65,1.74,0x985338);
        b.box(z,a,.84,2.54,.17,1.91,0xc68053);
        b.box(z,a,1.06,2.38,.46,1.74,0x33552b);
      }
    }
    for(const [w,h,col] of [[4.3,.23,cream],[3.82,.25,0x415e62],[2.62,.27,cream],[1.57,.29,0xa65239]]){
      b.box(m,x,h,w,.014,w,col);
      b.box(m,x,h+.006,w,.014,w,col,0,0,Math.PI/4);
    }
  }
  for(const k of bank?[bank]:[-1,1]){
    const z=m+edge*k;
    b.box(z,x,y+.61,15.13,.86,.34,0xbc8865);
    b.box(z,x,y+1.06,15.63,.16,.45,cream);
    for(const a of [-1,1])b.box(z,x+6.48*a,y-1.32,1.67,2.47,.91,sand);
    for(let j=-8;j<=8;j++){
      const w=.82*j;
      b.box(z+k*.08,x+w,y-.32-.018*w*w,.85,.35,.54,cream,-.036*w);
    }
  }
  b.frame();
}

export function passeig(c,root,u,rand,s){
  const at=root.userData.rallyAt;
  const shapes={palmera:phoenix(),platan:woodlandTree(false),jardi:woodlandFloor(false),flors:woodlandFloor(true)};
  const material=foliageMaterial(u),actor=new T.Object3D(),tint=new T.Color();
  const bridges=[s.riera+108,s.riera+237,s.baluard-46];
  for(let start=0;start<c.length;start+=145){
    const b=kit(c,root,'palma-passeig');mares(b.paint,u);
    const groups={},stop=Math.min(c.length,start+145);
    function plant(kind,m,x,w,h,color){
      const p=c.at(m/c.length,x);
      const bed=at(p.x,p.z);
      if(bed.d<1.06||bed.height<-.55)return;
      const tree=kind==='platan'||kind==='palmera';
      const a=tree?rallyAnchor(kind==='platan'?'tree':'palm',p.x,bed.height,p.z,.245*w,4.57*h):null;
      actor.position.set(p.x,bed.height-(tree?0:.041),p.z);
      actor.rotation.y=rand()*Math.PI*2;
      actor.scale.set(w,h,w);actor.updateMatrix();
      (groups[kind]??=[]).push([actor.matrix.clone(),color,a]);
    }
    for(let m=start+5.7;m<stop;m+=10.74){
      const half=c.widthAt(m/c.length)*.5;
      const coast=m<s.portella+15||m>s.baluard+148;
      const river=m>s.riera+64&&m<s.baluard-14;
      const born=m>s.born+135&&m<s.born+335;
      const old=m>s.portella+89&&m<s.born+106;
      const square=Math.abs(m-s.cort-72)<24;
      const view=m>s.seu-35&&m<s.portella+3;
      const flower=rand()<.57?0xff94a1:0xffd49e;
      if(coast){
        if(!view){
          plant('palmera',m,half+2.36,1.18+rand()*.36,1.49+rand()*.76,0xeff9df);
          plant('platan',m,half+7.25,1.81+rand()*.53,1.71+rand()*.42,0xe5f0c1);
          for(let i=0;i<5;i++){
            const x=half+5.17+rand()*1.71;
            plant('jardi',m+i*1.86,x,1.26,1.27+rand()*.91,0xe0f3da);
            plant('flors',m+i*1.86,x-1.22,1.05,1.09+rand()*.32,flower);
          }
        }else if(m<s.seu+4||m>s.portella-23){
          plant('palmera',m,half+1.92,1.06,1.49,0xfff4b1);
        }else if(m<s.seu+92){
          // The garden stays below the sight line to the west rose.
          for(let j=0;j<6;j++){
            const t=m+j*1.69;
            plant('jardi',t,half+7.29,1.78,1.67,0xbfdf92);
            plant('flors',t,half+5.67,1.5,1.59,j%2?0xffafbb:0xffd07b);
            plant('jardi',t,half+13.2,2.3,2.47,0xa4d999);
          }
          if(m<s.seu+65)plant('platan',m,half+22.13,2.47,1.86,0xdbeaab);
        }
        if(rand()>.15||view)plant('palmera',m+2,-half-2.63,1.12+rand()*.41,1.42+rand()*.92,0xf3f5de);
      }else if(river){
        for(let i=0;i<4;i++)plant('jardi',m+i*2.16,half+3.98,1.09,.81,0xd6f4cb);
      }else if(born){
        for(const sign of [-1,1]){
          plant('platan',m,sign*(half+2.38),1.91+rand()*.42,1.57+rand()*.51,0xf0f9d4);
          for(let i=0;i<4;i++)plant('jardi',m+i*2.16,sign*(half+3.98),1.09,.81,0xd6f4cb);
        }
      }else if(square){
        plant('platan',m,half+5.42,1.94,1.66,0xd8eda6);
      }else if(!old){
        const sign=rand()>.48?1:-1;
        plant(rand()>.42?'platan':'palmera',m,sign*(half+2.28),1.42,1.63,0xedfbd6);
      }
    }
    for(let i=0;i<16;i++){
      const m=s.riera+87+18*i;
      if(m<start||m>=stop)continue;
      const half=c.widthAt(m/c.length)*.5;
      plant('platan',m,half+2.21,1.42+rand()*.21,1.54+rand()*.42,0xdbeca6);
      if(bridges.some(z=>Math.abs(m-z)<4.39))continue;
      plant('platan',m,-half-18.68,1.7+rand()*.3,1.6+rand()*.44,0xd9efbd);
      if(i%3!==1)plant('platan',m,-half-1.42,1.36+rand()*.37,1.54+rand()*.38,0xccedaf);
    }
    for(let m=start+3;m<stop;m+=4.81){
      const half=c.widthAt(m/c.length)*.5;
      const tower=m>s.portella+15&&m<s.portella+70||m>s.baluard+21&&m<s.baluard+145;
      if(tower){
        for(const j of [-1,0,1])plant('jardi',m+1.38*j,-half-4.02,1.38,1.56,0xb8e798);
        plant('flors',m,-half-3.01,1.26,1.16,0xff9baa);
        if(Math.floor(m/4.81)%4===0)plant('palmera',m,half+5.94,1.15,1.57,0xf0f7c2);
      }
    }
    for(let m=start+12;m<stop;m+=22.91){
      const half=c.widthAt(m/c.length)*.5;
      const coast=m<s.portella+17||m>s.baluard+119;
      const river=m>s.riera+64&&m<s.baluard-7;
      const old=m>s.portella+89&&m<s.born+128;
      for(const side of [-1,1]){
        if(side>0&&m>s.seu-33&&m<s.seu+96||side<0&&old)continue;
        if(river)continue;
        const x=side*(half+(old?1.81:coast?3.57:2.2));
        const p=c.at(m/c.length,x),height=at.contactHeight(p.x,p.z);
        if(height>-.52)lantern(b,m,x,height-p.y,coast);
        if(side===1&&coast&&!((m>s.seu-32)&&(m<s.portella))&&rand()<.62){
          const q=c.at((m+3)/c.length,x);
          seat(b,m+3,x,at.contactHeight(q.x,q.z)-q.y);
        }
      }
    }
    for(let m=start+2.5;m<stop;m+=5){
      if(m>s.seu+108&&m<s.portella-12){
        const x=.5*c.widthAt(m/c.length)+2.75,p=c.at(m/c.length,x);
        b.frame(m,x);
        const h=at.contactHeight(p.x,p.z)-p.y;
        b.box(m,x,h-.49,.86,1.45,5.44,sand);
        b.box(m,x,h+.24,1.13,.19,5.46,cream);
        b.box(m,x,h+.52,.39,.69,.39,cream);
        b.box(m,x,h+.74,.09,.13,5.46,iron);
        b.frame();
      }
      if(m<s.portella+43||m>s.baluard+123){
        parapet(c,b,at,m,4.49,false);
        if((m<s.seu-14||m>s.baluard+158)&&Math.floor(m/5)%3===0){
          const x=-.5*c.widthAt(m/c.length)-4.58;
          const p=c.at(m/c.length,x),y=at.contactHeight(p.x,p.z)-p.y;
          b.box(m,x,y+.44,.24,.43,.23,iron);
          b.box(m,x,y+.68,.29,.17,.72,iron);
          b.box(m,x,y+.79,.29,.058,.69,0xffc46b);
          for(const side of [-1,1])b.box(m+.27*side,x-.42,y-.19,.23,.94,.18,0x1e2e38);
        }
      }else if(m>s.riera+73&&m<s.baluard-11){
        const deck=bridges.some(z=>Math.abs(m-z)<2.85);
        parapet(c,b,at,m,2.39,true,deck);
        parapet(c,b,at,m,17.63,true,deck);
      }
    }
    b.done();
    for(const [name,list] of Object.entries(groups)){
      const batch=new T.InstancedMesh(shapes[name],material,list.length);
      batch.name='palma-'+name;
      batch.receiveShadow=true;batch.castShadow=name!=='flors'&&name!=='jardi';
      list.forEach(([m,col,anchor],i)=>{
        batch.setMatrixAt(i,m);batch.setColorAt(i,tint.set(col));bindRallyPiece(batch,i,anchor);
      });
      root.add(batch);
    }
  }
  const b=kit(c,root,'palma-sa-riera');
  mares(b.paint,u);
  crossing(c,b,s.riera+63,1);
  for(const m of bridges)crossing(c,b,m);
  crossing(c,b,s.baluard-4,-1);
  b.done();
  return gaslights(c,root,s);
}

// The same stations are used for the warm reflections on the stream and
// the wet paving. There are no per-lamp point lights or shadow passes.
function gaslights(c,root,s){
  const b=kit(c,root,'palma-fanals');
  const {rod,box,glow}=b,points=[];
  for(let i=0;i<17;i++){
    const m=s.riera+78+18*i,half=c.widthAt(m/c.length)*.5;
    for(const x of [half+1.62,-half-1.62,-half-18.62]){
      const p=c.at(m/c.length,x),floor=root.userData.rallyAt.contactHeight(p.x,p.z);
      b.frame(m,x,0,floor-p.y);
      rod(m,x,1.85,.135,3.72,.135,iron);
      rod(m,x,.43,.284,1.01,.284,iron);
      for(const h of [.09,.94,3.58,3.73])box(m,x,h,.34,.14,.34,iron);
      box(m,x,4.72,.34,.17,.34,iron);box(m,x,4.88,.12,.31,.12,iron);
      box(m,x,3.81,.56,.12,.56,iron);
      box(m,x,4.6,.73,.13,.73,iron);
      glow(m,x,4.18,.443,.69,.443,0xffdeb0);
      for(const a of [-1,1])for(const j of [-1,1])box(m+.237*a,x+.237*j,4.18,.054,.67,.054,iron);
      points.push(p.x,floor+4.18,p.z);
    }
  }
  b.done();
  const bulb=root.getObjectByName('palma-fanals-glow').material;
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
  g.setAttribute('lamp',new T.InstancedBufferAttribute(new Float32Array(points),3));
  g.instanceCount=points.length/3;
  const intensity={value:0};
  const mat=new T.ShaderMaterial({depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    uniforms:{intensity},vertexShader:`
      attribute vec3 lamp;
      varying vec2 xy;
      varying float fade;
      void main(){
        vec4 centre=viewMatrix*vec4(lamp,1.);
        fade=1.-smoothstep(82.,183.,-centre.z);
        xy=2.*position.xy;
        centre.xy+=position.xy*5.3;
        centre.z+=.38;
        gl_Position=projectionMatrix*centre;
      }`,
    fragmentShader:`
      uniform float intensity;
      varying vec2 xy;
      varying float fade;
      void main(){
        float d=length(xy);
        float halo=.77*exp(-5.6*d)+.57*exp(-153.*d*d);
        gl_FragColor=vec4(1.,.58,.19,fade*intensity*halo);
      }`});
  const aura=new T.Mesh(g,mat);
  aura.frustumCulled=false;aura.name='palma-fanals-halo';aura.renderOrder=3;root.add(aura);
  return (pose,cloud)=>{
    const m=pose.progress*c.length;
    const k=T.MathUtils.smoothstep(cloud,.18,.78);
    bulb.color.setRGB(.56+.94*k,.57+.55*k,.61+.083*k);
    intensity.value=k;
    aura.visible=k>.001&&m>s.riera-93&&m<s.baluard+155;
  };
}
