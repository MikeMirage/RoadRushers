// Sample only nearby solid rocks. The same grid handles the side hull and
// the cap, with no dependence on render LOD or the presence of a camera.
export const fields=new WeakMap();
export const tile=v=>Math.floor(v/10);
export const key=(x,z)=>x*65536+z;
export function nearby(route,x,z){
  return fields.get(route)?.get(key(tile(x),tile(z)));
}

// Pack the transformed vertices once, then intersect vertical lines with
// the indexed triangles. Work from cap to foot for the concentric meshes.
export function stoneRoof(vertices,indices){
  const xyz=new Float32Array(vertices.length*3);
  let peak=-Infinity;
  vertices.forEach(({x,y,z},i)=>{
    xyz[3*i]=x;xyz[3*i+1]=y;xyz[3*i+2]=z;peak=Math.max(peak,y);
  });
  function at(x,z){
    let top=-Infinity;
    for(let i=indices.length-3;i>=0;i-=3){
      const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
      if(x<Math.min(xyz[a],xyz[b],xyz[c])||x>Math.max(xyz[a],xyz[b],xyz[c])||
         z<Math.min(xyz[a+2],xyz[b+2],xyz[c+2])||z>Math.max(xyz[a+2],xyz[b+2],xyz[c+2]))continue;
      const ax=xyz[a],az=xyz[a+2],bx=xyz[b]-ax,bz=xyz[b+2]-az,cx=xyz[c]-ax,cz=xyz[c+2]-az;
      const det=bx*cz-bz*cx;
      if(Math.abs(det)<1e-9)continue;
      const u=((x-ax)*cz-(z-az)*cx)/det,v=((z-az)*bx-(x-ax)*bz)/det;
      if(u>=-1e-5&&v>=-1e-5&&u+v<=1.00001)top=Math.max(top,(1-u-v)*xyz[a+1]+u*xyz[b+1]+v*xyz[c+1]);
    }
    return top;
  }
  return {peak,at};
}

export function rockFloor(route,x,z,ceiling,ground){
  const rows=nearby(route,x,z);
  if(!rows)return ground;
  for(const r of rows){
    if(r.tree||!(r.peak>ground)||(x-r.x)**2+(z-r.z)**2>r.radius*r.radius)continue;
    const top=r.roof?r.roof.at(x,z):r.peak;
    // Don't hoist a bumper at the base of the rock up onto its roof.
    if(top>ground&&top<=ceiling)ground=top;
  }
  return ground;
}
