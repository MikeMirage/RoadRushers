import * as T from 'three';
import {kit} from './sweden-landmarks.js';
import {rallyAnchor} from './rally-anchors.js';
import {brasilSites} from './brasil-stage.js';

const colors=[0xe67344,0x09b7ad,0xffc747,0xf36778,0xf7d4a3,0x8bcbd3,0x5486ca,0xcf6342];
const ink=0x29304a,stucco=0xffe6b6,slate=0x546373;

function house(c,b,m,x,h,depth,side,front,rand){
  const {box,rod,glow}=b;
  const width=4.7+rand()*.89,face=x-side*(width*.5);
  const paint=colors[Math.floor(rand()*colors.length)],floors=1+Math.floor(rand()*(front?2.6:3.8));
  const roof=2.72*floors;
  b.frame(m,x,(rand()-.5)*.13,h-c.at(m/c.length,x).y);
  box(m,x,roof/2-1.2,width,roof+2.4,depth,paint,0,0,0,front?rallyAnchor('rock',0,0,0,2.33,roof):null);
  box(m,x,roof,width+.41,.23,depth+.45,0xd4b7a3);
  box(m,x,roof+.13,width,.09,depth,0xa07d68);
  if(rand()<.68){
    rod(m+.91,x+.37,roof+.77,1.62,1.28,1.62,0x305898);
    rod(m+.91,x+.37,roof+1.42,1.72,.17,1.72,0x5b83b1);
  }else{
    box(m-.29,x,roof+.62,width*.64,1.12,depth*.54,0xbd5f3b);
    box(m-.29,x,roof+1.24,width*.7,.19,depth*.62,slate,.11);
  }
  for(let i=0;i<floors;i++){
    const y=i*2.72;
    box(m,face,y+.1,.19,.18,depth+.08,0xecc5a0);
    for(const d of [-1,1]){
      const door=i===0&&d===-1,z=m+depth*.231*d;
      const k=y+(door?1.08:1.51),ht=door?2.13:1.19;
      box(z,face,k,.16,ht+.23,1.55,stucco);
      const light=rand()<.24;
      (light?glow:box)(z,face-side*.12,k,.14,ht,1.33,light?0xffc15b:ink);
      if(!door&&front)box(z,face-side*.224,k,.06,1.21,.08,0xb58773);
    }
    if(front&&i===1){
      box(m,face-side*.39,y,.89,.15,depth*.83,stucco);
      box(m,face-side*.82,y+.84,.09,.08,depth*.8,ink);
      for(let j=-2;j<3;j++)box(m+depth*.186*j,face-side*.82,y+.42,.074,.85,.071,ink);
    }
    box(m-depth*.5,x,y+1.45,2,1.27,.14,ink);
    if(front)box(m-depth*.5,x,y+2.13,2.32,.12,.5,stucco);
  }
  if(front&&rand()<.62){
    const accent=rand()<.5?0x0da094:0xfd5a35;
    for(let j=-3;j<4;j++)box(m+depth*.13*j,face-side*.71,2.36,1.67,.14,depth*.131,j%2?accent:stucco,.29*side);
  }
  b.frame();
}

