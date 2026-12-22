import {test} from 'node:test'
import {PerspectiveCamera,Vector3} from 'three'
import assert from 'node:assert/strict'
import {eventos,fantasma,VUELTAS_FANTASMA} from './programas.js'
import {bloqueo,tanda,llegadaFantasma,entradaPiloto,llegadaPiloto} from './fantasma.js'
import {mensaje,fasePRL} from './led.js'
import {camara,duracionPase} from './planos.js'

const ensayo={piloto:'MIQUEL',marca:2378}
test('La referencia no cambia a mitad de tanda y no se acepta la vuelta 11',()=>{
  assert.equal(VUELTAS_FANTASMA,10)
  const vueltas=[null,2456,2400,2401,2444,2360,2378,2381,2599,2411,2200]
  assert.deepEqual(tanda(2378,vueltas),{
    numero:10,terminada:true,mejor:2360,referencia:2378,diferencia:-18,nuevaMarca:true})
  assert.equal(tanda(null,vueltas).referencia,2456)
  assert.equal(tanda(0,[NaN,0,-20]).mejor,null)
  assert.equal(tanda(2378,vueltas.slice(0,9)).terminada,false)
})
test('El fantasma llega completo antes de entrar el piloto y juntos esperan el pulso',()=>{
  assert.ok(bloqueo(4).avance>0&&bloqueo(4).avance<1)
  assert.equal(bloqueo(llegadaFantasma).avance,1)
  assert.equal(bloqueo(llegadaFantasma).zFantasma+0,0)
  assert.equal(bloqueo(llegadaFantasma).piloto,false)
  assert.ok(llegadaFantasma<entradaPiloto&&entradaPiloto<llegadaPiloto&&llegadaPiloto<fantasma.duracion)
  assert.equal(bloqueo(llegadaPiloto).zPiloto+0,0)
  assert.equal(bloqueo(8,false).visible,false)
  assert.equal(bloqueo(8,false).piloto,true)
})
test('La LED reconoce al piloto, avisa en la novena y entrega la nueva marca al cierre',()=>{
  const texto=(t,opciones)=>mensaje(fantasma,t,{...ensayo,...opciones}).lineas.join(' ')
  assert.match(texto(1.8),/MIQUEL.*0:23\.78/)
  assert.match(texto(1.8,{marca:0}),/PRIMERA MARCA/)
  assert.match(texto(5,{final:true,vuelta:9}),/ÚLTIMA VUELTA/)
  assert.match(texto(5,{final:true,vuelta:10}),/NUEVO RÉCORD.*0:23\.60/)
  assert.match(texto(5,{final:true,otro:true}),/MEJOR DE LA TANDA.*0:23\.90/)
})
test('Las 14 presentaciones tienen firma PRL en salida y meta, cámara válida y textos resueltos',()=>{
  assert.equal(new Set(eventos.map(e=>e.id)).size,14)
  for(const e of eventos){
    assert.equal(e.tomas[0].inicio,0)
    assert.ok(e.tomas.every((p,i)=>p.inicio<(e.tomas[i+1]?.inicio??e.duracion)))
    for(const final of [false,true]){
      let logo=false
      for(let t=0;t<duracionPase(e,{final});t+=.05){
        const fase=fasePRL(e,t,final)
        if(fase>.42&&fase<.76)logo=true
        for(const otro of [false,true]){
          const cfg={...ensayo,final,otro}
          assert.ok(camara(e,t,cfg).every(Number.isFinite))
          assert.doesNotMatch(mensaje(e,t,cfg).lineas.join(' '),/[{}]|NaN|undefined/)
        }
      }
      assert.ok(logo,e.id)
    }
  }
})

