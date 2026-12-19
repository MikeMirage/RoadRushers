# Ensayo local de carga de la competición

Se comprueba el servicio HTTP, el pool real de verificación y SQLite juntos, con capturas sintéticas en bases desechables. El cliente generador y el servidor usan procesos separados. No se dirige tráfico a los servicios existentes, a un proveedor externo ni al ranking de jugadores.

## Alcance y reproducción

Desde la copia de trabajo completa con dependencias (`/tmp/roadrushers-week-stage` en esta sesión), usando Node 24.22.3:

```sh
/Applications/ChatGPT.app/Contents/Resources/node scripts/check-time-attack-load.mjs
```

El comando tiene carga acotada y no admite una URL, host o base de datos externos. Cada escenario inicia un hijo en loopback con una base temporal propia. Se comprueba el contrato de reglas antes de importar la simulación. Los resultados son agregados; las credenciales y cuerpos de replay no forman parte del informe.

- **Ráfaga:** 64 solicitudes de envío repartidas entre cuatro pilotos, con un máximo de 32 conexiones del generador. Se conservan los valores del servicio: dos workers, ocho trabajos en cola y dos segundos de plazo de ejecución. Tras drenar, se cotejan filas/recibos, ranking, ghost del PB vigente y reintentos idempotentes. Se reenvía además una captura rechazada: debe volver a verificarse y guardarse una sola vez, y su siguiente reintento debe recuperar ese recibo.
- **Cuota:** un proceso independiente alcanza el límite de 120 solicitudes por IP/minuto y comprueba el rechazo de la siguiente. Una respuesta de salud también consume esa cuota; su rechazo después de agotarla no equivale a un bloqueo del proceso.
- **Cuerpos:** otro proceso comprueba el límite de 512 KiB y el plazo total de cinco segundos para una solicitud incompleta, sin alcanzar el verificador ni confirmar resultados. Después se comprueba la respuesta de salud.

La ráfaga respeta el máximo de veinte envíos por piloto/minuto: los rechazados y los reintentos también consumen cuota. El límite nativo de 64 conexiones del servidor no se estresa con un cliente limitado a 32. No se incrementan cuotas ni plazos para conseguir un resultado favorable.

## Interpretación de las medidas

