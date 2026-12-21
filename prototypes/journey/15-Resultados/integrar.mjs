import {readFileSync} from 'node:fs';
const read = f => readFileSync(new URL(f,import.meta.url),'utf8');

// La economía y el simulador conservan sus funciones originales. Interceptamos el único cierre común.
export function integrarResultados(src){
 if(src.includes('/* PRL-RESULTADOS */'))return src;
 function change(pattern,fn){
   const previous=src;
   src=src.replace(pattern,fn);
   if(previous===src)throw Error('Resultados · punto de montaje ausente en la interfaz ('+String(pattern).slice(0,55)+')');
 }
 change('</style>',()=>read('resultados.css')+'\n</style>');
 change(/function settle\([\s\S]*?(?=function raceSheet\()/,()=>[
   '/* PRL-RESULTADOS */',read('resultados.js'),read('adaptador.js'),
   'function settle(receipt){return resultadosPRL.liquidar(receipt)}',
   'function doAction(action,expected){return resultadosPRL.accion(action,expected)}',''
 ].join('\n'));
 change('function doAction(action,expected){\n const [op,a,b]',()=> 'function accionSinResultado(action,expected){\n const [op,a,b]');
 change("page='campana';tab=k;location.hash=navKey();",()=> "page='campana';tab=k;"); // Cambiar la ruta solo tras guardar.
 change("main.scrollTop=y;",()=> "resultadosPRL.inicio();\n main.scrollTop=y;");
 change("btn('recover','Simular · +'+freePayout()+' CR','go')",()=> "btn('recover','Simular · +'+freePayout()+' CR','go','data-attempt=\"'+resultadosPRL.intento('free')+'\"')");
 change("btn('complete:'+i,'Simular carrera','go')",()=> "btn('complete:'+i,'Simular carrera','go','data-attempt=\"'+resultadosPRL.intento(i)+'\"')");
 return src;
}
