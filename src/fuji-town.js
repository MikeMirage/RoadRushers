import * as T from 'three';
import {fujiSites,fujiSection} from './fuji-stage.js';
import {kit} from './sweden-landmarks.js';
import {rallyAnchor} from './rally-anchors.js';

// Road furniture is grouped into short runs for frustum culling.
export function roadDetails(c,root){
  const autumn=c.config.japan==='pass';
  for(let start=0;start<c.length;start+=210){
    const b=kit(c,root,'fuji-markers');
    for(let m=start+7;m<Math.min(c.length-39,start+210);m+=14){
      if(m<47)continue;
      const s=fujiSection(c,m);
      if(s.village>.01)continue;
      const turn=c.at((m+7)/c.length).heading-c.at((m-7)/c.length).heading;
      const k=Math.atan2(Math.sin(turn),Math.cos(turn));
      for(const side of [-1,1]){
        if(s.shore>0&&side===1)continue;
        const x=side*(s.half+.79);
        b.rod(m,x,.55,.11,1.15,.11,0xe3ded3);
        b.glow(m,x,.98,.119,.21,.118,side<0?0xff7326:0xffe9b2);
        if(autumn&&k*side<-.26){
          b.box(m,x,1.27,.09,2.62,.09,0x454759);
          b.box(m,x,2.17,1.37,.93,.12,0xe7aa28);
          for(const sign of [-1,1])b.box(m-.076,x,2.17+.19*sign,.593,.162,.046,0x171725,-sign*side*.71);
        }
      }
    }
    b.done();
  }
}

