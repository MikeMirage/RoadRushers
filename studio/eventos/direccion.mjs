import {eventos} from './programas.js'
import {writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.argv[2]||'artifacts/direccion-eventos')
const s=t=>t.toFixed(2).replace('.',',')+' s'
const linea=a=>a.join(' → ').replaceAll('{piloto}','MIQUEL').replaceAll('{marca}','0:23.78')
const fichas=eventos.map((e,i)=>[
  '## '+String(i+1).padStart(2,'0')+' · '+e.nombre,'',
  '**'+e.regla+'**','',
  '**'+e.señal+'** · Señal de salida a los '+s(e.duracion)+'.','',
  '| Plano | Inicio | Acción y cámara | Pantalla LED |',
  '|---|---|---|---|',
  ...e.tomas.map(p=>'| '+p.nombre+' | '+s(p.inicio)+' | '+p.accion+' | '+linea(p.panel)+' |'),
  '',
  '### Sonido','',e.sonido,
  '',
  '### Meta','',e.meta.texto,
  '',
  ...e.meta.etiquetas.map((x,i)=>'- '+x+' · '+linea(e.meta[i?'otro':'mejor'])),
  ''
].join('\n')).join('\n')
const texto=`# Pocket Racing League · Dirección de eventos

[Ver las 14 secuencias en 3D](PRL-Eventos.html) · [Ver Fantasma con sonido](PRL-Fantasma-LED.mp4)

Antes de acelerar, el piloto debe reconocer a su rival, entender si puede tocarlo y saber qué se juega. El plano de meta responde a esa misma pregunta. Los nombres y tiempos de este documento son datos de ensayo.

## El lenguaje de la LED

El logo oficial de PRL abre y firma cada prueba. La franja azul avanza desde la izquierda y la roja desde la derecha. Se cruzan hasta recomponer el monograma. Un brillo diagonal lo recorre suavemente y las dos franjas abren la información. Los laterales conservan la firma blanca mientras el centro queda libre para la lectura.

- La animación de salida coincide con el primer plano legible del pórtico. En Sprint dura medio segundo. En Fantasma tiene un segundo propio y deja el récord quieto durante el siguiente segundo y medio.
- El logo cede el centro al reloj o al semáforo. Entramos en la cámara de juego antes de tomar el control. Una sola señal sonora gobierna la salida.
- En meta, primero se ve el cruce real. Las trazadas se reencuentran en la LED y revelan el dato decisivo. El Top 50 queda para vueltas comparables. El podio corresponde a la clasificación del evento.
- Al reintentar se puede pasar directamente al último plano. Con movimiento reducido se mantiene el logo fijo y se conserva la información de salida.

## Fantasma · La tanda de diez

En los circuitos cerrados se pueden dar **hasta diez vueltas**. La referencia del inicio permanece fija durante la tanda. Si se mejora, se guarda la vuelta válida y se utiliza como nuevo fantasma en la siguiente sesión. Cada paso enseña el diferencial sin detener el coche. Al completar la novena, la LED anuncia la última vuelta. Al cruzar la décima se cierra la tanda con la mejor vuelta válida. Se puede salir antes conservando la mejor marca.

Sin récord compatible, el primer intento se hace en solitario. La primera vuelta válida cuenta para el límite y crea la referencia para las restantes. En un tramo lineal se hace una pasada. La práctica libre sigue siendo una opción independiente.

## Qué guion se elige

| Contexto | Dirección |
|---|---|
| Solo o con repetición personal | Práctica, sector, Fantasma o Crono según el objetivo elegido. |
| Carrera personalizada | Dos coches usan los planos de duelo, cuatro los de Sprint y ocho o más los de gran parrilla. La LED respeta contacto, vueltas y número real. Sin apuesta de liga. |
| Rivales sin contacto | Los pilotos tienen nombre y carrocería. Las trazadas paralelas y el rótulo «Sin contacto» los distinguen del fantasma personal de vóxeles. |
| Torneo ordinario | Dos cortes individuales. Tras la inscripción, mangas por puntos y final. |
| Invitación al Club Open | La clasificación opcional coloca al piloto en la parrilla. Si se omite, sale cuarto. |
| Copas y campeonatos | La fase de la competición manda sobre el tamaño del grupo. En la última manga el título se decide con la general. |
| Debut, prueba de préstamo y semana | Duelo de debut, parrilla de ocho, dos mangas de iniciación y revancha. El reto opcional con coche prestado adopta el duelo con contacto. |
| Evento diario y Developer | Se conserva el guion del formato elegido y se adapta el rótulo. Las pruebas de Developer se presentan sin premios. |

## Guiones de realización

${fichas}
## Alcance de esta edición

La pista, la iluminación y las gradas de prueba permiten comparar el montaje. Las variantes por ubicación quedan para el último pase. El visor reproduce planos de referencia, semáforos, motores y programas LED con datos de ejemplo. La coreografía definitiva de comisarios, podios, bengalas, accesos, cámara de conducción y premios se integrará con la simulación de carrera.
`
await mkdir(out,{recursive:true})
await writeFile(resolve(out,'PRL-Direccion-de-eventos.md'),texto)
