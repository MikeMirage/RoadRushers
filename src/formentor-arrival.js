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
        float bounce=.062+.154*sea+.128*edge*edge+.24*contour;
        float bed=sin(point.y*3.4+point.z*.71-point.x*1.14)+.49*cos(point.z*2.7+point.x*.93);
        float vein=mix(.73,1.,smoothstep(-.88,-.43,bed));
        vec3 light=vec3(.123,.208,.344)*bounce*damp*(.29+sea);
        light+=vec3(.16,.44,.69)*flash*(.34+.56*sea);
        vec3 slate=vec3(.087,.077,.084)*(.7+.39*face.y)*vein;
        gl_FragColor=vec4((light+slate)*tint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

function quay(b,base,tip,h,k,foot=.36,block=.88){
  const dx=tip.x-base.x,dz=tip.z-base.z,dy=tip.y-base.y;
  const along=Math.atan2(dx,dz),pitch=-Math.atan2(dy,Math.hypot(dx,dz));
  const length=Math.hypot(dx,dy,dz);
  const p=(f,y)=>({x:base.x+dx*f,y:base.y+dy*f+y,z:base.z+dz*f});
  b.place('quay',p(.5,.5*(h-foot)),.53,h+foot,length+.029,
    Math.sin(k*1.75)>.1?0xada594:0xb7ac98,0,pitch,along);
  // Keep the chipped cap by the driver. Larger slabs continue around
  // the distant enclosure, where single joints fall below a pixel.
  const count=Math.max(1,Math.round(length/block));
  for(let j=0;j<count;j++){
    const chip=Math.cos(k+j*14);
    b.place('seam',p((j+.5)/count,h),.641,.16+.027*chip,length/count+.018,
      0xe9d2b2,.047*chip,pitch,along+.046*chip);
  }
}

// The protective wall widens around the outside of the finish enclosure.
// Reflectors stand on masonry joints. At the gate there is a gap through
// which the sea can be seen from the rally camera.
function verge(b,c){
  const at=d=>b.frame(c.length+d,-.5*c.widthAt(1+d/c.length)-1.19
    -1.35*T.MathUtils.smoothstep(d,-99,-66)-11.74*T.MathUtils.smoothstep(d,-49,-18));
  for(let i=0;i<30;i++){
    const d=-109+3*i,a=at(d),z=at(d+3);
    if(i===12||i===13)continue;
    const h=.74+.033*Math.cos(i*3.1);
    quay(b,a.p,z.p,h,i,i>=26?4.8:.36);
    if(i%3===0){
      const stake=(y,w,h,color)=>b.place('glow',a.point(.322,y,0),w,h,w,color);
      stake(.52,.137,1.22,0x535360);
      stake(.988,.142,.27,0xe9e9cf);
      stake(1.05,.145,.105,0xde4a28);
    }
  }
}

function forecourt(kit,b){
  const {c}=kit,street=b.frame(c.length);
  const at=(x,z)=>street.point(x,0,z);
  // A paved fan wraps around the end of the asphalt beyond the stopping
  // zone. Its inner boundary follows the paint without covering the lane.
  const path=[
    [-6.03,14.4],[-11.6,15.6],[-14.64,21],[-15.04,43],[-13.84,49.8],
    [-9.86,53],[-4.82,54.13],[4.92,54.16],[10.61,52.92],[14.93,49.8],
    [15,45],[8.52,40],[10.47,23],[27.7,22],[27.7,17.4],[20.6,15.2],
    [6.03,14.4],[6.03,43],[4.93,48.15],[-4.93,48.15],[-6.03,43]
  ];
  const shape=new T.Shape(path.map(([x,z])=>new T.Vector2(x,-z)));
  const g=new T.ShapeGeometry(shape).rotateX(-Math.PI/2);
  g.translate(street.p.x,street.p.y+.021,street.p.z);
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({color:0x9d8b7c}));
  mesh.name='formentor-esculls-lloses';
  mesh.receiveShadow=true;
  kit.distant(mesh,153);
  for(let j=0;j<6;j++){
    // The parking bay lines stop before the service buildings.
    const z=18.37+2.21*j;
    street.box(-10.2,.044,z,4.52,.027,.093,0xeee2ce,0,0,.25);
    street.box(-12.29,.109,z+.69,.21,.168,1.88,0xe2c9a1);
  }
  for(const z of [16.2,21.5,26.8,43.2,47.3]){
    for(const x of [-6.45,6.45]){
      street.rod(x,.34,z,.26,.78,.26,0x414045);
      street.glow(x,.61,z,.268,.086,.268,0xd3c79c);
      street.rod(x,.733,z,.278,.078,.278,0x777d76);
    }
  }
  const boundary=[
    [-20.25,-19],[-20.62,5.5],[-19.45,15.25],[-16.12,19],[-15.84,41.35],
    [-14.65,48.43],[-12.53,52.81],[-8.23,54.86],[-4.71,55.54],
    [4.1,55.54],[11.74,54.89],[24.4,55.25],[31.87,53.8],
    [35.34,48],[35.96,34],[34.72,22.58],[30.15,15.12],[23.36,9.79],
    [21.64,-3.6],[20.48,-18]
  ];
  for(let j=1;j<boundary.length;j++){
    const a=at(...boundary[j-1]),q=at(...boundary[j]);
    quay(b,a,q,.85,j,j<=3?12.4:2.1,1.32);
    if(j%2||j===8)continue;
    street.box(q.x-street.p.x,.58,q.z-street.p.z,.81,1.34,.81,0xd3b89a);
    street.box(q.x-street.p.x,1.27,q.z-street.p.z,.89,.16,.89,0xe9d2b2);
  }
  for(const [x,z] of [[-13.88,17],[-12.92,45.12],[-5.34,53.27],[11.3,50.9],[27.82,17.96]]){
    street.rod(x,.89,z,.144,1.95,.144,0x2d3945);
    street.rod(x,1.82,z,.454,.091,.454,0x202c38);
    street.glow(x,2.018,z,.28,.352,.28,0xffcf80);
    street.cone(x,2.27,z,.563,.216,.563,0x2a3946);
  }
  // Low mastic bushes and detached pieces of white limestone. Stay clear
  // of the camera run-out, the gate, the audience and the stair landings.
  for(const [x,z,w] of [[26.2,13,2.29],[31.2,18.16,2.46],[29.11,21,1.51],[11.9,17.44,1.7],
    [28.6,-6,3.8],[24.07,-12,1.91],[25.83,-23,3.1],[23.9,-34,3.51],
    [-12.7,48.85,1.23],[-7.95,53.73,1.32],[27.02,52.41,2.18],[17.31,50.8,1.72]]){
    for(let i=0;i<5;i++){
      const a=i*2.39+z,r=w*(.54+.12*Math.sin(a));
      const p=street.point(x+Math.cos(a)*r,-.22,z+.8*Math.sin(a)*r);
      if(i<2)b.place('scrub',p,r*1.14,r*.967,r,0xacbf83,0,0,a);
      else b.place('reef',p,1.54*r,r*1.31,r*1.91,0xf4ddba,.28,.06,a);
    }
  }
}

export function arrival(kit,u){
  const {c,types,terrain}=kit,light=seaLight(u);
  types.reef=[types.rock[0],light];
  types.seam=[types.coping[0],light];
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
    const h=1.32+.19*Math.cos(.31*d)-.39*ease(d,-51,-19);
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
    const x=-12.49+1.19*w-.77*h-edge*10.91;
    const p=at(d,x),shoe=at(Math.min(d,0),x);
    const toe=Math.min(p.y-2.88,terrain.contactHeight(shoe.x,shoe.z)-2.37);
    const top=p.y+.16+.63*h+.43*w-.91*edge;
    const tilt=Math.min(1,4.8/(top-toe));
    p.y=(top+toe)*.5;
    b.place('reef',p,4.36+1.81*w,(top-toe)*1.079,5.6+2.7*h,
      0xd3c6b5,(-.13+.21*w)*tilt,.19*h*tilt,j*.87);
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
  verge(b,c);
  forecourt(kit,b);
  b.done();
}
