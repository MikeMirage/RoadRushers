import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url));
test('PRL home screen icons have their advertised sizes and start inside the Pages project',()=>{
  const html=read('index.html').toString();
  const url=new URL('https://mikemirage.github.io/RoadRushers/prl.webmanifest');
  const app=JSON.parse(read('public/prl.webmanifest'));
  assert.equal(app.short_name,'PRL');
  for(const key of ['start_url','scope'])assert.equal(new URL(app[key],url).pathname,'/RoadRushers/');
  assert.match(html,/rel="manifest" href="\/prl.webmanifest"/);
  assert.match(html,/rel="apple-touch-icon" sizes="180x180" href="\/apple-touch-icon.png"/);
  assert.ok(app.icons.some(i=>i.purpose==='maskable'&&i.sizes==='512x512'));
  for(const {src,sizes} of [...app.icons,{src:'apple-touch-icon.png',sizes:'180x180'},{src:'prl-32.png',sizes:'32x32'}]){
    assert.ok(new URL(src,url).href.startsWith(new URL('.',url).href));
    const data=read('public/'+src);
    assert.equal(data.toString('ascii',1,4),'PNG');
    assert.equal(data.readUInt32BE(16)+'x'+data.readUInt32BE(20),sizes);
    if(src!=='prl-32.png')assert.equal(data[25],2,'Opaque RGB artwork for '+src);
  }
});
