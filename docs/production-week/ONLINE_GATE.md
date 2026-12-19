# Gate de competición online · captura cliente y verificación offline

Fecha: 30 de noviembre de 2026. **Estado: recorrido local probado en Node y con una vuelta de la UI web operada por el asistente; seis pistas sintéticas verificadas entre V8, JavaScriptCore macOS y WKWebView del simulador iOS. El P1 de conducción móvil/humana permanece abierto; gate de lanzamiento online NO aprobado.** Existe [HTTP local con identidad seudónima y SQLite](ONLINE_LOCAL_SERVICE.md); no se ha creado servidor público, ranking remoto, cuenta de plataforma, credencial externa, servicio facturado ni despliegue.

## Qué se ha construido

- `src/time-attack-replay.js`: grabador de inputs por paso físico, serialización compacta y parser acotado.
- `src/time-attack-attempt.js`: ciclo de captura antes/después de cada tick, cancelación/reinicio, límites y cierre de una vuelta válida. Conectado al contrarreloj de `main.js`; no se añade una interfaz técnica al recorrido del jugador.
- `src/time-attack-capture-store.js`: conserva como máximo la última captura válida en `roadrushers.time-attack-capture.v1`, separada de récords, medallas y economía. El llamador solo guarda intentos válidos/no asistidos con captura disponible. No es una cola de envíos ni un resultado de servidor.
- `server/time-attack-verifier.mjs`: reconstruye el coche de serie y el circuito desde el catálogo del servidor y ejecuta `DriveModel`, `LapTracker`, `TimeAttackSplits` y `GhostRecorder`.
- `scripts/verify-time-attack-replay.mjs`: herramienta local para comprobar un fichero. No escribe resultados ni concede recompensas.

El resultado del verificador contiene el tiempo calculado, la medalla local provisional, los ocho parciales y un fantasma generado por su propia simulación. Ninguna posición, tiempo, moneda o medalla del cliente participa en ese cálculo. El esquema rechaza esos campos adicionales.

## Contrato de inputs

Versión de documento 1, reglas `standing-stock-q1024-2`, input `q1024-rle-v1`, 120 ticks/s y salida desde parado. El documento incluye `eventId`, clave de contexto, **firma completa** del reglamento y runs `[primerTick, cantidad, giroQ, frenoQ, aceleradorQ]`. Todos los runs deben cubrir exactamente los ticks `0..totalTicks-1`, sin duplicados, huecos ni desorden. La firma incluye explícitamente la cuantización del input. Los tiempos/fantasmas de la versión anterior permanecen almacenados pero no se comparan con este reglamento; no se borra la economía existente.

Giro en enteros de −1024 a 1024; freno y acelerador de 0 a 1024. La simulación usa cada entero dividido entre 1024. Los valores no finitos, no numéricos, fuera de rango o de formato/versiones desconocidos se rechazan antes de simular.

Límites de captura: **180 segundos simulados**, **12.000 runs**, **512 KiB UTF-8** de JSON. La integración invalida y libera el replay al superar duración/runs, pero continúa devolviendo inputs con idéntica cuantización para que el jugador pueda terminar localmente. El tamaño se valida al cerrar la captura, antes de parsear JSON en el verificador, y también al leer el archivo con el CLI. Un intento local de mayor duración puede seguir siendo válido en progreso local y no ser elegible para este protocolo; esta diferencia debe presentarse claramente si se integra envío online. No hay envío ni mensaje de ranking online en la versión actual.

```js
const attempt = new TimeAttackAttempt({ eventId, context, assisted: testingWithAI });

// Una llamada por tick físico, nunca por frame de render. Pausa = ningún tick.
const input = attempt.input(rawInput);
drive.step(FIXED_STEP, input.steer, settings.surface, settings.weather,
  settings.pace, input.brake, input.throttle);
const time = laps.step(FIXED_STEP, drive.road.progress);
attempt.observe({ elapsed: laps.elapsed, respawned: drive.respawned, recoveries: drive.recoveries });

// Al primer cruce, después de comprobar reglas, checkpoints y elegibilidad local:
attempt.finish({ time, valid, lapCount: laps.lapTimes.length, splits: splits.snapshot() });
const json = attempt.serialize(); // string o null; no es una aprobación de servidor.
```

