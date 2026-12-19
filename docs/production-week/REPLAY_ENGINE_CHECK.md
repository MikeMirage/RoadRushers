# Replays sintéticos: V8 y JavaScriptCore de macOS

30/11/2026. **Las seis pistas pasan en ambos sentidos**, con ticks y tiempo en milisegundos iguales. La comprobación se ejecutó en un Mac arm64 con los módulos actuales del juego y del verificador, sin modificar física, reglas, captura productiva ni servicio. Es evidencia de compatibilidad para estos inputs sintéticos y estas versiones concretas; **no valida WKWebView, iPhone, Android, input humano ni aceptación online**. El P1 de captura humana y validación móvil permanece abierto.

## Resultado observado

[Informe final](../../artifacts/production-week/engine-check/2026-11-30-v8-jsc/report.json), ejecución de 16,204 segundos y código de salida 0. Los tiempos de proceso no son un benchmark móvil.

| Pista | Tiempo derivado, ms | Tick del primer finish | Muestras del fantasma | Runs de input |
| --- | ---: | ---: | ---: | ---: |
| `ta-oval-v1` | 20.193 | 2.424 | 405 | 297 |
| `ta-esses-v1` | 27.613 | 3.314 | 554 | 552 |
| `ta-hairpin-v1` | 27.268 | 3.273 | 547 | 451 |
| `ta-puerto-v1` | 22.780 | 2.734 | 457 | 774 |
| `ta-aserradero-v1` | 26.843 | 3.222 | 538 | 636 |
| `ta-faro-v1` | 29.502 | 3.541 | 592 | 841 |

Cada motor generó seis intentos. Sus inputs serializados coinciden byte a byte para cada pista; los SHA-256 están en `independentPilotInputs`. Se verificaron **12 cruces** (6 V8 → JavaScriptCore y 6 JavaScriptCore → V8), más **12 controles** contra los módulos ESM originales de Node. Los seis controles V8 bundle → V8 fuente son exactamente iguales en tiempo, checkpoints y fantasma.

Hay diferencias de coma flotante entre motores:

- Mayor diferencia absoluta de finish: **1,2079226507921703 × 10⁻¹³ segundos**.
- Mayor diferencia absoluta de checkpoint: **1,6697754290362354 × 10⁻¹³ segundos**.
- Diferencia máxima de los nueve campos de pose guardados del fantasma: **0**. Solo cambia su timestamp terminal en la misma cantidad que el finish.
- Los ocho checkpoints se completan en orden, las medallas y los tiempos enteros en milisegundos coinciden y no se añade ni pierde ningún tick. `allFloatExact` es **false**; no se ha reemplazado esa observación por un redondeo del informe.

## Motores y código realmente ejecutados

| Componente | Versión / superficie |
| --- | --- |
| V8 | `13.6.233.17-node.63`, Node `24.22.3`, arm64 |
| JavaScriptCore | framework macOS `22625.2.8.11.9`, `JSContext`, arm64 |
| Sistema informado por JavaScriptCore | macOS `27.2.1`, build `26B131` |
| Compilador del pequeño host | Apple Swift `6.2.4` |
| Empaquetado | Rolldown `1.2.16`, instalado con Vite `8.3.5`; solo este proceso usó Node local `25.7.0` |
| Física | `drive-120hz-v3-legacy-speed` |
| Reglas | `standing-stock-q1024-2` |
| Inputs | `q1024-rle-v1`, 120 Hz |

El [manifiesto fuente](../../artifacts/production-week/engine-check/2026-11-30-v8-jsc/source-manifest.json) registra 24 módulos y hashes del lockfile y bundle. Ambos motores ejecutan el mismo IIFE sin minificar, SHA-256 `81c7f8fd74e50a0f5dcceff204690a3e9f5d6ebadd5ca30252d5622da1850233`. El control ESM vuelve a cargar `verifyTimeAttackReplay` desde sus fuentes para evitar atribuir solo al empaquetador una coincidencia.

La versión Node 24 incluida en ChatGPT no puede cargar el binding nativo de Rolldown por la comprobación de Team IDs de macOS. Se conservó ese [fallo de empaquetado, salida 1](../../artifacts/production-week/engine-check/node24-bundler-rejected/report.json) y su [causa completa](../../artifacts/production-week/engine-check/node24-bundler-rejected/bundle.log). La opción explícita `--bundle-node /usr/local/bin/node` usa el Node ya instalado para empaquetar. **La simulación y verificación V8 siguen usando Node 24.22.3**. No se descargó una dependencia, modificó una firma ni cambió una política del sistema; Node 25 no se propone como runtime del servicio.

`JSContext` no incluye la API web `TextEncoder`. El host Swift aporta únicamente los bytes UTF-8 mediante Foundation para el límite de tamaño del replay; un autotest compartido comprueba ASCII, multibyte, emoji y un surrogate sin pareja. No se reemplazan `Math`, los relojes de simulación ni ninguna operación de física.

## Cobertura, tolerancias y autoridad del resultado

