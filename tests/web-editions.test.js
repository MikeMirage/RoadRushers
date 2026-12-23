import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {editionPage} from '../web/edition-pages.mjs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const original=JSON.parse(readFileSync(new URL('../public/prl.webmanifest',import.meta.url)));
for(const root of ['/','/RoadRushers/'])for(const edition of ['demo','alpha']){
  test('Acceso desde inicio · '+root+edition,()=>{
    const {manifest,page}=editionPage(html.replace('href="/prl.webmanifest"', 'href="'+root+'prl.webmanifest"'),original,edition);
    const path=root+edition+'/';
    const url=new URL(page.match(/rel="manifest" href="([^"]+)"/)[1],'https://example.test'+path+'index.html');
    for(const key of ['start_url','scope'])assert.equal(new URL(manifest[key],url).pathname,path);
    assert.equal(manifest.short_name.toLowerCase(),'prl '+edition);
    assert.ok(page.includes('name="apple-mobile-web-app-title" content="'+manifest.short_name+'"'));
    manifest.icons.forEach((icon,i)=>assert.equal(new URL(icon.src,url).pathname,root+original.icons[i].src));
    assert.equal(original.short_name,'PRL');
  });
}
