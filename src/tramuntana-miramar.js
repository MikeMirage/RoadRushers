// Faceted belvedere with a dry stone retaining wall. The seaward
// parapet follows the spur raised by the shoreline profile.
function terrace(b,frame){
  const {point,angle,box,rod,leaf}=frame;
  const rim=[[-5.9,-6.91],[-2.4,-7.24],[.92,-7.54],[3.81,-6.91],
    [5.87,-5.45],[6.93,-2.49],[6.98,1.87],[5.56,5.61],
    [2.57,7.06],[-.63,7.36],[-5.92,6.8]];
  const iron=0x3a473f,cream=0xe8d4aa;
  for(let i=0;i<rim.length;i++){
    const [x,z]=rim[i],[u,w]=rim[(i+1)%rim.length];
    const length=Math.hypot(x-u,z-w),yaw=Math.atan2(u-x,w-z);
    const cx=(x+u)*.5,cz=(z+w)*.5;
    b.place('pedra',point(cx,-.96,cz),.58,3.11,length+.21,0xac9273,0,0,angle+yaw);
    box(cx,.68,cz,.73,.21,length+.23,cream,0,0,yaw);
    if(i===rim.length-1)continue;
    box(x,1.09,z,.48,.97,.48,cream,0,0,yaw);
    box(x,1.57,z,.57,.14,.54,0xffebc6,0,0,yaw);
    if(i===1)continue;
    box(cx,1.48,cz,.11,.094,length,iron,0,0,yaw);
    box(cx,.93,cz,.064,.061,length,iron,0,0,yaw);
    for(let j=.35;j<length-.23;j+=.36)
      box(x+(u-x)*j/length,1.18,z+(w-z)*j/length,.054,.61,.056,iron);
  }
  // The paving extends under the lowest step and between the columns.
  box(-.37,.12,0,10.77,.88,13.97,0xd8ba8a);
  box(5.59,.13,0,2.47,.83,7.24,0xd8ba8a);
  rod(.51,.27,0,12.56,.59,13.36,0xe9ce9f);
  for(const side of [-1,1]){
    for(let j=0;j<7;j++){
      const x=-4.51+j*1.31,z=(5.86+.16*Math.sin(j*4))*side;
      if(side<0&&j===3)continue;
      box(x,.67,z,1.29,.32,1.18,0xb39f7d);
      leaf(x,.97,z,1.51,.89,1.22,j%2===1?0x788741:0x5a6e36);
      if(j%3===1)leaf(x-.16,1.24,z+.12,.77,.55,.78,side<0?0xb64c45:0xba4560);
    }
    const z=4.27*side;
    rod(-4.86,.91,z,.83,.69,.83,0xb16d43);
    rod(-4.86,1.23,z,.98,.18,.98,0xd6844d);
    leaf(-4.86,1.55,z,1.41,1.46,1.38,0x526b3e);
  }
  for(let j=0;j<4;j++)box(-6.28+j*.31,-.15+j*.19,0,1.04,.28,4.12,cream);
  for(const [x,z,h] of [[4.7,-4.2,5.15],[5.36,-2.91,3.74],[4.21,4.59,5.88],[3.11,5.16,4.08]]){
    rod(x,1.2,z,.32,1.25,.32,0x67503a);
    leaf(x,.84+h*.43,z,1.29,h*.82,1.26,0x263d2a);
    leaf(x,1.08+h*.65,z,1.01,h*.85,1.03,0x445831);
  }
}

// Start at the gap in the roadside parapet. The lower flight runs
// along the contour before turning towards the opening in the railing.
function garden(b,frame){
  const {point,angle,box,leaf}=frame;
  const paths=[[-6.02,-22.9,-2.1],[-5.15,-19.36,-1.74],[-4.18,-16.3,-1.09],
    [-2.73,-13.4,-.47],[-1.1,-10.55,.09],[-.77,-7.15,.79]];
  for(let k=1;k<paths.length;k++){
    const [x,z,y]=paths[k-1],[u,v,h]=paths[k];
    const yaw=Math.atan2(u-x,v-z),length=Math.hypot(u-x,v-z),n=k===1?2:4;
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,cx=x+(u-x)*t,cz=z+(v-z)*t,cy=y+(h-y)*(j+1)/n;
      b.place('pedra',point(cx,cy-.94,cz),1.37,1.88,length/n+.09,0xc6a27d,0,0,angle+yaw);
      box(cx,cy,cz,1.52,.11,length/n+.04,j%2?0xedd6b3:0xf4e3c0,0,0,yaw);
    }
    const cx=(x+u)*.5+.88*Math.cos(yaw),cz=(z+v)*.5-.88*Math.sin(yaw),cy=(y+h)*.5;
    const pitch=-Math.atan2(h-y,length);
    b.place('pedra',point(cx,cy-.55,cz),.46,1.97,length+.4,0xba9c7c,0,pitch,angle+yaw);
    box(cx,cy+.45,cz,.57,.16,length+.45,0xd1ba97,0,pitch,yaw);
  }
  box(-6.32,-2.28,-22.82,2.84,.31,1.61,0xdfc59b);
  box(-6.03,-2.14,-22.82,1.88,.26,1.54,0xecd4b1);
  // Stairside oleanders, rosemary, cypresses and two stone pines.
  for(const [x,z,y,r] of [[4.65,-13.3,-2,1.26],[6.4,11.3,-1.48,1.76],[.5,16.4,-.37,1.31]])
    b.place('pi',point(x,y,z),r,1.13*r,r,0x657644,0,0,x);
  for(const [x,z,y] of [[.45,-14.2,-1],[2.41,-11,-.63],[-1.36,-17,-1.73],
    [2.5,-8.58,-.55],[1.32,8.74,-.16],[4.37,9.69,-.52],[-4.61,-10.68,-1.01],
    [-3.47,-8.19,-.86],[-5.22,-13.56,-1.36]]){
    for(let j=0;j<5;j++){
      const k=2.4*j;
      leaf(x+.94*Math.cos(k),y+.47+.32*Math.sin(1.47*j),z+.69*Math.sin(k),
        1.71,1.21,1.64,j%2?0x708341:0x5f7239);
      if(j%2&&x>-2)leaf(x+.64*Math.cos(k),y+.94+.26*Math.sin(1.47*j),z+.67*Math.sin(k),
        .69,.61,.64,y<-.7?0xc95650:0xff9551);
    }
  }
}

export function mirador(kit,s){
  const b=kit.batch('son-marroig');
  const frame=b.frame(s.miramar+297,14.11);
  const {box,rod,cone}=frame;
  terrace(b,frame);
  garden(b,frame);
  const cream=0xfff0d0;
  for(let i=0;i<4;i++)rod(0,.67+i*.22,0,10.11-.63*i,.28,10.11-.63*i,cream);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,n=3.19,x=n*Math.sin(a),z=n*Math.cos(a);
    rod(x,3.68,z,.42,4.62,.42,0xfff2dc);
    for(const y of [1.61,5.77,6.05])box(x,y,z,.71,.29,.71,cream,0,0,a);
    rod(x,1.86,z,.54,.23,.54,0xfbe9c8);
    rod(x,5.48,z,.59,.27,.59,0xf7e0c0);
  }
  rod(0,6.33,0,8.46,.57,8.46,cream);
  rod(0,6.67,0,8.82,.15,8.82,0xe3d6b8);
  cone(0,7.66,0,9.12,1.91,9.12,0xf9ede3);
  rod(0,8.91,0,.32,.77,.32,cream);
  b.done();
}
