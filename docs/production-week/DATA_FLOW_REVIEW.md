# Flujo de datos y red · revisión de código

Actualización C12: el lector de licencias hace una petición fija a `/THIRD_PARTY_NOTICES.txt` al abrirlo/reintentar. En móvil corresponde al archivo del paquete; no añade endpoint remoto, identidad, telemetría ni persistencia. El texto queda en memoria durante la sesión y se muestra escapado. [Recorrido y límites](CANDIDATE_12.md).

## Addendum C11 · competición opcional en fuentes

1/12/2026. Este apartado actualiza el inventario técnico con la integración de `main.js`, el controller, el cliente v2, su almacenamiento y la UI de competición. **No acredita una build C11 publicada, tráfico observado en teléfono ni operación de un servicio público.** Las cifras y comprobaciones del inventario del 30/11 que sigue son históricas. En particular, su afirmación de que `time-attack-service-client.js` está fuera del grafo de `main.js` ya no describe estas fuentes.

La configuración revisada en `src/time-attack-competition-config.js` tiene `mode:'off'`: no se construye el controller/cliente, no se abre el almacén de competición y no aparecen sus acciones. La integración admite además una build `preview`, limitada a loopback y rotulada **Competición de prueba**, o `live`, que exige HTTPS y URLs de privacidad/soporte configuradas. Son opciones de build, no un destino editable mediante query, menú o guardado. Que el código admita `live` no prueba que exista un despliegue o que el gate esté cerrado.

| Acción cuando la competición está habilitada | Flujo observado en código |
| --- | --- |
| Abrir Reto diario / conectar | Consulta catálogo y reloj del servicio. Si existe un piloto guardado y no está pendiente de borrado, consulta su identidad con bearer. No crea ni renueva automáticamente un piloto. |
| Elegir reto / actualizar clasificación | Consulta detalle y reglas; consulta ranking y, con piloto vigente, su posición propia. Puestos y tiempos proceden del servicio. |
| Elegir fantasma | Descarga trayectoria y parciales derivados por el verificador para la marca seleccionada. No descarga los inputs de otro jugador ni sustituye el fantasma personal. |
| Crear / renovar piloto | Alta explícita con nombre asignado; renovación explícita del acceso vigente. Correr no exige crear un piloto. |
| Enviar esta vuelta / Crear piloto y enviar | Guarda una copia pendiente y envía controles cuantizados, pista y reglas, con bearer y clave de idempotencia. El segundo botón autoriza ambas operaciones. Terminar una vuelta y crear un piloto por separado no envían una vuelta automáticamente. |
| Comprobar envío / descartar / borrar piloto | Comprobar reenvía la misma copia y clave. Descartar quita la copia local pendiente; no retira un resultado ya recibido. Borrar requiere confirmación y solicita eliminación remota; solo tras la respuesta confirmada se limpia el estado local de competición. |

El transporte omite cookies, rechaza redirecciones, usa `no-store` y `no-referrer` y limita respuestas. Las rutas llevan IDs del reto/envío; el token va en la cabecera de autorización, nunca en la URL ni en el snapshot público de UI. Una consulta de ranking después de un envío confirmado puede actualizar la pantalla; no constituye otro envío de controles. Un timeout o cancelación no demuestra que el servicio no haya recibido la vuelta.

### Guardados y conservación nuevos

`roadrushers.competition.v1` utiliza el `localStorage` del mismo origen, mediante `src/time-attack-competition-storage.js`. Guarda versión y servicio configurado; identidad (`playerId`, nombre asignado, token y caducidad); como máximo una copia pendiente inmutable (`challengeId`, `courseEventId`, replay serializado y clave), ligada a servicio/piloto; y un indicador de borrado pendiente. **El token se guarda como dato de este almacén local; no se ha implementado aquí un almacén nativo seguro ni cifrado propio.** No se leen ni imprimen credenciales de usuario en esta revisión.

