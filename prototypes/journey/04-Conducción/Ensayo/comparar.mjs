import {readFileSync as read, writeFileSync as write} from 'node:fs';
const file=k=>new URL('../'+k,import.meta.url);
const data=read(file('Comparativa.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(line=>line.split(';'));
const css=read(file('Ensayo/comparar.in'),'utf8');
if(data.length!==800||data.some(row=>row.length!==14))throw Error('Comprueba Comparativa.csv');
const text=css.replace('__ROWS__',()=>JSON.stringify(data).replaceAll('<','\\u003c'));
write(file('Comparar.html'),text);
