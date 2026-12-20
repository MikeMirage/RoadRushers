import * as T from 'three';

// Rigid links are tagged when the model is assembled. The entire stand
// shares one clock. Per-instance phase comes from the seat, not the CPU.
export function supporterMaterial(clock,instanced=true){
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.crowdClock=clock;
    shader.vertexShader='uniform float crowdClock; attribute float limb;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 seat=instanceMatrix[3].xyz;
        #else
          vec3 seat=modelMatrix[3].xyz;
        #endif
        float phase=dot(seat.xz,vec2(2.37,5.71));
        float beat=crowdClock*(5.8+sin(phase)*1.1)+phase;
        float jump=max(0.,sin(beat*.85)*.6+sin(beat*.42)*.58);
        if(abs(limb)==1.){
          float angle=limb*(.34*sin(beat)+.21*sin(beat*.57));
          vec2 pivot=vec2(limb*.22,1.19);
          transformed.xy=pivot+mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*(position.xy-pivot);
          transformed.z+=.19*abs(position.y-1.19)*cos(beat);
        }else if(abs(limb)==2.){
          transformed.z+=limb*.07*jump*(1.-smoothstep(.14,.68,position.y));
        }
        transformed.x+=.052*position.y*sin(.53*beat);
        transformed.y+=.14*jump*jump;
      `);
  };
  mat.customProgramCacheKey=()=>instanced?'prl-tribune':'prl-supporter';
  return mat;
}

// Evaluate only the forward swept corridor. A car following the road
// should never scatter fans simply because it passed them at speed.
export function approach(d,x,z){
  if(d.sink||d.recovering)return 0;
  const v2=d.vx*d.vx+d.vz*d.vz;
  if(!(v2>7*7))return 0;
  const a=x-d.x,b=z-d.z,t=(a*d.vx+b*d.vz)/v2;
  if(t<0||t>1.05)return 0;
  const side=a*d.vz-b*d.vx;
  return side*side<2.1*2.1*v2?1.05-t:0;
}

export function roadsideFans(at,isWet){
  const fans=[],clock={value:0};
  function add(actor,yaw,index=-1,batch=null){
    fans.push({actor,index,batch,yaw,x:actor.position.x,y:actor.position.y,z:actor.position.z,
      rest:actor.rotation.y,phase:fans.length*2.27,amount:0,wait:0,paths:[]});
  }
  // Cache short, dry escape routes once. Never send a spectator into
  // the driving lane, through scenery or over the lip of a cliff.
  function reserve(obstacles){
    for(const f of fans){
      for(const side of [-1,1,0,-.47,.47]){
        const a=f.yaw+side*1.34,dx=-Math.sin(a),dz=-Math.cos(a);
        let end;
        for(let j=1;j<=6;j++){
          const x=f.x+j*.48*dx,z=f.z+j*.48*dz;
          const p=at(x,z);
          if(!p||p.d<.68||Math.abs(p.height-(end?.y??f.y))>.34||isWet?.(x,z))break;
          if(obstacles.some(o=>(o.x-f.x)**2+(o.z-f.z)**2>.02&&
            (x-o.x)**2+(z-o.z)**2<(o.radius+.26)**2))break;
          end={x,y:p.height,z};
        }
        if(end)f.paths.push(end);
      }
    }
  }
  const dirty=new Set();
  function update(d,dt){
    if(!(dt>0))return;
    dt=Math.min(dt,.1);clock.value+=dt;
    dirty.clear();
    for(const f of fans){
      const dx=f.x-d.x,dz=f.z-d.z,dist=dx*dx+dz*dz;
      if(dist>55*55&&!f.amount)continue;
      const risk=dist<55*55&&Math.abs(f.y-(d.y??f.y))<4&&approach(d,f.x,f.z);
      if(risk){
        if(!f.amount){
          f.exit=null;
          let best=0;
          for(const p of f.paths){
            const offset=Math.abs((p.x-d.x)*d.vz-(p.z-d.z)*d.vx);
            const score=offset+.18*((p.x-f.x)*d.vx+(p.z-f.z)*d.vz);
            if(score>best){best=score;f.exit=p;}
          }
        }
        f.wait=1.1;
      }
      if(!f.amount&&!risk)continue;
      if(dist>10)f.wait=Math.max(0,f.wait-dt);
      const before=f.amount;
      f.amount=T.MathUtils.clamp(before+dt*(f.wait>0?3.35:-.88),0,1);
      const t=f.amount*f.amount*(3-2*f.amount),p=f.exit??f;
      const stride=Math.sin(clock.value*23+f.phase)*Math.sin(Math.PI*t);
      f.actor.position.set(f.x+(p.x-f.x)*t,f.y+(p.y-f.y)*t+.12*Math.abs(stride),f.z+(p.z-f.z)*t);
      f.actor.rotation.set(-.15*t,f.rest+.52*stride,-.12*stride,'YXZ');
      f.actor.updateMatrix();
      if(f.batch){
        f.batch.setMatrixAt(f.index,f.actor.matrix);
        dirty.add(f.batch);
      }
    }
    for(const m of dirty)m.instanceMatrix.needsUpdate=true;
  }
  return {clock,add,reserve,update};
}
