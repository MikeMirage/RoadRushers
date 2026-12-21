import * as T from 'three';

// Inland counter-slope behind the roofs. The long, tilted limestone beds
// run along the ridge. The lower benches stay wooded down to the town.
const sections=[
  [-260,0],[-194,34],[-158,61],[-125,53],[-92,78],[-71,71],[-60,86],
  [-26,63],[9,58],[29,49],[63,67],[78,72],[97,55],[110,52],[124,35],
  [135,41],[157,39],[178,56],[193,69],[205,67],[220,80],[254,74],
  [275,86],[294,71],[313,77],[321,68],[344,41],[355,30],[376,0]
];
const lerp=(a,b,t)=>a+(b-a)*t;
const soft=T.MathUtils.smoothstep;

export function portSerra(kit,street){
  let seed=65733;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const profile=[[-.06,0],[0,.01],[.07,.06],[.15,.11],[.21,.23],[.29,.22],
    [.41,.34],[.48,.32],[.55,.49],[.62,.52],[.68,.61],[.74,.6],[.77,.75],
    [.86,.82],[.9,.86],[.941,.884],[.963,.981],[1,1],[1.11,.78],[1.43,.37],[1.65,.16],[1.89,0]];
  const pos=[],colors=[],index=[],tint=new T.Color();
  const foliage=new T.Color(0x2b5742),scrub=new T.Color(0x778353);
  const calcite=new T.Color(0xb99887),aerial=new T.Color(0x908db7);
  const cols=profile.length,last=(sections.length-1)*5;
  for(let i=0;i<=last;i++){
    const k=Math.floor(i/5),a=sections[k],b=sections[k+1]??a,t=i%5/5;
    const h=lerp(a[1],b[1],t),m=lerp(a[0],b[0],t);
    const crest=257+37*Math.cos(m*.024)+23*Math.sin(m*.047);
    const base=25+29*soft(m,197,239)+32*soft(-m,-4,105);
    for(let j=0;j<cols;j++){
      const [u,v]=profile[j];
      const x=lerp(base,crest,u)+(.5-rand())*4.4;
      const z=m+Math.min(b[0]-a[0],15)*(.5-rand())*.144;
      const rock=.36+.44*Math.sin(.085*m+x*.146)+.73*rand();
      const y=j===0||j===cols-1||!i||i===last?-4:
        h*v*(.955+.09*rand())+.047+(rand()-.35)*(.4+3.8*v);
      const l=pos.length/3;
      pos.push(x,y,z);
      const cliff=soft(u,.45,.81)*soft(rock,.05,.98);
      tint.copy(foliage).lerp(scrub,rand()*.91).lerp(calcite,cliff)
        .lerp(aerial,soft(u,.032,1.03)*.55).multiplyScalar(.83+.32*rand());
      colors.push(tint.r,tint.g,tint.b);
      // +X advances along the row, +Z along the length of the ridge.
      if(i&&j)index.push(l-cols-1,l-1,l,l,l-cols,l-cols-1);
      if(i%2&&j>0&&j<10&&h>15&&rand()<.55){
        const d=2.81+8.76*rand();
        street.place('leaf',{x,y:y+.11,z},d*1.16,d*.86,d,rand()<.48?0x4e6a35:0x334e39);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(index);
  g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,flatShading:true}));
  mesh.name='pollenca-serra';
  kit.distant(mesh,357);
}
