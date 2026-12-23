import test from 'node:test';
import assert from 'node:assert/strict';
import {passwordIssue,takeRecovery,openRecovery,changePassword} from '../web/beta/password.js';

test('registration and replacement require matching credentials, preserving spaces',()=>{
  assert.ok(passwordIssue('1234567','1234567'));
  assert.ok(passwordIssue('password','password '));
  assert.ok(passwordIssue('password','password','password'));
  assert.equal(passwordIssue(' pass123',' pass123','old'),'');
});
test('recovery removes credentials and callback errors from history before network access',()=>{
  const replaced=[];
  const consume=hash=>takeRecovery({hash,pathname:'/'},{replaceState:(...args)=>replaced.push(args)});
  assert.equal(consume('#carrera'),null);
  assert.equal(consume('#type=signup&access_token=a&refresh_token=b'),null);
  assert.equal(replaced.length,0);
  assert.deepEqual(consume('#access_token=a&refresh_token=b&type=recovery'),{access_token:'a',refresh_token:'b'});
  assert.ok(consume('#type=recovery&access_token=a').expired);
  assert.ok(consume('#error=access_denied&error_code=otp_expired').expired);
  assert.deepEqual(replaced,Array(3).fill([null,'','/']));
});
const user={id:'a',email:'qa@example.com'},ok={data:{user}},tokens={access_token:'a',refresh_token:'b'};
test('an expired or rejected link cannot fall back to a logged-in pilot',async()=>{
  await assert.rejects(openRecovery({}, {expired:true}),{code:'otp_expired'});
  let opened=false;
  await assert.rejects(openRecovery({getUser:async()=>({error:{status:401}}),setSession:()=>opened=true},tokens),{status:401});
  assert.equal(opened,false);
});
test('recovery checks the server identity before allowing an edit',async()=>{
  const client={getUser:async token=>{assert.equal(token,'a');return ok;},setSession:async args=>{assert.equal(args,tokens);return ok;}};
  assert.equal(await openRecovery(client,tokens),user);
  client.setSession=async()=>({data:{user:{...user,id:'other'}}});
  await assert.rejects(openRecovery(client,tokens),{code:'otp_expired'});
});
test('wrong current password or mismatched account cannot update credentials',async()=>{
  const invalid={code:'invalid_credentials'};
  for(const result of [{error:invalid},{data:{user:{id:'b'}}}]){
    const client={signInWithPassword:async()=>result,updateUser:()=>assert.fail()};
    await assert.rejects(changePassword(client,user,'old','new'),invalid);
  }
});
test('change verifies current password and propagates Auth policy errors',async()=>{
  const client={
    signInWithPassword:async creds=>{assert.deepEqual(creds,{email:user.email,password:'old'});return ok;},
    updateUser:async attrs=>{assert.deepEqual(attrs,{password:'new',current_password:'old'});return ok;}
  };
  await changePassword(client,user,'old','new');
  client.updateUser=async()=>({error:{code:'weak_password'}});
  await assert.rejects(changePassword(client,user,'old','new'),{code:'weak_password'});
});
