import * as T from 'three';

// A single, mipmapped outcrop texture in metre coordinates. Bed planes
// follow the dip of this headland. Thin open joints cut across the beds,
// tapering to a hairline at the ends instead of tiling a repeated band.
const scale=6,width=128*scale,height=96*scale;
let cached;
function strata(){
  const pixels=new Uint8Array(width*height*4).fill(255);
  let state=1601;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  function layer(hex,pts){
    const p=pts.map(([x,y])=>[(x+18)*scale,(y+8)*scale]);
    const lo=Math.max(0,Math.floor(Math.min(...p.map(v=>v[1]))));
    const hi=Math.min(height,Math.ceil(Math.max(...p.map(v=>v[1]))));
    const r=hex>>16,g=hex>>8&255,b=hex&255;
    for(let y=lo;y<hi;y++){
      const cross=[];
      for(let a=p.at(-1),i=0;i<p.length;i++){
        const z=p[i],q=y+.5;
        if((a[1]>q)!==(z[1]>q))cross.push(a[0]+(q-a[1])*(z[0]-a[0])/(z[1]-a[1]));
        a=z;
      }
      cross.sort((a,b)=>a-b);
      for(let i=1;i<cross.length;i+=2){
        const a=Math.max(0,Math.round(cross[i-1])),z=Math.min(width,Math.round(cross[i]));
        for(let j=a;j<z;j++){
          const k=(y*width+j)*4;
          pixels[k]=r;pixels[k+1]=g;pixels[k+2]=b;
        }
      }
    }
  }
  const pale=0xf8f4ed,tan=0xcda982,umber=0x8d7761,cool=0x69717c,dark=0x413a37;
  layer(0xcfb396,[[-17,-6],[2,4],[24,12],[39,16],[48,21],[65,23],[86,36],[106,49],[103,-6]]);
  layer(0xe8d1b4,[[-10,10],[10,23],[21,25],[42,39],[51,45],[70,53],[87,66],[97,78],[87,40],[56,30],[22,10]]);
  layer(pale,[[4,19],[24,27],[37,36],[54,45],[69,51],[82,64],[93,62],[89,39],[60,31],[35,18],[16,10]]);
  layer(0xf8e7ce,[[0,-4],[27,12],[57,32],[75,32],[87,39],[94,38],[90,24],[83,22],[54,9],[28,-4]]);
  layer(0xddc09e,[[18,35],[41,50],[60,56],[82,66],[82,60],[56,54],[31,42]]);
  layer(0xfffaf5,[[24,39],[41,48],[58,54],[72,57],[83,64],[66,53],[42,47]]);
  layer(0xf4ead8,[[34,-6],[52,14],[65,15],[88,27],[93,19],[56,4],[49,-6]]);
  layer(0xbba48c,[[52,-3],[66,6],[84,14],[93,19],[98,16],[95,4],[75,-5]]);
  layer(0xb29270,[[64,18],[68,22],[82,26],[88,33],[94,31],[84,26],[78,22]]);
  layer(0xcbb599,[[24,27],[28,28],[38,36],[45,36],[35,34],[25,24],[14,18]]);
  layer(0xd8cab7,[[9,35],[17,31],[26,34],[27,40],[15,41]]);
  layer(0x998672,[[-15,18],[1,24],[11,30],[23,32],[17,26],[12,24],[9,8],[6,3],[-5,2]]);
  layer(0xcaa57b,[[15,39],[19,41],[17,38],[10,35],[11,31],[2,21],[-5,22]]);
  // Slabs left in shadow by the rim and by the sea notch.
  layer(cool,[[16,39],[26,47],[27,41],[25,39],[29,26],[23,36]]);
  layer(0x484144,[[26,45],[27.1,42],[26.6,39],[29.2,25],[26,34],[25,39]]);
  layer(cool,[[46,60],[49,68],[49,52],[46,42],[47,56]]);
  layer(0x82736a,[[75,68],[80,70],[77,59],[76,47],[77,38],[75,50]]);
  layer(0xd8c4ad,[[71,55],[74,64],[73,41],[76,27],[71,39]]);
  layer(0x97897b,[[66,29],[71,31],[69,21],[73,15],[65,20],[61,22]]);
  layer(cool,[[55,14],[59,15],[70,-2],[63,-4],[58,11]]);
  layer(0x575760,[[58,13],[61,10],[67,-1],[65,-5]]);
  layer(0x646366,[[46,15],[52,20],[44,13],[36,4],[39,2]]);
  layer(0x635c55,[[92,21],[94,35],[102,26],[99,2],[98,10]]);
  layer(0x514945,[[30,5],[38,10],[41,9],[35,4],[33,-3],[24,-6]]);
  // Draw tapering lines. The same local frame is used on either side
  // of a fracture so its edge continues over several rock triangles.
  function trace(color,w,...p){
    const offsets=p.map(([x,y],i)=>{
      const [a,b]=p[Math.max(0,i-1)],[c,d]=p[Math.min(p.length-1,i+1)];
      const f=w*(i&&i<p.length-1?.53+rand()*.34:.025)/Math.max(.01,Math.hypot(c-a,d-b));
      return [x+(b-d)*f,y+(c-a)*f];
    });
    layer(color,[...p,...offsets.reverse()]);
  }
  trace(dark,.71,[54,12],[57.5,11],[61,6],[68,-5]);
  trace(dark,.49,[48,36],[46,30],[47,22],[41,14],[33,6]);
  trace(dark,.61,[51,59],[49,51],[47,45],[48,41]);
  trace(umber,.77,[64,65],[63,58],[65,47],[66,39]);
  trace(dark,.54,[72,61],[74,53],[76,50],[74,44],[76,37],[77,31]);
  trace(umber,.46,[30,39],[35,33],[35.5,27],[33,21]);
  trace(dark,.48,[38,42],[39,36],[43,30],[42,26]);
  trace(dark,.5,[89,41],[86,35],[88,29],[87,27],[90,17],[91,12]);
  trace(dark,.49,[18,36],[21,28],[17,21],[20,16]);
  trace(tan,2.1,[19,34],[38,43],[61,50],[79,60]);
  trace(umber,.46,[26,42],[33,44],[47,51],[62,54],[74,59]);
  trace(dark,.51,[27,-2],[41,12],[46,19],[52,22]);
  trace(dark,.64,[68,21],[79,25],[86,29],[91,30],[99,35]);
  trace(dark,.42,[65,3],[81,9],[91,14],[96,14]);
  trace(umber,.46,[6,13],[20,18],[29,25],[42,31],[46,35]);
  trace(dark,.45,[71,43],[76,44],[82,49],[90,58]);
  for(const [x,y,k] of [[37,21,.87],[62,59,.37],[76,16,.38],[15,16,.74],[90,29,.61],[49,52,.24]]){
    for(let i=0;i<19;i++){
      const a=(rand()-.5)*16,b=(rand()-.5)*4,d=.7+rand()*7.2;
      const u=x+a,v=y+b+k*a,h=d*(k-.07+rand()*.14);
      trace(i%4===0?dark:i%2?tan:umber,.16+.25*rand(),[u,v],[u+d*.38,v+h*.37+.11],[u+d,v+h]);
    }
  }
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4;
    const patina=rand()*12+3*Math.cos(.15*x+.18*y)+2*Math.sin(.58*y-.37*x);
    for(let j=0;j<3;j++)pixels[i+j]=Math.max(0,Math.min(255,pixels[i+j]-patina));
  }
  return pixels;
}

export function faceMaterial(){
  const map=new T.DataTexture(cached??=strata(),width,height);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  const mat=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,fog:false});
  mat.addEventListener('dispose',()=>map.dispose());
  return mat;
}
