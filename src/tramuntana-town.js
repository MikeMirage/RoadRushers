const signs=[-1,1],limestone=0xe7c997,cream=0xffe8bb,brick=0xb95530,iron=0x313c3d;
const walls=[0xd6ab7d,0xc39665,0xe2c496,0xd9b890,0xcca072,0xb68e67];
const shutters=[0x255a43,0x376238,0x2b6952,0x435938,0x254e45];
const stucco=[0xf9d897,0xe88c55,0xefb194,0xffeacd,0xe8b170,0xebcfab];
const pick=(list,rand)=>list[Math.floor(rand()*list.length)];

// Doors and windows on the side facing the carriageway. Set the masonry
// proud of the shutters, with the balcony and pots one more layer out.
function windowBay(f,x,y,z,side,green,door,lit){
  const {box,glow}=f;
  const h=door?2.47:1.49,w=door?1.53:1.09;
  box(x,y,z,.24,h+.28,w+.27,cream);
  (lit?glow:box)(x-side*.15,y,z,.093,h,w,lit?0xffb866:door?0x483026:0x233c42);
  box(x-side*.21,y,z,.061,h,.065,door?0xa36638:0xaa8e66);
  if(door){
    for(const s of signs)box(x-side*.207,y-.17,z+s*.37,.086,h-.61,.58,0x633c29);
    box(x-side*.25,y+.86,z,.09,.09,w,0xe5bf79);
  }else{
    for(const s of signs)box(x-side*.154,y,z+s*.89,.13,h+.04,.52,green);
    box(x-side*.18,y-h*.54,z,.53,.133,w+.32,limestone);
  }
}
function flowers(f,x,y,z,side){
  f.box(x,y,z,.36,.25,1.01,0xbb4e2d);
  f.leaf(x-side*.08,y+.15,z,.54,.41,1.22,0x527337);
  for(const s of [-1,0,1])
    f.leaf(x-side*.23,y+.25+.064*Math.sin(z+s),z+s*.36,.24,.19,.25,s?0xec2557:0xf67b50);
}
function balcony(f,side,z,port){
  const w=port?5:3.94;
  f.box(-side*.54,3.07,z,1.25,.19,w+.38,cream);
  for(const y of [3.33,4.03])f.box(-side*1.07,y,z,.067,.061,w,iron);
  for(let j=-5;j<=5;j++)f.box(-side*1.07,3.64,z+j*w/10,.048,.86,.042,iron);
  for(const s of signs){
    f.box(-side*.56,4.03,z+s*w*.5,1,.063,.072,iron);
    f.box(-side*.35,2.72,z+s*w*.38,.92,.17,.19,limestone,-side*.83);
  }
  flowers(f,-side*1.18,3.95,z-.8,side);
}
function house(f,side,depth,port,far,rand){
  const {box}=f;
  const floors=port?(rand()<.36?2:3):rand()<.25?3:2;
  const h=floors*3.05,w=5.88+rand()*.91,x=w*side*.5,paint=pick(port?stucco:walls,rand);
  const green=port&&rand()<.4?0x235f74:pick(shutters,rand);
  box(x,h/2-1,0,w,h+2,depth,paint,0,0,0,!far);
  box(x,.097,0,w+.17,.48,depth+.08,0xa68a6c);
  box(x,h-.17,0,w+.27,.25,depth+.28,limestone);
  const tile=rand()<.51?brick:0xc5663b;
  for(const s of signs){
    box(x+s*w*.24,h+.4,0,w*.605,.18,depth+.64,tile,-s*.295);
    box(x-.31,h+.19,s*(depth/2),w*.66,.59,.14,paint);
  }
  box(x,h+.95,0,.35,.34,depth+.73,0xa6442a);
  if(rand()<.63){
    box(x+.59,h+1.29,1.7,.52,1.79,.64,cream);
    box(x+.59,h+2.2,1.7,.71,.15,.86,tile);
  }
  const hasBalcony=!far&&(port||rand()<.35);
  for(let i=0;i<floors;i++){
    const y=i*3.05;
    for(const s of signs){
      const z=s*.239*depth,door=i===0&&s===-1;
      if(far)box(0,y+1.54,z,.17,1.61,1.33,green);
      else windowBay(f,0,y+(door?1.31:1.63),z,side,green,door,rand()<.13);
      if(!far&&!door&&(i!==1||!hasBalcony)&&rand()<.45)flowers(f,-side*.46,y+1.04,z,side);
      box(x+s*1.36,y+1.63,-depth*.5,.97,1.46,.13,green);
    }
    if(i===1&&hasBalcony)balcony(f,side,0,port);
  }
  if(far)return;
  if(port){
    const accent=pick([0xd3352f,0x149b89,0xeb923e,0x23649a],rand);
    for(let j=-5;j<=5;j++){
      const z=j*depth*.079,col=j%2?accent:cream;
      box(-side*.96,2.79,z,2.04,.115,depth*.08,col,.241*side);
      box(-side*1.92,2.45,z,.093,.25,depth*.08,col);
    }
  }else{
    const z=depth*.13;
    f.rod(-side*.68,.27,z,.67,.55,.67,0xad5537);
    f.leaf(-side*.68,.89,z,.72,1.21,.83,0x455e2a);
    flowers(f,-side*.74,.55,z,side);
  }
}

