import {clock} from './calendar.js';
import {flag} from './globe.js';
import './leader.css';

function node(tag, name, text) {
  const part = document.createElement(tag);
  part.className = name;
  if (text != null) part.textContent = text;
  return part;
}

function pilot(row, heading) {
  const name = node('span','dw-pilot');
  if (typeof row.country === 'string' && /^[A-Z]{2}$/.test(row.country)) {
    const badge = node('i','dw-nation');
    badge.setAttribute('role','img');
    badge.setAttribute('aria-label',row.country);
    badge.innerHTML = flag('country',{country:row.country});
    name.append(badge);
  }
  name.append(node('bdi','dw-driver',row.mine && !heading ? 'Tú' : row.nickname || (row.mine ? 'Tú' : 'Piloto')));
  return name;
}

// Read only fields disclosed for this row. Local rankings can omit all three details.
export function leader(row, car) {
  const panel = node('section','dw-leader');
  panel.setAttribute('aria-label','Líder de la clasificación');
  const podium = node('div','dw-podium');
  const ribbon = node('div','dw-ribbon');
  ribbon.append(node('b','dw-first','P1'),node('strong','dw-champ',row.mine ? 'Lideras' : 'Líder'));
  podium.append(ribbon,pilot(row,true));
  if (car?.model) {
    const image = node('img','dw-champion-car');
    image.alt = '';
    image.src = import.meta.env.BASE_URL+'assets/prl/shots/'+car.model+'/ataque.webp';
    image.onerror = () => { image.remove(); panel.classList.remove('dw-illustrated'); };
    panel.classList.add('dw-illustrated');
    podium.append(node('div','dw-champion-model',car.modelName),image);
  }
  panel.append(podium);
  if (Number.isInteger(row.ms) && row.ms > 0) {
    const times = node('div','dw-records');
    for (const [label,ms] of [['Récord',row.ms],['Tiempo a batir',row.ms - 1]]) {
      const field = node('div','dw-record');
      field.append(node('small','',label),node('strong','',clock(ms)));
      times.append(field);
    }
    panel.append(times);
  } else podium.append(node('div','dw-hidden-time','Tiempo privado'));
  return panel;
}

export function rankingRow(row, car) {
  const line = node('div',row.mine ? 'dw-ranking-row dw-me' : 'dw-ranking-row');
  line.append(node('span','dw-position','#'+row.place),pilot(row,false));
  if (car) line.append(node('span','dw-row-car',car.modelName));
  line.append(node('time','dw-row-time',clock(row.ms)));
  return line;
}
