# Competición asíncrona: flujo del jugador y contrato de integración

Fecha: 1 de diciembre de 2026. Describe el código integrado de competición v2; no acredita un lanzamiento público. La configuración distribuida sigue en `off`.

Este frente desarrolla el objetivo P1 del [plan de producción](PLAN.md): contrarreloj con reglas comunes, clasificación real y fantasmas de rivales, conservando el juego local. El esquema de red, las reglas de identidad y la migración del servicio se fijan en [ONLINE_COMPETITION_CONTRACT.md](ONLINE_COMPETITION_CONTRACT.md). Aquí se documenta cómo los consume la aplicación.

## Activación por build

La fuente revisada es [`src/time-attack-competition-config.js`](../../src/time-attack-competition-config.js). Ni parámetros de URL, ni preferencias guardadas, ni campos de la interfaz pueden cambiar el destino o activar el servicio.

| Modo | Comportamiento |
| --- | --- |
| `off` — valor distribuido | `main.js` no construye el cliente/controller de competición ni lee su almacén de identidad y pendientes. No hace solicitudes al servicio de competición. El contrarreloj local sigue disponible. |
| `preview` | Solo admite destino loopback HTTP/HTTPS. La interfaz identifica una competición de prueba; sus marcas no se presentan como competición pública. |
| `live` | Exige un destino HTTPS no loopback y enlaces HTTPS revisados de privacidad y soporte. Esta validación técnica no acredita despliegue, operación, cumplimiento legal ni aprobación de tiendas. |

La ruta normalizada del cliente termina en `/v2/`. Se rechazan credenciales en la URL, query, fragmento y rutas arbitrarias. La construcción del cliente no abre conexiones. En una build habilitada, entrar en «Reto diario» inicia la consulta; el arranque del juego no conecta automáticamente. El modo de prueba con piloto IA no construye el controller de competición.

## Recorrido del jugador

1. **Tus pistas.** El modo local mantiene medallas, mejores tiempos y fantasmas personales. No exige crear un piloto online.
2. **Reto diario.** Se consulta el calendario del servicio. Cada `challengeId` identifica un reto fechado; `courseEventId` identifica la pista oficial del juego. Una misma pista puede tener retos distintos sin mezclar sus clasificaciones.
3. **Elegir reto.** La lista contiene un resumen; seleccionar uno descarga su detalle y firma completa. El controller compara pista, clave de contexto y firma con el contexto local de `timeAttackContext`. Una coincidencia del hash corto no basta. Las reglas aún no comprobadas se distinguen de unas reglas incompatibles.
4. **Consultar marcas o elegir fantasma.** Se conservan los puestos y empates dados por el servidor. Un fantasma se selecciona por `submissionId` y se descarga explícitamente; puede dejar de estar disponible si su piloto mejora su PB o borra el perfil. No se fabrican rivales para rellenar una lista vacía.
5. **Correr.** Se permite conducir sin piloto online. El intento mantiene coche de serie, condiciones oficiales, salida desde parado y reloj físico existente. La primera salida conserva cuenta atrás; el reintento usa el ciclo rápido del juego.
6. **Llegar.** El progreso local se resuelve por su mecanismo habitual. Si la captura del intento es válida y exportable, `main.js` entrega directamente su `serialize()` al controller. `finish()` solo prepara una candidata: no envía ninguna solicitud.
7. **Enviar explícitamente.** Con piloto, el botón es «Enviar esta vuelta». Sin piloto, «Crear piloto y enviar» expresa ambas acciones. El integrador conserva el identificador de la candidata antes de esperar la creación y lo pasa a `submitLatest({candidateId})`; si entretanto cambió la captura, se rechaza el envío equivocado. Crear un piloto mediante su acción independiente no envía vueltas.
8. **Confirmar o seguir conduciendo.** Solo un recibo del servidor confirma publicación. Un envío no concede moneda ni medallas locales. Se puede reintentar la conducción mientras se comprueba un envío anterior; esa captura pendiente no se sustituye.