// Façade inspired by the Cartoixa's green-tiled bell tower, and a smaller
// oratory looking over the fishing quay at the end of the promenade.
function church(b,m,x,turn,cartoixa){
  const {box,rod,cone}=b.frame(m,x,0,turn);
  const h=cartoixa?12:9.7,tall=cartoixa?21.5:14.7;
  box(0,h*.5-1,0,14,h+2,15,0xccab7b,0,0,0,true);
  for(const side of signs){
    box(side*3.72,h+.82,0,8,.32,15.74,brick,-side*.33);
    box(side*5.64,h*.47,-7.61,.96,h+.71,.89,limestone);
    box(side*3.52,h+1.04,-7.68,7.65,.41,.69,cream,-side*.32);
    box(side*2.24,2.01,-7.82,.62,4.88,.74,cream);
    box(side*2.24,4.34,-7.82,1,.49,1.08,limestone);
  }
  for(let i=0;i<8;i++)box(0,h+.12+i*.23,0,13.1-1.55*i,.29,15,0xccab7b);
  box(0,h-.31,-7.68,14.64,.44,.81,cream);
  box(0,2.03,-7.74,4.01,4.29,.38,0x582e20);
  box(0,2.03,-7.97,.11,4.24,.19,0x3b201a);
  for(let j=0;j<=12;j++){
    const a=Math.PI*j/12;
    box(2.26*Math.cos(a),4.46+1.56*Math.sin(a),-7.87,.65,.57,.68,j%2?cream:limestone,a);
  }
  // Rose window, carved tracery and the iron cross at the gable.
  for(const [r,d,color] of [[3.17,7.72,limestone],[2.71,7.92,0x253c45],[.68,8.09,cream]])
    rod(0,h-2.35,-d,r,.32,r,color,0,Math.PI/2);
  for(let j=0;j<6;j++)box(0,h-2.35,-8.1,.103,2.76,.15,limestone,j*Math.PI/6);
  box(0,h+3.15,-7.48,.17,2.18,.18,iron);
  box(0,h+3.51,-7.48,1.36,.16,.2,iron);
  const cx=cartoixa?6.82:-7.7;
  box(cx,tall/2-1,-1,6.1,tall+2,6.1,0xc19867,0,0,0,true);
  // Double surrounds, clock, arch mouldings and dressed corner piers.
  for(const sign of signs){
    box(cx+sign*2.84,tall*.48,-4.04,.41,tall,.28,0xe3c497);
    box(cx+3.03,tall*.48,-1+sign*2.84,.29,tall,.41,0xe3c497);
    for(const i of [0,1,2]){
      const y=2.96+i*2.93;
      box(cx+sign*1.41,y,-4.09,.67,1.69,.16,limestone);
      box(cx+sign*1.41,y,-4.21,.36,1.34,.11,0x3a3328);
      box(cx+3.13,y,-1+sign*1.41,.16,1.69,.67,limestone);
      box(cx+3.24,y,-1+sign*1.41,.11,1.34,.36,0x3a3328);
    }
    for(let i=0;i<11;i++){
      const a=Math.PI*i/10,u=1.92*Math.cos(a),y=tall+2.69+1.73*Math.sin(a);
      box(cx+u,y,-1+sign*2.43,.72,.71,1.01,limestone,a);
      box(cx+sign*2.43,y,-1+u,1.01,.71,.72,limestone,0,-a);
    }
  }
  const dial=tall-4.23;
  for(const [r,d,tint] of [[3.6,3.06,cream],[3.11,3.22,iron],[2.72,3.32,0xffe9a4]]){
    rod(cx,dial,-1-d,r,.18,r,tint,0,Math.PI/2);
    rod(cx+d,dial,-1,r,.18,r,tint,Math.PI/2);
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,u=1.17*Math.cos(a),y=dial+1.17*Math.sin(a);
    box(cx+u,y,-4.43,.24,.109,.06,iron,a);
    box(cx+3.43,y,-1+u,.06,.109,.24,iron,0,-a);
  }
  for(const [angle,len] of [[.74,.89],[2.83,1.19]]){
    const u=len*.47*Math.cos(angle),y=dial+len*.47*Math.sin(angle);
    box(cx+u,y,-4.48,len,.129,.08,iron,angle);
    box(cx+3.48,y,-1+u,.08,.129,len,iron,0,-angle);
  }
  for(const y of [h-1,tall-.6,tall+.3,tall+4.9])box(cx,y,-1,6.86,.51,6.86,cream);
  for(const side of signs)for(const end of signs){
    box(cx+side*2.34,tall+2.5,-1+end*2.34,1.2,4.79,1.2,limestone);
    rod(cx+side*2.46,tall+5.51,-1+end*2.46,.52,1.29,.52,cream);
    cone(cx+side*2.46,tall+6.63,-1+end*2.46,.85,1.09,.85,0xd7b272);
  }
  cone(cx,tall+2.51,-1,2.37,2.3,2.37,0x775a27);
  rod(cx,tall+1.42,-1,2.65,.31,2.65,0x483e24);
  rod(cx,tall+5.38,-1,6.09,.72,6.09,0xbe925b);
  if(cartoixa){
    rod(cx,tall+6.23,-1,5.53,1.07,5.53,0x2e9881);
    cone(cx,tall+8.61,-1,6.24,3.94,6.24,0x167d72);
    rod(cx,tall+10.19,-1,2.36,.55,2.36,0x49c4a6);
    cone(cx,tall+11.51,-1,2.31,2.76,2.31,0x268774);
    rod(cx,tall+13.44,-1,.27,2.4,.27,iron);
    box(cx,tall+13.96,-1,1.39,.18,.23,iron);
  }else cone(cx,tall+6.57,-1,6.33,2.02,6.33,brick);
}