La captura candidata recién terminada, el último recibo mostrado, el ranking y el fantasma rival elegido permanecen en memoria; el pendiente durable es distinto de la captura local de diagnóstico ya existente. Un pendiente no es sustituido por nuevas vueltas. Al confirmar su envío o descartarlo se intenta limpiar su copia. Si el almacenamiento falla, la UI avisa de conservación solo durante la sesión; no se garantiza recuperación tras salir. La exportación de Colección no incluye identidad, token ni pendiente de competición. El alcance de backup/transferencia del sistema sobre este almacén sigue sin comprobarse.

El servicio v2 conserva identidad seudónima, hash del token, caducidad, configuración de retos, hash de replay, claves/recibos y PB. Conserva también ghost/parciales derivados del PB vigente; al mejorar el PB sustituye su ghost, manteniendo el recibo anterior. No persiste el cuerpo completo de inputs en SQLite. Los DTO públicos de clasificación/ghost contienen identificadores de piloto/envío, nombre, tiempo y metadatos del reto; no token ni inputs.

El acceso dura 30 días desde alta/renovación y solo puede renovarse mientras está vigente. **Caducidad de acceso no equivale a borrado de datos a los 30 días.** DELETE admite el token original caducado para borrar las filas de ese piloto, sus envíos, PB y ghosts, con respuesta idempotente. La UI conserva un borrado incierto para comprobarlo de nuevo. No modifica récords, medallas ni fantasmas personales locales. No hay recuperación de cuenta; perder el almacenamiento puede hacer perder acceso al piloto. No se declara borrado físico de WAL/backups, plazo general de conservación, hosting, registros operativos o canal de soporte: esas decisiones siguen pendientes antes de activar un servicio público.

El almacenamiento protegido de la entrega 15 añade un journal independiente: ID aleatorio de linaje, secuencia y `playerId` revocado; no guarda token, nombre ni replay. Esos identificadores se conservan para volver a aplicar el borrado tras restaurar una copia anterior. No hay purga automática del journal ni una retención final aprobada. La recuperación exige el journal vigente y genera un recibo técnico; esto no elimina físicamente datos de archivos históricos ni acredita frescura frente a rollback conjunto. Estos datos y su propósito deben incorporarse a la política operativa antes de habilitar competición pública. [Contrato y límites](COMPETITION_DELETION_JOURNAL.md).

Fuentes: [configuración](../../src/time-attack-competition-config.js), [integración](../../src/main.js), [controller](../../src/time-attack-competition.js), [almacén](../../src/time-attack-competition-storage.js), [cliente](../../src/time-attack-service-client.js), [UI](../../src/time-attack-competition-ui.js), [store servidor](../../server/time-attack-service-store.mjs) y [contrato v2](ONLINE_COMPETITION_CONTRACT.md). Revisión estática; este addendum no añade mediciones de red, builds ni pruebas físicas.

## Inventario histórico · 30/11/2026

30/11/2026. Fuente autoritativa: `/tmp/roadrushers-week-stage`. **No se encontró envío remoto de datos en las rutas del juego revisadas. Sí se procesan y guardan datos localmente.** Este documento es inventario técnico para preparar las declaraciones de publicación, no una política de privacidad ni una certificación de las tiendas. La auditoría inicial fue de solo lectura, sin solicitudes de red, pruebas, ejecución de la app ni lecturas de credenciales/guardados de usuario. La corrección posterior de etiquetas se validó con las 12 pruebas existentes de resultados, detalladas al final.

Evidencia estructurada, alcance y hashes de fuentes: [data-flow-review.json](../../artifacts/production-week/data-flow-review.json). La revisión incluye `index.html → src/main.js`, módulos importados y cargados de forma diferida, el worker de ranking, Colección/IA/editor y `vehicle-review.html`, enlazado desde la ficha del coche. Se revisaron configuración Capacitor, manifests y avisos SDK locales. No se auditó cada instrucción interna de todas las dependencias ni el tráfico de un binario instalado.

## Red ejecutable del juego

