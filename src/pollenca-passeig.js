// A compressed stretch of the old promenade. The pale, shuttered hotel,
// black balconies and inner court sit at the quiet end of the town beach.
import * as T from 'three';
import {portSerra} from './pollenca-serra.js';

const white=0xfff4db,ink=0x2f3136,marés=0xd2a475,wood=0x894523,light=0xffe4b4;
const green=0x1b6150,teal=0x1c4b48,iron=0x324444,gold=0xe8b564;

function gateway(kit,b,f){
  const {box,point,rod,leaf,angle}=f;
  // A recessed fanlight and dark vestibule behind open doors.
  box(-.14,1.37,0,.12,2.7,2.73,0x2e2427);
  for(const side of [-1,1]){
    box(-.25,1.41,1.33*side,.42,2.64,.32,marés);
    box(-.27,.34,1.33*side,.47,.53,.42,0xe9cd9e);
    box(-.28,2.59,1.33*side,.46,.17,.39,light);
    box(-.38,1.32,1.01*side,.12,2.47,.34,0x573326,0,0,-side*.81);
    box(-.49,1.42,1.01*side,.053,1.22,.22,0x6b8e8a,0,0,-side*.81);
    box(-.45,1.14,.87*side,.068,.25,.045,gold);
    box(-.44,2.67,side*1.86,.83,.056,.059,iron);
    rod(-.79,2.92,side*1.86,.32,.1,.32,ink);
    rod(-.79,2.67,side*1.86,.25,.44,.25,light);
    rod(-.79,2.41,side*1.86,.26,.12,.26,ink);
    const d=side*1.65;
    rod(-1.02,.53,d,.72,.88,.72,0xb95e3d);
    rod(-1.02,.92,d,.8,.12,.8,0xef9263);
    for(let i=0;i<8;i++){
      const a=i*2.4;
      leaf(-1+.31*Math.cos(a),1.28+.14*Math.sin(a),d+.31*Math.sin(a),.32,1.21,.37,
        i%2?0x48651e:0x2f6737,.73,0,a);
    }
  }
  const fan=new T.CircleGeometry(1.29,22,0,Math.PI).rotateY(-Math.PI*.5);
  kit.types.ventall=[fan,new T.MeshLambertMaterial({side:T.DoubleSide})];
  b.place('ventall',point(-.16,2.59,0),1,1,1,0x294649,0,0,angle);
  for(let j=-7;j<=7;j++){
    const t=j*Math.PI/15;
    box(-.27,2.59+1.32*Math.cos(t),1.32*Math.sin(t),.395,j===0?.52:.357,.281,
        j%3?marés:0xe0b880,0,t);
    if(j%2===0)box(-.23,2.59+.596*Math.cos(t),.596*Math.sin(t),.066,1.2,.035,gold,0,t);
  }
  box(-.34,2.59,0,.047,.1,2.46,wood);
  box(-.47,.135,0,.92,.084,2.34,0xc28d75);
}

function table(b,f,z,index){
  const {point,box,rod,angle}=f;
  rod(-1.73,.57,z,.095,1.14,.095,wood);
  rod(-1.73,.858,z,.97,.091,.97,white);
  rod(-1.73,1.51,z,.056,2.63,.056,wood);
  b.place('parasol',point(-1.73,2.63,z),1.39,.88,1.39,index%2?0xfff3da:0xfdcc6b,0,0,angle);
  for(const d of [-1,1]){
    const a=z+d*.679;
    box(-1.73,.555,a,.477,.082,.432,wood);
    box(-1.73,.78,a+d*.22,.47,.45,.074,0xcb9456,0,d*.17);
    for(const h of [-1,1])box(-1.73+h*.2,.311,a,.052,.43,.356,wood);
  }
}

