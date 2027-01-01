import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('WebKit keeps the original cover images under the home gradients',()=>{
  const css=readFileSync(new URL('../src/driver-home.css',import.meta.url),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
  for(const name of ['pilot-scene','pilot-invite','pilot-event']){
    const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    const images=rules.filter(([,selector])=>selector.replace(/\s/g,'').includes('.'+name+'>img'));
    assert.ok(images.length,name);
    for(const [,selector,body] of images)assert.doesNotMatch(body,/\bcontent\s*:\s*["']/,selector);
    assert.ok(rules.some(([,selector,body])=>selector.includes('.'+name+':after')&&/\bcontent\s*:\s*""/.test(body)));
  }
});
