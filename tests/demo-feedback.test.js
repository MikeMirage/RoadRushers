import test from 'node:test';
import assert from 'node:assert/strict';
import {sendFeedback} from '../web/demo/feedback.js';

const payload={submission_id:crypto.randomUUID(),scores:Array(10).fill(4),notes:'Curvas 🏁'};

test('Demo · no confirmar una página de conexión o una respuesta inesperada',async()=>{
  for(const response of [
    new Response('<html>Connect</html>',{headers:{'content-type':'text/html'}}),
    Response.json({error:'offline'}),new Response(null,{status:503}),new Response(null,{status:202})
  ])await assert.rejects(sendFeedback('','',payload,async()=>response));
});

test('Demo · reintentar tras un corte conserva el identificador, sin cookies ni redirecciones',async()=>{
  const bodies=[];
  const request=async(path,options)=>{
    assert.equal(path,'/rest/v1/rpc/prl_demo_feedback_v1');
    assert.equal(options.credentials,'omit');
    assert.equal(options.redirect,'error');
    assert.equal(options.referrerPolicy,'no-referrer');
    bodies.push(JSON.parse(options.body));
    if(bodies.length===1)throw new TypeError('offline');
    return new Response(null,{status:204});
  };
  await assert.rejects(sendFeedback('','',payload,request));
  await sendFeedback('','',payload,request);
  assert.deepEqual(bodies,[payload,payload]);
  await sendFeedback('','',payload,async()=>Response.json(null));
});
