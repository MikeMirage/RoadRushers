# Puntuación de salida y regreso a la carrera

[Probar la revisión en GitHub Pages](https://mikemirage.github.io/RoadRushers/?v=c21ea04b) · [Cambio integrado](https://github.com/MikeMirage/RoadRushers/pull/34) · [Pruebas de GitHub](https://github.com/MikeMirage/RoadRushers/actions/runs/50715652945) · [Publicación](https://github.com/MikeMirage/RoadRushers/actions/runs/50716514144)

## Qué verá un piloto al pagar

**El Silver S15 de nivel 4 conserva B 293 en el garaje. La Liga Lagos limita el nivel a 3. En esta carrera el selector, la parrilla y la ficha muestran B 290.** La elección del coche sigue usando las reglas de admisión del garaje. En una carrera libre sin ese límite vuelve a salir con B 293.

| En el mismo duelo de 400 CR | Antes en Pages | Publicado en Pages |
|---|---|---|
| Elegir el Silver | [B 293](Antes-selector.png) | [B 290 · N3 máx.](Selector.png) |
| Revisar la parrilla | [B 290](Antes-parrilla.png) | [B 290 · N3 máx.](Parrilla.png) |
| Abrir la ficha | [B 286](Antes-ficha.png) | [B 290 · N3 máx.](Ficha.png) |

La ficha distingue el índice de salida de las cifras de serie. El Silver marca 126 km/h y 5,9 s de 0 a 100. El [Evo Rally](Evo.png) marca 128 km/h y 4,5 s. El [préstamo Fiera 220](Fiera.png) está identificado como coche de serie. La ficha del garaje mantiene su función.

![Parrilla de Lagos en una pantalla de 390 píxeles](Parrilla.png)

## Identidad en carrera

Se comprobaron las posiciones de los elementos con dos tamaños de pantalla y los dos coches de bienvenida. El emblema, el nombre y la liga quedan en el lado izquierdo. La imagen del coche, el modelo y los puntos quedan en el derecho.

[Duelo inicial](Duelo.png) · [Nombre sobre el coche](Letrero.png) · [Ocho participantes](Ocho.png) · [Club](Club.png) · [Copa](Copa.png)

## Pagar, interrumpir y volver

- Con 1.760 CR, cambiar entre el Silver, el Evo y el préstamo, cerrar las tres fichas y salir de la parrilla conserva el guardado y el saldo. Confirmar el duelo descuenta 400 una vez.
- Al volver a cargar la partida, [Continuar competición](Retomar.png) conserva el coche, piloto rival, trazado y semilla. El saldo sigue en 1.360 CR y el segundo débito es 0. Se comprobó con el coche propio y con la [Fiera prestada](Reanudar.png).
- El mismo rival LYNX.19 de Liga Bosque lleva el Ursa SV. Antes de confirmar, su puntuación pasa de S 396 frente al Silver preparado a S 392 frente a la Fiera de serie. La regla de liga ajusta su preparación a la del coche elegido. [El ensayo de Lagos](../../Ensayo-Lagos/Salida/Salida.md) mide sus consecuencias.

## Taller y retorno

Con 199 CR y ocho cartas o con 200 CR y siete cartas el juego conserva el acceso al taller, pero no ofrece instalar Motor Sport como siguiente paso. Con [200 CR y ocho cartas](Ultimos-CR.png) se puede cancelar o instalar. Tras gastar el saldo completo se entra a la prueba sin coste. Se comprobó una interrupción y [el regreso al día siguiente](Vuelta.png) con los dos modelos iniciales.

Se probó la final con Silver y Borough, el [regreso de D7 tras el oro](D7.png) y el [duelo de Club en D8](D8.png). Volver desde la selección y la parrilla conserva los CR. Confirmar en Club pasa de 1.760 a 1.660 CR.

## Perder la última entrada

Se corrió una partida aislada en la página publicada con los 400 CR justos y se repitió con el otro coche. Se usó el piloto automático del juego y su guardado temporal. Cada partida conserva el mismo trazado y el mismo piloto de IA.

| Elección | Tiempo del piloto | LYNX.19 | Saldo tras el duelo | Saldo tras ganar la recuperación |
|---|---:|---:|---:|---:|
| [Silver S15](Silver-salida.png) | [1:34.19](Silver-llegada.png) | 1:22.71 | 0 CR | 140 CR |
| [Fiera 220 prestada](Fiera-salida.png) | [1:28.52](Fiera-llegada.png) | 1:22.73 | 0 CR | 140 CR |

En los dos casos, el [resultado de la derrota](Perder.png) acredita 40 XP, 6 de dominio y 2 cartas del objetivo. Desde [Inicio con 0 CR](Saldo-cero.png) se pudo correr en [Vuelta al oasis](Recuperacion.png) y [ganar 140 CR en 29,82 segundos](Ganar.png). Para leer todos los detalles de cartas y los 260 CR que faltan hay que desplazar el panel de premios en la pantalla de 320 × 568. El botón de carrera queda visible. El préstamo no cambió el objetivo de cartas del Silver.

## Comprobación técnica

La revisión c21ea04b de main coincide con el árbol de Git de la compilación probada. Pasaron 1.911 pruebas locales y la comprobación de integración del editor. Se revisaron los dos controles de empaquetado que afectan a la ficha y se actualizó la identificación de los archivos modificados. No se han cambiado los precios, la física, las reglas de elegibilidad ni el guardado.

En 43 cargas de la página publicada el servidor entregó el mismo archivo del juego que se había compilado localmente, `main-CUvaumR2.js`. En las dos salidas de Lagos de la prueba automática Chrome canceló una solicitud de música de menú al cambiar de escena. El recurso respondió HTTP 200 al comprobarlo por separado. No se evaluó el sonido.

Las pruebas usaron Chrome táctil emulado a 320 × 568 con movimiento reducido y a 390 × 844 con WebGL. Se emplearon perfiles de prueba separados de las partidas personales. Queda pendiente comprobar Safari en un iPhone físico. Las pruebas por días usan fechas simuladas y carecen de datos de retención.
