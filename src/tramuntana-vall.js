import * as T from 'three';

const {sin,cos}=Math;
const {lerp}=T.MathUtils;

// A mipmapped canopy for the slopes beyond the last houses. Lighting
// is baked into the tops and the lower edges of individual trees.
let crowns;
function forest(){
  let key=357;
  const random=()=>((key=Math.imul(key,1664525)+1013904223|0)>>>0)/4294967296;
  const img=new Uint8Array(65536).fill(62);
  for(let j=0;j<64;j++)for(let i=0;i<47;i++){
    const x=i*5.5+5*random(),y=j*4+5*random();
    const r=2.4+random()*2.57,h=r*(.84+.62*random());
    const albedo=.72+.28*random();
    for(let b=-7;b<=7;b++)for(let a=-5;a<=5;a++){
      const u=a/r,t=b/h;
      if(u*u+t*t>1+.14*random())continue;
      const p=(((Math.floor(y)-b)&255)<<8)+((Math.floor(x)+a)&255);
      const v=(123+52*t-41*u+31*random())*albedo;
      img[p]=Math.min(255,v);
    }
  }
  return img;
}

// Folded skyline behind Sóller. Each profile has a separate setback,
// escarpment and apron. The drawing distance is compressed in the vertex
// shader after applying the moving camera, as for the coastal headlands.
export function valleyRim(kit,m,map){
  const o=kit.c.at(m/kit.c.length);
  const points=[],shade=[],uv=[],type=[],idx=[];
  function fold(depth,profile,shadow,light,mist,seed,foothill=false){
    const base=new T.Color(shadow),sun=new T.Color(light),haze=new T.Color(mist);
    const rows=[1,.966,.87,.81,.686,.54,.31,.05,-.21];
    const len=rows.length;
    let n=0;
    for(let i=1;i<profile.length;i++){
      const a=profile[i-1],b=profile[i];
      const detail=Math.max(2,Math.ceil(Math.abs(a[0]-b[0])*74));
      for(let k=i===1?0:1;k<=detail;k++,n++){
        const t=k/detail,x=lerp(a[0],b[0],t),height=lerp(a[1],b[1],t);
        const u=x*53+seed;
        const ridge=depth*(1+.043*sin(.74*u)+.023*cos(1.7*u)+.003*sin(7.7*u));
        const slope=.58+.26*sin(.87*u)+.19*cos(1.7*u);
        const notch=.048*cos(.5*u)+.028*sin(1.06*u);
        const chip=.0017*cos(7.31*u)+.00148*sin(3.2*u);
        const head=height+chip+(foothill?.0042*sin(.84*u)+.0058*cos(1.47*u):0);
        for(const [j,r] of rows.entries()){
          const peak=1-r;
          const plate=j===2||j===4;
          const slopeLight=.18*cos(1.71*u+j*.31)+.11*sin(n*6.07-j);
          const chip=.036*cos(n*2.41+j*.91)+.019*sin(n-j*.87);
          const z=ridge-depth*(peak*.141+notch*(j===0?0:.33)+.004*sin(n*2.15+j*.74));
          const foot=foothill?-.18*peak+(depth>1400?.044:-.074):0;
          const y=j===rows.length-1?-depth*.43:head*ridge*(r+(j===0?0:chip)+.12*peak*sin(u*.47))+depth*foot;
          const dx=x*ridge+depth*(peak*.009+.001*cos(n*2.72+j*.79));
          const id=points.length/3;
          points.push(o.x+dx,o.y+y,o.z+z);
          const forestLight=.52+.19*sin(.34*u+j*.81)+.12*sin(u*1.81+j*.57)+.13*cos(2.7*u-j*.83);
          const c=base.clone().lerp(sun,T.MathUtils.clamp(foothill?forestLight:slope+slopeLight,0,1));
          c.lerp(haze,T.MathUtils.clamp(.075+.93*peak-.07*cos(.68*u),0,1));
          shade.push(c.r,c.g,c.b);
          uv.push(dx+.073*z,y);
          type.push(plate?.52+.31*sin(u*1.68):.07,Math.max(0,r),foothill?1:0);
          if(n&&j)idx.push(id-len-1,id-len,id,id-len-1,id,id-1);
        }
      }
    }
  }
  fold(4260,[[.77,.13],[.55,.22],[.34,.318],[.29,.306],[.24,.342],[.211,.339],[.14,.303],
    [.04,.258],[-.05,.264],[-.18,.245],[-.28,.215],[-.56,.249],[-.74,.12]],
    0x48739b,0x6d96b6,0xa8c6d5,3);
  fold(3790,[[.45,.13],[.36,.21],[.13,.25],[.053,.24],[.01,.249],[-.036,.294],
    [-.078,.279],[-.104,.274],[-.145,.25],[-.173,.263],[-.233,.241],[-.47,.167],[-.65,.08]],
    0x436f9b,0x4d7da5,0x91b0bf,11);
  fold(3250,[[.62,.09],[.48,.236],[.36,.282],[.26,.283],[.213,.313],[.163,.329],
    [.139,.323],[.108,.309],[.078,.311],[.054,.298],[.048,.268],[.021,.248],
    [.003,.2],[-.061,.154],[-.124,.113],[-.216,.073],[-.52,.03]],
    0x214b76,0x356293,0x89a8bc,18);
  fold(3050,[[.47,.06],[.23,.081],[.041,.09],[-.044,.113],[-.08,.138],[-.12,.161],
    [-.155,.208],[-.164,.238],[-.188,.269],[-.23,.272],[-.29,.267],[-.331,.275],
    [-.5,.209],[-.66,.13]],0x3e668b,0x4678a1,0x9bb7ca,6);
  fold(2760,[[.67,.13],[.53,.22],[.47,.306],[.344,.362],[.302,.346],[.274,.308],
    [.262,.267],[.226,.204],[.2,.191],[.138,.139],[.064,.11],[.033,.062],[-.09,.034],[-.28,-.11]],
    0x1e3955,0x2b516a,0x7f999c,4);
  fold(2520,[[.35,-.17],[.05,.031],[-.095,.093],[-.123,.124],[-.158,.184],[-.191,.21],
    [-.221,.236],[-.258,.247],[-.304,.221],[-.36,.22],[-.416,.204],[-.6,.152],[-.76,.05]],
    0x253b59,0x2e506d,0x829aa8,2);
  // From the high road the camera looks down into the valley. Layer two
  // nearer wooded spurs beneath the rock faces, following the descent.
  fold(1660,[[.8,.16],[.48,.14],[.34,.05],[.23,.013],[.17,.021],[.12,.014],[.07,-.003],
    [.03,.002],[-.06,.035],[-.14,.081],[-.21,.062],[-.31,.096],[-.45,.11],[-.8,.22]],
    0x4b697b,0x527784,0x87999d,16,true);
  fold(1190,[[.76,.15],[.42,.08],[.26,.044],[.15,.023],[.08,.005],[0,-.043],[-.07,-.068],
    [-.11,-.062],[-.17,-.036],[-.25,.001],[-.42,.068],[-.77,.24]],0x3c555a,0x5f7774,0x70827d,22,true);

  const g=new T.BufferGeometry();
  for(const [name,data,n] of [['position',points,3],['color',shade,3],['uv',uv,2],['face',type,3]])
    g.setAttribute(name,new T.Float32BufferAttribute(data,n));
  g.setIndex(idx);
  const trees=new T.DataTexture(crowns??=forest(),256,256,T.RedFormat);
  trees.wrapS=trees.wrapT=T.RepeatWrapping;
  trees.minFilter=T.LinearMipmapLinearFilter;trees.magFilter=T.LinearFilter;
  trees.generateMipmaps=true;trees.needsUpdate=true;
  const mat=new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,uniforms:{grain:{value:map},bosc:{value:trees}},
    vertexShader:`
      attribute vec3 face;
      varying vec3 tint,crest;
      varying vec2 land;
      void main(){
        tint=color;
        land=uv;
        crest=face;
        vec3 q=position;
        q.y-=410.*face.z*smoothstep(1390.,1660.,cameraPosition.z);
        vec4 p=modelViewMatrix*vec4(q,1.);
        float d=length(p.xyz);
        p.xyz*=min(1.,(348.+136.*(1.-805./d))/d);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D grain,bosc;
      varying vec3 tint,crest;
      varying vec2 land;
      void main(){
        vec4 a=texture2D(grain,land*.00149);
        vec4 b=texture2D(grain,land*.0037);
        float crown=texture2D(bosc,land*mix(.00111,.00373,crest.z)+.002*a.ga).r;
        float rock=smoothstep(.37,.73,crest.x+.49*(a.g-.5)+.57*(b.b-.5));
        float plants=.22*(a.g-.5)+.33*(b.a-.5)+.84*(crown-.456);
        float shade=mix(plants,.37*(a.b-.5),rock);
        float rim=smoothstep(.52,.67,b.g+.32*(a.b-.5))*rock;
        vec3 c=tint*(1.+shade*(.33+.67*crest.y+.38*crest.z));
        c+=vec3(.068,.051,.028)*rim;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  mat.addEventListener('dispose',()=>trees.dispose());
  const hills=new T.Mesh(g,mat);
  hills.name='tramuntana-crestats-de-soller';
  hills.frustumCulled=false;
  kit.root.add(hills);
  return hills;
}
