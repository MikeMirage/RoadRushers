# Contrato de competición local v2

Estado: API v2 integrada en controller/UI/main; la build de distribución sigue desactivada por defecto. El almacenamiento operativo actual es schema 3 con journal independiente de borrados (entrega 15); no cambia los DTO HTTP v2, el replay, la física ni los 27 archivos del reglamento revisado. No hay despliegue público. [Flujo del jugador](COMPETITION_PLAYER_FLOW.md), [contrato de persistencia](COMPETITION_DELETION_JOURNAL.md).

## Transporte cliente y DTO

Export `TimeAttackCompetitionClient` desde `src/time-attack-service-client.js`, constructor `{baseURL, fetch?, timeoutMs?}`. `baseURL` admite origen raíz o `/v2/`; HTTPS o HTTP loopback. El llamador debe utilizar exclusivamente la URL fijada en build, nunca query/entrada del usuario. No hay peticiones, persistencia ni renovación automáticas al construir el cliente. `baseURL` expone URL normalizada terminada en `/v2/`.

Todos los métodos reciben un objeto opcional con `signal`. `token` se transmite solo como bearer; `idempotencyKey` solo como header. Errores `TimeAttackServiceError` mantienen `code/status/retryable` y mensajes fijos. Normal: 64 KiB; solo descarga de ghost: 2 MiB. JSON sin compresión; redirects rechazados.

El servidor admite orígenes HTTP(S) exactos y, únicamente si se declara mediante `--allow-origin capacitor://localhost`, el origen nativo de iOS. Android `https://localhost` también requiere allowlist explícita. No se acepta `Origin: null`, wildcard ni credenciales CORS. Esto no desactiva TLS/ATS ni prueba conectividad nativa: el servicio de esta entrega sigue siendo loopback de desarrollo.

| Método cliente | Ruta | Respuesta exacta |
| --- | --- | --- |
| `createIdentity({signal})` | POST `/v2/identities` cuerpo `{}` | `{playerId,displayName,token,expiresAt}` |
| `getIdentity({token,signal})` | GET `/v2/identity` | `{playerId,displayName,expiresAt}` |
| `renewIdentity({token,signal})` | POST `/v2/identity/renew` cuerpo `{}` | `{playerId,displayName,expiresAt}` |
| `deleteIdentity({token,signal})` | DELETE `/v2/identity` | `{deleted:true}` |
| `listChallenges({signal})` | GET `/v2/challenges` | `{serverTime,challenges:[Challenge]}` |
| `challenge({challengeId,signal})` | GET `/v2/challenges/:id` | `{serverTime,challenge:{...Challenge,rulesSignature}}` |
| `leaderboard({challengeId,limit=20,token?,signal})` | GET `/v2/challenges/:id/leaderboard?limit=N` | `{challengeId,entries:[Entry],self:Entry\|null}` |
| `submitReplay({challengeId,serialized,idempotencyKey,token,signal})` | POST `/v2/challenges/:id/submissions` | `{receipt:Receipt}`; 201 nuevo / 200 reintento |
| `ghost({challengeId,submissionId,signal})` | GET `/v2/challenges/:id/ghosts/:submissionId` | `GhostResult` |

`Challenge = {challengeId,courseEventId,name,contextKey,rulesDigest,opensAt,closesAt,open}`. `rulesDigest` es SHA-256 hexadecimal minúsculo de UTF-8 de la firma completa sin modificar. El controller compara `courseEventId`, `contextKey` y `rulesSignature` del detalle con su contexto local antes de congelar un intento; no basta el hash corto del contexto. `serverTime`, `opensAt`, `closesAt`, `expiresAt`, `receivedAt` son milisegundos UTC enteros no negativos. Ventana `[opensAt,closesAt)`.

`Entry = {rank,playerId,displayName,timeMs,receivedAt,submissionId,ghostAvailable}`. Ranks empatados vienen del servidor; no renumerar al filtrar. `self` puede estar fuera de las primeras N filas. Límite 1–50.