// The higher row behind the shops also closes the line of sight between
// two blocks. Every street has real depth and a different end stop.
function backStreet(b){
  for(let i=0;i<12;i++){
    const z=36.5+14.3*i,x=29+Math.sin(i*.86)*2.33;
    const {box,rod,leaf}=b.frame(z,x);
    const high=8.36+1.51*((i*3)%5);
    const paint=[0xffd398,0xe2af8c,0xea9166,0xffe1af,0xe8b79a][i%5];
    const shutters=i%2?teal:0x5d6250;
    box(0,high*.5-2,0,9.8,high+4,14.25,paint);
    box(0,high,0,10.09,.38,14.44,white);
    for(const side of [-1,1])box(side*2.5,high+.64,0,5.38,.36,14.41,0xb7694b,-side*.249);
    box(i%3-1,high+1.42,3.77,.82,2,.83,white);
    for(let j=-2;j<=2;j++){
      for(let k=0;k<3;k++){
        const y=high-2.04-3.12*k;
        if(y<1.1)break;
        box(-4.94,y,2.63*j,.19,1.94,1.46,white);
        box(-5.06,y,2.63*j,.135,1.71,1.26,shutters);
      }
    }
    if(i%2===1||i===10){
      rod(-7,3,1,.39,6.89,.39,wood);
      leaf(-7,6,1,4.34,5.41,4.2,0x5f7525);
      leaf(-6,7.22,2,3.55,4.37,3.65,0x72842e);
    }
  }
  for(const m of [46.69,104.8,124.1,143.63,163]){
    const {box,rod,leaf}=b.frame(m,16);
    box(1.46,-.622,0,14.96,1.42,4.83,0xd3bfa8);
    for(const side of [-1,1]){
      box(2.9,.436,2.29*side,12.83,.78,.24,marés);
      box(2.9,.84,2.29*side,12.96,.135,.318,white);
      rod(-4.5,.566,.94*side,.1,.96,.1,iron);
      rod(-4.5,1.023,.94*side,.156,.087,.156,0xb29c5d);
    }
    for(let i=0;i<4;i++){
      leaf(i*2-2,1.08+.38*Math.cos(i),-2.19,2.75,2.07,1.02,0x53733e);
      leaf(i*2-2,1.28+.38*Math.cos(i),-1.95,1.71,1.09,.88,0xd92163);
    }
  }
}

export function passeig(kit,b){
  const trees=kit.batch('pinar',{reach:256});
  portSerra(kit,trees);
  trees.done();
  backStreet(b);
  const f=b.frame(184.7,12.62),{box,rod}=f;
  box(5,6,0,10,13.62,34.6,0xffefce,0,0,0,true);
  box(5,12.91,0,11.53,.36,35.3,white);
  for(const side of [-1,1]){
    box(5+2.6*side,13.63,0,5.89,.32,35.39,0xb46241,-side*.249);
    for(let i=1;i<=4;i++)for(let level=0;level<3;level++){
      box(2.07*i,2.15+level*4.06,side*17.35,1.64,2.49,.22,marés);
      box(2.07*i,2.15+level*4.06,side*17.5,1.42,2.21,.13,green);
    }
  }
  box(-.26,.07,0,5.8,.069,34.6,0xe4d2bc);
  box(-.196,4.63,0,.64,.256,34.87,white);
  box(-.36,4.52,0,.69,.116,34.87,0xb09370);
  for(let col=-5;col<=5;col++){
    const z=col*3.03;
    if(col){
      box(-.061,1.83,z,.13,3.5,2.38,marés);
      box(-.17,1.73,z,.131,3.27,2.16,teal);
      box(-.255,1.67,z,.061,3.22,.085,white);
      box(-.255,2.58,z,.061,.099,2.23,white);
      if(col%2!==0)table(b,f,z,col);
    }
    for(const level of [0,1]){
      const y=4.86+level*3.94;
      box(-.12,y+1.47,z,.298,2.86,1.62,0xd9bca1);
      box(-.232,y+1.47,z,.18,2.66,1.39,teal);
      box(-.33,y+1.47,z,.04,2.66,.053,white);
      box(-.36,y+2.27,z,.082,.067,1.381,white);
      for(const d of [-1,1])box(-.16,y+1.47,z+1.046*d,.14,2.73,.613,green);
      box(-.659,y,z,1.51,.173,2.62,white);
      box(-1.327,y+1.02,z,.062,.06,2.56,iron);
      box(-1.327,y+.254,z,.052,.064,2.56,iron);
      for(let j=-4;j<=4;j++)box(-1.327,y+.546,z+.31*j,.035,.96,.035,ink);
      for(const d of [-1,1])box(-.804,y+1.02,z+1.23*d,1.032,.06,.06,iron);
    }
    if(Math.abs(col)===4)rod(-.73,2.34,z,.26,4.62,.26,light);
  }
  gateway(kit,b,f);
}
