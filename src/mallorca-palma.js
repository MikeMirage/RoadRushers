import {route,line,bend,zone} from './mallorca-route.js';
import {smoothStep as smooth} from './rally-stage.js';

export const palmaSections={
  marina:'El Moll',seu:'La Seu',portella:'Pujada de la Portella',cort:'Plaça de Cort',
  born:'Passeig del Born',riera:'Passeig de Mallorca',baluard:'Es Baluard'
};

// East along the harbour, north up the city wall, west through the old
// town, then down the east bank of Sa Riera. Low camber on the waterfront
// keeps both pavements above the same tide mark, including at the apex.
export function palmaCourse(){
  const {part,build}=route('palma','Palma','Paseo Marítimo · La Seu y el casco antiguo','Técnico',true);
  part('salida','asphalt',line(124),bend(28,57,0,.024),bend(-62,45,0,-.032),bend(34,50,0,.028),line(58,0,1.1));
  part('marina','asphalt',bend(-53,48,0,-.027),bend(88,35,0,.033),bend(-35,54,0,-.027),line(85,0,1));
  // The diagonal points straight at the rose window. Only the second
  // turn reveals the full length of the south nave above the rampart.
  part('seu','asphalt',bend(-26,48,0,-.021),line(58),bend(26,100,0,.021),line(119,0,.94));
  part('portella','asphalt',line(38,0,.88),bend(-120,34,6),line(48,1,.81),
    bend(64,32,3),bend(-57,35,2),line(92),bend(75,36,1),bend(-75,39,-1),line(95,0,.86));
  part('cort','asphalt',bend(-67,39,2),line(53,0,.8),bend(49,36,2),bend(-119,27,2),bend(76,31,1),line(64,0,.91));
  part('born','asphalt',bend(64,47,-2),bend(-113,29,-1),bend(45,36,-3),line(72,0,1.07),
    bend(-55,36,-2),bend(78,31,-2),bend(-28,47),line(48,0,.91),bend(38,55,-2),
    bend(-76,35,-2),bend(38,44,-2),line(115,-2,1.02));
  // The two non-integer straights solve the closure in X and Z.
  part('riera','asphalt',bend(-87,42,-1),line(68.977),bend(-31,43,0,-.024),bend(31,85,0,.024),
    line(54,0,.97),bend(25,72,0,.021),bend(-25,80,0,-.021),line(58));
  part('baluard','asphalt',bend(45,48,0,.031),bend(-74,45,0,-.029),line(47,0,1),bend(-61,35,0,-.029),line(83.856));
  return build();
}

export function palmaSection(c,m,s){
  // Negative lateral coordinates are seaward. The canal, unlike open
  // water, needs a second bank for the opposite carriageway.
  const coast=zone(m,s.portella+41,s.baluard+124,39)-1;
  const stream=zone(m,s.riera+70,s.baluard-13,16);
  const cobble=zone(m,s.portella+54,s.born+139,16)+zone(m,s.riera+34,s.baluard+11,24);
  const park=zone(m,s.seu+113,s.portella-12,12);
  return {coast,stream,park,urban:1,cobble,tunnel:0};
}

export function palmaGround({half,coast,stream,park},x){
  const edge=Math.abs(x)-half;
  if(edge<=0)return 0;
  const pavement=.116*smooth(0,.58,edge);
  if(x>0)return pavement-3.2*park*zone(edge,4.8,10.6,1.73);
  const port=-coast*smooth(4.6,7.3,edge);
  const channel=stream*zone(edge,4.1,15.8,1.65);
  return pavement-3.45*(port+channel);
}