`Receipt = {submissionId,challengeId,courseEventId,playerId,time,timeMs,improved,receivedAt}`. `time` procede de simulación servidor; `timeMs = Math.round(time*1000)`. El recibo es inmutable y no certifica que siga siendo PB. No concede moneda ni modifica el récord local.

`GhostResult = {challengeId,courseEventId,submissionId,playerId,contextKey,rulesDigest,timeMs,ghost,splits}`. `ghost` es el formato local versión 1, 2–3602 frames de 10 números finitos, tiempo estrictamente creciente desde cero hasta duración ≤180 s. `splits` conserva `{version:1,contextKey,gates,times,duration}`, exactamente ocho puertas/tiempos y duración coherente con ghost/timeMs. Solo se sirve el fantasma derivado del PB vigente, nunca inputs del jugador. Una sustitución de PB o borrado puede hacer que una referencia anterior responda `ghost-unavailable`/404. El cliente valida el documento antes de entregarlo al controller; el controller lo vincula al reto/reglas elegidos y mantiene copia separada del PB personal.

## Identidad, envío y borrado

Identidad pseudónima con nombre asignado. GET/renew/submission exigen bearer vigente. Renovar es una acción explícita, extiende 30 días desde el servidor y conserva token/playerId; nunca sucede al abrir menú o consultar ranking. No se reactiva una identidad caducada. DELETE admite el token original aun caducado únicamente para borrar ese piloto y sus referencias/PB/submissions/ghosts. Token bien formado inexistente devuelve el mismo `{deleted:true}`: un reintento puede confirmar borrado sin enumerar otras identidades. No hay recuperación de cuenta.

El cliente mantiene pendiente inmutable por origen+playerId+challengeId+replay+key y lo persiste antes del POST. Un timeout/cancelación no demuestra ausencia de commit. Reintentar manualmente con los mismos bytes/clave recupera recibo incluso tras cerrar el reto, siempre con identidad vigente. La clave es única por playerId y queda ligada al reto y hash canónico; reutilizarla en otro reto es conflicto aunque el replay sea idéntico. No regenerar key ni identidad automáticamente para resolver errores.

Se revalidan identidad y ventana al commit. Un borrado mientras el worker está ocupado impide recrear filas; una llegada posterior al cierre se rechaza. El juego puede completar y guardar localmente sin red, pero solo la respuesta servidor confirma clasificación. `event-closed`, `identity`, `rules` y `idempotency-conflict` son terminales; timeout/red/cola admiten reintento explícito. Una comprobación de envío previo puede hacerse con el mismo POST después del cierre; no bloquearla por `open:false`.

## SQLite, legado y calendario

La ruta operativa exige schema 3 y su journal existente vinculado. Se crea una pareja nueva con `--db PATH --journal PATH --initialize`; al reiniciar se omite `--initialize`. No se recrea automáticamente un archivo ausente ni se adopta schema 1/2. Cada operación reconcilia intenciones; el commit de un resultado vuelve a verificar la identidad. [Recuperación y límites](COMPETITION_RECOVERY.md).

La migración histórica de schema 1 a 2 conserva filas y rellena `events.course_event_id` con el antiguo `event_id`; ahora solo está disponible mediante `legacyIsolated:true`, cuyo almacén se rechaza al construir HTTP. No equivale a una migración protegida a schema 3. La API v1 mantiene su semántica para entradas de diagnóstico (`event_id === course_event_id`) creadas en una pareja protegida nueva; no publica retos nuevos como si fueran IDs de pista.

Ghost y parciales se validan y guardan atómicamente con un PB nuevo. El legado no los almacenó y conserva `ghostAvailable:false`; no se fabrican. Al mejorar un PB se elimina solo el ghost sustituido, no su recibo idempotente.

