// Screen-printed destination posters. Only league ids select artwork. No profile
// strings, random numbers or document-wide SVG ids.
const destinations={
  club:['#ff6048','#ffcd69','#174579','#131e44','Oasis y fiordo','M5 26h30l-4 6H10zM18 4h5l4 21H14zM14 9h13v4H14zM12 8l9-7 9 7z'],
  forest:['#1cb791','#e4ed89','#136559','#082f37','Entre abetos','M15 1L5 15h5L1 26h12v7h5v-7h11l-9-11h5zM29 7l-5 7 10 13h5l-6-9h4z'],
  mediterranean:['#2dc6dc','#ffdc89','#157cbc','#113767','Lagos y fiordos','M18 1v22H4zM21 5l14 18H21zM2 25h36l-7 7H10z'],
  desert:['#ef7734','#fff4a4','#b0442f','#541e32','Dunas del Sáhara','M1 30L17 6l13 24zM24 16l4-6 11 20h-6zM16 30h8L16 13z'],
  winter:['#7edfff','#edfdff','#4463b2','#151d55','Fiordos noruegos','M18 0h4v13l11-7 2 4-11 7 11 7-2 4-11-7v13h-4V21L7 28l-2-4 11-7-11-7 2-4 11 7z'],
  pyrenees:['#9666eb','#ffbec9','#594383','#222248','Pasos de montaña','M0 30L16 3l8 12 5-7 11 22zM10 19l6-4 5 4-5-10z'],
  reunion:['#fd435d','#ffbc52','#91314e','#271c3c','Selva brasileña','M2 31l12-17h11l13 17zM17 11L8 2l9 3 3 6zM22 11l3-10 7 3zM13 22l7-3 6 4-4-6h-5z'],
  tokyo:['#ff4baa','#feb0ce','#583479','#19183e','Monte Fuji','M1 4l19 3 19-3-3 7H4zM5 14h30v4H5zM9 12h5v21H9zM26 12h5v21h-5zM18 11h4v6h-4z'],
  bund:['#ffbb46','#fff2aa','#245379','#0a1b39','Rally mundial','M4 32V15h6v17zM15 32V8h4V1h2v7h4v24zM29 32V12l7-5v25z']
};
const path=(d,c)=>`<path fill="${c}" d="${d}"/>`;
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const ink='#0a1832',paper='#fff9df';
const competitionMarks={
  cup:'M10 1h20v7h8v3q0 10-12 11l-4 3v4h7v4H11v-4h7v-4l-4-3Q2 21 2 11V8h8zM6 12q1 5 6 6l-2-6zm28 0h-4l-2 6q5-1 6-6z',
  tournament:'M20 0l5 10 12 2-9 8 2 12-10-6-10 6 2-12-9-8 12-2z',
  challenge:'M15 0h10v4H15zM20 5a14 14 0 1 1-.01 0M20 9a10 10 0 1 0 .01 0M18 12h4v6l6 4-2 3-8-5z'
};
const eventColors={'club':'club','sport':'forest','pro':'desert','club-open':'mediterranean','sport-open':'pyrenees','masters-open':'bund','suzuka-record':'tokyo','roadster':'reunion','crono-oasis':'reunion','crono-fiordo':'tokyo','crono-macizo':'reunion'};
export function trophyDesign(event){
  if(!event)return null;
  const league=event.kind==='duel'||!!event.territoryId;
  const id=league?(event.territoryId??event.league):eventColors[event.id];
  if(!Object.hasOwn(destinations,id)||(!league&&!Object.hasOwn(competitionMarks,event.kind)))return null;
  return {key:(league?'league':event.kind)+'-'+id,tier:[0,1,2].includes(event.tier)?event.tier:0};
}
export function competitionCrest(event){
  if(event.territoryId)return shield(event.territoryId,'',false,'league');
  if(event.league)return '';
  const id=eventColors[event.id];
  if(!id||!competitionMarks[event.kind])return '';
  return shield(id,['I','II','III'][event.tier]||'I',false,event.kind);
}
export function crestStyle(key,kind){
  const [accent,light,mid,low,,glyph]=destinations[key];
  return {accent,light,mid,low,glyph:competitionMarks[kind]||glyph};
}
export function leagueCrest(level,locked=false){
  return shield(level.id,String(level.index+1).padStart(2,'0'),locked,'league');
}
function shield(key,mark,locked,kind){
  const {accent,light,glyph}=crestStyle(key,kind);
  return `<prl-crest class="pit-crest" aria-hidden="true" data-locked="${locked}" data-design="${key}" data-kind="${kind}" data-mark="${mark}"><svg viewBox="0 0 72 80">
    ${path('M2 10L36 1l34 9v31Q67 64 36 79 5 64 2 41Z',light)}
    ${path('M6 13l30-8 30 8v27Q64 60 36 74 8 60 6 40Z',ink)}
    ${path('M9 15l27-7 27 7v26L36 52 9 41Z',accent)}
    <g transform="translate(16 13)">${path(glyph,ink).replace('<path','<path fill-rule="evenodd"')}</g>
    <text x="36" y="66" fill="white" text-anchor="middle" font-size="23" font-family="Barlow Condensed,sans-serif" font-weight="800" font-style="italic">${mark}</text></svg></prl-crest>`;
}
const hill='M0 121L74 81l32 8 53-37 34 42 63-49 72 56 70-36 45 41 54-18 52 27 45-17 46 30v87H0Z';
const pine=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})">${path('M0 0l-9 23h4l-10 16h6l-11 17h17v10h6V56h17L9 39h6L5 23h4Z',c)}</g>`;
function landmark(id,mid,low,light){
  const far=d=>path(d,mid),near=d=>path(d,low),lit=d=>path(d,light);
  if(id==='club')return far('M0 131l222-33 49 10 36-8 36 31h297v60H0Z')+
    lit('M340 139h112l-98 4zm57 10h50l-27 3zm95-16h80l-58 2z')+
    near('M422 161l45-24 20-5 13-13 54-7 27-17 59-15v135H407Z')+
    path('M502 121l9-65h22l10 65z',paper)+path('M506 90l1-12h30l2 12zM509 66l1-11h24l1 11zM500 121l2-13h39l2 13z','#e82c42')+
    near('M506 55V41l16-12 16 12v14h5v5h-42v-5zM519 111h6v11h-6z')+lit('M511 43h22v11h-22zM510 44L321 21v24l189 7z')+
    near('M358 126l19-4 5 4zm15-7V91l-13 28zM409 118l9-10 6 3 11-6-11 10-6-3z');
  if(id==='forest')return far(hill)+repeat(25,i=>pine(8+26*i,80+(i*11%32),.7+(i%4)*.2,mid))+
    repeat(12,i=>pine(24+55*i,42+i*23%65,1.9-i%3*.4,low))+pine(520,14,2.55,low);
  if(id==='mediterranean')return far('M0 156L222 77 370 134h270v60H0Z')+
    near('M460 167l51-55 52-23 25-40 52-35v197H440Z')+
    repeat(14,i=>{
      const x=482+(i%5)*27+Math.floor(i/5)*19,y=118-(i%5)*11-Math.floor(i/5)*23;
      return path(`M${x} ${y}h25v26h-25z`,i%3?paper:light)+path(`M${x-3} ${y}l16-9 15 9z`,'#e34931')+near(`M${x+5} ${y+5}h5v9h-5zm10 0h5v9h-5z`);
    })+path('M414 85v55h-34zM418 100l22 40h-22zM379 144h64l-9 5h-46Z',paper);
  if(id==='desert')return far('M0 138Q143 54 312 112T640 78v140H0Z')+
    near('M416 145l97-105 105 105zM331 138l61-70 59 70Z')+
    path('M513 40l-12 99h-79zM392 68l-8 70h-53Z','#fbb458')+
    far('M0 155Q161 94 344 147T640 131v85H0Z')+lit('M346 140q148 45 280-7-111 60-280 7Z');
  if(id==='winter'||id==='pyrenees'){
    const fjord=id==='winter';
    return far(hill)+near('M243 157l118-94 41 31 96-77 87 73 55-29v151H228Z')+
      path('M313 101l48-38 41 31-34-12-14 10 4-12zM406 91l92-74 68 57-51-21 4 16-24-24-23 32 4-26z',paper)+
      (fjord?path('M290 127h209l-48 16 82 3-182 34z','#75ceef')+pine(550,64,1.7,low)+pine(580,28,2.3,low):
        lit('M479 154q50-48 13-52t14-27q-28 19-3 22t-6 52Z')+pine(580,82,1.35,low));
  }
  if(id==='reunion')return far(hill)+near('M270 164l164-65 40-45h54l33 38 79 47v76H270Z')+
    lit('M474 54h54l4 6-34-2-12 17-5-11-45 47zM504 59l18 26-8 9 34 28-46-26 8-13zM482 46l-37-30 31 13 11 15zM507 46l9-35 12 4z')+
    repeat(6,i=>pine(563+i*17,108+i%3*11,1,low));
  const neon=id==='tokyo';
  return repeat(25,i=>{
    const x=i*27,y=46+(i*139%71);
    return path(`M${x} ${y}h25v125h-25Z`,i%3?mid:low)+
      repeat(5,k=>path(`M${x+4} ${y+5+9*k}h${k%2?14:8}v3h-8Z`,(i+k)%3?low:light));
  })+(neon?near('M419 155l49-78 13-69 13 69 47 78h-21l-38-54-42 54zM456 69h50v11h-50zM468 42h25v7h-25z')+
    lit('M480 18h2l4 47h-10zM452 107h57l4 5h-65Z'):
    near('M470 156l13-101h5l13 101zM516 152V46l27-21v127Z')+
    repeat(2,i=>`<circle cx="486" cy="${56+i*44}" r="${11+i*6}" fill="${light}" stroke="${low}" stroke-width="5"/>`)+
    lit('M485 8h2v43h-2zM524 60l13-15v70h-13z'))+near('M0 139h640v75H0Z');
}

