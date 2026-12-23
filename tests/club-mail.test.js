import test from 'node:test';
import assert from 'node:assert/strict';
import {messages} from '../docs/prl-mail/messages.mjs';
import {welcome} from '../server/cloud-beta/welcome.mjs';
import {render} from '../docs/prl-mail/brevo.mjs';

test('Campaigns require sender details and include the provider unsubscribe link',async()=>{
  for(const key of ['en/welcome','en/news','bienvenida','novedades']){
    await assert.rejects(render(key,'','Example'));
    await assert.rejects(render(key,'Example',' '));
    const html=await render(key,'A & B','<Street>');
    assert.match(html,/href="{{ unsubscribe }}"/);
    assert.ok(html.includes('A &amp; B')&&html.includes('&lt;Street&gt;'));
    assert.ok(!html.includes('{{sender_'));
  }
  await assert.rejects(render('recuperacion','Example','Street'));
});
test('Account and mailing list confirmations use separate providers',async()=>{
  const {readFile}=await import('node:fs/promises');
  for(const key of ['confirm-account','reset-password','confirm-subscription']){
    const html=await readFile(new URL('../docs/prl-mail/en/'+key+'.html',import.meta.url),'utf8');
    assert.match(html,/lang="en"/);
    const target=key==='confirm-subscription'?'{{ doubleoptin }}':'{{ .ConfirmationURL }}';
    assert.deepEqual([...html.matchAll(/href="([^"]+)"/g)].map(m=>m[1]).filter(x=>x.startsWith('{{')),[target]);
  }
});
test('email kit uses the approved Pocket Series banner, with opt-out only on campaigns',async()=>{
  const {readFile}=await import('node:fs/promises');
  for(const m of messages){
    const html=await readFile(new URL('../docs/prl-mail/en/'+m.id+'.html',import.meta.url),'utf8');
    assert.ok(html.includes('https://pocketracingleague.com/assets/prl/mail/pocket-series.png'));
    assert.equal(html.includes('{{unsubscribe_url}}'),!!m.marketing);
    assert.equal(html.includes('The Founders Edition'),m.id==='alpha');
    assert.ok(html.includes('href="'+m.url+'"'));
    assert.ok(!/<script|<form|<input/.test(html));
  }
});
test('alpha greeting defaults off, claims only one pilot and records Brevo acknowledgement',async()=>{
  const env={PRL_WELCOME:'enabled',PRL_ALPHA_START:'2026-01-01',PRL_ALPHA_END:'2027-01-01',SUPABASE_SERVICE_ROLE_KEY:'fake',BREVO_API_KEY:'fake'};
  assert.equal(await welcome({},()=>assert.fail()),'disabled');
  for(const mode of ['accepted','empty','timeout']){
    const calls=[];
    const task=welcome(env,async(url,options)=>{
      const body=JSON.parse(options.body);
      calls.push(url);
      if(url.endsWith('claim_welcome'))return Response.json(mode==='empty'?[]:[{pilot_id:'p',destination:'test@example.com'}]);
      if(url.endsWith('finish_welcome')){
        assert.deepEqual(body,{pilot_id:'p',accepted:mode==='accepted'});
        return new Response(null,{status:204});
      }
      assert.deepEqual(body.to,[{email:'test@example.com'}]);
      assert.equal(body.sender.email,'accounts@pocketracingleague.com');
      assert.ok(body.htmlContent.includes('The Founders Edition'));
      if(mode==='timeout')throw Error('timeout');
      return Response.json({messageId:'demo'});
    });
    if(mode==='timeout')await assert.rejects(task,/timeout/);
    else assert.equal(await task,mode);
    assert.equal(calls.length,mode==='empty'?1:3);
  }
});

test('SMTP alpha dispatch matches the approved Pocket Series banner and account link',async()=>{
  const {readFile}=await import('node:fs/promises');
  const html=JSON.parse(await readFile(new URL('../supabase/functions/prl-welcome/alpha.json',import.meta.url),'utf8'));
  assert.equal(html,await readFile(new URL('../docs/prl-mail/en/alpha.html',import.meta.url),'utf8'));
  assert.ok(html.includes('https://pocketracingleague.com/assets/prl/mail/pocket-series.png'));
  assert.ok(html.includes('href="https://pocketracingleague.com/"'));
});
