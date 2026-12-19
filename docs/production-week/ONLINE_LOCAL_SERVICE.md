# Competición asíncrona · servicio local

## Addendum C11 · interfaz opcional y protocolo v2

1/12/2026. [ONLINE_COMPETITION_CONTRACT.md](ONLINE_COMPETITION_CONTRACT.md) define el contrato vigente v2. Las fuentes del juego incorporan una UI de competición y su controller, con configuración de build `off` por defecto. La variante de prueba solo permite loopback y se rotula **Competición de prueba**. No hay en este addendum una afirmación de despliegue público, build C11 nativa verificada ni nuevos resultados de suite final.

El protocolo separa `challengeId` (reto y ventana) de `courseEventId` (pista/reglas de la captura). Añade calendario UTC explícito, detalle de reglas, ranking con posición propia, ghost/parciales verificados del PB vigente y creación, consulta, renovación y borrado de identidad. La migración histórica SQLite v1→v2 conserva filas, pero ahora solo se permite en aislamiento explícito sin HTTP; el servicio operativo exige schema 3 y journal. El detalle completo está en el contrato v2, sin reemplazar la evidencia histórica de este documento.

En la UI habilitada, abrir Reto diario consulta el servicio; no crea un piloto. Correr puede hacerse sin piloto; una vuelta terminada solo prepara una candidata. Crear piloto y enviar es una acción explícita combinada; crear piloto por separado no envía. La app persiste en `roadrushers.competition.v1` una identidad ligada al servicio y un único envío inmutable antes del POST. Comprobar un pendiente reutiliza sus bytes/clave incluso después del cierre, sujeto a identidad vigente. Cancelación/timeout conserva la incertidumbre: no autoriza sustituir el envío ni regenerar identidad. Los récords y premios locales permanecen separados de la confirmación remota.

El token de la UI de competición se conserva en su almacenamiento local; el token de la fixture v1 histórica continúa siendo solo de memoria. El servidor guarda el hash del token. Renovar extiende explícitamente el acceso vigente durante 30 días, sin cambiar piloto/token; no reactiva accesos caducados. DELETE acepta el token original caducado únicamente para borrar el piloto y sus envíos, PB y ghosts. La UI espera confirmación remota antes de limpiar el estado local y conserva un indicador de borrado incierto. Descartar un pendiente solo elimina su copia local; no borra un resultado remoto.

La frase histórica «no se guardan frames de fantasma» ya no describe v2: se guardan ghost/parciales derivados del PB vigente, sustituidos al mejorarlo. Los recibos anteriores se conservan y los inputs completos del replay no se persisten en SQLite. La caducidad del token no establece un plazo de borrado general. Hosting, logs, backup/restauración, retención operativa, soporte y cierre físico/antitrampas siguen pendientes; implementar DELETE no resuelve por sí solo esos gates. No se ha migrado ni expuesto una base de datos por redactar este documento.

Fuentes: [configuración](../../src/time-attack-competition-config.js), [controller](../../src/time-attack-competition.js), [almacenamiento](../../src/time-attack-competition-storage.js), [cliente](../../src/time-attack-service-client.js), [UI](../../src/time-attack-competition-ui.js), [store](../../server/time-attack-service-store.mjs). [Datos/privacidad actualizados](DATA_FLOW_REVIEW.md).

## Recuperación local · 1/12/2026

La versión protegida actual requiere una base schema 3 vinculada al [journal de borrados](COMPETITION_DELETION_JOURNAL.md). Registra la intención antes de purgar las filas; cada operación y el arranque HTTP reconcilian lo pendiente. El [backup v2 y su restauración](COMPETITION_RECOVERY.md) usan el journal existente, aplican borrados a un destino nuevo y emiten un recibo de recuperación. Si falta el registro o no es compatible, la operación falla; no lo crea de nuevo. Conservar su versión vigente, backup externo, checkpoint independiente, retención y monitorización siguen siendo requisitos de operación. C12 y su configuración online `off` no cambian; las bases históricas de laboratorio se preservan.

## Ensayo de carga local · 1/12/2026

[Arnés y resultados](COMPETITION_LOAD_CHECK.md): tres procesos nuevos prueban ráfaga, cuota IP y cuerpos excesivos/lentos con los límites reales. La cola rechaza el exceso y admite una captura antes rechazada después de drenar; no duplica su recibo. Cierre/limpieza comprobados. El ensayo no cambia este servidor, no usa sus bases existentes y no mide capacidad del alojamiento ni juego humano. La carga sostenida y el peor caso de simulación permanecen abiertos.