Una vuelta inválida, asistida o sin captura exportable no ofrece envío. `finish(null, ticket)` consume el intento como `ineligible`. El controller no toma una captura antigua del vault diagnóstico para llenar ese hueco.

## Responsabilidades en la aplicación

| Componente | Responsabilidad |
| --- | --- |
| [`main.js`](../../src/main.js) | Construye el controller solo si procede; coordina navegación, precarga, sesión física, ticket actual y entrega de la captura recién terminada. No altera el reglamento para competir online. |
| [`time-attack-competition.js`](../../src/time-attack-competition.js) | Identidad, detalle compatible del reto, clasificación, rival, candidata y envío pendiente. Dependencias inyectadas: cliente, WebStorage, resolvedor de contexto, reloj, generador de clave y callback. No manipula DOM ni PB locales. |
| [`time-attack-competition-storage.js`](../../src/time-attack-competition-storage.js) | Valida y conserva identidad, un pendiente y la intención de borrado, ligados al endpoint fijo. Informa cuando solo queda memoria de sesión. |
| [`time-attack-service-client.js`](../../src/time-attack-service-client.js) | `TimeAttackCompetitionClient`: transporte v2 acotado, bearer en cabecera, límites de respuesta, timeout, cancelación y errores saneados. Sin persistencia ni reintentos automáticos. |
| [`time-attack-competition-ui.js`](../../src/time-attack-competition-ui.js) y CSS | Renderizan únicamente el snapshot público y emiten acciones. No consultan red, credenciales, replays ni progreso local. Mantienen confirmaciones de borrado/descarte en la propia interfaz. |

`main.js` pinta y enlaza acciones sobre el mismo panel hijo (`ta-competition-hub` o `ta-competition-result`); libera el binding al reconstruirlo. El callback actualiza únicamente esos paneles. El pintado conserva el foco cuando sigue dentro del bloque, sus detalles abiertos y el scroll; no toma foco desde otro panel. Estas propiedades tienen pruebas de módulo, no equivalen por sí solas a una comprobación del navegador completo.

## Ticket de salida y referencia rival

`freezeRun()` devuelve un objeto inmutable:

```js
{
  id, challengeId, courseEventId, contextKey, rulesSignature,
  reference: null // o { ghost, splits, displayName, time }
}
```

Este ticket es local: **no es un token de salida firmado por el servidor**. Un `WeakMap` autentica los objetos emitidos por esa instancia y conserva privadamente su asociación de piloto. `finish()` rechaza un objeto reconstruido, usado o sustituido por una salida posterior. La comprobación de contexto se repite antes de aceptar la captura. Pausar/cancelar una operación de red no revoca el ticket de una vuelta que luego puede continuar.

El fantasma y los parciales rivales se copian y congelan al descargarse. Los siguientes tickets comparten esa referencia inmutable; no se duplica un fantasma completo por cada reintento. Los tickets abandonados pueden liberarse. El controller conserva como máximo una candidata y un pendiente; no acumula una lista de vueltas.

El rival se usa como referencia de reproducción y parciales en esa salida. No se escribe en `GhostRecords` ni en el PB personal. Los tiempos propios siguen aislados por contexto y firma. La descarga verifica reto, pista, piloto, envío, contexto, digest, duración y coherencia del fantasma con sus ocho parciales.

El snapshot público excluye token, clave de idempotencia, replay, firma completa y frames. `latest.id` identifica la salida visible y `latest.receipt` solo su confirmación. Los resultados filtran por el `id` de su ticket; un recibo tardío de otra vuelta no aparece como resultado de la nueva. Un pendiente anterior puede mostrarse expresamente como tal.

## Candidata, pendiente y recuperación

Hay dos estados distintos:

- **Candidata:** captura recién terminada, solo en memoria, aún no enviada. Puede reemplazarse al completar otra vuelta. Si hay un pendiente, se muestra bloqueada para un nuevo envío.
- **Pendiente:** copia inmutable preparada por una acción de envío. Antes del POST se intenta persistir exactamente `{service, playerId, challengeId, courseEventId, serialized, key}`. Solo cabe una; no se cambia su clave ni sus bytes al reintentar.

