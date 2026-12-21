import * as T from 'three';

const tau=2*Math.PI,cream=0xfff6df,ink=0x162439,sky=0x8de0ed,straw=0xf5bd5a;
const shirt=-1,bones=13;
const outfits=[
  {hat:true,photo:true,skin:0xf3ac7c,hair:0x7a391d,shorts:0x254e75},
  {cap:true,photo:true,skin:0xa9603c,hair:0x281e29,shorts:0xf1ca8f},
  {cap:true,pack:true,skin:0xf6b482,hair:0x643d2c,shorts:0x23364e},
  {braid:true,pack:true,skin:0xd5855a,hair:0x372337,shorts:0x295e80}
];

// +Z faces forward. Each profile belongs to one rigid joint, in its local
// coordinates. Make the whole outfit one indexed draw, including accessories.
function outfit({hat,cap,photo,pack,braid,skin,hair,shorts}){
  const pos=[],col=[],joint=[],cloth=[],index=[],c=new T.Color();
  let bone=0;
  function point(x,y,z,color,light=1,part=bone){
    c.set(color===shirt?0xffffff:color);
    pos.push(x,y,z);col.push(c.r*light,c.g*light,c.b*light);
    joint.push(part);cloth.push(+(color===shirt));
  }
  function profile(color,x,z,rows,n=8){
    let last,tip;
    for(const [y,w,d,shift=0,light=1,part=bone] of rows){
      const start=joint.length;
      for(let i=0;i<(w?n:1);i++){
        point(x+w*Math.sin(i*tau/n),y,z+shift+d*Math.cos(i*tau/n),color,light,part);
      }
      if(last!==undefined)for(let i=0;i<n;i++){
        const k=(i+1)%n;
        if(tip)index.push(last,start+k,start+i);
        else if(!w)index.push(last+i,last+k,start);
        else index.push(last+i,last+k,start+k,last+i,start+k,start+i);
      }
      last=start;tip=!w;
    }
  }
  function lens(color,x,y,z,w,h,slope=0){
    const first=joint.length;
    point(x,y,z+.003,color);
    for(let i=0;i<12;i++){
      const dx=w*Math.cos(i*tau/12),dy=h*Math.sin(i*tau/12);
      point(x+dx,y+dy,z-slope*dx,color,1+.29*dy/h);
      index.push(first,first+i+1,first+(i+1)%12+1);
    }
  }
  function oval(color,x,y,z,w,h,d,n=6){
    profile(color,x,z,[[y-h,0,0,0,.68],[y-.3*h,w,d],[y+.52*h,w*.88,d*.87],[y+h,0,0]],n);
  }
  function box(color,x,y,z,w,h,d){
    const first=joint.length;
    for(const k of [-1,1])for(const j of [-1,1])for(const i of [-1,1])
      point(x+i*w*.5,y+j*h*.5,z+k*d*.5,color,j<0?.73:1);
    for(const [a,b,p,q] of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4]])
      index.push(first+a,first+b,first+p,first+a,first+p,first+q);
  }
  function line(color,a,b,r){
    const u=new T.Vector3(...a),v=new T.Vector3(...b),axis=v.clone().sub(u).normalize();
    const side=new T.Vector3(0,0,1);
    if(Math.abs(axis.z)>.9)side.set(1,0,0);
    side.cross(axis).normalize();
    const up=axis.clone().cross(side),first=joint.length;
    for(const p of [u,v])for(let i=0;i<6;i++){
      const q=p.clone().addScaledVector(side,r*Math.cos(i*tau/6)).addScaledVector(up,r*Math.sin(i*tau/6));
      point(q.x,q.y,q.z,color);
    }
    for(let i=0;i<6;i++){
      const j=first+i,k=first+(i+1)%6;
      index.push(j,k,k+6,j,k+6,j+6);
    }
  }

  const narrow=hat||braid,shoulder=narrow?.181:.205;
  bone=12;
  profile(shorts,0,0,[[-.091,0,0],[-.081,.167,.096,0,.84],[-.043,.206,.119],[.01,.201,.131]],10);
  bone=0;
  profile(shirt,0,0,[[-.013,.22,.157,0,.66,12],[.028,.218,.149,0,.9,12],[.167,narrow?.175:.205,.139],
    [.35,shoulder+.014,.145,.013],[.457,shoulder+.014,.12],[.508,.092,.095,0,.71]],10);
  profile(skin,0,0,[[.485,.079,.081,0,.55],[.623,.074,.078,0,.82]]);
  if(pack){
    oval(ink,0,.262,-.177,.192,.247,.127,8);
    oval(0xc46938,0,.197,-.25,.169,.142,.071,8);
  }
  for(const sign of [-1,1]){
    bone=sign<0?2:5;
    profile(skin,0,0,[[-.427,.046,.044,0,.88],[-.375,.069,.067],[-.18,.086,.091,0,.74]],6);
    profile(shorts,0,0,[[-.263,.095,.101,0,.7],[-.233,.096,.102,0,1.16],[-.091,.101,.114],[-.018,.081,.083]],8);
    bone++;
    profile(skin,0,0,[[-.366,.046,.047],[-.142,.064,.071,-.01],[-.033,.063,.065],[.022,.046,.049]],6);
    bone++;
    profile(cream,0,.042,[[-.098,0,0],[-.097,.079,.149],[-.062,.081,.152],[-.008,.069,.121,-.016],[.027,0,0,-.05]],8);
    if(photo){
      bone=0;
      const elbow=[sign*.277,.245,.215],hand=[sign*(hat?.068:.103),hat?.546:.614,.433];
      const start=[sign*shoulder,.424,0],hem=[sign*.251,.336,.119];
      oval(shirt,...start,.092,.082,.091,8);line(shirt,start,hem,.085);
      line(skin,start,elbow,.061);oval(skin,...elbow,.066,.068,.068);
      line(skin,elbow,hand,.051);oval(skin,...hand,.052,.066,.048);
      oval(skin,sign*(hat?.051:.092),hand[1]+.019,.471,.026,.034,.016);
    }else{
      bone=sign<0?8:10;
      profile(shirt,0,0,[[-.156,.087,.093,0,.76],[-.038,.09,.096],[.064,.056,.061],[.07,0,0]],6);
      profile(skin,0,0,[[-.314,.044,.051],[-.25,.059,.063],[-.116,.069,.064,0,.78]],6);
      bone++;
      profile(skin,0,0,[[-.254,.04,.042],[-.075,.059,.058],[.019,.051,.047]],6);
      oval(skin,0,-.295,0,.055,.076,.065);
      oval(skin,sign*.008,-.278,.053,.027,.042,.027);
    }
  }
  bone=1;
  profile(skin,0,0,[[0,.066,.081,.048,.6],[.058,.149,.148,.029],[.161,.186,.182,.011],
    [.278,.182,.183,0,.85],[.352,.11,.122,0,.75]],12);
  profile(hair,0,0,[[.065,.154,.133,-.062],[.206,.197,.156,-.057],
    [.282,.2,.197,-.007],[.378,.145,.16,-.019],[.411,0,0]],10);
  if(hat){
    profile(straw,0,0,[[.274,.18,.19,0,.58],[.247,.323,.323,0,.67],[.268,.323,.327],
      [.311,.208,.206],[.426,.175,.174],[.445,0,0]],14);
    oval(hair,.008,.015,-.168,.135,.25,.106,8);
  }else if(cap){
    profile(photo?cream:shirt,0,0,[[.256,.214,.216],[.336,.203,.2],[.411,.127,.125],[.431,0,0]],10);
    oval(photo?cream:shirt,0,.277,.177,.203,.025,.108,10);
  }else{
    oval(hair,.008,.353,-.13,.152,.138,.122,8);
    oval(hair,.027,.464,-.132,.103,.098,.106,8);
  }
  // The sun map needs only the silhouettes. Keep faces and accessories
  // in the colour pass even if the film camera is far from the player.
  const silhouette=index.length;
  bone=0;
  profile(cream,0,0,[[.485,.147,.118],[.509,.092,.096]],10);
  if(hat||cap&&pack){
    // Two narrow sailor stripes follow the profile of the jersey.
    for(const t of [.208,.275]){
      const r=y=>[y,(narrow?.175:.205)+(y-.167)*.11+.006,.147,.013*(y-.167)/.183];
      profile(cream,0,0,[r(t),r(t+.029)],10);
    }
  }else{
    // Pin on the left chest and white piping at the collar.
    lens(cream,.061,.38,.152,.029,.029,.24);
    lens(0xe84833,.061,.38,.159,.016,.016,.24);
  }
  if(photo){
    const w=hat?.111:.211,h=hat?.207:.109,y=hat?.57:.615;
    box(ink,0,y,.437,w,h,.033);
    box(0x116884,0,y,.455,w-.01,h-.011,.009);
    box(0x293047,.5*w-.036,y+h*.5-.033,.461,.054,.05,.007);
    for(const dy of [-.009,.01])lens(dy>0?sky:ink,.5*w-.044,y+h*.5-.033+dy,.468,.009,.009);
    line(ink,[-.145,hat?.455:.496,.373],[-.123,hat?.486:.528,.394],.055);
  }
  for(const sign of [-1,1]){
    bone=0;
    if(pack){
      line(ink,[sign*.125,.475,-.151],[sign*.137,.482,.104],.026);
      line(ink,[sign*.137,.482,.104],[sign*.141,.309,.126],.026);
      line(ink,[sign*.141,.309,.126],[sign*.193,.146,-.082],.023);
      box(straw,sign*.137,.357,.137,.049,.031,.012);
    }
    bone=sign<0?4:7;
    oval(shirt,0,-.033,.06,.074,.041,.088,8);
    bone=1;
    oval(skin,sign*.182,.129,.003,.034,.054,.031);
    if(narrow)oval(straw,sign*.19,.071,.017,.015,.022,.013);
    if(cap&&!photo||hat){
      lens(ink,sign*.091,.165,.186,.088,.064,sign*.292);
      lens(0x194060,sign*.091,.166,.191,.075,.051,sign*.292);
      line(sky,[sign*.1,.2,.199],[sign*.133,.172,.186],.005);
      line(ink,[sign*.161,.181,.166],[sign*.192,.172,0],.012);
    }else{
      lens(cream,sign*.075,.166,.184,.035,.036,sign*.403);
      lens(ink,sign*.072,.165,.19,.024,.032,sign*.403);
      lens(cream,sign*.066,.178,.198,.007,.008,sign*.403);
      line(hair,[sign*.04,.222,.18],[sign*.092,.225,.161],.009);
      line(hair,[sign*.092,.225,.161],[sign*.12,.216,.147],.007);
    }
    line(0x883f39,[0,.069,.188],[sign*.028,.072,.185],.005);
    line(0x883f39,[sign*.028,.072,.185],[sign*.046,.081,.18],.006);
    if(braid)oval(hair,sign*.113,.288,.104,.073,.064,.083);
  }
  if(cap&&!photo||hat)box(ink,0,.173,.204,.047,.019,.018);
  if(hat){
    profile(shirt,0,0,[[.315,.21,.211],[.354,.199,.196]],14);
    for(const s of [-1,1])oval(shirt,.192,.326+s*.016,.054+s*.035,.031,.027,.051);
    oval(cream,.206,.329,.055,.022,.017,.017);
  }
  if(braid)oval(shirt,.02,.425,-.142,.121,.026,.117,8);
  if(cap)box(photo?shirt:cream,0,.342,.201,.065,.049,.019);
  oval(skin,0,.116,.185,.022,.026,.026);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.setAttribute('jointId',new T.Uint8BufferAttribute(joint,1));
  g.setAttribute('fabric',new T.Uint8BufferAttribute(cloth,1));
  g.setIndex(index);g.computeVertexNormals();
  return {g,silhouette,shoulder};
}