CLI local acepta `--schedule ARCHIVO.json` en lugar de `--opens-at/--closes-at`; las dos modalidades son excluyentes. Schema de archivo: `{schema:"prl.time-attack-schedule.v1",challenges:[{challengeId,courseEventId,name,opensAt,closesAt}]}`. Fechas ISO UTC explícitas, con segundos y opcionalmente tres decimales; archivo ≤64 KiB, máximo 64 retos, ID único distinto del courseEventId y conocido courseEventId. Los intervalos diarios no pueden solaparse, incluyendo nuevos IDs que solapen retos diarios previamente persistidos. Las ventanas legacy de diagnóstico se conservan y no bloquean el calendario nuevo. No deriva fechas de la hora de arranque. Una configuración persistida es inmutable: cambiar pista/reglas/nombre/ventana de un ID existente falla, y la transacción revierte cambios parciales/migración fallida. La CLI calcula contextos/firma desde el catálogo revisado y sigue escuchando solo loopback. Los argumentos legacy se conservan.

Eliminar un reto del archivo siguiente no lo cancela ni borra su historia: el detalle y los recibos v2 anteriores siguen consultables. La lista devuelve como máximo 64 entradas: primero abiertas, después futuras próximas y finalmente cerradas recientes. Los detalles siguen disponibles por ID aunque no aparezcan en ese resumen. Cancelación administrativa, paginación histórica, retención y backup operativos son trabajo posterior; no deben simularse cambiando ventanas ya persistidas.

Ejemplo de archivo fechado de desarrollo (sin incluir credenciales):

```json
{"schema":"prl.time-attack-schedule.v1","challenges":[
  {"challengeId":"daily_2026_12_01","courseEventId":"ta-oval-v1","name":"Óvalo del día","opensAt":"2026-12-01T00:00:00Z","closesAt":"2026-12-02T00:00:00Z"}
]}
```

## Evidencia histórica de la primera entrega v2

67/67 pruebas dirigidas pasan en Node 24.22.3, con servicios efímeros exclusivamente en `127.0.0.1` y bases SQLite temporales. Incluyen 18 nuevas pruebas de servicio/cliente/calendario y las regresiones v1/guard de arranque. La prueba v2 real usa inputs sintéticos explícitos: atraviesa cliente → HTTP → worker → SQLite → recibo → ranking → ghost derivado; no certifica persona, controles del juego ni teléfono. Otra prueba borra la identidad mientras el verificador está ocupado y confirma el rechazo del commit tardío.

La migración se prueba desde tablas schema 1 con identidad/token hash/recibo/PB reales, comprueba todas esas filas después de migrar y restaura íntegramente schema 1 si aparece conflicto durante la transacción. También se verifica recuperación tras cierre/reinicio, claves cruzadas entre retos, escritura de ghost fallida sin PB parcial, renovación explícita, borrado caducado/repetido, límites de descarga por header y streaming, origen Capacitor opt-in y calendario fechado/reinicio/conflictos sin creación de DB para configuración inválida.

```sh
node --test tests/time-attack-competition-service.test.js tests/time-attack-competition-client.test.js tests/time-attack-schedule.test.js tests/time-attack-service-store.test.js tests/time-attack-http.test.js tests/time-attack-service-client.test.js tests/time-attack-service-integration.test.js tests/time-attack-ruleset-startup.test.js
```

La comprobación independiente del reglamento sigue `matched:true`, 27 archivos, huella de fuentes `cb360458c99f5f7994b91e02f8c3478e21b7886dfe43f52c22ca6d194af59f6e`. No se ha usado ni migrado la base persistente del servicio existente en 5187.

## Alcance

No prueba autoría humana, integridad de plataforma ni que inputs se produjeran después de abrir un reto. No hay token de intento, despliegue público, operación ni monetización nueva. Publicación sigue pendiente de gates físicos/operativos. Los archivos de configuración y el controller no pueden activar una URL arbitraria. Esta entrega no modifica la base persistente del servicio de desarrollo.