| Ruta | Datos / destino | Observación |
| --- | --- | --- |
| `src/audio.js:37`, `src/music-library.js` | GET de `./audio/magnific-v2/{sample}.wav/mp3` y reproducción de `./audio/suno/ready/{track}.mp3` | Archivos locales empaquetados. No se usa una API de Magnific/Suno para reproducirlos. |
| `src/environment-assets.js:8,18,84` | `/assets/environment/manifest.json`, materiales WebP y modelos glTF por id/LOD | Lecturas de recursos del mismo origen. |
| `src/vehicle-assets.js:21,30,57`, cargadores de coches y Three | `models/...` y sus texturas, manifiestos y GLB/glTF | Lectura local; `PRODUCTION_VEHICLES` está vacío, pero las rutas de revisión/colección también se incluyeron. |
| Texturas de humo, carteles, miniaturas, CSS y fuentes | `sprites/`, `assets/`, `models/`, fuentes `@fontsource` empaquetadas; miniaturas `data:`/`blob:` | Carteles de marcas decorativas no equivalen a un SDK publicitario. No se encontró fuente/CDN externo en las rutas del juego. |
| `src/leaderboard.js:7–25` | `Worker('./ranking-worker.js')`; recibe contexto de pista/coche/reglas y devuelve 50 referencias IA | Mensajería entre procesos del cliente, sin HTTP. El worker ejecuta `ranking-estimate.js`; no recibe marcas de jugadores remotos. Timeout local 20 s y opción de volver a calcular. |

La configuración no establece `server.url`, host remoto ni plugin de red activado. Los valores por defecto del Capacitor instalado son `capacitor://localhost` en iOS y `https://localhost` en Android; son orígenes del contenido local, no un backend de juego. Una versión servida por web obtiene sus archivos del origen donde se aloje: esta revisión no inventaría sus logs de hosting.

Inspección de recursos fuente públicos: **16 JSON, 33 glTF, 57 GLB y 66 SVG**. Se leyeron cabeceras/JSON de GLB y atributos URI/href/src; no se encontraron URI remotas de buffers, imágenes o recursos SVG. No hubo errores de parseo en esta inspección. Esto no prueba que todos los archivos estén presentes en cada paquete final ni sustituye medir tráfico/offline.

Las URL de referencia halladas en datos/metadatos tienen dominios `polyhaven.com`, `github.com`, `pikaso.cdnpk.net`, `www.magnific.com`, `www.formula1.com`, `www.suzukacircuit.jp`, `www.silverstone.co.uk`, `www.spa-francorchamps.be`, `www.monzanet.it`, `f1saopaulo.com.br`, `circuitoftheamericas.com` y `program.grandprix.com.au`. Son procedencia/catálogos de revisión, no endpoints consumidos por el juego según las rutas inspeccionadas. Se omiten queries, firmas temporales y fragmentos. Las URL de licencias/XML y la dependencia GitHub de Swift Package Manager tampoco son llamadas del jugador en runtime.

## Datos guardados y procesados

El almacenamiento productivo usa `localStorage` del origen. No se encontró un destino remoto para las siguientes entradas. El estado persiste según las escrituras de la aplicación; no hay una política general de caducidad ni una pantalla que borre conjuntamente todas estas claves.

