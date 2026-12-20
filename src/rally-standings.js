import {centiseconds,estimatedStanding} from './results.js';
import {formatTime} from './physics.js';
import {paintPRL} from './feather-flags.js';

// Use the same default lap table, local PB, ties and pinned 51st as Top 50 IA.
// Race position and the total time on the preceding slate are independent.
export function finishStandings(report){
  if(!report.complete||report.developerCourse||report.practiceSection||report.leaderboard?.status!=='ready')return null;
  const {rows,player}=estimatedStanding(report.leaderboard.entries,'lap',report.personalBest);
  if(!player||rows.length<3)return null;
  if(!rows.includes(player))rows.push(player);
  const start=Math.max(0,Math.min(rows.indexOf(player)-4,rows.length-8));
  return {player,nearby:rows.slice(start,start+8),podium:rows.slice(0,3)};
}

// The two adjoining square pages occupy the part of the 3D screen visible
// in portrait. Print once, then pan across them entirely on the GPU.
export function paintStandings({player,nearby,podium}){
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=768;
  const g=canvas.getContext('2d');
  const white='#f6fbff',muted='#a7c6ee',lime='#ceff43',navy='#06132a';
  const type=(word,x,y,size,width,ink=white,align='left',display=false)=>{
    g.font=display?'italic 900 '+size+'px "Barlow Condensed",sans-serif':'700 '+size+'px "DM Sans",sans-serif';
    g.textAlign=align;g.textBaseline='middle';g.fillStyle=ink;
    g.fillText(word,x,y,width);
  };
  const strip=(x,y,w,h,ink)=>{
    g.fillStyle=ink;g.beginPath();g.moveTo(x+12,y);g.lineTo(x+w,y);
    g.lineTo(x+w-12,y+h);g.lineTo(x,y+h);g.fill();
  };
  const rule=y=>{
    g.fillStyle='#0099ff';g.fillRect(41,y,343,6);
    g.fillStyle='#ff2145';g.fillRect(384,y,343,6);
  };
  const position=row=>String(row.rank).padStart(2,'0');
  const header=title=>{
    paintPRL(g,117,75,137);
    type(title,384,70,79,270,white,'center',true);
    for(let i=0;i<3;i++)strip(618+i*32,52,33,46,['#007bea','#fafcff','#ff234a'][i]);
    rule(133);
  };
  header('TOP 50');
  type('POS.',100,177,24,88,muted,'center');
  type('PILOTO',173,177,24,235,muted);
  type('VUELTA',691,177,24,208,muted,'right');
  nearby.forEach((row,i)=>{
    const y=241+i*65,own=row.isPlayer;
    strip(40,y-31,688,61,own?lime:i%2?'#102242':'#182e54');
    type(position(row),100,y-2,43,80,own?navy:muted,'center',true);
    type(row.name,173,y,35,299,own?navy:white);
    if(own)type('RÉCORD LOCAL',250,y,23,211,navy);
    type(formatTime(row.time),691,y,37,202,own?navy:white,'right');
  });

  g.translate(768,0);
  header('TOP 3');
  type('RÉCORDS DE PISTA',384,201,65,630,white,'center',true);
  const medals=['#ffc848','#c9dcfa','#ff9460'];
  podium.forEach((row,i)=>{
    const y=321+i*117,own=row.isPlayer,medal=medals[row.rank-1];
    strip(40,y-51,688,102,own?lime:'#142a4b');
    strip(40,y-51,118,102,medal);
    type(position(row),98,y-4,63,90,navy,'center',true);
    type(row.name,183,y,37,284,own?navy:white);
    type(formatTime(row.time),692,y,46,216,own?navy:white,'right');
  });
  const gap=centiseconds(player.time)-centiseconds(podium[2].time);
  const line=gap>0?'A '+(gap/100).toFixed(2)+' S DEL PODIO':player.rank===1?'¡MEJOR TIEMPO!':'¡ESTÁS EN EL PODIO!';
  type(line,384,682,47,660,lime,'center',true);
  return canvas;
}
