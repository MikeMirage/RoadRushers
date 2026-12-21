# Recorrido de los eventos de rally

Desde **Competir → Modos** o **Inicio → Modos**, el piloto elige qué quiere hacer. La ruta de la semana sigue disponible en Competir. Un evento del día, una manga corta y un coche de préstamo son variantes de estas pruebas.

| Opción | Decisión antes de salir | Resultado |
|---|---|---|
| Carrera rápida | Una vuelta gratis contra tres rivales | Créditos y cartas al terminar con las reglas de carrera rápida |
| Duelo de liga | Una entrada contra un rival | Dominio. La victoria devuelve el doble de la entrada y el empate la devuelve íntegra |
| Copas y torneos | Copas gratuitas por puntos. En los torneos ordinarios hay cortes gratuitos antes de confirmar el pago de las finales | Cuenta la clasificación general. Se conserva el coche y el avance de las mangas al salir |
| Crono | Una vuelta gratuita contra tiempos objetivo | Medallas y créditos. Permite hacer un intento entre mangas sin retirar la inscripción previa |

La invitación inicial al Club Open mantiene su clasificación opcional para elegir la posición de salida. La competición ordinaria conserva sus propios cortes.

En cada fila de la parrilla, la izquierda identifica al piloto por su posición, emblema, nombre y liga. La liga del jugador es la más alta que ha abierto. Cada piloto local marcado como IA conserva una liga fija en su ficha, aunque cambie de coche o de evento. Es un dato de personaje y no interviene en la dificultad ni en el emparejamiento. La derecha agrupa la imagen del coche con su modelo, clase y puntuación de salida.

El garaje muestra el coche completo y determina si puede inscribirse. Al preparar una carrera, el selector, la parrilla y la ficha muestran la puntuación con los límites de esa prueba. La velocidad y el 0–100 de la ficha son las cifras de serie.

## Comprobaciones repetibles

Usar perfiles de prueba independientes. Las pruebas de lógica fijan las posiciones. Las de interfaz usan Chrome con dimensiones móviles y controles táctiles emulados.