Las latencias se miden desde el cliente local e incluyen transporte y espera en su agente. Las sondas de salud se programan junto a la ráfaga; no acreditan solapamiento con la simulación de un worker. Se registra el número de observaciones junto a sus percentiles; no representan latencia de internet ni sesiones de juego móvil. La memoria RSS corresponde al proceso servidor y sus workers, separado del generador; los máximos muestreados pueden omitir picos entre muestras. El tiempo de CPU describe esta ejecución, no una reserva de capacidad. No se ha instrumentado el retardo del bucle de eventos. Referencias de medición: [Node process](https://nodejs.org/download/release/v24.12.0/docs/api/process.html), [Node perf_hooks](https://nodejs.org/download/release/v24.12.0/docs/api/perf_hooks.html).

El cierre debe terminar workers y conexiones, verificar el resultado persistido y eliminar únicamente el directorio temporal propio. Una terminación forzada cuenta como fallo aunque pueda limpiarse el directorio. Un proceso que responde no basta para declarar correcto el ensayo: también deben cumplirse las invariantes de resultados y recursos.

## Regresión sobre schema 3 · entrega 15

Tras añadir el journal duradero se repitió el mismo arnés con una pareja protegida nueva por proceso: **3/3 escenarios pasan**, fuentes estables, 208 solicitudes agregadas. Se conservan 10 aceptados/54 rechazos de cola, cuatro PB/ghosts y reintentos sin duplicación; un intento antes rechazado se admite después de drenar (11 recibos finales). Cuota y cuerpos/plazos pasan; los tres hijos cierran sin forzarlos y sus directorios se eliminan. RSS máximo muestreado de ráfaga: 151,09 MiB; sigue sin ser una cuota ni medida de capacidad de alojamiento. [Informe 15](../../artifacts/production-week/iteration-15-deletions/load-report.json), [comando/hashes](../../artifacts/production-week/iteration-15-deletions/load-run.json). La física y C12 permanecen intactos.

## Resultado histórico · entrega 14

**Tres escenarios aprobados**, con fuentes estables en Node 24.22.3, macOS arm64, Apple M4 Pro (14 CPU lógicas). Captura sintética `ta-oval-v1`: 20.193 ms, 2.424 ticks y 7.917 bytes. [Informe final](../../artifacts/production-week/iteration-14-load/load-report.json), [comando y hashes](../../artifacts/production-week/iteration-14-load/load-run.json).

| Caso | Resultado observado |
| --- | --- |
| Ráfaga de 64 envíos | 10 recibos nuevos (`201`); 54 rechazos `queue-full` (`429`). Máximos muestreados: 2 workers activos y 8 trabajos en cola. |
| Después de drenar | Cuatro PB/ghosts recuperados; cuatro reintentos de recibos sin volver al pool. Un envío antes rechazado obtiene `201`; al repetirlo devuelve `200`. Total final: 11 recibos únicos, cuatro PB y cuatro ghosts. |
| Cuota IP | 120 solicitudes permitidas, la 121 rechazada (`429`) con `Retry-After: 60`. No se falseó el reloj. |
| Cuerpo excesivo/incompleto | 524.289 bytes rechazados (`413`); un cuerpo incompleto termina con `408` tras 5.003 s observados. Cero llamadas al pool y cero recibos en este escenario; salud posterior `200`. |
| Cierre | Los tres procesos terminan sin forzarlos, workers/solicitudes a cero y directorios propios eliminados. |

RSS máximo muestreado del servidor durante la ráfaga: **148.92 MiB**, incluidos workers. No es una cuota de memoria ni una prueba para elegir el tamaño del servidor. La latencia agregada de la ráfaga incluye los rechazos rápidos; no debe presentarse como el p95 de envíos aceptados. `verificationCalls` cuenta las llamadas al pool, incluidos rechazos de admisión, y no equivale al número de simulaciones completadas.

Los [tres controles de CLI/IPC](../../artifacts/production-week/iteration-14-load/cli-guards.json) también pasan: ayuda sin arranque, URL externa rechazada y fixture sin IPC rechazada. El primer ensayo se conserva en [evidencia anterior](../../artifacts/production-week/iteration-14-load/before-recovery-assert/load-report.json); el final añade admisión de trabajo nuevo tras saturación. Revisión independiente del arnés y de ese incremento completada. Las [fuentes de física/runtime](../../artifacts/production-week/iteration-14-load/contracts.json) y la candidata C12 siguen intactas; no se recompiló ni modificó el backend existente. [Comprobación de alcance](../../artifacts/production-week/iteration-14-load/final-check.json).

Fuentes: [arnés](../../scripts/check-time-attack-load.mjs) y [servidor desechable](../../tests/fixtures/time-attack-load-server.mjs).

## Límite de lanzamiento

Se usa una captura sintética del primer trazado: no representa el peor caso de 180 segundos/21.600 ticks. Este ensayo no valida alojamiento, proxy/TLS, tráfico distribuido, pausas de disco, fugas durante sesiones largas, aislamiento de recursos del contenedor ni autoría humana de inputs. Las cuotas usan la IP de la conexión y no confían en cabeceras reenviadas: un despliegue detrás de proxy/NAT necesita diseñar y probar esa frontera antes de inferir cuántos jugadores admite. No se fija un SLA ni se publica el servicio con este resultado.

La candidata móvil continúa siendo C12, con la competición pública apagada. El [gate online](ONLINE_GATE.md) mantiene los requisitos de dispositivos reales, integridad, operación, borrados y soporte.
