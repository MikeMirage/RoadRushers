import * as T from 'three'

// Muestreo determinista del exterior del mismo modelo que circula por la pista.
// Se hace una vez. La GPU anima una sola malla instanciada de cubos.
export function muestrear(raiz,paso=.084){
  const celdas=new Map(),m=new T.Matrix4()
  raiz.updateMatrixWorld(true)
  const inversa=raiz.matrixWorld.clone().invert()
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),p=new T.Vector3()
  raiz.traverse(o=>{
    if(!o.isMesh||!o.visible)return
    m.multiplyMatrices(inversa,o.matrixWorld)
    const {attributes:{position},index}=o.geometry
    const vertice=(destino,i)=>destino.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(m)
    const tono=o.material.color
    const valor=tono?Math.min(1,.25+Math.sqrt(tono.g+.45*tono.r+.5*tono.b)*.72):.8
    for(let i=0;i<(index??position).count;i+=3){
      vertice(a,i);vertice(b,i+1);vertice(c,i+2)
      const n=Math.max(1,Math.ceil(Math.max(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))/(paso*.88)))
      b.sub(a);c.sub(a)
      for(let j=0;j<=n;j++)for(let k=0;k<=n-j;k++){
        p.copy(a).addScaledVector(b,j/n).addScaledVector(c,k/n)
        const x=Math.round(p.x/paso),y=Math.max(0,Math.floor(p.y/paso)),z=Math.round(p.z/paso)
        const id=x*65536+y*256+z
        if(!celdas.has(id))celdas.set(id,[x*paso,(y+.5)*paso,z*paso,valor])
      }
    }
  })
  return Array.from(celdas.values())
}

export function construirFantasma(coche){
  const paso=.082,celdas=muestrear(coche,paso)
  const root=new T.Group(),casco=coche.clone(true),avance={value:0}
  const cubo=new T.BoxGeometry(paso*.94,paso*.94,paso*.94)
  const datos=new Float32Array(celdas.length*4)
  const azar=T.MathUtils.seededRandom
  azar(1312)
  celdas.forEach(([x,y,z,brillo],i)=>datos.set([x,y,z,brillo*(.74+azar()*.52)],4*i))
  cubo.setAttribute('destino',new T.InstancedBufferAttribute(datos,4))
  // En el espacio local, el avance del casco aproxima las piezas que
  // siguen en el suelo. Cada pieza acaba bloqueada en su estación real.
  const material=new T.ShaderMaterial({
    uniforms:{avance},vertexShader:`
      attribute vec4 destino;
      varying vec3 tinta;
      uniform float avance;
      float ruido(float a){return fract(sin(a*117.13)*4871.12);}
      void main(){
        float i=float(gl_InstanceID),r=ruido(i),s=ruido(i+83.);
        vec3 objetivo=destino.xyz;
        float principio=.285*objetivo.y+.133*(2.3-objetivo.z)/4.6+.165*r;
        float u=smoothstep(principio,principio+.253,avance);
        float rampa=sin(3.14159*u);
        vec3 centro=mix(vec3(objetivo.x+(s-.5)*2.25,-.03,objetivo.z+1.62+r),objetivo,u);
        centro.y+=rampa*(.14+.41*s);
        vec3 pos=position*smoothstep(0.,.32,u)*(1.-smoothstep(.81,1.,avance));
        float ang=(s-.5)*5.*rampa;
        pos.xy=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*pos.xy;
        float luz=.4+.6*max(0.,dot(normal,normalize(vec3(1.,2.,1.))));
        tinta=mix(vec3(.006,.54,.95),vec3(.7,1.,1.),rampa*rampa);
        tinta*=luz*destino.w*(1.+1.8*rampa);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(centro+pos,1.);
      }`,
    fragmentShader:`varying vec3 tinta;
      void main(){
        gl_FragColor=vec4(tinta,1.);
        #include <colorspace_fragment>
      }`
  })
  const cubos=new T.InstancedMesh(cubo,material,celdas.length)
  cubos.frustumCulled=false
  const originales=[],copias=[]
  coche.traverse(o=>originales.push(o))
  casco.traverse(o=>copias.push(o))
  const ruedas=originales.map((o,i)=>[o,copias[i]])
  const materiales=new Map()
  casco.traverse(o=>{
    if(!o.isMesh)return
    const base=o.material
    if(!materiales.has(base)){
      const pintura=base.name==='Esmalte',cristal=base.name==='Cristal'
      const luz=pintura?.68:cristal?.10:.05+base.color.g*.54
      materiales.set(base,new T.ShaderMaterial({
        side:T.DoubleSide,uniforms:{luz:{value:luz},avance},
        vertexShader:`varying vec3 N,V; varying float h;
          void main(){
            vec4 v=modelViewMatrix*vec4(position,1.);
            V=-v.xyz; N=normalMatrix*normal; h=(modelMatrix*vec4(position,1.)).y;
            gl_Position=projectionMatrix*v;
          }`,
        fragmentShader:`varying vec3 N,V; varying float h; uniform float luz,avance;
          void main(){
            if(h>smoothstep(.72,.992,avance)*1.61)discard;
            float f=pow(1.-abs(dot(normalize(N),normalize(V))),2.7);
            float scan=.84+.16*sin(153.*h);
            float edge=1.-smoothstep(.0,.028,abs(h-smoothstep(.72,.992,avance)*1.61));
            vec3 lit=vec3(.012,.73,1.)*luz*(.66+normalize(N).y*.28);
            gl_FragColor=vec4(lit*scan+vec3(.12,.84,1.)*(1.65*f+edge),1.);
            #include <colorspace_fragment>
          }`
      }))
    }
    o.material=materiales.get(base)
    o.castShadow=false
  })
  root.add(cubos,casco)
  return {root,actualizar(a,ejes,z){
    avance.value=a;casco.visible=a>.72;cubos.visible=a<1
    if(casco.visible)for(const w of ejes){
      const eje=ruedas.find(([o])=>o===w.spin)?.[1]
      if(eje)eje.rotation.x=z/w.radius
    }
  }}
}
