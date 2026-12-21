# Pocket Racing League · balance de la primera semana

[Probar el juego en GitHub Pages](https://mikemirage.github.io/RoadRushers/) · [Versión comprobada](https://github.com/MikeMirage/RoadRushers/commit/c21ea04b1e36065cc13092c4e0dd5527513b0918) · [Recorrido y capturas en móvil](Rango-de-piloto/Parrilla/Puntuacion/Puntuacion.md) · [Análisis de los duelos](Rango-de-piloto/Ensayo-Lagos/Salida/Salida.md)

**Probaría primero que el rival conserve sus piezas cuando mejoras tu coche.** En Lagos, el Silver S15 con Motor Pro y Transmisión Corta ganó 12 de 96 duelos con las reglas actuales. Manteniendo el mismo rival de serie, ganó 16. La mejora de 1.000 CR y 28 cartas recortó 0,242 segundos de mediana en el crono propio. El margen mediano ganado frente al rival pasó de 0,011 a 0,253 segundos al quitar la adaptación. El cambio de reglas sigue en el simulador.

## Entrega en el juego

- La ruta de siete etapas comienza con el duelo y el primer coche. Se puede conducir en un rally corto, pausar el Club Open con la entrada y los puntos guardados y volver a la revancha con NOVA.7. El calendario de progresión usa los rallys nuevos.
- La parrilla muestra el emblema, el nombre y la liga del piloto a la izquierda. El modelo y su puntuación van junto al coche a la derecha. Los rivales de IA se identifican como tales. En la cuenta atrás los nombres siguen a los coches y en resultados se puede comprobar a quién ha ganado el jugador.
- El selector, la parrilla y la ficha coinciden en la puntuación que se admite en pista. Las condiciones de carrera pueden reducirla temporalmente. Al reunir cartas y CR se ofrece una vista previa de la mejora. Se puede cancelar sin gastar.
- La vuelta desde el selector y la reanudación de una carrera pagada se probaron con coche propio y prestado. Tras perder los últimos 400 CR con cada uno, dos pruebas independientes en Pages permitieron volver a correr gratis y recuperar 140 CR por victoria.

[Parrilla completa de ocho](Cierre-parrilla.png) · [Nombres en la salida 3D](Cierre-salida.png) · [Salida en pantalla pequeña](Cierre-compacto.png)

## Veinte perfiles sin compras

La semana de referencia incluye 125 sesiones programadas, 672 salidas, 628 llegadas y 44 interrupciones por límite de tiempo. D0 es la primera visita. La columna de visitas refleja el horario impuesto al simulador. Las siguientes indican cuántos de los 20 perfiles habían alcanzado cada hito al cerrar ese día.

| Día | Visitas programadas | Segundo coche | Aficionado 4 o superior | Final terminada | Oro |
|---|---:|---:|---:|---:|---:|
| D0 | 20 | 5 | 3 | 1 | 1 |
| D1 | 14 | 14 | 7 | 1 | 1 |
| D2 | 14 | 15 | 12 | 2 | 2 |
| D3 | 14 | 16 | 14 | 4 | 4 |
| D4 | 15 | 16 | 15 | 6 | 6 |
| D5 | 15 | 16 | 16 | 7 | 6 |
| D6 | 16 | 17 | 16 | 15 | 10 |
| D7 | 17 | 19 | 18 | 16 | 11 |

Los 20 consiguieron su primer coche el primer día y todos instalaron su primer motor durante la semana. Al final, seis se quedaron en Club, cuatro en Bosque, ocho en Lagos y dos en Desierto. El rango de piloto depende de XP. La liga más alta abierta se muestra por separado.

**La ruta aún tiene dos extremos.** Un perfil con 40 minutos seguidos consiguió el oro en D0. El perfil con varias visitas de un minuto interrumpió la segunda manga del Open tres veces. La manga de 54 segundos más los 15 segundos de menús previstos excedía el tiempo disponible. En la semana de referencia el piloto no eligió el atajo. El juego permite pausar y elegir un rally corto. Conviene probar cuánto se descubre esa opción sin ayuda.

Las visitas son supuestos de diseño. Para conocer la retención D7 hay que observar regresos voluntarios de jugadores reales. Los resultados describen el avance posible dentro de los horarios elegidos.

## Comprobaciones del cierre

La versión publicada pasó 1.911 pruebas locales, la revisión de GitHub y el despliegue. Se repitieron 171 de esas pruebas centradas en progresión, garaje y carrera. En la URL habitual de Pages sin parámetros se hicieron 18 cargas adicionales de la aplicación en Chrome táctil emulado a 320 × 568 y 390 × 844. Todas recibieron el mismo archivo de juego que la compilación local. Se verificaron los dos coches iniciales, las posiciones P3 y P6, los siete nombres rivales de la salida de ocho, el regreso en D7 y D8 y la entrada de Club. No se probó Safari en un iPhone físico. A 320 px hace falta desplazar el panel para ver todo el detalle de cartas.

[Datos de referencia por perfil](Rango-de-piloto/Ensayo-Lagos/Salida/week-baseline.jsonl) · [Cómo repetir las pruebas](Rango-de-piloto/Ensayo-Lagos/Salida/Reproducir.md) · [Reglas de eventos y casos de prueba](https://github.com/MikeMirage/RoadRushers/blob/c21ea04b1e36065cc13092c4e0dd5527513b0918/docs/economy/RECORRIDO_EVENTOS.md)
