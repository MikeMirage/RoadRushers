import {engineSignature,motorLoops} from '../../src/engine-voice.js'
import {powertrains} from '../../src/powertrain.js'
import {duracionPase} from './planos.js'
import {lectura,CRUCE,FIRMA,PODIO} from './llegada.js'
import {flareBeats} from '../../src/rally-jets.js'

export function mezcla(ctx,salida,e,cfg){
  const fin=duracionPase(e,cfg),go=e.duracion
  const master=ctx.createGain()
  master.gain.setValueAtTime(.8,0)
  master.gain.setValueAtTime(.8,fin-.16)
  master.gain.linearRampToValueAtTime(0,fin)
  master.connect(salida)
  let semilla=1693
  const random=()=>((semilla=Math.imul(semilla,16807)>>>0)/4294967296)
  const ruido=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  const muestras=ruido.getChannelData(0)
  for(let i=0;i<muestras.length;i++)muestras[i]=random()*2-1
  function canal(nodo,pan){
    const g=ctx.createGain(),p=ctx.createStereoPanner()
    p.pan.value=pan
    nodo.connect(g).connect(p).connect(master)
    return g.gain
  }
  function barrido(t,largo,vol,hz,final,pan=0,tipo='sine',ataque=.008){
    const aire=tipo==='aire',src=aire?ctx.createBufferSource():ctx.createOscillator()
    const filtro=ctx.createBiquadFilter()
    if(aire){src.buffer=ruido;src.loop=true;filtro.type='bandpass';filtro.Q.value=.87;src.connect(filtro)}
    else src.type=tipo
    const frecuencia=aire?filtro.frequency:src.frequency
    frecuencia.setValueAtTime(hz,t);frecuencia.exponentialRampToValueAtTime(final,t+largo)
    const v=canal(aire?filtro:src,pan)
    v.setValueAtTime(0,t);v.linearRampToValueAtTime(vol,t+ataque);v.exponentialRampToValueAtTime(.0001,t+largo)
    src.start(t);src.stop(t+largo+.01)
  }
  function motor(modelo,pan,puntos){
    const pistas=motorLoops(ctx,engineSignature(powertrains[modelo]))
    pistas.forEach((buffer,i)=>{
      const src=ctx.createBufferSource()
      src.buffer=buffer;src.loop=true
      const v=canal(src,pan)
      for(const [t,rpm,vol] of puntos){
        src.playbackRate.linearRampToValueAtTime(rpm/3600,t)
        v.linearRampToValueAtTime(vol*(i?.29:1),t)
      }
      src.start(puntos[0][0])
    })
  }
  function golpe(t,vol=1){
    barrido(t,.75,.235*vol,128,33)
    barrido(t,.23,.21*vol,540,79,0,'aire')
  }
  const tonica=146.83
  barrido(0,fin,.12,360,610,0,'aire',fin*.46)
  function salvas(inicio){
    for(const [j,tiempo] of flareBeats.entries()){
      const t=inicio+tiempo
      if(t<0)continue
      golpe(t,.53)
      barrido(t,.77,.29,440,3260,j%2?.7:-.7,'aire',.037)
      for(let i=0;i<10;i++)barrido(t+random()*.48,.094,.055,6222,1777,random()*1.6-.8,'aire')
    }
  }
  if(cfg.final){
    const r=lectura(e,cfg)
    motor('c992',.25,[[0,4950,0],[.85,5800,.27],[CRUCE,7060,.47],
      ...(r.derrapa?[[1.69,5390,.39],[2.37,4450,.33],[2.91,2360,.25],[3.36,1040,.21],[4.15,993,.15]]:[[1.84,5040,.32],[2.91,5860,.16]]),
      [4.5,1000,0]])
    if(r.rival)motor('apex',-.64,[[0,3890,.04],[CRUCE+r.margen,6230,.29],[2.4,4210,.02],[3,2470,0]])
    if(r.derrapa){
      barrido(1.71,1.64,.36,1510,819,.21,'aire',.55)
      barrido(2.77,.55,.22,950,140,-.19,'aire',.12)
      barrido(3.13,.42,.12,153,52,.15,'sine',.025)
      barrido(1.72,1.19,.028,1180,736,.09,'triangle',.23)
    }
    if(r.fiesta){
      salvas(CRUCE-r.gapPrimero)
      barrido(r.primero?CRUCE:0,5,.29,627,1103,0,'aire',.56)
    }
    barrido(CRUCE-.35,.78,.29,1440,250,0,'aire',.3)
    golpe(FIRMA)
    if(!cfg.otro||r.podio){
      if(r.podio){
        salvas(PODIO)
        barrido(PODIO,6.35,.32,590,1403,0,'aire',1.2)
        for(let i=0;i<60;i++){
          const f=i/60
          barrido(PODIO+.93+2.31*f,.071+random()*.08,.023,590+1530*f,620+809*f,Math.sin(16*f),'triangle',.004)
        }
        barrido(PODIO+1.11,2.25,.25,285,3360,0,'aire',1.57)
        golpe(PODIO+3.3,.69)
        for(const n of [2,3,4,5,6,8])barrido(PODIO+3.34,2.91,.032,tonica*n,tonica*n,.1,'sine',.02)
      }
      for(let i=0;i<(r.podio?6:3);i++){
        const nota=tonica*[1,1.5,2,2.5,3,4][i]
        barrido((r.podio?PODIO:FIRMA)+.23+i*.145,1.85,.079,nota,nota,0,'triangle',.036)
      }
    }
    return
  }
  if(e.id==='fantasma'){
    golpe(.026)
    for(const [i,nota] of [1,1.5,2,3,4].entries()){
      barrido(.094+i*.086,2.06,.069,nota*tonica,nota*tonica,0,'sine',.045)
    }
    barrido(.52,.78,.142,168,3250,.25,'aire',.27)
    golpe(.88,.7)
    barrido(2.05,1.24,.21,105,1800,-.28,'aire',.48)
    if(cfg.marca){
      motor('c992',-.62,[[2.68,1290,0],[3.65,3650,.12],[4.48,2530,.16],[5.12,928,.065],[5.52,875,0]])
      for(let i=0;i<110;i++){
        const f=i/110,t=2.84+2.108*f,pan=random()*.92-.84
        const nota=tonica*[1,1.5,2,3,4,4.5,6,8][Math.floor(f*7+random())]
        barrido(t,.032+random()*.15,.028+random()*.058,nota*2,nota,pan,'triangle',.002)
        barrido(t,.041,.072,1150+random()*4880,380,pan,'aire',.001)
      }
      golpe(4.926,.8)
      barrido(4.921,.8,.13,882,880,-.42)
    }else barrido(3.4,1.8,.093,tonica,tonica)
    motor('c992',.33,[[5.15,1550,0],[5.45,2330,.17],[6.08,3600,.35],[6.53,3040,.42],
      [7.41,1090,.25],[7.74,970,.22],[8.25,3070,.32],[8.90,1920,.23],[9.37,2600,.29],[go-.32,3500,.38],[go,3820,.18],[fin,6730,.65]])
    barrido(6.78,.82,.099,740,1880,.38,'aire',.37)
    golpe(7.4,.62)
    for(let i=0;i<3;i++)barrido(7.82+i*(go-7.82)/3,.28,.125,587,587)
  }else{
    const duelo=['duelo','debut','revancha'].includes(e.id)
    const d=go*.53
    motor('c992',.19,[[0,1130,0],[.17,1250,.19],[d*.76,1380,.18],[d,3140,.34],[d+.48,1250,.18],[go-.19,3250,.32],[go,3450,.21],[fin,6610,.59]])
    if(e.coches>1)motor('apex',-.47,[[0,1080,0],[.26,1590,.11],[.72,3970,.29],[1.3,1340,.09],[go-.27,2990,.22],[go,3210,.07],[fin,6120,.27]])
    if(e.id==='intervalos')motor('apex',-.44,[[0,5270,.46],[.53,6040,.21],[1.75,4120,0]])
    if(e.id!=='libre'){
      for(const toma of e.tomas)barrido(toma.inicio,.38,.16,1760,311,0,'aire')
      const n=({parrilla:5,final:5,intervalos:3,corte:3,duelo:1,sector:1,revancha:2})[e.id]??3
      const inicio=e.tomas.at(-1).inicio
      for(let i=0;i<n;i++){
        const t=inicio+(go-inicio)*(e.id==='duelo'?.16:e.id==='intervalos'?i/n:(i+.25)/(n+1))
        const nota=e.id==='crono'||e.id==='pole'?[392,493.88,587.3][i]:duelo?244:558
        barrido(t,.25,.116,nota,nota)
      }
    }
  }
  if(e.id!=='libre'){
    golpe(go)
    if(e.coches>1||['corte','pole'].includes(e.id))salvas(go)
    barrido(go,.47,.113,1174,1174)
    barrido(go,.77,.19,120,2560,.21,'aire',.28)
  }
}
export async function banda(e,config){
  const ctx=new OfflineAudioContext(2,Math.ceil(duracionPase(e,config)*48000),48000)
  mezcla(ctx,ctx.destination,e,config)
  return ctx.startRendering()
}