function streetLamp(f,side){
  f.rod(0,2.17,0,.14,4.39,.14,iron);
  f.rod(0,.32,0,.3,.67,.3,iron);
  f.box(-side*.35,4.41,0,.99,.107,.12,iron);
  f.cone(-side*.72,4.18,0,.71,.53,.71,iron);
  f.glow(-side*.72,3.74,0,.42,.49,.39,0xffd27a);
  f.rod(-side*.72,3.46,0,.55,.14,.55,iron);
}

// Citrus stalls and striped canvas on the plaza. Keep their feet on the
// flat apron, well back from the start and finish crews.
function stall(f,side,accent){
  const {box,leaf}=f;
  box(0,.53,0,1.51,1.11,3.9,0x975432);
  box(0,1.09,0,1.81,.13,4.09,0xefbd74);
  for(const q of signs)for(const end of signs)
    box(q*.73,1.61,end*1.92,.124,3.15,.12,0x693f23);
  for(let i=-5;i<=5;i++){
    const z=i*.4,tone=i%2?accent:cream;
    box(-side*.16,3.04,z,2.81,.118,.407,tone,side*.159);
    box(-side*1.53,2.72,z,.083,.24,.401,tone);
  }
  for(let j=-1;j<=1;j++){
    box(0,1.27,1.27*j,1.43,.27,1.19,0xb4773b);
    for(let i=0;i<9;i++)
      leaf((i%3-1)*.39,1.43+(i===4?.22:0),j*1.27+(Math.floor(i/3)-1)*.29,
        .39,.34,.37,j===-1?0xffba2f:j?0x84a049:0xff7822);
  }
}

