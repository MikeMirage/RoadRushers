import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runCircuitTest} from '../src/circuit-autotest.js'
const doc=JSON.parse(readFileSync(new URL('./fixtures/ocho-elevado-autotest.json',import.meta.url)))
for(const interaction of ['contact','ghost']){
  test('Ocho elevado · full AI grid finishes with '+interaction,()=>{
    const original=structuredClone(doc)
    const report=runCircuitTest(doc,{interaction})
    assert.equal(report.finished,8)
    assert.equal(report.clean,true)
    assert.deepEqual(report.rows.map(r=>r.place),[1,2,3,4,5,6,7,8])
    assert.ok(report.rows.every(r=>r.time>0&&r.time<120))
    assert.deepEqual(original,doc)
  })
}
test('open circuits cannot produce a passing report',()=>{
  assert.throws(()=>runCircuitTest({...doc,pieces:['straight']}),/cerrado/)
})