import {semaforo} from './pista.js'
import {grafismos} from './rotulos.js'
import {CRUCE,FIRMA,PODIO,FIN_GALA,FOTO_GALA,lectura,rodaje,anticipacion} from './llegada.js'
test('La cámara queda alta y estable antes del verde, sin cartelas durante el arranque',()=>{
  for(const e of eventos){
    const t=e.duracion
    assert.ok(camara(e,t,ensayo)[1]>=14)
    assert.deepEqual(camara(e,t-.96,ensayo),camara(e,t,ensayo))
    assert.equal(grafismos(e,t-anticipacion,ensayo).length,0)
    assert.equal(grafismos(e,t,ensayo).length,0)
    if(e.coches>1||['pole','corte','crono'].includes(e.id)){
      const focos=semaforo(e,t,ensayo)
      assert.ok(focos.length>=3&&focos.every(x=>x==='#27ff76'))
      assert.ok(semaforo(e,t-.02,ensayo).every(x=>x==='#ff0e24'))
      assert.equal(mensaje(e,t,ensayo).lineas[1],'GO GO GO')
      assert.deepEqual(semaforo(e,t,{final:true}),[])
    }
    assert.ok(e.tomas.every((p,i)=>((e.tomas[i+1]?.inicio??e.duracion)-p.inicio)>=1.8))
  }
})
test('El contexto de llegada decide la cámara, el orden de paso y la fase de la celebración',()=>{
  const e=eventos.find(e=>e.id==='parrilla'),c={...ensayo,final:true}
  const pase=rodaje(e,c,CRUCE)
  assert.equal(pase.rival,false);assert.equal(pase.edad,0)
  assert.equal(lectura(e,{...c,margen:.49}).foto,true)
  assert.equal(lectura(e,{...c,margen:.51}).foto,false)
  const tarde=rodaje(e,{...c,otro:true},CRUCE)
  assert.ok(tarde.edad>1&&!tarde.rival&&!tarde.derrapa)
  const foto=rodaje(e,{...c,paso:'cerca',otro:true},CRUCE)
  assert.ok(foto.zRival>foto.z)
  const fase=maniobra=>rodaje(e,{...c,maniobra},CRUCE+2.32)
  assert.ok(fase('rodar').z>fase('freno').z+10)
  assert.ok(fase('freno').x>3)
})
test('El título depende de la general y un octavo no ocupa un podio ficticio',()=>{
  for(const e of eventos){
    for(let t=.1;t<e.duracion;t+=.13)
      for(const p of grafismos(e,t,ensayo))assert.ok(p.modelo&&p.equipo&&p.nombre)
  }
  const final=eventos.find(e=>e.id==='final'),gp=eventos.find(e=>e.id==='parrilla')
  const c={...ensayo,final:true,otro:true}
  const podio=(e,x=c)=>grafismos(e,PODIO+2.3,x)
  assert.equal(grafismos(final,PODIO+.8,c).length,0)
  assert.deepEqual(podio(final).map(p=>p.etiqueta+' '+p.alias),['1º VOLT','2º Miquel','3º Mika'])
  assert.deepEqual(podio(final).map(p=>p.nombre),['VOLT','MIQUEL','MIKA'])
  assert.equal(podio(final,{...c,otro:false})[0].nombre,'MIQUEL')
  assert.deepEqual(podio(gp).map(p=>p.nombre),['VOLT','MIKA','RÍO'])
  assert.ok(!lectura(gp,{...c,confirmado:false}).podio)
  assert.deepEqual(podio(gp,{...c,rotulos:false}),[])
})

test('La final anuncia campeonato, fase y circuito antes de la señal y distingue el doblete',()=>{
  const e=eventos.find(e=>e.id==='final')
  const panel=(t,datos={})=>mensaje(e,t,{...ensayo,...datos}).lineas
  assert.deepEqual(panel(4),['PRL','COPA MALLORCA'])
  assert.deepEqual(panel(6.4),['COPA MALLORCA','FINAL RACE'])
  assert.deepEqual(panel(8.86),['FINAL RACE','PALMA'])
  assert.deepEqual(panel(e.duracion),['PRL','GO GO GO'])
  const prueba={campeonato:'Trofeo del Norte',circuito:'Sóller'}
  assert.equal(panel(6.4,prueba)[0],'TROFEO DEL NORTE')
  assert.equal(panel(8.86,prueba)[1],'SÓLLER')
  const doblete={final:true,doblete:true}
  assert.equal(lectura(e,doblete).puesto,1)
  assert.equal(lectura(e,doblete).orden[0],'yo')
  assert.deepEqual(panel(6.5,doblete),['META P1  /  GENERAL P1','CAMPEÓN'])
})
test('Gran parrilla conserva el contravolante y la pose a tres cuartos hasta el corte',()=>{
  const e=eventos.find(e=>e.id==='parrilla')
  const pose=t=>rodaje(e,{...ensayo,final:true},t)
  for(let t=CRUCE;t<FIRMA;t+=1/60){
    const {x,yaw}=pose(t)
    const lateral=2.25*Math.abs(Math.sin(yaw))+1.01*Math.abs(Math.cos(yaw))
    assert.ok(x+lateral<5.6)
  }
  assert.ok(pose(1.95).direccion<0&&pose(2.6).direccion>0)
  const {x,z,yaw}=pose(3.8)
  assert.ok(Math.abs(x-3.025)<1e-6&&Math.abs(yaw+.705)<1e-6)
  const fin=pose(FIRMA-.01)
  assert.deepEqual([fin.x,fin.z,fin.yaw],[x,z,yaw])
})
test('La cámara vertical llega al encuadre de conducción y reserva la mitad inferior tras la copa',()=>{
  for(const aspecto of [320/665,375/812,390/844,440/956,9/16]){
    for(const e of eventos){
      const c={...ensayo,vertical:true,aspecto}
      assert.deepEqual(camara(e,e.duracion-.96,c),camara(e,e.duracion,c))
      for(const final of [false,true]){
        const cfg={...c,final}
        for(let t=0;t<duracionPase(e,cfg);t+=.13)
          assert.ok(camara(e,t,cfg).every(Number.isFinite),e.id)
      }
      if(!['parrilla','final'].includes(e.id))continue
      const cfg={...c,final:true}
      for(const t of [FOTO_GALA,FIN_GALA]){
        const [x,y,z,tx,ty,tz,fov]=camara(e,t,cfg)
        const ojo=new PerspectiveCamera(fov,aspecto,.1,1000)
        ojo.position.set(x,y,z)
        ojo.lookAt(tx,ty,tz)
        ojo.updateMatrixWorld()
        // Puntos más próximos de los pies de las columnas.
        for(const [px,pz] of [[-5.05,2.52],[0,1.5],[5.05,2.52]])
          assert.ok(new Vector3(px,0,pz).project(ojo).y>=0)
      }
    }
  }
})
