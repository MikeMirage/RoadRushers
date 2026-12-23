import * as T from 'three';

// Rigid links are tagged when the model is assembled. The entire stand
// shares one clock. Per-instance phase comes from the seat, not the CPU.
export function supporterMaterial(clock,instanced=true){
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.crowdClock=clock;
    shader.vertexShader='uniform float crowdClock; attribute float limb;\n'+shader.vertexShader
      .replace('#include <color_vertex>',`#include <color_vertex>
        // Negative red marks a roadside pose, never an actual tint. Reuse
        // the instance channel so shared models can keep independent gaits.
        vec3 gait=vec3(0.);
        #ifdef USE_INSTANCING_COLOR
          if(instanceColor.r<0.){
            vColor.rgb=color.rgb;
            gait=vec3(-1.-instanceColor.r,instanceColor.gb);
          }
        #endif`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 seat=instanceMatrix[3].xyz+modelMatrix[3].xyz;
        #else
          vec3 seat=modelMatrix[3].xyz;
        #endif
        float phase=dot(seat.xz,vec2(2.37,5.71));
        float beat=crowdClock*(5.6+sin(phase)*.93)+phase;
        float burst=smoothstep(-.4,.6,sin(beat*.19));
        float calm=(1.-gait.z)*(1.-gait.x);
        float hop=max(0.,sin(beat*1.32))*burst*calm;
        float side=sign(limb);
        float stride=sin(gait.y)*gait.x*side;
        if(abs(limb)==1. || abs(limb)==3. || abs(limb)==4.){
          float clap=abs(limb)==3.?1.:0.;
          float angle=side*mix(.30*sin(beat)*burst+.11*sin(beat*.54),-.38*(1.+cos(beat*2.35)),clap)*calm;
          vec2 pivot=vec2(side*.22,1.19);
          transformed.xy=pivot+mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*(position.xy-pivot);
          transformed.z+=.11*abs(position.y-1.19)*cos(beat)*calm;
          // Pull the hands in as the spectator ducks, then pump the arms.
          float swing=abs(limb)==4.?1.39*gait.z-.43*stride:.61*stride;
          vec2 shoulder=vec2(1.19,0.);
          transformed.yz=shoulder+mat2(cos(swing),sin(swing),-sin(swing),cos(swing))*(transformed.yz-shoulder);
        }else if(abs(limb)==2. || abs(limb)==5.){
          // A bent trailing knee lifts the boot on the recovery stroke.
          if(abs(limb)==5.){
            vec2 knee=vec2(.39,.033+side*.02);
            float bend=.82*max(0.,side*gait.x*cos(gait.y));
            transformed.yz=knee+mat2(cos(bend),sin(bend),-sin(bend),cos(bend))*(transformed.yz-knee);
          }
          vec2 hip=vec2(.68,0.);
          float a=-.69*stride;
          transformed.yz=hip+mat2(cos(a),sin(a),-sin(a),cos(a))*(transformed.yz-hip);
        }
        float upper=smoothstep(.55,1.5,position.y);
        transformed.x+=.037*upper*sin(.53*beat)*calm;
        transformed.z+=upper*(.13*gait.z+.08*gait.x);
        transformed.y+=.078*hop*hop+upper*(.018*sin(.47*beat)*calm-.105*gait.z);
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
  function add(actor,yaw,index=-1,batch=null,walk=false){
    const mesh=batch??(actor.isInstancedMesh?actor:null);
    if(mesh)mesh.setColorAt(batch?index:0,new T.Color(-1,0,0));
    fans.push({actor,index,batch,yaw,x:actor.position.x,y:actor.position.y,z:actor.position.z,
      rest:actor.rotation.y,phase:fans.length*2.27,amount:0,wait:0,paths:[],walk,step:0,alert:0,pace:0});
  }
  // Cache short, dry escape routes once. Never send a spectator into
  // the driving lane, through scenery or over the lip of a cliff.
  function reserve(obstacles){
    for(const f of fans){
      f.paths.length=0;f.stroll=null;
      for(const side of [-1,1,0,-.47,.47,...(f.walk?[1.17,-1.17]:[])]){
        const a=f.yaw+side*1.34,dx=-Math.sin(a),dz=-Math.cos(a);
        const levels=[f.y];
        let end;
        for(let j=1;j<=6;j++){
          const x=f.x+j*.48*dx,z=f.z+j*.48*dz;
          const p=at(x,z);
          if(!p||p.d<.68||Math.abs(p.height-(end?.y??f.y))>.34||isWet?.(x,z))break;
          if(obstacles.some(o=>(o.x-f.x)**2+(o.z-f.z)**2>.02&&
            (x-o.x)**2+(z-o.z)**2<(o.radius+.26)**2))break;
          levels.push(p.height);
          end={x,y:p.height,z,levels};
        }
        if(end){
          end.length=Math.hypot(end.x-f.x,end.z-f.z);
          if(Math.abs(side)>1&&end.length>1.8)f.stroll=end;
          f.paths.push(end);
        }
      }
    }
  }
  const dirty=new Set();
  function update(player,dt,rivals){
    if(!(dt>0))return;
    dt=Math.min(dt,.1);clock.value+=dt;
    dirty.clear();
    for(const f of fans){
      let d=player;
      const dx=f.x-player.x,dz=f.z-player.z,dist=dx*dx+dz*dz;
      if(dist>55*55&&!f.returning&&(!f.amount||f.stroll)&&!f.alert&&!f.pace)continue;
      const actor=f.actor,here=actor.position;
      if(rivals&&dist>=7.3&&!approach(player,f.x,f.z)){
        for(const rival of rivals){
          const car=rival.replayPose??rival.drive;
          if(!car||car.offStage||Math.abs(car.y-f.y)>3.2)continue;
          if(approach(car,f.x,f.z)||approach(car,here.x,here.z)){d=car;break;}
        }
      }
      const near=Math.abs(f.y-(d.y??f.y))<3.2&&!d.sink&&!d.recovering;
      const risk=near?Math.max(approach(d,f.x,f.z),approach(d,here.x,here.z)):0;
      const close=near&&((f.x-d.x)**2+(f.z-d.z)**2<7.3||(here.x-d.x)**2+(here.z-d.z)**2<6.25);
      if(risk||close){
        if(!f.amount){
          let best=-Infinity;
          for(const p of f.paths){
            const vx=d.vx||0,vz=d.vz||0;
            const offset=Math.abs((p.x-d.x)*vz-(p.z-d.z)*vx);
            const score=offset+.18*((p.x-f.x)*vx+(p.z-f.z)*vz)+p.length+
              Math.hypot(p.x-d.x,p.z-d.z);
            if(score>best){best=score;f.exit=p;}
          }
        }
        f.wait=.83+.24*Math.cos(f.phase);
      }else f.wait=Math.max(0,f.wait-dt);
      const fleeing=f.wait>0;
      if(dist>55*55&&f.stroll&&!f.returning)continue;
      if(!fleeing&&!f.amount&&!f.alert&&!f.stroll&&!f.pace&&!f.returning)continue;
      if(!f.amount&&!fleeing&&f.stroll)f.exit=f.stroll;
      const p=f.exit??f;
      const length=p.length||1;
      const before=f.amount;
      const walking=p===f.stroll&&!fleeing&&!f.returning;
      if(fleeing)f.returning=true;
      const target=walking?.5-.5*Math.cos(clock.value*.83+f.phase):fleeing?1:0;
      // A late warning needs a sprint. With a clear second to spare, take
      // two quick steps and look back instead of sliding at a fixed rate.
      const speed=fleeing?5.3+3.15*Math.min(1,risk*2.7)+.42*Math.sin(f.phase):walking?1.18:2.35;
      const delta=speed*dt/length;
      f.amount=before+T.MathUtils.clamp(target-before,-delta,delta);
      if(!f.amount&&!fleeing)f.returning=false;
      const t=f.amount*f.amount*(3-2*f.amount);
      const x=f.x+(p.x-f.x)*t,z=f.z+(p.z-f.z)*t;
      const distance=Math.hypot(x-here.x,z-here.z);
      f.step+=distance*(fleeing?3.7:5.2);
      f.pace=T.MathUtils.damp(f.pace,Math.min(1,distance/(dt*3)),19,dt);
      f.alert=T.MathUtils.damp(f.alert,fleeing?1:0,14,dt);
      if(f.alert<.002&&!fleeing)f.alert=0;
      const turn=distance>dt*.16?Math.atan2(x-here.x,z-here.z):
        fleeing?Math.atan2(d.x-x,d.z-z):f.rest;
      const angle=turn-actor.rotation.y;
      const yaw=actor.rotation.y+Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-(fleeing?19:9)*dt));
      let y=f.y;
      if(p.levels){
        const sample=t*(p.levels.length-1),lo=Math.floor(sample);
        y=T.MathUtils.lerp(p.levels[lo],p.levels[lo+1]??p.y,sample-lo);
      }
      here.set(x,y+.046*f.pace*Math.abs(Math.sin(f.step)),z);
      actor.rotation.set(.078*f.pace,yaw,.042*f.pace*Math.sin(f.step),'YXZ');
      if(!f.amount&&!fleeing&&!f.alert&&!f.stroll&&f.pace<.006&&Math.abs(Math.sin(angle*.5))<.012){
        here.set(f.x,f.y,f.z);actor.rotation.set(0,f.rest,0);f.pace=0;
      }
      actor.updateMatrix();
      const mesh=f.batch??(actor.isInstancedMesh?actor:null);
      if(mesh){
        if(f.batch)mesh.setMatrixAt(f.index,actor.matrix);
        mesh.instanceColor.setXYZ(f.batch?f.index:0,-1-f.pace,f.step,f.alert);
        dirty.add(mesh);
      }
    }
    for(const m of dirty){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}
  }
  return {clock,add,reserve,update};
}
