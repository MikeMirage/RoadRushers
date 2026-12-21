import * as T from 'three';

// Bake the tints of rock strata, orchard soil and contact shadows into
// the surface. Triangles of the same material share one draw call.
export function surface(world,limestone=false){
  const vertices=[],colors=[],uv=[];
  function vertex(p,color){
    const q=world(p);
    vertices.push(q.x,q.y,q.z);colors.push(color.r,color.g,color.b);
    if(limestone)uv.push((p.x+18)/128,(p.y+8)/96);
  }
  function tri(a,b,c,A,B=A,C=A){
    vertex(a,A);vertex(b,B);vertex(c,C);
  }
  function quad(a,b,c,d,tint,rim=tint){
    tri(a,b,c,tint,tint,rim);tri(a,c,d,tint,rim,rim);
  }
  function mesh(name,material){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    if(limestone)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const obj=new T.Mesh(g,material);
    obj.name='tramuntana-'+name;
    return obj;
  }
  return {tri,quad,mesh};
}
