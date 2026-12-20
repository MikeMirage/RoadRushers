import * as T from 'three';
import {swash} from './iceland-stage.js';
import {attachWater,poolShape,poolLight,poolUniforms} from './forest-water.js';
import {mallorcaContactHeight} from './mallorca-stage.js';
import {forestGround,forestSection,basin} from './sweden-stage.js';
import {smoothStep} from './rally-stage.js';
import {DECK_TOP} from './sahara-bridge.js';

// A small, mipmapped grain map. Use independent frequencies for rolled
// aggregate, gravel, striations, moss and the scalloped edge of the asphalt.
function grain(){
  const n=256,data=new Uint8Array(n*n*4);
  let seed=7823;
  for(let i=0;i<data.length;i++)data[i]=(seed=Math.imul(seed,1664525)+1013904223|0)>>>24;
  const map=new T.DataTexture(data,n,n);
  map.magFilter=T.LinearFilter;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.minFilter=T.LinearMipMapLinearFilter;map.anisotropy=4;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

const vary=`
varying vec4 vLanes;
varying vec4 vBed;
varying vec3 vSkog;
`;
function forestMaterial(u,roadPaint,map,wet){
  const mat=new T.MeshLambertMaterial();
  mat.addEventListener('dispose',()=>map.dispose());
  mat.customProgramCacheKey=()=>roadPaint?.id??'skog-ground-v1';
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u,{skogGrain:{value:map}});
    const terrainVary=vary+(roadPaint?.vary??'');
    s.vertexShader=terrainVary+(roadPaint?.attributes??'')+'attribute vec4 lanes,bed;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vLanes=lanes; vBed=bed; vSkog=position;
      ${roadPaint?.vertex??''}
    `);
    s.fragmentShader=terrainVary+`
      uniform sampler2D skogGrain;
      ${wet?poolUniforms:''}
      uniform float skogWet,skogRain,skogTime,skogYard;
      ${roadPaint?.fragment??''}
      vec4 grit(vec2 p){return texture2D(skogGrain,p/256.)-.5;}
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float x=vLanes.x,m=vLanes.y,w=vLanes.z;
      float alt=vLanes.w;
      float a=abs(x)-w,b=abs(x-alt)-vBed.x;
      float other=smoothstep(-1.9,1.9,a-b+grit(vSkog.xz*.7).g*1.7)*smoothstep(0.,5.,abs(alt));
      float dx=x-other*alt;
      vec2 metres=vec2(dx,m);
      vec4 fine=grit(vSkog.xz*43.),chip=grit(vSkog.xz*9.7);
      vec4 mid=grit(vSkog.xz*1.67),large=grit(vSkog.xz*.34);
      vec4 bands=grit(metres*vec2(11.,.31));
      float e=min(a,b)+.54*mid.x+.24*chip.y+.78*large.y;
      float wood=smoothstep(.34,.66,vBed.w)*(1.-smoothstep(-.07,.14,a));
      float loose=mix(vBed.y,vBed.z,other);
      loose=clamp(loose+.69*large.r*loose*(1.-loose)+.14*mid.r,0.,1.);
      float mud=smoothstep(.48,.92,loose);
      float gritRoad=smoothstep(.05,.45,loose);
      float verge=smoothstep(-.08,.71,e+fine.x*.17);
      float grass=smoothstep(.32,1.74,e+large.y*.89+chip.x*.39);
      float openSky=smoothstep(-.75,-.15,vBed.w);
      float mist=skogWet*(1.-grass)*openSky;
      float rut=abs(abs(dx+.24*sin(.146*m)+.33*large.x)-1.03);
      float polish=1.-smoothstep(.06,.46,rut+.09*bands.z);
      float marks=(.98+.18*large.z+.12*mid.z+.41*fine.r+.24*chip.x+.095*bands.y);
      vec3 asphalt=vec3(.11,.108,.112)*marks;
      asphalt*=1.-.155*polish+.14*smoothstep(-1.,.1,e);
      vec3 gravel=vec3(.275,.172,.095)*(.95+.44*chip.g+.84*fine.g+.24*mid.g);
      vec3 earth=mix(vec3(.45,.186,.073),vec3(.273,.103,.051),smoothstep(-1.6,.6,e)+.19*large.y);
      earth*=.94+.22*large.x+.08*mid.r+.09*fine.y+.19*bands.x-.24*polish;
      vec3 road=mix(asphalt,mix(gravel,earth,mud),gritRoad);
      road=mix(road,gravel*mix(.76,1.09,smoothstep(-.7,1.,e)),verge*(1.-.47*mud));
      // No kerb mesh. The same lit surface grades through crushed stone,
      // damp soil and patches of undergrowth with no vertical lip.
      vec3 moss=mix(vec3(.029,.064,.031),vec3(.163,.235,.057),
        clamp(.54+.81*large.x+.39*mid.z+.28*chip.w-.022*max(0.,e-3.),0.,1.));
      // Filter the join over its pixel footprint as planks recede.
      float panel=m*2.53,plank=floor(panel);
      float joint=abs(fract(panel)-.5);
      float px=max(.006,fwidth(panel)*.5);
      float seam=clamp((min(joint+px,.038)-max(joint-px,-.038))/(2.*px),0.,1.);
      seam=mix(seam,.076,smoothstep(.21,.54,px));
      float figure=grit(vec2(x*.63,plank*12.14)).r;
      float grain=sin(164.*m+3.2*figure+sin(x*1.7))*.026*(1.-smoothstep(.021,.075,px));
      vec3 timber=vec3(.55,.25,.085)*(.99+.13*cos(plank*41.)+.24*figure+grain-.78*seam);
      float bolt=1.-smoothstep(.027,.062,length(vec2(abs(x)-w+.36,(joint-.30)*.395)));
      timber*=1.-.8*bolt-.33*smoothstep(-.54,-.05,a);
      road=mix(road,timber,wood);
      vec3 bedColor=mix(road,moss,grass);
      bedColor*=1.-.26*mist-.24*grass*smoothstep(2.,9.,e);
      // Surface depressions match basin() in the tyre solver.
      ${wet?poolShape:'float pool=0.;'}
      // Broken traces of meltwater on the outside boards.
      float thaw=wood*smoothstep(-.035,.052,.8*large.r+.41*mid.g+.11*chip.g+smoothstep(-1.7,-.14,a)-.83);
      pool=mix(pool,thaw*.73,wood);
      float stones=smoothstep(.28,.41,large.g+.34*mid.z)*smoothstep(.16,.31,chip.g);
      bedColor=mix(bedColor,vec3(.14,.14,.133)*(.85+chip.x),stones*gritRoad*(1.-grass));
      ${roadPaint?.paint??''}
      diffuseColor.rgb=bedColor;
    `).replace('#include <opaque_fragment>',`
      ${wet?poolLight:'float curve=pow(1.-clamp(normalize(cameraPosition-vSkog).y,0.,1.),3.);'}
      float yard=m-skogYard;
      if(abs(yard)<38.){
        float row=clamp(floor(yard/12.+.5),-1.,2.);
        vec2 lamp=vec2(x-6.5,yard-12.*row);
        float spill=exp(-.051*dot(lamp,lamp));
        outgoingLight+=vec3(.48,.185,.046)*spill*(.28+bedColor.r+.51*pool);
      }
      ${roadPaint?.light??''}
      #include <opaque_fragment>
    `);
  };
  return mat;
}

// The stage is over four kilometres long. Index only the nearby chords,
// so sampling the four contact patches of sixteen cars stays local.
function groundProbe(c,u){
  const cells=new Map(),s=c.samples,N=c.count,cell=x=>Math.floor(x/20);
  const key=(a,b)=>a*65536+b;
  for(let i=0;i<N;i+=6){
    const a=cell(s[i].x),b=cell(s[i].z);
    for(let j=a-2;j<=a+2;j++)for(let k=b-2;k<=b+2;k++){
      const id=key(j,k);
      if(!cells.has(id))cells.set(id,[]);
      cells.get(id).push(i);
    }
  }
  function sample(x,z,color,only=false){
    const chords=cells.get(key(cell(x),cell(z)));
    if(!chords)return only?0:{height:0,d:99};
    let best=Infinity,near=0;
    for(let j=0;j<chords.length;j++){
      const i=chords[j],p=s[i],d=(x-p.x)**2+(z-p.z)**2;
      if(d<best){best=d;near=i;}
    }
    let m=0,side=0;
    best=Infinity;
    for(let j=near-6;j<=near+6;j++){
      if(!c.closed&&(j<0||j>=N))continue;
      const i=(j+N)%N,a=s[i],b=s[i+1],dx=b.x-a.x,dz=b.z-a.z;
      const f=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
      const d=(x-a.x-f*dx)**2+(z-a.z-f*dz)**2;
      if(d<best){best=d;m=c.length*(i+f)/N;side=Math.sign((x-a.x)*dz-(z-a.z)*dx)*Math.sqrt(d);}
    }
    if(only&&c.config.mallorca&&c.layout)return mallorcaContactHeight(c,m,side);
    const section=forestSection(c,m),g=forestGround(section,side);
    const height=c.at(m/c.length,side).y+g.height;
    if(only)return height;
    const pool=!g.dry&&!g.sheltered&&!g.wood&&g.edge<0&&(!g.mallorca||u.skogWet.value>.07)?Math.max(0,basin(m,g.local,g.mud,u.skogWet.value)):0;
    const depth=g.iceland==='arenas'?Math.max(pool,swash(g,m,u.swashTime.value)):pool;
    if(g.beach>.5&&color)color.setRGB(.93,.58,.24);
    return {d:g.edge,height:g.wood?height-DECK_TOP:height,wood:g.wood,surface:g.beach>.5?'sand':g.edge>0?'gravel':g.surface,
      pool:depth>0,depth};
  }
  sample.contactHeight=(x,z)=>sample(x,z,null,true);
  sample.overChannel=(x,z)=>sample(x,z).height< -1.18;
  return sample;
}

const roadType=id=>id==='gravel'?.43:id==='asphalt'?0:1;
export function buildForestGround(c,root,u,roadPaint){
  const wet=c.config.mallorca!=='tramuntana'&&c.config.iceland!=='lava'&&(!c.config.japan||c.config.japan==='pass');
  const map=grain(),material=forestMaterial(u,roadPaint,map,wet),at=groundProbe(c,u);
  root.userData.rallyAt=at;
  const steps=Math.ceil(c.length/1.38);
  // The outer apron runs down into the valley, inside radii compress
  // progressively. There are no side faces or raised strip of asphalt.
  const outer=[0,3,5,5.34,6,7,8,9,10,12,14,17,20,23,26,29,33,39,48,57,67,78,90,105,135];
  const cols=outer.slice(1).reverse().map(n=>-n).concat(outer);
  // A point-to-point start and the run-out after the finish need support
  // beyond the timed gates, including under the grid and the finish camera.
  const extra=c.closed?0:42;
  for(let start=0;start<steps+extra;start+=80){
    const pos=[],lanes=[],bed=[],idx=[];
    const detail=roadPaint?.detail?[]:null;
    const end=Math.min(steps+extra,start+80);
    for(let i=start===0?-extra:start;i<=end;i++){
      const progress=i/steps,m=progress*c.length,p=c.at(progress),section=forestSection(c,m);
      if(i<0||i>steps){
        const d=(i<0?i:i-steps)*c.length/steps;
        p.x+=p.tangent.x*d;p.z+=p.tangent.z*d;
      }
      const angle=c.at(progress+2/c.length).heading-c.at(progress-2/c.length).heading;
      const k=Math.atan2(Math.sin(angle),Math.cos(angle))/4;
      const {half,fork,offset,lake,surface}=section;
      const before=roadType(c.surfaceAt((m-4)/c.length)),after=roadType(c.surfaceAt((m+4)/c.length));
      const primary=(before+after+2*roadType(surface))*.25;
      const secondary=roadType(fork?.surface||surface);
      const cap=Math.max(12,.88/Math.max(.001,Math.abs(k)));
      for(let j=0;j<cols.length;j++){
        const value=cols[j];
        const x=value*k>0&&Math.abs(value)>12?Math.sign(value)*(12+(cap-12)*Math.tanh((Math.abs(value)-12)/Math.max(.1,cap-12))):value;
        const g=forestGround(section,x);
        const far=smoothStep(31,130,Math.abs(value));
        const side=p.y+Math.tan(p.bank)*Math.max(-11,Math.min(11,x));
        let y=side+g.height+far*(7*Math.sin(.07*m+value)-side-6);
        // Sink distant skirts under a neighbouring bend. In a switchback
        // the outer apron of the upper road can cross the lower verge.
        if(g.edge>9){
          const near=at(p.x+p.normal.x*x,p.z+p.normal.z*x);
          if(near.d<25&&near.d<g.edge-1){
            const weight=smoothStep(1,9,g.edge-near.d)*(1-smoothStep(15,25,near.d));
            y-=Math.max(0,y-near.height+1.75)*weight;
          }
        }
        pos.push(p.x+p.normal.x*x,y,p.z+p.normal.z*x);
        lanes.push(x,m,half,offset);
        if(detail)roadPaint.detail(detail,section,x);
        const district=section.brasil?section.beach-section.village:section.district??section.village??secondary;
        bed.push(fork?.half??-2,primary,district,g.sheltered||section.dry?-1:lake>=0?1:0);
        if(i<end&&j+1<cols.length){
          const a=pos.length/3-1,b=a+cols.length;
          idx.push(a,b,a+1,b,b+1,a+1);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('lanes',new T.Float32BufferAttribute(lanes,4));
    g.setAttribute('bed',new T.Float32BufferAttribute(bed,4));
    if(detail)g.setAttribute('detail',new T.Float32BufferAttribute(detail,4));
    g.setIndex(idx);g.computeVertexNormals();
    const tile=new T.Mesh(g,material);
    tile.receiveShadow=true;tile.name=start===0?'rally-terrain':'skog-bed';root.add(tile);
  }
  return ()=>{if(wet)attachWater(c,root,u,material,map);};
}