**Es obligatorio simular el input devuelto por `input`.** Grabar una versión cuantizada después de conducir con el input original produciría una trayectoria distinta. La integración de `main.js` sigue ese orden; llama a `observe` después de `LapTracker`, cierra en el primer resultado, reinicia junto al coche y cancela al salir de la sesión. Pausa/cuenta atrás no generan ticks. No llamar a `input` o `observe` tras el cierre: se rechaza como error de integración.

`status()` describe `state`, `reason`, `ticks`, `available` y `assisted`. Una recuperación, reloj incompatible, tick sin pareja, input inválido o límite elimina la captura del intento. Un input no finito nunca se pasa a la física: se devuelve freno total sin acelerador y se invalida la captura. `reset()` crea un intento vacío con las mismas reglas y conserva la exclusión de asistencia. El modo de prueba automática de la aplicación pasa `assisted:true` y nunca produce JSON exportable. `finish()` es idempotente; `cancel()` descarta incluso un replay terminado del objeto de intento. No se sube información, no se concede ranking remoto y una captura no es una prueba de identidad humana.

Para permitir diagnóstico después de reintentar, `TimeAttackCaptureStore.save(serialized)` valida el protocolo acotado y guarda una sola copia canónica bajo su clave propia. Una entrada inválida no sustituye la anterior. `load()` devuelve la última cadena válida o `null`; versiones desconocidas, datos corruptos o demasiado grandes se ignoran sin borrar sus bytes. `clear()` solo afecta a esa clave. Si el almacenamiento está lleno o denegado, `save()` devuelve `false`, conserva el último replay en la instancia para la sesión y no lanza al bucle del juego. En ese caso no se promete recuperación desde otra página o tras recargar. No añade campos que afirmen autoría humana, autenticación o verificación.

El verificador no toma vehículo, física, superficie, reloj ni posición inicial del documento. Selecciona el evento de su propio catálogo, reconstruye reglas y coteja firma completa, clave y versiones. Detiene y rechaza una recuperación, un estado no finito, una secuencia de controles inválida, una vuelta sin completar o inputs posteriores al primer cruce de meta. La firma identifica contenido; **no autentica al jugador ni demuestra que haya conducido una persona**.

## Evidencia ejecutada · historial Node y servicio local

Fuentes de aplicación recuperadas en staging: `/tmp/roadrushers-week-stage`. El workspace de Drive conserva archivos dataless; no se han sustituido esos placeholders con esta tarea. Se copiaron al staging únicamente los módulos y pruebas nuevos de este prototipo.

Comando ejecutado:

```sh
node --test /tmp/roadrushers-week-stage/tests/time-attack-replay.test.js /tmp/roadrushers-week-stage/tests/time-attack-verifier.test.js
```

Resultado: **18 pruebas aprobadas**, cero fallos: 10 de grabación/formato/límites y 8 de simulación/CLI. Cubren reglas modificadas, versiones incompatibles, datos no finitos, huecos, duplicados, tamaño por bytes, entradas después de meta, vueltas parciales y reclamaciones de tiempo/posición/velocidad del cliente. No es una auditoría de seguridad ni una prueba de carga.

Segunda entrega, 30/11: `node --test tests/time-attack-attempt.test.js tests/time-attack-replay.test.js tests/time-attack-verifier.test.js tests/time-attack.test.js` en staging: **46/46 aprobadas** (13 nuevas de lifecycle + 18 anteriores + 15 de progreso). El nuevo test de integración recorre las seis pistas usando `TimeAttackAttempt` antes/después de física, las reproduce exactamente en el verificador y compara capturas completas a 30/60/144 Hz con una pausa de 90 frames. También prueba reinicio, cancelación, primer cierre, asistencia, recuperación, relojes inválidos, secuencias de ticks, duración >180 s y límite de runs sin interrumpir el control local. Las pruebas de render y pausa son simuladas en Node; no certifican WebKit, Android ni comportamiento de un teléfono físico.

Fixture de navegador: `/tests/fixtures/time-attack-replay-capture.html`. Permite capturar una o las seis pistas sintéticas, consultar `userAgent`, tiempo, ticks y parciales, y descargar un array JSON `{eventId,serialized,expectedTime,splits}`. Usa un piloto automático explícito para diagnóstico, sin premios ni clasificación. El campo `engineHint` es una inferencia del user agent, no identificación certificada. La función compartida está en `tests/fixtures/time-attack-capture.js`; la fixture fuerza captura de diagnóstico, mientras que la asistencia en producción permanece excluida. Comparar cada `serialized` con `verifyTimeAttackReplay` y cada resultado derivado con `expectedTime`/`splits`; no pasar el array completo al CLI de replay individual.

