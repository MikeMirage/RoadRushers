import * as T from 'three';
import {pollencaSand,pollencaWall,portHouseMetres} from './mallorca-formentor.js';

const {sin,cos,PI}=Math,tau=PI*2;
const v=(x,y,z)=>new T.Vector3(x,y,z);
const tone=(hex,k)=>new T.Color(hex).multiplyScalar(k);
const at=(x,z)=>pollencaSand(x,z)+.036;

// Two portaged sea kayaks. Longitudinal stations run from the wall to
// the water. The keel rests on the coping and then the sloping sand.
// The hull rises again beyond the forward contact patch.
function seaKayak(m,marks,contactZ,angle,amber){
  const {quad,tri,rod}=m;
  const length=amber?5.06:4.54,beam=amber?.32:.355;
  const paint=amber?0xff9700:0xffed00,black=0x121720,graphite=0x343e47;
  const c=cos(angle),s=sin(angle),x=pollencaWall.x+.12;
  const lip=(x-pollencaWall.x+pollencaWall.width*.5)/(length*c);
  const z=contactZ-length*s*lip;
  const toe=.8,foot=at(x-length*c*toe,z+length*s*toe)-.009;
  function p(t,y,w=0){
    const h=T.MathUtils.lerp(pollencaWall.top,foot,(t-lip)/(toe-lip));
    return v(x-t*length*c+w*s,h+y,z+t*length*s+w*c);
  }
  const line=(a,b,r,h=black,n=5)=>rod(a,b,r,r,h,n);
  const rim=t=>.33+.047*cos((t-.59)*5)+.071*Math.max(0,(t-.83)/.17);
  const deck=(t,w=0,dy=0)=>p(t,rim(t)-.24*Math.abs(w)+dy,w);
  const stations=[
    // fraction, half breadth, keel rise, opening in the deck
    [0,.035,.165,0],[.032,.216,.047,0],[lip,.477,0,0],[.16,.708,0,0],[.27,.912,0,0],
    [.338,.97,0,0],[.35,.981,0,.43],[.379,.994,0,.63],[.432,1,0,.682],[.486,1,0,.64],
    [.525,.995,0,.51],[.549,.98,0,.286],[.558,.973,0,0],[.68,.864,0,0],[toe,.631,0,0],
    [.89,.383,.105,0],[.968,.123,.218,0],[1,.018,.351,0]
  ];
  const skin=tone(paint,.82),chine=tone(paint,.55),shine=tone(paint,1.21);
  const shades=[chine,skin,paint,shine,paint,shine];
  for(const side of [-1,1]){
    let prev;
    for(const [t,k,r,o] of stations){
      const w=k*beam*side,b=beam*side*o;
      const rail=rim(t)-.24*Math.abs(w);
      const now=[p(t,r),p(t,r+.26*(rail-r),w*.63),p(t,rail-.061*k,w),
        deck(t,w*.98,-.018*k),deck(t,w*.9),deck(t,b),p(t,.101,b*.83)];
      // Close the two tips on the centreline as well as along the
      // rails. The low beach camera can see the ends of both shells.
      if(t===0||t===1){
        for(let j=1;j<5;j++)tri(now[0],now[j],now[j+1],chine,skin,paint);
      }
      if(prev){
        for(let j=0;j<5;j++)quad(prev[j],now[j],now[j+1],prev[j+1],shades[j],shades[j+1]);
        if(o||prev.open){
          quad(prev[5],now[5],now[6],prev[6],black,graphite);
          quad(prev[6],now[6],p(t,.101),prev.floor,black);
          line(prev[5],now[5],.025,shine,6);
        }
      }
      now.open=o;now.floor=p(t,.101);
      prev=now;
    }
  }
  // Padded seat and a short curved backrest inside the recessed cockpit.
  for(let i=0;i<6;i++){
    const back=(j,h)=>p(.387-.016*sin(PI*j/6)+(.26-h)*.033,h,(j-3)*.053);
    quad(back(i,.12),back(i,.302),back(i+1,.302),back(i+1,.12),black,graphite);
  }
  quad(p(.388,.126,-.145),p(.462,.146,-.13),p(.462,.146,.13),p(.388,.126,.145),graphite);
  function hatch(t,len,wide,lateral=0){
    const q=(a,h)=>deck(t+len/length*cos(a),lateral+wide*sin(a),h);
    const inset=d=>deck(t+.87*len/length*cos(d),lateral+.87*wide*sin(d),.033);
    for(let i=0;i<12;i++){
      const a=i*tau/12,b=(i+1)*tau/12;
      quad(q(a,.003),q(b,.003),q(b,.027),q(a,.027),black,graphite);
      tri(q(a,.027),q(b,.027),deck(t,lateral,.031),black,black,graphite);
      // Raised rubber rim catches the light independently from the lid.
      quad(q(a,.027),q(b,.027),inset(b),inset(a),0x39414b,0x1d2228);
    }
    for(const side of [-1,1]){
      const tab=(u,w)=>deck(t+side*len/length*u,lateral+w,.036);
      quad(tab(.61,-.021),tab(1.02,-.021),tab(1.02,.021),tab(.61,.021),0x62717a,graphite);
    }
  }
  hatch(.215,.17,.156);hatch(.804,.176,.15);
  if(amber)hatch(.683,.189,.074,.146);
  for(const [a,b] of [[.016,.092],[.935,.99]])line(deck(a,0,.014),deck(b,0,.014),.015);
  for(const side of [-1,1]){
    for(const [a,b,l,r] of [[.127,.281,.154,.239],[.602,.731,.25,.195],[.731,.926,.195,.071]]){
      line(deck(a,l*side,.014),deck(b,r*side,.014),.009);
    }
  }
  for(const [t,d,w,r] of [[.258,.315,.207,.221],[.598,.681,.238,.194],[.681,.748,.194,.167]]){
    for(const side of [-1,1]){
      const middle=deck((t+d)*.5,0,amber&&t>.5?.092:.019);
      line(deck(t,w*side,.012),middle,.009);
      line(middle,deck(d,-r*side,.012),.009);
      line(deck(t,w*side),deck(t,w*side,.021),.023,graphite);
    }
  }
  function contact(dab){
    dab(x-c*length*.49,z+s*length*.49,length*.58,.628,angle,-78);
    for(const t of [.41,.56,.7,.81,.89]){
      const r=.68-.402*t;
      dab(x-c*length*t,z+s*length*t,.96,r,angle,-117*t);
    }
    dab(x-c*length*toe,z+s*length*toe,.47,.205,angle,-154);
  }
  // From the sand contact towards the water, two shallow keel grooves
  // with a lip of disturbed sand. The curved stem itself stays clear.
  const trail=amber?1.55:2.04;
  for(let i=0;i<19;i++){
    const t=i/18,k=1-t*t,d=length*toe+trail*t;
    const a=x-c*d+.044*sin(t*4),b=z+s*d+.026*sin(t*3);
    marks.dab(a,b-.104,.19,.117,angle,40*k);
    marks.dab(a,b,.192,.089,angle,-72*k);
  }

  if(amber){
    // Blue bilge pump, side outlet and red T handle under the bow rigging.
    const pump=t=>deck(t,.062,.066);
    line(pump(.598),pump(.789),.038,0x1680e2,8);
    line(pump(.576),pump(.607),.047,0x142943,8);
    line(pump(.589),deck(.589,-.075,.077),.037,0x152e52,7);
    line(pump(.574),pump(.584),.018,0xa01426);
    const handle=w=>deck(.574,w,.081+.24*Math.abs(w));
    const cap=(u,dir)=>rod(handle(u),handle(u+dir*.009),.019,.011,0xf43443,7);
    line(handle(-.039),handle(.163),.019,0xff2244,7);
    cap(-.039,-1);cap(.163,1);
    line(pump(.781),pump(.794),.04,graphite,7);
    for(const t of [.636,.714]){
      line(deck(t,-.2,.013),pump(t).add(v(0,.047,0)),.009);
      line(pump(t).add(v(0,.047,0)),deck(t,.21,.013),.009);
    }
  }else{
    // Red double paddle tucked along the rim, with pitched leaf-shaped
    // blades, a raised central rib and two drip rings on the black shaft.
    const shaft=(d,w=0,h=0)=>deck(.447+d/length,-.232+w,.087+h);
    line(shaft(-.842),shaft(.842),.021,black,7);
    for(const sign of [-1,1]){
      line(shaft(sign*.679),shaft(sign*.696),.039,graphite,7);
      const sections=[[.724,.019],[.813,.066],[.971,.105],[1.108,.096],[1.181,.061],[1.212,.003]];
      let last;
      for(const [d,w] of sections){
        const left=shaft(d*sign,-w,.27*w),right=shaft(d*sign,w,-.27*w);
        const mid=shaft(d*sign,0,.32*w);
        if(last){
          quad(last.left,left,mid,last.mid,0xf32942,0xff5365);
          quad(last.mid,mid,right,last.right,0xfe4155,0xd90e35);
        }
        last={left,mid,right};
      }
      const d=sign*.581;
      line(shaft(d,0,.019),shaft(d,-.061,-.089),.014);
      line(shaft(d,0,.019),shaft(d,.14,-.079),.014);
    }
  }
  return contact;
}

// The pair shares one near-field draw with no per-frame work. Only the
// very ends of the stern overhang the beach, well clear of the footpath.
export function pollencaKayaks(kit,geometry,marks,material){
  const lemonContact=seaKayak(geometry,marks,portHouseMetres-.58,-.114,false);
  const lemonVertexCount=geometry.vertexCount;
  const amberContact=seaKayak(geometry,marks,portHouseMetres+.58,.067,true);
  amberContact(marks.dab);
  const pair=new T.Mesh(geometry.build(),material);
  pair.name='pollenca-caiacs';
  // Cine can lift the yellow boat alone and leave the amber one in place.
  pair.userData.lemonVertexCount=lemonVertexCount;
  pair.userData.lemonContact=marks.removable(lemonContact);
  pair.receiveShadow=pair.castShadow=true;
  kit.distant(pair,72);
}