export function villages(kit,s,rand){
  const c=kit.c,L=c.length;
  const main=kit.batch('cartoixa');
  // Set the bell tower across the square, clear of the high chase
  // camera as it swings outward over the back of the leading cars.
  church(main,s.cartoixa+36,-26,-.17,true);main.done();
  const avenue=kit.batch('taronges');
  for(const side of signs){
    stall(avenue.frame(s.soller+99,side*9.28),side,side===1?0xba4220:0x207b76);
    const trees=avenue.frame(s.soller+138,side*12.41);
    trees.rod(0,1.93,0,.39,4,.38,0x673718);
    trees.leaf(0,4.24,0,4.13,3.74,4.15,0x508437);
    for(let i=0;i<19;i++){
      const a=2.4*i,r=1.23+.54*Math.sin(i*.58);
      trees.leaf(Math.cos(a)*r,3.37+.35*(i%7),Math.sin(a)*r,.26,.25,.25,0xf59121);
    }
  }
  avenue.done();
  const plaza=kit.batch('miranda');
  church(plaza,L+33,-16,-.34,false);
  // Keep the stand, timing arch, result board and braking apron clear.
  // The oratory frames the sea beyond the gate, above the belvedere.
  for(const side of signs){
    for(let i=0;i<5;i++){
      const z=L-64+8.24*i;
      const f=plaza.frame(z,side*9.44);
      f.rod(0,.19,0,2.63,.53,2.63,0xba8756);
      f.rod(0,.48,0,2.82,.16,2.82,limestone);
      f.leaf(0,1.04,0,2.41,1.73,2.38,i%2?0x8e9d41:0x4f742e);
      if(i%2===1)streetLamp(plaza.frame(z+2.67,side*9.41),side);
    }
    const rail=plaza.frame(L+22,side*11.42);
    for(const y of [.27,1.13])rail.box(0,y,0,7.43,.17,.21,limestone);
    for(let i=-6;i<=6;i++)rail.rod(i*.56,.7,0,.119,.82,.119,cream);
    for(let i=0;i<3;i++){
      const x=side*(7.82+i*3.6);
      const f=plaza.frame(L+22,x);
      f.rod(0,1.33,0,.66,3.48,.66,limestone);
      f.rod(0,3.1,0,.94,.27,.94,cream);
      f.leaf(0,3.58,0,.89,.92,.9,limestone);
    }
    if(side===1){
      const f=plaza.frame(L-38,side*13);
      f.rod(0,1.08,0,6.02,.71,6.02,0xd6ba8c);
      f.rod(0,.4,0,5.49,1.39,5.49,0xb69d79);
      f.rod(0,1.47,0,5.46,.18,5.46,0x4ba49a);
      f.rod(0,2.31,0,.64,1.88,.64,0xe8c69b);
      f.cone(0,3.08,0,3.28,.51,3.28,cream);
      f.rod(0,3.55,0,.28,1.14,.28,0xa58b6a);
    }
  }
  for(let i=0;i<3;i++){
    const f=plaza.frame(L-43+i*8.21,-12.51);
    f.box(0,.53,0,.81,.17,2.91,0x8c5633);
    f.box(-.38,.93,0,.11,.83,2.94,0x9f663d);
    for(const end of signs)f.box(0,.22,end*1.11,.64,.45,.14,iron);
  }
  const stalls=[0xd8472b,0x278078,0xe99d37];
  for(let i=0;i<3;i++){
    stall(plaza.frame(L-65+i*6.2,-12.12,0,-.27),-1,stalls[i]);
    stall(plaza.frame(L+26+i*6.4,11.17,0,.14),1,stalls[2-i]);
  }
  for(let i=0;i<7;i++){
    const z=L-67+i*9.92;
    house(plaza.frame(z,-20.63),-1,9.77,true,false,rand);
    if(i>=3)house(plaza.frame(z,21.79),1,9.74,true,false,rand);
  }
  // Seaward façade raised behind the orange stalls. Its gap frames the
  // lighthouse rather than boxing in the plaza at the finish.
  for(let i=0;i<3;i++)house(plaza.frame(L+41.65,14.6+i*8.71,0,-1.57),1,8.61,true,false,rand);
  plaza.done();
  function street(from,to,side,port=false,far=false){
    const b=kit.batch(port?'marina':far?'turons':'poble');
    let m=from;
    while(m<to-3.1){
      const width=7.15+1.98*rand();
      const p=c.at(m/L),q=c.at((m+3)/L);
      const k=Math.atan2(Math.sin(q.heading-p.heading),Math.cos(q.heading-p.heading))/3;
      const depth=width*Math.max(.74,1-k*side*12),center=m+width*.5;
      const edge=c.widthAt(center/L)*.5;
      const x=side*(edge+(far?13.1:3.21)+.74*rand());
      const pos=c.at(center/L,x),g=kit.terrain(pos.x,pos.z);
      if(g.d>2&&Math.abs(g.height-pos.y)<10){
        const f=b.frame(center,x,g.height-pos.y);
        const clear=signs.every(s=>{
          const v=f.point(6.38*side,0,s*depth/2);
          return kit.terrain(v.x,v.z).d>1.6;
        });
        if(clear)house(f,side,depth,port,far,rand);
      }
      m+=width+.29+(rand()<.15?3.81:0);
    }
    b.done();
  }
  for(const side of signs){
    street(22,side===1?143:94,side);
    street(side===1?157:169,312,side);
    street(28,81,side,false,true);
    street(s.soller-49,s.soller+94,side);
    street(s.soller+139,s.soller+253,side);
    street(s.soller-42,s.soller+62,side,false,true);
    street(s.soller+152,s.soller+239,side,false,true);
  }
  for(let m=s.port-42;m<L-76;m+=125){
    street(m,Math.min(L-76,m+125),-1,true);
    street(m,Math.min(L-74,m+125),-1,true,true);
  }
  for(const [a,b] of [[32,269],[s.soller-47,s.soller+226],[s.port-21,L-45]]){
    const lamps=kit.batch('fanals');
    for(let m=a;m<b;m+=28.5){
      if(m>s.soller+95&&m<s.soller+141)continue;
      const side=m>s.port||Math.sin(m)>.1?-1:1;
      streetLamp(lamps.frame(m,side*(c.widthAt(m/L)*.5+1.27)),side);
    }
    lamps.done();
  }
}
