import * as T from 'three';

// The five flour mills on the sea-facing escarpment of Es Jonquet. A
// single vertex-coloured silhouette above the first two rows of houses.
// Kept behind the buildings so there are no new invisible collision walls.
export function jonquet(root){
  const pos=[],rgb=[],index=[],temp=new T.Object3D(),p=new T.Vector3(),ink=new T.Color();
  const cube=new T.BoxGeometry(),drum=new T.CylinderGeometry(.5,.5,1,16);
  const roof=new T.ConeGeometry(.5,1,16),tree=new T.IcosahedronGeometry(.5,0);
  function piece(shape,x,y,z,w,h,d,hex,yaw=0,roll=0){
    temp.position.set(x,y,z);temp.rotation.set(0,yaw,roll,'YXZ');
    temp.scale.set(w,h,d);temp.updateMatrix();ink.setHex(hex);
    const start=pos.length/3,a=shape.attributes.position;
    for(let j=0;j<a.count;j++){
      p.fromBufferAttribute(a,j).applyMatrix4(temp.matrix);
      pos.push(p.x,p.y,p.z);rgb.push(ink.r,ink.g,ink.b);
    }
    if(shape.index)for(const i of shape.index.array)index.push(start+i);
    else for(let j=0;j<a.count;j++)index.push(start+j);
  }
  const cream=0xf2d6a8,stone=0xc89c72,iron=0x493234,tile=0xb24f30;
  function mill(x,y,z,yaw,phase,k){
    const sin=Math.sin(yaw),cos=Math.cos(yaw);
    function local(shape,a,b,c,w,h,d,hex,r){
      piece(shape,x+k*(cos*a+sin*c),y+k*b,z+k*(cos*c-sin*a),k*w,k*h,k*d,hex,yaw,r);
    }
    local(drum,0,5.4,0,6.15,11,6.15,cream);
    for(const h of [1,8.4,10.93])local(drum,0,h,0,6.51,.39,6.51,stone);
    for(const h of [2.3,6.3])for(let i=0;i<5;i++){
      const angle=yaw+i*Math.PI*.4;
      piece(cube,x+k*3.07*Math.sin(angle),y+h*k,z+k*3.07*Math.cos(angle),.87*k,1.53*k,.16,iron,angle);
    }
    local(roof,0,12.4,0,6.72,2.88,6.72,tile);
    if(phase===null)return;
    local(cube,0,10.5,3.69,.86,.86,2.76,iron);
    for(let j=0;j<6;j++){
      const t=phase+j*Math.PI/3,dx=Math.sin(t),dy=Math.cos(t);
      function spar(a,b,w,h,hex){
        local(cube,dx*a+dy*b,10.5+dy*a-dx*b,4.97,w,h,.191,hex,-t);
      }
      spar(5.95,0,.42,11.9,iron);
      spar(7.91,1.43,.235,8.09,iron);
      for(let l=4;l<12;l++)spar(l,.69,1.64,.183,0x71452d);
    }
    local(tree,0,10.5,5.31,1.83,1.83,1.21,tile);
  }
  const towers=[
    [53,22,200,-2.32,.64,1.16],
    [47,30,234,-2.45,0.37,1.28],
    [42,33,258,-2.29,null,1.09],
    [32,45,282,-2.56,0.77,1.41],
    [65,33,289,-2.21,0.52,1.08]
  ];
  // A terrace, tiled roofs and narrow cypresses break up the skyline.
  for(let i=0;i<towers.length;i++){
    const [x,y,z]=towers[i];
    piece(cube,x+8,.5*y-2,z,32,y+4,33,stone);
    piece(cube,x+7,y-.57,z,31,1.47,32,cream);
    for(const side of [-1,1]){
      const a=x+2+side*3,b=y+1.1,c=z+side*10;
      piece(cube,a,b,c,14,5.3,7.15,side===1?0xf4d5ac:0xe4ab85);
      piece(cube,a,b+2.8,c,14.75,.59,7.45,tile);
      for(let j=0;j<3;j++)piece(cube,a-7,b+.11,c+2.18*(j-1),.19,2.81,.99,0x2f4840);
      for(let j=0;j<4;j++){
        const X=x-7.8+j*1.17,Z=c+1.65*side*j;
        const H=3.2+2.3*Math.cos(j*2+i);
        piece(tree,X,y+.22,Z,3.6,H+3,4.3,0x557339,j*1.59);
        if(j===0)piece(tree,X,y+4.76,Z-1.5,3.02,12.8,3.16,0x294332);
      }
    }
    mill(...towers[i]);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere();
  const model=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}));
  model.material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <fog_vertex>',`
      #include <fog_vertex>
      #ifdef USE_FOG
        // Hold a little midtone separation between the sails and the sky.
        vFogDepth*=mix(.76,1.,smoothstep(237.,383.,vFogDepth));
      #endif
    `);
  };
  model.name='palma-jonquet';model.receiveShadow=true;root.add(model);
}