| Recorrido | Comprobación |
|---|---|
| Primer duelo | Interrumpir la guía, la cuenta atrás y después la carrera. Se conserva la selección. Sin llegada no hay coche ni cobro |
| Invitación inicial | NOVA.7 y Liga Club quedan a la izquierda. Al elegir Silver S15 el rival lleva Borough K C 248. Al elegir Borough K lleva Silver S15 B 286. La tarjeta abre la parrilla y volver conserva el préstamo |
| Parrilla de bienvenida | Cambiar de préstamo, abrir Parrilla, volver y correr. El rival, el modelo y la puntuación deben coincidir. Ganar da P3 y perder da P6 en la parrilla de ocho |
| Identidad de los pilotos | En duelo, parrilla de ocho, reto semanal y copa, comprobar a 320 y 390 px que cada liga queda junto al piloto y el modelo junto a su coche. Verificar con XP alto y solo Club abierto que sigue indicando Liga Club |
| Parrilla de liga | Consultar el coche y el emblema de la IA antes de aceptar. Salir cuesta 0 CR. Al confirmar y al reanudar se mantienen piloto y modelo y solo se cobra una entrada |
| Parrilla de la semana | Consultar y cerrar sin alterar la partida. En la salida 3D, el nombre sigue al coche al cambiar de plano. En la vista 2D respeta el giro de la cámara y el espacio de la cuenta atrás |
| Meta del duelo | El resumen en 2D identifica al rival sin abrir la pestaña Parrilla. Una retirada y un empate no anuncian una victoria. En 3D la repetición muestra el tiempo del rival cuando cruza la línea |
| Recuperación tras dos derrotas | Con 60 CR, salir de una carrera gratuita y volver a entrar sin cobro. Un tercer puesto da 90 CR en Club. Desde el tiempo de llegada, Ver resultados abre el informe aunque la lista de premios ocupe más de una pantalla. En Parrilla, Mika mantiene Liga Bosque al correr con dificultad Club. Volver conserva 150 CR |
| Segundo coche | Con 199 CR y ocho cartas, o 200 CR y siete cartas, no se ofrece Motor Sport. Con 200 CR y ocho cartas se puede cancelar sin gasto o instalar y probar gratis. En la parrilla sale C 251 para el Borough K o B 289 para el Silver S15 |
| Regreso al Fiordo | Con 60 CR y diez cartas del segundo coche, un cuarto puesto con el extra diario deja 240 CR y doce cartas. La vista previa del motor aparece una vez en la ficha de premio. Volver por la flecha, el aspa o Escape conserva el resultado y el saldo. Instalar cuesta ocho cartas y 200 CR. Tras instalar, probar el coche sale gratis |
| Oferta de mejora | Comprobar en `tests/first-week.test.js` y `tests/award-workshop-ui.test.js` que el aviso aparece al reunir el requisito pendiente. Devolver la entrada de un empate o terminar otra vez con saldo suficiente no reactiva el aviso |
| Pestañas de resultados | En 320 × 568, tras el premio del Fiordo, abrir Parrilla. Deben verse los cuatro pilotos sin desplazar el informe a mano. Alternar Tus tiempos, Top 50, Mejor vuelta y Carrera. El criterio elegido y el comienzo del panel quedan visibles por encima de los botones de salida |
| Primer duelo de Liga Club tras la bienvenida | Preparar duelo abre la selección de coche. La escudería se edita en Perfil. Salir desde el selector o la parrilla mantiene el saldo. Confirmar la salida descuenta 100 CR una sola vez |
| Regreso después del oro | D7 ofrece el reto del oasis y D8 vuelve al objetivo deportivo. Con dos coches y sin duelos previos se puede preparar Club desde Competir o Modos sin abrir el editor ni otra invitación |
| Motor Sport | Salir sin instalar, volver, instalar y aceptar. El perfil de prueba conserva sus 700 CR y las 12 cartas del primer coche |
| Competir → Modos → Copas → Copa de iniciación | Elegir coche, pulsar Cambiar y volver. Se mantiene la parrilla. Cerrar la preparación devuelve a la ficha |
| Inicio → Modos → Crono o Copas | Abrir el perfil desde una ficha. Volver recupera la ficha, la lista, Modos y la pestaña de origen en ese orden |
| Club Open ordinario | Superar los dos cortes. Con 560 CR, volver desde la confirmación conserva 560. Confirmar una vez deja 260. Retomar la segunda manga con 12 puntos cuesta 0 CR |
| Crono entre mangas | Salir, recargar o completar un intento. Se conservan el coche, los puntos y el pago del torneo. Un resultado repetido no paga de nuevo |
| Retirada | Cancelar el aviso conserva la entrada. Confirmar cancela solo esa inscripción, sin nuevo cargo ni devolución. Una confirmación de otra revisión se rechaza |
| Copa de iniciación | Tres cuartos puestos dan 220 XP la primera vez y 120 al repetir. Se conservan CR, cartas y XP por posición. El extra de 100 XP es único por copa gratuita |

Las rutas se cubren en `tests/league.test.js`, `tests/race-modes-ui.test.js`, `tests/rally-progression.test.js` y `tests/time-attack-journey-integration.test.js`. Las comprobaciones de pilotos, salida y puntuación están en `tests/race-grid.test.js`, `tests/grid-banners.test.js` y `tests/race-identifiers.test.js`. La verificación de interfaz complementa las pruebas de lógica a 320 × 568 y 390 × 844. Los escenarios programados no miden la retención real.

## Alcance

Los rangos y las licencias conservan sus umbrales. El ajuste de experiencia se aplica a las nuevas llegadas y respeta la experiencia acumulada. Se mantiene una competición principal a la vez. Carrera rápida y Crono son salidas compatibles con esa inscripción. Las invitaciones del Club Open que ya se han pausado se muestran en las pruebas en curso.
