# Resultados de carrera

En la demo móvil, la pantalla de resultados tiene su propio diálogo y una cola de recibos. El jugador puede salir a Inicio, reanudar la secuencia o saltar la presentación. Si salta, se intenta abrir también el sobre de la quinta diaria. El botón final vuelve a la clasificación, la prueba en curso o la vista desde la que se organizan las carreras.

## Integración

El generador de la interfaz importa `integrarResultados` de `15-Resultados/integrar.mjs` y ejecuta `src = integrarResultados(src)` después de montar la plantilla y antes de validar su JavaScript. Las dependencias externas al módulo se resuelven en la demo. En el navegador funcionan como un script y una hoja de estilos incorporados al mismo HTML.

- `adaptador.js` conserva la selección de pilotos, puntuación, cuotas, precios y regalos existentes. Usa los resultados de `PRLEtapas`, las cartas de `pdCards`, la rutina de sobres y el rango de la plantilla. Elige la vista de regreso según el evento.
- `resultados.js` presenta el recibo sin mover el saldo por sí mismo. Incluye diferencia frente al primer puesto cuando corresponde, cuenta el saldo durante el vuelo, muestra la apertura del sobre, dibuja el logotipo del fabricante y presenta el coche, los XP y los nuevos eventos.
- `resultados.css` contiene el tratamiento para móvil y movimiento reducido. El arte procede de la propia demo.
- `prueba.mjs` usa el HTML de la interfaz en un contexto temporal y sin conexión a servidores. Comprueba carreras, premios, clasificación, reanudación, apertura y movimientos a 320 y 390 px, además de escenarios de persistencia a 440 px.

## Guardado

La liquidación original y el recibo se guardan juntos con una escritura sobre la partida de demostración. El sobre de tanda permanece cerrado hasta abrir o saltar la presentación. La apertura y las cartas se escriben juntas, con su id de sobre. Si faltaran modelos compatibles, el sobre se conservaría cerrado. Al reanudar desde Inicio se retoma el paso guardado. Si se recarga con la presentación abierta, la misma vista reaparece.

Las pruebas usan saldos y resultados simulados del prototipo. El registro es local y las pruebas asumen una pestaña activa. El juego publicado y sus guardados permanecen independientes.

## Progreso entre etapas y podios

La pantalla inicial de cada resultado incluye una línea del evento. Usa los puestos y cronos ya registrados, en orden de llegada para las pruebas diarias. Los guardados antiguos sin marca verificable muestran una casilla de finalización. Una copa destaca el coche al completar por primera vez, las cartas si ya es del piloto o los créditos si el premio inicial se entregó. El torneo anuncia los créditos de victoria y la tanda diaria muestra su sobre.

El podio de una copa usa el orden que devuelve `PRLEtapas.vista`. Con igualdad de puntos del jugador, muestra el tiempo acumulado y la diferencia frente a su rival. Si se igualan también los milisegundos, aclara el desempate por la posición de la última manga.

El paso de XP permite abrir la ficha de la siguiente etapa o volver al panel. Comprueba la matrícula y el intento vigentes antes de enlazar. Tras la copa, se puede ir al cartel de la próxima copa si está disponible. La vista previa no compra entradas ni simula carreras.

La prueba se ejecuta con `node prueba.mjs`. El parámetro `--b` usa el HTML de la variante y `--solo-podio` acota el recorrido a los dos casos de desempate y el acceso a la siguiente copa. Se puede partir de HTML que ya incluya el integrador. Los resultados se regeneran en memoria sin escribir en la fuente ni en la demo principal.