| Clave / ámbito | Campos o contenido relevante | Retención observada |
| --- | --- | --- |
| `roadrushers.preferences.v1` | Versión y opciones gráficas/HUD/tacto; sensibilidad, sonido y volúmenes por canal | Se sustituye al cambiar preferencias. |
| `roadrushers.playground.v1` | Configuración de sesión: modo, pista, coche, superficie, clima, ritmo, cámara y reglas de carrera | Última configuración. |
| `prl.league.v2` | Nombre editable (20 caracteres), CR/XP, coches, cartas/niveles/dominio, licencias, copas, medallas, récords y detalles, estadísticas, competición en curso, recibos y revisión | Perfil local. `ledger` limitado a 200 y `telemetry` a 500 entradas. |
| `prl.league.v2.telemetry` | `type`, `id`, `eventId`, `credits`, `balance`, `version` | Parte del perfil local. El nombre «telemetry» no implica transmisión: no hay emisor encontrado. IDs de recibos se generan con UUID/fecha-azar local. |
| `roadrushers.results.v1` y `roadrushers.v3.{pista}.{coche}.{superficie}.{clima}.{ritmo}` | Mejores vueltas, totales por número de vueltas, configuración y `updatedAt`; clave antigua con mejor tiempo numérico | Hasta 100 entradas en el almacén moderno; claves antiguas sin limpieza global encontrada. |
| `roadrushers.time-attack.v1` | `eventId`, firma de reglas, mejor tiempo, completaciones, `lastCompletedAt`, parciales | Hasta 64 contextos, presupuesto 128 Ki caracteres. |
| `roadrushers.ghost.v1.{contexto}` | Duración y muestras `[tiempo,x,y,z,heading,pitch,roll,steer,speed,distance]` | Mejor fantasma por contexto; límite por fantasma, sin cuota global entre claves encontrada. |
| `roadrushers.time-attack-capture.v1` | Último replay: `version`, `physics`, `rules`, `input`, `tickRate`, `eventId`, `contextKey`, `rulesSignature`, `start`, `totalTicks`, `runs` | Una captura válida, hasta 512 KiB UTF-8, 180 s/12.000 runs. Controles por tick; no añade identidad humana ni resultado de servidor. |
| `roadrushers.ai-leaderboards.v1` | Por contexto: 50 alias ficticios, mejores vueltas/totales, `simulated`, `updatedAt` | Hasta 24 contextos de caché. |
| `roadrushers.customization.v1` | Colores, vinilo, llantas, neumáticos, lunas y ajustes visuales por coche | Configuración persistente; imagen propia aplicada como textura solo en memoria de sesión. |
| `roadrushers.track-editor.v2`, `roadrushers.saved-tracks.v1`, `roadrushers.environment.v1` | Nombres de circuitos, piezas/geometría, props, ambiente, decoración y ajustes guardados | Borrador/biblioteca local y configuraciones de entorno. |
| Claves heredadas | `prl.league.v1`, `roadrushers.career.v1`, `roadrushers.track-kit.v1` | Lectura/migración de progreso previo; no se borran automáticamente los originales. |

Los nombres libres del perfil/circuito pueden contener información que introduzca el jugador. No se solicita email, teléfono, ubicación, contactos, cámara ni micrófono en estas rutas. Tacto/teclado/mando, dimensiones de pantalla y mediciones de rendimiento se usan en memoria para jugar o mostrar estadísticas; el replay sí conserva los controles cuantizados de conducción.

`src/garage.js:147–149` procesa una imagen elegida por el jugador mediante URL `blob:` y la revoca; no la sube. `src/track-workbench.js:153` lee JSON seleccionado (máximo 1 MB) mediante `file.text()` y normaliza el documento. Exportaciones explícitas producen descargas locales: circuito JSON, modelos/plantillas y `prl-progreso-local.json`. Este último contiene `exportedAt`, perfil completo —incluido nombre, historial/telemetría— y copia de guardados heredados cuando corresponde (`src/league.js:79`, `src/main.js:919`). Compartir posteriormente ese archivo queda fuera del código revisado.

## Colección, IA y claims online

Colección utiliza créditos/cartas/recompensas decididos por `League` local. No se encontró SDK de compras, pago real, anuncios recompensados ni cuenta remota. Sus rankings muestran «LOCAL» y datos propios; mundial/país/amigos se describen como futuros. El contrarreloj indica récords/fantasmas guardados en el dispositivo.

La auditoría encontró el título ambiguo «Top 50 mundial». Se corrigió a **«Referencias de pilotos IA»**, con `aria-label="Top 50 de pilotos IA"` en la tabla (`src/results-ui.js:13,18`). Permanecen «PROVISIONAL · ESTIMACIÓN IA», «IA · FICTICIO» y la explicación de que no hay jugadores reales ni conexión online. Solo cambiaron esas dos etiquetas; no los datos ni el cálculo. No se encontró un bloqueo por red externa en este recorrido: errores/timeout del worker afectan a la referencia IA, no constituyen un fallo de conexión a servidor.

## Diagnóstico separado del paquete