export function leagueArt(level){
  const [sky,light,mid,low,label]=destinations[level.id];
  return `<svg class="league-art" viewBox="0 0 640 210" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <path fill="${sky}" d="M0 0h640v210H0z"/><circle cx="398" cy="72" r="49" fill="${light}"/>
    ${path('M250 55h129l-94 4zm177-31h140l-95 4zm-82 56h120l-93 4z',paper)}
    ${landmark(level.id,mid,low,light)}
    ${path('M0 145l256-2q161 24 384 1v66H0Z',low)}
    ${path('M40 210Q680 140 333 138q430-3 110 72Z',paper)}
    ${path('M77 210Q655 143 351 138q381-2 58 72Z',ink)}
    ${path('M244 210Q594 142 362 138q239 4-89 72Z',sky)}
    ${repeat(8,i=>path(`M${538+i*14} ${165-i*2}l4-1v17h-4z`,light))}
    <title>${label}</title></svg>`;
}
export function leagueLabel(level){return destinations[level.id][4];}

// These are promotional race scenes. The selected car stays live in the grid.
export function duelShot(level){
  const id=Object.hasOwn(destinations,level?.id)?level.id:'club';
  return `<img class="duel-shot" alt="" width="1440" height="810" fetchpriority="high" src="${import.meta.env?.BASE_URL??'/'}assets/prl/duels/${id}.webp">`;
}