El fixture reutiliza `runTimeAttackCapture`, `TimeAttackAttempt` y `RivalDriver` con fuente aleatoria constante `0.5`: 60 frames simulados por segundo, física a 120 Hz y 120 iteraciones omitidas como pausa. Esta pausa es un calendario de fixture, **no** una interrupción del sistema, blur ni segundo plano nativo. No intervienen `main.js`, DOM, controles táctiles, render, audio, almacenamiento de récords ni HTTP.

Las tolerancias se fijaron antes de la primera comparación y están incluidas en cada informe:

| Comparación | Condición para pasar |
| --- | --- |
| Catálogo, contexto, firma, medalla, ticks y `Math.round(time * 1000)` | Igualdad exacta; seis pistas obligatorias |
| Finish, ocho tiempos de checkpoint y timestamps del fantasma | Diferencia absoluta ≤ `1e-7` segundos |
| Campos guardados de pose: x/y/z, heading/pitch/roll, steer, speed, distance | Diferencia absoluta ≤ `1e-4 + 1e-12` en sus unidades, un quantum del formato más margen de representación |
| Fantasma | Mismo número de muestras, diez valores finitos por muestra, tiempos crecientes desde 0 hasta finish |

Se compara cada campo de cada muestra guardada; el formato de fantasma muestrea aproximadamente a 20 Hz y redondea poses a cuatro decimales. **No se afirma igualdad de todas las posiciones internas sin cuantizar a cada tick**. El informe conserva diferencias exactas, conteos de valores distintos y máximos por campo, además del resultado con tolerancia.

`verifyTimeAttackReplay` vuelve a simular únicamente inputs: el cliente no decide el tiempo aceptado. El total de **36 verificaciones** es 12 locales durante generación + 12 cruzadas + 12 contra fuente ESM. En cada una se comprobaron tres mutaciones: **108/108 rechazos esperados**:

1. Quitar el último tick: `incomplete`.
2. Añadir un tick después del primer finish: `trailing-ticks`.
3. Insertar un campo `time: 0.001`: `schema`.

Las tolerancias pertenecen a este diagnóstico; no cambian el protocolo ni autorizan al servidor a aceptar ticks adicionales, tiempos declarados, asistentes o récords de este piloto sintético.

## Ejecución reproducible y límites del CLI

Archivos nuevos: `scripts/check-replay-engines.mjs`, `tests/fixtures/replay-engine-probe.js` y `scripts/native/ReplayEngineProbe.swift`. Desde el checkout completo de staging, con dependencias ya instaladas:

```sh
/Applications/ChatGPT.app/Contents/Resources/node scripts/check-replay-engines.mjs --self-test
/Applications/ChatGPT.app/Contents/Resources/node scripts/check-replay-engines.mjs \
  --bundle-node /usr/local/bin/node \
  --out artifacts/production-week/engine-check/otra-ejecucion
```

El destino debe ser nuevo. Sin `--out` se crea una carpeta fechada. `--bundle-node` puede omitirse si el Node invocante carga el binding de Rolldown; nunca cambia el ejecutable de verificación. No se invoca una build móvil, no se consulta red y no se modifica ningún archivo de juego o configuración.

- Límite por proceso: 60 segundos por defecto, ajustable mediante `--timeout-ms` entre 10 y 120.000 ms. Compilación Swift: hasta el doble, limitada a 120 segundos. Presupuesto total de procesos: 300 segundos. Agotar un plazo mata el grupo del proceso y devuelve fallo.
- SIGINT/SIGTERM cancelan el trabajo activo. Logs acotados a 2 MiB por stream; JSON y bundle de entrada al host acotados a 32 MiB. Los temporales, binario y caches de compilación se crean dentro de `/tmp/rr-replay-engines-*` y se limpian al terminar.
- Salida **0**: cobertura completa y comparaciones/controles aprobados. **1**: divergencia, rechazo inesperado, infraestructura o cancelación. **2**: argumentos inválidos. Un motor ausente o una pista fallida nunca reduce el denominador ni produce un pase parcial.
- `--self-test` pasó: mutaciones de tiempo/ticks/checkpoints/ghost/contexto, cobertura ausente, controles negativos ausentes, tolerancia con exactitud separada, timeout, logs excesivos, salida de proceso no cero y cancelación. [Log](../../artifacts/production-week/engine-check/2026-11-30-v8-jsc/harness-self-test.log).

Los JSON `v8-generated`, `jsc-generated`, `v8-to-jsc`, `jsc-to-v8`, `v8-to-v8-source` y `jsc-to-v8-source` conservan los resultados y fantasmas completos. El informe enlaza las invocaciones y el manifiesto registra código/dependencias para repetir la misma prueba. Los artefactos se quedan fuera de la app.

Para cerrar compatibilidad móvil faltan capturas reales del ciclo de juego en WKWebView/iPhone y Android, controles/pausa/reintento nativos y su verificación con el servidor objetivo. Esta muestra de seis conducciones no demuestra determinismo universal de coma flotante, cobertura de todas las trayectorias ni seguridad antitrampas de producción.