// One matrix per rigid part. A row holds a whole guest, three texels per
// affine transform. Shadow and colour shaders read exactly the same pose.
function rig(mesh,count){
  const data=new Float32Array(bones*12*count);
  const texture=new T.DataTexture(data,bones*3,count,T.RGBAFormat,T.FloatType);
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  mesh.customDepthMaterial=depth;
  mesh.material.addEventListener('dispose',()=>{depth.dispose();texture.dispose()});
  for(const material of [mesh.material,depth]){
    material.customProgramCacheKey=()=>'mallorca-promenade';
    material.onBeforeCompile=shader=>{
      shader.uniforms.joints={value:texture};
      shader.vertexShader=`
        uniform highp sampler2D joints;
        attribute float jointId;
        attribute float fabric;
      `+shader.vertexShader.replace('void main() {',`
        void main() {
          ivec2 row=ivec2(int(jointId)*3,gl_InstanceID);
          vec4 a=texelFetch(joints,row,0);
          vec4 b=texelFetch(joints,row+ivec2(1,0),0);
          vec4 c=texelFetch(joints,row+ivec2(2,0),0);
          mat3 basis=mat3(a.xyz,b.xyz,c.xyz);
      `).replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        objectNormal=basis*objectNormal;
      `).replace('#include <begin_vertex>',`
        vec3 transformed=basis*position+vec3(a.w,b.w,c.w);
      `).replace('#include <color_vertex>',`
        vColor=vec4(color*mix(vec3(1.),instanceColor,fabric),1.);
      `);
    };
  }
  return texture;
}

function write(data,slot,matrix){
  const e=matrix.elements;
  for(let i=0;i<3;i++){
    const k=slot*12+i*4;
    data[k]=e[i*4];data[k+1]=e[i*4+1];data[k+2]=e[i*4+2];data[k+3]=e[i+12];
  }
}

// Soft contact shadows also work when the mobile sun map is disabled.
function contacts(root,count){
  const pos=[0,0,0],col=[1,1,1,.72],index=[];
  for(let i=0;i<12;i++){
    pos.push(Math.sin(i*tau/12),0,Math.cos(i*tau/12));
    col.push(1,1,1,0);
    index.push(0,i+1,(i+1)%12+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,4));
  g.setIndex(index);
  const material=new T.MeshBasicMaterial({vertexColors:true,color:0x45253a,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const mesh=new T.InstancedMesh(g,material,2*count);
  mesh.name='mallorca-footfall';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  root.add(mesh);
  return mesh;
}

// A walker has a dedicated strip, with a short easing turn at each end.
// Derive the feet from distance, not elapsed frames, to avoid foot skating.
function animate(mesh,style,shoulder,shadow){
  const texture=rig(mesh,mesh.count),data=texture.image.data;
  const transform=new T.Matrix4(),body=new T.Matrix4(),part=new T.Matrix4(),joint=new T.Matrix4(),bend=new T.Matrix4();
  const scale=new T.Vector3();
  const {sin,cos,atan2,abs,sqrt,PI}=Math;
  const clamp=T.MathUtils.clamp;
  return (people,pose,time,fx)=>{
    const t=fx?time:0;
    for(let i=0;i<people.length;i++){
      const {x,y,z,heading,span,size,phase,speed}=people[i],slot=i*bones;
      let walk=0,step=0,turn=0,travel=0;
      if(span){
        const length=span/speed;
        const cycle=(t+phase)%(2*length),u=cycle%length,returning=cycle>=length;
        const end=Math.min(u,length-u),ease=clamp(end/.56,0,1);
        const along=(u<length*.5?1:-1)*((end<.56?end*end/1.12:end-.28)*speed-span*.5);
        travel=returning?-along:along;
        const pace=ease*ease*(3-2*ease);
        walk=fx?pace:0;
        turn=(returning?PI:0)+(u<length*.5?-1:1)*(1-pace)*PI*.5;
        step=(t+phase)*speed/(1.064*size)%1;
      }
      const px=x+sin(heading)*travel,pz=z+cos(heading)*travel;
      const yaw=heading+turn;
      transform.makeRotationY(yaw).scale(scale.setScalar(size)).setPosition(px,y,pz);
      mesh.setMatrixAt(i,transform);
      mesh.setColorAt(i,people[i].color);
      const dx=pose.x-px,dz=pose.z-pz,distance=sqrt(dx*dx+dz*dz);
      const side=dx*cos(yaw)-dz*sin(yaw),front=dx*sin(yaw)+dz*cos(yaw);
      const look=fx?clamp(1-(distance-15)/32,0,1)*atan2(side,Math.max(front,1.5)):0;
      const breath=sin(phase+t*2.65),rock=cos(step*tau)*walk;
      const edge=1-4*abs(step-.5);
      const hip=.815+.004*breath-.045*edge*edge*walk;
      const twist=clamp(look*(style.photo?.52:.104),-.62,.62)+rock*.063;
      write(data,slot+12,part.identity().setPosition(0,hip,0));
      body.makeRotationY(twist).setPosition(.021*walk*sin(step*tau),hip,0);
      write(data,slot,body);
      const neck=style.photo?.19:.91;
      part.makeRotationY(clamp(look-twist,-neck,neck)+.045*sin(phase+t*.99))
        .multiply(joint.makeRotationX((style.photo?.151:.063)+.028*breath)).setPosition(0,.559,.021);
      write(data,slot+1,part.premultiply(body));
      for(let leg=0;leg<2;leg++){
        const sign=leg?1:-1,id=slot+2+leg*3;
        const s=(2*step+leg)%2,swing=Math.max(0,s-1);
        const reach=(s<1?1-2*s:-cos(swing*PI))*.266*walk+.055*sign*(1-walk);
        const lift=.124*walk*sin(swing*PI)**2;
        const h=hip-.098-lift,d=sqrt(h*h+reach*reach);
        // Two-link sagittal IK. The planted sole stays at y=0.
        const thigh=atan2(reach,h)+Math.acos(clamp((.38**2+d*d-.36**2)/(.76*d),-1,1));
        const knee=.38*sin(thigh),drop=.38*cos(thigh);
        const shin=atan2(reach-knee,h-drop),sx=sign*.107;
        write(data,id,part.makeRotationX(-thigh).setPosition(sx,hip,0));
        write(data,id+1,part.makeRotationX(-shin).setPosition(sx,hip-drop,knee));
        write(data,id+2,part.makeRotationX(lift*2).setPosition(sx,.098+lift,reach));
        part.makeScale(.189+lift,1,.286+lift).setPosition(sx,.005,reach+.036);
        shadow.setMatrixAt(shadow.count++,part.premultiply(transform));
        if(style.photo)continue;
        const wave=fx&&!span&&leg===0&&style.braid?clamp((29-distance)/12,0,1):0;
        const arm=slot+8+2*leg,swingArm=rock*sign*.391-.126+.033*breath;
        part.makeRotationX(-swingArm).multiply(joint.makeRotationZ((.089+1.46*wave)*sign))
          .setPosition(sign*shoulder,.422,0).premultiply(body);
        write(data,arm,part);
        joint.makeRotationZ(sign*wave*(1.39+.36*sin(phase+7.5*t))).multiply(bend.makeRotationX(-.265-.18*walk))
          .setPosition(0,-.281,0);
        write(data,arm+1,joint.premultiply(part));
      }
    }
    mesh.instanceMatrix.needsUpdate=true;
    mesh.instanceColor.needsUpdate=true;
    texture.needsUpdate=true;
  };
}

function guests(root,list){
  const groups=[],shadow=contacts(root,list.length);
  for(let i=0;i<outfits.length;i++){
    const people=list.filter(p=>p.type===i);
    if(!people.length)continue;
    const style=outfits[i],{g,silhouette,shoulder}=outfit(style);
    const mesh=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true}),people.length);
    mesh.name='mallorca-promenade-'+i;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const bounds=new T.Box3();
    people.forEach(({x,y,z,span,heading,color},j)=>{
      mesh.setColorAt(j,color);
      for(const d of [-span*.5,span*.5])bounds.expandByPoint(new T.Vector3(x+Math.sin(heading)*d,y+.9,z+Math.cos(heading)*d));
    });
    mesh.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
    mesh.boundingSphere.radius+=1.45;
    mesh.receiveShadow=true;
    mesh.visible=false;
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    const run=animate(mesh,style,shoulder,shadow);
    const active=[],far=[];
    let near=0;
    mesh.onBeforeShadow=()=>{mesh.count=near;g.setDrawRange(0,silhouette)};
    mesh.onAfterShadow=()=>{mesh.count=active.length;g.setDrawRange(0,g.index.count)};
    function update(pose,time,fx){
      // Pack shadow casters first. Avoid animating guests far down the quay,
      // while keeping a generous margin behind the car for the film camera.
      active.length=far.length=0;
      const hx=Number.isFinite(pose.heading)?Math.sin(pose.heading):0;
      const hz=Number.isFinite(pose.heading)?Math.cos(pose.heading):0;
      for(const person of people){
        const dx=person.x-pose.x,dz=person.z-pose.z,r=person.span*.5;
        const d=dx*dx+dz*dz;
        if(!fx||d<(28+r)**2)active.push(person);
        else if(d<(101+r)**2&&dx*hx+dz*hz>=-42-r)far.push(person);
      }
      near=active.length;
      active.push(...far);
      mesh.count=active.length;
      mesh.visible=mesh.count>0;
      mesh.castShadow=near>0;
      g.setDrawRange(0,g.index.count);
      if(mesh.visible)run(active,pose,time,fx);
    }
    groups.push({mesh,update});
    root.add(mesh);
  }
  const bounds=new T.Sphere();
  for(const {mesh} of groups)bounds.union(mesh.boundingSphere);
  const {center,radius}=bounds;
  let still=false;
  shadow.visible=false;
  return (pose,time,fx)=>{
    if((pose.x-center.x)**2+(pose.z-center.z)**2>(radius+105)**2){
      for(const {mesh} of groups)mesh.visible=false;
      shadow.visible=still=false;
      return;
    }
    if(still&&!fx)return;
    still=!fx;
    shadow.count=0;
    for(const {update} of groups)update(pose,time,fx);
    shadow.visible=shadow.count>0;
    if(shadow.visible)shadow.instanceMatrix.needsUpdate=true;
  };
}

const rose=0xeb3a58,blue=0x0582cf,mint=0x0fb198,sun=0xffa710,orchid=0x9235b8;
function visitor(type,color,size,x,z,heading,phase,span=0,speed=1.08,y=.102){
  return {type,color:new T.Color(color),size,x,y,z,heading,phase,span,speed};
}

export function promenade({root},include=()=>true){
  // Port de Pollença. Leave the three arches and the jetty clear.
  // Walkers turn inside each gap between the tree pits.
  const sea=-Math.PI*.5;
  return guests(root,[
    visitor(2,sun,1.02,7.11,51,0,3.8,17,1.16),
    visitor(3,mint,.91,8.38,47.2,sea+.2,2.2),
    visitor(1,blue,1.01,8.13,48.15,sea-.23,.4),
    visitor(3,rose,.95,8.21,60.4,0,6.1,7,1.04),
    visitor(0,rose,.94,7.38,69.98,sea+.18,2.1),
    visitor(2,mint,1.03,7.84,70.98,sea-.16,4),
    visitor(3,sun,.91,7.58,80.63,sea+.23,2.8),
    visitor(1,blue,1.07,7.41,81.75,sea-.12,1.9),
    visitor(0,orchid,.98,8.18,82.83,sea-.31,.64),
    visitor(2,orchid,1.01,7.11,89.54,0,5.27,5.66,1.03),
    visitor(3,mint,.95,8.19,89.47,0,5.39,5.66,1.03),
    visitor(3,blue,.94,7.11,107.7,0,11.7,18,1.09),
    visitor(0,mint,.91,8.29,104.83,sea+.19,1.84),
    visitor(2,rose,1.03,7.11,127.6,0,1.3,15,1.15),
    visitor(1,sun,1.05,8.31,126.15,sea-.4,.7),
    visitor(3,orchid,.94,8.4,127.16,sea+.09,1.4),
    visitor(3,rose,.97,7.11,156.15,0,7.5,14,1.06),
    visitor(2,blue,1.01,8.1,154.9,sea+.21,2),
    visitor(0,sun,.95,8.03,155.85,sea-.05,1.1)
  ].filter(include));
}

export function palmaPromenade(c,root){
  // Both pavements are level on the first 124 m of the harbour straight.
  // Leave the dedicated supporters' stand on the west side at 105 m free.
  function quay(type,color,size,side,m,turn,phase,span=0){
    const x=side*(.5*c.widthAt(m/c.length)+1.14),p=c.at(m/c.length,x);
    const heading=p.heading+(span?0:turn-side*Math.PI*.5);
    return visitor(type,color,size,p.x,p.z,heading,phase,span,1.07,
      root.userData.rallyAt.contactHeight(p.x,p.z));
  }
  return guests(root,[
    quay(2,blue,1.02,-1,24,0,4.52,15),
    quay(3,rose,.98,1,31,-.19,3.62),
    quay(0,sun,.94,1,32.08,.24,1.12),
    quay(1,mint,1.06,-1,42,.12,2.41),
    quay(3,sun,.94,-1,43.12,-.28,4.71),
    quay(2,mint,.99,1,57.75,0,12.12,22),
    quay(3,orchid,.92,-1,72,0,8.58,25),
    quay(1,blue,1,1,87.47,.19,3.66),
    quay(0,rose,.91,1,88.71,-.12,2.57),
    quay(2,sun,1.04,1,110.4,0,5.32,13.55)
  ]);
}
