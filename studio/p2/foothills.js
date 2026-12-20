import * as T from 'three'

// Modelled in metres. Angles sweep from the loading door towards the tool island.
// All scenery shares one static draw. Two vertex palettes bake the soft skylight,
// sun-facing slopes, contact shadows and the lit windows of the hillside village.
export function buildValley(parent){
  let seed=6215
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const {sin,cos,PI}=Math, tau=2*PI
  const pos=[],day=[],night=[],colors=new Map()
  function rgb(color){
    if(!colors.has(color))colors.set(color,new T.Color(color).toArray())
    return colors.get(color)
  }
  function vertex(p,sun,moon,value=1){
    pos.push(...p)
    const a=rgb(sun),b=rgb(moon)
    day.push(a[0]*value,a[1]*value,a[2]*value)
    night.push(b[0]*value,b[1]*value,b[2]*value)
  }
  function tri(a,b,c,d,n,ga=1,gb=ga,gc=ga){
    vertex(a,d,n,ga);vertex(b,d,n,gb);vertex(c,d,n,gc)
  }
  function quad(a,b,c,d,sun,moon,g=1,k=g){
    tri(a,b,c,sun,moon,g,g,k);tri(a,c,d,sun,moon,g,k,k)
  }
  function box(x,y,z,w,h,l,d,n){
    const p=(a,b,c)=>[x+a*w*.5,y+b*h*.5,z+c*l*.5]
    for(const side of [-1,1]){
      quad(p(-1,-1,side),p(1,-1,side),p(1,1,side),p(-1,1,side),d,n,side>0?.58:.93,side>0?.78:1.03)
      quad(p(side,-1,1),p(side,-1,-1),p(side,1,-1),p(side,1,1),d,n,side>0?.64:1,side>0?.82:1.1)
    }
    quad(p(-1,1,-1),p(1,1,-1),p(1,1,1),p(-1,1,1),d,n,1.24)
  }
  const ring=(angle,r,y)=>[-r*sin(angle),y,-r*cos(angle)]
  const ridge=(a,i)=>[.05,2.4,5.2,8.2][i]+[1,1.7,2.7,4.9][i]*(
    .55*sin(a*6+i)+.41*sin(a*11+1.7*i)+.18*cos(a*23+i)+.078*sin(a*53)+.04*cos(a*127))
    -[.98,1.64,2.81,4.65][i]*Math.exp(-Math.pow((a-.51)*6,2))
  const radii=[25,34,47,63]
  for(const [i,[d,n]] of [['#769b71','#172951'],['#8bb7a2','#273968'],['#aec4be','#565588'],['#e8d5c2','#866698']].entries()){
    function pt(j,top){
      const a=j*tau/268
      return ring(a,radii[i]+.78*sin(13*a)-(!top?5:0),top?ridge(a,i):-8)
    }
    for(let j=0;j<268;j++){
      const a=pt(j,true),b=pt(j+1,true)
      const f=1+Math.min(.09,(a[1]-b[1])*.085)
      quad(pt(j,false),pt(j+1,false),b,a,d,n,.61,f)
      if(i>1&&a[1]>5.8){
        const p=pt(j,false),q=pt(j+1,false)
        p[1]=a[1]-.23-rand()*1.1;q[1]=b[1]-.2-rand()*.95
        p[0]*=1.066;p[2]*=1.066;q[0]*=1.066;q[2]*=1.066
        quad(p,q,b,a,'#fff2cd','#9fa2d2',.84,.99)
      }
    }
  }
  // The village sits behind the rail, well below the foreground evergreens.
  for(let j=0;j<64;j++){
    const a=.56+sin(j*9.8)*.43+rand()*.105
    const [x,,z]=ring(a,24+rand()*1.6,0),y=ridge(a,0)+.13+rand()*.49
    const w=.51+rand()*.82
    box(x,y-.7,z,w,1.39,.72,'#f4cc92','#242a47')
    box(x,y,z,w+.13,.11,.88,'#b06954','#242039')
    for(let k=-1;k<=1;k++)if(rand()>.31)box(x+k*w*.281,y-.19,z+.373,.13,.122,.016,'#85645a',k>0?'#ffae58':'#ffe9aa')
  }
  // Forecourt, gravel shoulder, fall-away ground under the valley.
  quad([-65,-8,-65],[65,-8,-65],[65,-8,65],[-65,-8,65],'#568677','#14254a')
  for(let i=0;i<4;i++){
    const p=(x,y,z)=>[x*cos(i*PI/2)+z*sin(i*PI/2),y,z*cos(i*PI/2)-x*sin(i*PI/2)]
    const top=(x,k)=>i===0&&x>=-9&&x<=3?-.115:-.2+.11*cos(x*1.04+k)+.24*sin(x*.43-k)
    for(let j=-21;j<21;j++){
      const a=j,b=j+1
      const edge=(x,k)=>p(x,top(x,k)+(k===2?-4:0),[-10.16,-16.5,-23][k])
      for(let k=0;k<2;k++)quad(edge(a,k),edge(b,k),edge(b,k+1),edge(a,k+1),'#aabd63','#213251',k?.85:.62,k?.34:1.22)
    }
  }
  // Paved apron is an extension of the floor. A threshold grate and joints
  // provide near-field parallax before the eye reaches the distant hills.
  box(-3,-.34,-13.35,11.7,.606,6.85,'#e2c29d','#314575')
  for(let k=0;k<6;k++)box(-8+k*2,-.035,-13.34,.024,.014,6.7,'#b69980','#28355b')
  for(const z of [-10.22,-13.36,-15.7])box(-3,-.032,z,11.43,.012,.042,'#ae8770','#19284a')
  box(-3,-.023,-10.38,10.42,.014,.18,'#665967','#242638')
  for(let j=0;j<86;j++)box(-8.1+j*.12,-.012,-10.38,.034,.008,.18,'#af9f92','#667297')
  for(let j=0;j<9;j++){
    const x=-9+j*1.5
    box(x,.36,-16.14,.136,.982,.161,'#96513b','#5a4461')
    box(x,.81,-16.14,.138,.114,.166,'#fff2ca','#ffc066')
    if(j!==8)for(const y of [.26,.61]){
      box(x+.75,y,-16.17,1.52,.087,.124,'#ab6839','#464871')
      const a=x+y*.43,b=-16.14+y*1.76
      quad([a,-.036,b],[a+1.5,-.036,b],[a+1.5,-.036,b+.085],[a,-.036,b+.085],'#c09f92','#324170')
    }
    quad([x-.064,-.035,-16.17],[x+.064,-.035,-16.17],[x+.45,-.035,-14.78],[x+.33,-.035,-14.78],'#af9795','#29385d')
  }
  // Conifers are built from overlapping, scalloped whorls. The lower rim
  // darkens the layer underneath. A lit upper arc keeps the crown readable.
  function pine(x,y,z,h,near){
    const far=!near,steps=near?15:7,tiers=near?8:5,phase=rand()*tau
    const d=far?'#53826b':['#246953','#407b50','#23645a','#3f7745'][Math.floor(rand()*4)]
    const n=far?'#10214c':'#0b2041'
    if(near)box(x,y+.22*h,z,h*.034,h*.51,h*.039,'#9e6450','#352841')
    const lean=(rand()-.5)*.083*h
    for(let i=0;i<tiers;i++){
      const f=i/tiers,base=.136+.76*f,top=Math.min(1,base+(near?.333:.5)*(1-.34*f))
      const width=h*(.186-.131*f)*(.91+rand()*.19)
      const rim=[],shade=[]
      for(let j=0;j<steps;j++){
        const a=j*tau/steps+phase+i*2.63,l=width*(.86+rand()*.23)
        const u=cos(a),v=sin(a)
        rim.push([x+u*l+lean*f,y+(base+rand()*.06)*h,z+v*l])
        shade.push(.72+.61*Math.max(0,-.5*u-.85*v)+rand()*.17)
      }
      const crown=[x+lean*(f+.09),y+top*h,z]
      for(let j=0;j<steps;j++){
        const k=(j+1)%steps
        tri(rim[j],rim[k],crown,d,n,shade[j]*(.62+f*.47),shade[k]*(.62+f*.47),1.17+1.5*f)
        if(near){
          const a=rim[j],b=rim[k]
          const tip=[(a[0]+b[0])*.56-(x+lean*f)*.12,Math.min(a[1],b[1])-.034*h,(a[2]+b[2])*.56-z*.12]
          tri(a,b,tip,d,n,shade[j]*.66,shade[k]*.74,.48)
        }
      }
    }
  }
  for(let j=0;j<154;j++){
    const a=tau*j/154, [x,,z]=ring(a,22+rand()*2,0)
    pine(x,-4.3,z,4.05+rand()*2.97,false)
  }
  for(const [x,z,h] of [[-10,-12.7,6.9],[-11.3,-15.6,8.6],[-9.75,-16.6,4.2],[2.2,-12.8,5],[1.35,-15,4],[3.9,-15.4,6.4],[-12.88,-8,7.3],[-12.2,-3,4.28],[-13,1,6.6],[-11.8,5.1,5.2],[13,-5.4,6.5],[15,-8,7.7]])pine(x,-.22,z,h,true)
  for(let j=0;j<39;j++){
    const a=tau*(j+rand()*.53)/39
    const r=(11.9+rand()*3.84)/Math.max(Math.abs(sin(a)),Math.abs(cos(a)))
    const [x,,z]=ring(a,r,0)
    if(z< -9&&x> -9.6&&x<2.4)continue
    pine(x,-.51,z,3.15+rand()*5.5,true)
  }
  for(let j=0;j<620;j++){
    const x=rand()*14-10,z=-16.5+rand()*.62
    const h=.103+rand()*.238+.108*sin(x*3.7)
    tri([x-.12,-.09,z],[x+.1,-.09,z],[x+.18*rand(),h,z],j%4?'#97aa49':'#f0bd58','#314351',.46,.56,1.86)
  }
  // Low shrubs around the entrance catch the same amber light as the pad.
  for(const side of [-1,1])for(let j=0;j<260;j++){
    const x=-3+side*(5.6+rand()*.88),z=-10.45-rand()*5.35
    const y=.07+rand()**2*.48
    tri([x-.14,-.17,z],[x+.14,-.17,z],[x+side*.23,y,z+.054],
      j%7?'#90af49':'#ffae2a','#243769',.23,.38,1.26)
  }
  const geo=new T.BufferGeometry()
  for(const [key,arr] of [['position',pos],['day',day],['night',night]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,3))
  const dusk={value:0}
  const land=new T.Mesh(geo,new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{dusk},
    vertexShader:`
      attribute vec3 day,night;varying vec3 tint;uniform float dusk;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        float haze=smoothstep(13.,64.,length(p.xyz));
        tint=mix(mix(day,night,dusk),mix(vec3(1.,.85,.64),vec3(.3,.34,.72),dusk),haze*mix(.64,.28,dusk));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
      }`
  }))
  land.name='Puerto · Bosque y mirador';parent.add(land)
  const sky=new T.Mesh(new T.SphereGeometry(78,40,24),new T.ShaderMaterial({
    side:T.BackSide,uniforms:{dusk},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;uniform float dusk;
      float hash(vec2 x){return fract(52.982*fract(dot(x,vec2(.06711,.00584))));}
      void main(){
        vec3 v=normalize(ray);
        float h=smoothstep(-.035,.51,v.y);
        vec3 sky=mix(vec3(1.,.78,.497),vec3(.224,.621,.975),h);
        vec3 blue=mix(vec3(.303,.103,.296),vec3(.014,.038,.176),smoothstep(-.021,.238,v.y));
        blue=mix(blue,vec3(.003,.007,.052),smoothstep(.17,.65,v.y));
        vec2 p=vec2(atan(v.x,v.z),v.y)*155.;
        float s=hash(floor(p));
        blue+=step(.986,s)*(1.-smoothstep(.03,.49,length(fract(p)-.5)))*smoothstep(.045,.23,v.y)*.55;
        float a=length(v-normalize(vec3(-.451,.082,-1.)));
        sky+=vec3(1.,.87,.59)*(.64*exp(-a*6.5)+1.6*exp(-a*31.));
        blue+=vec3(.32,.61,1.)*(.70*exp(-a*21.)+1.25*(1.-smoothstep(.023,.024,a)));
        gl_FragColor=vec4(mix(sky,blue,dusk),1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.name='Puerto · Cielo';sky.frustumCulled=false;parent.add(sky)
  return {night(on){dusk.value=on?1:0},dispose(){land.material.dispose();sky.material.dispose()}}
}
