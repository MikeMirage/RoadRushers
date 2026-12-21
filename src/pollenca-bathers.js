import * as T from 'three';
import {pollencaWidth,pollencaSand} from './mallorca-formentor.js';
import {SEA} from './rally-water.js';

const {sin,cos,PI}=Math,tau=2*PI;
const white=0xfff9df,navy=0x162c45,sky=0x8deaff,straw=0xffc153,red=0xf43e39;
const skins=[0xf8b37a,0xc9754d,0x955238,0xffcca0],hair=[0x432426,0x262132,0x2c2024,0xb05927];

// Alongshore position, distance out from the *local* waterline, bearing,
// activity, swim colour, complexion. Leave a clear path down from the shower.
const visitors=[
  [53.8,4.4,1.14,'swim',0x00a496,2],
  [60.4,1.28,-.53,'hat',0xff7142,0],
  [61.86,2.46,2.45,'talk',0x077aaf,1],
  [66.95,6.03,1.96,'float',0xf7517b,3],
  [70.32,5.26,1.09,'swim',0xffba1a,1],
  [73.76,4.35,0,'throw',0x046a9b,3],
  [76.85,6.21,PI,'catch',0xda3555,2],
  [81.17,1.84,-.61,'hat',0x1ca1b5,1],
  [82.41,2.91,2.51,'talk',0xff9629,0],
  [87.18,4.84,1.35,'swim',0x1953ad,0],
  [91.66,3.29,2.08,'float',0x1ab0ba,2]
];