El orden es captura de este intento → candidata → acción explícita → copia pendiente guardada o retenida en sesión → POST → recibo validado. Un callback tardío no puede saltarse este orden.

Timeout, cancelación, red interrumpida o respuesta ilegible no prueban que el servidor dejara de guardar el resultado. Se mantiene el pendiente como incierto. «Comprobar envío» repite el mismo POST y la misma clave; no crea otro resultado. Tras recargar se recupera el pendiente ligado al servicio/piloto originales, incluso si el jugador está viendo otro reto. La recuperación no depende de que el reto siga abierto: el servidor puede devolver el recibo de un envío anterior ya aceptado. Una identidad caducada no obtiene permiso para enviar o recuperar un recibo por esta vía.

No hay envío en segundo plano programado, reconexión con POST automático ni cola ilimitada. `AbortController` y una generación por operación descartan respuestas obsoletas. Ir a segundo plano cancela la petición y conserva la incertidumbre; al volver visible se repinta el estado actual. Reiniciar la conducción conserva el pendiente. Salir de competición cancela la operación; volver al panel diario puede conservar una petición en curso según el flujo del integrador.

«Descartar copia pendiente» necesita confirmación. Libera la copia local para permitir otra captura, pero **no borra un resultado que el servidor hubiera recibido**. Si queda una candidata nueva, enviarla sigue necesitando su propia acción explícita.

La precarga tiene un guard antes de emitir otro ticket; «Correr» y «Practicar» se deshabilitan mientras prepara la salida. Volver a «Tus pistas» invalida esa precarga para que no lance una carrera tras abandonar el reto.

## Almacenamiento y privacidad técnica

La clave local es `roadrushers.competition.v1`. Su documento incluye versión, URL normalizada del servicio, identidad, pendiente e intención de borrado. La versión local `1` es independiente de la API/DB de servicio `2`.

La identidad contiene identificador, nombre asignado, expiración y bearer token. **El token se conserva en el almacenamiento web de la aplicación; no hay cifrado o almacén nativo seguro añadido por este módulo.** No se expone mediante el snapshot, el DOM, URLs, errores, logs o exportaciones del juego. El servidor conserva su hash, no el token en claro. El cliente envía el token solo en `Authorization`; la clave de idempotencia va en su cabecera propia.

La validación impide cargar credenciales o un pendiente de otro endpoint. Un documento corrupto, de otra versión o de otro servicio no se sobrescribe silenciosamente; la nueva sesión puede operar en memoria con el aviso correspondiente. Esta implementación guarda un único documento ligado a un servicio, no un selector de múltiples cuentas o endpoints.

El replay se valida antes de guardarse: hasta 512 KiB, 180 segundos simulados y 12.000 runs de input. El contenedor local está acotado a `2 × 512 KiB + 32 KiB` por el JSON anidado y sus metadatos. Una cuota agotada o almacenamiento no disponible conserva el estado en memoria y expone `storage.available=false`/`pending.persisted=false`. No se promete recuperar ese estado después de cerrar el proceso. Si falla una limpieza persistente tras recibir un recibo, una recarga puede volver a mostrar la copia antigua; su clave original permite comprobarla sin duplicar el resultado remoto.

Al enviar se hace visible el nombre pseudónimo, tiempo y fantasma derivado del PB del jugador. El fantasma descargable contiene poses y parciales calculados por el verificador; no publica los inputs recibidos. Esta entrega no añade OAuth, correo, contraseña, nombres libres, contactos ni vinculación con cuentas de tienda. Tampoco ofrece recuperación de cuenta: borrar datos locales o perder el token puede hacer perder el acceso a ese piloto.

## Renovación y borrado del piloto

Crear un piloto exige una acción explícita. Consultar el calendario, conducir, llegar o recargar no crea ni reemplaza identidades automáticamente.

Renovar también es explícito y requiere un bearer vigente. El servicio extiende su plazo manteniendo piloto/token; no reactiva una identidad caducada. Una identidad caducada permanece visible con sus restricciones y puede solicitar su borrado.

