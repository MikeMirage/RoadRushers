import test from 'node:test';
import assert from 'node:assert/strict';
import {watchLaunch} from '../web/launcher.js';

test('Demo · al regresar durante la descarga se espera un nuevo toque',()=>{
  const page=new EventTarget(),tab=new EventTarget();
  assert.equal(watchLaunch(page,tab)(),true);
  for(const [host,type] of [[page,'visibilitychange'],[page,'pause'],[tab,'blur'],[tab,'pagehide']]){
    const mayStart=watchLaunch(page,tab);
    host.dispatchEvent(new Event(type));
    assert.equal(mayStart(),false);
    assert.equal(watchLaunch(page,tab)(),true);
  }
  page.hidden=true;
  const mayStart=watchLaunch(page,tab);
  page.hidden=false;
  assert.equal(mayStart(),false);
});
