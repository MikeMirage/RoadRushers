import * as T from 'three';
import {rallyAnchor} from './rally-anchors.js';
import {markPlayerOccluder} from './local-occlusion.js';

// Everything is placed by chainage and lateral distance to the road edge.
// The pass shares the fjord's tree, rock and chalet meshes and its tile culling.
export function dressSunrise(circuit,root,ground,s,random,{point,rocks,tree,cabins,add,finish}){
  const end=circuit.length,sides=[-1,1],paint=0xf84421,blue=0x167add,ink=0x172239;
  const box=(name,glow=false)=>({name,glow,geometry:new T.BoxGeometry(),
    material:glow?new T.MeshBasicMaterial():new T.MeshLambertMaterial()});
  const panel=box('sol-markers'),bulb=box('sol-lamps',true),roof=box('sol-vault'),lining=box('sol-bore');
  const cone={name:'sol-cones',geometry:new T.CylinderGeometry(.07,.22,.75,12),material:new T.MeshLambertMaterial()};
  const houses=[];
  function chalet(m,side,d,size){
    const p=point(m,side,d);
    if(p.d<3.5*size||houses.some(([a])=>Math.hypot(a.x-p.x,a.z-p.z)<7.3))return;
    houses.push([p,p.heading+(side<0?Math.PI:0),size]);
    ground.shade(p.x,p.z,4.5*size,.44);
  }
  for(const side of sides){
    for(let m=52;m<s.fiesta;m+=3.5+random()*2.3){
      const forest=m>s.bosque-5&&m<s.cumbre+25,rocky=m>s.horquillas-38&&m<s.tunel;
      if(m>s.tunel-7&&m<s.rampa+6){
        rocks(m,side,7.5,4.9,7+random()*9);
        continue;
      }
      if(m>s.span.start&&m<s.span.land+3){
        for(const d of [9,17,26])tree(point(m,side,d+random()*3),.68+random()*.42);
        if(random()<.61)rocks(m,side,6+random()*6,2.3,3.4);
        continue;
      }
      const ski=m>s.span.land;
      const face=rocky&&point(m,side,3).normal.x*side<0;
      if(face){
        const r=2+random()*2.3;
        rocks(m,side,r+1.48,r,5.4+random()*5);
      }else if(forest||random()<(ski?.47:.24))tree(point(m,side,2.7+random()*3),.65+random()*.56);
      else if(random()<.32)rocks(m,side,3.6,1.34,1.2+random()*2);
      for(const d of [8,14,21,31]){
        if(random()<(forest?.99:rocky?.32:.58))tree(point(m+random()*3,side,d+random()*4),.76+.68*random());
      }
      if(random()<(forest?.11:.29))rocks(m,side,24+random()*12,3+random()*6,6+random()*15);
    }
    for(let m=51;m<s.tunel;m+=16){
      if(m>s.bosque&&m<s.cumbre)continue;
      const p=point(m,side,.67);
      add(panel,p.x,p.y+.46,p.z,.12,1.1,.13,0xe1e6e8,p.heading);
      add(panel,p.x,p.y+.78,p.z,.13,.22,.14,ink,p.heading);
      add(bulb,p.x,p.y+.78,p.z,.08,.13,.15,0xffbe4d,p.heading);
    }
    // Five sets of reflectors, facing into the apex on the outside shoulder.
    for(const bend of circuit.layout.sections){
      if(bend.from<s.horquillas||bend.from>=s.tunel||!bend.spec.angle)continue;
      const turn=circuit.at((bend.from+7)/end).heading-circuit.at(bend.from/end).heading;
      if(Math.sign(Math.sin(turn))===side)continue;
      for(let m=bend.from+7;m<bend.to-6;m+=9){
        const p=point(m,side,1.18);
        const yaw=p.heading+side*.83;
        add(panel,p.x,p.y+.73,p.z,.105,1.48,.11,ink,yaw);
        add(panel,p.x,p.y+1.41,p.z,1.09,.97,.079,0xffc939,yaw);
        for(let j=0;j<7;j++){
          const x=-side*(.23-Math.abs(j-3)*.128);
          add(panel,p.x+x*Math.cos(yaw),p.y+1.07+j*.111,p.z-x*Math.sin(yaw),.285,.123,.088,ink,yaw);
        }
      }
    }
    // Staggered gates inside the ski run. All four pieces hinge at the same
    // snow contact, including if a cloth and its poles span adjacent tiles.
    for(let m=s.esqui+15,i=0;m<s.fiesta-8;m+=29,i++){
      if(side!==(i%2?-1:1))continue;
      const width=circuit.widthAt(m/end);
      const offset=Math.min(width*.27,4.1)+.4*Math.sin(i*1.8);
      const p=point(m,side,offset-width/2),tint=side<0?blue:paint;
      const base=rallyAnchor('flag',p.x,p.y,p.z,.86,2.13);
      base.slalom=true;
      for(const x of [-.83,.83]){
        add(panel,p.x+x*p.normal.x,p.y+1,p.z+x*p.normal.z,.071,2.18,.071,tint,p.heading,base);
      }
      add(panel,p.x,p.y+1.48,p.z,1.68,.78,.052,tint,p.heading,base);
      add(panel,p.x,p.y+1.27,p.z,1.66,.085,.067,0xffffff,p.heading,base);
    }
    for(let m=s.fiesta-5;m<end-32;m+=10.8){
      chalet(m,side,5.85+random()*1.1,.96+random()*.21);
      chalet(m+4,side,16.5,1.17);
      tree(point(m+5,side,4.3),.78);
    }
    for(let m=end-29;m<end;m+=10)chalet(m,side,18,1.21);
    for(let j=0;j<3;j++){
      const p=circuit.at(1,side*(8+10*j));
      p.x+=p.tangent.x*(17+3*j);p.z+=p.tangent.z*(17+3*j);
      p.y=ground.at(p.x,p.z).height;
      houses.push([p,p.heading+1.5,1.31]);
      ground.shade(p.x,p.z,6,.42);
    }
    for(let m=s.fiesta;m<end-25;m+=6){
      const p=point(m,side,.98);
      add(panel,p.x,p.y+1.62,p.z,.13,3.3,.13,0x663835);
      add(panel,p.x,p.y+3.36,p.z,.39,.64,.39,ink,p.heading);
      add(bulb,p.x,p.y+3.35,p.z,.416,.43,.416,0xffdc87,p.heading);
      for(let j=0;j<6;j++){
        const a=point(m+j,side,.98),h=3.12-.58*Math.sin(j*.524);
        add(panel,a.x,a.y+h,a.z,.037,.038,1.24,ink,a.heading);
        add(bulb,a.x,a.y+h-.11,a.z,.19,.2,.19,[0xff3948,0x3effeb,0xffd455,0x6ebaff][(j+Math.round(m/6))%4]);
      }
    }
  }
  cabins(root,houses);
  tunnel();
  viaduct();
  finish();
  for(const mesh of root.children)if(mesh.name==='sol-vault')markPlayerOccluder(mesh);

  function viaduct(){
    const {span}=s,steps=Math.ceil((span.lip-span.start)/2.8);
    const base=box('sol-girders'),steel=0x34475e,rust=0xbe4526,stone=0x9395a0;
    for(let i=0;i<steps;i++){
      const a=span.point(T.MathUtils.lerp(span.start,span.lip,i/steps));
      const b=span.point(T.MathUtils.lerp(span.start,span.lip,(i+1)/steps));
      const x=(a.x+b.x)/2,y=(a.y+b.y)/2,z=(a.z+b.z)/2;
      const len=Math.hypot(b.x-a.x,b.z-a.z),slope=Math.atan2(a.y-b.y,len);
      const pitchLen=Math.hypot(len,b.y-a.y);
      function beam(dx,dy,w,h,l,col,anchor=null,pitch=slope){
        add(base,x+a.normal.x*dx,y+dy,z+a.normal.z*dx,w,h,l,col,a.heading,anchor,pitch);
      }
      beam(0,-.32,span.half*2+.38,.55,pitchLen+.05,stone);
      for(const side of sides){
        const edge=side*(span.half-.07);
        beam(side*5.84,-1.16,.52,1.36,pitchLen+.07,steel);
        beam(side*5.84,-1.83,.99,.18,pitchLen+.07,rust);
        beam(side*4.25,-1.1,.55,1.28,pitchLen+.07,steel);
        beam(side*4.25,-1.71,.92,.13,pitchLen+.07,rust);
        // Open steel parapets, snow on the top rail, amber reflectors.
        const cx=x+edge*a.normal.x,cz=z+edge*a.normal.z;
        const rail=rallyAnchor('rock',cx,y,cz,len/2+.08,1.1);
        rail.clearance=y-.12;
        rail.hull=[[-1,-1,0,-1],[1,-1,1,0],[1,1,0,1],[-1,1,-1,0]]
          .map(([u,v,nx,nz])=>({x:cx+u*len/2,z:cz+v*.15,nx,nz}));
        beam(edge,.1,.42,.31,pitchLen+.05,stone,rail);
        beam(edge,.59,.18,.14,pitchLen+.04,steel);
        beam(edge,.94,.23,.16,pitchLen+.04,rust);
        beam(edge,1.05,.25,.067,pitchLen+.04,0xf4faff);
        beam(edge,.56,.19,1.15,.19,steel,null,0);
        if(i%2===0||i===steps-1){
          beam(edge,1.28,.21,.49,.22,ink,null,0);
          add(bulb,cx,y+1.34,cz,.23,.17,.24,0xffac35,a.heading);
        }
        if(i===steps-1||i===steps-3){
          add(cone,cx,y+1.44,cz,1,1,1,0xff5021);
          beam(edge,1.5,.24,.12,.24,0xffffff,null,0);
        }
      }
      if(i%6===4){
        beam(0,-2.13,15.5,.89,2.35,stone,null,0);
        beam(0,-1.68,15.6,.14,2.49,0xe0ecfa,null,0);
        for(const side of sides){
          const dx=side*5.97,cx=x+a.normal.x*dx,cz=z+a.normal.z*dx;
          const h=y-ground.at(cx,cz,null,true,-Infinity)-1.96;
          if(h<.3)continue;
          beam(dx,-2.2-h/2,1.79,h+.6,1.91,stone,null,0);
          beam(dx,-2.86,2.81,.79,2.22,steel,null,0);
          beam(dx,-3.27,1.85,.27,1.96,0xff8122,null,0);
          beam(dx,-3.57,1.85,.27,1.96,ink,null,0);
          ground.shade(cx,cz,3,.56);
        }
      }
    }
    const p=span.point(span.lip);
    for(let j=-10;j<=10;j++){
      const dx=j*.56;
      add(base,p.x+p.normal.x*dx+.44,p.y-.3,p.z+p.normal.z*dx,.054,.063,1.2+random()*.71,0x8e3e24,p.heading);
    }
  }

  function tunnel(){
    const count=Math.ceil((s.rampa-s.tunel)/3.2),len=(s.rampa-s.tunel)/count;
    for(let i=0;i<count;i++){
      const m=s.tunel+(i+.5)*len,u=m/end,half=circuit.widthAt(u)/2,p=circuit.at(u);
      const portal=i===0||i===count-1;
      function block(style,x,y,w,h,l,tint,anchor){
        add(style,p.x+x*p.normal.x,p.y+y,p.z+x*p.normal.z,w,h,l,tint,p.heading,anchor);
      }
      block(roof,0,7,half*2+3,1.17,len*1.13,0x354661);
      block(roof,0,7.69,half*2+3,.31,len*1.14,0xe5f3ff);
      for(const side of sides){
        const out=(half+.68)*side;
        const wall=rallyAnchor('rock',p.x+out*p.normal.x,p.y,p.z+out*p.normal.z,len*.55,5.8);
        block(lining,out,3.05,1.16,6.98,len*1.1,i%2?0x687c97:0x7488a3,wall);
        block(lining,(half-.12)*side,.5,.61,1.14,len*1.09,0x18233c);
        block(bulb,(half-.41)*side,.74,.062,.094,len*1.13,0xffaa40);
        block(lining,(half-.16)*side,5.97,.96,1.34,len*1.09,0x2f4264);
        if(!(i%2)){
          block(bulb,(half-.56)*side,4.96,.49,.17,1.74,0xffe0a6);
          block(bulb,(half-.1)*side,2.08,.15,.46,.21,0x68ecff);
        }
        if(portal){
          block(lining,side*(half+1),3.3,1.9,7.48,len*1.15,0x3e4656);
          block(bulb,side*(half-.12),3.17,.14,5.92,len*1.17,0x58b8ff);
        }
      }
      if(portal)block(bulb,0,6.24,2*half,.19,len*1.15,0xffc86b);
    }
  }
}
