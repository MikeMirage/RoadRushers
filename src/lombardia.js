// Abscisas en metros respecto al origen. Offset positivo a la izquierda.
export const lombardia={
 name:'Lombardia Veloce', width:10, slope:.0065, pit:{entry:-285,wall:-175,box:-12,end:158,exit:265,lane:-12,limit:60},
 stands:[-185,-119,-53,13,79,145,211,510,1720,3490,4700],
 // [principio, fin, lado del piano interior]. El exterior recibe grava.
 curves:[[598,639,-1],[642,688,1],[935,1370,-1],[1799,1856,1],[1860,1926,-1],[2160,2335,-1],[2508,2630,-1],[3605,3688,1],[3693,3795,-1],[3800,3890,1],[4750,5060,-1]],
 tyres:[[-405,-333,1],[562,633,1],[1780,1840,-1],[2210,2300,1],[2520,2600,1],[3570,3655,-1],[4780,4930,1]],
 bridges:[32,455,1640,3420,4560],boards:[-460,320,490,830,1420,1710,2050,2420,2900,3480,4130,4650,5170],
};

// Local WGS84 projection of it-1922 (Tomislav Bacinger, MIT).
// See public/licenses/f1-circuits.txt. Venue dimensions are PRL design values.
import points from './tracks/lombardia.json' with {type:'json'};
export const LOMBARDIA_ID='prl-lombardia-v1';
export const lombardiaCourse=()=>({
  id:LOMBARDIA_ID,name:lombardia.name,points,closed:true,width:lombardia.width,
  region:'Italia · Pro',subtitle:'Italia · 11 curvas · Boxes',difficulty:'Pro',
  surface:'asphalt',weather:'clear',zones:[],biome:'meadow',ground:'#719046',
  sky:'#a6d2f3',pro:lombardia
});