function street(c,root,start,count,lit){
  const b=kit(c,root,'fuji-machiya',true),lanterns=[];
  const timber=0x42212a,white=0xffd49c,indigo=0x242847;
  for(const side of [-1,1]){
    const x=side*(c.widthAt(start/c.length)*.5+5.6);
    for(let i=0;i<count;i++){
      const m=start+i*12+(side===1?0:4);
      if(Math.abs(m-144)<8)continue;
      b.frame(m,x);
      const n=(i+(side===1?1:0))%4;
      const eaves=[5.61,4.88,6.45,5.13][n];
      const wall=[0xaa6554,0xf3c793,0xe5b68d,0x955153][n],tile=[0x293457,0x39476b,0x26344a,0x42324b][n];
      const window=lit?b.glow:b.box;
      // Long eaves, ridge cap, barge boards and the tiled roof seams.
      b.box(m,x,eaves*.5-.36,6.7,eaves+.79,10.61,wall);
      for(const sign of [-1,1]){
        b.box(m,x+sign*1.94,eaves+.71,4.39,.24,11.48,tile,-sign*.39);
        for(let j=-5;j<=5;j++)
          b.box(m+j,x+sign*1.94,eaves+.85,4.36,.064,.112,0x56607c,-sign*.39);
        b.box(m+sign*5.32,x,eaves*.5,6.88,.21,.14,timber);
        b.box(m+sign*5.32,x,eaves-.09,7.25,.22,.16,timber);
        for(const slope of [-1,1])
          b.box(m+sign*5.31,x+slope*1.63,eaves+.51,3.74,.21,.18,timber,-slope*.39);
        for(let j=0;j<5;j++)
          b.box(m+sign*5.28,x,eaves+j*.27,6.6-j*1.31,.28,.18,wall);
        window(m+sign*5.34,x,eaves*.72,2.87,1.22,.17,lit?0xffbb65:indigo);
        for(const cross of [-1,0,1])
          b.box(m+sign*5.46,x+.75*cross,eaves*.72,.085,1.32,.092,timber);
        const pillar=x-side*3.13;
        b.box(m+sign*2.69,pillar,1.2,.34,3.1,.34,timber,0,0,0,
          rallyAnchor('rock',0,0,0,1.66,eaves));
      }
      b.box(m,x,eaves+1.56,.38,.29,11.72,tile);
      const face=x-3.38*side;
      b.box(m,face,eaves*.5,.17,.26,10.94,timber);
      b.box(m,face,.42,.17,.83,10.67,timber);
      for(let j=-2;j<=2;j++){
        const z=m+j*1.98;
        window(z,face,1.48,.21,1.64,1.76,lit?0xffb256:indigo);
        window(z,face,eaves*.74,.21,1.24,1.76,lit?white:indigo);
        b.box(z-.91,face-.07*side,eaves*.5,.14,eaves,.19,timber);
        b.box(z,face-.14*side,1.44,.12,1.8,.078,timber);
      }
      const awning=[0xb12628,0x15355f,0xcf593a,0xeac28e][n];
      b.box(m,face-.59*side,2.68,1.53,.19,10.98,tile,.22*side);
      for(let k=-2;k<=2;k++)
        b.box(m+k*.73,face-1.15*side,2.15,.084,.77,.66,awning);
      b.box(m-3.6,face-.83*side,3.62,1.33,.111,.14,timber);
      for(const k of [-1,1]){
        b.rod(m-3.6,face-1.33*side,3.09+k*.4,.38,.21,.38,indigo);
      }
      (lit?b.glow:b.rod)(m-3.6,face-1.33*side,3.1,.6,.774,.57,lit?0xff8524:0xda3924);
      if(lit){
        const p=c.at(m/c.length,x),dx=face-1.33*side-x;
        lanterns.push(p.x+dx*p.normal.x-3.6*p.tangent.x,p.y+3.1,p.z+dx*p.normal.z-3.6*p.tangent.z);
      }
      b.frame();
    }
  }
  b.done();
  if(lanterns.length){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(lanterns,3));
    const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        varying float intensity;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(1850./max(1.,-p.z),2.,128.);
          intensity=1.-smoothstep(48.,116.,-p.z);
        }`,
      fragmentShader:`
        varying float intensity;
        void main(){
          float r=length(gl_PointCoord-.5)*2.;
          gl_FragColor=vec4(1.,.51,.15,.56*intensity*pow(max(0.,1.-r),2.8));
        }`});
    const glow=new T.Points(g,material);
    glow.name='fuji-lanterns';root.add(glow);
  }
}

function viaduct(c,root,m){
  const b=kit(c,root,'fuji-rail',true);
  b.frame(m,0);
  b.box(m,0,7.66,186,.71,4.17,0x596077);
  for(const side of [-1,1]){
    b.box(m+side*.93,0,8.13,186,.16,.14,0x312a32);
    b.box(m+side*1.87,0,7.69,186,.75,.24,0x824139);
    b.box(m+side*1.87,0,7.29,186,.12,.35,0x30324b);
    b.box(m+side*2.08,0,8.82,186,.066,.066,0xa6a5ae);
  }
  for(let i=-5;i<=5;i++){
    const x=i*17.6;
    const support=x+8.8;
    b.box(m,support,3.07,1.07,8.37,3.36,0x726f76,0,0,0,rallyAnchor('rock',0,0,0,1.22,7.2));
    b.box(m,support,6.88,3.8,.69,3.69,0x676375);
    b.box(m,support,11.49,.14,7.1,.15,0x4f5062);
    b.box(m,support,14.28,.15,.15,5.64,0x464757);
    for(let j=-3;j<=3;j++)
      b.box(m-2.06,x+j*2.5,8.37,.075,.98,.08,0x8a8799);
  }
  for(const h of [13.02,14.49])b.box(m,0,h,187,.044,.044,0x262138);
  b.done();
}

// The same elapsed simulation time drives the local train in the race,
// in a saved lap and on a backwards seek. Its parent moves in one piece.
export function trainOffset(seconds){
  return ((seconds+1)%15.2-7.6)*11.2;
}
function commuter(c,root,m){
  const train=new T.Group();train.name='fuji-express';root.add(train);
  const b=kit(c,train,'fuji-coach',true);
  b.frame(m,0);
  const ink=0x16172d,ivory=0xffdeb1;
  for(let i=0;i<4;i++){
    const x=(i-1.5)*13.4;
    b.box(m,x,10.13,13,3.02,3.08,ivory);
    b.box(m,x,9.16,13.02,1.36,3.11,0xbc2c21);
    b.box(m,x,8.52,13.06,.32,3.15,ink);
    b.box(m,x,11.72,12.99,.26,3.21,0x64738b);
    for(const side of [-1,1]){
      b.box(m,x+side*4.41,8.32,2.83,.47,2.46,ink);
      b.box(m,x+side*2.96,11.99,2.12,.45,1.55,0x657585);
      b.box(m-1.56,x+side*4.89,10.15,.98,2.39,.1,0xac5845);
      b.glow(m-1.63,x+side*4.89,10.64,.65,.91,.092,0xffc477);
    }
    for(let j=-3;j<=3;j++){
      b.box(m-1.56,x+1.18*j,10.56,1.13,1.12,.11,ink);
      b.glow(m-1.63,x+1.18*j,10.56,1.01,.96,.06,0xffc772);
    }
    if(i===3||i===0){
      const sign=i===3?1:-1;
      b.box(m,x+6.53*sign,10.57,.19,1.34,2.75,ink);
      for(const side of [-1,1])b.glow(m+side*1.11,x+6.62*sign,9.25,.16,.27,.34,sign>0?0xfffaac:0xff2420);
    }
    if(i%2===1)for(const side of [-1,1])for(const pair of [-1,1])
      b.box(m,x+.59*side,12.34+.27*pair,1.35,.067,.08,ink,-side*pair*.425);
  }
  b.done();
  return (time,pose,reduce)=>{
    train.position.x=reduce?0:trainOffset(time);
    train.visible=Math.abs(pose.z-m)<130&&Math.abs(pose.x)<80;
    train.updateMatrix();
    train.updateMatrixWorld(true);
  };
}
export function fujiTown(c,root){
  const s=fujiSites(c);
  if(c.config.japan==='pass')street(c,root,s.pueblo+7,6,false);
  if(c.config.japan!=='train')return;
  street(c,root,64,12,true);
  street(c,root,s.faroles+7,7,true);
  const crossing=s.estacion+79;
  viaduct(c,root,crossing);
  return commuter(c,root,crossing);
}
