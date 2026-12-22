import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const here=new URL('./',import.meta.url);
const read=file=>readFileSync(new URL(file,here));
const json=file=>JSON.parse(read(file));
const data=(mime,file)=>'data:'+mime+';base64,'+read(file).toString('base64');

// The checked QR matrices are indexed by URL. Sorting or translating the list
// must never send a scanner to a different race. Nothing runs on game startup.
export function compartirHTML(){
  const rows=json('all-choices.json'),codes=json('all-routes-qr.json'),maps=json('paths.json');
  const thumbs={},logo=data('image/svg+xml','../identity/PRL-Nocturno.svg');
  const grids=rows.map(row=>{
    const {id,url}=row;
    if(!maps[id]||!codes[url])throw Error('Falta el mapa o el QR de '+url);
    if(!thumbs[id]){
      const key=id.startsWith('sahara-')?'world-sahara':id;
      const image=key.startsWith('gp-pocket-')?'pocket/'+key.slice(10):'courses/'+key;
      thumbs[id]=data('image/webp','../../public/assets/prl/'+image+'.webp');
    }
    return codes[url];
  });
  const payload=JSON.stringify({rows,grids,maps,thumbs}).replaceAll('<','\\u003c');
  return read('template.html').toString('utf8').replace('@@logo@@',logo).replace('@@payload@@',()=>payload);
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const dir=new URL('../../artifacts/qr/',here);
  mkdirSync(dir,{recursive:true});
  const file=new URL('PRL-Compartir.html',dir);
  writeFileSync(file,compartirHTML());
  console.log(fileURLToPath(file));
}