El borrado requiere confirmación en el panel. Se persiste la intención antes de enviar `DELETE`; **la identidad y el pendiente locales se limpian después de recibir `{deleted:true}`**. Si se pierde la respuesta, el estado sigue como borrado pendiente y la acción puede repetirse tras recargar. El endpoint admite el token original caducado únicamente para borrar y responde de forma idempotente aunque el piloto ya no exista.

El borrado remoto elimina las referencias del piloto, PB, envíos y fantasmas del servicio. No borra medallas, récords personales ni fantasmas locales del juego. Mientras el borrado no esté confirmado no se crea otro piloto ni se manda otra captura desde esa identidad. Tras confirmar, una nueva creación continúa siendo una acción explícita.

## API v2 y compatibilidad del servicio

El cliente usa `createIdentity`, `getIdentity`, `renewIdentity`, `deleteIdentity`, `listChallenges`, `challenge`, `leaderboard`, `submitReplay` y `ghost`. Los DTO completos y límites HTTP se mantienen en el [contrato v2](ONLINE_COMPETITION_CONTRACT.md), evitando una segunda definición divergente aquí.

La migración SQLite de schema 1 a 2 es transaccional. Añade `events.course_event_id` a partir del antiguo ID; separa la identidad del reto fechado de la pista reproducida y conserva identidades, hashes, recibos y mejores marcas anteriores. La API v1 mantiene la semántica de sus eventos legacy; no presenta nuevos IDs diarios como si fueran pistas.

Los nuevos PB guardan fantasma y parciales atómicamente. Los resultados legacy sin fantasma muestran `ghostAvailable:false`; no se inventa una referencia. El calendario usa fechas UTC explícitas, no la hora de arrancar el servicio. Las ventanas/configuraciones persistidas no se cambian silenciosamente; quitar una entrada de un archivo de calendario no borra su historia ni cancela administrativamente el reto.

Esta documentación no indica que se haya migrado una base de producción. Las pruebas del servicio usan bases temporales y destinos loopback.

## Evidencia y límites de esta entrega

Comprobaciones ejecutadas de estos componentes:

- Controller/almacenamiento: **25/25** pruebas, incluyendo persistencia antes del envío explícito, recarga, cambio de reto, captura sustituida durante creación de piloto, respuestas tardías, cuota, borrado repetible y referencia compartida entre 20 reintentos. Una prueba usa el cliente v2 real con `fetch` inyectado; no es una conexión al backend real.
- Configuración/panel: **31/31** pruebas en el cierre revisado —4 de configuración y 27 de UI—, incluyendo modo off, destinos permitidos, filtrado por intento, envío explícito, foco/scroll, confirmaciones y bloqueo de doble salida durante precarga. `main.js` pasa comprobación de sintaxis. Estas pruebas no ejecutan por sí solas todo `main.js` en un navegador.
- El [contrato v2](ONLINE_COMPETITION_CONTRACT.md#evidencia-de-esta-entrega) registra por separado las pruebas del servicio con HTTP, worker y SQLite reales y sus límites. Las pruebas sintéticas no se atribuyen a una persona que conduzca.

Este documento **no incorpora una validación del recorrido actual completo en navegador**: esa evidencia corresponde al integrador y debe identificarse con su build, origen y observaciones. Tampoco acredita teléfono físico, tacto, vibración, accesibilidad completa, latencia, consumo, temperatura, estabilidad prolongada o diversión.

La reproducción autoritativa rechaza capturas incompatibles y calcula el tiempo; no demuestra autoría humana, integridad del dispositivo ni que los inputs se hayan producido después de abrir un reto. No existe atestación de plataforma, token remoto de salida ni defensa integral contra bots o múltiples identidades. La identidad pseudónima no es una cuenta recuperable ni una solución anti-Sybil.

No se ha activado un servicio público, operación continua, backup/retención de producción, moderación, monetización ni publicación de tiendas mediante este flujo. Las cuentas Apple/Google, firma, pruebas externas y aceptación de tiendas mantienen sus gates del [plan](PLAN.md). Mantener `off` en la entrega distribuida preserva el contrarreloj local mientras se completa esa evidencia.
