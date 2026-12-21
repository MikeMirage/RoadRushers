import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const cars=JSON.parse(fs.readFileSync('../03-Campaña/catalogo.json')).modelos;
const config=[
 ['portada','Portada','Tres cuartos frontal','Colección'],
 ['ataque','Ataque','Cámara baja en el exterior','Duelo'],
 ['recta','Recta','Perfil a la altura del eje','Contrarreloj'],
 ['fuga','Fuga','Trasera a ras del suelo','Taller'],
 ['vertice','Vértice','Entrada a curva desde arriba','Cartas'],
 ['horquilla','Horquilla','Contravolante en la curva','Rally'],
 ['salida','Salida','Tres cuartos trasero desde arriba','Diarias'],
 ['pole','Pole','Frontal desde la parrilla','Previa']
];
const poses=config.map(c=>c[0]);
const priority=['fairwind','gold992','neun','borough','kaze240'];
const have=(id,hd=false)=>poses.every(p=>fs.existsSync('render/'+(hd?'hd/':'')+id+'/'+p+'.webp'));
const all=[...priority,...Object.keys(cars).filter(id=>!priority.includes(id)).sort((x,y)=>cars[x].name.localeCompare(cars[y].name))];
const baseline=id=>{
 const hd=have(id,true);
 const file='render/'+(hd?'hd/':'')+id+'/qa.json';
 const frames=JSON.parse(fs.readFileSync(file,'utf8')).frames;
 return poses.map(p=>{const y=frames.find(f=>f.pose===p).box[3];return +((2*y/(hd?545:198))-1).toFixed(4)});
};
const models=all.filter(id=>have(id)).map(id=>({id,name:id==='gold992'?'Karrera 992 · Vektor Sprint':cars[id].name,hd:have(id,true),base:baseline(id)}));
const fleet=Array.from({length:3},(_,i)=>have('fairwind-r'+i)).every(Boolean);
const payload={config,models,fleet};
fs.writeFileSync('catalogo.js','window.CAMARAS='+JSON.stringify(payload)+';\n');
console.log(models.length,'coches y variantes listas,',models.filter(q=>q.hd).length,'ejemplos HD. Rivales',fleet);