## Entrega v1 histórica · diagnóstico separado

Esta entrega conecta cliente de diagnóstico, HTTP, verificador en workers y SQLite. **No está desplegada ni habilitada en la pantalla del juego.** Las pruebas usan identidades y vueltas sintéticas dentro de bases temporales, separadas del progreso y de cualquier clasificación futura. El gate de lanzamiento sigue en [ONLINE_GATE.md](ONLINE_GATE.md).

## Arranque actual de una pareja nueva

Desde la copia recuperada `/tmp/roadrushers-week-stage`, con Node 24 LTS. En este equipo está disponible la versión 24.22.3:

```sh
/Applications/ChatGPT.app/Contents/Resources/node scripts/serve-time-attack.mjs \
  --db /ruta/privada/competition.sqlite \
  --journal /ruta/privada/deletions.sqlite --initialize --port 0 \
  --opens-at 2026-11-30T00:00:00Z \
  --closes-at 2026-12-08T00:00:00Z
```

El directorio privado debe existir y ambos nombres estar libres. Para reiniciar la pareja se omite `--initialize` y se conserva el mismo journal; no se reutilizan las bases históricas 5187/5191. También existe `npm run server:local -- ...` si el `node` de PATH es el elegido. Escucha solo en `127.0.0.1`, puerto 5187 por defecto; `--port 0` asigna uno efímero. Sin `--db` crea una pareja temporal nueva. Al repetir una base, reglas, nombres y ventanas deben coincidir. Las fechas del ejemplo son de laboratorio, no un calendario público.

La fixture se sirve desde el Vite de desarrollo: `http://127.0.0.1:5184/tests/fixtures/time-attack-service.html`. Permite conectar, crear una identidad, cargar la última captura del mismo origen, enviarla y consultar resultados. No está incluida en el paquete de tienda. El CLI permite por defecto los orígenes exactos `http://127.0.0.1:5184` y `http://localhost:5184`; `--allow-origin` establece una lista explícita alternativa. La partida y la fixture deben usar el mismo origen para compartir la captura; los guardados de la vista previa en 5186 no aparecen automáticamente en 5184.

El token solo vive en memoria de la fixture. Recargar pierde esa identidad local de diagnóstico. No se imprimen tokens ni replays; los resultados remotos se pintan como texto. La clave de idempotencia se conserva al reintentar la misma captura con la misma identidad. Un fallo de red no toca PB, medallas ni economía local. No hay envíos automáticos desde `main.js`.

## Recorrido y límites

1. El servidor entrega eventos de su catálogo y reloj. La ventana es `[opensAt, closesAt)`.
2. Una identidad seudónima recibe un token aleatorio de 32 bytes, válido 30 días. SQLite guarda su hash SHA-256. No hay email, nombre libre, recuperación de cuenta ni sincronización entre dispositivos.
3. HTTP valida identidad, evento, cuota, tipo y bytes antes de la simulación. Canonicaliza el documento válido y calcula su hash; espacios y orden de propiedades no crean otro envío.
4. El worker reproduce física, controles, primer cruce y reglas desde el catálogo. El tiempo declarado por un cliente es un campo inválido, no una entrada al cálculo.
5. SQLite confirma recibo y PB en una transacción. Una clave repetida con el mismo documento devuelve el recibo anterior; con otro documento devuelve conflicto. Una solicitud concurrente todavía pendiente responde 409 reintentable con la misma clave.
6. La clasificación usa milisegundos redondeados del resultado del servidor. Empates comparten puesto de competición; el orden visual usa fecha de recepción e identidad. Una marca más lenta o empatada no sustituye el PB.

| Control | Configuración local por defecto |
| --- | --- |
| Cuerpo de replay | 512 KiB UTF-8; se cuenta durante lectura, antes del parser |
| Plazo de solicitud | 5 s desde la recepción de cabeceras, incluyendo cuerpo, cola y verificación; cancelación al desconectar |
| Workers | 2 activos, 8 en cola; 2 s de ejecución por trabajo |
| Solicitudes | 120/IP/min; altas 5/IP/min; envíos 20/jugador/min |
| Memoria de transporte | Máximo 1.024 entradas de cuotas, 32 verificaciones en curso y 64 solicitudes/conexiones |
| Respuesta cliente | 64 KiB, esquema validado; timeout y cancelación; sin reintentos automáticos |
| Persistencia | SQLite WAL, transacciones cortas, esquema versionado; un proceso de servicio |
| Red | Loopback, Host validado, CORS explícito, sin cookies, sin seguir redirecciones |

