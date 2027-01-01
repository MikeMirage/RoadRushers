// Snapshot the approved offline atlas for a migration. Print to stdout only.
// After release, put any new snapshot into a NEW migration.
import world from '../web/daily/countries.json' with {type:'json'};
import islands from '../web/daily/spain.json' with {type:'json'};
import port from '../web/daily/zones.json' with {type:'json'};
import {pathToFileURL} from 'node:url';

export function zoneRows(){
  const rows=world.map(([country,continent])=>['country',country,continent]);
  rows.push(['region',islands.region[0],port.levels.country[0]]);
  for(const [city,,,towns] of islands.municipalities){
    rows.push(['city',city,islands.region[0]]);
    for(const [town] of towns)rows.push(['town',town,city]);
  }
  for(const street of port.streets)if(street.id)rows.push(['street',street.id,port.levels.town[0]]);
  if(rows.some(row=>row.some(value=>!/^[A-Za-z0-9]+$/.test(value))))throw Error('Invalid map id');
  return rows.map(row=>" ('"+row.join("','")+"')").join(',\n')+';';
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(zoneRows());