La sección **Último intento local guardado** de esa fixture consulta, sin modificarlo, el almacenamiento de la aplicación en el mismo origen y permite descargar un replay individual para el CLI. Está separada del piloto sintético y no escribe datos ficticios en el almacén. Si nunca se ha completado una vuelta elegible en la aplicación, o el almacenamiento falló, no hay captura disponible. Preparar este acceso no demuestra que ya se haya obtenido/verificado una vuelta real del recorrido de producción.

Almacenamiento: `node --test tests/time-attack-capture-store.test.js tests/time-attack-attempt.test.js`: **19/19 aprobadas** (6 nuevas de almacenamiento y las 13 de lifecycle). Cubren sustitución de una sola entrada, namespaces ajenos intactos, rechazo de tamaño/esquema/versiones, bytes corruptos conservados, cuota/permiso denegados, normalización y ausencia de flags artificiales de verificación. No certifican persistencia nativa tras actualización de app; eso requiere dispositivo.

Las trazadas de prueba se generan con `RivalDriver` existente, semilla constante y los inputs canónicos devueltos por el grabador. Cliente simulado y verificador separado, ambos en el mismo motor Node/V8, produjeron estos tiempos exactamente iguales:

| Prueba | Tiempo bruto calculado | Ticks | Runs | Tamaño JSON observado |
| --- | --- | --- | --- | --- |
| Puerto | 22.780475491137487 s | 2.734 | 774 | 17.508 bytes |
| Aserradero | 26.84336728149388 s | 3.222 | 636 | 15.107 bytes |
| Faro | 29.50154174913075 s | 3.541 | 841 | 19.191 bytes |

También coinciden exactamente los ocho parciales. Verificar repetidamente produce el mismo resultado y dividir un run en dos no cambia la simulación. El CLI devuelve código 0 con resultados derivados y código 1 ante un archivo rechazado. No hay tiempos de jugador humano, ni mediciones de iPhone/Android, ni evidencia de retención. Que el piloto supere con margen los oros actuales confirma que los objetivos todavía deben calibrarse.

Uso sobre un replay exportado:

```sh
node scripts/verify-time-attack-replay.mjs replay.json
```

El CLI omite los frames completos del fantasma en stdout y muestra su cantidad; la función `verifyTimeAttackReplay(json)` devuelve también el fantasma.

## Evidencia entre motores de macOS · 30/11

El [informe final](../../artifacts/production-week/engine-check/2026-11-30-v8-jsc/report.json) terminó con `status: passed` y salida 0. Compara Node **24.22.3 / V8 13.6.233.17-node.63** con **JavaScriptCore macOS 22625.2.8.11.9, JSContext arm64**. Alcance y receta completa: [REPLAY_ENGINE_CHECK.md](REPLAY_ENGINE_CHECK.md).

Cada motor generó las seis pistas `ta-oval-v1`, `ta-esses-v1`, `ta-hairpin-v1`, `ta-puerto-v1`, `ta-aserradero-v1` y `ta-faro-v1`. Pasaron **12/12 cruces** (seis V8 → JavaScriptCore y seis JavaScriptCore → V8) y **12/12 controles contra las fuentes ESM del verificador en Node**. Los inputs serializados coincidieron byte a byte entre ambas generaciones. El origen es `runTimeAttackCapture`/`RivalDriver` sintético: 60 frames simulados por segundo, 120 Hz de física, inputs `q1024` y 120 iteraciones omitidas como pausa de fixture.

| Medida de los cruces | Resultado observado |
| --- | --- |
| Ticks y tiempo redondeado a milisegundos | Coinciden en los 12 cruces |
| Mayor diferencia absoluta de tiempo final | `1.2079226507921703e-13` segundos |
| Mayor diferencia absoluta de parcial | `1.6697754290362354e-13` segundos |
| Coma flotante global | `allFloatExact: false`; los valores no son idénticos entre motores |

