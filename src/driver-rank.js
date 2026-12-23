// XP thresholds are shared by the driver badge and competition licences.
const milestones=[
  ['Aficionado','b8cee5',[0,100,240,400,600]],
  ['Principiante','97f983',[850,1100,1350,1600,1850]],
  ['Amateur','8adfff',[2150,2450,2750,3050,3350]],
  ['Bronce','ffab74',[3700,4050,4400]],
  ['Plata','deebff',[4800,5200,5600]],
  ['Oro','ffcf53',[6050,6500,6950]],
  ['Platino','68f6ef',[7450,7950,8450]],
  ['Profesional','ff5559',[9050,9650,10250]],
  ['Leyenda','d2a6ff',[11000,11750]],
  ['Divinidad','efffff',[12600]],
  ['Insuperable','ffdb90',[13600]],
  ['PHANTOM','71faff',[15000]],
];
const oldRanks=milestones.flatMap(([name,tint,levels])=>levels.map((xp,i)=>({
  title:levels.length===1?name:name+' '+(i+1),tint:'#'+tint,xp
}))).map((rank,i)=>({
  ...rank,level:i+1,
  file:String(i+1).padStart(2,'0')+'-'+rank.title.toLowerCase().replace(' ','-')+'.webp'
}));

export const familyXP=[0,850,4200,11500,23000,40000,64000,96000,140000,192000,253000,325000];
export const RANKS=oldRanks.map((r,j)=>{
 const starts=[0,5,10,15,18,21,24,27,30,32,33,34];
 const tier=starts.findLastIndex(i=>j>=i),a=oldRanks[starts[tier]],b=oldRanks[starts[tier+1]];
 const xp=familyXP[tier]+(b?Math.round((r.xp-a.xp)/(b.xp-a.xp)*(familyXP[tier+1]-familyXP[tier])/10)*10:0);
 return {...r,tier,xp};
});
export function migrateXP(value){
 const j=oldRanks.findLastIndex(r=>r.xp<=value),next=oldRanks[j+1];
 const fraction=value-oldRanks[j].xp;
 return RANKS[j].xp+(next?Math.floor(fraction*(RANKS[j+1].xp-RANKS[j].xp)/(next.xp-oldRanks[j].xp)):fraction);
}

export function driverRank(xp){
  const rank=RANKS.findLast(r=>r.xp<=xp)??RANKS[0];
  const next=RANKS[rank.level];
  return {rank,next,progress:next?Math.max(0,Math.floor(100*(xp-rank.xp)/(next.xp-rank.xp))):100};
}

export function rankIcon(rank){
  return `<img class="prl-rank-icon" width="44" height="44" alt="" src="${import.meta.env?.BASE_URL??'/'}assets/prl/ranks/${rank.file}">`;
}

export function rankCard(s){
  const {rank,next,progress}=driverRank(s.xp);
  return `<section class="prl-rank-card" ${s.animations===false?"":"data-shine"} data-rank="${rank.level}" style="--metal:${rank.tint}" aria-label="Licencia de piloto">
    <button type="button" class="view-rank" data-view-rank aria-label="Ampliar ${rank.title}">${rankIcon(rank)}</button>
    <button type="button" class="rank-link" data-league-page="license"><small>Licencia de piloto</small><strong>${rank.title}</strong><span>Ver ascensos ›</span></button>
    <footer>${next?`<span>${next.title}</span><b>Faltan ${next.xp-s.xp} XP</b>
      <progress aria-label="Progreso hacia ${next.title}" value="${progress}" max="100"></progress>`:'<span>Rango máximo</span><b>Alcanzado</b>'}</footer>
  </section>`;
}

export function promotion(s,receipt){
  if(!(receipt.xp>0)||receipt.eligible===false||receipt.qualifying)return '';
  const {rank}=driverRank(s.xp);
  const previous=driverRank(s.xp-receipt.xp).rank;
  if(previous===rank)return '';
  return `<prl-rank-up class="prl-promotion" data-rank="${rank.level}" style="--metal:${rank.tint}" role="status" ${s.animations===false?'':'data-shine'}>
    ${rankIcon(rank)}<div><small>¡Ascenso de piloto!</small><strong>${rank.title}</strong></div>
    <span>Nv. ${rank.level}</span></prl-rank-up>`;
}
