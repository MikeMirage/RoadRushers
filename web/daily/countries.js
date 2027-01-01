// Natural Earth 5.1.1 • public domain. Generation and limits in docs/competitivo/paises.md.
import countries from './countries.json' with {type:'json'};

const continents={EU:'Europa',NA:'América del Norte',SA:'América del Sur',AS:'Asia',
  OC:'Oceanía',AF:'África',AN:'Antártida'};
const union=new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' '));

// Delta-coded rings in thousandths of a degree. Even/odd crossing includes holes.
// Test proximity on both sides of each edge, including collapsed rings (tiny islands).
function classify(data,x,y,scale,margin){
  let inside=false,i=0;
  function delta(){
    let n=0,shift=0,c;
    do{
      c=data.charCodeAt(i++)-63;
      n|=(c&31)<<shift;
      shift+=5;
    }while(c>=32);
    return n&1?~(n>>1):n>>1;
  }
  while(i<data.length){
    const firstX=delta(),firstY=delta();
    let ax=firstX,ay=firstY;
    for(;;){
      const last=i===data.length||data[i]==='.';
      const bx=last?firstX:ax+delta(),by=last?firstY:ay+delta();
      if((ay>y)!==(by>y) && x<ax+(bx-ax)*(y-ay)/(by-ay))inside=!inside;
      if(y>=Math.min(ay,by)-margin&&y<=Math.max(ay,by)+margin){
        const dx=(ax-x)*scale,dy=ay-y,u=(bx-ax)*scale,v=by-ay;
        const t=Math.max(0,Math.min(1,-(dx*u+dy*v)/(u*u+v*v||1)));
        if((dx+t*u)**2+(dy+t*v)**2<=margin**2)return 'edge';
      }
      if(last){i++;break;}
      ax=bx;ay=by;
    }
  }
  return inside?'in':'out';
}

export function countryAt(coords){
  const empty={zones:{},labels:{}};
  const {longitude,latitude,accuracy}=coords??{};
  if(![longitude,latitude,accuracy].every(Number.isFinite)||accuracy<=0||accuracy>5000
     ||Math.abs(latitude)>85||Math.abs(longitude)>180)return empty;
  // 110 m per millidegree, rounded down, plus a buffer for map simplification.
  const margin=(accuracy+1250)/110;
  const scale=Math.cos((Math.abs(latitude)+margin/1000)*Math.PI/180);
  if((180-Math.abs(longitude))*1000*scale<=margin)return empty;
  let match;
  for(const entry of countries){
    const where=classify(entry[3],longitude*1000,latitude*1000,scale,margin);
    if(where==='edge'||(where==='in'&&match))return empty;
    if(where==='in')match=entry;
  }
  if(!match)return empty;
  const [country,continent,name]=match;
  const zones={country,continent},labels={country:name,continent:continents[continent]};
  if(union.has(country)){
    zones.eu='EU';
    labels.eu='Unión Europea';
  }
  return {zones,labels};
}
