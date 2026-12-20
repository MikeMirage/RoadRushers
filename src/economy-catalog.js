import { additions } from './collection-expansion.js';
// Explicit acquisition sources. Vehicle physics and geometry stay in the production catalogue.
export const groups={
 club:['coda','bambino','borough','kafer'],
 forest:['willy','apex'],
 mediterranean:['sovereign','gullwing','velo','c7-sport'],
 desert:['deuce','mustang','charger'],
 winter:['hachiro','fairwind','boxer','delta','trailmaster'],
 pyrenees:['gelande','stratos','turbine','dune'],
 reunion:['superbird','neun','miura','viper'],
 tokyo:['hakone','aichi','rotor','midori','rosso','cuneo'],
 bund:['testa','woking','molsheim','modena','enduro','volt'],
};
export const icon=new Set(['velo','gullwing','dune','rosso','woking','molsheim','modena','volt']);
export const special=new Set(['apex','c7-sport','sovereign','boxer','delta','stratos','turbine','gelande','viper','hakone','aichi','midori','cuneo','testa','enduro']);
for(const {id,league,rarity} of additions){
  groups[league].push(id);
  if(rarity==='icon')icon.add(id);
  if(rarity==='special')special.add(id);
}
export const band=id=>icon.has(id)?'icon':special.has(id)?'special':'series';
