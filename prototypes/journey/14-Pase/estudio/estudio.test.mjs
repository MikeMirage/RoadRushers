import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const leer=nombre=>readFileSync(new URL(nombre,import.meta.url));
const qa=JSON.parse(leer('qa.json')),window={};
vm.runInNewContext(leer('estudio.js').toString(),{window});
const foto=window.prlEstudio,ids=['neun','gold992','borough','kaze240','apex','sovereign','mustang','delta','stratos','viper','hakone','woking','coda','fairwind'];
test('Acceso sin red a los premios de Club, demás copas y Pase',()=>{
 assert.deepEqual(qa.map(m=>m.id),ids);
 for(const valor of [null,undefined,'desconocido','__proto__','constructor','toString'])assert.equal(foto(valor),null);
 assert.equal(foto('s15'),foto('fairwind'));
 assert.equal(new Set(ids.map(foto)).size,ids.length);
});
test('Cada foto incrustada corresponde a su WebP de 1100 por 650',()=>{
 for(const id of ids){
   const raw=leer(id+'.webp');
   assert.equal(foto(id),'data:image/webp;base64,'+raw.toString('base64'),id);
   assert.equal(raw.toString('ascii',0,4),'RIFF',id);
   assert.equal(raw.toString('ascii',8,16),'WEBPVP8X',id);
   assert.equal(raw.readUIntLE(24,3)+1,1100,id);
   assert.equal(raw.readUIntLE(27,3)+1,650,id);
 }
});
test('Contactos con el suelo, vehículo centrado y sin recortes',()=>{
 for(const {id,contacts,box:[l,t,r,b]} of qa){
   assert.ok(Math.abs((l+r)/2-550)<3,id);
   assert.ok(l>36&&r<1064&&t>55&&b<600,id);
   assert.ok((r-l)/1100>.82,id);
   assert.equal(contacts.length,4,id);
   assert.ok(Math.abs(b-Math.max(...contacts.map(([x,y])=>y)))<=6,id);
 }
});
test('Versiones de serie y Vektor Sprint del Karrera, colores y modelos reales',()=>{
 const [base,turbo,club,kaze]=qa;
 assert.equal(base.chassis,'c992');
 assert.equal(base.paint,'#1065df');
 assert.equal(base.skin,null);
 assert.equal(turbo.chassis,base.chassis);
 assert.equal(turbo.paint,'#d72d44');
 assert.equal(turbo.skin,'c992-racing-vektor');
 assert.equal(club.chassis,'borough');
 assert.equal(kaze.chassis,'kaze240');
 assert.equal(qa.at(-1).chassis,'s15');
 assert.equal(qa.find(m=>m.id==='coda').chassis,'raptor');
});