Las tolerancias del diagnóstico se fijaron antes de comparar: `1e-7` segundos para tiempos/parciales/timestamps del fantasma, `1e-4 + 1e-12` para sus campos de pose guardados, y diferencia cero en ticks/milisegundos. No se modifica la física ni el protocolo de aceptación del servidor. La observación se limita a las muestras guardadas del fantasma y estas trayectorias; no prueba igualdad de todos los estados internos sin cuantizar.

Las **36 verificaciones** incluyen 12 locales durante generación, 12 cruzadas y 12 contra fuentes ESM. Cada una rechazó tres mutaciones: quitar el último tick (`incomplete`), añadir un tick tras meta (`trailing-ticks`) e introducir `time: 0.001` (`schema`): **108/108 rechazos esperados**. Son controles acotados, no una auditoría antitrampas.

Este harness ejecuta módulos de captura y verificación en procesos de laboratorio. **No ejecuta WKWebView/iPhone, Android/WebView, DOM, controles táctiles, audio, almacenamiento del juego ni HTTP; tampoco contiene una partida humana.** La pausa de fixture no representa Home, blur ni interrupción nativa. La evidencia reduce incertidumbre para estas versiones y seis trazadas sintéticas, pero no cierra compatibilidad móvil, integridad competitiva ni operación online.

## Evidencia nueva de WKWebView y recorrido UI · 30/11

La [prueba WKWebView](REPLAY_WKWEBVIEW_CHECK.md) ejecuta una app diagnóstica independiente en iPhone 17 Pro simulado, iOS nativo 26.3.1/WebKit 8623.2.7.10.4. Las seis pistas sintéticas pasan 12 cruces y 18 verificaciones, con 54/54 mutaciones rechazadas. Inputs, ticks y milisegundos coinciden; los floats temporales conservan diferencias de hasta `1.6697754290362354e-13` segundos. El bundle del juego permaneció idéntico. No es una prueba del ciclo de Capacitor ni del tacto en un teléfono.

El [recorrido UI separado](UI_CAPTURE_CHECK.md) parte de una vuelta con teclado operada por el asistente en la candidata 5 compilada: óvalo, plata, 23,497 segundos. `main.js` guardó 2.820 ticks/2.336 bytes; el verificador los reprodujo. La fixture de cliente cargó esa captura, la envió al servicio HTTP aislado con SQLite, obtuvo el mismo recibo al reintentar y mostró una única fila. No hubo generación de datos en la fixture ni envío desde la interfaz pública del juego. No cuenta como sesión humana ni como evidencia de autoría humana.

## Salvaguarda de versiones integrada · candidata 9

El [contrato revisado](RULESET_VERSIONING.md) fija 27 archivos: cierre del verificador y captura, configuración/catálogos, Three ESM instalado y resolución/build. El manifiesto tiene digest aprobado; no se renuevan hashes automáticamente. Un cambio de algoritmo con los mismos IDs bloquea la build móvil antes de promover y el arranque del servicio antes de DB/socket. Los workers perezosos y sus reemplazos comprueban el contrato antes/después de importar y lo comparan con el digest capturado por el padre.

Suite final 571/571; incluye cuatro cambios semánticos rechazados antes de crear una DB, arranque real del CLI y tres regresiones del ciclo de workers. [Tests y fuente congelada](../../artifacts/production-week/iteration-9/tests-run.json). El servicio existente de 5187 se actualizó conservando datos y ventana; health/eventos responden. [Evidencia](../../artifacts/production-week/iteration-9/service-updated.json).

No cambia física, IDs ni replays existentes. Protege contra deriva accidental de fuentes en los entrypoints revisados; no impide que un operador altere los propios guardas ni sustituye compatibilidad entre motores, prueba humana o integridad de plataforma. No se ha configurado CI remoto ni una distribución/operación online pública.

## Integración del jugador · candidata 11

[Flujo final](COMPETITION_PLAYER_FLOW.md) y [contrato v2](ONLINE_COMPETITION_CONTRACT.md): calendario fechado, piloto/renovación/borrado, envío explícito con pendiente persistente, clasificación y ghost verificado están conectados a main. Dos vueltas CUA de 31,408/39,281s recorren juego→servidor y conservan el PB; E2E real cubre pérdida de respuesta, recarga, cierre y borrado aislado. Suite 675/675. [Evidencia y límites](CANDIDATE_11.md). La build de distribución permanece off; no se ha desplegado servicio público ni validado dispositivo físico.

## Gates pendientes antes de un ranking público