El plazo no es una garantía de tiempo real: SQLite es síncrono y un commit puede terminar antes de que el cliente reciba un timeout. Reintentar con la misma clave recupera el recibo confirmado. El cierre cancela solicitudes, termina workers y cierra la base; no intenta drenar todas las vueltas pendientes. El proceso no imprime las excepciones internas en respuestas.

Se guardan identidades seudónimas, hashes, metadatos de eventos y recibos/PB. No se guardan cuerpos de replay ni frames de fantasma en SQLite. Esto limita lo que puede hacerse después: descarga de fantasmas rivales, revisión histórica de inputs, borrado/retención y recuperación de cuenta aún requieren un diseño e implementación explícitos.

`node:sqlite` se documenta como release candidate en [Node 24](https://nodejs.org/docs/latest-v24.x/api/sqlite.html). Se ha elegido el runtime LTS disponible para validar esta entrega, sin añadir dependencias nativas o cambiar el runtime global de la máquina.

## Verificación

Suite histórica de la entrega local (`iteration-3`): **506/506 aprobadas** con Node 24.22.3 LTS, cero fallos, en staging. Incluye 13 casos de store, 17 de transporte, 13 de cliente y el recorrido integrado real de las seis pistas con reintento canónico, rechazo de tiempo/posición inventados y reinicio de SQLite. El transporte comprueba también cabeceras/cuerpo lentos, cancelación, cuotas, origen/Host y resultado de otra pista. Datos sintéticos en bases temporales: no son marcas de personas ni una prueba de rendimiento móvil.

Evidencia: `artifacts/production-week/iteration-3/tests.log`, `tests-run.json` y `http-tests.log`. `tests-first.log` conserva el fallo inicial 400/408 que se corrigió antes de la suite final. El servicio en 5187 responde a GET de salud, seis eventos y ranking vacío; la fixture se entrega en 5184 (`preview.json`). No se declara comprobación visual de esa fixture. La build móvil anterior no incorpora este cliente diagnóstico ni expone el servicio.

```sh
/Applications/ChatGPT.app/Contents/Resources/node --test \
  tests/time-attack-service-store.test.js \
  tests/time-attack-http.test.js \
  tests/time-attack-service-client.test.js \
  tests/time-attack-service-integration.test.js
```

## Evidencia adicional entre motores · 30/11

El [diagnóstico JavaScriptCore/V8](REPLAY_ENGINE_CHECK.md) terminó con salida 0: [informe final](../../artifacts/production-week/engine-check/2026-11-30-v8-jsc/report.json). Node **24.22.3 / V8 13.6.233.17-node.63** y **JavaScriptCore macOS 22625.2.8.11.9 en JSContext arm64** generaron seis pistas sintéticas cada uno; pasaron **12/12 cruces bidireccionales** y **12/12 controles contra las fuentes ESM de Node**. Las 36 verificaciones totales también rechazaron las 108 mutaciones esperadas de vuelta incompleta, tick después de meta y tiempo declarado por cliente.

Ticks y milisegundos coinciden en los cruces, pero **los floats no son idénticos** (`allFloatExact: false`): diferencia máxima final `1.2079226507921703e-13` segundos y de parcial `1.6697754290362354e-13` segundos. Las tolerancias del harness son `1e-7` segundos para tiempos y `1e-4 + 1e-12` para poses guardadas; no alteran el protocolo ni la autoridad del verificador. Node local 25.7.0 se usó únicamente para empaquetar por una limitación de carga del binding de Rolldown; simulación y verificación V8 permanecieron en Node 24.22.3.

Son trazadas de `RivalDriver` sintético con una pausa de calendario simulada. La prueba ejecuta captura y verificador sin `main.js`, interfaz, HTTP ni SQLite: no amplía el E2E del servicio a una WebView. **No hay evidencia de WKWebView/iPhone, Android/WebView ni partida humana en este resultado. El P1 de validación móvil y captura humana sigue pendiente**, igual que el lanzamiento público.

## Antes de abrirlo a jugadores remotos

Quedan pruebas de captura real en WKWebView/Android y del recorrido completo de la UI; política y controles contra automatización; alojamiento/HTTPS, supervisión y límites del proceso; respaldo y restauración operativa, borrado/retención, distribución de versiones y soporte. La prueba de reinicio de SQLite no es una prueba de restauración de backup.

La identidad anónima no impide que una persona cree varias identidades. La resimulación demuestra una trayectoria físicamente válida; no demuestra quién condujo ni que fuese humano. No se han contratado cuentas, infraestructura ni servicios de pago para esta entrega.
