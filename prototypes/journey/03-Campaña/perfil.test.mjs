import test from 'node:test';
import assert from 'node:assert/strict';
import {leerPerfil} from './perfil.mjs';
import {Campana} from './campana.mjs';
import datos from './catalogo.json' with {type:'json'};

const sample=()=>({
  connected:true,identity:{playerId:'current',expired:false,deletionPending:false},
  selectedChallengeId:'fiordo-d1',selectedChallenge:{challengeId:'fiordo-d1',name:'Fiordo',compatible:true},
  leaderboard:{challengeId:'fiordo-d1',self:{playerId:'current',rank:87,timeMs:32990},entries:[]}
});
test('Rango visible y emblema real sin tiempos. Nunca se deduce una posición por XP o cantidad de coches',()=>{
  const p=leerPerfil({xp:420,stats:{races:12,wins:2},opened:['club','forest'],owned:['fairwind']});
  assert.deepEqual(p.rango,{nombre:'Aficionado 4',nivel:4,color:'#b8cee5',emblema:'assets/prl/ranks/04-aficionado-4.webp'});
  assert.ok(!('licencia' in p));
  assert.equal(p.clasificacion.puesto,null);
  assert.equal(p.marcas.estado,'Sin marca');
  assert.equal(p.resultados.victorias,2);
  assert.equal(p.resultados.podios,null);
  assert.deepEqual(p.experiencia,{nivel:4,total:420,desde:400,objetivo:600,faltan:180,progreso:0.1});
  assert.equal(leerPerfil({xp:24000}).experiencia.objetivo,null);
  assert.equal(leerPerfil({xp:24000}).experiencia.total,24000);
});
test('Piloto y escudo de escudería están separados. No se exponen datos privados ni se muta el origen',()=>{
  const s={name:'Álex',xp:350};
  const team={name:'Racing Club',shape:'Emblema',primary:'#123455',secondary:'invalid',
    symbol:'Águila',country:'es',token:'privado',clanId:'no-verificado'};
  const before=structuredClone({s,team});
  const p=leerPerfil(s,{escuderia:team});
  assert.equal(p.piloto.nombre,'Álex');
  assert.equal(p.escuderia.nombre,'Racing Club');
  assert.equal(p.escuderia.escudo.symbol,'Águila');
  assert.equal(p.escuderia.escudo.secondary,undefined);
  assert.equal(p.escuderia.clanId,null);
  assert.equal(JSON.stringify(p).includes('privado'),false);
  p.escuderia.escudo.symbol='Turbo';
  assert.deepEqual({s,team},before);
});
test('Conserva vueltas y copas reales, distinguiendo tiempos sin modelo y excluyendo pistas retiradas',()=>{
  const s={recordDetails:{
    a:{trackId:'world-sahara',vehicleId:'fairwind',time:26.8,level:2},
    b:{trackId:'world-sahara',vehicleId:'borough',time:27.1,level:1},
    c:{trackId:'world-woodland',vehicleId:'fairwind',time:8},
    d:{trackId:'world-sahara',vehicleId:'fairwind',time:-1}
  },records:{'world-sahara':26.8,'brasil-lama':71.01,'removed':88},
  cups:{club:{completions:2,bestRank:3}}};
  const p=leerPerfil(s);
  assert.equal(p.marcas.filas.length,3);
  assert.equal(p.marcas.filas.find(r=>r.trackId==='brasil-lama').coche,null);
  assert.equal(p.marcas.filas.find(r=>r.segundos===26.8).coche,'Silver S15');
  assert.equal(p.resultados.pruebas[0].mejorPuesto,3);
  assert.equal(p.clasificacion.puesto,null);
});
test('El único puesto oficial admitido exige una fila propia del mismo piloto y del mismo reto',()=>{
  const get=competicion=>leerPerfil({},{competicion}).clasificacion;
  assert.deepEqual(get(sample()),{estado:'Contrarreloj oficial',puesto:87,tiempoMs:32990,reto:'Fiordo'});
  for(const change of [
    a=>a.connected=false, a=>a.identity.expired=true,a=>a.identity.deletionPending=true,
    a=>a.identity.playerId='other',a=>a.selectedChallenge.challengeId='another',
    a=>a.selectedChallenge.compatible=false,a=>a.selectedChallengeId='other',
    a=>a.leaderboard.challengeId='other',a=>a.leaderboard.self=null,
    a=>a.leaderboard.self.rank=0,a=>a.leaderboard.self.timeMs=NaN,
    a=>a.leaderboard={entries:[{rank:1,isPlayer:true,time:23}]}
  ]){
    const s=sample();change(s);
    assert.equal(get(s).puesto,null);
    assert.equal(get(s).estado,'Sin marca');
  }
});
test('El perfil refleja los resultados de campaña y el rango depende de la XP acumulada',()=>{
  const g=new Campana({name:'Álex',credits:1000,owned:['fairwind']});
  g.enroll('cup-club','fairwind');
  for(const time of [25.52,31.1,36]){
    const a=g.begin('cup-club');
    g.settle(a.id,{time,complete:true,order:['player','rival-0','rival-1','rival-2']});
  }
  const p=leerPerfil(g.state);
  assert.equal(p.resultados.recientes[0].segundos,36);
  assert.equal(p.resultados.pruebas[0].mejorPuesto,1);
  assert.equal(p.resultados.carreras,3);
  assert.equal(p.resultados.victorias,3);
  assert.equal(p.rango.nombre,'Aficionado 2');
  assert.equal(p.clasificacion.puesto,null);
  const s=g.state;
  s.campaign.ranked={rating:1400,sequence:33};
  assert.deepEqual(leerPerfil(s),p);
  assert.equal(leerPerfil({...s,xp:420}).rango.nombre,'Aficionado 4');
});
test('Cada umbral XP coincide con el nombre y el WebP del juego, incluido el máximo',()=>{
  assert.equal(datos.rangos.length,35);
  for (const [index,r] of datos.rangos.entries()){
    const p=leerPerfil({xp:r.xp});
    assert.deepEqual(p.rango,{nombre:r.title,nivel:index+1,color:r.tint,emblema:'assets/prl/ranks/'+r.file});
    assert.equal(p.experiencia.desde,r.xp);
    assert.equal(p.experiencia.objetivo,datos.rangos[index+1]?.xp??null);
    if(index>0)assert.equal(leerPerfil({xp:r.xp-1}).rango.nivel,index);
    assert.deepEqual(p.rango,new Campana({xp:r.xp}).profile.rango);
  }
  assert.equal(leerPerfil({xp:15001}).rango.nombre,'PHANTOM');
  assert.equal(leerPerfil({xp:NaN}).rango.nombre,'Aficionado 1');
});
test('Una escudería nueva deja intacta la identidad, el rango, el historial y el garaje del piloto',()=>{
  const s={name:'Álex',owned:['fairwind','fairwind','unknown'],cards:{fairwind:7},levels:{fairwind:2},
    records:{'world-sahara':23.4},xp:2200,campaign:{ranked:{rating:1000,sequence:8}}};
  const options={pilotoId:'pilot_29',escuderia:{id:'team_1',name:'Rally',symbol:'Apex'}};
  const a=leerPerfil(s,options);
  const b=leerPerfil(s,{...options,escuderia:{id:'team_2',name:'GT',symbol:'Delta'}});
  assert.equal(a.piloto.id,'pilot_29');
  assert.equal(a.escuderia.id,'team_1');
  assert.equal(b.escuderia.id,'team_2');
  assert.deepEqual({...a,escuderia:b.escuderia},b);
  assert.equal(b.garaje.enPropiedad,1);
  assert.equal(b.garaje.total,100);
  assert.equal(b.garaje.coches[0].cartas,7);
});
test('Los cronos de campaña conservan la mejor marca del mismo coche y reglamento sin asignar puesto mundial',()=>{
  let day=50;
  const g=new Campana({owned:['fairwind','borough']},{today:()=>day});
  const clock=(id,time)=>{
    const a=g.begin(g.daily().items[3].id,id);
    g.settle(a.id,{complete:true,time});
    return a;
  };
  const first=clock('fairwind',86);
  assert.equal(first.target,null);
  day+=13;
  assert.equal(clock('fairwind',94).target,86);
  day+=13;
  assert.equal(clock('borough',90).target,null);
  const view=leerPerfil(g.state);
  assert.equal(view.marcas.filas.length,2);
  assert.equal(view.marcas.filas.find(f=>f.coche==='Silver S15').segundos,86);
  assert.equal(view.clasificacion.puesto,null);
});