// Bunting has a shared sagging cable. Batch the two-sided triangles with
// one material, so a street of flags does not cost a draw per pennant.
function festa(c,root,m,rand){
  const b=kit(c,root,'brasil-festa'),pos=[],rgb=[],col=new T.Color();
  const x=c.widthAt(m/c.length)*.5+1.77;
  b.frame(m,0);
  for(const d of [-1,1]){
    b.rod(m,d*x,3.34,.18,7.61,.18,slate);
    b.box(m,d*(x-.4),6.68,1.12,.16,.2,ink);
    b.glow(m,d*(x-.86),6.51,.46,.19,.44,0xffb749);
  }
  const sag=i=>6.8-1.61*Math.sin(Math.PI*i/23);
  const step=2*x/23;
  for(let i=0;i<23;i++){
    const p=b.at(m,i*step-x),q=b.at(m,(i+1)*step-x),y=sag(i),z=sag(i+1);
    b.box(m,(i+.5)*step-x,(y+z)*.5,step+.017,.046,.046,ink,Math.atan2(z-y,step));
    pos.push(p.x,p.y+y,p.z,q.x,q.y+z,q.z,(p.x+q.x)/2,p.y+(y+z)/2-.76,(p.z+q.z)/2+.21*rand());
    col.set([0xffc028,0x14c386,0x0a82ea,0xff3e58,0xffefe3][i%5]);
    for(let k=0;k<3;k++)rgb.push(col.r,col.g,col.b);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const flags=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
  flags.name='brasil-bandeirinhas';root.add(flags);b.done();
}

function praias(c,root,s,rand){
  const b=kit(c,root,'brasil-orla'),{box,rod}=b;
  const pos=[],rgb=[],color=new T.Color();
  for(let m=s.orla+33;m<c.length-51;m+=9+rand()*13){
    const sand=m>s.praia;
    const x=(sand&&rand()<.83?-1:1)*(c.widthAt(m/c.length)*.5+1.85+rand()*.73);
    const f=b.at(m,x),y=root.userData.rallyAt.contactHeight(f.x,f.z)-f.y;
    const tint=colors[Math.floor(rand()*4)];
    rod(m,x,y+1.12,.082,2.65,.082,stucco);
    const rim=i=>[f.x+1.67*Math.cos(i*.523599),f.y+y+1.87,f.z+1.67*Math.sin(i*.523599)];
    for(let i=0;i<12;i++){
      pos.push(f.x,f.y+y+2.57,f.z,...rim(i),...rim(i+1));color.set(i%2?tint:0xfff8d7);
      for(let j=0;j<3;j++)rgb.push(color.r,color.g,color.b);
    }
    for(const d of [-1,1]){
      box(m+d*.75,x,y+.22,1.38,.123,.61,tint);
      box(m+d*.75,x-.64,y+.55,.126,.85,.61,stucco,-.41);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
  const umbrellas=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  umbrellas.castShadow=true;umbrellas.name='brasil-sombrinhas';root.add(umbrellas);
  for(let m=s.praia+37;m<c.length-52;m+=85){
    b.frame(m,-13);
    box(m,-13,2.33,3.71,2.2,4.2,0xff7642);
    box(m,-13,2.87,3.85,.82,4.32,ink);
    box(m,-13,3.56,4.75,.23,5.05,stucco,.089);
    box(m,-13,1.2,5.45,.25,5.15,0xf6bd4c);
    for(const d of [-1,1])for(const k of [-1,1])b.box(m+d*1.73,-13+1.46*k,.4,.29,1.87,.29,stucco);
    b.frame();
    // Low skiffs, with painted gunwales, beyond the break.
    b.frame(m+15,24,.58);
    box(m+15,24,-.79,1.92,.71,5.71,0x00868d);
    box(m+15,24,-.43,1.96,.17,5.8,stucco);
    box(m+14.8,24,-.35,1.64,.13,4.93,0x884731);
    for(const d of [-1,1])rod(m+15,24+d*.76,.48,.083,1.71,.083,0x392e38);
    box(m+15,24,1.36,2.16,.14,2.8,0xf49436);
    b.frame();
  }
  // Paired surfboards and beach course markers leave a clear strip
  // of packed sand down the middle, right up to the finish gantry.
  for(let m=s.praia+17;m<c.length-34;m+=18){
    for(const d of [-1,1]){
      const x=d*(c.widthAt(m/c.length)*.5+.51),t=m+(d>0?8:0);
      b.rod(t,x,.59,.115,1.28,.115,0x543b34);
      b.box(t,x,1.21,.41,.49,.083,d>0?0x00946b:0xffbd1e);
      b.glow(t,x,1.21,.41,.094,.09,0xffffed);
    }
    if(m<s.praia+50||m>s.praia+198&&m<s.praia+275)continue;
    const x=-(c.widthAt(m/c.length)*.5+2.5);
    for(const d of [-1,1]){
      const t=m+d*.58;
      b.box(t,x,1.03,.22,2.48,.71,d>0?0x39a4b7:0xf94724,.23,d*.28);
      b.box(t,x,1.03,.235,2.5,.12,0xffeab9,.23,d*.28);
    }
  }
  b.done();
}

export function bairro(c,root,rand){
  const s=brasilSites(c),probe=root.userData.rallyAt;
  if(c.config.brasil!=='costa')return;
  for(let from=s.morro+9;from<s.orla-14;from+=72){
    const b=kit(c,root,'brasil-morro',true);
    for(const side of [-1,1])for(const row of [0,1,2]){
      let last;
      for(let m=from+rand()*4;m<Math.min(from+72,s.orla-14);m+=7+rand()*1.5){
        const x=side*(.5*c.widthAt(m/c.length)+5+7.39*row+rand()*.86);
        const p=c.at(m/c.length,x),g=probe(p.x,p.z);
        if(g.d<4||last&&Math.hypot(p.x-last.x,p.z-last.z)<6.5)continue;
        house(c,b,m,x,g.height,5.8+rand()*1.42,side,!row,rand);last=p;
      }
    }
    b.done();
  }
  for(let m=s.morro+44;m<s.orla-40;m+=78)festa(c,root,m,rand);
  praias(c,root,s,rand);
}
