import {pocketLayouts} from './pocket-layouts.js';

const tau=2*Math.PI;
export const gpHeight=(gp,x,z)=>{
  if(!gp||x<=30)return 0;
  const t=(x-30)*gp.roll;
  return gp.rise*(.5-.5*Math.cos(t))*(.76+.24*Math.sin(z*gp.wave+gp.phase));
};

// Local coordinates only. Fit tangent arcs to the painted line while leaving
// a little of each straight for the player to change steering direction.
function build(row,index){
  const [slug,name,region,note,theme,rise,width,vertices]=row;
  const xmax=Math.max(...vertices.map(p=>p[0]));
  const crest=theme==='canyon'?.87:index%3===0?.68:.84;
  const gp={slug,theme,note,region,rise,roll:Math.PI/(xmax*crest),
    wave:tau/(420+(index%4)*57),phase:index*1.92,seed:7169+233*index};
  const points=[[0,0]],turns=[];
  let metres=0,last=points[0];
  const append=(x,z)=>{
    const d=Math.hypot(x-last[0],z-last[1],gpHeight(gp,x,z)-gpHeight(gp,...last));
    if(d<.001)return;
    metres+=d;
    last=[x,z];points.push(last);
  };
  const line=(x,z)=>{
    const [ax,az]=last;
    const n=Math.ceil(Math.hypot(x-ax,z-az)/6);
    for(let j=1;j<=n;j++)append(ax+(x-ax)*j/n,az+(z-az)*j/n);
  };
  for(const [i,[x,z,wanted]] of vertices.entries()){
    const [ax,az]=vertices[i-1]??points[0],[bx,bz]=vertices[i+1]??points[0];
    const a=Math.atan2(x-ax,z-az),b=Math.atan2(bx-x,bz-z);
    const angle=Math.atan2(Math.sin(b-a),Math.cos(b-a));
    if(Math.abs(angle)<.035){line(x,z);continue;}
    const tangent=Math.tan(Math.abs(angle)/2);
    const run=Math.min(wanted*tangent,Math.hypot(x-ax,z-az)*.475,Math.hypot(bx-x,bz-z)*.475);
    const r=run/tangent,side=Math.sign(angle);
    const x0=x-run*Math.sin(a),z0=z-run*Math.cos(a);
    line(x0,z0);
    const start=metres,steps=Math.max(5,Math.ceil(Math.abs(angle)*r/4));
    for(let j=1;j<=steps;j++){
      const h=a+angle*j/steps;
      append(x0+side*r*(Math.cos(a)-Math.cos(h)),z0+side*r*(Math.sin(h)-Math.sin(a)));
    }
    turns.push({start,end:metres,r,side,angle});
  }
  line(0,0);points.pop();
  const L=metres,curves=[],runoff=[],tyres=[],braking=[],boards=[];
  // Keep the garage wall and grid on their 12 m apron. Open a second
  // line before heavy braking, then ease back in through the tighter arcs.
  const widths=[[0,12],[74/L,12]];
  for(const [i,t] of turns.entries()){
    const {start,end,r,side}=t;
    const room=start-(turns[i-1]?.end??turns.at(-1).end-L);
    const middle=(start+end)/2;
    curves.push([start,end,side]);
    if(room>85&&start>130)widths.push([(start-39)/L,Math.min(17,width+1)]);
    widths.push([middle/L,r<37?Math.max(width-1,14):width]);
    if(Math.abs(t.angle)>.45){
      runoff.push([start-3,end+3,-side,Math.min(4,r*.085)]);
      if(r<60)tyres.push([middle-8,middle+9,-side]);
      if(room>65){
        const first=i===0?Math.min(150,Math.floor((start-12)/50)*50):Math.min(150,Math.floor(room/50)*50);
        if(first>=50)braking.push([start,first]);
      }
      if(room>60)boards.push(start-22);
    }
  }
  widths.push([1-175/L,12],[1,12]);
  gp.length=Math.round(L);
  gp.relief=Math.round(Math.max(...points.map(([x,z])=>gpHeight(gp,x,z))));
  gp.turns=turns.map(t=>({s:(t.start+t.end)*.5,r:t.r,side:t.side}));
  const pro={name,width:12,grid:{back:45,aim:85},slope:0,
    pit:{entry:-214,wall:-138,box:-6,end:52,exit:116,lane:-12,fast:-9.1,limit:60},
    widths:widths.map(([u,w])=>[u*L,w]),curves,runoff,tyres,braking,boards,
    stands:[-81,-17,47],bridges:[20],pocket:gp};
  return {id:'gp-pocket-'+slug,name,region:'GP Pocket · '+region,points,closed:true,width:12,
    widthProfile:widths.map(([u,w])=>[u,w/12]),pro,subtitle:region+' · '+turns.length+' curvas · Boxes',
    difficulty:'GP Pocket',surface:'asphalt',weather:['dunes','fair','vine','cliffs'].includes(theme)?'sunset':'clear',
    zones:[],biome:'meadow',sky:'#a1d4fb',ground:'#81b347'};
}

let catalogue;
export function pocketTracks(){
  return catalogue??=pocketLayouts.map(build);
}
export function pocketCourse(id){return pocketTracks().find(t=>t.id===id);}