// One indexed batch. Positions are in the same coordinates as the beach, so
// the boardwalk, coastline and swimmers travel together in the Cine hangar.
// Each arm turns about its own shoulder. A separate waterline weight keeps
// the rings on the sea and the feet of people wading anchored on the bottom.
export function pollencaBathers(kit,u,contacts=[]){
  const pos=[],rgb=[],joints=[],motion=[],index=[],tint=new T.Color();
  let ox,oy,oz,c,s,phase,lift,origin,turn;
  const pass=new T.Vector3();
  const place=([z,d])=>new T.Vector3(-11.3-pollencaWidth(z)-d,0,z);
  const thrower=place(visitors.find(p=>p[3]==='throw'));
  const receiver=place(visitors.find(p=>p[3]==='catch'));
  const bearing=Math.atan2(receiver.x-thrower.x,receiver.z-thrower.z);
  const world=([x,y,z])=>[ox+c*x+s*z,oy+y,oz+c*z-s*x];
  function joint(p,angle){
    origin=world(p);turn=angle;
  }
  function put(p,color,light=1){
    const n=pos.length/3;
    pos.push(...world(p));
    tint.set(color).multiplyScalar(light);
    rgb.push(tint.r,tint.g,tint.b);
    joints.push(...origin,turn);
    motion.push(phase,lift);
    return n;
  }
  function band(n,at,color,shade=.88){
    const base=pos.length/3;
    for(let i=0;i<n;i++){
      put(at(i,0),color,shade);put(at(i,1),color);
      const a=base+i*2,b=base+(i+1)%n*2;
      index.push(a,b,b+1,a,b+1,a+1);
    }
  }
  // A profile row is [height, half-width, half-depth, optional forward shift].
  function profile(color,rows,n=8){
    let low,point;
    for(const [y,w,d,z=0] of rows){
      const start=pos.length/3;
      for(let i=0;i<(w?n:1);i++)put([w*sin(tau*i/n),y,z+d*cos(tau*i/n)],color);
      if(low!==undefined)for(let i=0;i<n;i++){
        const a=low+i,b=low+(i+1)%n,r=start+i,q=start+(i+1)%n;
        if(point)index.push(low,q,r);
        else if(!w)index.push(a,b,start);
        else index.push(a,b,q,a,q,r);
      }
      low=start;point=!w;
    }
  }
  function limb(color,a,b,r,h=r,n=6){
    const axis=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a)).normalize();
    const right=new T.Vector3(0,0,1);
    if(Math.abs(axis.z)>.92)right.set(1,0,0);
    right.cross(axis).normalize();
    const up=new T.Vector3().crossVectors(axis,right);
    band(n,(i,k)=>{
      const p=new T.Vector3(...(k?b:a)),t=i*tau/n;
      return p.addScaledVector(right,(k?h:r)*cos(t)).addScaledVector(up,(k?h:r)*sin(t)).toArray();
    },color);
  }
  function disc(x,y,z,w,h,paint){
    const a=put([x,y,z+.01],paint);
    for(let i=0;i<10;i++){
      const dx=w*cos(i*tau/10);
      put([x+dx,y+h*sin(i*tau/10),z-Math.sign(x)*dx*.27],paint);
      index.push(a,a+i+1,a+(i+1)%10+1);
    }
  }
  function head(y,skin,hue,kind){
    joint([0,y,0],.11);
    profile(skins[skin],[[y-.215,0,0],[y-.134,.167,.159,.022],[y-.017,.199,.194],
      [y+.092,.188,.181],[y+.163,.12,.124]],10);
    const cap=kind==='swim',hat=kind==='hat';
    const crown=cap?hue:hair[skin];
    profile(crown,[[y-.099,.17,.116,-.09],[y+.047,.208,.19,-.024],
      [y+.127,.203,.201],[y+.205,.145,.148],[y+.233,0,0]],10);
    if(hat){
      profile(straw,[[y+.072,.326,.33],[y+.101,.325,.328],
        [y+.143,.215,.219],[y+.249,.17,.178],[y+.279,0,0]],12);
      profile(hue,[[y+.137,.22,.223],[y+.185,.206,.208]],12);
    }else if(kind==='catch'||kind==='float'){
      profile(crown,[[y+.121,.085,.064,-.134],[y+.219,.119,.121,-.156],[y+.308,0,0,-.147]],7);
    }else if(cap){
      profile(white,[[y+.103,.211,.2],[y+.132,.206,.202]],10);
    }
    for(const side of [-1,1]){
      const x=.09*side;
      disc(x,y,.19,.092,.061,cap?white:navy);
      disc(x,y,.196,.074,.048,0x10516b);
      disc(x-.019,y+.017,.21,.024,.01,sky);
      limb(navy,[side*.165,y,.156],[side*.201,y+.008,-.068],.014,.019,4);
      limb(0x883d2e,[0,y-.102,.198],[side*.042,y-.091,.184],.008,.006,4);
    }
    limb(navy,[-.021,y+.006,.197],[.021,y+.006,.197],.012,.012,4);
  }
  function ring(y,color){
    joint([0,y,0],0);
    const path=(t,r)=>[(.509+.142*cos(r))*sin(t),y+.144*sin(r),(.481+.142*cos(r))*cos(t)];
    for(let j=0;j<20;j++)band(7,(i,k)=>path((j+k)*tau/20,i*tau/7),j%5===0?white:color);
  }
  function ball(y){
    lift=2;
    joint([0,0,0],0);
    // Radial beach-ball panels, with the pole facing the beach.
    for(let j=0;j<8;j++){
      const start=pos.length/3;
      for(let i=0;i<=7;i++)for(const k of [0,1]){
        const a=(j+k)*PI/4+.34,b=PI*i/7;
        put([.212*sin(a)*sin(b),y+.212*cos(a)*sin(b),.488+.212*cos(b)],
          [red,white,0x1974bc,white,straw,white,0x12bbb5,white][j]);
      }
      for(let i=0;i<7;i++){
        const a=start+2*i;
        if(i>0)index.push(a,a+1,a+3);
        if(i<6)index.push(a,a+3,a+2);
      }
    }
  }
  function wake(radius){
    const y=SEA-oy+.073;
    lift=-1;
    joint([0,0,0],0);
    for(let j=0;j<3;j++){
      const begin=j*2.09+phase;
      for(let i=0;i<6;i++){
        const a=begin+i*.21,b=a+.21,w=t=>radius+.038*cos(t*6);
        const p=(t,d)=>[(w(t)+d)*sin(t),y,(w(t)+d)*.84*cos(t)];
        const h=i===0||i===5?.013:.039;
        const k=put(p(a,0),0x76dee1);
        put(p(b,0),0xadf5e6);put(p(b,h),white);put(p(a,h),0xa5ffff);
        index.push(k,k+1,k+2,k,k+2,k+3);
      }
    }
  }

  for(const [i,[z,d,heading,kind,hue,skin]] of visitors.entries()){
    const swim=kind==='swim',floating=kind==='float',afloat=swim||floating;
    const holding=kind==='throw',catching=kind==='catch';
    ox=place(visitors[i]).x;oz=z;
    contacts.push({x:ox,z,r:floating?.615:swim?.42:.235});
    // The origin sits at shoulder height. Waders stand on the submerged
    // slope. Floating bathers settle much lower, independently of depth.
    oy=swim?SEA+.061:floating?SEA+.369:pollencaSand(ox,z)+1.315;
    const yaw=heading+(holding||catching?bearing:0);
    c=cos(yaw);s=sin(yaw);phase=i*2.37;lift=afloat?1:0;
    if(holding||catching){
      const center=new T.Vector3(...world([0,.18,.488]));
      pass.addScaledVector(center,holding?-1:1);
    }
    joint([0,0,0],0);
    const flesh=skins[skin];
    if(!afloat){
      for(const sign of [-1,1]){
        const hip=[sign*.126,-.562,.016],knee=[sign*.138,-.878,.04],foot=[sign*.173,-1.354,-.049];
        limb(flesh,knee,foot,.084,.065);
        limb(flesh,hip,knee,.087,.079);
        limb(navy,hip,[sign*.129,-.703,.026],.11,.119);
      }
      profile(navy,[[-.607,.249,.16],[-.42,.203,.135]]);
    }
    profile(hue,[[-.456,.218,.151],[-.361,.209,.15],[-.1,.244,.161],
      [.019,.239,.141],[.08,.104,.087],[.083,0,0]],10);
    profile(white,[[-.194,.239,.16],[-.148,.245,.164]],10);
    profile(flesh,[[.032,.095,.08],[.193,.088,.09]]);
    for(const side of [-1,1]){
      const shoulder=[side*.19,0,0];
      const elbow=swim?[side*.491,-.015,.089]:floating?[side*.36,-.197,.147]:
        holding||catching?[side*.342,-.039,.237]:[side*.333,-.24,.041];
      const hand=swim?[side*.533,.008,.411]:floating?[side*.312,-.19,.396]:
        holding||catching?[side*.178,.116,.409]:
        side===1?[.356,-.097,.33]:[-.321,-.49,.212];
      if(holding||catching)lift=holding?3:4;
      joint(shoulder,side*(swim?.66:floating?.075:.19));
      limb(flesh,shoulder,elbow,.079,.068);
      limb(hue,shoulder,shoulder.map((v,k)=>v+(elbow[k]-v)*.63),.097,.089);
      limb(flesh,elbow.map((p,k)=>p+.12*(p-hand[k])),hand,.071,.055);
      limb(flesh,hand,hand.map((p,k)=>p+(hand[k]-elbow[k])*.226),.067,.024);
    }
    lift=afloat?1:0;
    head(.304,skin,hue,kind);
    if(floating)ring(-.241,hue);
    if(holding)ball(.18);
    wake(floating?.824:swim?.64:.459);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('joint',new T.Float32BufferAttribute(joints,4));
  g.setAttribute('tide',new T.Float32BufferAttribute(motion,2));
  g.setAttribute('color',new T.Uint8BufferAttribute(rgb.map(v=>Math.min(255,Math.round(255*v))),3,true));
  g.setIndex(index);
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,flatShading:true});
  mat.customProgramCacheKey=()=>'pollenca-bathers-v1';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.skogTime=u.skogTime;
    shader.uniforms.ballPath={value:pass};
    shader.vertexShader='attribute vec4 joint; attribute vec2 tide; uniform vec3 ballPath; uniform float skogTime;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float t=skogTime*1.91+tide.x;
        vec2 arm=position.xz-joint.xz;
        if(tide.y<0.)transformed.xz+=arm*.14*sin(t);
        else if(tide.y<1.5){
          float a=joint.w*sin(t);
          float c=cos(a),s=sin(a);
          transformed.xz=joint.xz+mat2(c,s,-s,c)*arm;
          transformed.y+=.048*tide.y*sin(t*.83);
        }else{
          // One 0.92 second flight in either direction. The material follows
          // the same shoulder rotation as both hands before each release.
          float cycle=2.1-abs(mod(skogTime,4.2)-2.1);
          float f=clamp((cycle-.59)/.92,0.,1.);
          bool ball=tide.y<2.5;
          bool other=ball?f>.5:tide.y>3.5;
          float age=other?2.1-cycle:cycle;
          float pitch=-.72*(1.-smoothstep(0.,.59,age));
          if(!ball)pitch+=.53*smoothstep(.59,.97,age)-.32*smoothstep(1.29,2.1,age);
          vec2 dir=normalize(ballPath.xz);
          vec3 shoulder=joint.xyz;
          if(ball){
            transformed+=ballPath*f;
            transformed.y+=4.905*.92*.92*f*(1.-f);
            if(other)shoulder+=ballPath+vec3(dir.x,0.,dir.y)*.976;
          }
          if(other)dir=-dir;
          vec2 yz=vec2(transformed.y-shoulder.y,dot(transformed.xz-shoulder.xz,dir));
          float a=cos(pitch),b=sin(pitch);
          vec2 delta=mat2(a,-b,b,a)*yz-yz;
          transformed.y+=delta.x;
          transformed.xz+=dir*delta.y;
        }
      `);
  };
  const mesh=new T.Mesh(g,mat);
  mesh.name='pollenca-banyistes';
  kit.distant(mesh,144);
  g.boundingSphere.radius+=1.5;
}
