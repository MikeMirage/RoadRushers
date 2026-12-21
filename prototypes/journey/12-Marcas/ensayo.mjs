import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=await import(process.argv[2]?pathToFileURL(resolve(process.argv[2])).href:'playwright');
const t=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--disable-background-networking']});
try{
 const p=await t.newPage({viewport:{width:954,height:810}});
 const errores=[];
 p.on('pageerror',e=>errores.push(e.message));p.on('console',m=>{if(m.type()==='error')errores.push(m.text().slice(0,130))});
 await p.setContent(await readFile(new URL('ensayo.html',import.meta.url),'utf8'));
await p.screenshot({path:"ensayo.png",fullPage:true})}finally{await t.close()}
