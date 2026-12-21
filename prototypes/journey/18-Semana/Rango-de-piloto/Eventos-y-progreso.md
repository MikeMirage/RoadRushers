# Eventos, saldo y regreso al juego

[Ver la parrilla en la revisión 24](Parrilla/Pilotos.md)

[Probar en GitHub Pages](https://mikemirage.github.io/RoadRushers/?v=5c0e7330) · [Revisión 21](https://github.com/MikeMirage/RoadRushers/pull/21) · [Revisión 22](https://github.com/MikeMirage/RoadRushers/pull/22) · [Versión integrada](https://github.com/MikeMirage/RoadRushers/commit/46ab841d5fcdbac278603ba0216eca1722b2efd6)

## El salto de Bosque a Lagos merece la primera revisión

El piloto que prioriza las ligas llega a Lagos con 2.250 CR. Pierde nueve veces contra la IA de esa liga y termina con 50 CR, incluso después de intercalar carreras gratuitas y premios. El coleccionista que evita el riesgo cierra la semana con 5.950 CR. Ambos terminan 47 pruebas y tienen tres coches. Cambian sus hábitos, los tiempos de sesión y las competiciones. El contraste señala qué revisar y no mide el efecto aislado de elegir un modo.

| Liga | Entrada | Pilotos que terminaron un duelo | Victorias / duelos | Balance de entradas y premios base |
|---|---:|---:|---:|---:|
| Club | 100 CR | 15 | 25 / 78 | −2.800 CR |
| Bosque | 200 CR | 14 | 57 / 71 | +8.600 CR |
| Lagos | 400 CR | 8 | 8 / 57 | −16.400 CR |
| Desierto | 700 CR | 1 | 2 / 11 | −4.900 CR |

Se suman las entradas de los duelos terminados y sus premios base. Cada victoria deja una entrada neta, cada derrota consume una. El cálculo excluye regalos, mejoras y otras carreras. Los rivales y pilotos son automáticos. Un único piloto llega a correr en Desierto.

Al cierre, siete perfiles tienen menos CR que una entrada nueva a su liga más alta. Uno ya ha pagado el duelo pendiente y puede reanudarlo. Quedan seis que tendrían que recuperar saldo, entrar en una liga inferior o recurrir a otros premios. Ninguno necesita comprar créditos para seguir corriendo.

## Prueba controlada en Lagos

Se repiten las mismas nueve salidas con el Silver S15 de nivel 2, las mismas semillas, trazados y posición de salida, salvo en la prueba que cambia expresamente la parrilla. El rival base viene de la categoría P2. Los cálculos de saldo usan únicamente los resultados de esas nueve carreras y una entrada de 400 CR, sin recalcular las decisiones posteriores.

| Cambio de prueba | Victorias de 9 | Neto de duelos |
|---|---:|---:|
| Condiciones actuales | 0 | −3.600 CR |
| Mismo modelo para los dos | 0 | −3.600 CR |
| IA Novato | 6 | +1.200 CR |
| IA Novato y mismo modelo | 8 | +2.800 CR |
| Salida desde el primer puesto | 0 | −3.600 CR |
| Parámetros de conducción del rival a medio camino entre Novato y Club | 0 | −3.600 CR |
| Piloto automático Experto al volante del Silver, rival Club | 2 | −2.000 CR |

Si se bajara la entrada a 200 CR y se reprodujeran las nueve derrotas, el saldo de los duelos sería −1.800 CR. La racha seguiría intacta. Mi recomendación es probar el salto de dificultad en las dos pistas de Lagos con más coches y pilotos antes de fijar la IA. Esta muestra usa tres salidas en Ocho boreal y seis en el lago de Fuji. Dar la primera posición en la parrilla tampoco resolvió la racha. Las variantes de esta tabla solo se ejecutaron en la simulación.

## Al repetir la semana completa con los mismos diez perfiles

Los diez perfiles que abrieron Lagos se simularon con tres variantes adicionales. Dos no terminaron ningún duelo en esa liga. Se mantiene el presupuesto de tiempo y se deja que las victorias, derrotas y saldos cambien las decisiones siguientes. Son 30 recorridos adicionales. El punto de partida es la revisión 21. [Datos de cada perfil](Variantes-Lagos.json).

| Dificultad | Victorias / duelos en Lagos | Peor racha de derrotas | Pilotos con al menos 5 derrotas seguidas | Carreras rápidas | Sin saldo para otra entrada ni duelo pagado | Abren Desierto | Terminan la final | Coches en total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Juego actual | 8 / 57 | 9 | 3 | 49 | 6 | 2 | 10 | 23 |
| Novato hasta 12 de dominio en Lagos | 14 / 58 | 8 | 3 | 42 | 3 | 2 | 10 | 23 |
| Novato solo en el lago de Fuji | 30 / 53 | 2 | 0 | 16 | 1 | 3 | 10 | 23 |
| Novato en todo Lagos | 32 / 50 | 2 | 0 | 19 | 1 | 3 | 10 | 23 |

En el escenario inicial, las victorias se reparten en 2 de 30 en Fuji y 6 de 27 en Ocho boreal. Con Novato solo en Fuji se ganan 23 de 24 allí. El saldo final de los ocho perfiles que compiten en Lagos pasa en conjunto de 2.132 CR a 10.125 CR. El cambio resuelve las rachas más largas, pero concentra el premio en una pista casi garantizada. La prueba no justifica activar Novato en Fuji. Conviene ajustar ese trazado por separado y repetir el recorrido con los dos préstamos, varios niveles de motor y conducción humana.

Cada celda muestra victorias / duelos terminados en Lagos y el saldo final de toda la semana. Un 0/0 indica que el perfil no terminó duelos en esa liga.

| Perfil | Actual | Novato hasta 12 de dominio | Novato solo en Fuji | Novato en todo Lagos |
|---|---:|---:|---:|---:|
| Taller en ratos libres | 0/0 · 1350 CR | 0/0 · 1350 CR | 0/0 · 1350 CR | 0/0 · 1350 CR |
| Sigue las sugerencias | 0/0 · 2050 CR | 0/0 · 2050 CR | 0/0 · 2050 CR | 0/0 · 2050 CR |
| Superdeportivo prestado | 0/7 · 230 CR | 1/8 · 290 CR | 3/7 · 2070 CR | 3/7 · 2070 CR |
| Copa del fin de semana | 1/6 · 60 CR | 3/7 · 1070 CR | 5/7 · 2670 CR | 5/6 · 2670 CR |
| Foco en ligas | 0/9 · 50 CR | 1/10 · 160 CR | 5/10 · 210 CR | 5/10 · 210 CR |
| Personalización | 2/12 · 423 CR | 3/11 · 733 CR | 5/9 · 440 CR | 6/8 · 656 CR |
| Sesión larga y vuelta | 0/4 · 130 CR | 1/3 · 930 CR | 1/3 · 930 CR | 1/3 · 930 CR |
| Sin reclamar regalos | 0/2 · 310 CR | 0/2 · 310 CR | 0/2 · 310 CR | 0/2 · 310 CR |
| Contrincante experto | 3/11 · 159 CR | 3/11 · 159 CR | 6/9 · 325 CR | 6/8 · 153 CR |
| Maratón inicial | 2/6 · 770 CR | 2/6 · 770 CR | 5/6 · 3170 CR | 6/6 · 3970 CR |

## Qué se ha corregido

En la primera publicación, el botón «Preparar duelo» abría un editor de escudería y otra invitación. En 320 × 568, la navegación tapaba los botones inferiores del editor. La revisión 22 lleva directamente a la elección del coche con los perfiles de rally y preserva el editor en el perfil. [Ver la incidencia](Antes.png) y [los controles de la invitación antigua corregidos](Anterior.png).

- **Competir → Modos** y **Inicio → Modos** agrupan las carreras en cuatro opciones. Carrera rápida para recuperar saldo, Duelo para arriesgar una entrada y progresar en la liga, Copas y torneos para competir por puntos y Crono para batir tiempos. En los torneos ordinarios los cortes son gratuitos y el coste de las finales aparece antes de confirmar.
- **Volver** permite salir del cambio de coche, de la ficha o del montaje guiado sin comprar. Tras abrir el perfil se recupera la prueba en la que estaba el jugador. Durante la explicación inicial y la cuenta atrás se puede pausar sin perder la salida.
- **Entre mangas** se puede entrar en Crono, ver el tiempo de la siguiente medalla y volver al torneo con los puntos y la entrada. Se mantiene una competición principal guardada. Retirarse exige confirmación y no devuelve la entrada.
- **Rango de piloto**. La primera Copa de iniciación terminada con tres cuartos puestos da 220 XP. Repetir ese resultado da 120 XP. Los 100 XP extra se conceden una sola vez por copa gratuita. Se mantienen los CR, las cartas y la experiencia obtenida antes del cambio.

## Qué sigue abierto

**La economía de Club.** Con premios base y sin extras, ganar tres carreras rápidas da 420 CR y ganar la Copa de iniciación da 300 CR. Tres cuartos puestos dan 240 CR y 100 CR, respectivamente. El primer podio en la copa ofrece además un contrato y sirve para la licencia. Evaluaría una recompensa por mejorar la marca anterior o subir al podio por primera vez con otro coche. Los importes siguen iguales.

**El ritmo de rango.** Aficionado 4 es el nivel 4 de 35, de 400 a 599 XP. En la prueba con posiciones de llegada fijas, alcanzar PHANTOM desde la bienvenida a base de repetir la copa pasando siempre cuarto cuesta 373 mangas frente a las 205 anteriores. Ganándolas todas, 249 frente a 162. En ambos casos se puede permanecer en Club. El máximo sigue en 15.000 XP. A modo de referencia, 8 carreras con 50 XP de media al día llevarían al máximo en 38 días. Este supuesto queda lejos del objetivo de mantener progresión durante 180 a 365 días. Colección, rango y liga siguen ritmos diferentes.

**El mérito deportivo.** Hoy el dominio de una liga sube 12 al ganar un duelo y 6 al terminarlo con derrota. Ese sistema también mide participación. La clasificación por habilidad tipo Elo sigue pendiente.

## Alcance de las pruebas

20 pilotos sin compras, con 125 visitas programadas entre D0 y D7, realizaron 672 salidas y terminaron 628. Se reservan 15 segundos por intento para menús y transiciones. El simulador usa la conducción del juego y cierra la sesión al agotarse el presupuesto. Hubo 16 perfiles que completaron la final y 11 que lograron el oro. Estos datos miden recorridos posibles con retornos programados. La retención de jugadores reales sigue sin medirse.

En ambos balances, 18 perfiles alcanzaron Aficionado 4 y tres lo hicieron en la sesión inicial. La mediana entre los 18 fue de 11 pruebas registradas como carreras, 7 llegadas con XP y unos 12 minutos de juego simulado. La corrección cambió la XP final de dos pilotos en −100 y −200. Los 20 terminaron con los mismos créditos que antes. Para repetir la ruta, ejecutar `node docs/economy/first-week.mjs --strict` en la versión de referencia. [Ver el simulador](https://github.com/MikeMirage/RoadRushers/blob/0850a2bdd96f82b512a9ed52c8b57dbe35d847d9/docs/economy/first-week.mjs) y [consultar los resultados por perfil](Semana-y-duelos.json).

## Comprobación de la revisión 22 en GitHub Pages

Las 1.842 pruebas automáticas pasaron en local. La [validación de la revisión](https://github.com/MikeMirage/RoadRushers/actions/runs/50696125815) y el [despliegue de Pages](https://github.com/MikeMirage/RoadRushers/actions/runs/50696636632) se completaron. El contenido integrado coincide con la copia utilizada en las pruebas. Después se accedió a la URL pública en Chrome con controles táctiles emulados y guardados de prueba independientes.

| Pantalla | Recorrido en la versión pública | Resultado |
|---|---|---|
| 390 × 844 | Modos, ficha, cambiar coche, perfil y volver | Se conserva la selección previa y no se modifica el saldo |
| 390 × 844 | Salir sin instalar el primer motor, reabrir y aceptar | Al instalarlo gratis el coche alcanza el nivel 2 y conserva los 700 CR y 12 cartas del guardado |
| 320 × 568 | Volver antes de pagar y luego confirmar | Cuatro pasos atrás conservan 560 CR. La entrada de 300 CR deja 260 CR |
| 320 × 568 | Entrar en Crono entre mangas de Club Open, cerrar y volver | Quedan 260 CR y 12 puntos. La segunda manga empieza con un cargo de 0 CR |
| 320 × 568 | Primer duelo con Borough K, interrumpir la lección y la cuenta atrás, reanudar y salir | Se mantiene la elección de coche. Cero premios por una carrera sin terminar |
| 320 × 568 | Volver tras ganar el oro los días 7 y 8 | D7 invita al oasis. D8 lleva del primer duelo de Club al selector de coche. Se conservan 24,54 s y 1.760 CR al volver sin confirmar. Al salir con el Borough K quedan 1.660 CR |
| 320 × 568 | Perfil → Mi escudería | Tras cancelar, editar de nuevo y guardar, el nombre se mantiene al recargar. Los controles de la invitación antigua se pueden pulsar |

Las comprobaciones usan Chrome emulado, con WebGL por software en la vista de 390 y la alternativa 2D en la de 320. Siguen pendientes la comprobación en Safari de un iPhone físico y las pruebas de uso con personas.

[Modos](Modos.png) · [Objetivo de Crono](Crono.png) · [Inscripción guardada](Inscripcion.png) · [Día 7](Dia-7.png) · [Día 8](Dia-8.png) · [Selección de coche](Selector.png) · [Parrilla de Club](Club.png) · [Mi escudería](Escuderia.png)
