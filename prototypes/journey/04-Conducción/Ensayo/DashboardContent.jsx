import React, {useMemo,useState} from "react";
import {DataComponent, DataTable, EvidenceChart, Dropdown, SegmentedControl, useDataApp, useDashboardTabs} from "../../data-app-public.jsx";
import "./dashboard.css";

const tabs=[{id:"pistas",label:"Comparar pistas"},{id:"equipo",label:"Preparación"},{id:"coches",label:"Catálogo"}];
const forces=["Asfalto","Tierra","Grava","Barro","Hielo"];
const number=(v,d=1)=>v==null||!Number.isFinite(v)?"—":(Math.abs(v)<0.5*10**(-d)?0:v).toLocaleString("es-ES",{minimumFractionDigits:d,maximumFractionDigits:d});
const sign=(v,d=1)=>v==null?"—":(v>=0.5*10**(-d)?"+":"")+number(v,d);
const delta=(x,y)=>x==null||y==null?null:+(x-y).toFixed(3);
const pct=(x,y)=>x==null||!y?null:(x/y-1)*100;
const med=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);const n=a.length;return n?(a[n>>1]+a[(n-1)>>1])/2:null};
const full=t=>t.lugar+" · "+t.tramo;
const opts=xs=>Object.fromEntries(xs);
const measured=(k,t,n=1)=>({key:k,label:t,renderCell:v=>number(v,n)});
const signed=(k,t,n=1)=>({key:k,label:t,renderCell:v=>sign(v,n)});
const common=[measured("kmh3","km/h a 3 s"),measured("a50","0–50 · s",2),measured("punta","Punta · km/h"),measured("media","Media · km/h"),measured("segundos","Tiempo · s",2)];
const canonical=["stock","cap2","cap3","cap4","natural","sport","pro","elite","turbo","offroad","rain","slick","wet","topOnly","gripOnly","tune"];
const mapScenario=r=>r.prueba+(r.variant==="natural"?" · "+r.clima:"");
const motorNotes={...Object.fromEntries([2,3,4].map(n=>["cap"+n,"Mecánica élite bajo reglamento de nivel "+n+". No se evalúan requisitos de acceso."])),stock:"Serie · cielo despejado y efectos locales de la pista.",sport:"Motor Sport de primer grado.",pro:"Motor Pro y transmisión corta.",elite:"Motor, transmisión, diferencial y suspensión de grado máximo. Sin extras de taller.",rain:"Neumáticos de lluvia, con el resto de las piezas de serie.",slick:"Slick sobre el firme de la prueba.",offroad:"Offroad sobre el firme de la prueba.",turbo:"Turbo de grado tres en un modelo compatible.",wet:"Lluvia forzada sobre el clima regional de la pista.",natural:"Clima del modo de pruebas con coche de serie.",topOnly:"Se cambia solo la velocidad objetivo del suelo por la del asfalto.",gripOnly:"Se cambia solo el agarre de contacto por el del asfalto.",tune:"En tierra, grava y barro se suaviza la pérdida de tracción al acelerar hasta 75 km/h. No cambia la punta nominal."};
function Select({title,value,choices,change}){return <label className="prl-select"><span>{title}</span><select aria-label={title} value={value} onChange={e=>change(e.target.value)}>{Object.entries(choices).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>}
function Bar({t}) {
 return <div className="prl-map"><div className="prl-stretch">{forces.filter(k=>t[k]).map((k,i)=><i key={k} title={k+" "+number(t[k])+" %"} style={{width:t[k]+"%",background:"var(--road-"+forces.indexOf(k)+")"}}/>)}</div>
 <div className="prl-soils">{forces.filter(k=>t[k]).map(k=><span key={k}><i style={{background:"var(--road-"+forces.indexOf(k)+")"}}/>{k} {number(t[k],t[k]===100?0:1)} %</span>)}</div></div>
}
function Compare({a,b,ac,bc,mode,sourceRows,custom=false}) {
 const metrics=[["kmh3","A los 3 s","km/h",1],["a50","0 a 50","s",2],["punta","Punta","km/h",1],["media","Media","km/h",1]];


 const data=metrics.map(([field,stat,unit])=>({medida:stat,unidad:unit,A:a[field],B:b[field],diferencia:delta(a[field],b[field])}));
 return <DataComponent id={mode+"-resultado"} queryId="bank" kind="table" title={custom?"Medianas por pista":a.coche+" · "+a.traccion+" · "+a.puntosSerie+" pts"} variant="card" displayRows={data} sourceRows={sourceRows} description="La salida se mide desde reposo sin girar. La punta y la media se miden en el recorrido con el piloto Club. La variación compara A con B.">
 <div data-reviewed-rows="" className="prl-compare">
 <div className="prl-key"><b className="prl-a">A</b><strong>{ac}</strong><b className="prl-b">B</b><strong>{bc}</strong></div>
 <div className="prl-metrics">{metrics.map(([f,s,u,d])=><div key={f} className="prl-cell"><div className="prl-tag">{s} <small>{u}</small></div><div className="prl-pair"><span className="prl-ma">{number(a[f],d)}</span><span className="prl-mb">{number(b[f],d)}</span></div><small>{a[f]!=null&&b[f]!=null?sign(pct(a[f],b[f]))+" %":"Sin muestra común"}{a[f]!=null&&b[f]!=null?" frente a B":""}</small></div>)}</div>
 {custom?<div className="prl-msg">Parejas válidas por medida · {metrics.map(([f,s])=>s+" "+a[f+"N"]).join(" · ")}</div>:<div className="prl-msg">{a.acel3!=null&&b.acel3!=null?"Aceleración media en 3 s de "+number(a.acel3,2)+" frente a "+number(b.acel3,2)+" m/s². ":"La salida recta terminó antes de los 3 s en al menos una pista. "}{mode==="equipo"&&a.segundos&&b.segundos?"Tiempo de pasada "+sign(delta(a.segundos,b.segundos),2)+" s respecto a serie. ":""}{a.tipo==="Hipótesis"?"Ensayo sin aplicar al juego. ":""}{mode==="equipo"?motorNotes[a.variant]:""}</div>}
 </div></DataComponent>
}
function Lines({a,b,mode,ac,bc,sub,setSub}) {
 const start=sub==="launch",split=r=>[0,...r[start?"salida":"perfil"].split(",").map(t=>t===""?null:Number(t)/(start?10:1))],aa=split(a),bb=split(b);
 const len=start?Math.min(aa.length,bb.length,61):Math.max(aa.length,bb.length);
 let values=Array.from({length:len},(_,i)=>({punto:start?number(i/10,1)+" s":i+" %",A:aa[i]??null,B:bb[i]??null}));
 while(values.length&&values.at(-1).A===null&&values.at(-1).B===null)values.pop();
 const spec={type:"line",x:"punto",y:"A",fields:["A","B"],colors:{A:"var(--chart-1)",B:"var(--chart-4)"},legend:{labels:{A:"A · "+ac,B:"B · "+bc}},showLegend:true,showXAxisLabel:false,showYAxisLabel:false,stackable:false,startAtZero:true,valueDecimals:start?1:0};
 return <div className="prl-line"><div className="prl-switch"><SegmentedControl label="Tramo medido" value={sub} onChange={setSub} options={[{value:"launch",label:"Salida"},{value:"lap",label:"Recorrido"}]}/></div><EvidenceChart id={mode+"-"+sub} queryId="bank" title={start?"Salida a fondo · km/h":"Velocidad por avance · km/h"} spec={spec} rows={values} sourceRows={[a,b]} height={211}>
 <div className="prl-foot" data-reviewed-rows="">{start?"Sin giro ni freno. El gráfico termina a los 6 s o al agotarse la primera muestra común.":"Piloto automático Club, sin tráfico. El porcentaje representa la distancia recorrida en cada pista."}</div>
 </EvidenceChart></div>
}
function Sheet({id,title,data,source=data,columns,query="bank",search=false,children,desc,onSelect,filters,extra}) {
 return <DataComponent id={id} title={title} queryId={query} kind="table" variant="card" displayRows={data} sourceRows={source} description={desc} {...extra}>
 <DataTable caption={title} rows={data} columns={columns} searchable={search} onRowSelect={onSelect} toolbarControls={filters} rowActionLabel={onSelect?r=>"Ver "+(r.coche||r.tramo||r.prueba):undefined}/>{children}</DataComponent>
}
function Reference({routes,events,primary,other}) {
 const t=routes.filter(r=>r.tid===primary||r.tid===other).sort((x,y)=>Number(y.tid===primary)-Number(x.tid===primary));
 const e=events.filter(x=>x.tid===primary);
 return <div className="prl-panels">
 <DataComponent id="prl-terreno" title="Superficie base" kind="table" queryId="tracks" variant="card" displayRows={t} sourceRows={t} description="Distribución por longitud de pista, medida en 10.000 segmentos. No incluye agua, nieve ni el efecto del neumático.">
 <div data-reviewed-rows="" className="prl-grounds">{t.map(r=><div key={r.tid}><div className="prl-caption"><strong>{r.tramo}</strong> · {number(r.metros/1000,2)} km</div><Bar t={r}/><p className="prl-foot">Salida en {r.base.toLowerCase()} · escenario de {r.entorno.toLowerCase()} · clima propio   {r.clima.toLowerCase()}</p></div>)}</div>
 </DataComponent>
 <DataComponent id="prl-rules" title={"Pruebas en "+t[0].tramo} queryId="events" kind="table" variant="card" displayRows={e} sourceRows={e} description="Reglamento registrado por prueba, independiente de la elegibilidad del coche en una partida.">
 {e.length?<DataTable caption="Pruebas en A" rows={e} columns={[{key:"prueba",label:"Prueba"},{key:"tope",label:"Nivel máx."},{key:"clase",label:"Clase"},{key:"prestamo",label:"Prestado"}]} searchable={false}/>:<div className="prl-foot">Sin prueba fija en el calendario actual. Se ha medido como carrera libre.</div>}
 <p className="prl-foot" data-editable-id="prl-reglas">El banco usa un coche libre. En carrera se respetan los topes del evento. Los préstamos salen de serie.</p>
 </DataComponent></div>
}

function Models({all,primary,other,dir,setDir}){
 const ab=all.filter(r=>r.variant==="stock"&&(r.tid===primary||r.tid===other)&&(dir==="all"||r.traccion===dir));
 const bb=new Map(ab.filter(r=>r.tid===other).map(r=>[r.id,r]));
 const source=ab.filter(r=>r.tid===primary&&bb.has(r.id)),base=source.map(r=>bb.get(r.id));
 const medians=(p,q)=>Object.assign({},...["kmh3","a50","punta","media"].map(k=>{const a=p.map((x,i)=>q[i][k]==null?null:x[k]).filter(v=>v!=null);return {[k]:med(a),[k+"N"]:a.length}}));
 const a=medians(source,base),b=medians(base,source);
 const list=source.map((r,i)=>({coche:r.coche,traccion:r.traccion,sa:r.kmh3,sb:base[i].kmh3,ds:delta(r.kmh3,base[i].kmh3),pa:r.punta,pb:base[i].punta,dp:delta(r.punta,base[i].punta)})).sort((a,b)=>(a.ds??999)-(b.ds??999));
 return <><Compare custom mode="flota" a={a} b={b} ac={source[0].tramo} bc={base[0].tramo} sourceRows={ab}/>
 <Sheet id="perdidas" title={list.length+" coches de serie · km/h"} data={list} source={ab} search columns={[{key:"coche",label:"Coche"},{key:"traccion",label:"Tracción"},measured("sa","3 s A"),measured("sb","3 s B"),signed("ds","Δ salida"),measured("pa","Punta A"),measured("pb","Punta B"),signed("dp","Δ punta")]} desc="Todas las velocidades se expresan en km/h. Restamos B a A para cada coche.">
 <p className="prl-foot" data-editable-id="prl-deltas">Cifras en km/h. Un valor negativo indica cuánta velocidad pierde el coche en A frente a B.</p></Sheet></>
}
export function DashboardContent(){
 const {activeTabId}=useDashboardTabs(tabs),{queries}=useDataApp();
 const all=queries.bank.rows,routes=queries.tracks.rows,events=queries.events.rows;
 const [car,C]=useState("fairwind"),[tid,T]=useState("brasil-lama"),[ref,R]=useState("world-sahara"),[variant,V]=useState("offroad"),[sub,S]=useState("launch"),[dir,D]=useState("all"),[terrain,F]=useState("all"),[drag,G]=useState("stock");
 const equipment=activeTabId==="equipo",fleet=activeTabId==="coches",mode=equipment?"equipo":"pistas";
 const available=useMemo(()=>new Map(all.filter(r=>r.variant==="elite").map(r=>[r.id,r.coche])),[all]);
 const cars=useMemo(()=>[...new Map(all.filter(r=>r.variant==="stock").map(r=>[r.id,r.coche])).entries()].sort((a,b)=>a[1].localeCompare(b[1],"es")),[all]);
 const [testCar,J]=useState("fairwind");
 const current=equipment?(available.has(car)?car:testCar):car;
 const carList=equipment?cars.filter(([id])=>available.has(id)):cars;
 const courseOpts=opts(routes.map(t=>[t.tid,full(t)]));
 const eligible=all.filter(r=>r.id===current),byTrack=eligible.filter(r=>r.tid===tid).sort((x,y)=>canonical.indexOf(x.variant)-canonical.indexOf(y.variant));
 const kind=equipment?(byTrack.some(r=>r.variant===variant)?variant:"offroad"):drag;
 const contact=queries.contact.rows.find(r=>r.id===current&&r.tid===tid);
 const related=events.filter(r=>r.tid===tid&&("cap"+r.tope)===kind);
 const pick=t=>eligible.find(r=>r.tid===t&&r.variant===kind)||eligible.find(r=>r.tid===t&&r.variant==="stock");
 const a=pick(tid),b=equipment?byTrack.find(r=>r.variant==="stock"):pick(ref);
 if(!a||!b)return <p>Sin medición común para estos dos recorridos.</p>;
 const aLab=equipment?mapScenario(a):a.tramo,bLab=equipment?"Serie":b.tramo;
 const go=t=>{if(t===ref)R(tid);T(t);if(!eligible.some(r=>r.tid===t&&r.variant===variant))V("offroad")};
 const reset=()=>{C("fairwind");J("fairwind");T("brasil-lama");R("world-sahara");V("offroad");G("stock");D("all");S("launch");F("all")};
 const styleRows=byTrack.map(r=>({...r,prueba:mapScenario(r),sal:delta(r.kmh3,b.kmh3),dif:delta(r.segundos,b.segundos)}));
 const lines=routes.map(t=>({...t,r:pick(t.tid)})).filter(t=>t.r&&(terrain==="all"||t[terrain]>0));
 const coursesList=lines.map(({r,...t})=>({tramo:t.tramo,lugar:t.lugar,clima:r.clima,base:t.base,kmh3:r.kmh3,a50:r.a50,punta:r.punta,media:r.media,segundos:r.segundos,metros:t.metros,tid:t.tid})).sort((a,b)=>(a.kmh3??999)-(b.kmh3??999));
 const switchCar=id=>{C(id);if(available.has(id))J(id);if(!all.some(r=>r.id===id&&r.tid===tid&&r.variant===variant))V("offroad")};
 const launch={stock:"Carrera · despejado",natural:"Clima de cada pista"};

 return <div className="prl-app">
 <div className="prl-tools">
 {!fleet?<Select title={equipment?"Coche del ensayo":"Coche"} value={current} choices={opts(carList)} change={switchCar}/>:<Select title="Tracción" value={dir} choices={{all:"Todas",AWD:"Integral · AWD",RWD:"Trasera · RWD",FWD:"Delantera · FWD"}} change={D}/>}
 <Select title={equipment?"Pista":"Pista A"} value={tid} choices={courseOpts} change={go}/>
 {equipment?<Select title="Preparación A" value={kind} choices={opts(byTrack.filter(r=>r.variant!=="stock").map(r=>[r.variant,mapScenario(r)]))} change={V}/>:<Select title="Referencia B" value={ref} choices={opts(Object.entries(courseOpts).filter(([id])=>id!==tid))} change={R}/>}
 {!fleet&&!equipment&&<Select title="Condiciones" value={drag} choices={launch} change={G}/>}
 <button className="prl-reset" onClick={reset} aria-label="Restablecer comparativa">↺ Reiniciar</button>
 </div>
 <div className="prl-overline" data-reviewed-rows="">{equipment?"Preparación frente a serie · "+available.size+" coches de ensayo":fleet?"Catálogo de serie · pruebas con cielo despejado":"Serie · "+cars.length+" coches · "+routes.length+" pistas · A "+a.clima.toLowerCase()+" y B "+b.clima.toLowerCase()}<span>Motor c21ea04 · simulación a 120 Hz</span></div>
 {equipment&&related.length>0&&<DataComponent id="norma-aplicada" title={"Límite de "+related.map(r=>r.prueba).join(", ")} queryId="events" kind="table" variant="plain" displayRows={related} sourceRows={related}><div className="prl-seal" data-editable-id="prl-solo-regla">Se aísla el efecto del límite sobre las piezas. La inscripción depende del coche y la partida.</div></DataComponent>}{fleet?<Models all={all} primary={tid} other={ref} dir={dir} setDir={D}/>:<>
 <div className="prl-top">
 <Compare a={a} b={b} ac={aLab} bc={bLab} mode={mode} sourceRows={[a,b]}/>
 <Lines a={a} b={b} mode={mode} ac={aLab} bc={bLab} sub={sub} setSub={S}/>
 </div>
 {equipment?<>{contact&&<DataComponent id="uso-neumatico" variant="card" queryId="contact" kind="table" title={"Neumáticos · "+a.tramo} sourceRows={[contact]} displayRows={[contact]} description="Prueba con todos los compuestos en propiedad. Se pondera el agarre por la distancia en cada condición de la pasada de serie.">
 <div className="prl-tyre" data-reviewed-rows=""><div><b>Contacto de la rueda</b><span>{["seco","mojado","suelto"].filter(k=>contact[k]>0).map(k=>number(contact[k],contact[k]===100?0:1)+" % "+k).join(" · ")}</span></div><div><b>Selección automática</b><span>{contact.elegido} · {number(contact.auto_s,2)} s</span></div><div><b>Pasada más rápida</b><span>{contact.mejor} · {number(contact.mejor_s,2)} s</span></div></div>
 <p className="prl-foot" data-editable-id="prl-contact">Se comparan los cuatro juegos en un coche de serie. El selector prioriza el agarre previsto y admite cambiar de compuesto antes de salir.</p>
 </DataComponent>}<Sheet id="ensayos" title={a.tramo+" · efecto de cada cambio"} data={styleRows} source={byTrack} columns={[{key:"prueba",label:"Configuración"},common[0],signed("sal","Δ km/h",2),common[1],common[2],common[4],signed("dif","Δ s",2),{key:"tipo",label:"Origen"}]} desc="Pruebas independientes, con el resto del coche de serie. La columna de tiempo resta el tiempo de serie. Una cifra negativa es más rápida.">
 <p className="prl-foot" data-editable-id="prl-hipotesis">Los topes N2, N3 y N4 limitan la misma preparación élite según las pruebas de cada pista. Las hipótesis solo alteran la física de Brasil en el banco. El turbo se mide en los modelos compatibles.</p>
 </Sheet></>:<>
 <Reference routes={routes} events={events} primary={tid} other={ref}/>
 <Sheet id="rutas" title={a.coche+" · resultados por pista"} data={coursesList} source={lines.map(o=>o.r)} columns={[{key:"tramo",label:"Tramo",presentation:"identity",secondaryField:"lugar"},{key:"base",label:"Salida"},{key:"clima",label:"Clima"},...common,measured("metros","Metros",0)]} search onSelect={r=>{go(r.tid)}} extra={{queryIds:["bank","tracks"],sourceRowsByQuery:{bank:lines.map(o=>o.r),tracks:lines.map(({r,...t})=>t)}}} filters={<Dropdown label="Firme presente" showLabel choices={["all",...forces]} value={terrain} choiceLabels={{all:"Todos"}} onChange={F}/>} desc="Se incluyen los recorridos que tengan al menos un tramo del firme elegido. La columna Salida indica solo la superficie inicial.">
 <p className="prl-foot" data-editable-id="prl-compara">Elige una fila para usarla como pista A. El filtro incluye los trazados que contienen ese firme. Compara tiempos solo dentro de una misma pista.</p></Sheet></>}
 </>}
 <div className="prl-methods" data-editable-id="prl-metodo">Salida en recta hasta los 80 m, 12 s o el primer abandono de la calzada. Un guion indica que no se alcanzó la medida. El piloto Club realiza luego una pasada independiente. Un cielo despejado conserva el agua, la nieve y los efectos locales del escenario.</div>
 </div>
}