- `src/time-attack-service-client.js` solo está conectado a `tests/fixtures/time-attack-service.html`, no al grafo de entrada de juego/revisión de vehículos ni a `main.js`. La fixture de desarrollo usa por defecto `http://127.0.0.1:5187/v1/`. No forma parte de las entradas Vite para el paquete móvil.
- Al pulsar acciones manuales, puede enviar `POST /v1/identities` con `{}`, leer `GET /v1/events`, consultar `GET /v1/events/{eventId}/leaderboard` y enviar `POST /v1/events/{eventId}/submissions` con el replay canónico. Las cabeceras incluyen bearer y clave de idempotencia; el token queda en memoria y se pierde al recargar/salir. Omitir cookies, rechazar redirecciones y `no-referrer` están configurados. El endpoint es editable: HTTP solo loopback; HTTPS puede apuntar a un host configurado por quien use la fixture. No se hizo ninguna solicitud en esta revisión.
- `audio-review.html` usa `POST /__audio-feedback` al servidor Vite del mismo origen con evaluaciones `{id:{rating,text}}`, y catálogos con enlaces de procedencia. `configureServer` escribe esos comentarios en un artefacto de desarrollo. La política de empaquetado excluye esta página/catálogos de revisión cuando no hay otra ruta que los use; el juego carga directamente archivos musicales locales. No es telemetría del juego.
- `public/iridiscencia.html` y `public/gp-world-tour/index.html` son superficies de referencia excluidas por la política móvil. `vehicle-review.html` se conserva porque sí está enlazada; sus imports son locales.

Este inventario no atribuye al producto los datos de un futuro backend. El servicio local de diagnóstico y las posibles cuentas online necesitan una revisión propia al integrarse en una pantalla publicada.

## Configuración y avisos nativos

Dependencias declaradas de aplicación: Three `0.186.1`, fuentes locales Barlow/DM Sans y Capacitor core/iOS/Android `8.6.3`. `mobile/android/app/src/main/assets/capacitor.plugins.json` es `[]`; no hay plugin adicional de analytics/ads declarado. Gradle contiene la plantilla condicional `google-services.json`; no se abrió ese archivo ni ninguna credencial. La declaración de dependencias revisada no incluye Firebase/AdMob/Sentry. Un archivo de configuración o dependencia nuevo exige repetir esta comprobación.

Android declara permiso `INTERNET` y `allowBackup="true"`; el FileProvider no está exportado y permite concesiones de URI. Estas capacidades no prueban transmisión por sí mismas. El alcance efectivo de backup/restauración del binario final no se verificó. La configuración web mantiene `<access origin="*">`, por lo que la ausencia actual de endpoints no debe confundirse con una allowlist de red restrictiva.

El `Info.plist` iOS revisado no declara permisos de cámara/micrófono/localización ni tracking. Los `PrivacyInfo.xcprivacy` incluidos en los paquetes locales Capacitor y CapacitorCordova declaran arrays vacíos de datos/API y `NSPrivacyTracking=false`; son declaraciones de esos SDK, no una auditoría de toda la aplicación ni validación del archivo firmado. `THIRD_PARTY_NOTICES.txt` conserva licencias de Three, fuentes, Capacitor y código Cordova; las licencias no determinan los flujos de datos.

## Tres acciones de publicación

1. **P2 corregido — Encabezado de IA:** título «Referencias de pilotos IA» y tabla «Top 50 de pilotos IA», conservando las advertencias existentes. Validación en staging: `node --test tests/results.test.js`, **12/12 aprobadas**, salida 0. Se reutilizaron las pruebas existentes sin modificarlas ni añadir pruebas de texto. La siguiente build deberá incorporar estas etiquetas.
2. **Pendiente de declaración — Describir backup y exportación existentes:** se mantiene `allowBackup="true"` y el comportamiento previo. Documentar esa configuración, los guardados locales, el nombre editable y la exportación manual; verificar su alcance en el binario final antes de prometer que los datos nunca salen del dispositivo. No se cambia la conservación de datos del usuario como parte de esta corrección.
3. **Gate técnico — Medir offline/red en build final:** ejecutar arranque, seis pistas, Colección/IA/editor y retorno desde segundo plano sin conectividad y con observación de solicitudes. Resolver cualquier petición inesperada y completar las declaraciones con el binario final. Esta revisión no certifica offline, ausencia universal de tráfico ni publicación aprobada.
