# Estadísticas opcionales de la alfa

## Qué mide el juego

En **Mi cuenta → Estadísticas de juego** el piloto puede participar o desactivar y borrar. La preferencia empieza desactivada. No se envían acciones previas al consentimiento. El registro, el guardado, los récords, las recompensas y las comunicaciones de marketing son independientes. Un invitado juega sin emitir eventos.

| Evento | Campos específicos | Uso |
| --- | --- | --- |
| session_start | Ninguno | Una visita por carga con permiso, incluida la activación |
| active | ms | Tiempo visible aproximado, con actividad reciente |
| welcome_car, garage_open, car_unlock | car | Bienvenida, visita al garaje y desbloqueo |
| race_start | mode, track, car | Salidas por modo, circuito y modelo |
| race_finish | mode, track, car, ms, position opcional | Duración en milisegundos y posición de llegada |
| pack_open | Ninguno | Aperturas de sobres |
| pass_progress, pass_claim | season, races, tier | Temporada 1–3, carreras 0–60, recompensas cobradas 0–8 |

Los identificadores de circuitos y modelos son códigos internos alfanuméricos con guion o guion bajo, hasta 96 y 64 caracteres respectivamente. Los modos admitidos son free, cup, league, daily, tournament y other. La posición va de 1 a 64. La duración de una carrera se limita a 24 horas.

Las pulsaciones de actividad salen cada 30 segundos y al ocultar la pestaña. Se descuenta el tiempo en segundo plano y se deja de sumar tras 60 segundos sin interacción. Se observa cuándo se pulsa, sin recoger teclas ni coordenadas. Cada muestra admite hasta 35 segundos. Una visita incluye menús y carrera. Dos pestañas simultáneas pueden sumar actividad dos veces. Si falla la red o se cierra una pestaña se pueden perder muestras. Las cifras son orientativas y no validan resultados ni conceden premios.

## Almacenamiento y privacidad

El cliente envía objetos JSON planos por las RPC autenticadas de Supabase. Cada llamada se vincula a la cuenta de su sesión. La lectura de prl_alpha_consent usa choice nulo. Solo choice verdadero crea un consentimiento. Con choice falso se borran el consentimiento y sus eventos en la misma transacción. Si falla la petición, se detiene el envío local y hace falta confirmar el borrado en línea.

La tabla privada alpha_consents relaciona la cuenta con una referencia aleatoria, fecha y versión. Al consentir de nuevo se crea otra referencia. La tabla alpha_events contiene la referencia, un UUID aleatorio de visita, la marca temporal del servidor, el tipo de evento y las columnas indicadas. La posición se guarda como place. Los eventos son seudónimos. No se copian correos, alias, direcciones IP, partidas, coordenadas ni identificadores de dispositivo a estas tablas. El borrado de cuenta se propaga. No hay cola local persistente.

Las tablas tienen RLS sin acceso directo desde el juego. La RPC prl_alpha_event admite hasta 90 eventos por minuto y cuenta. Valida la referencia y el permiso antes de insertar, incluidos los envíos desde otras pestañas. El trabajo prl-alpha-events-retention de pg_cron elimina diariamente los eventos de más de 90 días a las 03:20 del horario de Cron. En instalaciones sin pg_cron se debe programar la misma purga externamente.

## Consultas para el panel privado

Las vistas usan los permisos del invocador y no están expuestas al juego. Consultarlas desde el servidor del futuro panel con acceso interno autorizado. Se puede refrescar la ventana reciente cada 30 segundos. No hay un panel público ni una transmisión continua de posiciones.

~~~sql
select * from prl_private.alpha_live;
select * from prl_private.alpha_daily order by day desc limit 60;
select * from prl_private.alpha_breakdown where kind='race_finish' order by day desc, events desc limit 50;
~~~

La primera vista cuenta jugadores con eventos en los últimos dos minutos, salidas, llegadas, coches desbloqueados y sobres. La segunda agrega cada día de Madrid. La tercera desglosa por evento, modo, coche, circuito y pase. Las vistas recalculan sus cifras al borrar datos. Los grupos pueden solaparse y las aperturas y llegadas de un día no forman necesariamente la misma cohorte.

## Verificación

Ejecutar `node --test tests/alpha-events.test.js`. Con herramientas PostgreSQL 15 o superior en PATH, `PRL_TEST_POSTGRES=1 node --test tests/alpha-events.test.js` añade una comprobación en un clúster vacío con socket privado, sin usar el proyecto alojado.
