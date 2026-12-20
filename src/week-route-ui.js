import {garageIcon} from './garage-icons.js';
import {clubIcon} from './club-ui.js';

const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const symbols=new Set(['race','upgrade','card','coin','grip','speed']);
const count=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;

function option({id,label,icon,hint}){
  return `<button type="button" data-week-action="${id}">
    ${garageIcon(symbols.has(icon)?icon:'race',22)}
    <span><b>${escape(label)}</b>${hint?`<small>${escape(hint)}</small>`:''}</span>
  </button>`;
}

// The seven route markers describe stages. Only the side trips are buttons.
export function renderWeekRoute(vm){
  if(!vm)return '';
  const size=7,done=vm.done||vm.completed===size;
  const completed=done?size:count(vm.completed,size);
  const step=done?size:count(vm.step,size)||completed+1;
  const total=count(vm.total,Number.MAX_SAFE_INTEGER),progress=count(vm.progress,total);
  const markers=Array.from({length:size},(_,i)=>{
    const n=i+1,status=n<=completed?'complete':n===step?'current':'next';
    return `<span data-week-stage="${n}" data-status="${status}">${status==='complete'?clubIcon('check'):n}</span>`;
  }).join('');
  const choices=(Array.isArray(vm.options)?vm.options:[]).filter(o=>o?.label&&typeof o.id==='string'&&/^[a-zA-Z0-9_-]+$/.test(o.id)).slice(0,2);
  return `<section class="week-route" aria-label="Ruta de siete etapas">
    <div class="week-legs" role="img" aria-label="${done?'7 etapas completadas':'Etapa '+step+' de 7'}">
      <b>${done?'Meta':'Etapas'}</b>${markers}${garageIcon('race',19)}
    </div>
    <div class="week-objective">
      <h2>${escape(vm.name)}</h2>
      ${!done&&total?`<strong aria-label="${progress} de ${total}">${progress} / ${total}</strong>`:''}
    </div>
    ${vm.subtitle?`<div class="week-task">${escape(vm.subtitle)}</div>`:''}
    ${vm.reward?`<div class="week-prize">${garageIcon(done?'installed':'arrow',15)}<span>${escape(vm.reward)}</span></div>`:''}
    ${choices.length?`<div class="week-options">${choices.map(option).join('')}</div>`:''}
  </section>`;
}
