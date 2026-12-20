import {route,line,bend,zone} from './mallorca-route.js';
import {smoothStep as smooth} from './rally-stage.js';

export const tramuntanaSections={
  cartoixa:'La Cartoixa', miramar:'Miramar', foradada:'Sa Foradada', marges:'Olivares de Deià',
  soller:'Tranvía de Sóller', coll:'Coll de Sóller', cim:'Bajada del Coll', port:'Port de Sóller'
};

// A compressed scenic stage. The pass is folded back between the town
// and the port, with a level approach to the railway and a flat run-out.
export function tramuntanaCourse(){
  const {part,build}=route('tramuntana','Serra de Tramuntana',
    'Valldemossa · Coll de Sóller · Port de Sóller','Experto',false);
  part('salida','asphalt',line(112));
  // Ease the opening S so that the grid can fan out. Each bend keeps
  // its arc length and the three bearings still cancel at the exit.
  part('cartoixa','asphalt',bend(-40,54.4,2),bend(72,42,4),bend(-32,63.25,2),line(63,5,.92),
    bend(71,35,4),bend(-116,29,6),bend(45,45,3));
  part('miramar','asphalt',line(158,19),bend(-57,45,4),bend(118,32,5),line(49,4),bend(-104,38,5),
    bend(43,59,3),line(113,-8,.97));
  part('foradada','asphalt',bend(-72,49,-6),bend(138,31,-5),line(53,5),
    bend(-111,41,7),line(78,6),bend(83,34,3),bend(-38,69,-4),line(126,-15));
  part('marges','asphalt',bend(65,38,-5),bend(-126,28,-6),bend(61,44,-5),
    line(103,-12,.91),bend(-81,35,-4),bend(119,30,-6),bend(-38,48,-3),line(53,-4));
  part('soller','asphalt',line(175),bend(74,31),bend(-106,30,3),bend(32,47,2),line(109,15,.89));
  // Face across the slope. Each successive switchback traverses a
  // little less of the ridge, tightening to the innermost R21 corner.
  part('coll','asphalt',bend(-77,38,6),line(83,12),bend(157,27,6),line(97,13),
    bend(-164,25,5),line(76,10),bend(151,24,5),line(62,8),bend(-145,21,5),
    line(43,6),bend(154,23,4),line(47,4),bend(-76,40,2));
  part('cim','asphalt',line(121,-16,1.02),bend(74,43,-6),line(76,-9),bend(-156,27,-7),
    line(88,-12),bend(161,23,-7),line(63,-8),bend(-139,26,-8),bend(60,54,-6),
    line(133,-15),bend(-49,49,-3),bend(109,34,-5),bend(-60,40,-3),line(96,-5,.93));
  part('port','asphalt',line(91),bend(-54,42),line(99),bend(90,34),bend(-36,53),line(119,0,1));
  return build();
}

export function tramuntanaSection(c,m,s){
  const first=zone(m,-120,s.miramar-76,54);
  const town=zone(m,s.soller-34,s.coll-114,48);
  const port=zone(m,s.port-48,c.length+110,49);
  const coast=zone(m,s.miramar+56,s.marges+101,100);
  const dock=zone(m,s.port+12,c.length-54,50);
  return {
    coast:coast+dock,urban:first+town+port,cobble:first+town+port,
    tunnel:zone(m,s.soller+104,s.soller+132,2),
    coastRoad:coast,dock,terrace:zone(m,s.marges-176,s.soller-91,71),
    climb:zone(m,s.coll-59,s.port-116,55)
  };
}

export function tramuntanaGround(section,x){
  const {m,half,coastRoad,dock,urban,climb,terrace,elevation}=section;
  const d=Math.abs(x)-half;
  if(d<=0)return 0;
  const verge=smooth(.3,3.3,d);
  const rough=.20*Math.sin(.29*m+x*.45)+.13*Math.cos(x+.51*m);
  const inland=(1-urban)*(.33+rough)*verge+smooth(5,28,d)*
    (3.5+3.1*Math.cos(.053*m-x*.347)+1.3*Math.sin(.19*m+x*.38))*(1-urban*.86);
  if(x>0){
    // Below the high cliffs, three narrow olive terraces step down
    // towards the sea. Their lip and the stones share the same datum.
    const drop=coastRoad*smooth(1.2+14*terrace,17.4+13*terrace+3*Math.sin(.079*m),d)+dock*smooth(3.5,5.1,d);
    const shelf=smooth(1.8,3.3,d)+smooth(7,8.4,d)+smooth(13.4,15,d);
    const bed=inland*(1-climb*.81)*(1-.89*terrace)-smooth(2,24,d)*climb*4.6-2.1*shelf*terrace;
    return bed*(1-drop)-(elevation+4.5)*drop;
  }
  const cliff=coastRoad*smooth(1.4,18,d)*(12+6*Math.sin(.066*m)+5*Math.cos(.19*m));
  const tiers=smooth(1.6,3.3,d)+smooth(7.2,9,d)+smooth(13.4,15,d);
  const stepped=terrace*(1-smooth(18,43,d));
  return inland*(1-.85*stepped)+cliff*(1-.95*stepped)+tiers*(1.94*terrace+1.68*climb);
}