| Gate | Criterio necesario | Estado |
| --- | --- | --- |
| Integración cliente | Captura antes de cada tick, input canónico aplicado al coche, cierre al primer cruce, UI para límites y fallo de envío. | Captura, UI, cliente y almacenamiento integrados. Dos vueltas desde main atraviesan el servidor local, recibo/ranking/ghost; configuración de distribución off. Falta sesión humana, Capacitor en dispositivos y operación pública. |
| Compatibilidad de motores | Capturas reales en iOS/WKWebView y Android/WebView reproducidas en el verificador, incluyendo contactos, derrapes, pausas y distintas tasas de render. | **P1 pendiente.** Seis pistas sintéticas pasan JavaScriptCore macOS y WKWebView del simulador ↔ Node/V8 en ambos sentidos, con tolerancias explícitas y floats distintos. Falta captura del ciclo real de Capacitor, Android y dispositivos físicos, y partida humana. |
| Versiones inmutables | Build de física y catálogo fijados en CI; cambiar algoritmos exige nueva versión y categorías separadas. No basta mantener una cadena de versión sin actualizar. | Guard de 27 archivos integrado y probado en build móvil, CLI y workers; rechaza deriva con IDs anteriores. Falta ejecución en CI remoto y distribución/versionado operativo. |
| Autoridad del evento | El servidor decide evento activo, periodo, elegibilidad, reglas y cierre; el reloj local no concede premios. | Calendario fechado de retos separado del trazado, ventanas UTC y reglas inmutables en servicio local. Operación remota pendiente. |
| Identidad y envío | Identidad pseudónima autenticada, autorización, token de intento cuando corresponda, idempotencia y protección contra repetición de envíos. | Bearer aleatorio con hash persistido, caducidad, renovación/borrado explícitos e idempotencia implementados localmente; pendiente persistente y recuperación probados. Identidad anónima no impide cuentas múltiples ni prueba autoría; no hay token de intento ni recuperación de cuenta. |
| Abuso operativo | Límite de cuerpo antes del parser, rate limiting por identidad y origen, cuota de CPU, cola/worker aislado con timeout, límites de concurrencia y observabilidad. | HTTP local con límites de cuerpo, cuotas acotadas, cancelación y deadline; pool acotado y estadísticas sin payloads. [Carga local acotada comprobada](COMPETITION_LOAD_CHECK.md): saturación con re-admisión, cuota IP, cuerpo/deadline y cierre (3/3 escenarios). Pendientes peor caso, carga sostenida/distribuida, límites del proceso/contenedor, observabilidad operativa y despliegue. Ver [ONLINE_LOCAL_SERVICE.md](ONLINE_LOCAL_SERVICE.md). |
| Persistencia y premios | Escrituras transaccionales, reglas de desempate, idempotencia de recompensas, versiones separadas y recuperación ante fallos. | SQLite schema 3, API v2, PB/ghost y recibos. [Journal independiente](COMPETITION_DELETION_JOURNAL.md) aplica borrados pendientes antes de servir/confirmar resultados y al restaurar una copia anterior. Sin adopción automática de schema 1/2 ni premios económicos. Pendientes copia externa, prueba de recuperación del alojamiento, checkpoint fiable y retención. |
| Integridad competitiva | Política y controles para bots, inputs sintéticos, carreras asistidas y exploits físicamente válidos. Reproducir física no demuestra juego humano. | Pendiente de diseño y pruebas adversariales. |
| Operación | Alojamiento, costes, despliegue, monitorización, rollback, eliminación/retención de datos y soporte. | Sin despliegue. Herramientas locales de recuperación con reconciliación de borrados; no hay backups programados/externos ni monitorización. La integridad local no detecta un rollback coherente de ambos archivos sin referencia externa. Conservar el journal vigente y definir retención/soporte siguen pendientes. |

La función síncrona actual sirve como núcleo de laboratorio. No exponerla directamente en un servidor público: una solicitud puede consumir hasta 21.600 pasos de física; los límites de frecuencia, concurrencia y tiempo de CPU deben existir fuera de la función. No se han utilizado cuentas ni servicios para simular que esos componentes estén disponibles.

Decisión propuesta para el día 3: continuar hacia online solo si se demuestra compatibilidad entre motores y se completa el servicio con los controles anteriores. Si falla ese gate, mantener una beta local honesta y conservar este verificador como base de la siguiente iteración.
