# PocketPass · Tres temporadas de la alfa

Esta entrega activa la ruta gratuita de tres temporadas. La vista premium queda como anticipo. No hay suscripción, cobro ni permiso de pago nuevo. Los precios de tienda, la distribución de sobres D+ v0.1 y los costes de taller permanecen vigentes. Los multiplicadores por gama y las skins de la simulación v0.2 quedan fuera de esta entrega.

## Calendario y presupuesto

La fecha de llegada a meta cuenta según el calendario civil de Europe/Madrid. Cada ciclo empieza a las 00:00 y el final es exclusivo. El cambio entre pases se produce sin reiniciar la aplicación. La actividad diaria del piloto sigue su calendario local.

| Temporada | Inicio | Cierre | CR fijos | Gemas fijas | Cartas directas | Sobres estándar / premium / élite | Premio del hito 60 incluido |
| --- | --- | --- | ---: | ---: | ---: | --- | --- |
| 1 · Aurora Boreal | 25 dic 2026 | 14 ene 2027 | 2.250 | 60 | 12 | 2 / 1 / 0 | Valle HF y 25 gemas |
| 2 · Noches de Fuji | 14 ene 2027 | 3 feb 2027 | 6.550 | 70 | 42 | 1 / 1 / 1 | Élite, 3.500 CR y 30 gemas |
| 3 · Fiebre Tropical | 3 feb 2027 | 23 feb 2027 | 9.250 | 80 | 16 | 1 / 1 / 1 | Élite, 4.000 CR y 30 gemas |

Los ocho hitos se desbloquean con 1, 3, 7, 10, 20, 30, 45 y 60 resultados válidos. Tres resultados diarios de media permiten terminar. Los temas identifican la presentación y los premios. Se mantienen las carreras válidas del juego y las tres mangas del Open inicial.

El presupuesto fijo para las 180 llegadas es de 18.050 CR, 210 gemas y 70 cartas más nueve sobres y un coche. Los sobres añaden sus resultados reales una sola vez. Las probabilidades y los límites de inventario se leen en `src/dplus.js`. Los premios directos y los sobres no consumen créditos. Se evita regalar tres coches en 60 días. Un piloto que ya tiene el Valle HF cobra 12.000 CR adicionales en su lugar, aproximadamente la mitad de sus 24.125 CR de adquisición. Conserva su preparación. El historial de la fila distingue una entrega real de la compensación.

## Persistencia y presentación

- Antes del lanzamiento sigue disponible el pase anterior. Al entrar en T1 se conservan las carreras del ciclo de 28 días que estaba activo el 24 de diciembre. Los índices ya cobrados se conservan hasta el avance alcanzado en la ruta antigua, como máximo 30. Los nuevos hitos 45 y 60 quedan disponibles cuando corresponda. En la primera escritura se conserva el estado anterior en `previousSeason`.
- Desde T2 el progreso de la temporada empieza de cero. El garaje, la XP, los créditos, las gemas y los premios ya cobrados permanecen. Los premios pendientes de la temporada cerrada caducan. Tras T3 no se abre una cuarta ruta.
- Las vistas leen `leagueSeason(league)`. El identificador de reclamación es el día civil de inicio. El número visible es `number`. La interfaz envía el identificador que vio. El motor revalida el pase y los hitos dentro de una única transacción con guardado obligatorio. Las acciones de la interfaz usan `league.execute`. Una pestaña desactualizada, un cambio de temporada o un fallo de persistencia no permiten completar el cobro.
- La entrega individual de sobre usa su apertura. El coche usa la misma revelación que el garaje. Recoger todo presenta un resumen conjunto con los resultados de los sobres ya abonados. Los recibos incluyen `packs`, el posible `gift`, cartas y variaciones reales de CR y gemas.
- El reloj del dispositivo determina el instante actual. La protección local frente a repeticiones y revisiones en conflicto no sustituye a verificar la hora, los pagos y los derechos en servidor antes de activar compras reales.

## Métricas propuestas

Separar calendario, participación y economía. Comparar por temporada, licencia y días activos. El denominador de finalización es el número de pilotos que alcanzaron el primer resultado válido. Para cada hito medir cuántos lo alcanzan, cuántos lo cobran y cuánto tardan desde su primera llegada. Comparar el retorno durante las primeras 72 horas del pase siguiente entre quienes completaron y quienes abandonaron. Desglosar los créditos emitidos por hito, bonus de sobre y sustitución del coche. Vigilar reclamaciones rechazadas por revisión, repetición y escritura fallida por separado. Estas son propuestas de medición, sin envío adicional de datos en este cambio.

## Verificación

Ejecutar `node --test tests/pocketpass-live.test.js tests/season.test.js tests/career-menu.test.js`. Repetir con TZ de Madrid, Los Ángeles y Tokio. Comprobar especialmente el último milisegundo de cada ciclo, el reintento tras fallo de guardado y las reclamaciones de otra pestaña. Para el montaje web instalar también las dependencias de `web/beta` indicadas en el flujo de revisión del repositorio.
