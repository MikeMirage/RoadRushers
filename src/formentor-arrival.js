import * as T from 'three';

// The shelf of the cape catches the cold light off the water. Share the
// storm pulse with the lighthouse, including replay and reduced motion.
function seaLight(u){
  return new T.ShaderMaterial({
    uniforms:{flash:u.bolt},
    vertexShader:`
      varying vec3 face,point,tint;
      varying float crest;
      void main(){
        point=(instanceMatrix*vec4(position,1.)).xyz;
        mat3 basis=mat3(instanceMatrix);
        vec3 scale2=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
        face=normalize(basis*(normal/scale2));
        crest=position.y;
        tint=instanceColor;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      varying vec3 face,point,tint;
      varying float crest;
      uniform float flash;
      void main(){
        float edge=1.-abs(dot(normalize(cameraPosition-point),face));
        float sea=max(0.,dot(face,vec3(-.87,.48,.03)));
        float contour=smoothstep(.313,.463,crest+.049*sea);
        float damp=.81+.16*sin(dot(point,vec3(.49,1.96,.78)));
        float bounce=.052+.23*sea+.23*edge*edge+.72*contour;
        vec3 light=vec3(.081,.55,.77)*bounce*damp*(.32+sea);
        light+=vec3(.16,.44,.69)*flash*(.34+.56*sea);
        vec3 slate=vec3(.025,.051,.097)*(.7+.24*face.y);
        gl_FragColor=vec4((light+slate)*tint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

function quay(b,base,tip,h,k){
  const dx=tip.x-base.x,dz=tip.z-base.z,dy=tip.y-base.y;
  const along=Math.atan2(dx,dz),pitch=-Math.atan2(dy,Math.hypot(dx,dz));
  const length=Math.hypot(dx,dy,dz);
  const p=(f,y)=>({x:base.x+dx*f,y:base.y+dy*f+y,z:base.z+dz*f});
  b.place('quay',p(.5,.5*h-.18),.53,h+.36,length+.029,
    Math.sin(k*1.75)>.1?0xada594:0xb7ac98,0,pitch,along);
  const count=Math.ceil(length/.53);
  for(let j=0;j<count;j++){
    const chip=Math.cos(k+j*14);
    b.place('seam',p((j+.5)/count,h),.641,.16+.027*chip,length/count+.018,
      0x94abbb,.047*chip,pitch,along+.046*chip);
  }
}

function stakes(b,c){
  let last;
  for(let i=0;i<=17;i++){
    const m=c.length-106.7+i*4.89;
    const f=b.frame(m,-c.widthAt(m/c.length)*.5-.84);
    const stake=(y,d,h,tint)=>b.place('reflector',f.point(0,y,0),d,h,d,tint);
    stake(.43,.106,1.55,0xb1ccdb);
    stake(1.08,.114,.215,0xd83628);
    stake(1.225,.112,.072,0xfcf3d0);
    if(last&&i!==5){
      const a=last.p,q=f.p,dx=q.x-a.x,dy=q.y-a.y,dz=q.z-a.z;
      const pitch=-Math.atan2(dy,Math.hypot(dx,dz)),yaw=Math.atan2(dx,dz);
      for(const h of [.38,.73]){
        const p={x:(a.x+q.x)/2,y:(a.y+q.y)/2+h,z:(a.z+q.z)/2};
        b.place('wire',p,.026,.026,Math.hypot(dx,dy,dz),h<.4?0x944644:0x8aa5bf,0,pitch,yaw);
      }
    }
    last=f;
  }
}

export function arrival(kit,u){
  const {c,types,terrain}=kit,light=seaLight(u);
  types.reef=[types.rock[0],light];
  types.seam=[types.coping[0],light];
  types.reflector=[types.rod[0],types.glow[1]];
  types.wire=types.glow;
  const b=kit.batch('esculls',{reach:233});
  // The last bend opens onto a straight timing line. Leave both stands,
  // photographers, flags, portal and the braking lane beyond it clear.
  const end=c.length;
  const at=(d,x)=>b.frame(end+d,x).p;
  const ease=(x,a,z)=>T.MathUtils.smoothstep(x,a,z);
  function wall(d){
    const x=7.97+.58*Math.sin(d*.225)+3.75*ease(-d,81,112)+13*ease(d,-47,-18);
    return at(d,x);
  }
  let prev=wall(-108);
  for(let i=1;i<=45;i++){
    const d=-108+2*i,q=wall(d);
    const h=1.74+.17*Math.cos(.31*d)-.77*ease(d,-51,-19);
    quay(b,prev,q,h,i);
    if(i%4===1){
      const p={x:q.x-.43,y:q.y,z:q.z};
      b.place('scrub',p,.72,.67,.88,0xbdc78f,0,0,i);
    }
    prev=q;
  }
  // Broken blocks rise above the seaward lip, then pull back behind the
  // service park. Their feet extend below the level of the sloping bank.
  for(let j=0;j<52;j++){
    const d=-111+3.2*j,edge=ease(d,-40,-23)*(1-ease(d,16,39)*.41);
    const w=.5+.5*Math.cos(j*1.7),h=.5+.5*Math.sin(j*.95);
    const x=-11.63+.75*w-.76*h-edge*13.15;
    const p=at(d,x),shoe=at(Math.min(d,0),x);
    const toe=Math.min(p.y-2.88,terrain.contactHeight(shoe.x,shoe.z)-2.37);
    const top=p.y+.54+1.15*h+.78*w-.74*edge;
    const tilt=Math.min(1,4.8/(top-toe));
    p.y=(top+toe)*.5;
    b.place('reef',p,4.36+1.81*w,(top-toe)*1.079,5.6+2.7*h,
      0xb9d0de,(-.13+.21*w)*tilt,.19*h*tilt,j*.87);
    if(j%2===0&&d< -35){
      const q=at(d,x+2.43);
      q.y-=.47;
      b.place('reef',q,1.94+w,1.68+h,2.67+w,0x879ea3,.31,-.17,j);
      if(j%6===0)b.place('scrub',at(d,x+3.23),1,1.17,1.25,0xafc866,.1,0,j);
    }
  }
  for(let j=0;j<16;j++){
    const d=-82+3.96*j,h=.5+.5*Math.cos(j*1.97);
    const p=wall(d);
    p.x+=2.55+2.17*h;p.y-=1.38;
    b.place('reef',p,4.03+2*h,6.2+2.13*h,4.21+1.95*h,
      j%3?0x808787:0xabb09c,.33*h,-.2,j*.86);
  }
  // Low terrace at the end of the headland, past the stopping area.
  for(let i=0;i<15;i++)quay(b,at(56,-14+3.1*i),at(56,-10.9+3.1*i),.87,i);
  for(const x of [-14.1,32.75]){
    for(let i=0;i<11;i++)quay(b,at(15+i*3,x),at(18+i*3,x),.82,i);
  }
  stakes(b,c);
  b.done();
}
