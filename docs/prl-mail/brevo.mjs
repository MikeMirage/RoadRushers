import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

function field(value){
  if(!value?.trim()||/[{}]/.test(value))throw Error('Falta el nombre o la dirección del remitente.');
  return value.trim().replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}
export async function render(template,name,address){
  if(!['en/welcome','en/news','bienvenida','novedades'].includes(template))throw Error('Plantilla de campaña no válida.');
  const html=await readFile(new URL(template+'.html',import.meta.url),'utf8');
  if(!html.includes('href="{{unsubscribe_url}}"'))throw Error('Falta la baja de la lista.');
  return html.replaceAll('{{unsubscribe_url}}','{{ unsubscribe }}')
    .replaceAll('{{sender_legal_name}}',()=>field(name))
    .replaceAll('{{sender_postal_address}}',()=>field(address));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  process.stdout.write(await render(process.argv[2],process.env.PRL_SENDER_NAME,process.env.PRL_SENDER_ADDRESS));
}
