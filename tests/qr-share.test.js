import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compartirHTML} from '../studio/qr/generar.mjs';

const read=name=>JSON.parse(readFileSync(new URL('../studio/qr/'+name+'.json',import.meta.url)));
test('every poster points to its own public race or sector and keeps the validated QR with its URL',()=>{
  const rows=read('all-choices'),codes=read('all-routes-qr');
  assert.equal(new Set(rows.map(r=>r.id)).size,49);
  assert.equal(rows.filter(r=>r.key).length,87);
  assert.equal(rows.length,270);
  assert.equal(new Set(rows.map(r=>r.url)).size,rows.length);
  assert.equal(Object.keys(codes).length,rows.length);
  for(const r of rows){
    const target=new URL(r.url);
    assert.equal(target.origin+target.pathname,'https://mikemirage.github.io/RoadRushers/');
    assert.equal(target.hash,'');
    assert.equal(target.searchParams.get('track'),r.id);
    assert.equal(target.searchParams.get('play'),r.mode);
    assert.equal(target.searchParams.get('sector')??'',r.key);
    for(const key of target.searchParams.keys())assert.ok(['track','play','sector','guia'].includes(key));
    const grid=codes[r.url];
    assert.ok(grid.length>20&&grid.every(line=>line.length===grid.length&&/^[01]+$/.test(line)));
    assert.ok(grid[1].startsWith('01111111'));
  }
});

test('the offline share page includes each map, thumbnail and QR in display order',()=>{
  const html=compartirHTML();
  assert.ok(!html.includes('@@')&&!html.includes('file:///')&&!html.includes('/private/tmp/'));
  const {rows,grids,maps,thumbs}=JSON.parse(html.match(/const assets=(.+);/)[1]);
  const codes=read('all-routes-qr');
  assert.equal(grids.length,rows.length);
  for(const [i,row] of rows.entries()){
    assert.deepEqual(grids[i],codes[row.url]);
    assert.ok(maps[row.id].startsWith('<svg '));
    assert.ok(thumbs[row.id].startsWith('data:image/webp;base64,'));
  }
});
